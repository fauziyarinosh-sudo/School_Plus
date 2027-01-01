const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentStatisticsPage } = require('../../../pages/student/reports/StudentStatisticsPage');
const { DivisionReportPage } = require('../../../pages/student/reports/DivisionReportPage');

test.describe('Student Module - Compare Student Statistics vs Division Report', () => {
  let sharedPage;
  let statsPage;
  let divisionPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    statsPage = new StudentStatisticsPage(sharedPage);
    divisionPage = new DivisionReportPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  async function extractTableData(page) {
    return page.evaluate(() => {
      const headers = [...document.querySelectorAll('table thead th')].map(th => th.innerText.trim());
      const rows = [...document.querySelectorAll('table tbody tr')].map(tr =>
        [...tr.querySelectorAll('td')].map(td => td.innerText.trim())
      );
      return { headers, rows };
    });
  }

  test('Compare Both Reports Across 5 Cases', async () => {
    // Load Student Statistics (DivisionWise + As On Date checked)
    await statsPage.navigateTo();
    await statsPage.divisionWiseRadio.check({ force: true });
    await statsPage.dateCheckedCheckbox.check({ force: true });
    await statsPage.clickView();
    const statsData = await extractTableData(sharedPage);

    // Load Division Report (Default)
    await divisionPage.navigateTo();
    await divisionPage.clickView();
    const divData = await extractTableData(sharedPage);

    // Case 1: Row count comparison
    console.log(`Case 1 — Row Count: Student Statistics (DivisionWise)=${statsData.rows.length}, Division Report=${divData.rows.length}`);
    expect(statsData.rows.length).toBeGreaterThan(0);
    expect(divData.rows.length).toBeGreaterThan(0);

    // Case 2: Header structure comparison
    console.log(`Case 2 — Headers:\n  Stats: ${statsData.headers.join(' | ')}\n  Div:   ${divData.headers.join(' | ')}`);

    // Case 3: Grand Total / last-row numeric sum comparison
    const statsLastRow = statsData.rows[statsData.rows.length - 1] || [];
    const divLastRow = divData.rows[divData.rows.length - 1] || [];
    console.log(`Case 3 — Last/Total Row:\n  Stats: ${statsLastRow.join(' | ')}\n  Div:   ${divLastRow.join(' | ')}`);

    // Case 4: Compare number of students division-wise between both reports
    const normalize = s => (s || '').replace(/[\s-]+/g, '').toLowerCase();
    const statsMap = new Map();
    for (const r of statsData.rows) {
      const divKey = normalize(r[0]);
      const total = parseInt(r[r.length - 1], 10);
      if (divKey && !Number.isNaN(total)) {
        statsMap.set(divKey, { label: r[0], total });
      }
    }

    let matched = 0;
    let mismatched = 0;
    let lastCourse = '';
    for (const r of divData.rows) {
      if (/^total$/i.test(r[0] || '')) continue;
      if (r[0]) lastCourse = r[0];
      const divName = r[1] || '';
      const key1 = normalize(`${lastCourse}${divName}`);
      const key2 = normalize(divName);
      const divTotal = parseInt(r[r.length - 1], 10);
      const statEntry = statsMap.get(key1) || statsMap.get(key2);
      if (statEntry && !Number.isNaN(divTotal)) {
        matched++;
        if (statEntry.total !== divTotal) {
          mismatched++;
          console.warn(`  ⚠ Mismatch for "${lastCourse} - ${divName}": Stats=${statEntry.total}, DivisionReport=${divTotal}`);
        } else {
          console.log(`  ✓ Match "${lastCourse} - ${divName}": ${divTotal} student(s)`);
        }
        expect.soft(divTotal, `Student count for "${lastCourse} - ${divName}" should match Student Statistics (${statEntry.total})`).toBe(statEntry.total);
      }
    }
    console.log(`Case 4 — Division-wise Student Count Comparison: matched=${matched}, mismatched=${mismatched}`);

    // Case 5: Toggle Include Relieved + Transgender in Division Report vs Default
    await divisionPage.includeRelievedCheckbox.check({ force: true });
    await divisionPage.includeTransgenderCheckbox.check({ force: true });
    await divisionPage.clickView();
    const divWithFlags = await extractTableData(sharedPage);
    console.log(`Case 5 — Division Report Row Count: Default=${divData.rows.length}, With Relieved+Transgender=${divWithFlags.rows.length}`);
  });
});

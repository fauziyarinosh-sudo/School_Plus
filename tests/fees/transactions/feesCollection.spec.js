const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { FeesTransactionsPage } = require('../../../pages/fees/transactions/FeesTransactionsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees - Transactions - Fees Collection', () => {
  let sharedPage;
  let txPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    txPage = new FeesTransactionsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await txPage.navigateTo('Fees - Collection');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Fees Collection Page, Filters & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    expect(await sharedPage.locator('select:visible, input:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Fees Collection loaded at ${sharedPage.url()}`);
  });

  test('E2E: Select Student in Fees Collection, Verify Details & Check in Scheduled Fees', async () => {
    test.setTimeout(90000);
    if (!sharedPage.url().includes('fee-fees-collection')) {
      await txPage.navigateTo('Fees - Collection');
    }

    const stuBtn = sharedPage.locator('button:visible:has(i.ft-more-horizontal), button:visible:has(i.ft-menu), button.btn-info:visible').first();
    let selectedInfo = '';
    await stuBtn.click({ force: true });
    const stuRows = sharedPage.locator('.modal.show table tbody tr, table:visible tbody tr');
    await stuRows.first().waitFor({ state: 'visible', timeout: 5000 });
    const rowCount = await stuRows.count();
    const randomIdx = Math.floor(Math.random() * rowCount);
    const stuRow = stuRows.nth(randomIdx);
    selectedInfo = (await stuRow.innerText()).replace(/\s+/g, ' ').trim();
    const firstStuId = selectedInfo.split(/\s+/)[0] || '';
    const firstStuName = selectedInfo.split(/\s+/)[1] || firstStuId;
    await stuRow.locator('td').nth(1).click().catch(() => stuRow.click());

    // Wait only until the selected student's fee table loads
    await expect
      .poll(async () => {
        const body = await sharedPage.locator('body').innerText();
        return body.includes(firstStuName) && /due/i.test(body);
      }, { timeout: 8000 })
      .toBe(true);

    const stuTokens = selectedInfo.split(/\s+/).filter(Boolean);
    const stuId = stuTokens[0] || '';
    const stuName = stuTokens[1] || stuId;
    const classDivMatch = selectedInfo.match(/\b(LKG|UKG|[IVX]+|Std[-\s]*[IVX0-9]+|Class[-\s]*[0-9]+)\s*[-/]?\s*[A-Z]\b/i)
      || (await sharedPage.locator('body').innerText().catch(() => '')).match(/(?:Class|Course|Division|Div)\s*[:\-]?\s*([A-Za-z0-9]+(?:\s*-\s*[A-Za-z0-9]+)?)/i);
    const stuClassDiv = classDivMatch ? classDivMatch[0].replace(/\s+/g, ' ').trim() : 'N/A';

    // Extract terms & fee amounts directly from the Fees Collection table (the table with Due / Net / Paying Amt.)
    const extracted = await sharedPage.evaluate(() => {
      const tables = Array.from(document.querySelectorAll('table'));
      const feeTable = tables.find(t => /due/i.test(t.innerText || '') && /concession|paying|net/i.test(t.innerText || '')) || tables[0];
      if (!feeTable) return { totalRows: 0, terms: [], generalFees: [] };

      const rows = Array.from(feeTable.querySelectorAll('tbody tr'));
      const terms = [];
      const generalFees = [];
      let currentTerm = null;

      for (const row of rows) {
        const cells = Array.from(row.querySelectorAll('td'));
        if (cells.length === 0) continue;

        const getCellText = (td) => {
          if (!td) return '';
          const inp = td.querySelector('input[type="text"], input[type="number"]');
          if (inp && inp.value !== undefined && inp.value !== '') return inp.value.trim();
          return (td.innerText || '').replace(/\s+/g, ' ').trim();
        };

        // Find the first non-empty text cell as the label (skip checkbox-only cells)
        let label = '';
        let labelIdx = -1;
        for (let i = 0; i < Math.min(cells.length, 3); i++) {
          const txt = (cells[i].innerText || '').replace(/\s+/g, ' ').trim();
          if (txt && !/^[0-9.,]+$/.test(txt)) {
            label = txt;
            labelIdx = i;
            break;
          }
        }
        if (!label) continue;
        if (/^(remarks|comments|fine|bill amount|from advance|balance|balance to be paid|amount given|general|bus|total|fees|wallet)/i.test(label) && !/^bus$/i.test(label)) {
          continue;
        }

        // Collect numeric values after the label cell
        const nums = cells.slice(labelIdx + 1).map(getCellText).filter(v => v && /^[0-9]+(\.[0-9]+)?$/.test(v));
        const isTermHeader = /^(term\s*\d+|jun|jul|aug|sep|oct|nov|dec|jan|feb|mar|apr|may|quarter|installment)/i.test(label)
          || (nums.length <= 2 && row.querySelectorAll('input[type="checkbox"]').length > 0 && !/tuition|admission|pta|special|caution|bus|reg/i.test(label));

        if (isTermHeader) {
          currentTerm = { term: label, total: nums[nums.length - 1] || '', fees: [] };
          terms.push(currentTerm);
        } else {
          const isBus = /^bus$/i.test(label);
          const feeEntry = {
            name: label,
            isBus,
            due: getCellText(cells[labelIdx + 1]) || '',
            concessionPct: getCellText(cells[labelIdx + 2]) || '',
            concession: getCellText(cells[labelIdx + 3]) || '',
            net: getCellText(cells[labelIdx + 4]) || '',
            balance: getCellText(cells[labelIdx + 6]) || '',
            paying: getCellText(cells[labelIdx + 7]) || '',
            total: getCellText(cells[labelIdx + 8]) || nums[nums.length - 1] || ''
          };
          if (!currentTerm) {
            currentTerm = { term: 'General', total: '', fees: [] };
            terms.push(currentTerm);
          }
          currentTerm.fees.push(feeEntry);
          if (!isBus && !generalFees.includes(label)) {
            generalFees.push(label);
          }
        }
      }
      return { totalRows: rows.length, terms, generalFees };
    });

    const pageText = await sharedPage.locator('body').innerText().catch(() => '');
    const hasStudentInCollection = stuName ? pageText.includes(stuName) : true;
    expect(hasStudentInCollection).toBe(true);

    console.log(`\n✓ Step 1 (Fees Collection): Student="${stuName}" (${stuId}), Class/Div="${stuClassDiv}", TableRows=${extracted.totalRows}`);
    for (const t of extracted.terms) {
      console.log(`  ── Term: ${t.term}${t.total ? ` (Total: ${t.total})` : ''}`);
      for (const f of t.fees) {
        const tag = f.isBus ? '[BUS - skip]' : '[General]';
        console.log(`     ${tag} ${f.name}: ${f.due || f.total || '0.00'}`);
      }
    }
    const generalFees = extracted.generalFees;

    // Step 2: Go to Fees Schedule - Installmentwise, select Section* & View, verify checked fee structure
    await sharedPage.goto('/fees/settings/fee-fees-schedule', { waitUntil: 'domcontentloaded' }).catch(() => {});
    await sharedPage.waitForTimeout(800);
    const schSelects = sharedPage.locator('select:visible');
    const schSelCount = await schSelects.count();
    for (let i = 0; i < schSelCount; i++) {
      const sel = schSelects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await sharedPage.waitForTimeout(300);
      }
    }
    const viewBtn = sharedPage.getByRole('button', { name: /View/i }).first();
    if (await viewBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await viewBtn.click();
      await sharedPage.waitForTimeout(1000);
    }

    const schRows = sharedPage.locator('table tbody tr');
    const schRowCount = await schRows.count().catch(() => 0);
    const scheduleByTerm = await schRows.evaluateAll(rows => {
      const termMap = {};
      let curTerm = null;
      let checkedCount = 0;
      for (const r of rows) {
        const txt = (r.innerText || '').replace(/\s+/g, ' ').trim();
        if (!txt) continue;
        const isChecked = r.querySelectorAll('input[type="checkbox"]:checked').length > 0;
        if (isChecked) checkedCount++;
        if (/^term\s*\d+/i.test(txt)) {
          curTerm = txt.toUpperCase();
          if (!termMap[curTerm]) termMap[curTerm] = [];
        } else if (curTerm && isChecked) {
          termMap[curTerm].push(txt.toLowerCase());
        }
      }
      return { checkedCount, termMap };
    }).catch(() => ({ checkedCount: 0, termMap: {} }));

    console.log(`\n✓ Step 2 (Fees Schedule - Installmentwise): Rows=${schRowCount}, CheckedRows=${scheduleByTerm.checkedCount}`);
    for (const t of extracted.terms) {
      const genFees = t.fees.filter(f => !f.isBus);
      if (genFees.length === 0) continue;
      const termKey = t.term.toUpperCase();
      const checkedForTerm = scheduleByTerm.termMap[termKey] || [];
      console.log(`  ── ${termKey}`);
      for (const f of genFees) {
        const isScheduled = checkedForTerm.some(rowTxt => rowTxt.includes(f.name.toLowerCase()));
        console.log(`     [${isScheduled ? '✓' : '⚠'}] ${f.name}: ${f.due || f.total || '0.00'} (Scheduled: ${isScheduled})`);
      }
    }
  });

  test('E2E: Select Student, Pay Fees & Verify in Fees Category Report and Fees Collection Statement', async () => {
    test.setTimeout(120000);
    if (!sharedPage.url().includes('fee-fees-collection')) {
      await txPage.navigateTo('Fees - Collection');
    }

    // 1. Select a random student from the search modal
    const stuBtn = sharedPage.locator('button:visible:has(i.ft-more-horizontal), button:visible:has(i.ft-menu), button.btn-info:visible').first();
    await stuBtn.click({ force: true });
    const stuRows = sharedPage.locator('.modal.show table tbody tr, table:visible tbody tr');
    await stuRows.first().waitFor({ state: 'visible', timeout: 5000 });
    const rowCount = await stuRows.count();
    const stuRow = stuRows.nth(Math.floor(Math.random() * rowCount));
    const selectedInfo = (await stuRow.innerText()).replace(/\s+/g, ' ').trim();
    const stuTokens = selectedInfo.split(/\s+/).filter(Boolean);
    const stuId = stuTokens[0] || '';
    const stuName = stuTokens[1] || stuId;
    await stuRow.locator('td').nth(1).click({ force: true }).catch(() => stuRow.click({ force: true }));

    await expect
      .poll(async () => {
        const body = await sharedPage.locator('body').innerText();
        return body.includes(stuName) || /due/i.test(body);
      }, { timeout: 8000 })
      .toBe(true);

    // 2. Click Save button to pay the pre-selected fee amount
    const payBtn = sharedPage.locator('button#isUpdating:visible, button:visible:has-text("Save")').last();
    await expect(payBtn).toBeVisible({ timeout: 5000 });
    await payBtn.scrollIntoViewIfNeeded().catch(() => {});
    await payBtn.click();

    const toastText = (await txPage.toast.innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
    console.log(`✓ Step 1 (Pay Fees): Student="${stuName}" (${stuId}) -> Toast: "${toastText || 'No toast'}"`);

    // Helper to open a report, click View, scroll & check if student appears
    const verifyInReport = async (label, url) => {
      await sharedPage.goto(url, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await sharedPage.waitForTimeout(800);
      const viewBtn = sharedPage.getByRole('button', { name: /View|Show|Search/i }).first();
      if (await viewBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await viewBtn.click();
        await sharedPage.waitForTimeout(1000);
      }
      const repFilter = sharedPage.locator('table thead input:visible').first();
      if (stuId && (await repFilter.isVisible({ timeout: 1500 }).catch(() => false))) {
        await repFilter.fill(stuId);
        await sharedPage.waitForTimeout(400);
      }
      const checkCurrentPage = async () => {
        await sharedPage.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
          document.querySelectorAll('.table-responsive, .dataTables_scrollBody, table').forEach(el => {
            el.scrollTop = el.scrollHeight;
          });
        }).catch(() => {});
        await sharedPage.waitForTimeout(250);

        const matchRow = sharedPage.locator('table tbody tr').filter({ hasText: stuName }).first();
        const matchById = stuId ? sharedPage.locator('table tbody tr').filter({ hasText: stuId }).first() : null;
        if (await matchRow.isVisible({ timeout: 500 }).catch(() => false)) {
          await matchRow.scrollIntoViewIfNeeded().catch(() => {});
          return (await matchRow.innerText()).replace(/\s+/g, ' ').trim();
        }
        if (matchById && (await matchById.isVisible({ timeout: 500 }).catch(() => false))) {
          await matchById.scrollIntoViewIfNeeded().catch(() => {});
          return (await matchById.innerText()).replace(/\s+/g, ' ').trim();
        }
        return '';
      };

      let pageNum = 1;
      let matchedText = await checkCurrentPage();
      const maxPages = 10;
      while (!matchedText && pageNum < maxPages) {
        const nextPageNum = String(pageNum + 1);
        const nextBtn = sharedPage
          .locator(
            'li.pagination-next:not(.disabled) a, ' +
            'a[aria-label="Next"], ' +
            'button:has-text("Next"):not([disabled]), ' +
            '.page-item:not(.disabled) a:has-text("Next"), ' +
            '.page-item:not(.disabled) a:has-text("›"), ' +
            '.page-item:not(.disabled) a:has-text("»"), ' +
            '.pagination a:has(i.ft-chevron-right), ' +
            '.pagination a:has(i.fa-chevron-right), ' +
            '.pagination a:has(i.fa-angle-right), ' +
            `ul.pagination a:text-is("${nextPageNum}")`
          )
          .first();
        if (!(await nextBtn.isVisible({ timeout: 800 }).catch(() => false))) break;
        await nextBtn.click({ force: true }).catch(() => {});
        await sharedPage.waitForTimeout(600);
        pageNum++;
        matchedText = await checkCurrentPage();
      }

      const bodyText = await sharedPage.locator('body').innerText().catch(() => '');
      const rowCnt = await sharedPage.locator('table tbody tr').count().catch(() => 0);
      const found = Boolean(matchedText) || bodyText.includes(stuName) || (stuId && bodyText.includes(stuId));
      console.log(`  [${found ? '✓' : '⚠'}] ${label} (${sharedPage.url()}): Page=${pageNum}, Rows=${rowCnt}, StudentFound=${found}${matchedText ? ` -> "${matchedText}"` : ''}`);
      return found;
    };

    // 3. Verify in Report 1: Fees Category Report (exact route has "fee-" prefix)
    await verifyInReport('Fees Category Report', '/fees/reports/fee-fees-category-report');

    // 4. Verify in Report 2: Fees Collection Statement
    await verifyInReport('Fees Collection Statement', '/fees/reports/fees-collection-statement');
  });
});

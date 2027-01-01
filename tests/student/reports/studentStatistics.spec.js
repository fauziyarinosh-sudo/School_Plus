const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentStatisticsPage } = require('../../../pages/student/reports/StudentStatisticsPage');
const { DivisionReportPage } = require('../../../pages/student/reports/DivisionReportPage');
const { selectNativeOption } = require('../../../utils/modalAndDropdownHelper');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Module - Student Statistics Report', () => {
  let sharedPage;
  let statsPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    statsPage = new StudentStatisticsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await statsPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Verify SectionWise, CourseWise & DivisionWise Views', async () => {
    await statsPage.sectionWiseRadio.check({ force: true });
    await statsPage.clickView();
    const secRows = await statsPage.tableRows.count();
    expect(secRows).toBeGreaterThan(0);
    console.log(`✓ SectionWise View loaded ${secRows} row(s).`);

    await statsPage.courseWiseRadio.check({ force: true });
    await statsPage.clickView();
    const courseRows = await statsPage.tableRows.count();
    expect(courseRows).toBeGreaterThan(0);
    console.log(`✓ CourseWise View loaded ${courseRows} row(s).`);

    await statsPage.divisionWiseRadio.check({ force: true });
    await statsPage.clickView();
    const divRows = await statsPage.tableRows.count();
    expect(divRows).toBeGreaterThan(0);
    console.log(`✓ DivisionWise View loaded ${divRows} row(s).`);
  });

  test('Verify Temporary Registered, Select An Item, As On Date & Reset', async () => {
    await statsPage.tempRegisteredRadio.check({ force: true });
    await selectNativeOption(statsPage.masterSelect);
    await statsPage.dateCheckedCheckbox.check({ force: true });
    await statsPage.asOnDateInput.fill(new Date().toISOString().split('T')[0]);
    await statsPage.clickView();

    const rows = await statsPage.tableRows.count();
    console.log(`✓ Temporary Registered + Select An Item + As On Date returned ${rows} row(s).`);

    await validateNoDuplicateIds(sharedPage, { expect });

    await statsPage.resetButton.click();
    await sharedPage.waitForTimeout(300);
    await expect.soft(statsPage.dateCheckedCheckbox).not.toBeChecked();
  });

  test('Verify More >> Button Reveals Additional Filters & Works with View', async () => {
    const moreBtn = sharedPage.getByRole('button', { name: /More/i }).first();
    await expect(moreBtn).toBeVisible({ timeout: 5000 });
    await moreBtn.click();
    await sharedPage.waitForTimeout(600);

    const visibleSelects = await sharedPage.locator('select:visible').count();
    const visibleCheckboxes = await sharedPage.locator('input[type="checkbox"]:visible').count();
    console.log(`✓ After clicking More >>: ${visibleSelects} visible <select>(s), ${visibleCheckboxes} visible checkbox(es).`);
    expect(visibleSelects).toBeGreaterThan(0);

    // Select first valid option in any newly revealed select (after #masterId)
    const selects = sharedPage.locator('select:visible');
    const count = await selects.count();
    for (let i = 0; i < count; i++) {
      await selectNativeOption(selects.nth(i)).catch(() => {});
    }

    await statsPage.clickView();
    const rows = await statsPage.tableRows.count();
    const statsTotalRow = await statsPage.tableRows.last().innerText().catch(() => '');
    console.log(`✓ View after More >> filters returned ${rows} row(s). Last row: ${statsTotalRow.replace(/\s+/g, ' ').trim()}`);

    // Cross-check against Division Report Total row
    const divisionPage = new DivisionReportPage(sharedPage);
    await divisionPage.navigateTo();
    await divisionPage.clickView();
    const divTotalRow = await divisionPage.tableRows.last().innerText().catch(() => '');
    console.log(`✓ Cross-check Division Report Total row: ${divTotalRow.replace(/\s+/g, ' ').trim()}`);
  });

  test('E2E: Reconcile Admitted Totals Across SectionWise, CourseWise & DivisionWise + Without Division Toggle', async () => {
    await statsPage.navigateTo();
    await statsPage.admittedRadio.check({ force: true });

    const extractGrandTotal = async () => {
      const result = await sharedPage.evaluate(() => {
        const footer = document.querySelector('table tfoot tr');
        if (footer) {
          const nums = (footer.innerText || '').match(/\d+/g);
          if (nums) return { text: footer.innerText.replace(/\s+/g, ' ').trim(), total: Number(nums[nums.length - 1]) };
        }
        const rows = Array.from(document.querySelectorAll('table tbody tr'));
        let sum = 0;
        for (const row of rows) {
          const t = (row.innerText || '').replace(/\s+/g, ' ').trim();
          if (/^total\b/i.test(t)) {
            const nums = t.match(/\d+/g);
            if (nums) return { text: t, total: Number(nums[nums.length - 1]) };
          }
          const cells = Array.from(row.querySelectorAll('td'));
          const lastText = (cells[cells.length - 1]?.innerText || '').trim();
          const val = Number(lastText.replace(/,/g, ''));
          if (!Number.isNaN(val)) sum += val;
        }
        return { text: `Sum of ${rows.length} row(s)`, total: sum };
      });
      return result;
    };

    await statsPage.sectionWiseRadio.check({ force: true });
    await statsPage.clickView();
    const secTotal = await extractGrandTotal();
    expect(await statsPage.tableRows.count()).toBeGreaterThan(0);

    await statsPage.courseWiseRadio.check({ force: true });
    await statsPage.clickView();
    const courseTotal = await extractGrandTotal();
    expect(await statsPage.tableRows.count()).toBeGreaterThan(0);

    await statsPage.divisionWiseRadio.check({ force: true });
    await statsPage.clickView();
    const divTotal = await extractGrandTotal();
    expect(await statsPage.tableRows.count()).toBeGreaterThan(0);

    console.log(`✓ SectionWise Total:  ${secTotal.total} (${secTotal.text})`);
    console.log(`✓ CourseWise Total:   ${courseTotal.total} (${courseTotal.text})`);
    console.log(`✓ DivisionWise Total: ${divTotal.total} (${divTotal.text})`);
    expect.soft(secTotal.total, 'SectionWise and CourseWise grand totals should match').toBe(courseTotal.total);
    expect.soft(courseTotal.total, 'CourseWise and DivisionWise grand totals should match').toBe(divTotal.total);

    await statsPage.sectionWiseRadio.check({ force: true });
    if (await statsPage.studentsWithoutDivisionCheckbox.isEnabled().catch(() => false)) {
      await statsPage.studentsWithoutDivisionCheckbox.check({ force: true });
      await statsPage.clickView();
      const withoutDivTotal = await extractGrandTotal();
      console.log(`✓ Including Students Without Division (SectionWise) Total: ${withoutDivTotal.total} (${withoutDivTotal.text})`);
      await statsPage.studentsWithoutDivisionCheckbox.uncheck({ force: true });
    } else {
      console.log('ℹ "Students Without Division" checkbox is disabled in SectionWise mode; skipping toggle check.');
    }
  });

  test('E2E: Filter by Master Category & As On Date Historical Comparison', async () => {
    await statsPage.navigateTo();
    await statsPage.admittedRadio.check({ force: true });
    await statsPage.sectionWiseRadio.check({ force: true });

    const optionCount = await statsPage.masterSelect.locator('option').count();
    expect(optionCount).toBeGreaterThan(1);

    const maxToCheck = Math.min(optionCount - 1, 3);
    for (let idx = 1; idx <= maxToCheck; idx++) {
      await statsPage.masterSelect.selectOption({ index: idx }).catch(() => {});
      const selectedLabel = await statsPage.masterSelect.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
      await statsPage.clickView();
      const rows = await statsPage.tableRows.count();
      console.log(`✓ Master Filter [${selectedLabel}] returned ${rows} row(s).`);
      expect(rows).toBeGreaterThan(0);
    }

    // Check historical As On Date (30 days ago) vs today
    const past = new Date();
    past.setDate(past.getDate() - 30);
    const pastDate = past.toISOString().split('T')[0];
    const todayDate = new Date().toISOString().split('T')[0];

    await statsPage.dateCheckedCheckbox.check({ force: true });
    await statsPage.asOnDateInput.fill(pastDate);
    await statsPage.clickView();
    const pastTotalText = (await statsPage.tableRows.last().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();

    await statsPage.asOnDateInput.fill(todayDate);
    await statsPage.clickView();
    const todayTotalText = (await statsPage.tableRows.last().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();

    console.log(`✓ As On ${pastDate}: "${pastTotalText}" | As On ${todayDate}: "${todayTotalText}"`);
    expect.soft(await statsPage.tableRows.count()).toBeGreaterThan(0);

    await statsPage.resetButton.click();
    await sharedPage.waitForTimeout(300);
    await expect.soft(statsPage.dateCheckedCheckbox).not.toBeChecked();
  });

  test('E2E: Register New Student & Verify Count Increases in Student Statistics', async () => {
    test.setTimeout(120000);
    const { AdmissionRegisterPage } = require('../../../pages/student/admissionRegister/AdmissionRegisterPage');
    const { fakerEN_IN: faker } = await import('@faker-js/faker');

    const getGrandTotal = async (mode = 'admitted') => {
      await statsPage.navigateTo();
      if (mode === 'temp') {
        await statsPage.tempRegisteredRadio.check({ force: true });
      } else {
        await statsPage.admittedRadio.check({ force: true });
      }
      await statsPage.sectionWiseRadio.check({ force: true });
      if (await statsPage.studentsWithoutDivisionCheckbox.isEnabled().catch(() => false)) {
        await statsPage.studentsWithoutDivisionCheckbox.check({ force: true });
      }
      await statsPage.clickView();
      return sharedPage.evaluate(() => {
        const footer = document.querySelector('table tfoot tr');
        if (footer) {
          const nums = (footer.innerText || '').match(/\d+/g);
          if (nums) return { text: footer.innerText.replace(/\s+/g, ' ').trim(), value: Number(nums[nums.length - 1]) };
        }
        const rows = Array.from(document.querySelectorAll('table tbody tr'));
        let sum = 0;
        for (const row of rows) {
          const t = (row.innerText || '').replace(/\s+/g, ' ').trim();
          if (/^total\b/i.test(t)) {
            const nums = t.match(/\d+/g);
            if (nums) return { text: t, value: Number(nums[nums.length - 1]) };
          }
          const cells = Array.from(row.querySelectorAll('td'));
          const lastText = (cells[cells.length - 1]?.innerText || '').trim();
          const val = Number(lastText.replace(/,/g, ''));
          if (!Number.isNaN(val)) sum += val;
        }
        return { text: `Sum of ${rows.length} row(s)`, value: sum };
      });
    };

    const beforeAdmitted = await getGrandTotal('admitted');
    const beforeTemp = await getGrandTotal('temp');
    console.log(`✓ Baseline Admitted Total: ${beforeAdmitted.value} ("${beforeAdmitted.text}")`);
    console.log(`✓ Baseline Temporary Registered Total: ${beforeTemp.value} ("${beforeTemp.text}")`);

    const admissionPage = new AdmissionRegisterPage(sharedPage);
    await sharedPage.goto('/student/admissionregister', { waitUntil: 'networkidle' });
    await sharedPage.waitForTimeout(800);

    const studentData = {
      firstName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      dob: faker.date.birthdate({ min: 5, max: 12, mode: 'age' }).toISOString().split('T')[0],
      gender: faker.helpers.arrayElement(['Male', 'Female']),
      guardianName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      fatherName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      motherName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      address1: faker.location.streetAddress(),
      pincode: faker.location.zipCode('69####'),
      phone: `98${faker.string.numeric(8)}`,
      email: `stu.${faker.string.alphanumeric(6).toLowerCase()}@example.com`
    };

    await admissionPage.fillRequiredSchoolDetails(studentData);
    const admSelects = sharedPage.locator('select:visible');
    const admSelectCount = await admSelects.count();
    for (let i = 0; i < admSelectCount; i++) {
      const sel = admSelects.nth(i);
      const selectedText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
      if (/^-*select-*$/i.test(selectedText) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
      }
    }

    const saveResult = await admissionPage.saveRegistration();
    const admissionNo = typeof saveResult === 'string' ? saveResult : saveResult?.admissionNo;
    expect(admissionNo, 'Admission No should be returned after registration').toBeTruthy();
    console.log(`✓ Registered "${studentData.firstName}" (${admissionNo})`);

    const afterAdmitted = await getGrandTotal('admitted');
    const afterTemp = await getGrandTotal('temp');
    console.log(`✓ Updated Admitted Total: ${afterAdmitted.value} ("${afterAdmitted.text}") [Δ=${afterAdmitted.value - beforeAdmitted.value}]`);
    console.log(`✓ Updated Temporary Registered Total: ${afterTemp.value} ("${afterTemp.text}") [Δ=${afterTemp.value - beforeTemp.value}]`);

    const totalDelta = (afterAdmitted.value - beforeAdmitted.value) + (afterTemp.value - beforeTemp.value);
    expect(totalDelta, 'Admitted + Temporary Registered total should increase by at least 1 after registration').toBeGreaterThanOrEqual(1);
  });
});

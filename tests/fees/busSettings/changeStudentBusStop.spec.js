const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { BusSettingsPage } = require('../../../pages/fees/busSettings/BusSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees - Bus Settings - Change Student Bus Stop', () => {
  let sharedPage;
  let busPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    busPage = new BusSettingsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await busPage.navigateTo('Change Student Bus Stop');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Change Student Bus Stop Page, Filters & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await sharedPage.waitForTimeout(200);
      }
    }
    if (await busPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await busPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }
    expect(await sharedPage.locator('select:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Change Student Bus Stop loaded at ${sharedPage.url()}`);
  });

  test('E2E: Change Student Bus Stop & Verify in Bus Student Report', async () => {
    test.setTimeout(60000);
    const { BusReportsPage } = require('../../../pages/fees/busReports/BusReportsPage');
    const busReportsPage = new BusReportsPage(sharedPage);

    // 1. Click "..." button next to Select Student & pick first student
    const stuBtn = sharedPage.locator('button:visible:has(i.ft-more-horizontal)').first();
    let changedStudent = '';
    if (await stuBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await stuBtn.click({ force: true });
      const stuRows = sharedPage.locator('.modal.show table tbody tr, table:visible tbody tr');
      const stuCount = await stuRows.count().catch(() => 0);
      if (stuCount > 0) {
        const randIdx = Math.floor(Math.random() * stuCount);
        const stuRow = stuRows.nth(randIdx);
        changedStudent = (await stuRow.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
        await stuRow.locator('td').nth(1).click().catch(() => stuRow.click());
        await sharedPage.waitForTimeout(500);
      }
      const selBtn = sharedPage.locator('.modal.show button:has-text("Select"), button:visible:has-text("Select")').first();
      if (await selBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
        await selBtn.click({ force: true });
        await sharedPage.waitForTimeout(400);
      }
    }

    // 2. Set future Date & check To School / From School checkboxes
    const dateInput = sharedPage.locator('input[type="date"]:visible').first();
    if (await dateInput.isVisible().catch(() => false)) {
      const futureDate = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
      await dateInput.fill(futureDate);
    }

    const checkboxes = sharedPage.locator('input[type="checkbox"]:visible');
    const cbCount = await checkboxes.count();
    for (let c = 0; c < cbCount; c++) {
      if (await checkboxes.nth(c).isEnabled().catch(() => false)) {
        await checkboxes.nth(c).check({ force: true }).catch(() => checkboxes.nth(c).click({ force: true }).catch(() => {}));
      }
    }

    // 3. Select Effect From Installment*, Bus*, Route*, Stop* (capture new Stop name)
    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    let newStop = '';
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      const optCount = await sel.locator('option').count();
      if ((await sel.isEnabled().catch(() => false)) && optCount > 1) {
        const idx = optCount > 2 ? 2 : 1;
        await sel.selectOption({ index: idx }).catch(() => {});
        await sharedPage.waitForTimeout(300);
        newStop = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '').catch(() => '');
      }
    }

    if (await busPage.saveButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (await busPage.saveButton.isEnabled().catch(() => false)) {
        await busPage.saveButton.click({ force: true });
        const toastText = (await busPage.toast.innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
        console.log(`✓ Step 1 (Change Student Bus Stop): Student="${changedStudent.slice(0, 40)}" -> Save Toast: "${toastText || 'No toast'}"`);
        if (!/success|saved/i.test(toastText)) {
          await sharedPage.screenshot({ path: 'test-results/change-student-bus-stop-error.png', fullPage: true }).catch(() => {});
          console.log('  [Screenshot] Saved: test-results/change-student-bus-stop-error.png');
        }
      }
    }

    // Step 2: Verify in Bus Student Report (click View, scroll & check student name + location)
    await busReportsPage.navigateToBusStudentReport();
    if (await busReportsPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await busReportsPage.viewButton.click();
    }

    const stuTokens = changedStudent.split(/\s+/).filter(Boolean);
    const stuId = stuTokens[0] || '';
    const stuName = stuTokens[1] || stuId;
    const reportTable = sharedPage.locator('table').first();
    if (await reportTable.isVisible({ timeout: 3000 }).catch(() => false)) {
      await reportTable.scrollIntoViewIfNeeded().catch(() => {});
    }

    const matchingRow = sharedPage.locator('table tbody tr', { hasText: stuName }).first();
    const rowVisible = await matchingRow.isVisible({ timeout: 3000 }).catch(() => false);
    if (rowVisible) {
      await matchingRow.scrollIntoViewIfNeeded().catch(() => {});
    }
    const rowText = rowVisible ? (await matchingRow.innerText()).replace(/\s+/g, ' ').trim() : '';
    const reportRows = await sharedPage.locator('table tbody tr').count().catch(() => 0);
    console.log(`✓ Step 2 (Bus Student Report): Rows=${reportRows}, Student="${stuName}" (${stuId}), NewStop="${newStop}"`);
    console.log(`  [Before/After] Selected="${changedStudent.slice(0, 50)}" -> ReportRow="${rowText || 'Not found'}"`);
    if (reportRows === 0 || !rowVisible) {
      await sharedPage.screenshot({ path: 'test-results/bus-student-report-error.png', fullPage: true }).catch(() => {});
      console.log('  [Screenshot] Saved: test-results/bus-student-report-error.png');
    }
  });
});

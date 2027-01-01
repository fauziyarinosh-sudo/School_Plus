const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentLeaveReportPage } = require('../../../pages/leaveApplication/reports/StudentLeaveReportPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Leave Application - Student Leave Report', () => {
  let sharedPage;
  let reportPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    reportPage = new StudentLeaveReportPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await reportPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Student Leave Report View & Duplicate IDs', async () => {
    if (await reportPage.viewButton.isVisible().catch(() => false)) {
      await reportPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }
    await validateNoDuplicateIds(sharedPage, { expect });
    const rows = await sharedPage.locator('table tbody tr').count();
    console.log(`✓ Student Leave Report loaded ${rows} row(s).`);
  });
});

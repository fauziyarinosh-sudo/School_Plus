const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StaffLeaveReportPage } = require('../../../pages/leaveApplication/reports/StaffLeaveReportPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Leave Application - Staff Leave Report', () => {
  let sharedPage;
  let reportPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    reportPage = new StaffLeaveReportPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await reportPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Staff Leave Report View & Duplicate IDs', async () => {
    if (await reportPage.viewButton.isVisible().catch(() => false)) {
      await reportPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }
    await validateNoDuplicateIds(sharedPage, { expect });
    const rows = await sharedPage.locator('table tbody tr').count();
    console.log(`✓ Staff Leave Report loaded ${rows} row(s).`);
  });
});

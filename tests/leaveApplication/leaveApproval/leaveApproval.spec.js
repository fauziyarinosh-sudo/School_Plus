const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { LeaveApprovalPage } = require('../../../pages/leaveApplication/leaveApproval/LeaveApprovalPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');
const { verifyRowActionButtons } = require('../../../utils/modalAndDropdownHelper');

test.describe('Leave Application - Leave Approval', () => {
  let sharedPage;
  let approvalPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    approvalPage = new LeaveApprovalPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await approvalPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Leave Approval Table & Duplicate IDs', async () => {
    if (await approvalPage.viewButton.isVisible().catch(() => false)) {
      await approvalPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }
    await validateNoDuplicateIds(sharedPage, { expect });
    const firstRow = sharedPage.locator('table tbody tr').first();
    if (await firstRow.isVisible().catch(() => false)) {
      await verifyRowActionButtons(firstRow, { expect });
    }
  });
});

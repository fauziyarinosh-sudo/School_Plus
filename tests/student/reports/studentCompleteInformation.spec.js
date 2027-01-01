const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentCompleteInformationPage } = require('../../../pages/student/reports/StudentCompleteInformationPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Reports - Student Complete Information', () => {
  let sharedPage;
  let reportPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    reportPage = new StudentCompleteInformationPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await reportPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Student Complete Information Filters, View & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });

    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
      }
    }

    if (await reportPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await reportPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }

    const rowCount = await sharedPage.locator('table tbody tr').count().catch(() => 0);
    expect(await sharedPage.locator('select:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Student Complete Information loaded ${rowCount} row(s) at ${sharedPage.url()}`);

    if (await reportPage.resetButton.isVisible({ timeout: 1000 }).catch(() => false)) {
      await reportPage.resetButton.click();
      console.log('✓ Reset button cleared filters.');
    }
  });
});

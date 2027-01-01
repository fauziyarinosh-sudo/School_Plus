const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { FeesSettingsPage } = require('../../../pages/fees/feesSettings/FeesSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees Settings - Student Fees Add or Less', () => {
  let sharedPage;
  let settingsPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    settingsPage = new FeesSettingsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await settingsPage.navigateTo('/fees/settings/fee-student-fees-addorless');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Student Fees Add or Less Page, Filters & Duplicate IDs', async () => {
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
    if (await settingsPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await settingsPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }
    expect(await sharedPage.locator('select:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Student Fees Add or Less loaded at ${sharedPage.url()}`);
  });
});

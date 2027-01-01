const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { TabGradingScaleSettingsPage } = require('../../../pages/tabulation/settings/TabGradingScaleSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Tabulation - Grading Scale Settings', () => {
  let sharedPage;
  let settingsPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    settingsPage = new TabGradingScaleSettingsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await settingsPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Grading Scale Settings Page & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const hasContent = await sharedPage.locator('select:visible, input:visible, button:visible, table:visible').first().isVisible().catch(() => false);
    expect(hasContent).toBe(true);
    console.log(`✓ Grading Scale Settings loaded at ${sharedPage.url()}`);
  });
});

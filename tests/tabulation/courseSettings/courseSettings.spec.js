const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { CourseSettingsPage } = require('../../../pages/tabulation/courseSettings/CourseSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Tabulation - Course Settings', () => {
  let sharedPage;
  let courseSettingsPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    courseSettingsPage = new CourseSettingsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await courseSettingsPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Course Settings Menu & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const hasContent = await sharedPage.locator('a:visible, select:visible, button:visible, table:visible').first().isVisible().catch(() => false);
    expect(hasContent).toBe(true);
    console.log(`✓ Course Settings loaded at ${sharedPage.url()}`);
  });
});

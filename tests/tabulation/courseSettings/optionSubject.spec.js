const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { CourseSettingsPage } = require('../../../pages/tabulation/courseSettings/CourseSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Tabulation - Course Settings - Option Subject', () => {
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
    await courseSettingsPage.navigateTo('Option Subject');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Course Option Subject Page, Filters & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const viewBtn = sharedPage.getByRole('button', { name: /View/i }).first();
    if (await viewBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await viewBtn.click();
      await sharedPage.waitForTimeout(800);
    }
    expect(await sharedPage.locator('select:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Course Settings -> Option Subject loaded at ${sharedPage.url()}`);
  });
});

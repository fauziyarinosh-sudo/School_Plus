const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { AnecdotalReportPage } = require('../../../pages/anecdotal/anecdotalReport/AnecdotalReportPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Anecdotal Module - Anecdotal Report', () => {
  let sharedPage;
  let reportPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    reportPage = new AnecdotalReportPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await reportPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Anecdotal Report Page & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const hasFilterOrTable = await sharedPage.locator('select:visible, table:visible, button:visible').first().isVisible().catch(() => false);
    expect(hasFilterOrTable).toBe(true);
  });
});

const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { FeesTransactionsPage } = require('../../../pages/fees/transactions/FeesTransactionsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees - Transactions - Miscellaneous Fees Collection', () => {
  let sharedPage;
  let txPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    txPage = new FeesTransactionsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await txPage.navigateTo('Miscellaneous Fees - Collection');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Miscellaneous Fees Collection Page, Filters & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    expect(await sharedPage.locator('select:visible, input:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Miscellaneous Fees Collection loaded at ${sharedPage.url()}`);
  });
});

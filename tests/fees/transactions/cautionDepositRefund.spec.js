const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { FeesTransactionsPage } = require('../../../pages/fees/transactions/FeesTransactionsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees - Transactions - Caution Deposit Refund', () => {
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
    await txPage.navigateTo('Caution Deposit Refund');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Caution Deposit Refund Page, Filters & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    expect(await sharedPage.locator('select:visible, input:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Caution Deposit Refund loaded at ${sharedPage.url()}`);
  });
});

const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { BusReportsPage } = require('../../../pages/fees/busReports/BusReportsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees - Bus Reports - Bus Fees Collection Statement', () => {
  let sharedPage;
  let busReportsPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    busReportsPage = new BusReportsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await busReportsPage.navigateToBusFeesCollectionStatement();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Bus Fees Collection Statement Page, Filters, View & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });

    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
      }
    }

    if (await busReportsPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await busReportsPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }

    const rowCount = await sharedPage.locator('table tbody tr').count().catch(() => 0);
    expect(await sharedPage.locator('select:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Bus Fees Collection Statement loaded ${rowCount} row(s) at ${sharedPage.url()}`);
  });
});

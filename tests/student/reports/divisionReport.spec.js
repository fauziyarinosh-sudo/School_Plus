const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { DivisionReportPage } = require('../../../pages/student/reports/DivisionReportPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Module - Division Report', () => {
  let sharedPage;
  let divisionPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    divisionPage = new DivisionReportPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await divisionPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Verify Default View Loads Division Report Table', async () => {
    await divisionPage.clickView();
    const rows = await divisionPage.tableRows.count();
    expect(rows).toBeGreaterThan(0);
    console.log(`✓ Default Division Report View loaded ${rows} row(s).`);
  });

  test('Verify Include Relieved, Include Transgender & Reset', async () => {
    await divisionPage.includeRelievedCheckbox.check({ force: true });
    await divisionPage.includeTransgenderCheckbox.check({ force: true });
    await divisionPage.clickView();

    const rows = await divisionPage.tableRows.count();
    console.log(`✓ Division Report with Relieved & Transgender loaded ${rows} row(s).`);

    await validateNoDuplicateIds(sharedPage, { expect });

    await divisionPage.resetButton.click();
    await sharedPage.waitForTimeout(300);
    await expect.soft(divisionPage.includeRelievedCheckbox).not.toBeChecked();
    await expect.soft(divisionPage.includeTransgenderCheckbox).not.toBeChecked();
  });
});

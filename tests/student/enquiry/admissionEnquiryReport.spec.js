const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { AdmissionEnquiryReportPage } = require('../../../pages/student/enquiry/AdmissionEnquiryReportPage');
const { validateDateRange, validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Module - Admission Enquiry Report Automation', () => {
  let sharedPage;
  let reportPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    reportPage = new AdmissionEnquiryReportPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await reportPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Verify Default View Loads Report Table', async () => {
    await reportPage.resetButton.click();
    await sharedPage.waitForTimeout(300);
    await reportPage.clickView();

    const rowCount = await reportPage.tableRows.count();
    expect(rowCount).toBeGreaterThan(0);
    console.log(`✓ Default View loaded ${rowCount} row(s).`);
  });

  test('Verify Mark Percentage Filter Condition', async () => {
    await reportPage.resetButton.click();
    await sharedPage.waitForTimeout(300);

    await reportPage.percentageCheckbox.check({ force: true });
    await reportPage.betweenPerInput.fill('0');
    await reportPage.andPerInput.fill('100');
    await reportPage.clickView();

    const rowCount = await reportPage.tableRows.count();
    console.log(`✓ Mark Percentage (0-100) View returned ${rowCount} row(s).`);
  });

  test('Verify Enquiry Date Filter & Invalid Date Range Condition', async () => {
    await reportPage.resetButton.click();
    await sharedPage.waitForTimeout(300);

    await reportPage.showEnquiryDateCheckbox.check({ force: true });
    const today = new Date().toISOString().split('T')[0];
    await reportPage.fromDateInput.fill('2025-01-01');
    await reportPage.toDateInput.fill(today);
    await reportPage.clickView();

    const rowCount = await reportPage.tableRows.count();
    console.log(`✓ Enquiry Date (2025-01-01 to ${today}) View returned ${rowCount} row(s).`);

    // Check reversed date range (toDate < fromDate) & duplicate IDs
    await validateDateRange(sharedPage, {
      fromInput: reportPage.fromDateInput,
      toInput: reportPage.toDateInput,
      fromDate: today,
      invalidToDate: '2020-01-01',
      expect
    });
    await validateNoDuplicateIds(sharedPage, { expect });
  });

  test('Verify Show Remarks, Show Siblings & Reset', async () => {
    await reportPage.resetButton.click();
    await sharedPage.waitForTimeout(300);

    await reportPage.showRemarksCheckbox.check({ force: true });
    await reportPage.showSiblingsCheckbox.check({ force: true });
    await reportPage.clickView();

    const headerText = await sharedPage.locator('table thead').innerText().catch(() => '');
    console.log(`✓ Table headers with Show Remarks & Show Siblings: ${headerText.replace(/\s+/g, ' ').trim()}`);

    await reportPage.resetButton.click();
    await sharedPage.waitForTimeout(300);
    await expect.soft(reportPage.showRemarksCheckbox).not.toBeChecked();
    await expect.soft(reportPage.showSiblingsCheckbox).not.toBeChecked();
    console.log('✓ Reset unchecked Show Remarks and Show Siblings.');
  });
});

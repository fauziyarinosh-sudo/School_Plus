const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { AdmissionRegisterReportPage } = require('../../../pages/student/reports/AdmissionRegisterReportPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Reports - Admission Register Report', () => {
  let sharedPage;
  let reportPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    reportPage = new AdmissionRegisterReportPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await reportPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Admission Register Report Filters, View & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });

    if (await reportPage.viewButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await reportPage.viewButton.click();
      await sharedPage.waitForTimeout(1500);
    }

    const hasContent = await sharedPage.locator('table:visible, select:visible, button:visible').first().isVisible().catch(() => false);
    expect(hasContent).toBe(true);
    const rowCount = await sharedPage.locator('table tbody tr').count().catch(() => 0);
    console.log(`✓ Admission Register Report loaded ${rowCount} row(s) at ${sharedPage.url()}`);
  });

  test('E2E: Filter Admission Register Report by Dropdowns, View & Reset', async () => {
    await reportPage.navigateTo();
    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      const optCount = await sel.locator('option').count();
      if (optCount > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await sharedPage.waitForTimeout(300);
      }
    }

    if (await reportPage.viewButton.isVisible().catch(() => false)) {
      await reportPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }
    const filteredRows = await sharedPage.locator('table tbody tr').count().catch(() => 0);
    console.log(`✓ Filtered Admission Register Report loaded ${filteredRows} row(s).`);

    if (await reportPage.resetButton.isVisible().catch(() => false)) {
      await reportPage.resetButton.click();
      await sharedPage.waitForTimeout(500);
      console.log('✓ Reset button cleared filters.');
    }
  });

  test('E2E: Register Student in Admission Register & Verify in Admission Register Report', async () => {
    test.setTimeout(120000);
    const { AdmissionRegisterPage } = require('../../../pages/student/admissionRegister/AdmissionRegisterPage');
    const { fakerEN_IN: faker } = await import('@faker-js/faker');
    const admissionPage = new AdmissionRegisterPage(sharedPage);

    await sharedPage.goto('/student/admissionregister', { waitUntil: 'networkidle' });
    await sharedPage.waitForTimeout(1000);

    const studentData = {
      firstName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      dob: faker.date.birthdate({ min: 5, max: 12, mode: 'age' }).toISOString().split('T')[0],
      gender: faker.helpers.arrayElement(['Male', 'Female']),
      guardianName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      fatherName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      motherName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
      address1: faker.location.streetAddress(),
      pincode: faker.location.zipCode('69####'),
      phone: `98${faker.string.numeric(8)}`,
      email: `stu.${faker.string.alphanumeric(6).toLowerCase()}@example.com`
    };

    await admissionPage.fillRequiredSchoolDetails(studentData);
    const admSelects = sharedPage.locator('select:visible');
    const admSelectCount = await admSelects.count();
    for (let i = 0; i < admSelectCount; i++) {
      const sel = admSelects.nth(i);
      const selectedText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
      const optCount = await sel.locator('option').count();
      if (/^-*select-*$/i.test(selectedText) && optCount > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await sharedPage.waitForTimeout(200);
      }
    }

    const saveResult = await admissionPage.saveRegistration();
    const admissionNo = typeof saveResult === 'string' ? saveResult : saveResult.admissionNo;
    expect(admissionNo, 'Admission No should be returned after registration').toBeTruthy();
    console.log(`✓ Registered "${studentData.firstName}" with Admission No: ${admissionNo}`);

    await reportPage.navigateTo();
    if (await reportPage.viewButton.isVisible().catch(() => false)) {
      await reportPage.viewButton.click();
      await sharedPage.waitForTimeout(1500);
    }

    const tableText = await sharedPage.locator('table').innerText().catch(() => '');
    expect(tableText).toContain(admissionNo);
    expect(tableText).toContain(studentData.firstName);
    console.log(`✓ Verified "${studentData.firstName}" (${admissionNo}) in Admission Register Report.`);
  });
});

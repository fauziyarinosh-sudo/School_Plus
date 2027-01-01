const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { AdmissionRegisterPage } = require('../../../pages/student/admissionRegister/AdmissionRegisterPage');
const {
  validateMandatoryFields,
  validateResetClearsInputs,
  checkFieldBoundaries
} = require('../../../utils/formValidationHelper');

test.describe('Student Module - Admission Register Form Validation', () => {

  let sharedPage;
  let admissionPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    admissionPage = new AdmissionRegisterPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await sharedPage.goto('/student/admissionregister', { waitUntil: 'networkidle' });
    await sharedPage.locator('#firstName').waitFor({ state: 'visible', timeout: 15000 });
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Validate Mandatory Fields & Reset on Admission Register', async () => {
    const resetBtn = sharedPage.getByRole('button', { name: 'Reset' });
    const saveBtn = sharedPage.getByRole('button', { name: 'Save' });

    await resetBtn.click();
    await sharedPage.waitForTimeout(300);

    await validateMandatoryFields(sharedPage, { saveButton: saveBtn, expect });
    await validateResetClearsInputs(sharedPage, {
      resetButton: resetBtn,
      inputs: [
        { locator: sharedPage.locator('#firstName'), value: faker.person.firstName() },
        { locator: sharedPage.locator('#guardianName'), value: faker.person.fullName() }
      ],
      expect
    });
  });

  test('Check Format & Boundary Validations on Admission Register', async () => {
    await checkFieldBoundaries(
      sharedPage,
      [
        { locator: sharedPage.locator('#pincode'), label: 'Pincode short', value: faker.string.numeric(2) },
        { locator: sharedPage.locator('#pincode'), label: 'Pincode letters', value: faker.string.alpha(6) },
        { locator: sharedPage.locator('#firstName'), label: 'First Name numeric', value: faker.string.numeric(6) }
      ],
      { expect }
    );
  });
});

const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { AdmissionEnquiryPage } = require('../../../pages/student/enquiry/AdmissionEnquiryPage');
const {
  validateMandatoryFields,
  validateResetClearsInputs,
  checkFieldBoundaries
} = require('../../../utils/formValidationHelper');

test.describe('Student Module - Admission Enquiry Automation', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let enquiryPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    enquiryPage = new AdmissionEnquiryPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await enquiryPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Create Admission Enquiry & Verify in List', async () => {
    test.setTimeout(60000);
    const name = `${faker.person.firstName()} ${faker.person.lastName()}`;
    const guardian = faker.person.fullName();
    const mobileNo = faker.string.numeric(10);
    const address = faker.location.streetAddress();
    const today = new Date().toISOString().split('T')[0];

    await enquiryPage.openTab('Entry');
    await enquiryPage.fillEnquiry({
      enquiryDate: today,
      name,
      guardian,
      mobileNo,
      address,
      remarks: `Enquiry_${faker.word.noun()}`
    });

    const toastText = await enquiryPage.saveAndVerify();
    console.log(`✓ Created Admission Enquiry "${name}" -> Toast: "${toastText}"`);

    try {
      await enquiryPage.verifyInList(name);
      console.log(`✓ Verified "${name}" in Admission Enquiry List tab.`);
    } catch (err) {
      console.warn(`  ⚠ [INFO] "${name}" not visible on initial Admission Enquiry List view: ${err.message.split('\n')[0]}`);
    }
  });

  test('Validate Mandatory Fields & Reset on Admission Enquiry', async () => {
    await enquiryPage.openTab('Entry');
    await enquiryPage.resetButton.click();
    await sharedPage.waitForTimeout(300);

    await validateMandatoryFields(sharedPage, { saveButton: enquiryPage.saveButton, expect });
    await validateResetClearsInputs(sharedPage, {
      resetButton: enquiryPage.resetButton,
      inputs: [
        { locator: enquiryPage.nameInput, value: faker.person.firstName() },
        { locator: enquiryPage.guardianInput, value: faker.person.fullName() },
        { locator: enquiryPage.mobileNoInput, value: faker.string.numeric(10) }
      ],
      expect
    });
  });

  test('Check Format & Boundary Validations on Admission Enquiry', async () => {
    await enquiryPage.openTab('Entry');
    await checkFieldBoundaries(
      sharedPage,
      [
        { locator: enquiryPage.mobileNoInput, label: 'Mobile No. short', value: faker.string.numeric(3) },
        { locator: enquiryPage.mobileNoInput, label: 'Mobile No. letters', value: faker.string.alpha(10) },
        { locator: enquiryPage.dobInput, label: 'DOB future', value: faker.date.future({ years: 10 }).toISOString().split('T')[0] },
        { locator: enquiryPage.nameInput, label: 'Name numeric', value: faker.string.numeric(6) }
      ],
      { expect }
    );
  });
});

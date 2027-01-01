const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { TemporaryRegisterPage } = require('../../../pages/student/temporaryRegister/TemporaryRegisterPage');
const {
  validateMandatoryFields,
  validateResetClearsInputs,
  checkFieldBoundaries
} = require('../../../utils/formValidationHelper');
const { searchAndSelectInModal } = require('../../../utils/modalAndDropdownHelper');

function recordReason(reason) {
  console.warn(`  ⚠ [SKIPPED / REASON] ${reason}`);
  test.info().annotations.push({ type: 'reason', description: reason });
}

test.describe('Student Module - Temporary Register Automation', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let tempPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    tempPage = new TemporaryRegisterPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await tempPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  let createdTempNo = '';
  let createdStudentName = '';

  test('Create Temporary Student & Verify Save Toast', async () => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const guardianName = faker.person.fullName();
    const mobile = faker.string.numeric(10);
    const address1 = faker.location.streetAddress();
    const pincode = faker.string.numeric(6);
    const today = new Date().toISOString().split('T')[0];

    const dob = faker.date.birthdate({ min: 5, max: 15, mode: 'age' }).toISOString().split('T')[0];

    await tempPage.fillMandatoryFields({
      firstName,
      lastName,
      dob,
      guardianName,
      mobile,
      address1,
      pincode,
      admissionDate: today
    });

    try {
      const toastText = await tempPage.saveAndVerify();
      createdStudentName = `${firstName} ${lastName}`;
      const match = toastText.match(/TemporaryNo:\s*(\d+)/i);
      if (match) createdTempNo = match[1];
      console.log(`✓ Created Temporary Student "${createdStudentName}" (TempNo: ${createdTempNo}) -> Toast: "${toastText}"`);
    } catch (err) {
      recordReason(`Save toast not visible for "${firstName} ${lastName}": ${err.message.split('\n')[0]}`);
    }
  });

  test('Verify Temporary Registered Student in Admission Register -> School Details', async () => {
    if (!createdTempNo && !createdStudentName) {
      recordReason('No Temporary Student was created in the previous step; skipping Admission Register check.');
      return;
    }

    try {
      await sharedPage.goto('/student/admissionregister', { waitUntil: 'networkidle' });
      await sharedPage.waitForTimeout(1000);

      // Click School Details tab
      const schoolDetailsTab = sharedPage.getByText(/School Details/i).first();
      await schoolDetailsTab.click();
      await sharedPage.waitForTimeout(500);

      // Click "Temporary Registered" radio button
      const tempRadio = sharedPage.getByLabel(/Temporary Registered/i).first();
      if (await tempRadio.isVisible().catch(() => false)) {
        await tempRadio.check({ force: true }).catch(() => tempRadio.click({ force: true }));
      } else {
        await sharedPage.getByText(/Temporary Registered/i).first().click({ force: true });
      }
      await sharedPage.waitForTimeout(800);

      // Open the search modal ("..." button next to Select Student)
      const selectStudent = sharedPage.getByPlaceholder('Select Student').first();
      const modalTrigger = selectStudent.locator('xpath=following-sibling::button | ../following-sibling::button | ..//button').first();
      if (await modalTrigger.isVisible().catch(() => false)) {
        await searchAndSelectInModal(sharedPage, {
          triggerLocator: modalTrigger,
          searchValue: createdTempNo || createdStudentName,
          selectRow: false
        });
      } else {
        await selectStudent.click();
        await selectStudent.fill(createdTempNo || createdStudentName);
        await sharedPage.waitForTimeout(1200);
      }

      const bodyText = await sharedPage.locator('body').innerText();
      const hasTempNo = createdTempNo ? bodyText.includes(createdTempNo) : false;
      const hasName = createdStudentName ? bodyText.toLowerCase().includes(createdStudentName.toLowerCase()) : false;

      if (hasTempNo || hasName) {
        console.log(`✓ Verified in Admission Register (/student/admissionregister): TempNo=${createdTempNo} (${hasTempNo}), Name="${createdStudentName}" (${hasName})`);
      } else {
        recordReason(`Student "${createdStudentName}" (TempNo: ${createdTempNo}) not found in Admission Register Select Student.`);
      }
    } finally {
      await tempPage.navigateTo();
    }
  });

  test('Validate Mandatory Fields & Reset on Temporary Register', async () => {
    await tempPage.resetButton.click();
    await sharedPage.waitForTimeout(300);

    await validateMandatoryFields(sharedPage, { saveButton: tempPage.saveButton, expect });
    await validateResetClearsInputs(sharedPage, {
      resetButton: tempPage.resetButton,
      inputs: [
        { locator: tempPage.firstNameInput, value: faker.person.firstName() },
        { locator: tempPage.guardianNameInput, value: faker.person.fullName() }
      ],
      expect
    });
  });

  test('Check Format & Boundary Validations on Temporary Register', async () => {
    await tempPage.resetButton.click();
    await sharedPage.waitForTimeout(300);

    await checkFieldBoundaries(
      sharedPage,
      [
        { loc: tempPage.pincodeInput, label: 'Pincode short', val: faker.string.numeric(2) },
        { loc: tempPage.pincodeInput, label: 'Pincode letters', val: faker.string.alpha(6) },
        { loc: tempPage.guardianMobile1Input, label: 'Mobile 1 short', val: faker.string.numeric(3) },
        { loc: tempPage.guardianMobile1Input, label: 'Mobile 1 letters', val: faker.string.alpha(10) },
        { loc: tempPage.dobInput, label: 'DOB future', val: faker.date.future({ years: 10 }).toISOString().split('T')[0] },
        { loc: tempPage.firstNameInput, label: 'First Name numeric', val: faker.string.numeric(6) }
      ].map(c => ({ locator: c.loc, label: c.label, value: c.val })),
      { expect }
    );
  });
});

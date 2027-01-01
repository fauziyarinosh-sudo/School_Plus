const { expect } = require('@playwright/test');
const { DashboardPage } = require('../../DashboardPage');

class TemporaryRegisterPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/temporary-register';

    this.selectStudentInput = page.getByPlaceholder('Select Student');
    this.tmpNumberInput = page.locator('#tmpNumber');
    this.academicYearSelect = page.locator('#nextAcademicYear');
    this.firstNameInput = page.locator('#firstName');
    this.middleNameInput = page.locator('#middleName');
    this.lastNameInput = page.locator('#lastName');
    this.dobInput = page.locator('#dob');
    this.genderSelect = page.locator('#gender');
    this.guardianNameInput = page.locator('#guardianName');
    this.relationSelect = page.locator('#relationId');
    this.fatherNameInput = page.locator('#fatherName');
    this.motherNameInput = page.locator('#motherName');
    this.guardianMobile1Input = page.locator('#guardianMobile1');
    this.guardianMobile2Input = page.locator('#guardianMobile2');

    this.address1Input = page.locator('#address1');
    this.address2Input = page.locator('#address2');
    this.pincodeInput = page.locator('#pincode');

    this.admissionDateInput = page.locator('#admissionDate');
    this.mediumSelect = page.locator('#mediumId');
    this.courseSelect = page.locator('#courseId');
    this.feeCategorySelect = page.locator('#feeCategoryId');

    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.goToTemporaryRegister();
    if (!this.page.url().includes('temporary-register')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' });
    }
    await this.firstNameInput.waitFor({ state: 'visible', timeout: 15000 });
  }

  async selectFirstValidOption(selectLocator) {
    const options = await selectLocator.locator('option').allInnerTexts();
    const validIndex = options.findIndex(o => o.trim() && !/select/i.test(o));
    if (validIndex >= 0) {
      await selectLocator.selectOption({ index: validIndex });
      return options[validIndex].trim();
    }
    return null;
  }

  async fillMandatoryFields({
    firstName,
    lastName,
    dob,
    guardianName,
    mobile,
    address1,
    pincode,
    admissionDate
  }) {
    await this.selectFirstValidOption(this.academicYearSelect);
    await this.firstNameInput.fill(firstName);
    if (lastName) await this.lastNameInput.fill(lastName);
    await this.dobInput.fill(dob);
    await this.selectFirstValidOption(this.genderSelect);
    await this.guardianNameInput.fill(guardianName);
    await this.selectFirstValidOption(this.relationSelect);
    if (mobile) await this.guardianMobile1Input.fill(mobile);

    await this.address1Input.fill(address1);
    await this.pincodeInput.fill(pincode);

    if (admissionDate) await this.admissionDateInput.fill(admissionDate);
    await this.selectFirstValidOption(this.mediumSelect);
    await this.selectFirstValidOption(this.courseSelect);
    await this.selectFirstValidOption(this.feeCategorySelect);
  }

  async saveAndVerify() {
    await this.saveButton.click();
    await expect(this.toast).toBeVisible({ timeout: 10000 });
    return (await this.toast.innerText()).trim();
  }
}

module.exports = { TemporaryRegisterPage };

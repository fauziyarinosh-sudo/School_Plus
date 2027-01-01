const { expect } = require('@playwright/test');
const { DashboardPage } = require('../../DashboardPage');

class AdmissionEnquiryPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/enquiry/admission-enquiry';

    this.enquiryNoInput = page.locator('#enquiryNo');
    this.enquiryDateInput = page.locator('#enquiryDate');
    this.nameInput = page.locator('#name');
    this.guardianInput = page.locator('#guardian');
    this.mobileNoInput = page.locator('#mobileNo');
    this.addressInput = page.locator('#address');
    this.dobInput = page.locator('#dob');
    this.genderSelect = page.locator('#gender');
    this.courseSelect = page.locator('#courseId');
    this.academicYearSelect = page.locator('#enquiryAcademicYrId');
    this.remarksInput = page.locator('#remarks');

    this.saveButton = page.locator('#isUpdating');
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.goToAdmissionEnquiry();
    if (!this.page.url().includes('admission-enquiry')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' });
    }
    await this.nameInput.waitFor({ state: 'visible', timeout: 15000 });
  }

  async openTab(tabName) {
    const tab = this.page.getByText(tabName, { exact: true }).last();
    await tab.click();
    await this.page.waitForTimeout(800);
  }

  async fillEnquiry({ enquiryDate, name, guardian, mobileNo, address, remarks }) {
    if (enquiryDate) await this.enquiryDateInput.fill(enquiryDate);
    if (name) await this.nameInput.fill(name);
    if (guardian) await this.guardianInput.fill(guardian);
    if (mobileNo) await this.mobileNoInput.fill(mobileNo);
    if (address) await this.addressInput.fill(address);
    if (remarks) await this.remarksInput.fill(remarks);
  }

  async saveAndVerify() {
    await this.saveButton.click();
    await expect(this.toast).toBeVisible({ timeout: 10000 });
    return (await this.toast.innerText()).trim();
  }

  async verifyInList(nameText) {
    await this.openTab('List');
    const nameFilter = this.page.getByPlaceholder('Name').first();
    if (await nameFilter.isVisible().catch(() => false)) {
      await nameFilter.fill(nameText);
      await this.page.waitForTimeout(800);
    }

    const row = this.page.locator('table tbody tr').filter({ hasText: nameText }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    return row;
  }
}

module.exports = { AdmissionEnquiryPage };

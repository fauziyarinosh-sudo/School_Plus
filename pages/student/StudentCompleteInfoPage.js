// Page Object for Student -> Reports -> Student Complete Information
const { expect } = require('@playwright/test');

class StudentCompleteInfoPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // Student Lookup button on report page
    this.studentLookupBtn = page.locator('button:has(i.ft-more-horizontal), button[aria-label="Copy"]').first();
    this.modal = page.locator('.master-modal-content, .custom-modal-wrapper').filter({ has: page.locator('h5:has-text("Select Student")') }).first();
    this.modalNameInput = this.modal.locator('input#Name, input[placeholder="Name"]').first();
    this.modalAdmissionNoInput = this.modal.locator('input#Admission\\ No, input[placeholder="Admission No"]').first();
    this.modalSearchContainsRadio = this.modal.locator('label[for="searchContains"]').first();
    this.modalSearchStartsWithRadio = this.modal.locator('label[for="searchStartsWith"]').first();
  }

  /**
   * Navigate directly or verify on report page
   */
  async navigateTo() {
    await this.page.goto('/student/report/StudentCompleteInformation');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Navigate to Student Profile-Reception report page
   */
  async navigateToProfileReception() {
    const link = this.page.locator('a:has-text("Student Profile-Reception")').first();
    await link.click({ force: true });
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Open the student search modal on report page
   */
  async openStudentSearchModal() {
    await this.studentLookupBtn.waitFor({ state: 'visible', timeout: 5000 });
    await this.studentLookupBtn.click();
    await this.modal.waitFor({ state: 'visible', timeout: 5000 });
    await this.page.waitForTimeout(500);
  }

  /**
   * Filter students by a given modal input and click the matching student row
   * @param {import('@playwright/test').Locator} inputLocator
   * @param {string} query
   * @returns {Promise<boolean>}
   */
  async searchAndSelectStudent(inputLocator, query) {
    await this.openStudentSearchModal();

    await inputLocator.waitFor({ state: 'visible', timeout: 3000 });
    await inputLocator.focus();
    await this.page.keyboard.press('Control+A');
    await this.page.keyboard.press('Backspace');
    await this.page.keyboard.type(query, { delay: 100 });
    await this.page.waitForTimeout(1500);

    const rows = this.modal.locator('table tbody tr');
    const count = await rows.count();

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const text = await row.innerText();
      if (text.toLowerCase().includes(query.toLowerCase())) {
        await row.locator('td').nth(2).click();
        await this.page.waitForTimeout(2000);
        return true;
      }
    }

    return false;
  }

  /**
   * Filter students by Admission No in modal and click on matching student row
   * @param {string} admissionNo
   * @returns {Promise<boolean>}
   */
  async searchAndSelectStudentByAdmissionNo(admissionNo) {
    return await this.searchAndSelectStudent(this.modalAdmissionNoInput, admissionNo);
  }

  /**
   * Filter students by name in modal and click on matching student row
   * @param {string} studentName
   * @returns {Promise<boolean>}
   */
  async searchAndSelectStudentByName(studentName) {
    return await this.searchAndSelectStudent(this.modalNameInput, studentName);
  }

  /**
   * Extract all displayed student information from the report page after student is selected
   * @returns {Promise<string>}
   */
  async getDisplayedReportText() {
    return await this.page.evaluate(() => document.body.innerText);
  }
}

module.exports = { StudentCompleteInfoPage };

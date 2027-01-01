const { DashboardPage } = require('../../DashboardPage');

class StudentTalentPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.entryUrl = '/student/student-talents';
    this.reportUrl = '/student/report/talentReport';

    // Entry form locators
    this.studentLookupBtn = page.locator('button:has(i.ft-more-horizontal), button[aria-label="Copy"]').first();
    this.talentSelect = page.locator('select[formcontrolname="studentTalent"]').first();
    this.gradeSelect = page.locator('select[formcontrolname="talentGrade"]').first();
    this.remarksInput = page.locator('textarea[formcontrolname="talentRemarks"]').first();
    this.saveButton = page.getByRole('button', { name: 'Save' }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' }).first();

    // Report locators
    this.genderSelect = page.locator('select[formcontrolname="gender"]').first();
    this.statusSelect = page.locator('select[formcontrolname="status"]').first();
    this.viewButton = page.getByRole('button', { name: /View|Show|Search/i }).first();
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateToEntry() {
    await this.dashboard.openSidebarMenu('Student', 'Add Talents & Achievements');
    if (!this.page.url().includes('student-talents')) {
      await this.page.goto(this.entryUrl, { waitUntil: 'networkidle' }).catch(() => {});
    }
    await this.saveButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  async navigateToReport() {
    await this.dashboard.openSidebarMenu('Student', 'Reports', 'Talents Report');
    if (!this.page.url().includes('talentReport')) {
      await this.page.goto(this.reportUrl, { waitUntil: 'networkidle' }).catch(() => {});
    }
    await this.viewButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  /**
   * Opens the student search modal and selects a student (random row if index not given).
   * Returns { admNo, name }.
   */
  async selectRandomStudent() {
    const btn = this.page.locator('button:has(i.ft-more-horizontal), button[aria-label="Copy"], button[aria-label="Paste"]').first();
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();

    const modal = this.page.locator('.master-modal-content, .custom-modal-wrapper, .modal-content').filter({ hasText: /Select Student/i }).first();
    await modal.waitFor({ state: 'visible', timeout: 10000 });
    const rows = modal.locator('table tbody tr');
    await rows.first().waitFor({ state: 'visible', timeout: 10000 });
    const count = await rows.count();
    const pickIdx = count > 1 ? Math.floor(Math.random() * Math.min(count, 10)) : 0;
    const row = rows.nth(pickIdx);
    const cells = await row.locator('td').allInnerTexts();
    const admNo = (cells[1] || '').trim();
    const name = (cells[2] || '').trim();
    await row.click();
    await modal.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    return { admNo, name };
  }

  async getToastText(timeout = 6000) {
    if (await this.toast.isVisible({ timeout }).catch(() => false)) {
      return (await this.toast.innerText().catch(() => '')).trim().replace(/\s+/g, ' ');
    }
    return '';
  }
}

module.exports = { StudentTalentPage };

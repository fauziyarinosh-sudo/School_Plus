const { DashboardPage } = require('../../DashboardPage');

class StudentAnecdotalPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.entryUrl = '/student/student-anecdotal';
    this.reportUrl = '/student/anecdotal-report';

    // Entry form locators
    this.categorySelect = page.locator('select[formcontrolname="categoryId"]').first();
    this.subjectSelect = page.locator('select[formcontrolname="subject"]').first();
    this.dateInput = page.locator('input[formcontrolname="createdDate"]').first();
    this.timeInput = page.locator('input[formcontrolname="time"]').first();
    this.remarksInput = page.locator('textarea[formcontrolname="remarks"]').first();
    this.isImportantCheckbox = page.locator('#isImportant');
    this.showInGuardianCheckbox = page.locator('#showInGuardianLogin');
    this.saveButton = page.getByRole('button', { name: 'Save' }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' }).first();
    this.listTab = page.locator('a[role="tab"], .nav-link').filter({ hasText: /^\s*List\s*$/i }).first();

    // Report locators
    this.showDateCheckbox = page.locator('#showDate');
    this.fromDateInput = page.locator('#fromDate');
    this.toDateInput = page.locator('#toDate');
    this.showImportantOnlyCheckbox = page.locator('#showImportantOnly');
    this.viewButton = page.getByRole('button', { name: /View|Show|Search/i }).first();
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateToEntry() {
    await this.dashboard.openSidebarMenu('Student', 'Student Anecdotal');
    if (!this.page.url().includes('student-anecdotal')) {
      await this.page.goto(this.entryUrl, { waitUntil: 'networkidle' }).catch(() => {});
    }
    await this.saveButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  async navigateToReport() {
    await this.dashboard.openSidebarMenu('Student', 'Anecdotal Report');
    if (!this.page.url().includes('anecdotal-report')) {
      await this.page.goto(this.reportUrl, { waitUntil: 'networkidle' }).catch(() => {});
    }
    await this.viewButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  async selectRandomStudent() {
    const btn = this.page.locator('button[aria-label="Paste"], button:has(i.ft-more-horizontal)').first();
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
    const selectBox = row.locator('button.student-select-box, input[type="radio"], input[type="checkbox"]').first();
    if (await selectBox.isVisible({ timeout: 500 }).catch(() => false)) {
      await selectBox.click({ force: true });
      const confirmBtn = modal.getByRole('button', { name: /^\s*Select\s*$/i }).first();
      if (await confirmBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await confirmBtn.click({ force: true });
      }
    } else {
      await row.click();
    }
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

module.exports = { StudentAnecdotalPage };

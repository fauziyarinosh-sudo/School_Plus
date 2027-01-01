const { DashboardPage } = require('../../DashboardPage');

class StudentAnecdotalPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.goToStudentAnecdotal();
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { StudentAnecdotalPage };

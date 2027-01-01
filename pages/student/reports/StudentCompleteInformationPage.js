const { DashboardPage } = require('../../DashboardPage');

class StudentCompleteInformationPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/report/StudentCompleteInformation';
    this.viewButton = page.getByRole('button', { name: /View|Show|Search/i }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.openSidebarMenu('Student', 'Reports', 'Student Complete Information');
    if (!this.page.url().includes('StudentCompleteInformation')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' }).catch(() => {});
    }
    await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  }
}

module.exports = { StudentCompleteInformationPage };

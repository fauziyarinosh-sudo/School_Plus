const { DashboardPage } = require('../../DashboardPage');

class AdmissionRegisterReportPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/report/admission-register';
    this.viewButton = page.getByRole('button', { name: /View|Show|Search/i }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.page.goto(this.url, { waitUntil: 'networkidle' }).catch(() => {});
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { AdmissionRegisterReportPage };

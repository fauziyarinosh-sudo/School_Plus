const { DashboardPage } = require('../../DashboardPage');

class AnecdotalReportPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.viewButton = page.getByRole('button', { name: /View|Show|Search/i }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.goToAnecdotalReport();
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { AnecdotalReportPage };

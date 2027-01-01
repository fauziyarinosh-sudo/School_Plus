const { DashboardPage } = require('../../DashboardPage');

class TabulationMastersPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/tabulation/masters/tabulation-masters';
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.page.goto(this.url, { waitUntil: 'networkidle' }).catch(() => {});
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { TabulationMastersPage };

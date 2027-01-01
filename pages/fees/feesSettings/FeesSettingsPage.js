const { DashboardPage } = require('../../DashboardPage');

class FeesSettingsPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/fees/settings/fee-fees-amount';
    this.viewButton = page.getByRole('button', { name: /View/i }).first();
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo(url = this.url) {
    await this.page.goto(url, { waitUntil: 'networkidle' }).catch(() => {});
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { FeesSettingsPage };

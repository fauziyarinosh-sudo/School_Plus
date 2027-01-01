const { DashboardPage } = require('../../DashboardPage');

class BusSettingsPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.viewButton = page.getByRole('button', { name: /View/i }).first();
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo(subPageLabel) {
    await this.dashboard.openSidebarMenu('Fees', 'Bus Settings', subPageLabel);
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { BusSettingsPage };

const { expect } = require('@playwright/test');
const { DashboardPage } = require('../../DashboardPage');

class GatePassPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/attendance/gate-pass';
    this.saveButton = page.locator('button#isUpdating:has-text("Save")');
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.goToGatePass();
    await this.page.waitForTimeout(1000);
  }

  async openTab(tabName) {
    const tab = this.page.getByText(tabName, { exact: true }).last();
    if (await tab.isVisible().catch(() => false)) {
      await tab.click();
      await this.page.waitForTimeout(800);
    }
  }

  async saveAndVerify() {
    await this.saveButton.click();
    await expect(this.toast).toBeVisible({ timeout: 10000 });
    return (await this.toast.innerText()).trim();
  }
}

module.exports = { GatePassPage };

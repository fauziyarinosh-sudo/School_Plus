const { DashboardPage } = require('../../DashboardPage');

class FeesTransactionsPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.viewButton = page.getByRole('button', { name: /View/i }).first();
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo(menuLabel) {
    if (menuLabel === 'Fees - Collection') await this.dashboard.goToFeesCollection();
    else if (menuLabel === 'Miscellaneous Fees - Collection') await this.dashboard.goToMiscellaneousFeesCollection();
    else if (menuLabel === 'Caution Deposit Refund') await this.dashboard.goToCautionDepositRefund();
    else await this.page.goto(menuLabel, { waitUntil: 'domcontentloaded' }).catch(() => {});
  }
}

module.exports = { FeesTransactionsPage };

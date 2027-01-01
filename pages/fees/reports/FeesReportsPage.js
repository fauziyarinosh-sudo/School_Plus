const { DashboardPage } = require('../../DashboardPage');

class FeesReportsPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.viewButton = page.getByRole('button', { name: /View|Show|Search/i }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateToReport(labelPattern) {
    await this.dashboard.openSidebarMenu('Fees', 'Reports');
    const regex = labelPattern instanceof RegExp ? labelPattern : new RegExp(labelPattern, 'i');
    const link = this.page.locator('a:visible, span:visible').filter({ hasText: regex }).first();
    await link.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
    if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
      await link.click({ force: true });
      await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    }
    await this.page.waitForTimeout(600);
  }
}

module.exports = { FeesReportsPage };

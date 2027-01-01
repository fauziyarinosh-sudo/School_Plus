const { DashboardPage } = require('../../DashboardPage');

class LeaveApprovalPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.viewButton = page.getByRole('button', { name: 'View' });
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
  }

  async navigateTo() {
    await this.dashboard.goToLeaveApproval();
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { LeaveApprovalPage };

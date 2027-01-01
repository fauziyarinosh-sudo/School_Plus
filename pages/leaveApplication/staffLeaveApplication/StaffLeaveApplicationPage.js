const { DashboardPage } = require('../../DashboardPage');

class StaffLeaveApplicationPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
  }

  async navigateTo() {
    await this.dashboard.goToStaffLeaveApplication();
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { StaffLeaveApplicationPage };

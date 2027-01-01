const { DashboardPage } = require('../../DashboardPage');

class StaffLeaveReportPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.viewButton = page.getByRole('button', { name: 'View' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
  }

  async navigateTo() {
    await this.dashboard.goToStaffLeaveReport();
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { StaffLeaveReportPage };

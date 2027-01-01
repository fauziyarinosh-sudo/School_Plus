const { DashboardPage } = require('../../DashboardPage');

class BusReportsPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.viewButton = page.getByRole('button', { name: /View/i }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateToBusStudentReport() {
    await this.dashboard.goToBusStudentReport();
  }

  async navigateToBusFeesCollectionStatement() {
    await this.dashboard.goToBusFeesCollectionStatement();
  }

  async navigateToBusWiseCollectionSummary() {
    await this.dashboard.goToBusWiseCollectionSummary();
  }

  async navigateToDcbVehicleReport() {
    await this.dashboard.goToDcbVehicleReport();
  }

  async navigateToBusStopReport() {
    await this.dashboard.goToBusStopReport();
  }
}

module.exports = { BusReportsPage };

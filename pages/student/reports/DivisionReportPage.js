const { DashboardPage } = require('../../DashboardPage');

class DivisionReportPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/report/divisionReport';

    this.includeRelievedCheckbox = page.locator('#terminatedStudents');
    this.includeTransgenderCheckbox = page.locator('#transgenderStudents');
    this.viewButton = page.getByRole('button', { name: 'View' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.tableRows = page.locator('table tbody tr');
  }

  async navigateTo() {
    await this.dashboard.goToDivisionReport();
    if (!this.page.url().includes('divisionReport')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' });
    }
    await this.viewButton.waitFor({ state: 'visible', timeout: 15000 });
  }

  async clickView() {
    await this.viewButton.click();
    await this.page.waitForTimeout(1200);
  }
}

module.exports = { DivisionReportPage };

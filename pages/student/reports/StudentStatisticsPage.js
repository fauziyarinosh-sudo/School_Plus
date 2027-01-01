const { DashboardPage } = require('../../DashboardPage');

class StudentStatisticsPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/report/statistics';

    this.sectionWiseRadio = page.locator('#sectionWise');
    this.courseWiseRadio = page.locator('#courseWise');
    this.divisionWiseRadio = page.locator('#divisionWise');
    this.admittedRadio = page.locator('#Admitted');
    this.tempRegisteredRadio = page.locator('#TemporaryRegistered');
    this.studentsWithoutDivisionCheckbox = page.locator('#studentsWithoutDivision');
    this.masterSelect = page.locator('#masterId');
    this.dateCheckedCheckbox = page.locator('#dateChecked');
    this.asOnDateInput = page.locator('#asOnDate');

    this.viewButton = page.getByRole('button', { name: 'View' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.tableRows = page.locator('table tbody tr');
  }

  async navigateTo() {
    await this.dashboard.goToStudentStatistics();
    if (!this.page.url().includes('statistics')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' });
    }
    await this.viewButton.waitFor({ state: 'visible', timeout: 15000 });
  }

  async clickView() {
    await this.viewButton.click();
    await this.page.waitForTimeout(1200);
  }
}

module.exports = { StudentStatisticsPage };

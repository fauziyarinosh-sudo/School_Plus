const { DashboardPage } = require('../../DashboardPage');

class AdmissionEnquiryReportPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/report/admission-enquiry-report';

    this.percentageCheckbox = page.locator('#percentage');
    this.betweenPerInput = page.locator('#betweenPer');
    this.andPerInput = page.locator('#andPer');
    this.showRemarksCheckbox = page.locator('#showRemarks');
    this.showEnquiryDateCheckbox = page.locator('#showEnquiryDate');
    this.fromDateInput = page.locator('#fromDate');
    this.toDateInput = page.locator('input#toDate');
    this.showSiblingsCheckbox = page.locator('#showSiblings');

    this.viewButton = page.getByRole('button', { name: 'View' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.tableRows = page.locator('table tbody tr');
  }

  async navigateTo() {
    await this.dashboard.goToAdmissionEnquiryReport();
    if (!this.page.url().includes('admission-enquiry-report')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' });
    }
    await this.viewButton.waitFor({ state: 'visible', timeout: 15000 });
  }

  async clickView() {
    await this.viewButton.click();
    await this.page.waitForTimeout(1200);
  }
}

module.exports = { AdmissionEnquiryReportPage };

class DashboardPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  async navigateTo() {
    await this.page.goto('/home/system-admin', { waitUntil: 'networkidle' });
  }

  /**
   * Navigates through the sidebar menu by clicking each level if visible.
   * @param {...string} menuLabels
   */
  async openSidebarMenu(...menuLabels) {
    for (const label of menuLabels) {
      const link = this.page.locator('a:visible, span:visible').filter({ hasText: new RegExp(`^\\s*${label}\\s*$`, 'i') }).first();
      await link.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
      if (await link.isVisible({ timeout: 3000 }).catch(() => false)) {
        await link.click({ force: true });
        await this.page.waitForTimeout(400);
      }
    }
    await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  }

  async goToGatePass() {
    await this.openSidebarMenu('Attendance', 'Gate Pass');
    if (!this.page.url().includes('gate-pass')) {
      await this.page.goto('/student/attendance/gate-pass', { waitUntil: 'networkidle' });
    }
  }

  async goToAttendanceEntry() {
    await this.openSidebarMenu('Attendance', 'Attendance Entry');
    if (!this.page.url().includes('student-attendance-entry')) {
      await this.page.goto('/student/attendance/student-attendance-entry', { waitUntil: 'networkidle' });
    }
  }

  async goToAcademicCalendar() {
    await this.openSidebarMenu('Attendance', 'Academic Calendar');
    if (!this.page.url().includes('student-calendar')) {
      await this.page.goto('/student/student-calendar', { waitUntil: 'networkidle' });
    }
  }

  async goToFlashNews() {
    await this.openSidebarMenu('Communication', 'Flash News');
  }

  async goToUsefulLinks() {
    await this.openSidebarMenu('Communication', 'Useful Links');
  }

  async goToTemporaryRegister() {
    await this.openSidebarMenu('Student', 'Temporary Register');
  }

  async goToAdmissionEnquiry() {
    await this.openSidebarMenu('Student', 'Enquiry', 'Admission Enquiry');
  }

  async goToAdmissionEnquiryReport() {
    await this.openSidebarMenu('Student', 'Enquiry', 'Admission Enquiry Report');
  }

  async goToStudentStatistics() {
    await this.openSidebarMenu('Student', 'Reports', 'Student Statistics');
  }

  async goToDivisionReport() {
    await this.openSidebarMenu('Student', 'Reports', 'Division Report');
  }

  async goToLeaveMasters() {
    await this.openSidebarMenu('Leave Application', 'Masters');
  }

  async goToStaffLeaveApplication() {
    await this.openSidebarMenu('Leave Application', 'Staff Leave Application');
  }

  async goToLeaveApproval() {
    await this.openSidebarMenu('Leave Application', 'Leave Approval');
  }

  async goToStudentLeaveReport() {
    await this.openSidebarMenu('Leave Application', 'Reports', 'Student Leave Report');
  }

  async goToStaffLeaveReport() {
    await this.openSidebarMenu('Leave Application', 'Reports', 'Staff Leave Report');
  }

  async goToStudentAnecdotal() {
    await this.openSidebarMenu('Anecdotal', 'Student Anecdotal');
  }

  async goToAnecdotalReport() {
    await this.openSidebarMenu('Anecdotal', 'Anecdotal Report');
  }

  async goToCourseSettingsPart() {
    await this.openSidebarMenu('Tabulation', 'Course Settings', 'Part');
  }

  async goToCourseSettingsSubject() {
    await this.openSidebarMenu('Tabulation', 'Course Settings', 'Subject');
  }

  async goToCourseSettingsOptionSubject() {
    await this.openSidebarMenu('Tabulation', 'Course Settings', 'Option Subject');
  }

  async goToCourseSettingsSubSubject() {
    await this.openSidebarMenu('Tabulation', 'Course Settings', 'Sub Subject');
  }

  async goToFeesMasters() {
    await this.openSidebarMenu('Fees', 'Masters');
  }

  async goToFeesSettings() {
    await this.openSidebarMenu('Fees', 'Fees Settings');
    if (!this.page.url().includes('/fees/settings/')) {
      await this.page.goto('/fees/settings/fee-fees-amount', { waitUntil: 'networkidle' }).catch(() => {});
    }
  }

  async goToBusRouteStop() {
    await this.openSidebarMenu('Fees', 'Bus Settings', 'Bus Route Stop');
  }

  async goToBusStudentReport() {
    await this.openSidebarMenu('Fees', 'Bus Reports', 'Student Bus Report');
  }

  async goToBusFeesCollectionStatement() {
    await this.openSidebarMenu('Fees', 'Bus Reports', 'Bus Fees Collection Statement');
  }

  async goToBusWiseCollectionSummary() {
    await this.openSidebarMenu('Fees', 'Bus Reports', 'Bus wise Collection Summary');
  }

  async goToDcbVehicleReport() {
    await this.openSidebarMenu('Fees', 'Bus Reports', 'DCB - Vehicle Report');
  }

  async goToBusStopReport() {
    await this.openSidebarMenu('Fees', 'Bus Reports', 'Bus Stop Report');
  }

  async goToFeesCollection() {
    await this.openSidebarMenu('Fees', 'Transactions', 'Fees - Collection');
  }

  async goToMiscellaneousFeesCollection() {
    await this.openSidebarMenu('Fees', 'Transactions', 'Miscellaneous Fees - Collection');
  }

  async goToCautionDepositRefund() {
    await this.openSidebarMenu('Fees', 'Transactions', 'Caution Deposit Refund');
  }
}

module.exports = { DashboardPage };



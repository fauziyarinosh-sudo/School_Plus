const { expect } = require('@playwright/test');
const { DashboardPage } = require('../../DashboardPage');

class AttendanceEntryPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/attendance/student-attendance-entry';
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.viewButton = page.getByRole('button', { name: 'View' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.goToAttendanceEntry();
    await this.page.waitForTimeout(1000);
  }

  async saveAndVerify() {
    await this.saveButton.click();
    await expect(this.toast).toBeVisible({ timeout: 10000 });
    return (await this.toast.innerText()).trim();
  }
}

module.exports = { AttendanceEntryPage };

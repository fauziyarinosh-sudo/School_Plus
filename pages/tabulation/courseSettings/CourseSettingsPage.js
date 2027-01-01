const { DashboardPage } = require('../../DashboardPage');

class CourseSettingsPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo(subPageLabel) {
    if (subPageLabel === 'Part') await this.dashboard.goToCourseSettingsPart();
    else if (subPageLabel === 'Subject') await this.dashboard.goToCourseSettingsSubject();
    else if (subPageLabel === 'Option Subject') await this.dashboard.goToCourseSettingsOptionSubject();
    else if (subPageLabel === 'Sub Subject') await this.dashboard.goToCourseSettingsSubSubject();
    else await this.dashboard.openSidebarMenu('Tabulation', 'Course Settings');
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { CourseSettingsPage };

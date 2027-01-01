const { DashboardPage } = require('../../DashboardPage');

class StudentProfileReceptionPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/student/report/student-profile-reception';
    this.viewButton = page.getByRole('button', { name: /View|Show|Search/i }).first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.openSidebarMenu('Student', 'Reports', 'Student Profile-Reception');
    if (!this.page.url().includes('student-profile-reception')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' }).catch(() => {});
    }
    await this.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  }
}

module.exports = { StudentProfileReceptionPage };

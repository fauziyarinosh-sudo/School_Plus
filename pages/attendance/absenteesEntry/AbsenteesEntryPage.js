const { expect } = require('@playwright/test');

class AbsenteesEntryPage {
  constructor(page) {
    this.page = page;
    this.url = '/student/attendance/student-attendance-absentees-entry';
    this.saveButton = page.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first();
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.viewButton = page.getByRole('button', { name: 'View' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.page.goto(this.url, { waitUntil: 'networkidle' });
    await this.page.waitForTimeout(1000);
  }

  async openTab(tabName) {
    const tab = this.page.getByText(tabName, { exact: true }).last();
    if (await tab.isVisible().catch(() => false)) {
      await tab.click();
      await this.page.waitForTimeout(800);
    }
  }

  async saveAndVerify() {
    await this.saveButton.click();
    await expect(this.toast).toBeVisible({ timeout: 10000 });
    return (await this.toast.innerText()).trim();
  }
}

module.exports = { AbsenteesEntryPage };

const { expect } = require('@playwright/test');
const { DashboardPage } = require('../../DashboardPage');

class UsefulLinksPage {
  constructor(page) {
    this.page = page;
    this.dashboard = new DashboardPage(page);
    this.url = '/communication/school/admin-portal';
    this.titleInput = page.locator('#title');
    this.matterInput = page.locator('#matter');
    this.sortOrderInput = page.locator('#sortOrder');
    this.saveButton = page.locator('#isUpdating');
    this.resetButton = page.getByRole('button', { name: 'Reset' });
    this.toast = page.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first();
  }

  async navigateTo() {
    await this.dashboard.goToUsefulLinks();
    if (!this.page.url().includes('admin-portal')) {
      await this.page.goto(this.url, { waitUntil: 'networkidle' });
    }
    await this.titleInput.waitFor({ state: 'visible', timeout: 15000 });
  }

  async openTab(tabName) {
    const tab = this.page.getByText(tabName, { exact: true }).last();
    await tab.click();
    await this.page.waitForTimeout(800);
  }

  async fillEntry({ title, matter, sortOrder }) {
    if (title !== undefined) {
      await this.titleInput.fill(title);
    }
    if (matter !== undefined) {
      await this.matterInput.fill(matter);
    }
    if (sortOrder !== undefined) {
      await this.sortOrderInput.fill(String(sortOrder));
    }
  }

  async saveAndVerify() {
    await this.saveButton.click();
    await expect(this.toast).toBeVisible({ timeout: 10000 });
    return (await this.toast.innerText()).trim();
  }

  async verifyInList(titleText) {
    await this.openTab('List');
    const row = this.page.locator('table tbody tr').filter({ hasText: titleText }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    return row;
  }
}

module.exports = { UsefulLinksPage };

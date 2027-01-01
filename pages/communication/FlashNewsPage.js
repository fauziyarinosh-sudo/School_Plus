const { expect } = require('@playwright/test');

/**
 * Page Object for Communication -> Flash News (/communication/utility/flash-news)
 * Covers Entry and List tabs.
 */
class FlashNewsPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.url = '/communication/utility/flash-news';

    this.tabs = {
      entry: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Entry(\s*!)?\s*$/i }).first(),
      list: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*List(\s*!)?\s*$/i }).first()
    };

    this.entryDateInput = page.locator('#entryDate');
    this.newsTextarea = page.locator('#news');
    this.saveBtn = page.locator('button:visible:has-text("Save")').first();
    this.resetBtn = page.locator('button:visible:has-text("Reset")').first();
  }

  async navigateTo() {
    if (!this.page.url().includes('/communication/utility/flash-news')) {
      await this.page.goto(this.url);
      await this.page.waitForLoadState('networkidle');
    }
    await this.openTab('entry');
  }

  /**
   * @param {'entry' | 'list'} tabKey
   */
  async openTab(tabKey) {
    const tab = this.tabs[tabKey];
    if (!tab) throw new Error(`Unknown Flash News tab key: "${tabKey}"`);
    await expect(tab).toBeVisible({ timeout: 5000 });
    await tab.click();
    await this.page.waitForTimeout(400);
  }

  /**
   * Fill Flash News Entry tab
   * @param {{ date?: string, news: string, fromDate?: string, toDate?: string }} data
   */
  async fillEntry(data) {
    await this.openTab('entry');

    if (data.date) {
      await this.entryDateInput.fill(data.date);
      await this.entryDateInput.dispatchEvent('change');
    }

    await this.newsTextarea.fill(data.news);
    await this.newsTextarea.dispatchEvent('input');
    await this.newsTextarea.dispatchEvent('change');

    const extraDates = this.page.locator('input[type="date"]:visible:not(#entryDate)');
    const extraCount = await extraDates.count();
    if (extraCount >= 1 && data.fromDate) {
      await extraDates.nth(0).fill(data.fromDate);
    }
    if (extraCount >= 2 && data.toDate) {
      await extraDates.nth(1).fill(data.toDate);
    }
  }

  async saveAndVerify() {
    const toast = this.page.locator('.toast, .toast-message, .alert-success, div[role="alert"]').first();
    await this.saveBtn.scrollIntoViewIfNeeded();
    await this.saveBtn.click({ force: true });
    await toast.waitFor({ state: 'visible', timeout: 10000 });
    const toastText = (await toast.innerText()).trim();
    expect(toastText.toLowerCase()).toMatch(/success|saved|created|added/);
    return toastText;
  }

  async verifyInList(newsText) {
    await this.openTab('list');
    const table = this.page.locator('table:visible').first();
    await expect(table).toBeVisible({ timeout: 10000 });
    await expect
      .poll(async () => (await table.innerText()).includes(newsText), {
        timeout: 15000,
        message: `Flash News "${newsText}" should appear in List tab`
      })
      .toBe(true);
  }
}

module.exports = { FlashNewsPage };

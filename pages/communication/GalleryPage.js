const { expect } = require('@playwright/test');

/**
 * Page Object for Communication -> Gallery (/communication/utility/gallery)
 * Covers Entry and List tabs.
 */
class GalleryPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.url = '/communication/utility/gallery';

    this.tabs = {
      entry: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Entry(\s*!)?\s*$/i }).first(),
      list: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*List(\s*!)?\s*$/i }).first()
    };

    this.entryDateInput = page.locator('#entryDate');
    this.titleInput = page.locator('#title');
    this.photoFileInput = page.locator('input[type="file"]:visible').first();

    this.audienceRadios = {
      all: { radio: page.locator('#all'), label: page.locator('label[for="all"]') },
      staff: { radio: page.locator('#staff'), label: page.locator('label[for="staff"]') },
      student: { radio: page.locator('#student'), label: page.locator('label[for="student"]') }
    };

    this.saveBtn = page.locator('button:visible:has-text("Save")').first();
    this.resetBtn = page.locator('button:visible:has-text("Reset")').first();
  }

  async navigateTo() {
    if (!this.page.url().includes('/communication/utility/gallery')) {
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
    if (!tab) throw new Error(`Unknown Gallery tab key: "${tabKey}"`);
    await expect(tab).toBeVisible({ timeout: 5000 });
    await tab.click();
    await this.page.waitForTimeout(500);
  }

  /**
   * @param {'all' | 'staff' | 'student'} audience
   * @param {'null' | 'Teacher' | 'NonTeachingStaff'} [staffRole]
   */
  async selectAudience(audience = 'all', staffRole) {
    const target = this.audienceRadios[audience];
    if (!target) throw new Error(`Unknown Gallery audience: "${audience}"`);
    await target.label.click({ force: true });
    await expect(target.radio).toBeChecked();
    await this.page.waitForTimeout(300);

    // If selecting Staffs reveals #staffrole, select requested staffRole or first valid option
    const roleSelect = this.page.locator('#staffrole:visible').first();
    if (await roleSelect.isVisible().catch(() => false)) {
      if (staffRole) {
        await roleSelect.selectOption({ value: staffRole });
      } else {
        const opts = await roleSelect.locator('option').evaluateAll(o =>
          o.map((opt, idx) => ({ idx, val: opt.value, text: opt.text.trim() }))
        );
        const valid = opts.find(o => o.val && !/^-*select-*$/i.test(o.text)) || opts[1];
        if (valid) await roleSelect.selectOption({ index: valid.idx }).catch(() => {});
      }
      await this.page.waitForTimeout(200);
    }
  }

  /**
   * Upload a photo and handle cropper modal / upload API if triggered
   * @param {string | { name: string, mimeType: string, buffer: Buffer }} imagePayload
   */
  async uploadPhoto(imagePayload) {
    await expect(this.photoFileInput).toBeVisible({ timeout: 5000 });

    const uploadPromise = this.page
      .waitForResponse(res => res.url().includes('/files/') && res.request().method() === 'POST', { timeout: 20000 })
      .catch(() => null);

    await this.photoFileInput.setInputFiles(imagePayload);

    const cropModalBtn = this.page
      .locator('button.gj-btn-primary:has-text("Add"), button[type="button"].btn-primary:has-text("Apply & Upload"), #crop_button, button:has-text("Crop & Use")')
      .first();
    if (await cropModalBtn.waitFor({ state: 'visible', timeout: 2000 }).then(() => true).catch(() => false)) {
      await cropModalBtn.click({ force: true });
    }

    const uploadRes = await uploadPromise;
    if (uploadRes) {
      expect(uploadRes.status()).toBeLessThan(300);
    }
  }

  /**
   * Fill Gallery Entry tab
   * @param {{ date: string, title: string, imagePayload: any, audience?: 'all' | 'staff' | 'student', fromDate?: string, toDate?: string }} data
   */
  async fillEntry(data) {
    await this.openTab('entry');

    if (data.date) {
      await this.entryDateInput.fill(data.date);
      await this.entryDateInput.dispatchEvent('change');
    }

    await this.titleInput.fill(data.title);
    await this.titleInput.dispatchEvent('input');
    await this.titleInput.dispatchEvent('change');

    // Fill optional extra visible date inputs if present
    const extraDates = this.page.locator('input[type="date"]:visible:not(#entryDate)');
    const extraCount = await extraDates.count();
    if (extraCount >= 1 && data.fromDate) {
      await extraDates.nth(0).fill(data.fromDate);
    }
    if (extraCount >= 2 && data.toDate) {
      await extraDates.nth(1).fill(data.toDate);
    }

    if (data.imagePayload) {
      await this.uploadPhoto(data.imagePayload);
    }

    await this.selectAudience(data.audience || 'all', data.staffRole);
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

  async verifyInList(title) {
    await this.openTab('list');
    const table = this.page.locator('table:visible').first();
    await expect(table).toBeVisible({ timeout: 10000 });
    await expect
      .poll(async () => (await table.innerText()).includes(title), {
        timeout: 15000,
        message: `Gallery entry "${title}" should appear in List tab`
      })
      .toBe(true);
  }
}

module.exports = { GalleryPage };

const { expect } = require('@playwright/test');

/**
 * Page Object for Staff Module -> Staff Register (/staff/staffregister)
 * Covers all 8 tabs:
 * 1. Staff Details
 * 2. Appointment Details
 * 3. Service Details
 * 4. Qualification
 * 5. Previous Experience Details
 * 6. Salary Details
 * 7. Custom Information
 * 8. Upload Images
 */
class StaffRegisterPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.url = '/staff/staffregister';

    // Top lookup & action buttons
    this.selectStaffLookupBtn = page.locator('button:visible:has(i.ft-more-horizontal)').first();
    this.saveBtn = page.locator('button:visible:has-text("Save")').first();
    this.resetBtn = page.locator('button:visible:has-text("Reset")').first();

    // Staff Type radio buttons (labels intercept pointer events)
    this.teachingStaffRadio = page.locator('#teachingStaff');
    this.teachingStaffLabel = page.locator('label[for="teachingStaff"]');
    this.nonTeachingStaffRadio = page.locator('#nonTeachingStaff');
    this.nonTeachingStaffLabel = page.locator('label[for="nonTeachingStaff"]');

    // Mandatory (*) fields on Staff Details
    this.salutationSelect = page.locator('#salutation');
    this.staffNameInput = page.locator('#name');
    this.genderSelect = page.locator('#gender');

    // Tab locators (allow optional " !" suffix shown when Angular marks a tab invalid)
    this.tabs = {
      staffDetails: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Staff Details(\s*!)?\s*$/i }).first(),
      appointmentDetails: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Appointment Details(\s*!)?\s*$/i }).first(),
      serviceDetails: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Service Details(\s*!)?\s*$/i }).first(),
      qualification: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Qualification(\s*!)?\s*$/i }).first(),
      previousExperienceDetails: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Previous Experience Details(\s*!)?\s*$/i }).first(),
      salaryDetails: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Salary Details(\s*!)?\s*$/i }).first(),
      customInformation: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Custom Information(\s*!)?\s*$/i }).first(),
      uploadImages: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Upload Images(\s*!)?\s*$/i }).first()
    };
  }

  async navigateTo() {
    if (this.page.url().includes('/staff/staffregister')) {
      await this.page.reload({ waitUntil: 'networkidle' });
    } else {
      await this.page.goto(this.url);
      await this.page.waitForLoadState('networkidle');
    }
    await this.page.waitForTimeout(800);
  }

  /**
   * Switch to one of the 8 Staff Register tabs
   * @param {keyof StaffRegisterPage['tabs']} tabKey
   */
  async openTab(tabKey) {
    const tab = this.tabs[tabKey];
    if (!tab) {
      throw new Error(`Unknown Staff Register tab key: "${tabKey}"`);
    }
    await expect(tab).toBeVisible({ timeout: 5000 });
    await tab.click();
    await this.page.waitForTimeout(400);
  }

  /**
   * Select Staff Type radio button ('teaching' or 'nonTeaching')
   * @param {'teaching' | 'nonTeaching'} staffType
   */
  async selectStaffType(staffType) {
    if (staffType === 'nonTeaching') {
      await this.nonTeachingStaffLabel.click({ force: true });
      await expect(this.nonTeachingStaffRadio).toBeChecked();
    } else {
      await this.teachingStaffLabel.click({ force: true });
      await expect(this.teachingStaffRadio).toBeChecked();
    }
    await this.page.waitForTimeout(300);
  }

  /**
   * Fill mandatory (*) fields on Staff Details using dynamic dropdown selection
   * @param {{ staffType?: 'teaching' | 'nonTeaching', name: string }} data
   */
  async fillMandatoryDetails(data) {
    await this.openTab('staffDetails');
    if (data.staffType) {
      await this.selectStaffType(data.staffType);
    }

    // Dynamically pick first valid option for Salutation * & Gender *
    for (const sel of [this.salutationSelect, this.genderSelect]) {
      const opts = await sel.locator('option').evaluateAll(o =>
        o.map((opt, idx) => ({ idx, val: opt.value, text: opt.text.trim() }))
      );
      const valid = opts.find(o => o.val && !/^-*select-*$/i.test(o.text)) || opts[1];
      if (valid) {
        await sel.selectOption({ index: valid.idx });
      }
    }

    await this.staffNameInput.fill(data.name);
    await this.staffNameInput.dispatchEvent('input');
    await this.staffNameInput.dispatchEvent('change');
  }

  /**
   * Click Save and verify success toast
   * @returns {Promise<string>}
   */
  async saveAndVerify() {
    const toast = this.page.locator('.toast, .toast-message, .alert-success, div[role="alert"]').first();
    if (await toast.isVisible().catch(() => false)) {
      const closeBtn = toast.locator('button, .toast-close-button').first();
      if (await closeBtn.isVisible().catch(() => false)) {
        await closeBtn.click({ force: true }).catch(() => {});
      }
      await toast.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    }
    const activeSaveBtn = this.page.locator('.tab-pane.active button:visible:has-text("Save"), button:visible:has-text("Save")').first();
    await activeSaveBtn.scrollIntoViewIfNeeded();
    await activeSaveBtn.click({ force: true });
    await toast.waitFor({ state: 'visible', timeout: 10000 });
    const toastText = (await toast.innerText()).trim();
    expect(toastText.toLowerCase()).toMatch(/success|saved|registered|created/);
    return toastText;
  }
}

module.exports = { StaffRegisterPage };

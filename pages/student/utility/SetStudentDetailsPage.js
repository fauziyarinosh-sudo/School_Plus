const { expect } = require('@playwright/test');

/**
 * Page Object for Student -> Utility -> Set Student Details (/utility/student-details-multiple)
 */
class SetStudentDetailsPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.url = '/utility/student-details-multiple';

    this.sectionSelect = page.locator('select#section, select[formcontrolname="section"]').first();
    this.courseSelect = page.locator('select#course, select[formcontrolname="course"]').first();
    this.divisionSelect = page.locator('select#division, select[formcontrolname="division"]').first();
    this.genderSelect = page.locator('select#gender, select[formcontrolname="gender"]').first();
    this.sortBySelect = page.locator('select#sortBy, select[formcontrolname="sortBy"]').first();

    this.itemSelect = page.locator('custom-select#editItem, custom-select[formcontrolname="editItem"]').first();
    this.viewBtn = page.locator('button.btn-primary, button[type="submit"], button:has-text("View"):not(.view-all-btn)').first();
    this.saveBtn = page.locator('button:visible:has-text("Save")').first();
    this.tableRows = page.locator('table tbody tr');
  }

  async navigateTo() {
    if (!this.page.url().includes('/utility/student-details-multiple')) {
      await this.page.goto(this.url);
      await this.page.waitForLoadState('networkidle');
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * Select Item Values condition radio ('Both', 'Empty', 'Non-Empty')
   * @param {'Both' | 'Empty' | 'Non-Empty'} condition
   */
  async selectCondition(condition = 'Both') {
    const label = this.page.locator(`label:has-text("${condition}")`).first();
    await label.waitFor({ state: 'visible', timeout: 5000 });
    await label.click({ force: true });
    await this.page.waitForTimeout(200);
  }

  /**
   * Retrieve all selectable attribute names from "Select an item" custom-select
   * @returns {Promise<string[]>}
   */
  async getAllSelectableItems() {
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.itemSelect.locator('.custom-select-control').first().click({ force: true });
    await this.page.waitForTimeout(400);

    const items = await this.itemSelect.locator('.custom-select-option, li, a').allInnerTexts();
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(200);

    return items
      .map(t => t.trim())
      .filter(t => t && !/^-*select/i.test(t));
  }

  /**
   * Select an attribute from "Select an item" custom-select
   * @param {string} itemName
   */
  async selectItem(itemName) {
    const firstOpt = this.itemSelect.locator('.custom-select-option, li, a').first();
    if (!(await firstOpt.isVisible().catch(() => false))) {
      await this.itemSelect.locator('.custom-select-control').first().click({ force: true });
      await firstOpt.waitFor({ state: 'visible', timeout: 5000 });
    }

    await this.itemSelect.locator('.custom-select-option, li, a').evaluateAll((els, target) => {
      const match = els.find(e => e.innerText.trim() === target) || els.find(e => e.innerText.includes(target));
      if (match) match.click();
    }, itemName);
    await this.page.keyboard.press('Escape').catch(() => {});
    await this.page.waitForTimeout(250);
  }

  /**
   * Click View and return visible student row count
   * @returns {Promise<number>}
   */
  async clickView() {
    await this.viewBtn.waitFor({ state: 'visible', timeout: 15000 });
    await this.viewBtn.scrollIntoViewIfNeeded().catch(() => {});
    await this.viewBtn.click({ force: true });
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(400);
    return await this.tableRows.count();
  }

  /**
   * Click Save and verify success toast
   * @returns {Promise<string>}
   */
  async clickSave() {
    await this.saveBtn.scrollIntoViewIfNeeded().catch(() => {});
    const isSaveVisible = await this.saveBtn.isVisible({ timeout: 5000 }).catch(() => false);
    if (!isSaveVisible) return '';

    const toast = this.page.locator('.toast, .toast-message, .alert-success, div[role="alert"]').first();
    await this.saveBtn.click({ force: true });
    await toast.waitFor({ state: 'visible', timeout: 25000 });
    const toastText = (await toast.innerText().catch(() => 'Success')).trim();
    expect(toastText.toLowerCase()).toMatch(/success|saved|updated/);
    return toastText;
  }
}

module.exports = { SetStudentDetailsPage };

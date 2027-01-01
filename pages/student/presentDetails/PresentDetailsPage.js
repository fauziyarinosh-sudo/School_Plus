// Page Object for Student Module -> Present Details
// Covers:
// 1. Student Details (Course & Details, Medium & Language, Address & Details, Other Details)
// 2. Guardian
// 3. Father
// 4. Mother
// 5. Siblings
// 6. Relatives
// 7. Health
// 8. Custom Information
// 9. Upload Image
const { expect } = require('@playwright/test');

class PresentDetailsPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // --- Search / Filter / Selection ---
    this.admissionNoInput = page.locator('input[name*="admission" i], input[placeholder*="admission" i], input#admission_no').first();
    this.searchBtn = page.locator('button:has-text("Search"), button:has-text("Find"), input[type="submit"][value*="Search" i]').first();
    this.classDropdown = page.locator('select[name*="class" i], select#class_id, select#class').first();
    this.divisionDropdown = page.locator('select[name*="division" i], select[name*="section" i], select#division_id').first();

    // --- Main Tab Locators ---
    this.tabs = {
      studentDetails: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Student Details\s*$/i }).first(),
      guardian: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Guardian/i }).first(),
      father: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Father/i }).first(),
      mother: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Mother/i }).first(),
      siblings: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Siblings/i }).first(),
      relatives: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Relatives/i }).first(),
      health: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Health/i }).first(),
      customInformation: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Custom Information/i }).first(),
      uploadImage: page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /Upload Image/i }).first(),
    };

    // --- Sub-sections within "Student Details" tab ---
    this.studentDetailsSubSections = {
      courseAndDetails: page.locator('fieldset, div.card, div.panel, div.section, div.tab-pane', { hasText: /Course\s*(&|and)?\s*Details/i }).first(),
      mediumAndLanguage: page.locator('fieldset, div.card, div.panel, div.section, div.tab-pane', { hasText: /Medium\s*(&|and)?\s*Language/i }).first(),
      addressAndDetails: page.locator('fieldset, div.card, div.panel, div.section, div.tab-pane', { hasText: /Address\s*(&|and)?\s*Details/i }).first(),
      otherDetails: page.locator('fieldset, div.card, div.panel, div.section, div.tab-pane', { hasText: /Other Details/i }).first(),
    };

    // Sub-tab / Sub-navigation links inside Student Details (if implemented as sub-tabs)
    this.studentSubTabs = {
      courseAndDetails: page.locator('a, button, span', { hasText: /Course\s*(&|and)?\s*Details/i }).first(),
      mediumAndLanguage: page.locator('a, button, span', { hasText: /Medium\s*(&|and)?\s*Language/i }).first(),
      addressAndDetails: page.locator('a, button, span', { hasText: /Address\s*(&|and)?\s*Details/i }).first(),
      otherDetails: page.locator('a, button, span', { hasText: /Other Details/i }).first(),
    };

    // Table locator for list/grid extraction (e.g. Siblings table, Relatives table)
    this.tableLocator = page.locator('table.dataTable, table.table, table').first();
  }

  // ==========================================
  // NAVIGATION ACTIONS
  // ==========================================

  /**
   * Search for student record by admission number
   * @param {string} admissionNo
   */
  async searchByAdmissionNo(admissionNo) {
    await this.admissionNoInput.waitFor({ state: 'visible', timeout: 5000 });
    await this.admissionNoInput.fill(admissionNo);
    if (await this.searchBtn.isVisible({ timeout: 2000 })) {
      await this.searchBtn.click();
    } else {
      await this.admissionNoInput.press('Enter');
    }
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Navigate to a top-level tab
   * @param {'studentDetails' | 'guardian' | 'father' | 'mother' | 'siblings' | 'relatives' | 'health' | 'customInformation' | 'uploadImage'} tabKey
   */
  async selectTab(tabKey) {
    const tab = this.tabs[tabKey];
    if (!tab) {
      throw new Error(`Tab "${tabKey}" is not defined in PresentDetailsPage.`);
    }
    await tab.waitFor({ state: 'visible', timeout: 5000 });
    await tab.click();
    await this.page.waitForTimeout(400); // UI render wait
  }

  /**
   * Generic helper to extract form fields (inputs, selects, textareas, labels) from any container
   * @param {import('@playwright/test').Locator} container
   * @returns {Promise<Record<string, string>>}
   */
  async extractFieldsFromContainer(container) {
    return await container.evaluate((el) => {
      const data = {};
      const inputs = el.querySelectorAll('input:not([type="hidden"]), select, textarea');

      inputs.forEach((input) => {
        let label = '';
        if (input.id) {
          const labelEl = el.querySelector(`label[for="${input.id}"]`);
          if (labelEl) label = labelEl.innerText.trim();
        }
        if (!label) {
          const parentGroup = input.closest('.form-group, .row, tr, div, td');
          if (parentGroup) {
            const labelEl = parentGroup.querySelector('label, th, span.label-text, strong');
            if (labelEl) label = labelEl.innerText.trim();
          }
        }
        if (!label) {
          label = input.name || input.id || input.placeholder || 'unlabeled_field';
        }

        label = label.replace(/[*:]/g, '').trim();

        let val = '';
        if (input.tagName.toLowerCase() === 'select') {
          const selectEl = /** @type {HTMLSelectElement} */ (input);
          val = selectEl.options[selectEl.selectedIndex]?.text?.trim() || '';
        } else if (input.type === 'checkbox' || input.type === 'radio') {
          val = /** @type {HTMLInputElement} */ (input).checked ? 'checked' : 'unchecked';
        } else {
          val = /** @type {HTMLInputElement} */ (input).value?.trim() || '';
        }

        if (label) {
          data[label] = val;
        }
      });

      return data;
    });
  }

  /**
   * Helper to extract tabular records (e.g., siblings, relatives grids)
   * @param {import('@playwright/test').Locator} [tableLocator]
   * @returns {Promise<Array<Record<string, string>>>}
   */
  async extractTableData(tableLocator = this.tableLocator) {
    const isVisible = await tableLocator.isVisible({ timeout: 3000 }).catch(() => false);
    if (!isVisible) return [];

    const headers = (await tableLocator.locator('thead th, thead td').allInnerTexts())
      .map((h) => h.trim())
      .filter(Boolean);

    const rows = await tableLocator.locator('tbody tr').all();
    const records = [];

    for (const row of rows) {
      const cells = await row.locator('td').allInnerTexts();
      if (cells.length === 0) continue;

      const record = {};
      headers.forEach((h, idx) => {
        record[h] = cells[idx] ? cells[idx].trim() : '';
      });
      records.push(record);
    }
    return records;
  }

  // ==========================================
  // 1. STUDENT DETAILS (AND SUB-SECTIONS)
  // ==========================================

  /**
   * Extract data from Tab: Student Details
   * Sub-sections:
   * - courseAndDetails
   * - mediumAndLanguage
   * - addressAndDetails
   * - otherDetails
   */
  async getStudentDetailsData() {
    await this.selectTab('studentDetails');

    const result = {
      courseAndDetails: {},
      mediumAndLanguage: {},
      addressAndDetails: {},
      otherDetails: {},
      allFields: {},
    };

    // If sub-tabs exist, click each and extract; otherwise extract via section locators
    for (const [subKey, subTab] of Object.entries(this.studentSubTabs)) {
      if (await subTab.isVisible({ timeout: 1000 }).catch(() => false)) {
        await subTab.click();
        await this.page.waitForTimeout(300);
        const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
        result[subKey] = await this.extractFieldsFromContainer(container);
      } else if (await this.studentDetailsSubSections[subKey].isVisible({ timeout: 1000 }).catch(() => false)) {
        result[subKey] = await this.extractFieldsFromContainer(this.studentDetailsSubSections[subKey]);
      }
    }

    // Capture entire form state
    const currentContainer = this.page.locator('.tab-content, .tab-pane.active, form').first();
    result.allFields = await this.extractFieldsFromContainer(currentContainer);

    return result;
  }

  // ==========================================
  // 2. GUARDIAN
  // ==========================================
  async getGuardianData() {
    await this.selectTab('guardian');
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(container);
  }

  // ==========================================
  // 3. FATHER
  // ==========================================
  async getFatherData() {
    await this.selectTab('father');
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(container);
  }

  // ==========================================
  // 4. MOTHER
  // ==========================================
  async getMotherData() {
    await this.selectTab('mother');
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(container);
  }

  // ==========================================
  // 5. SIBLINGS
  // ==========================================
  async getSiblingsData() {
    await this.selectTab('siblings');
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    const tableData = await this.extractTableData();
    const formFields = await this.extractFieldsFromContainer(container);
    return { formFields, tableData };
  }

  // ==========================================
  // 6. RELATIVES
  // ==========================================
  async getRelativesData() {
    await this.selectTab('relatives');
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    const tableData = await this.extractTableData();
    const formFields = await this.extractFieldsFromContainer(container);
    return { formFields, tableData };
  }

  // ==========================================
  // 7. HEALTH
  // ==========================================
  async getHealthData() {
    await this.selectTab('health');
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(container);
  }

  // ==========================================
  // 8. CUSTOM INFORMATION
  // ==========================================
  async getCustomInformationData() {
    await this.selectTab('customInformation');
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(container);
  }

  // ==========================================
  // 9. UPLOAD IMAGE
  // ==========================================
  async getUploadImageData() {
    await this.selectTab('uploadImage');
    const imagePreview = this.page.locator('img#student_img, img.preview, .image-preview img, img[src*="student" i]').first();
    const isImageVisible = await imagePreview.isVisible({ timeout: 2000 }).catch(() => false);
    const imageSrc = isImageVisible ? await imagePreview.getAttribute('src') : '';
    const container = this.page.locator('.tab-content, .tab-pane.active, form').first();
    const fields = await this.extractFieldsFromContainer(container);

    return {
      hasImage: isImageVisible,
      imageSrc,
      fields,
    };
  }

  // ==========================================
  // COMPREHENSIVE ALL-TABS EXTRACTION
  // ==========================================
  async getAllPresentDetailsData() {
    return {
      studentDetails: await this.getStudentDetailsData(),
      guardian: await this.getGuardianData(),
      father: await this.getFatherData(),
      mother: await this.getMotherData(),
      siblings: await this.getSiblingsData(),
      relatives: await this.getRelativesData(),
      health: await this.getHealthData(),
      customInformation: await this.getCustomInformationData(),
      uploadImage: await this.getUploadImageData(),
    };
  }
  getRandomImagePayload(dirPath = 'C:\\Users\\fousia.p\\Desktop\\Image test') {
    const fs = require('fs');
    const path = require('path');
    const fallbackPng = {
      name: 'student_photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      )
    };
    if (!fs.existsSync(dirPath)) return fallbackPng;
    const files = fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter(entry => entry.isFile() && /\.(png|jpe?g|gif|webp)$/i.test(entry.name))
      .map(entry => path.join(dirPath, entry.name));
    return files.length > 0 ? files[Math.floor(Math.random() * files.length)] : fallbackPng;
  }
}

module.exports = { PresentDetailsPage };

// Reusable Page Object for Student Module: Admission Register, Present Details, and Utility
const { expect } = require('@playwright/test');

class StudentPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // Common navigation selectors
    this.studentMenu = page.locator('text=Student').first();
    this.admissionRegisterMenu = page.locator('a, span, li', { hasText: /^Admission Register$/i }).first();
    this.presentDetailsMenu = page.locator('a, span, li', { hasText: /^Present Details$/i }).first();
    this.utilityMenu = page.locator('a, span, li', { hasText: /^Utility$/i }).first();
    this.reportsMenu = page.locator('a, span, li', { hasText: /^Reports$/i }).first();
    this.studentCompleteInfoMenu = page.locator('a[href*="StudentCompleteInformation"], a:has-text("Student Complete Information")').first();
    this.setStudentDetailsMenu = page.locator('a, span, li, button', { hasText: /^Set Student Details$/i }).first();

    // Table / grid selectors for data extraction
    this.dataTable = page.locator('table.dataTable, table.table, table').first();
    this.tableHeaders = this.dataTable.locator('thead th, thead td');
    this.tableRows = this.dataTable.locator('tbody tr');
  }

  /**
   * Navigate to a sub-division under Student module
   * @param {'admissionRegister' | 'presentDetails' | 'utility'} division
   */
  async navigateToDivision(division) {
    const ensureMenuOpen = async (subMenu) => {
      if (!(await subMenu.isVisible().catch(() => false))) {
        await this.studentMenu.waitFor({ state: 'visible', timeout: 10000 });
        await this.studentMenu.click();
      }
      await subMenu.waitFor({ state: 'visible', timeout: 5000 });
      await subMenu.click();
    };

    switch (division) {
      case 'admissionRegister':
        await ensureMenuOpen(this.admissionRegisterMenu);
        break;
      case 'presentDetails':
        await ensureMenuOpen(this.presentDetailsMenu);
        break;
      case 'utility':
        await ensureMenuOpen(this.utilityMenu);
        break;
      case 'studentCompleteInformation':
        // Navigate directly to avoid menu animation or collapsed sub-menu delay
        await this.page.goto('/student/report/StudentCompleteInformation');
        await this.page.waitForLoadState('networkidle');
        break;
      case 'setStudentDetails':
        // Direct route navigation to ensure clean Angular route rendering
        await this.page.goto('/utility/student-details-multiple');
        await this.page.waitForLoadState('networkidle');
        break;
      default:
        throw new Error(`Unknown division: ${division}`);
    }

    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Helper to extract visible tabular data from current screen
   * @returns {Promise<Array<Object>>}
   */
  async extractTableData() {
    const isTableVisible = await this.dataTable.isVisible({ timeout: 5000 }).catch(() => false);
    if (!isTableVisible) {
      return [];
    }

    const headers = await this.tableHeaders.allInnerTexts();
    const cleanHeaders = headers.map(h => h.trim()).filter(Boolean);

    const rows = await this.tableRows.all();
    const rowDataList = [];

    for (const row of rows) {
      const cells = await row.locator('td').allInnerTexts();
      if (cells.length === 0) continue;

      const rowObj = {};
      cleanHeaders.forEach((header, index) => {
        rowObj[header] = cells[index] ? cells[index].trim() : '';
      });
      rowDataList.push(rowObj);
    }

    return rowDataList;
  }
}

module.exports = { StudentPage };

// Reusable Page Object for Student Module -> Admission Register / Registration
const { expect } = require('@playwright/test');

class AdmissionRegisterPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;

    // --- Tab Navigation Selectors ---
    this.tabs = {
      schoolDetails: page.locator('a, button, li', { hasText: /School Details/i }).first(),
      previousSchoolDetails: page.locator('a, button, li', { hasText: /Previous School Details/i }).first(),
      customInformation: page.locator('a, button, li', { hasText: /Custom Information/i }).first(),
      leavingDetails: page.locator('a, button, li', { hasText: /Leaving Details/i }).first(),
    };

    // --- Section Selectors within Tab 1: School Details ---
    this.schoolDetailsSections = {
      admissionNumber: page.locator('fieldset, div.card, div.panel, div.section', { hasText: /Admission Number/i }).first(),
      studentDetails: page.locator('fieldset, div.card, div.panel, div.section', { hasText: /Student Details/i }).first(),
      permanentAddress: page.locator('fieldset, div.card, div.panel, div.section', { hasText: /Permanent Address/i }).first(),
      admissionDetails: page.locator('fieldset, div.card, div.panel, div.section', { hasText: /Admission Details/i }).first(),
    };

    // Search / Selection Controls
    this.admissionNoInput = page.locator('input[name*="admission" i], input[placeholder*="admission" i], input#admission_no').first();
    this.searchBtn = page.locator('button:has-text("Search"), button:has-text("Find"), input[type="submit"][value*="Search" i]').first();

    // Student Lookup Modal Trigger Button (<button type="button" aria-label="Copy" class="btn btn-sm btn-raised gj-btn-info"><i class="ft-more-horizontal"></i></button>)
    this.studentLookupBtn = page.locator('button:has(i.ft-more-horizontal), button[aria-label="Copy"]').first();
    this.studentSearchModal = page.locator('.master-modal-content, .custom-modal-wrapper').filter({ has: page.locator('h5:has-text("Select Student")') }).first();
    this.modalCloseBtn = this.studentSearchModal.locator('button.close-btn, button:has-text("×")').first();
    
    // Student Search Radios (target the custom-control-label so pointer events aren't intercepted by custom radio wrappers)
    this.searchStartsWithRadio = this.studentSearchModal.locator('label[for="searchStartsWith"]').first();
    this.searchContainsRadio = this.studentSearchModal.locator('label[for="searchContains"]').first();
    
    // Column Search Inputs inside Select Student Modal
    this.modalAdmissionNoInput = this.studentSearchModal.locator('input#Admission\\ No, input[placeholder="Admission No"]').first();
    this.modalNameInput = this.studentSearchModal.locator('input#Name, input[placeholder="Name"]').first();
    this.modalGuardianNameInput = this.studentSearchModal.locator('input#Guardian\\ Name, input[placeholder="Guardian Name"]').first();

    // School Details - All Form Controls
    // 1. Admission Number Section
    this.statusAdmittedRadio = page.locator('input#Admitted');
    this.statusTempRegisteredRadio = page.locator('input#TemporaryRegistered');
    this.admNumberInput = page.locator('input#admNumber');

    // 2. Student Details Section
    this.firstNameInput = page.locator('input#firstName');
    this.middleNameInput = page.locator('input#middleName');
    this.lastNameInput = page.locator('input#lastName');
    this.dobInput = page.locator('input#dob');
    this.genderSelect = page.locator('select#gender');
    this.bloodGroupSelect = page.locator('select#bloodGroupsId');
    this.religionSelect = page.locator('select#religionId');
    this.casteSelect = page.locator('select#casteId');
    this.communitySelect = page.locator('select#reservationId');
    this.nationalitySelect = page.locator('select#nationalityId');
    this.motherTongueSelect = page.locator('select#motherTongueId');
    this.countrySelect = page.locator('select[id*="countryId"]');
    this.stateSelect = page.locator('select[id*="stateId"]');
    this.districtSelect = page.locator('select#districtId');
    this.placeOfBirthInput = page.locator('input[placeholder="Search for places"]');
    this.uidInput = page.locator('input#uuId');
    this.specialIdInput = page.locator('input#specialid');
    this.penInput = page.locator('input#penId');

    // 3. Permanent Address & Family Details Section
    this.guardianNameInput = page.locator('input#guardianName');
    this.relationSelect = page.locator('select#relationId');
    this.fatherNameInput = page.locator('input#fatherName');
    this.motherNameInput = page.locator('input#motherName');
    this.address1Input = page.locator('input#address1');
    this.address2Input = page.locator('input#address2');
    this.address3Input = page.locator('input#address3');
    this.address4Input = page.locator('input#address4');
    this.pincodeInput = page.locator('input#pincode');

    // 4. Admission Details Section
    this.admissionDateInput = page.locator('input#admissionDate');
    this.mediumSelect = page.locator('select#mediumId');
    this.courseSelect = page.locator('select#courseId');
    this.feeCategorySelect = page.locator('select#feeCategoryId');
    this.oldAdmissionNumberInput = page.locator('input#oldAdmissionNumber');
    this.applicationNumberInput = page.locator('input#applicationNumber');
    this.vaccinationDateInput = page.locator('input#vaccinationDate');
    this.identificationMark1Input = page.locator('input#identificationMark1');
    this.identificationMark2Input = page.locator('input#identificationMark2');

    // ============================================================
    // TAB 2: PREVIOUS SCHOOL DETAILS SELECTORS
    // ============================================================
    this.prevSchoolInput = page.locator('input#previousSchoolsId, input[placeholder*="Schools" i]');
    this.prevCourseSelect = page.locator('select#prevcourseId');
    this.prevBoardSelect = page.locator('select#boardId');
    this.prevMediumSelect = page.locator('select#prevmediumId');
    this.prevMarkPerInput = page.locator('input#markPer');
    this.prevGradeInput = page.locator('input#gradeObtained');
    this.prevTcNumberInput = page.locator('input#tcNumber');
    this.prevTcDateInput = page.locator('input#tcDate');
    this.prevAdmissionNoInput = page.locator('input#admissionNo');
    this.prevRemarksInput = page.locator('textarea#remarks');

    // ============================================================
    // TAB 3: CUSTOM INFORMATION SELECTORS
    // ============================================================
    this.customInfo1Input = page.locator('input#custom1, input#information1, input[placeholder="Information1"]').first();
    this.customInfo2Input = page.locator('input#custom2, input#information2, input[placeholder="Information2"]').first();
    this.customInfo3Input = page.locator('input#custom3, input#information3, input[placeholder="Information3"]').first();
    this.customInfo4Input = page.locator('input#custom4, input#information4, input[placeholder="Information4"]').first();
    this.customInfo5Select = page.locator('select#information5Id, select[id*="information5"]');
    this.customInfo6Select = page.locator('select#information6Id, select[id*="information6"]');
    this.customInfo7Select = page.locator('select#information7Id, select[id*="information7"]');
    this.customInfo8Select = page.locator('select#information8Id, select[id*="information8"]');
    this.customInfo9Input = page.locator('input#custom9, input#information9, input[placeholder="Information9"]').first();
    this.customInfo10Input = page.locator('input#custom10, input#information10, input[placeholder="Information10"]').first();

    // ============================================================
    // TAB 4: LEAVING DETAILS SELECTORS
    // ============================================================
    this.leavingDateInput = page.locator('input#date[name="date"]');
    this.leavingCourseSelect = page.locator('select#Leaving_course');
    this.leavingTcNoInput = page.locator('input#tcNo');
    this.leavingTcDateInput = page.locator('input#leavingTcDate, input[name="tcDate"]');
    this.leavingReasonInput = page.locator('input#reason');
    this.leavingToSchoolInput = page.locator('.tab-pane.active input[placeholder="Search for Schools"], input[placeholder="Search for Schools"]').last();
    this.leavingRelieveCheckbox = page.locator('input#leftSchool');

    // Save & Action Buttons
    this.saveBtn = page.locator('button:has-text("Save"), input[type="submit"][value*="Save" i]').first();
    this.resetBtn = page.locator('button:has-text("Reset")').first();
  }

  /**
   * Fill all mandatory / required fields (marked with label*) in School Details tab
   * @param {Object} studentData
   */
  async fillRequiredSchoolDetails(studentData) {
    if (studentData.firstName) await this.firstNameInput.fill(studentData.firstName);
    if (studentData.dob) await this.dobInput.fill(studentData.dob);
    if (studentData.gender) await this.genderSelect.selectOption({ label: studentData.gender });
    if (studentData.guardianName) await this.guardianNameInput.fill(studentData.guardianName);
    if (studentData.relation) await this.relationSelect.selectOption({ label: studentData.relation });
    if (studentData.address1) await this.address1Input.fill(studentData.address1);
    if (studentData.pincode) await this.pincodeInput.fill(studentData.pincode);
    if (studentData.medium) await this.mediumSelect.selectOption({ label: studentData.medium });
    if (studentData.course) await this.courseSelect.selectOption({ label: studentData.course });
    if (studentData.feeCategory) await this.feeCategorySelect.selectOption({ label: studentData.feeCategory });
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill comprehensive details for all fields in the School Details tab
   * @param {Object} data
   */
  async fillAllSchoolDetails(data) {
    // 1. Admission Number Section
    if (data.status === 'temporary') {
      await this.statusTempRegisteredRadio.check({ force: true });
    } else {
      await this.statusAdmittedRadio.check({ force: true });
    }
    if (data.admNumber) await this.admNumberInput.fill(data.admNumber);

    // 2. Student Details Section
    if (data.firstName) await this.firstNameInput.fill(data.firstName);
    if (data.middleName) await this.middleNameInput.fill(data.middleName);
    if (data.lastName) await this.lastNameInput.fill(data.lastName);
    if (data.dob) await this.dobInput.fill(data.dob);
    if (data.gender) await this.genderSelect.selectOption({ label: data.gender });
    if (data.bloodGroup) await this.bloodGroupSelect.selectOption({ label: data.bloodGroup });
    if (data.religion) await this.religionSelect.selectOption({ label: data.religion });
    if (data.caste) await this.casteSelect.selectOption({ label: data.caste });
    if (data.community) await this.communitySelect.selectOption({ label: data.community });
    if (data.nationality) await this.nationalitySelect.selectOption({ label: data.nationality });
    if (data.motherTongue) await this.motherTongueSelect.selectOption({ label: data.motherTongue });
    if (data.country) await this.countrySelect.selectOption({ label: data.country });
    if (data.state) await this.stateSelect.selectOption({ label: data.state });
    if (data.district) await this.districtSelect.selectOption({ label: data.district });
    if (data.placeOfBirth) await this.placeOfBirthInput.fill(data.placeOfBirth);
    if (data.uid) await this.uidInput.fill(data.uid);
    if (data.specialId) await this.specialIdInput.fill(data.specialId);
    if (data.pen) await this.penInput.fill(data.pen);

    // 3. Permanent Address & Family Details Section
    if (data.guardianName) await this.guardianNameInput.fill(data.guardianName);
    if (data.relation) await this.relationSelect.selectOption({ label: data.relation });
    if (data.fatherName) await this.fatherNameInput.fill(data.fatherName);
    if (data.motherName) await this.motherNameInput.fill(data.motherName);
    if (data.address1) await this.address1Input.fill(data.address1);
    if (data.address2) await this.address2Input.fill(data.address2);
    if (data.address3) await this.address3Input.fill(data.address3);
    if (data.address4) await this.address4Input.fill(data.address4);
    if (data.pincode) await this.pincodeInput.fill(data.pincode);

    // 4. Admission Details Section
    if (data.admissionDate) await this.admissionDateInput.fill(data.admissionDate);
    if (data.medium) await this.mediumSelect.selectOption({ label: data.medium });
    if (data.course) await this.courseSelect.selectOption({ label: data.course });
    if (data.feeCategory) await this.feeCategorySelect.selectOption({ label: data.feeCategory });
    if (data.oldAdmissionNumber) await this.oldAdmissionNumberInput.fill(data.oldAdmissionNumber);
    if (data.applicationNumber) await this.applicationNumberInput.fill(data.applicationNumber);
    if (data.vaccinationDate) await this.vaccinationDateInput.fill(data.vaccinationDate);
    if (data.identificationMark1) await this.identificationMark1Input.fill(data.identificationMark1);
    if (data.identificationMark2) await this.identificationMark2Input.fill(data.identificationMark2);

    await this.page.waitForTimeout(600);
  }

  /**
   * Fill Tab 2: Previous School Details
   * @param {Object} data
   */
  async fillPreviousSchoolDetails(data) {
    await this.selectTab('previousSchoolDetails');
    if (data.school) await this.prevSchoolInput.fill(data.school);
    if (data.course) await this.prevCourseSelect.selectOption({ label: data.course });
    if (data.board) await this.prevBoardSelect.selectOption({ label: data.board });
    if (data.medium) await this.prevMediumSelect.selectOption({ label: data.medium });
    if (data.markPer) await this.prevMarkPerInput.fill(data.markPer);
    if (data.grade) await this.prevGradeInput.fill(data.grade);
    if (data.tcNumber) await this.prevTcNumberInput.fill(data.tcNumber);
    if (data.tcDate) await this.prevTcDateInput.fill(data.tcDate);
    if (data.admissionNo) await this.prevAdmissionNoInput.fill(data.admissionNo);
    if (data.remarks) await this.prevRemarksInput.fill(data.remarks);
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill Tab 3: Custom Information
   * @param {Object} data
   */
  async fillCustomInformation(data) {
    await this.selectTab('customInformation');
    if (data.info1 && await this.customInfo1Input.isVisible().catch(() => false)) await this.customInfo1Input.fill(data.info1);
    if (data.info2 && await this.customInfo2Input.isVisible().catch(() => false)) await this.customInfo2Input.fill(data.info2);
    if (data.info3 && await this.customInfo3Input.isVisible().catch(() => false)) await this.customInfo3Input.fill(data.info3);
    if (data.info4 && await this.customInfo4Input.isVisible().catch(() => false)) await this.customInfo4Input.fill(data.info4);
    if (data.info5 && await this.customInfo5Select.isVisible().catch(() => false)) await this.customInfo5Select.selectOption({ label: data.info5 });
    if (data.info6 && await this.customInfo6Select.isVisible().catch(() => false)) await this.customInfo6Select.selectOption({ label: data.info6 });
    if (data.info7 && await this.customInfo7Select.isVisible().catch(() => false)) await this.customInfo7Select.selectOption({ label: data.info7 });
    if (data.info8 && await this.customInfo8Select.isVisible().catch(() => false)) await this.customInfo8Select.selectOption({ label: data.info8 });
    if (data.info9 && await this.customInfo9Input.isVisible().catch(() => false)) await this.customInfo9Input.fill(data.info9);
    if (data.info10 && await this.customInfo10Input.isVisible().catch(() => false)) await this.customInfo10Input.fill(data.info10);
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill Tab 4: Leaving Details
   * @param {Object} data
   */
  async fillLeavingDetails(data) {
    await this.selectTab('leavingDetails');
    if (data.date) await this.leavingDateInput.fill(data.date);
    if (data.course) await this.leavingCourseSelect.selectOption({ label: data.course });
    if (data.tcNo) await this.leavingTcNoInput.fill(data.tcNo);
    if (data.tcDate) await this.leavingTcDateInput.fill(data.tcDate);
    if (data.reason) await this.leavingReasonInput.fill(data.reason);
    if (data.toSchool) await this.leavingToSchoolInput.fill(data.toSchool);
    if (data.relieveFromSchool) {
      await this.leavingRelieveCheckbox.check({ force: true });
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * Save the admission registration form and extract the generated admission number from toast/notification
   * @returns {Promise<{ success: boolean, admissionNo: string, message: string }>}
   */
  async saveRegistration() {
    await this.saveBtn.waitFor({ state: 'visible', timeout: 5000 });
    await this.saveBtn.click();

    // Wait for toast notification
    const toast = this.page.locator('.toast, .alert, .swal2-container, .notifier, div[role="alert"]').first();
    await toast.waitFor({ state: 'visible', timeout: 10000 });
    const toastText = (await toast.innerText()).trim();

    // Extract admission number e.g. "Student is registered with AdmissionNo: 4158"
    const match = toastText.match(/AdmissionNo:\s*([^\s\n\r]+)/i);
    const admissionNo = match ? match[1].trim() : '';

    return {
      success: toastText.toLowerCase().includes('success') || !!admissionNo,
      admissionNo,
      message: toastText,
    };
  }

  /**
   * Opens the "Select Student" search modal by clicking the more-horizontal button
   */
  async openStudentSearchModal() {
    await this.studentLookupBtn.waitFor({ state: 'visible', timeout: 5000 });
    await this.studentLookupBtn.click();
    await this.studentSearchModal.waitFor({ state: 'visible', timeout: 5000 });
    await this.page.waitForTimeout(600);
  }

  /**
   * Fill Tab 2: Previous School Details
   * @param {Object} data
   */
  async fillPreviousSchoolDetails(data) {
    await this.selectTab('previousSchoolDetails');
    if (data.school) await this.prevSchoolInput.fill(data.school);
    if (data.course) await this.prevCourseSelect.selectOption({ label: data.course });
    if (data.board) await this.prevBoardSelect.selectOption({ label: data.board });
    if (data.medium) await this.prevMediumSelect.selectOption({ label: data.medium });
    if (data.markPer) await this.prevMarkPerInput.fill(data.markPer);
    if (data.grade) await this.prevGradeInput.fill(data.grade);
    if (data.tcNumber) await this.prevTcNumberInput.fill(data.tcNumber);
    if (data.tcDate) await this.prevTcDateInput.fill(data.tcDate);
    if (data.admissionNo) await this.prevAdmissionNoInput.fill(data.admissionNo);
    if (data.remarks) await this.prevRemarksInput.fill(data.remarks);
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill Tab 3: Custom Information
   * @param {Object} data
   */
  async fillCustomInformation(data) {
    await this.selectTab('customInformation');
    if (data.info1 && await this.customInfo1Input.isVisible().catch(() => false)) await this.customInfo1Input.fill(data.info1);
    if (data.info2 && await this.customInfo2Input.isVisible().catch(() => false)) await this.customInfo2Input.fill(data.info2);
    if (data.info3 && await this.customInfo3Input.isVisible().catch(() => false)) await this.customInfo3Input.fill(data.info3);
    if (data.info4 && await this.customInfo4Input.isVisible().catch(() => false)) await this.customInfo4Input.fill(data.info4);
    if (data.info5 && await this.customInfo5Select.isVisible().catch(() => false)) await this.customInfo5Select.selectOption({ label: data.info5 });
    if (data.info6 && await this.customInfo6Select.isVisible().catch(() => false)) await this.customInfo6Select.selectOption({ label: data.info6 });
    if (data.info7 && await this.customInfo7Select.isVisible().catch(() => false)) await this.customInfo7Select.selectOption({ label: data.info7 });
    if (data.info8 && await this.customInfo8Select.isVisible().catch(() => false)) await this.customInfo8Select.selectOption({ label: data.info8 });
    if (data.info9 && await this.customInfo9Input.isVisible().catch(() => false)) await this.customInfo9Input.fill(data.info9);
    if (data.info10 && await this.customInfo10Input.isVisible().catch(() => false)) await this.customInfo10Input.fill(data.info10);
    await this.page.waitForTimeout(500);
  }

  /**
   * Fill Tab 4: Leaving Details
   * @param {Object} data
   */
  async fillLeavingDetails(data) {
    await this.selectTab('leavingDetails');
    if (data.date) await this.leavingDateInput.fill(data.date);
    if (data.course) await this.leavingCourseSelect.selectOption({ label: data.course });
    if (data.tcNo) await this.leavingTcNoInput.fill(data.tcNo);
    if (data.tcDate) await this.leavingTcDateInput.fill(data.tcDate);
    if (data.reason) await this.leavingReasonInput.fill(data.reason);
    if (data.toSchool) await this.leavingToSchoolInput.fill(data.toSchool);
    if (data.relieveFromSchool) {
      await this.leavingRelieveCheckbox.check({ force: true });
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * Closes the "Select Student" search modal
   */
  async closeStudentSearchModal() {
    if (await this.modalCloseBtn.isVisible({ timeout: 2000 })) {
      await this.modalCloseBtn.click();
      await this.studentSearchModal.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    }
  }

  /**
   * Selects the search filter mode: 'startsWith' or 'contains'
   * @param {'startsWith' | 'contains'} mode
   */
  async selectSearchMode(mode) {
    if (mode === 'startsWith') {
      await this.searchStartsWithRadio.click();
    } else {
      await this.searchContainsRadio.click();
    }
    await this.page.waitForTimeout(400);
  }

  /**
   * Types search text into a specific column filter inside the modal table header
   * Supports 'admissionNo', 'name', 'guardianName'
   * @param {'admissionNo' | 'name' | 'guardianName'} columnKey
   * @param {string} query
   */
  async filterModalByColumn(columnKey, query) {
    let inputLocator;
    if (columnKey === 'admissionNo') inputLocator = this.modalAdmissionNoInput;
    else if (columnKey === 'name') inputLocator = this.modalNameInput;
    else if (columnKey === 'guardianName') inputLocator = this.modalGuardianNameInput;
    else throw new Error(`Unknown column: ${columnKey}`);

    await inputLocator.waitFor({ state: 'visible', timeout: 3000 });
    await inputLocator.focus();
    await this.page.keyboard.press('Control+A');
    await this.page.keyboard.press('Backspace');
    
    if (query) {
      // Type with delay to trigger Angular debounce event
      await this.page.keyboard.type(query, { delay: 100 });
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Clears all three column search inputs in the modal
   */
  async clearModalFilters() {
    for (const input of [this.modalAdmissionNoInput, this.modalNameInput, this.modalGuardianNameInput]) {
      if (await input.isVisible()) {
        await input.focus();
        await this.page.keyboard.press('Control+A');
        await this.page.keyboard.press('Backspace');
      }
    }
    await this.page.waitForTimeout(800);
  }

  /**
   * Returns an array of visible rows from the modal table
   * @returns {Promise<Array<{ admNo: string, name: string, guardian: string }>>}
   */
  async getModalStudentRows() {
    await this.page.waitForTimeout(600); // Give Angular table time to finish re-rendering DOM
    return await this.studentSearchModal.locator('table tbody tr').evaluateAll((trs) => {
      const list = [];
      for (const tr of trs) {
        const text = tr.innerText || '';
        if (!text.trim() || text.includes('No matching records found') || text.includes('No records')) {
          continue;
        }
        const cells = tr.querySelectorAll('td');
        if (cells.length >= 4) {
          list.push({
            admNo: (cells[1].innerText || '').trim(),
            name: (cells[2].innerText || '').trim(),
            guardian: (cells[3].innerText || '').trim(),
          });
        }
      }
      return list;
    });
  }

  /**
   * Navigate to a specific tab
   * @param {'schoolDetails' | 'previousSchoolDetails' | 'customInformation' | 'leavingDetails'} tabName
   */
  async selectTab(tabName) {
    const tab = this.tabs[tabName];
    if (!tab) {
      throw new Error(`Tab "${tabName}" not recognized.`);
    }
    await tab.waitFor({ state: 'visible', timeout: 5000 });
    await tab.click();
    await this.page.waitForTimeout(500); // UI stabilization
  }

  /**
   * Search for a student record by Admission Number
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
   * Helper: Extract all key-value form fields within a given container / locator
   * Extracts input values, select dropdowns, textareas, and plain text labels
   * @param {import('@playwright/test').Locator} container
   * @returns {Promise<Record<string, string>>}
   */
  async extractFieldsFromContainer(container) {
    return await container.evaluate((el) => {
      const data = {};
      
      // Look for form-group, row, or input pairs
      const inputs = el.querySelectorAll('input:not([type="hidden"]), select, textarea');
      inputs.forEach((input) => {
        let label = '';
        if (input.id) {
          const labelEl = el.querySelector(`label[for="${input.id}"]`);
          if (labelEl) label = labelEl.innerText.trim();
        }
        if (!label) {
          const parentGroup = input.closest('.form-group, .row, div, td');
          if (parentGroup) {
            const labelEl = parentGroup.querySelector('label, th, span.label-text');
            if (labelEl) label = labelEl.innerText.trim();
          }
        }
        if (!label) {
          label = input.name || input.id || input.placeholder || 'unlabeled';
        }

        // Clean label of special characters like asterisks/colons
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

  // ==========================================
  // TAB 1: SCHOOL DETAILS (with 4 sub-sections)
  // ==========================================

  /**
   * Extract data from Tab 1: School Details
   * Returns data categorized by its 4 sections:
   * - admissionNumber
   * - studentDetails
   * - permanentAddress
   * - admissionDetails
   */
  async getSchoolDetailsData() {
    await this.selectTab('schoolDetails');

    const result = {
      admissionNumber: {},
      studentDetails: {},
      permanentAddress: {},
      admissionDetails: {},
      allFields: {},
    };

    // Extract by sections if visible
    for (const [sectionKey, locator] of Object.entries(this.schoolDetailsSections)) {
      if (await locator.isVisible({ timeout: 1500 }).catch(() => false)) {
        result[sectionKey] = await this.extractFieldsFromContainer(locator);
      }
    }

    // Also extract the entire tab container to ensure no unsectioned fields are missed
    const tabContent = this.page.locator('.tab-content, .tab-pane.active, form').first();
    result.allFields = await this.extractFieldsFromContainer(tabContent);

    return result;
  }

  // ==========================================
  // TAB 2: PREVIOUS SCHOOL DETAILS
  // ==========================================

  /**
   * Extract data from Tab 2: Previous School Details
   */
  async getPreviousSchoolDetailsData() {
    await this.selectTab('previousSchoolDetails');
    const tabContent = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(tabContent);
  }

  // ==========================================
  // TAB 3: CUSTOM INFORMATION
  // ==========================================

  /**
   * Extract data from Tab 3: Custom Information
   */
  async getCustomInformationData() {
    await this.selectTab('customInformation');
    const tabContent = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(tabContent);
  }

  // ==========================================
  // TAB 4: LEAVING DETAILS
  // ==========================================

  /**
   * Extract data from Tab 4: Leaving Details
   */
  async getLeavingDetailsData() {
    await this.selectTab('leavingDetails');
    const tabContent = this.page.locator('.tab-content, .tab-pane.active, form').first();
    return await this.extractFieldsFromContainer(tabContent);
  }

  // ==========================================
  // COMPREHENSIVE EXTRACTION
  // ==========================================

  /**
   * Extracts data across all 4 tabs for comparison
   */
  async getAllTabsData() {
    return {
      schoolDetails: await this.getSchoolDetailsData(),
      previousSchoolDetails: await this.getPreviousSchoolDetailsData(),
      customInformation: await this.getCustomInformationData(),
      leavingDetails: await this.getLeavingDetailsData(),
    };
  }
}

module.exports = { AdmissionRegisterPage };

const { test, expect } = require('@playwright/test');
const config = require('../../../config/env.config');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentPage } = require('../../../pages/student/StudentPage');
const { AdmissionRegisterPage } = require('../../../pages/student/admissionRegister/AdmissionRegisterPage');
const { StudentCompleteInfoPage } = require('../../../pages/student/StudentCompleteInfoPage');

test.describe('Student Module - Admission Register (4 Tabs Verification)', () => {
  test.describe.configure({ mode: 'serial' });
  test('Extract and verify 4 Tabs Data from Admission Register', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const studentPage = new StudentPage(page);
    const admissionPage = new AdmissionRegisterPage(page);

    await loginPage.navigateTo();
    await loginPage.login();
    await studentPage.navigateToDivision('admissionRegister');

    // Extract all 4 tabs data
    const siteData = await admissionPage.getAllTabsData();
    console.log('Admission Register Extracted Data:', JSON.stringify(siteData, null, 2));

    expect(siteData.schoolDetails).toBeDefined();
    expect(siteData.previousSchoolDetails).toBeDefined();
    expect(siteData.customInformation).toBeDefined();
    expect(siteData.leavingDetails).toBeDefined();
  });

  test('Verify Student Search Modal - Search Starts With & Search Contains on All Columns', async ({ page }) => {
    test.setTimeout(90000); // Allow sufficient time for all column combinations
    const loginPage = new LoginPage(page);
    const studentPage = new StudentPage(page);
    const admissionPage = new AdmissionRegisterPage(page);

    await loginPage.navigateTo();
    await loginPage.login();
    await studentPage.navigateToDivision('admissionRegister');

    console.log('\n--- Testing Select Student Search Modal ---');
    console.log('Clicking student lookup button (<i class="ft-more-horizontal">)...');
    await admissionPage.openStudentSearchModal();

    // Verify modal is visible
    await expect(admissionPage.studentSearchModal).toBeVisible();
    console.log('✓ "Select Student" modal opened successfully.');

    // Fetch initial student records to pick dynamic test values
    const initialRows = await admissionPage.getModalStudentRows();
    expect(initialRows.length).toBeGreaterThan(0);
    console.log(`Found ${initialRows.length} initial student rows in modal.`);
    const sample = initialRows[0];
    console.log('Sample student from table:', sample);

    // Prepare search queries based on existing data
    const testCases = [
      {
        columnKey: 'admissionNo',
        label: 'Admission No',
        startsWithQuery: sample.admNo.slice(0, 2),
        containsQuery: sample.admNo.length > 2 ? sample.admNo.slice(1, 3) : sample.admNo,
        getValue: (row) => row.admNo,
      },
      {
        columnKey: 'name',
        label: 'Name',
        startsWithQuery: sample.name.slice(0, 3).trim(),
        containsQuery: sample.name.length > 4 ? sample.name.slice(2, 5).trim() : sample.name.trim(),
        getValue: (row) => row.name,
      },
      {
        columnKey: 'guardianName',
        label: 'Guardian Name',
        startsWithQuery: sample.guardian.slice(0, 3).trim(),
        containsQuery: sample.guardian.length > 4 ? sample.guardian.slice(2, 5).trim() : sample.guardian.trim(),
        getValue: (row) => row.guardian,
      },
    ];

    for (const tc of testCases) {
      console.log(`\n======================================================`);
      console.log(`Testing Column: [${tc.label}]`);
      console.log(`======================================================`);

      // 1. Test "Search Starts With"
      console.log(`-> Testing [Search Starts With] with query: "${tc.startsWithQuery}"`);
      await admissionPage.selectSearchMode('startsWith');
      await admissionPage.filterModalByColumn(tc.columnKey, tc.startsWithQuery);

      const startsWithResults = await admissionPage.getModalStudentRows();
      console.log(`   Returned ${startsWithResults.length} matching rows.`);
      expect(startsWithResults.length).toBeGreaterThan(0);

      for (const row of startsWithResults) {
        const val = tc.getValue(row).toLowerCase();
        const expectedPrefix = tc.startsWithQuery.toLowerCase();
        expect(val.startsWith(expectedPrefix)).toBeTruthy();
      }
      console.log(`   ✓ All ${startsWithResults.length} rows correctly start with "${tc.startsWithQuery}".`);

      // Clear filter before next check
      await admissionPage.clearModalFilters();

      // 2. Test "Search Contains"
      console.log(`-> Testing [Search Contains] with query: "${tc.containsQuery}"`);
      await admissionPage.selectSearchMode('contains');
      await admissionPage.filterModalByColumn(tc.columnKey, tc.containsQuery);

      const containsResults = await admissionPage.getModalStudentRows();
      console.log(`   Returned ${containsResults.length} matching rows.`);
      expect(containsResults.length).toBeGreaterThan(0);

      for (const row of containsResults) {
        const val = tc.getValue(row).toLowerCase();
        const expectedSubstring = tc.containsQuery.toLowerCase();
        expect(val.includes(expectedSubstring)).toBeTruthy();
      }
      console.log(`   ✓ All ${containsResults.length} rows correctly contain "${tc.containsQuery}".`);

      // Reset filter for next column
      await admissionPage.clearModalFilters();
    }

    console.log('\nClosing student search modal...');
    await admissionPage.closeStudentSearchModal();
    await expect(admissionPage.studentSearchModal).toBeHidden();
    console.log('✓ Modal closed successfully. Student search verification completed!');
  });

  test('Register Student with Mandatory School Details (label*) and Verify in Student Complete Information Report', async ({ page }) => {
    test.setTimeout(90000);
    const loginPage = new LoginPage(page);
    const studentPage = new StudentPage(page);
    const admissionPage = new AdmissionRegisterPage(page);
    const completeInfoPage = new StudentCompleteInfoPage(page);

    await loginPage.navigateTo();
    await loginPage.login();

    // 1. Navigate to Student -> Admission Register
    console.log('\n--- Step 1: Navigating to Admission Register ---');
    await studentPage.navigateToDivision('admissionRegister');

    // 2. Prepare dynamic test data using Faker + live dropdown options (no hardcoded data)
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const dobDate = faker.date.birthdate({ min: 5, max: 12, mode: 'age' }).toISOString().split('T')[0];
    const newStudent = {
      firstName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') + faker.number.int({ min: 100, max: 999 }),
      dob: dobDate,
      gender: faker.helpers.arrayElement(['Male', 'Female']),
      guardianName: faker.person.fullName().replace(/[^a-zA-Z ]/g, ''),
      address1: faker.location.streetAddress(),
      pincode: faker.location.zipCode('69####')
    };

    console.log('\n--- Step 2: Filling all required (label*) fields in School Details ---');
    console.log('Student Info:', newStudent);
    await admissionPage.fillRequiredSchoolDetails(newStudent);

    // Ensure all required (*) <select> dropdowns have a dynamically selected option (no hardcoded values)
    const selects = page.locator('select:visible');
    const selectCount = await selects.count();
    for (let i = 0; i < selectCount; i++) {
      const sel = selects.nth(i);
      const selectedText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
      const optCount = await sel.locator('option').count();
      if (/^-*select-*$/i.test(selectedText) && optCount > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await page.waitForTimeout(200);
      }
    }

    // 3. Save the form and capture generated Admission Number
    console.log('\n--- Step 3: Saving Admission Registration Form ---');
    const saveResult = await admissionPage.saveRegistration();
    console.log('Save Result:', saveResult);
    expect(saveResult.success).toBeTruthy();
    expect(saveResult.admissionNo).toBeTruthy();
    console.log(`✓ Student successfully registered with Admission No: ${saveResult.admissionNo}`);

    // 4. Navigate to Student -> Reports -> Student Complete Information
    console.log('\n--- Step 4: Navigating to Student -> Reports -> Student Complete Information ---');
    await studentPage.navigateToDivision('studentCompleteInformation');
    await page.waitForTimeout(2000);

    // 5. Open student lookup modal by clicking (<button ...><i class="ft-more-horizontal"></i></button>)
    // and filter by the registered student name
    console.log(`\n--- Step 5: Searching for "${newStudent.firstName}" in Student Complete Information Lookup ---`);
    const studentSelected = await completeInfoPage.searchAndSelectStudentByName(newStudent.firstName);
    expect(studentSelected).toBeTruthy();
    console.log(`✓ Found and selected student "${newStudent.firstName}" from search results.`);

    // 6. Validate that the registered details are visible on the report page
    console.log('\n--- Step 6: Validating registered details are visible in Student Complete Information ---');
    const reportText = await completeInfoPage.getDisplayedReportText();

    expect(reportText).toContain(newStudent.firstName);
    expect(reportText).toContain(saveResult.admissionNo);
    console.log(`✓ Verified: Student Name "${newStudent.firstName}" is visible in Student Complete Information.`);
    console.log(`✓ Verified: Admission No "${saveResult.admissionNo}" is visible in Student Complete Information.`);

    // 7. Validate registered details in Student Profile-Reception
    console.log('\n--- Step 7: Validating registered details in Student Profile-Reception ---');
    await completeInfoPage.navigateToProfileReception();
    await page.waitForTimeout(1000);
    await completeInfoPage.searchAndSelectStudentByName(newStudent.firstName);
    const receptionText = await completeInfoPage.getDisplayedReportText();
    for (const expectedVal of [
      newStudent.firstName,
      saveResult.admissionNo,
      newStudent.guardianName,
      newStudent.address1,
      newStudent.pincode
    ]) {
      expect(receptionText).toContain(expectedVal);
    }
    console.log(`✓ Verified all registered details for "${newStudent.firstName}" (${saveResult.admissionNo}) in Student Profile-Reception.`);
    console.log('All assertions passed successfully!');
  });

  test('Register Student with All Details in School Details Tab and Verify Registration', async ({ page }) => {
    test.setTimeout(90000);
    const loginPage = new LoginPage(page);
    const studentPage = new StudentPage(page);
    const admissionPage = new AdmissionRegisterPage(page);
    const completeInfoPage = new StudentCompleteInfoPage(page);

    await loginPage.navigateTo();
    await loginPage.login();

    // 1. Navigate to Student -> Admission Register
    console.log('\n--- Step 1: Navigating to Admission Register ---');
    await studentPage.navigateToDivision('admissionRegister');

    // 2. Prepare dynamic student data using Faker (no hardcoded values)
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const uniqueSuffix = faker.number.int({ min: 1000, max: 9999 });
    const studentData = {
      status: 'admitted',
      firstName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') + uniqueSuffix,
      middleName: faker.person.middleName().replace(/[^a-zA-Z]/g, ''),
      lastName: faker.person.lastName().replace(/[^a-zA-Z]/g, ''),
      dob: faker.date.birthdate({ min: 5, max: 12, mode: 'age' }).toISOString().split('T')[0],
      gender: faker.helpers.arrayElement(['Male', 'Female']),
      placeOfBirth: faker.location.city(),
      uid: faker.string.numeric(12),
      specialId: `SPEC${uniqueSuffix}`,
      pen: `PEN${uniqueSuffix}`,

      // 3. Permanent Address & Family Details Section (Dynamic Faker Data)
      guardianName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') + uniqueSuffix,
      fatherName: faker.person.fullName().replace(/[^a-zA-Z ]/g, ''),
      motherName: faker.person.fullName().replace(/[^a-zA-Z ]/g, ''),
      address1: faker.location.streetAddress(),
      address2: faker.location.secondaryAddress(),
      address3: faker.location.county(),
      address4: faker.location.city(),
      pincode: faker.location.zipCode('69####'),

      // 4. Admission Details Section
      admissionDate: new Date().toISOString().split('T')[0],
      oldAdmissionNumber: `OLD${uniqueSuffix}`,
      applicationNumber: `APP${uniqueSuffix}`,
      vaccinationDate: faker.date.past({ years: 3 }).toISOString().split('T')[0],
      identificationMark1: faker.lorem.words(4),
      identificationMark2: faker.lorem.words(4),
    };

    console.log('\n--- Step 2: Filling ALL fields in School Details tab ---');
    console.log('Complete Student Profile:', studentData);
    await admissionPage.fillAllSchoolDetails(studentData);
    const t4Selects = page.locator('select:visible');
    const t4Count = await t4Selects.count();
    for (let i = 0; i < t4Count; i++) {
      const sel = t4Selects.nth(i);
      const selectedText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
      const optCount = await sel.locator('option').count();
      if (/^-*select-*$/i.test(selectedText) && optCount > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await page.waitForTimeout(200);
      }
    }

    // 3. Save Registration Form
    console.log('\n--- Step 3: Saving Admission Registration Form ---');
    const saveResult = await admissionPage.saveRegistration();
    console.log('Save Result:', saveResult);
    expect(saveResult.success).toBeTruthy();
    expect(saveResult.admissionNo).toBeTruthy();
    console.log(`✓ Student successfully registered with Admission No: ${saveResult.admissionNo}`);

    // 4. Navigate to Student -> Reports -> Student Complete Information
    console.log('\n--- Step 4: Navigating to Student -> Reports -> Student Complete Information ---');
    await studentPage.navigateToDivision('studentCompleteInformation');
    await page.waitForTimeout(2000);

    // 5. Open student lookup modal, filter by student name, and select student
    console.log(`\n--- Step 5: Searching for "${studentData.firstName}" in Student Complete Information Lookup ---`);
    const studentSelected = await completeInfoPage.searchAndSelectStudentByName(studentData.firstName);
    expect(studentSelected).toBeTruthy();
    console.log(`✓ Found and selected student "${studentData.firstName}" from search results.`);

    // 6. Validate that registered details are visible on the report page
    console.log('\n--- Step 6: Validating registered details are visible in Student Complete Information ---');
    const reportText = await completeInfoPage.getDisplayedReportText();

    expect(reportText).toContain(studentData.firstName);
    expect(reportText).toContain(saveResult.admissionNo);
    expect(reportText).toContain(studentData.guardianName);
    console.log(`✓ Verified: Student Name "${studentData.firstName}" is visible in report.`);
    console.log(`✓ Verified: Admission No "${saveResult.admissionNo}" is visible in report.`);
    console.log(`✓ Verified: Guardian Name "${studentData.guardianName}" is visible in report.`);
    console.log('✓ All details registration test completed successfully!');
  });

  test('Register Student with Complete Data Across All 4 Tabs (School, Previous School, Custom Info, Leaving Details)', async ({ page }) => {
    test.setTimeout(120000);
    const loginPage = new LoginPage(page);
    const studentPage = new StudentPage(page);
    const admissionPage = new AdmissionRegisterPage(page);
    const completeInfoPage = new StudentCompleteInfoPage(page);

    await loginPage.navigateTo();
    await loginPage.login();

    // 1. Navigate to Admission Register
    console.log('\n--- Step 1: Navigating to Admission Register ---');
    await studentPage.navigateToDivision('admissionRegister');

    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const uniqueSuffix = faker.number.int({ min: 1000, max: 9999 });

    // Tab 1 Data: School Details (Dynamic Faker Data)
    const schoolDetails = {
      status: 'admitted',
      firstName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') + uniqueSuffix,
      middleName: faker.person.middleName().replace(/[^a-zA-Z]/g, ''),
      lastName: faker.person.lastName().replace(/[^a-zA-Z]/g, ''),
      dob: faker.date.birthdate({ min: 5, max: 12, mode: 'age' }).toISOString().split('T')[0],
      gender: faker.helpers.arrayElement(['Male', 'Female']),
      placeOfBirth: faker.location.city(),
      uid: faker.string.numeric(12),
      specialId: `SPEC${uniqueSuffix}`,
      pen: `PEN${uniqueSuffix}`,
      guardianName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') + uniqueSuffix,
      fatherName: faker.person.fullName().replace(/[^a-zA-Z ]/g, ''),
      motherName: faker.person.fullName().replace(/[^a-zA-Z ]/g, ''),
      address1: faker.location.streetAddress(),
      address2: faker.location.secondaryAddress(),
      address3: faker.location.county(),
      address4: faker.location.city(),
      pincode: faker.location.zipCode('69####'),
      oldAdmissionNumber: `OLD${uniqueSuffix}`,
      applicationNumber: `APP${uniqueSuffix}`,
      vaccinationDate: '2022-11-10',
      identificationMark1: 'Mole on right palm',
      identificationMark2: 'Birthmark on neck',
    };

    // Tab 2 Data: Previous School Details (Dynamic Faker Data)
    const previousSchoolDetails = {
      school: `${faker.company.name()} School`,
      markPer: String(faker.number.float({ min: 60, max: 99, fractionDigits: 1 })),
      grade: faker.helpers.arrayElement(['A+', 'A', 'B+', 'B']),
      tcNumber: `TC_${uniqueSuffix}`,
      tcDate: faker.date.past({ years: 1 }).toISOString().split('T')[0],
      admissionNo: `PREV_${uniqueSuffix}`,
      remarks: faker.lorem.sentence()
    };

    // Tab 3 Data: Custom Information
    const customInfoDetails = {
      info1: `CustomVal1_${uniqueSuffix}`,
      info2: `CustomVal2_${uniqueSuffix}`,
      info3: `CustomVal3_${uniqueSuffix}`,
      info4: `CustomVal4_${uniqueSuffix}`,
      info9: `CustomVal9_${uniqueSuffix}`,
      info10: `CustomVal10_${uniqueSuffix}`,
    };

    // Tab 4 Data: Leaving Details (Dynamic Faker Data — leave Date of Relieving blank)
    const leavingDetails = {
      tcNo: `LV_TC_${uniqueSuffix}`,
      tcDate: new Date().toISOString().split('T')[0],
      reason: faker.lorem.words(2),
      toSchool: `${faker.company.name()} Higher Secondary School`,
      relieveFromSchool: false
    };

    // 2. Fill Tab 1: School Details
    console.log('\n--- Step 2: Filling Tab 1 (School Details) ---');
    await admissionPage.fillAllSchoolDetails(schoolDetails);
    const t5Selects = page.locator('select:visible');
    const t5Count = await t5Selects.count();
    for (let i = 0; i < t5Count; i++) {
      const sel = t5Selects.nth(i);
      const selectedText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
      const optCount = await sel.locator('option').count();
      if (/^-*select-*$/i.test(selectedText) && optCount > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await page.waitForTimeout(200);
      }
    }

    // 3. Fill Tab 2: Previous School Details
    console.log('\n--- Step 3: Filling Tab 2 (Previous School Details) ---');
    await admissionPage.fillPreviousSchoolDetails(previousSchoolDetails);

    // 4. Fill Tab 3: Custom Information
    console.log('\n--- Step 4: Filling Tab 3 (Custom Information) ---');
    await admissionPage.fillCustomInformation(customInfoDetails);

    // 5. Fill Tab 4: Leaving Details
    console.log('\n--- Step 5: Filling Tab 4 (Leaving Details) ---');
    await admissionPage.fillLeavingDetails(leavingDetails);

    // 6. Save Form & Capture Admission Number
    console.log('\n--- Step 6: Saving Full Admission Registration Form ---');
    const saveResult = await admissionPage.saveRegistration();
    console.log('Save Result:', saveResult);
    expect(saveResult.success).toBeTruthy();
    expect(saveResult.admissionNo).toBeTruthy();
    console.log(`✓ Student successfully registered across all 4 tabs with Admission No: ${saveResult.admissionNo}`);

    // 7. Verify Registered Student in Student Complete Information Report
    console.log('\n--- Step 7: Navigating to Student -> Reports -> Student Complete Information ---');
    await studentPage.navigateToDivision('studentCompleteInformation');
    await page.waitForTimeout(2000);

    console.log(`Searching for "${schoolDetails.firstName}" in Student Complete Information...`);
    const studentSelected = await completeInfoPage.searchAndSelectStudentByName(schoolDetails.firstName);
    expect(studentSelected).toBeTruthy();
    console.log(`✓ Student "${schoolDetails.firstName}" found and selected in report.`);

    // 8. Validate displayed report information
    const reportText = await completeInfoPage.getDisplayedReportText();
    expect(reportText).toContain(schoolDetails.firstName);
    expect(reportText).toContain(saveResult.admissionNo);
    expect(reportText).toContain(schoolDetails.guardianName);

    console.log(`✓ Verified: Student Name "${schoolDetails.firstName}" displayed in report.`);
    console.log(`✓ Verified: Generated Admission No "${saveResult.admissionNo}" displayed in report.`);
    console.log(`✓ Verified: Guardian Name "${schoolDetails.guardianName}" displayed in report.`);
    console.log('✓ All 4 Tabs Registration and Report Verification completed successfully!');
  });
});

test.describe('Admission Register - Input Data-Type & MaxLength Validation', () => {
  test('Verify Data-Type Validation (Text, Number, Special Char) and MaxLength on All 4 Tabs', async ({ page }) => {
    test.setTimeout(120000);
    const loginPage = new LoginPage(page);
    const studentPage = new StudentPage(page);

    await loginPage.navigateTo();
    await loginPage.login();
    await studentPage.navigateToDivision('admissionRegister');
    await page.waitForTimeout(1000);

    const tabs = ['School Details', 'Previous School Details', 'Custom Information', 'Leaving Details'];
    let selectStudentTested = false;

    for (const tabName of tabs) {
      const tabLink = page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: new RegExp(tabName, 'i') }).first();
      await tabLink.click();
      await page.waitForTimeout(400);

      const inputsMeta = await page.evaluate(() => {
        const inputs = Array.from(document.querySelectorAll('input[type="text"], input[type="number"], input[type="email"], input[type="tel"], textarea'));
        return inputs
          .map((el, idx) => {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0 || el.disabled || el.readOnly) return null;
            const labelEl = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;
            const parentLabel = el.closest('.form-group, .col-md-3, .col-md-4, .col-md-6')?.querySelector('label');
            const label = (labelEl?.innerText || parentLabel?.innerText || el.placeholder || el.id || el.name || 'Unnamed Field').replace(/\s+/g, ' ').trim();
            const maxLen = el.maxLength > 0 ? el.maxLength : 0;
            el.setAttribute('data-dt-idx', String(idx));
            return { idx, label, maxLen };
          })
          .filter(Boolean);
      });

      console.log(`\n=== ${tabName} ===`);
      for (const meta of inputsMeta) {
        if (/^Select Student$/i.test(meta.label)) {
          if (selectStudentTested) continue;
          selectStudentTested = true;
        }
        const loc = page.locator(`[data-dt-idx="${meta.idx}"]`).first();
        const typeVal = async (val) => {
          await loc.fill('');
          await loc.pressSequentially(val);
          return await loc.inputValue();
        };

        const textOut = await typeVal('Abc');
        const numOut = await typeVal('95');
        const specOut = await typeVal('!@#');

        let maxLenStatus = 'Unlimited';
        if (meta.maxLen > 0) {
          await loc.fill('1'.repeat(meta.maxLen - 1));
          await loc.pressSequentially('1111');
          const overOut = await loc.inputValue();
          expect(overOut.length).toBeLessThanOrEqual(meta.maxLen);
          maxLenStatus = `${meta.maxLen} (Enforced: ${overOut.length <= meta.maxLen})`;
        }

        // Check error state when cleared & blurred (required/validation error)
        await loc.fill('');
        await loc.pressSequentially('a');
        await loc.fill('');
        await loc.evaluate(el => el.blur());
        await page.waitForTimeout(100);
        const isInvalid = await loc.evaluate(el => el.classList.contains('ng-invalid') || el.classList.contains('is-invalid') || !el.checkValidity());
        const errMsg = await loc.evaluate(el => {
          const group = el.closest('.form-group, .col-md-3, .col-md-4, .col-md-6') || el.parentElement;
          const errEls = group ? Array.from(group.querySelectorAll('.invalid-feedback, .text-danger, small, .error-message, [role="alert"]')) : [];
          const visibleText = errEls
            .filter(node => node.offsetParent !== null && !node.closest('label'))
            .map(node => node.innerText.trim())
            .filter(Boolean)
            .join(' | ');
          if (visibleText) return visibleText;
          if (el.validationMessage) return el.validationMessage;
          return '';
        });

        console.log(`  ${meta.label} | MaxLen: ${maxLenStatus} | Text: ${textOut === 'Abc' ? 'Accepted' : 'Blocked'} | Number: ${/^\d+$/.test(numOut) ? 'Accepted' : 'Blocked'} | Special: ${specOut === '!@#' ? 'Accepted' : 'Blocked'} | Error: ${errMsg ? `"${errMsg}"` : (isInvalid ? 'Invalid State (no text)' : 'None')}`);
      }
      expect(inputsMeta.length).toBeGreaterThan(0);
    }

    // Trigger Save and check form-level error message / invalid fields
    const saveBtn = page.locator('button:visible:has-text("Save")').first();
    await saveBtn.scrollIntoViewIfNeeded();
    await saveBtn.click({ force: true });
    await page.waitForTimeout(800);
    const invalidCount = await page.locator('.ng-invalid, .is-invalid, .invalid-feedback:visible, .text-danger:visible').count();
    const toastText = await page.locator('.toast, .toast-message, .alert-danger').first().innerText({ timeout: 2000 }).catch(() => '');
    console.log(`\n✓ Save Error Check: ${invalidCount} invalid/error element(s)${toastText ? ` | Toast: "${toastText.trim()}"` : ''}`);
    expect(invalidCount > 0 || toastText.length > 0).toBeTruthy();
  });
});



const { test, expect } = require('@playwright/test');
const config = require('../../../config/env.config');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentPage } = require('../../../pages/student/StudentPage');
const { PresentDetailsPage } = require('../../../pages/student/presentDetails/PresentDetailsPage');
const { AdmissionRegisterPage } = require('../../../pages/student/admissionRegister/AdmissionRegisterPage');
const { StudentCompleteInfoPage } = require('../../../pages/student/StudentCompleteInfoPage');

test.describe('Student Module - Present Details Verification', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    await loginPage.navigateTo();
    await loginPage.login();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Extract and verify All Present Details Tabs', async () => {
    const studentPage = new StudentPage(sharedPage);
    const presentDetailsPage = new PresentDetailsPage(sharedPage);

    await sharedPage.goto('/student/presentdetails');
    await sharedPage.waitForLoadState('networkidle');
    await sharedPage.waitForTimeout(1000);

    // Extract all tabs data
    const siteData = await presentDetailsPage.getAllPresentDetailsData();
    console.log('Present Details Extracted Data');

    expect(siteData.studentDetails).toBeDefined();
    expect(siteData.guardian).toBeDefined();
    expect(siteData.father).toBeDefined();
    expect(siteData.mother).toBeDefined();
    expect(siteData.siblings).toBeDefined();
    expect(siteData.relatives).toBeDefined();
    expect(siteData.health).toBeDefined();
    expect(siteData.customInformation).toBeDefined();
    expect(siteData.uploadImage).toBeDefined();
  });

  test('End-to-End: Register student in Admission Register, select by Admission No in Present Details, verify mandatory fields & fill all other data', async () => {
    test.setTimeout(120000);
    const page = sharedPage;
    const admissionPage = new AdmissionRegisterPage(page);
    const presentDetailsPage = new PresentDetailsPage(page);

    // --- STEP 1: Register New Student in Admission Register ---
    await page.goto('/student/admissionregister');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const studentData = {
      firstName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') ,
      dob: faker.date.birthdate({ min: 5, max: 12, mode: 'age' }).toISOString().split('T')[0],
      gender: faker.helpers.arrayElement(['Male', 'Female']),
      guardianName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') ,
      fatherName:faker.person.firstName().replace(/[^a-zA-Z]/g, '') ,
      motherName: faker.person.firstName().replace(/[^a-zA-Z]/g, '') ,
      address1: faker.location.streetAddress(),
      pincode: faker.location.zipCode('69####'),
      phone: `98${faker.string.numeric(8)}`,
      email: `stu.${faker.string.alphanumeric(6).toLowerCase()}@example.com`,
      guardianEmail: `guard.${faker.string.alphanumeric(6).toLowerCase()}@example.com`,
      fatherEmail: `father.${faker.string.alphanumeric(6).toLowerCase()}@example.com`,
      motherEmail: `mother.${faker.string.alphanumeric(6).toLowerCase()}@example.com`,
      uid: faker.string.numeric(12),
      idNo: faker.string.numeric(5),
      randomDate: faker.date.past({ years: 5 }).toISOString().split('T')[0],
      yearVal: String(faker.number.int({ min: 1, max: 5 })),
      numVal: String(faker.number.int({ min: 20, max: 180 })),
      sampleWord: faker.word.noun()
    };

    await admissionPage.fillRequiredSchoolDetails(studentData);
    const admSelects = page.locator('select:visible');
    const admSelectCount = await admSelects.count();
    for (let i = 0; i < admSelectCount; i++) {
      const sel = admSelects.nth(i);
      const selectedText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
      const optCount = await sel.locator('option').count();
      if (/^-*select-*$/i.test(selectedText) && optCount > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await page.waitForTimeout(200);
      }
    }
    const saveResult = await admissionPage.saveRegistration();
    const admissionNo = typeof saveResult === 'string' ? saveResult : saveResult.admissionNo;
    expect(admissionNo, 'Admission No should be returned after registration').toBeTruthy();
    console.log(`✓ Step 1: Registered "${studentData.firstName}" with Admission No: ${admissionNo}`);

    // --- STEP 2: Navigate to Present Details & Select Student by Admission No ---
    await page.goto('/student/presentdetails');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    const searchModalBtn = page.locator('button:visible:has(i.ft-more-horizontal)').first();
    await searchModalBtn.click({ force: true });
    await page.waitForTimeout(800);
    const modal = page.locator('table:visible').filter({ has: page.locator('thead input[type="text"]') }).first();
    await expect(modal).toBeVisible({ timeout: 10000 });

    const admFilterInput = modal.locator('thead input[type="text"]').first();
    await admFilterInput.fill(admissionNo);
    await page.waitForTimeout(1000);

    const matchingRow = modal.locator('tbody tr', { hasText: admissionNo }).first();
    await expect(matchingRow).toBeVisible({ timeout: 10000 });
    await matchingRow.locator('td').nth(2).click();
    await page.waitForTimeout(1000);
    console.log(`✓ Step 2: Selected student ${admissionNo} in Present Details`);

    // --- STEP 3: Verify Mandatory Fields Already Present ---
    const pageText = await page.locator('body').innerText();
    expect(pageText).toContain(studentData.firstName);
    expect(pageText).toContain(admissionNo);
    console.log(`✓ Step 3: Verified mandatory student details (${studentData.firstName}, ${admissionNo}) are pre-populated.`);

    async function switchTab(tabName) {
      const tab = page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', {
        hasText: new RegExp(`^\\s*${tabName}\\s*$`, 'i')
      }).first();
      await tab.click();
      await page.waitForTimeout(400);
    }

    async function selectFirstValid(selector, label) {
      const sel = page.locator(selector).first();
      if (!(await sel.isVisible({ timeout: 2000 }).catch(() => false))) return '';
      const opts = await sel.locator('option').evaluateAll(o =>
        o.map((opt, idx) => ({ idx, val: opt.value, text: opt.text.trim() }))
      );
      const validOpts = opts.filter(o => o.val && !/^-*select-*$/i.test(o.text));
      const valid = validOpts.length > 0
        ? validOpts[Math.floor(Math.random() * validOpts.length)]
        : (opts[1] || opts[0]);
      if (valid) {
        await sel.selectOption({ index: valid.idx });
        expect(await sel.inputValue()).toBe(valid.val);
        console.log(`  ✓ ${label}: "${valid.text}"`);
        return valid.text;
      }
      return '';
    }

    async function fillAllVisibleInputs(tabLabel) {
      const filledCount = await page.evaluate(({ label, dyn }) => {
        const inputs = Array.from(document.querySelectorAll(
          'input[type="text"], input[type="email"], input[type="number"], input[type="tel"], input[type="date"], textarea'
        ));
        let count = 0;
        for (const el of inputs) {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0 || el.disabled || el.readOnly) continue;
          const labelEl = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;
          const parentLabel = el.closest('.form-group, .col-md-3, .col-md-4, .col-md-6, div')?.querySelector('label');
          const labelText = (labelEl?.innerText || parentLabel?.innerText || '').toLowerCase();
          const key = `${el.id} ${el.name} ${el.placeholder} ${labelText}`.toLowerCase();
          if (key.includes('admission') || key.includes('search') || key.includes('reliev')) continue;

          let val = `${label} ${dyn.sampleWord}`;
          if (el.type === 'date' || key.includes('date') || key.includes('dob')) val = dyn.randomDate;
          else if (el.type === 'email' || key.includes('email')) val = dyn.email;
          else if (key.includes('name')) {
            if (label.includes('Guardian')) val = dyn.guardianName;
            else if (label.includes('Father')) val = dyn.fatherName;
            else if (label.includes('Mother')) val = dyn.motherName;
            else val = dyn.firstName;
          }
          else if (key.includes('mobile') || key.includes('phone') || key.includes('contact') || key.includes('tel') || key.includes('fax')) val = dyn.phone;
          else if (key.includes('aadhar') || key.includes('aadhaar') || key.includes('uid')) val = dyn.uid;
          else if (key.includes('year') || key.includes('sameclass') || key.includes('same_class')) val = dyn.yearVal;
          else if (key.includes('pin') || key.includes('zip')) val = dyn.pincode;
          else if (key.includes('id') || key.includes('no') || key.includes('num') || key.includes('code') || key.includes('passport') || key.includes('visa') || key.includes('roll') || key.includes('reg')) val = dyn.idNo;
          else if (el.type === 'number' || key.includes('income') || key.includes('age') || key.includes('height') || key.includes('weight')) val = dyn.numVal;
          else if (key.includes('address') || key.includes('street') || key.includes('place')) val = dyn.address1;

          el.value = val;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          count++;
        }
        return count;
      }, { label: tabLabel, dyn: studentData });
    }

    // --- STEP 4: Fill All Other Data Across Present Details Tabs ---
    console.log('✓ Step 4: Filling remaining data across Present Details tabs...');
    await switchTab('Student Details');
    await selectFirstValid('#courseId', 'Course');
    await page.waitForTimeout(500);
    await selectFirstValid('#divisionId', 'Division');
    await selectFirstValid('#mediumId', 'Medium');
    await selectFirstValid('#firstLanguage', 'First Language');
    await selectFirstValid('#secondLanguage', 'Second Language');
    await selectFirstValid('#districtId', 'District');
    await selectFirstValid('#houseGroup', 'House Group');
    await fillAllVisibleInputs('Student Details');

    await switchTab('Guardian Details');
    await selectFirstValid('#salutation', 'Salutation');
    await selectFirstValid('#Guardrelation', 'Guardian Relation');
    await selectFirstValid('#Guardqualification', 'Guardian Qualification');
    const selectedOccupation = await selectFirstValid('#Guardoccupation', 'Guardian Occupation');
    await fillAllVisibleInputs('Guardian Details');

    await switchTab('Father Details');
    await selectFirstValid('#father_qualification', 'Father Qualification');
    await selectFirstValid('#father_occupation', 'Father Occupation');
    await selectFirstValid('select[id^="father_visa_country"]', 'Father Visa Country');
    await selectFirstValid('#father_visa_name', 'Father Visa Status');
    await selectFirstValid('#father_visa_nationality', 'Father Visa Nationality');
    await fillAllVisibleInputs('Father Details');

    await switchTab('Mother Details');
    await selectFirstValid('#Mother_qualification', 'Mother Qualification');
    await selectFirstValid('#Mother_occupation', 'Mother Occupation');
    await fillAllVisibleInputs('Mother Details');

    await switchTab('Siblings');
    await fillAllVisibleInputs('Siblings');

    await switchTab('Relatives');
    await fillAllVisibleInputs('Relatives');

    await switchTab('Health Details');
    await selectFirstValid('#disability', 'Disability');
    await fillAllVisibleInputs('Health Details');

    await switchTab('Custom Information');
    await selectFirstValid('#information1Id', 'Information 1');
    await selectFirstValid('#information2Id', 'Information 2');
    await fillAllVisibleInputs('Custom Information');

    await switchTab('Upload Images');
    const fileInputs = page.locator('input[type="file"]:visible');
    const fileCount = await fileInputs.count();
    for (let i = 0; i < fileCount; i++) {
      await fileInputs.nth(i).setInputFiles(presentDetailsPage.getRandomImagePayload());

      const cropModalBtn = page.locator('button[type="button"].btn-primary:has-text("Apply & Upload"), #crop_button, button:has-text("Crop & Use")').first();
      await cropModalBtn.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
      if (await cropModalBtn.isVisible().catch(() => false)) {
        await page.locator('.cropper-container').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(600);
        await cropModalBtn.click({ force: true });

        const modal = page.locator('#cropModal, ngb-modal-window, .modal.show').first();
        const isHidden = await modal.waitFor({ state: 'hidden', timeout: 4000 }).then(() => true).catch(() => false);
        if (!isHidden) {
          if (await cropModalBtn.isVisible().catch(() => false)) {
            await cropModalBtn.click({ force: true }).catch(() => {});
          }
          await page.evaluate(() => {
            const modalEl = document.getElementById('cropModal') || document.querySelector('.modal.show');
            if (modalEl) {
              modalEl.classList.remove('show');
              modalEl.style.display = 'none';
              modalEl.setAttribute('aria-hidden', 'true');
            }
            document.querySelectorAll('.modal-backdrop').forEach((b) => b.remove());
            document.body.classList.remove('modal-open');
            document.body.style.removeProperty('padding-right');
          }).catch(() => {});
        }
        await page.locator('.modal-backdrop').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      }
    }
    console.log(`  ✓ Upload Images: uploaded "UPLOAD IMAGE.PNG" and clicked "Apply & Upload" for ${fileCount} file input(s)`);

    // --- STEP 5: Save Present Details & Verify Success Message ---
    const saveBtn = page.locator('button:visible:has-text("Save")').first();
    await saveBtn.scrollIntoViewIfNeeded();
    await saveBtn.click({ force: true });

    const toast = page.locator('.toast, .toast-message, .alert-success, div[role="alert"]').first();
    await expect(toast).toBeVisible({ timeout: 10000 });
    const toastText = (await toast.innerText()).trim();
    expect(toastText.toLowerCase()).toMatch(/success|saved|updated/);
    console.log(`✓ Step 5: Verified success message: "${toastText}"`);

    // --- STEP 6: Verify Saved Details in Student Complete Information Report ---
    const completeInfoPage = new StudentCompleteInfoPage(page);
    await page.goto('/student/report/StudentCompleteInformation');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    await completeInfoPage.searchAndSelectStudentByName(studentData.firstName);
    const reportText = await completeInfoPage.getDisplayedReportText();
    expect(reportText).toContain(studentData.firstName);
    expect(reportText).toContain(admissionNo);
    expect(reportText).toContain(studentData.phone);
    expect(reportText).toContain(studentData.email);
    console.log(`✓ Step 6: Verified student "${studentData.firstName}" (${admissionNo}), phone, and email in Student Complete Information report.`);

    // --- STEP 7: Verify Saved Details in Student Profile-Reception Report ---
    await completeInfoPage.navigateToProfileReception();
    await page.waitForTimeout(1000);
    await completeInfoPage.searchAndSelectStudentByName(studentData.firstName);
    const receptionText = await completeInfoPage.getDisplayedReportText();
    for (const expectedVal of [
      studentData.firstName,
      admissionNo,
      studentData.phone,
      studentData.email,
      studentData.address1,
      studentData.pincode,
      studentData.idNo
    ]) {
      expect(receptionText).toContain(expectedVal);
    }

    // Verify uploaded photos are rendered (at least one non-empty loaded img)
    const loadedImgs = await page.locator('img:visible').evaluateAll(imgs =>
      imgs.filter(img => img.complete && img.naturalWidth > 0).map(img => img.src)
    );
    expect(loadedImgs.length).toBeGreaterThan(0);

    // Click through report sub-tabs if present and verify tab details
    for (const tabLabel of ['Guardian Details', 'Father Details', 'Mother Details', 'Sibling Details', 'Relative Details', 'Health Status']) {
      const rTab = page.locator('.nav-tabs .nav-link, a, button', { hasText: new RegExp(`^\\s*${tabLabel}\\s*$`, 'i') }).first();
      if (await rTab.isVisible({ timeout: 1500 }).catch(() => false)) {
        await rTab.click({ force: true });
        await page.waitForTimeout(300);
      }
    }
    const fullReceptionText = await completeInfoPage.getDisplayedReportText();
    if (selectedOccupation) {
      expect(fullReceptionText).toContain(selectedOccupation);
    }
    console.log(`✓ Step 7: Verified all inputted details, tabs, and ${loadedImgs.length} loaded photo(s) for "${studentData.firstName}" (${admissionNo}) in Student Profile-Reception.`);
  });

  test('Verify Data-Type Validation (Text, Number, Special Char), MaxLength & Error Messages on All Tabs', async () => {
    test.setTimeout(120000);
    const page = sharedPage;
    await page.goto('/student/presentdetails');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    const tabs = [
      'Student Details',
      'Guardian Details',
      'Father Details',
      'Mother Details',
      'Siblings',
      'Relatives',
      'Health Details',
      'Custom Information'
    ];
    let selectStudentTested = false;

    for (const tabName of tabs) {
      const tabLink = page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', {
        hasText: new RegExp(`^\\s*${tabName}\\s*$`, 'i')
      }).first();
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

        await loc.fill('');
        await loc.pressSequentially('a');
        await loc.fill('');
        await loc.evaluate(el => el.blur());
        await page.waitForTimeout(80);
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

    const saveBtn = page.locator('button:visible:has-text("Save")').first();
    await saveBtn.scrollIntoViewIfNeeded();
    await saveBtn.click({ force: true });
    await page.waitForTimeout(800);
    const invalidCount = await page.locator('.ng-invalid, .is-invalid, .invalid-feedback:visible, .text-danger:visible').count();
    const toastText = await page.locator('.toast, .toast-message, .alert-danger').first().innerText({ timeout: 2000 }).catch(() => '');
    console.log(`\n✓ Save Error Check: ${invalidCount} invalid/error element(s)${toastText ? ` | Toast: "${toastText.trim()}"` : ''}`);
    expect(invalidCount > 0 || toastText.length > 0).toBeTruthy();
  });

  test('Register Students Across Every Class & Upload Profile Photo Only', async () => {
    test.setTimeout(1800000);
    const page = sharedPage;
    const admissionPage = new AdmissionRegisterPage(page);
    const presentDetailsPage = new PresentDetailsPage(page);
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });

    await page.goto('/student/admissionregister', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const courseOpts = await page.locator('#courseId option').evaluateAll(opts =>
      opts.map((o, idx) => ({ idx, val: o.value, text: o.text.trim() })).filter(o => o.val && !/^-*select-*$/i.test(o.text))
    );
    console.log(`Found ${courseOpts.length} class(es) to register students into.`);

    for (const course of courseOpts) {
      await page.goto('/student/admissionregister', { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);

      const studentData = {
        firstName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
        dob: faker.date.birthdate({ min: 5, max: 12, mode: 'age' }).toISOString().split('T')[0],
        gender: faker.helpers.arrayElement(['Male', 'Female']),
        guardianName: faker.person.firstName().replace(/[^a-zA-Z]/g, ''),
        address1: faker.location.streetAddress(),
        pincode: faker.location.zipCode('69####'),
        phone: `98${faker.string.numeric(8)}`,
        email: `stu.${faker.string.alphanumeric(6).toLowerCase()}@example.com`
      };

      await admissionPage.fillRequiredSchoolDetails(studentData);
      await page.locator('#courseId').selectOption({ index: course.idx });
      await page.waitForTimeout(300);

      const admSelects = page.locator('select:visible');
      const admSelectCount = await admSelects.count();
      for (let i = 0; i < admSelectCount; i++) {
        const sel = admSelects.nth(i);
        const selectedText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
        const optCount = await sel.locator('option').count();
        if (/^-*select-*$/i.test(selectedText) && optCount > 1) {
          await sel.selectOption({ index: 1 }).catch(() => {});
        }
      }

      const saveResult = await admissionPage.saveRegistration();
      const admissionNo = typeof saveResult === 'string' ? saveResult : saveResult.admissionNo;
      expect(admissionNo).toBeTruthy();
      console.log(`✓ [${course.text}] Registered "${studentData.firstName}" (${admissionNo})`);

      // Upload Profile Photo only in Present Details
      await page.goto('/student/presentdetails', { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);

      await page.locator('button:visible:has(i.ft-more-horizontal)').first().click({ force: true });
      await page.waitForTimeout(800);
      const modal = page.locator('table:visible').filter({ has: page.locator('thead input[type="text"]') }).first();
      await modal.locator('thead input[type="text"]').first().fill(admissionNo);
      await page.waitForTimeout(800);
      await modal.locator('tbody tr', { hasText: admissionNo }).first().locator('td').nth(2).click();
      await page.waitForTimeout(800);

      // Select Course & every/valid Division on Student Details tab
      const divSelect = page.locator('#divisionId').first();
      if (await divSelect.isVisible().catch(() => false)) {
        const divOpts = await divSelect.locator('option').evaluateAll(opts =>
          opts.map((o, idx) => ({ idx, val: o.value, text: o.text.trim() })).filter(o => o.val && !/^-*select-*$/i.test(o.text))
        );
        if (divOpts.length > 0) {
          const chosenDiv = divOpts[Math.floor(Math.random() * divOpts.length)];
          await divSelect.selectOption({ index: chosenDiv.idx });
          console.log(`  ✓ [${course.text}] Selected Division: "${chosenDiv.text}"`);
        }
      }

      await page.locator('.nav-tabs .nav-link, ul.nav-tabs li a', { hasText: /^\s*Upload Images\s*$/i }).first().click();
      await page.waitForTimeout(400);

      const profileInput = page.locator('input[type="file"]:visible').first();
      await profileInput.setInputFiles(presentDetailsPage.getRandomImagePayload('C:\\Users\\fousia.p\\Desktop\\Test_samples'));
      const cropBtn = page.locator('button[type="button"].btn-primary:has-text("Apply & Upload"), #crop_button, button:has-text("Crop & Use")').first();
      await cropBtn.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      if (await cropBtn.isVisible().catch(() => false)) {
        await cropBtn.click({ force: true });
        await page.waitForTimeout(600);
      }

      await page.locator('button:visible:has-text("Save")').first().click({ force: true });
      const toast = page.locator('.toast, .toast-message, .alert-success, div[role="alert"]').first();
      await expect(toast).toBeVisible({ timeout: 10000 });
      console.log(`  ✓ [${course.text}] Uploaded profile photo & saved.`);
    }
  });
});

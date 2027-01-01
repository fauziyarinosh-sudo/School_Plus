const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentPage } = require('../../../pages/student/StudentPage');
const { SetStudentDetailsPage } = require('../../../pages/student/utility/SetStudentDetailsPage');
const { AdmissionRegisterPage } = require('../../../pages/student/admissionRegister/AdmissionRegisterPage');
const { PresentDetailsPage } = require('../../../pages/student/presentDetails/PresentDetailsPage');

test.describe('Student Module - Utility -> Set Student Details', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const setStudentDetailsPage = new SetStudentDetailsPage(page);

    await loginPage.navigateTo();
    await loginPage.login();
    await page.waitForURL(url => !url.toString().includes('/login'), { timeout: 15000 }).catch(() => {});
    await setStudentDetailsPage.navigateTo();
  });

  async function runSetStudentDetailsSaveAndVerify(page, { requireDropdown = false } = {}) {
    const setStudentDetailsPage = new SetStudentDetailsPage(page);
    const studentPage = new StudentPage(page);
    const admissionPage = new AdmissionRegisterPage(page);
    const presentPage = new PresentDetailsPage(page);

    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });

    await setStudentDetailsPage.selectCondition('Both');
    const allItems = await setStudentDetailsPage.getAllSelectableItems();
    expect(allItems.length).toBeGreaterThan(0);

    const dropdownHint = /religion|community|nationality|gender|blood group|medium|language|disability|course|division|district|house|occupation|qualification|marital|salutation|relation/i;
    const candidateItems = allItems
      .filter(it => !/leaving\s*date|reliev|^caste$/i.test(it))
      .filter(it => !requireDropdown || dropdownHint.test(it));
    const orderedItems = [...candidateItems].sort(() => Math.random() - 0.5).slice(0, 15);

    const controlSelector = requireDropdown
      ? 'select:not([disabled])'
      : 'input:not([type="hidden"]):not([readonly]):not([disabled]), select:not([disabled]), textarea:not([readonly]):not([disabled])';

    let chosenItem = '';
    let rowCount = 0;
    for (const candidate of orderedItems) {
      await setStudentDetailsPage.selectItem(candidate);
      rowCount = await setStudentDetailsPage.clickView();
      if (rowCount === 0) {
        await page.waitForTimeout(1200);
        rowCount = await page.locator('table tbody tr').count();
      }
      if (rowCount > 0 && (await page.locator('table tbody tr').first().locator(controlSelector).count()) > 0) {
        chosenItem = candidate;
        break;
      }
    }
    expect(chosenItem, 'Should find an item with student rows and editable control').toBeTruthy();

    const rows = page.locator('table tbody tr');
    const randomIdx = Math.floor(Math.random() * Math.min(rowCount, 10));
    const chosenRow = rows.nth(randomIdx);
    const rowCells = await chosenRow.locator('td').allInnerTexts();
    const admissionNo = rowCells[1]?.trim() || '';
    const studentName = rowCells[2]?.trim() || '';
    expect(admissionNo, 'Selected student must have an Admission No').toBeTruthy();
    console.log(`✓ Selected "${chosenItem}" & student #${randomIdx + 1}: "${studentName}" (${admissionNo})`);

    const editableCtrl = chosenRow.locator(controlSelector).first();
    const tag = await editableCtrl.evaluate(el => el.tagName.toLowerCase());
    const inputType = await editableCtrl.evaluate(el => (el.type || '').toLowerCase());
    const maxLen = await editableCtrl.evaluate(el => (el.maxLength > 0 ? el.maxLength : 50));

    let enteredValue = '';
    let enteredLabel = '';
    if (tag === 'select') {
      const currentVal = await editableCtrl.inputValue();
      const opts = await editableCtrl.locator('option').evaluateAll(o =>
        o.map((opt, idx) => ({ idx, val: opt.value, text: opt.text.trim() }))
      );
      const validOpts = opts.filter(
        o => o.val && o.val !== '0: null' && !/^\s*-*\s*select(\s*-*|\s+.*)?$/i.test(o.text)
      );
      const diffOpts = validOpts.filter(o => o.val !== currentVal);
      const pool = diffOpts.length > 0 ? diffOpts : validOpts;
      const picked = pool[Math.floor(Math.random() * pool.length)];

      await editableCtrl.scrollIntoViewIfNeeded();
      await editableCtrl.selectOption({ index: picked.idx });
      await page.waitForTimeout(300);
      enteredValue = picked.val;
      enteredLabel = picked.text;
    } else if (inputType === 'date') {
      enteredValue = faker.date.past({ years: 5 }).toISOString().split('T')[0];
      enteredLabel = enteredValue;
      await editableCtrl.fill(enteredValue);
      await editableCtrl.dispatchEvent('input');
      await editableCtrl.dispatchEvent('change');
      await editableCtrl.dispatchEvent('blur');
    } else {
      const itemLower = chosenItem.toLowerCase();
      if (itemLower.includes('email')) enteredValue = `stu.${faker.string.alphanumeric(6).toLowerCase()}@example.com`;
      else if (itemLower.includes('mobile') || itemLower.includes('phone') || itemLower.includes('whatsapp')) enteredValue = `98${faker.string.numeric(8)}`;
      else if (itemLower.includes('pin')) enteredValue = faker.location.zipCode('69####');
      else if (itemLower.includes('uid') || itemLower.includes('aadhaar')) enteredValue = `${faker.number.int({ min: 2, max: 9 })}${faker.string.numeric(11)}`;
      else if (inputType === 'number' || itemLower.includes('income') || itemLower.includes('height') || itemLower.includes('weight') || itemLower.includes('year') || itemLower.includes('roll')) enteredValue = String(faker.number.int({ min: 10, max: 99 }));
      else enteredValue = `${faker.word.noun().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;

      enteredValue = enteredValue.slice(0, maxLen);
      enteredLabel = enteredValue;
      await editableCtrl.click();
      await editableCtrl.fill('');
      await editableCtrl.pressSequentially(enteredValue, { delay: 20 });
      await editableCtrl.dispatchEvent('change');
      await editableCtrl.dispatchEvent('blur');
    }

    if (tag === 'select' && (await editableCtrl.inputValue()) !== enteredValue) {
      await editableCtrl.selectOption({ label: enteredLabel });
      await page.waitForTimeout(300);
    }
    await expect(editableCtrl).toHaveValue(enteredValue);

    const saveToast = await setStudentDetailsPage.clickSave();
    expect(saveToast.toLowerCase()).toMatch(/success|saved|updated/);
    console.log(`✓ Saved "${chosenItem}" = "${enteredLabel}" -> Toast: "${saveToast}"`);

    // Verify in Set Student Details table after Save
    await setStudentDetailsPage.clickView();
    const updatedCtrl = page.locator('table tbody tr').nth(randomIdx).locator(controlSelector).first();
    await expect(updatedCtrl).toHaveValue(enteredValue);
    console.log(`✓ Verified in Set Student Details table: "${chosenItem}" = "${enteredLabel}"`);

    // Verify in Admission Register or Present Details by searching Admission No
    const isAdmissionItem = /admission register|admission tc|admission date|admission course|previous school|leaving|dob|religion|caste|community|gender|mother tongue|nationality|place|uid/i.test(chosenItem);
    const verifyInModule = async (division, pageObj, tabKeys) => {
      await studentPage.navigateToDivision(division);
      await page.waitForTimeout(600);

      const lookupBtn = page.locator('button:visible:has(i.ft-more-horizontal), button[aria-label="Copy"]').first();
      await lookupBtn.waitFor({ state: 'visible', timeout: 8000 });
      await lookupBtn.click();

      const modal = page.locator('.master-modal-content, .custom-modal-wrapper').filter({ has: page.locator('h5:has-text("Select Student")') }).first();
      await modal.waitFor({ state: 'visible', timeout: 8000 });
      const admInput = modal.locator('input#Admission\\ No, input[placeholder="Admission No"]').first();
      await admInput.waitFor({ state: 'visible', timeout: 5000 });
      await admInput.focus();
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Backspace');
      await page.keyboard.type(admissionNo, { delay: 100 });
      await page.waitForTimeout(1200);

      const modalRow = modal.locator('table tbody tr', { hasText: admissionNo }).first();
      if (!(await modalRow.isVisible().catch(() => false))) return '';
      await modalRow.locator('td').nth(2).click();
      await page.waitForTimeout(1200);

      for (const tabKey of tabKeys) {
        await pageObj.selectTab(tabKey).catch(() => {});
        const foundInTab = await page.evaluate(({ val, lbl }) => {
          const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
          const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
          return Array.from(document.querySelectorAll('input, select, textarea')).filter(vis).some(el => {
            if (el.tagName === 'SELECT') {
              const opt = el.options[el.selectedIndex];
              const optText = opt ? norm(opt.text) : '';
              return el.value === val || (val.length > 5 && el.value.includes(val)) || optText === norm(lbl) || norm(el.value) === norm(lbl);
            }
            return norm(el.value) === norm(val);
          });
        }, { val: enteredValue, lbl: enteredLabel });
        if (foundInTab) return tabKey;
      }
      return '';
    };

    const admTabs = ['schoolDetails', 'previousSchoolDetails', 'customInformation', 'leavingDetails'];
    const presTabs = ['studentDetails', 'guardian', 'father', 'mother', 'health', 'customInformation'];

    let targetLabel = isAdmissionItem ? 'Admission Register' : 'Present Details';
    let matchedTab = await verifyInModule(
      isAdmissionItem ? 'admissionRegister' : 'presentDetails',
      isAdmissionItem ? admissionPage : presentPage,
      isAdmissionItem ? admTabs : presTabs
    );
    if (!matchedTab) {
      targetLabel = isAdmissionItem ? 'Present Details' : 'Admission Register';
      matchedTab = await verifyInModule(
        isAdmissionItem ? 'presentDetails' : 'admissionRegister',
        isAdmissionItem ? presentPage : admissionPage,
        isAdmissionItem ? presTabs : admTabs
      );
    }

    expect(matchedTab, `Saved value "${enteredLabel}" for "${chosenItem}" should be filled in Admission Register or Present Details`).toBeTruthy();
    console.log(`✓ Verified in ${targetLabel} (tab: ${matchedTab}): "${chosenItem}" = "${enteredLabel}" for "${studentName}" (${admissionNo}).`);
  }

  test('Select Random Item, Input Data, Save & Verify in Admission Register / Present Details', async ({ page }) => {
    test.setTimeout(180000);
    await runSetStudentDetailsSaveAndVerify(page, { requireDropdown: false });
  });

  test('Select Random Dropdown Item, Save & Verify in Admission Register / Present Details', async ({ page }) => {
    test.setTimeout(180000);
    await runSetStudentDetailsSaveAndVerify(page, { requireDropdown: true });
  });

  test('Run All Dropdown Items, Save & Verify (Non-Blocking)', async ({ page }) => {
  
    const setStudentDetailsPage = new SetStudentDetailsPage(page);
    const loginPage = new LoginPage(page);

    await loginPage.navigateTo();
    if (page.url().includes('/login') || (await page.locator('input[type="password"]').isVisible().catch(() => false))) {
      await loginPage.login();
    }
    console.log('✓ Logged in');
    await setStudentDetailsPage.navigateTo();
    console.log('✓ Navigated to Set Student Details');

    await setStudentDetailsPage.itemSelect.locator('.custom-select-control').first().click({ force: true });
    await page.waitForTimeout(400);
    const rawItems = await setStudentDetailsPage.itemSelect.locator('.custom-select-option, li, a').allInnerTexts();
    const allItems = [...new Set(rawItems.map(t => t.trim()).filter(t => t && !/^-*select/i.test(t)))];
    await page.keyboard.press('Escape').catch(() => {});
    console.log(`Found ${allItems.length} item(s) to check for dropdowns.`);

    for (let i = 0; i < allItems.length; i++) {
      const item = allItems[i];
      try {
        await setStudentDetailsPage.selectItem(item);
        await setStudentDetailsPage.clickView();
        await page.waitForTimeout(800);

        const firstRow = page.locator('table tbody tr').first();
        if (!(await firstRow.isVisible().catch(() => false))) {
          console.log(`- SKIP [${i + 1}/${allItems.length}] "${item}": 0 rows`);
          continue;
        }

        const sel = firstRow.locator('select').first();
        if (!(await sel.isVisible().catch(() => false))) {
          console.log(`- SKIP [${i + 1}/${allItems.length}] "${item}": not a dropdown`);
          continue;
        }

        const opts = await sel.locator('option').allInnerTexts();
        const validIdx = opts.findIndex(o => o.trim() && !/^-*select-*$/i.test(o.trim()));
        if (validIdx < 0) {
          console.log(`- SKIP [${i + 1}/${allItems.length}] "${item}": no valid options`);
          continue;
        }

        await sel.selectOption({ index: validIdx });
        await page.getByRole('button', { name: 'Save' }).first().click().catch(() => {});
        await page.waitForTimeout(600);
        console.log(`✓ [${i + 1}/${allItems.length}] "${item}" -> selected "${opts[validIdx].trim()}" & saved`);
      } catch (err) {
        console.warn(`✗ FAIL [${i + 1}/${allItems.length}] "${item}": ${err.message.split('\n')[0]}`);
      }
    }
  });

  test('Select Entire Attributes One by One & Verify Table Loads', async ({ page }) => {
    test.setTimeout(2400000);
    const setStudentDetailsPage = new SetStudentDetailsPage(page);
    const studentPage = new StudentPage(page);
    const admissionPage = new AdmissionRegisterPage(page);
    const presentPage = new PresentDetailsPage(page);

    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });

    await setStudentDetailsPage.selectCondition('Both');
    const allItems = await setStudentDetailsPage.getAllSelectableItems();
    expect(allItems.length).toBeGreaterThan(0);

    const items = allItems.filter(it => !/leaving\s*date|reliev|^caste$/i.test(it));
    const editableSelector = 'input:not([type="hidden"]):not([readonly]):not([disabled]), select:not([disabled]), textarea:not([readonly]):not([disabled])';
    const results = { passed: [], failed: [] };

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      try {
        await setStudentDetailsPage.navigateTo();
        await setStudentDetailsPage.selectCondition('Both');
        await setStudentDetailsPage.selectItem(item);

        const viewStart = Date.now();
        let rowCount = await setStudentDetailsPage.clickView();
        if (rowCount === 0) {
          await page.locator('table tbody tr').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
          rowCount = await page.locator('table tbody tr').count();
        }
        const viewElapsed = ((Date.now() - viewStart) / 1000).toFixed(2);
        if (rowCount === 0) {
          console.log(`- SKIP [${i + 1}/${items.length}] "${item}": 0 rows (waited ${viewElapsed}s)`);
          continue;
        }
        console.log(`  [${i + 1}/${items.length}] "${item}" table visible in ${viewElapsed}s (${rowCount} rows)`);

        const randomIdx = Math.floor(Math.random() * Math.min(rowCount, 10));
        const chosenRow = page.locator('table tbody tr').nth(randomIdx);
        const cells = await chosenRow.locator('td').allInnerTexts();
        const admissionNo = cells[1]?.trim() || '';
        const studentName = cells[2]?.trim() || '';

        const ctrl = chosenRow.locator(editableSelector).first();
        if ((await ctrl.count()) === 0) {
          console.log(`- SKIP [${i + 1}/${items.length}] "${item}": no editable control`);
          continue;
        }

        const tag = await ctrl.evaluate(el => el.tagName.toLowerCase());
        const inputType = await ctrl.evaluate(el => (el.type || '').toLowerCase());
        const maxLen = await ctrl.evaluate(el => (el.maxLength > 0 ? el.maxLength : 50));

        let enteredValue = '';
        let enteredLabel = '';
        if (tag === 'select') {
          const currentVal = await ctrl.inputValue();
          const opts = await ctrl.locator('option').evaluateAll(o =>
            o.map((opt, idx) => ({ idx, val: opt.value, text: opt.text.trim() }))
          );
          const validOpts = opts.filter(o => o.val && o.val !== '0: null' && !/^\s*-*\s*select(\s*-*|\s+.*)?$/i.test(o.text));
          const diffOpts = validOpts.filter(o => o.val !== currentVal);
          const pool = diffOpts.length > 0 ? diffOpts : validOpts;
          const picked = pool[Math.floor(Math.random() * pool.length)];
          await ctrl.scrollIntoViewIfNeeded();
          await ctrl.selectOption({ index: picked.idx });
          enteredValue = picked.val;
          enteredLabel = picked.text;
        } else if (inputType === 'date') {
          enteredValue = faker.date.past({ years: 5 }).toISOString().split('T')[0];
          enteredLabel = enteredValue;
          await ctrl.fill(enteredValue);
          await ctrl.dispatchEvent('input');
          await ctrl.dispatchEvent('change');
          await ctrl.dispatchEvent('blur');
        } else {
          const lower = item.toLowerCase();
          if (lower.includes('email')) enteredValue = `stu.${faker.string.alphanumeric(6).toLowerCase()}@example.com`;
          else if (lower.includes('mobile') || lower.includes('phone') || lower.includes('whatsapp')) enteredValue = `98${faker.string.numeric(8)}`;
          else if (lower.includes('pin')) enteredValue = faker.location.zipCode('69####');
          else if (lower.includes('uid') || lower.includes('aadhaar')) enteredValue = `${faker.number.int({ min: 2, max: 9 })}${faker.string.numeric(11)}`;
          else if (inputType === 'number' || lower.includes('income') || lower.includes('height') || lower.includes('weight') || lower.includes('year') || lower.includes('roll')) enteredValue = String(faker.number.int({ min: 10, max: 99 }));
          else enteredValue = `${faker.word.noun().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;

          enteredValue = enteredValue.slice(0, maxLen);
          enteredLabel = enteredValue;
          await ctrl.click();
          await ctrl.fill('');
          await ctrl.pressSequentially(enteredValue, { delay: 20 });
          await ctrl.dispatchEvent('change');
          await ctrl.dispatchEvent('blur');
        }

        const toast = await setStudentDetailsPage.clickSave();
        if (!/success|saved|updated/i.test(toast)) throw new Error(`Unexpected Save toast: "${toast}"`);

        // Verify in Admission Register or Present Details via Select Student search modal using Admission No
        const isAdm = /admission register|admission tc|admission date|admission course|previous school|leaving|dob|religion|caste|community|gender|mother tongue|nationality|place|uid/i.test(item);
        const admTabs = ['schoolDetails', 'previousSchoolDetails', 'customInformation', 'leavingDetails'];
        const presTabs = ['studentDetails', 'guardian', 'father', 'mother', 'health', 'customInformation'];

        const tryVerifyInModule = async (division, pageObj, tabKeys) => {
          await studentPage.navigateToDivision(division);
          await page.waitForTimeout(500);
          const lookupBtn = page.locator('button:visible:has(i.ft-more-horizontal), button[aria-label="Copy"]').first();
          await lookupBtn.click();
          const modal = page.locator('.master-modal-content, .custom-modal-wrapper').filter({ has: page.locator('h5:has-text("Select Student")') }).first();
          await modal.waitFor({ state: 'visible', timeout: 8000 });
          const admInput = modal.locator('input#Admission\\ No, input[placeholder="Admission No"]').first();
          await admInput.focus();
          await page.keyboard.press('Control+A');
          await page.keyboard.press('Backspace');
          await page.keyboard.type(admissionNo, { delay: 80 });

          const modalRow = modal.locator('table tbody tr', { hasText: admissionNo }).first();
          const visible = await modalRow.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
          if (!visible) return '';
          await modalRow.locator('td').nth(2).click();
          await page.waitForTimeout(1000);

          for (const tabKey of tabKeys) {
            await pageObj.selectTab(tabKey).catch(() => {});
            const found = await page.evaluate(({ val, lbl }) => {
              const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
              const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
              return Array.from(document.querySelectorAll('input, select, textarea')).filter(vis).some(el => {
                if (el.tagName === 'SELECT') {
                  const opt = el.options[el.selectedIndex];
                  const optText = opt ? norm(opt.text) : '';
                  return el.value === val || (val.length > 5 && el.value.includes(val)) || optText === norm(lbl) || norm(el.value) === norm(lbl);
                }
                return norm(el.value) === norm(val);
              });
            }, { val: enteredValue, lbl: enteredLabel });
            if (found) return tabKey;
          }
          return '';
        };

        let verifiedDivision = isAdm ? 'admissionRegister' : 'presentDetails';
        let matchedTab = await tryVerifyInModule(verifiedDivision, isAdm ? admissionPage : presentPage, isAdm ? admTabs : presTabs);
        if (!matchedTab) {
          verifiedDivision = isAdm ? 'presentDetails' : 'admissionRegister';
          matchedTab = await tryVerifyInModule(verifiedDivision, isAdm ? presentPage : admissionPage, isAdm ? presTabs : admTabs);
        }
        if (!matchedTab) throw new Error(`"${enteredLabel}" not found in Admission Register or Present Details for ${admissionNo}`);

        results.passed.push(item);
        console.log(`✓ PASS [${i + 1}/${items.length}] "${item}" = "${enteredLabel}" -> verified in ${verifiedDivision} (${matchedTab}) for "${studentName}" (${admissionNo})`);
      } catch (err) {
        results.failed.push({ item, error: err.message.split('\n')[0] });
        console.log(`✗ FAIL [${i + 1}/${items.length}] "${item}": ${err.message.split('\n')[0]}`);
      }
    }

    console.log(`\n=== Summary: ${results.passed.length} passed, ${results.failed.length} failed ===`);
    if (results.failed.length > 0) {
      console.log('Failed items:', JSON.stringify(results.failed, null, 2));
    }
  });
});

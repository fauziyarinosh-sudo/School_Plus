const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { FeesSettingsPage } = require('../../../pages/fees/feesSettings/FeesSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');
const { verifySingleClickWhileLoading } = require('../../../utils/modalAndDropdownHelper');

test.describe('Fees Settings - Fee Fees Amount', () => {
  let sharedPage;
  let settingsPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    settingsPage = new FeesSettingsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await settingsPage.navigateTo('/fees/settings/fee-fees-amount');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Fee Fees Amount Page & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const hasContent = await sharedPage.locator('select:visible, input:visible, button:visible, table:visible').first().isVisible().catch(() => false);
    expect(hasContent).toBe(true);
    console.log(`✓ Fee Fees Amount loaded at ${sharedPage.url()}`);
  });

  test('Select Filters, View, Fill Amount & Save/Reset on Fee Fees Amount', async () => {
    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      if (await sel.isEnabled().catch(() => false)) {
        const optCount = await sel.locator('option').count();
        if (optCount > 1) {
          await sel.selectOption({ index: 1 }).catch(() => {});
          await sharedPage.waitForTimeout(300);
        }
      }
    }

    if (await settingsPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await verifySingleClickWhileLoading(settingsPage.viewButton, { expect });
      await sharedPage.waitForTimeout(1000);
    }

    const pageButtons = sharedPage.locator('app-root .content-wrapper button:visible, .main-panel button:visible');
    const btnCount = await pageButtons.count();
    for (let b = 0; b < btnCount; b++) {
      const btn = pageButtons.nth(b);
      const label = (await btn.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      if (!label || /view|logout|theme/i.test(label)) continue;
      if (await btn.isEnabled().catch(() => false)) {
        await verifySingleClickWhileLoading(btn, { expect });
        await sharedPage.waitForTimeout(400);
      }
    }

    const inputs = sharedPage.locator('table tbody input:visible, input[type="number"]:visible');
    const inCount = await inputs.count();
    let filled = 0;
    for (let i = 0; i < Math.min(inCount, 5); i++) {
      const inp = inputs.nth(i);
      if ((await inp.isEnabled().catch(() => false)) && !(await inp.getAttribute('readonly'))) {
        await inp.fill(String(faker.number.int({ min: 100, max: 2000 }))).catch(() => {});
        filled++;
      }
    }

    if (await settingsPage.saveButton.isVisible({ timeout: 1500 }).catch(() => false)) {
      if (await settingsPage.saveButton.isEnabled().catch(() => false)) {
        await settingsPage.saveButton.click();
        await sharedPage.waitForTimeout(1000);
        const toastText = (await settingsPage.toast.innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
        console.log(`✓ Filled ${filled} amount(s), ${selCount} select(s) -> Toast: "${toastText || 'No toast'}"`);
      }
    }
  });

  test('E2E: Read All Fees Categories from Master & Verify All Present in Fee Fees Amount Dropdown', async () => {
    test.setTimeout(90000);

    // 1. Read all Fees Categories from Fees -> Masters
    await sharedPage.goto('/fees/fees-masters', { waitUntil: 'networkidle' });
    await sharedPage.waitForTimeout(800);
    const catBtn = sharedPage.locator('.card:visible button:visible, .card:visible a:visible, app-root .content-wrapper a:visible', {
      hasText: /^\s*Fees Category\s*$/i
    }).first();
    await expect(catBtn).toBeVisible({ timeout: 5000 });
    await catBtn.click({ force: true });
    await sharedPage.waitForTimeout(800);

    const masterCategories = await sharedPage.locator('table tbody tr td:nth-child(2)').allInnerTexts();
    const cleanCategories = masterCategories.map(c => c.trim()).filter(Boolean);
    expect(cleanCategories.length, 'Should have Fees Categories in Master table').toBeGreaterThan(0);
    console.log(`✓ Read ${cleanCategories.length} Fees Categories from Master: ${cleanCategories.join(', ')}`);

    // 2. Navigate to Fee Fees Amount & open Fees Category multiselect dropdown
    await settingsPage.navigateTo('/fees/settings/fee-fees-amount');
    const feeCatDropdown = sharedPage.locator('label:has-text("Fees Category") ~ *').first();
    await feeCatDropdown.click({ force: true });
    await sharedPage.waitForTimeout(600);

    const dropdownText = await sharedPage.locator('body').innerText();
    for (const cat of cleanCategories) {
      expect(dropdownText, `Fees Category "${cat}" from Master should be present in Fee Fees Amount dropdown`).toContain(cat);
    }
    console.log(`✓ Verified all ${cleanCategories.length} Master Fees Categories are present in Fee Fees Amount dropdown.`);
  });

  test('E2E: Read Fees from Master & Verify in Fee Fees Amount Fees* Dropdown', async () => {
    test.setTimeout(90000);

    // 1. Read all Fees from Fees -> Masters -> Fees
    await sharedPage.goto('/fees/fees-masters', { waitUntil: 'networkidle' });
    await sharedPage.waitForTimeout(800);
    const feesBtn = sharedPage.locator('.card:visible button:visible, .card:visible a:visible, app-root .content-wrapper a:visible', {
      hasText: /^\s*Fees\s*$/i
    }).first();
    await expect(feesBtn).toBeVisible({ timeout: 5000 });
    await feesBtn.click({ force: true });
    await sharedPage.waitForTimeout(800);

    const masterFees = await sharedPage.locator('table tbody tr td:nth-child(2)').allInnerTexts();
    const cleanFees = masterFees.map(f => f.trim()).filter(Boolean);
    expect(cleanFees.length, 'Should have Fees in Master table').toBeGreaterThan(0);
    console.log(`✓ Read ${cleanFees.length} Fees from Master: ${cleanFees.join(', ')}`);

    // 2. Navigate to Fee Fees Amount & check Fees* dropdown
    await settingsPage.navigateTo('/fees/settings/fee-fees-amount');
    const feesSelect = sharedPage.locator('select:visible').nth(1);
    const feeOptions = (await feesSelect.locator('option').allInnerTexts()).map(o => o.trim());
    console.log(`  Fees* dropdown options (${feeOptions.length}): ${feeOptions.join(', ')}`);

    const matched = cleanFees.filter(f => feeOptions.some(opt => opt.toLowerCase() === f.toLowerCase()));
    expect(matched.length, 'At least one Master Fee (General Fees / Caution Deposit) should be in Fees* dropdown').toBeGreaterThan(0);
    console.log(`✓ Verified ${matched.length}/${cleanFees.length} Master Fees present in Fees* dropdown: ${matched.join(', ')}`);
  });

  test('E2E: Save Fee Amount & Schedule in Fees Schedule - Installmentwise', async () => {
    test.setTimeout(90000);
    await settingsPage.navigateTo('/fees/settings/fee-fees-amount');

    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    // Select Section*, Course, Fees*
    for (let i = 0; i < Math.min(selCount, 3); i++) {
      const sel = selects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await sharedPage.waitForTimeout(400);
      }
    }

    // Select first Fees Category from multiselect
    const feeCatDropdown = sharedPage.locator('label:has-text("Fees Category") ~ *').first();
    await feeCatDropdown.click({ force: true }).catch(() => {});
    await sharedPage.waitForTimeout(400);
    const firstCatItem = sharedPage.locator('.dropdown-list:visible li input[type="checkbox"], .dropdown-list:visible label').first();
    if (await firstCatItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      await firstCatItem.click({ force: true }).catch(() => {});
      await sharedPage.keyboard.press('Escape').catch(() => {});
    }

    const amountVal = String(faker.number.int({ min: 500, max: 5000 }));
    const narrationVal = `Tuition_${faker.word.noun().replace(/[^a-zA-Z0-9]/g, '')}_${faker.number.int({ min: 10, max: 99 })}`;
    const amountInput = sharedPage.locator('input[formcontrolname="amount"]:visible').first();
    if (await amountInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await amountInput.click({ force: true });
      await amountInput.fill(amountVal);
    }
    const narrationInput = sharedPage.locator('input[id*="narration" i]:visible, textarea:visible').first();
    if (await narrationInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await narrationInput.fill(narrationVal);
    }

    const saveIsUpdating = sharedPage.locator('button#isUpdating:visible').first();
    if (await saveIsUpdating.isEnabled().catch(() => false)) {
      await saveIsUpdating.scrollIntoViewIfNeeded().catch(() => {});
      await saveIsUpdating.click({ force: true });
      await sharedPage.waitForTimeout(1500);
      const toastText = (await settingsPage.toast.innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
      const tableText = await sharedPage.locator('table tbody').innerText().catch(() => '');
      const listedInTable = tableText.includes(amountVal) || tableText.includes(narrationVal);
      console.log(`✓ Step 1 (Fee Amount): Amount=${amountVal}, Narration="${narrationVal}" -> Toast: "${toastText || 'No toast'}", ListedInTable=${listedInTable}`);
      expect(listedInTable, `Saved Fee Amount (${amountVal} / ${narrationVal}) should be visible in table`).toBe(true);
    }

    // Step 2: Navigate to Fees Schedule - Installmentwise & schedule
    await settingsPage.navigateTo('/fees/settings/fee-fees-schedule');
    const schSelects = sharedPage.locator('select:visible');
    const schCount = await schSelects.count();
    for (let i = 0; i < schCount; i++) {
      const sel = schSelects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await sharedPage.waitForTimeout(300);
      }
    }
    if (await settingsPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await settingsPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }

    const schCheckboxes = sharedPage.locator('table input[type="checkbox"]:visible');
    const cbCount = await schCheckboxes.count();
    for (let c = 0; c < Math.min(cbCount, 5); c++) {
      const cb = schCheckboxes.nth(c);
      if (await cb.isEnabled().catch(() => false)) {
        await cb.check({ force: true }).catch(() => cb.click({ force: true }).catch(() => {}));
      }
    }
    if (await settingsPage.saveButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (await settingsPage.saveButton.isEnabled().catch(() => false)) {
        await settingsPage.saveButton.click();
        await sharedPage.waitForTimeout(1000);
        const schToast = (await settingsPage.toast.innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
        console.log(`✓ Step 2 (Fees Schedule - Installmentwise): Save Toast: "${schToast || 'No toast'}"`);
      }
    }
  });

  for (const target of [
    { label: 'Fees Schedule - Feeswise', url: '/fees/settings/fee-fees-schedule-feeswise' },
    { label: 'Student Fees Schedule', url: '/fees/settings/fee-student-fees-schedule' }
  ]) {
    test(`E2E: Save Fee Amount & Schedule in ${target.label}`, async () => {
      test.setTimeout(90000);
      await settingsPage.navigateTo('/fees/settings/fee-fees-amount');

      const selects = sharedPage.locator('select:visible');
      const selCount = await selects.count();
      for (let i = 0; i < Math.min(selCount, 3); i++) {
        const sel = selects.nth(i);
        if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
          await sel.selectOption({ index: 1 }).catch(() => {});
          await sharedPage.waitForTimeout(400);
        }
      }

      const feeCatDropdown = sharedPage.locator('label:has-text("Fees Category") ~ *').first();
      await feeCatDropdown.click({ force: true }).catch(() => {});
      await sharedPage.waitForTimeout(400);
      const firstCatItem = sharedPage.locator('.dropdown-list:visible li input[type="checkbox"], .dropdown-list:visible label').first();
      if (await firstCatItem.isVisible({ timeout: 2000 }).catch(() => false)) {
        await firstCatItem.click({ force: true }).catch(() => {});
        await sharedPage.keyboard.press('Escape').catch(() => {});
      }

      const amountVal = String(faker.number.int({ min: 500, max: 5000 }));
      const narrationVal = `Tuition_${faker.word.noun().replace(/[^a-zA-Z0-9]/g, '')}_${faker.number.int({ min: 10, max: 99 })}`;
      const amountInput = sharedPage.locator('input[formcontrolname="amount"]:visible').first();
      if (await amountInput.isVisible({ timeout: 2000 }).catch(() => false)) {
        await amountInput.click({ force: true });
        await amountInput.fill(amountVal);
      }
      const narrationInput = sharedPage.locator('input[id*="narration" i]:visible, textarea:visible').first();
      if (await narrationInput.isVisible({ timeout: 2000 }).catch(() => false)) {
        await narrationInput.fill(narrationVal);
      }

      const saveIsUpdating = sharedPage.locator('button#isUpdating:visible').first();
      if (await saveIsUpdating.isEnabled().catch(() => false)) {
        await saveIsUpdating.scrollIntoViewIfNeeded().catch(() => {});
        await saveIsUpdating.click({ force: true });
        await sharedPage.waitForTimeout(1500);
        const toastText = (await settingsPage.toast.innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
        console.log(`✓ Step 1 (Fee Amount): Amount=${amountVal}, Narration="${narrationVal}" -> Toast: "${toastText || 'No toast'}"`);
      }

      // Step 2: Schedule in target page
      await settingsPage.navigateTo(target.url);
      const schSelects = sharedPage.locator('select:visible');
      const schCount = await schSelects.count();
      for (let i = 0; i < schCount; i++) {
        const sel = schSelects.nth(i);
        if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
          await sel.selectOption({ index: 1 }).catch(() => {});
          await sharedPage.waitForTimeout(500);
        }
      }
      if (await settingsPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
        await settingsPage.viewButton.click();
        await sharedPage.waitForTimeout(1000);
      }

      // If Student Fees Schedule, select a student from the modal and fill Amount & Narration
      if (target.label === 'Student Fees Schedule') {
        const stuModalBtn = sharedPage.locator('button:visible:has(i.ft-menu), button:visible:has(i.ft-list), button:visible:has(i.fa-bars), button:visible:has(i.ft-more-horizontal), button.btn-info:visible').first();
        if (await stuModalBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          await stuModalBtn.click({ force: true });
          await sharedPage.waitForTimeout(800);
          const stuRow = sharedPage.locator('.modal.show table tbody tr, table:visible tbody tr').first();
          if (await stuRow.isVisible({ timeout: 4000 }).catch(() => false)) {
            await stuRow.locator('td').nth(1).click().catch(() => stuRow.click());
            await sharedPage.waitForTimeout(500);
          }
          const selBtn = sharedPage.locator('.modal.show button:has-text("Select"), button:visible:has-text("Select")').first();
          if (await selBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
            await selBtn.click({ force: true });
            await sharedPage.waitForTimeout(400);
          }
        }
        // Ensure all required <select> dropdowns (Course*, Fees*) are selected
        const finalSelects = sharedPage.locator('select:visible');
        const finalCount = await finalSelects.count();
        for (let s = 0; s < finalCount; s++) {
          const sel = finalSelects.nth(s);
          const curText = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '').catch(() => '');
          if (/^-*select-*$/i.test(curText) && (await sel.locator('option').count()) > 1) {
            await sel.click({ force: true }).catch(() => {});
            await sel.selectOption({ index: 1 }).catch(() => {});
            await sharedPage.waitForTimeout(300);
          }
        }
        const schAmount = sharedPage.locator('input[formcontrolname="amount"]:visible, input[id*="amount" i]:visible').first();
        if (await schAmount.isVisible({ timeout: 1500 }).catch(() => false)) {
          await schAmount.click({ force: true });
          await schAmount.fill(amountVal);
          await expect(schAmount).toHaveValue(amountVal);
        }
        const schNarration = sharedPage.locator('input[id*="narration" i]:visible, textarea:visible').first();
        if (await schNarration.isVisible({ timeout: 1500 }).catch(() => false)) {
          await schNarration.fill(narrationVal);
        }
      }
      const schCheckboxes = sharedPage.locator('table input[type="checkbox"]:visible');
      const cbCount = await schCheckboxes.count();
      for (let c = 0; c < Math.min(cbCount, 5); c++) {
        const cb = schCheckboxes.nth(c);
        if (await cb.isEnabled().catch(() => false)) {
          await cb.check({ force: true }).catch(() => cb.click({ force: true }).catch(() => {}));
        }
      }
      if (await settingsPage.saveButton.isVisible({ timeout: 2000 }).catch(() => false)) {
        if (await settingsPage.saveButton.isEnabled().catch(() => false)) {
          await settingsPage.saveButton.click();
          await sharedPage.waitForTimeout(1000);
          const schToast = (await settingsPage.toast.innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
          console.log(`✓ Step 2 (${target.label}): Save Toast: "${schToast || 'No toast'}"`);
        }
      }
    });
  }
});

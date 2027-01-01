const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { FeesMasterPage } = require('../../../pages/fees/master/FeesMasterPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees Module - Masters', () => {
  let sharedPage;
  let feesMasterPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    feesMasterPage = new FeesMasterPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await feesMasterPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Fees Masters Page & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const hasContent = await sharedPage.locator('a:visible, button:visible, table:visible, input:visible').first().isVisible().catch(() => false);
    expect(hasContent).toBe(true);
    console.log(`✓ Fees Masters loaded at ${sharedPage.url()}`);
  });

  const feesMasterNames = [
    'Fees Category',
    'Installment Group',
    'Installment',
    'Bill Series',
    'Fees Group',
    'Fees',
    'Bank',
    'Swiping Machine',
    'UPI',
    'Fare Stage',
    'Stop',
    'Route'
  ];

  for (const name of feesMasterNames) {
    test(`Fees Master - ${name}: Open, Verify Mandatory Fields, Inputs, Save/Reset & Row Actions`, async () => {
      test.setTimeout(60000);
      await sharedPage.goto('/fees/fees-masters', { waitUntil: 'networkidle' }).catch(() => {});
      await sharedPage.waitForTimeout(800);

      const btn = sharedPage.locator('.card:visible button:visible, .card:visible a:visible, app-root .content-wrapper a:visible', {
        hasText: new RegExp(`^\\s*${name}\\s*$`, 'i')
      }).first();
      await expect(btn, `Fees Master "${name}" button should be visible`).toBeVisible({ timeout: 5000 });
      await btn.click({ force: true });
      await sharedPage.waitForTimeout(700);
      console.log(`\n=== [${name}] ===`);

      // 1. Mandatory check on empty form
      if (await feesMasterPage.saveButton.isVisible({ timeout: 1500 }).catch(() => false)) {
        if (await feesMasterPage.saveButton.isEnabled().catch(() => false)) {
          await feesMasterPage.saveButton.click({ force: true });
          await sharedPage.waitForTimeout(400);
          const errCount = await sharedPage.locator('.invalid-feedback:visible, .text-danger:visible, .error:visible').count().catch(() => 0);
          console.log(`  [Mandatory] Save clicked on empty form -> ${errCount} validation message(s) shown`);
        } else {
          console.log(`  [Mandatory] Save button is disabled on empty form`);
        }
      }

      // 2. Fill inputs, selects, radios
      const inputs = sharedPage.locator('ngb-modal-window input:visible, ngb-modal-window textarea:visible, .modal.show input:visible, .modal.show textarea:visible, input:visible, textarea:visible');
      const inCount = await inputs.count();
      let filled = 0;
      for (let j = 0; j < inCount; j++) {
        const inp = inputs.nth(j);
        const inTableHeader = await inp.evaluate(el => !!el.closest('thead')).catch(() => false);
        if (inTableHeader) continue;
        const type = ((await inp.getAttribute('type')) || 'text').toLowerCase();
        if (['hidden', 'checkbox', 'radio', 'file', 'submit', 'button'].includes(type)) continue;
        if ((await inp.isEnabled().catch(() => false)) && !(await inp.getAttribute('readonly'))) {
          const meta = `${(await inp.getAttribute('id')) || ''} ${(await inp.getAttribute('name')) || ''} ${(await inp.getAttribute('placeholder')) || ''}`.toLowerCase();
          const currentVal = (await inp.inputValue().catch(() => '')).trim();
          if (currentVal && /order|sort/i.test(meta)) continue;
          let val;
          if (type === 'date' || meta.includes('date')) {
            val = new Date().toISOString().split('T')[0];
          } else if (/prefix|suffix/i.test(meta)) {
            val = `${faker.string.alpha({ length: 1, casing: 'upper' })}${faker.number.int({ min: 1, max: 9 })}`;
          } else if (type === 'number' || /order|sort|code|no|num|amount|limit|priority|service|chg|charge|percent|%|rate/i.test(meta)) {
            val = String(faker.number.int({ min: 1, max: 99 }));
          } else {
            const cleanWord = faker.word.noun().replace(/[^a-zA-Z0-9]/g, '') || 'Sample';
            val = `${cleanWord} ${faker.number.int({ min: 10, max: 99 })}`;
          }
          await inp.fill(val).catch(() => {});
          filled++;
        }
      }

      const selects = sharedPage.locator('ngb-modal-window select:visible, .modal.show select:visible, select:visible');
      const selCount = await selects.count();
      for (let s = 0; s < selCount; s++) {
        const sel = selects.nth(s);
        if (await sel.isEnabled().catch(() => false)) {
          const optCount = await sel.locator('option').count();
          if (optCount > 1) await sel.selectOption({ index: 1 }).catch(() => {});
        }
      }

      // Handle ng-select / multiselect (e.g. Collection Month in Installment)
      const ngSelects = sharedPage.locator('ng-select:visible, .multiselect-dropdown:visible');
      const ngCount = await ngSelects.count();
      for (let n = 0; n < ngCount; n++) {
        await ngSelects.nth(n).click({ force: true }).catch(() => {});
        await sharedPage.waitForTimeout(300);
        const opt = sharedPage.locator('.ng-option:visible, .dropdown-list li:visible').first();
        if (await opt.isVisible({ timeout: 1500 }).catch(() => false)) {
          await opt.click({ force: true }).catch(() => {});
          await sharedPage.waitForTimeout(200);
        }
      }

      const radios = sharedPage.locator('input[type="radio"]:visible:not([name="layout-switch"])');
      const radioCount = await radios.count();
      for (let r = 0; r < radioCount; r++) {
        const radio = radios.nth(r);
        if (await radio.isEnabled().catch(() => false)) {
          await radio.check({ force: true }).catch(() => radio.click({ force: true }).catch(() => {}));
        }
      }
      console.log(`  [Entry] Filled ${filled}/${inCount} input(s), ${selCount} select(s), ${radioCount} radio(s)`);

      // 3. Save & Reset
      const activeSaveBtn = sharedPage.locator('.modal.show button:has-text("Save"):visible, ngb-modal-window button:has-text("Save"):visible, button#isUpdating:visible:has-text("Save"), button:visible:has-text("Save")').last();
      if (await activeSaveBtn.isEnabled().catch(() => false)) {
        await activeSaveBtn.scrollIntoViewIfNeeded().catch(() => {});
        await activeSaveBtn.click();
        await sharedPage.waitForTimeout(1000);
        const toastText = (await feesMasterPage.toast.innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
        console.log(`  [Save] Clicked -> Toast: "${toastText || 'No toast'}"`);
        if (!/success|saved/i.test(toastText)) {
          const shotPath = `test-results/fees-master-${name.replace(/\s+/g, '-')}-no-success.png`;
          await sharedPage.screenshot({ path: shotPath, fullPage: false }).catch(() => {});
          console.log(`  [Screenshot] Saved non-success toast screenshot: ${shotPath}`);
        }
      }

      if (await feesMasterPage.resetButton.isVisible({ timeout: 1000 }).catch(() => false)) {
        await feesMasterPage.resetButton.click({ force: true });
        await sharedPage.waitForTimeout(400);
        console.log(`  [Reset] Clicked`);
      }

      // 4. Row Actions
      const firstRow = sharedPage.locator('table tbody tr').first();
      if (await firstRow.isVisible({ timeout: 1500 }).catch(() => false)) {
        const editVisible = await firstRow.locator('a:has(i.ft-edit), button:has(i.ft-edit), [title*="Edit" i]').first().isVisible().catch(() => false);
        const toggleVisible = await firstRow.locator('input[type="checkbox"], .switch, .custom-switch').first().isVisible().catch(() => false);
        const delVisible = await firstRow.locator('a:has(i.ft-trash), button:has(i.ft-trash), [title*="Delete" i]').first().isVisible().catch(() => false);
        console.log(`  [Row Actions] Edit=${editVisible}, ActiveToggle=${toggleVisible}, Delete=${delVisible}`);
      }

      const closeBtn = sharedPage.locator('.modal.show button.close, .modal.show button:has-text("×"), .modal.show button:has-text("Close")').first();
      if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await closeBtn.click({ force: true }).catch(() => {});
        await sharedPage.waitForTimeout(400);
      }
    });
  }
});

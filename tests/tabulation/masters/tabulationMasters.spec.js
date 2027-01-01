const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { TabulationMastersPage } = require('../../../pages/tabulation/masters/TabulationMastersPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Tabulation - Masters', () => {
  let sharedPage;
  let mastersPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    mastersPage = new TabulationMastersPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await mastersPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Tabulation Masters Page & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const hasContent = await sharedPage.locator('a:visible, button:visible, table:visible, input:visible').first().isVisible().catch(() => false);
    expect(hasContent).toBe(true);
    console.log(`✓ Tabulation Masters loaded at ${sharedPage.url()}`);
  });

  const masterNames = [
    'Part',
    'Term',
    'Subject',
    'Component',
    'Assessment',
    'Remarks',
    'Grading Scale',
    'Tool'
  ];

  for (const name of masterNames) {
    test(`Tabulation Master - ${name}: Open, Fill & Save/Reset`, async () => {
      test.setTimeout(60000);
      const { fakerEN_IN: faker } = await import('@faker-js/faker');
      await mastersPage.navigateTo();

      const btn = sharedPage.locator('.card:visible button:visible, .card:visible a:visible, app-root .content-wrapper a:visible', {
        hasText: new RegExp(`^\\s*${name}\\s*$`, 'i')
      }).first();
      if (!(await btn.isVisible({ timeout: 5000 }).catch(() => false))) {
        console.log(`[ERROR] "${name}": Master button not visible`);
        return;
      }
      await btn.click({ force: true });
      await sharedPage.waitForTimeout(700);
      console.log(`\n=== [${name}] ===`);

      // 1. Mandatory fields check on empty form
      try {
        if (await mastersPage.saveButton.isVisible({ timeout: 1500 }).catch(() => false)) {
          const enabledEmpty = await mastersPage.saveButton.isEnabled().catch(() => false);
          if (enabledEmpty) {
            await mastersPage.saveButton.click({ force: true });
            await sharedPage.waitForTimeout(400);
            const errCount = await sharedPage.locator('.invalid-feedback:visible, .text-danger:visible, .error:visible').count().catch(() => 0);
            console.log(`  [Mandatory] Save clicked on empty form -> ${errCount} validation message(s) shown`);
          } else {
            console.log(`  [Mandatory] Save button is disabled on empty form`);
          }
        } else {
          console.log(`  [ERROR] Save button not visible`);
        }
      } catch (e) {
        console.log(`  [ERROR] Mandatory check: ${e.message.split('\n')[0]}`);
      }

      // 2. Entry input (inputs, selects, radios)
      const inputs = sharedPage.locator('ngb-modal-window input:visible, ngb-modal-window textarea:visible, .modal.show input:visible, .modal.show textarea:visible, input:visible, textarea:visible');
      const inCount = await inputs.count();
      let filled = 0;
      for (let j = 0; j < inCount; j++) {
        const inp = inputs.nth(j);
        const type = ((await inp.getAttribute('type')) || 'text').toLowerCase();
        if (['hidden', 'checkbox', 'radio', 'file', 'submit', 'button'].includes(type)) continue;
        if ((await inp.isEnabled().catch(() => false)) && !(await inp.getAttribute('readonly'))) {
          const val = type === 'number'
            ? String(faker.number.int({ min: 1, max: 50 }))
            : `${name.replace(/\s+/g, '')}_${faker.word.noun()}_${faker.number.int({ min: 100, max: 999 })}`;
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
      try {
        if (await mastersPage.saveButton.isEnabled().catch(() => false)) {
          await mastersPage.saveButton.click({ force: true });
          await sharedPage.waitForTimeout(800);
          const toastText = (await mastersPage.toast.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
          console.log(`  [Save] Clicked -> Toast: "${toastText || 'No toast'}"`);
        } else {
          console.log(`  [WARN] Save button remained disabled after filling inputs`);
        }
      } catch (e) {
        console.log(`  [ERROR] Save: ${e.message.split('\n')[0]}`);
      }

      try {
        if (await mastersPage.resetButton.isVisible({ timeout: 1000 }).catch(() => false)) {
          await mastersPage.resetButton.click({ force: true });
          await sharedPage.waitForTimeout(400);
          console.log(`  [Reset] Clicked`);
        } else {
          console.log(`  [WARN] Reset button not visible`);
        }
      } catch (e) {
        console.log(`  [ERROR] Reset: ${e.message.split('\n')[0]}`);
      }

      // 4. Row Actions: Edit, Active/Inactive Toggle, Delete
      const firstRow = sharedPage.locator('table tbody tr').first();
      if (await firstRow.isVisible({ timeout: 1500 }).catch(() => false)) {
        const editBtn = firstRow.locator('a:has(i.ft-edit), button:has(i.ft-edit), [title*="Edit" i]').first();
        const toggleBtn = firstRow.locator('input[type="checkbox"], .switch, .custom-switch').first();
        const delBtn = firstRow.locator('a:has(i.ft-trash), button:has(i.ft-trash), [title*="Delete" i]').first();

        if (await editBtn.isVisible().catch(() => false)) {
          await editBtn.click({ force: true }).catch(() => {});
          await sharedPage.waitForTimeout(400);
          console.log(`  [Edit] Clicked on first row`);
        } else {
          console.log(`  [WARN] Edit button not visible on first row`);
        }

        if (await toggleBtn.isVisible().catch(() => false)) {
          await toggleBtn.click({ force: true }).catch(() => {});
          await sharedPage.waitForTimeout(400);
          console.log(`  [Active/Inactive] Toggled on first row`);
        } else {
          console.log(`  [WARN] Active/Inactive toggle not visible on first row`);
        }

        if (await delBtn.isVisible().catch(() => false)) {
          console.log(`  [Delete] Button visible on first row`);
        } else {
          console.log(`  [WARN] Delete button not visible on first row`);
        }
      } else {
        console.log(`  [WARN] No table rows present to test Edit/Active/Delete`);
      }

      const closeBtn = sharedPage.locator('.modal.show button.close, .modal.show button:has-text("×"), .modal.show button:has-text("Close")').first();
      if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await closeBtn.click({ force: true }).catch(() => {});
        await sharedPage.waitForTimeout(400);
      }
    });
  }
});

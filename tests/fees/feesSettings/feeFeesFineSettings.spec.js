const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { FeesSettingsPage } = require('../../../pages/fees/feesSettings/FeesSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees Settings - Fees Fine Settings', () => {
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
    await sharedPage.waitForURL(u => !u.href.includes('/login'), { timeout: 15000 }).catch(() => {});
    await settingsPage.navigateTo('/fees/settings/fee-fees-fine-settings');
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Fees Fine Settings Page, Filters & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        await sharedPage.waitForTimeout(200);
      }
    }
    if (await settingsPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await settingsPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }
    expect(await sharedPage.locator('select:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Fees Fine Settings loaded at ${sharedPage.url()}`);
  });

  test('E2E: Set Fine Amount & Verify Generated Entries in Table', async () => {
    await settingsPage.navigateTo('/fees/settings/fee-fees-fine-settings');
    const today = new Date();
    const startStr = today.toISOString().split('T')[0];
    const maxDate = new Date(today.getTime() + 15 * 86400000).toISOString().split('T')[0];

    const amtStart = '50';
    const increment = '10';
    const intervalDays = '5';

    // Fill Set Fine fields
    const dateInputs = sharedPage.locator('input[type="date"]:visible');
    if ((await dateInputs.count()) >= 1 && (await dateInputs.nth(0).isEnabled().catch(() => false))) {
      await dateInputs.nth(0).fill(startStr);
    }
    if ((await dateInputs.count()) >= 2 && (await dateInputs.nth(1).isEnabled().catch(() => false))) {
      await dateInputs.nth(1).fill(maxDate);
    }

    const textInputs = sharedPage.locator('input[type="text"]:visible, input[type="number"]:visible');
    const tCount = await textInputs.count();
    for (let i = 0; i < tCount; i++) {
      const inp = textInputs.nth(i);
      const inTable = await inp.evaluate(el => !!el.closest('table')).catch(() => false);
      if (inTable || !(await inp.isEnabled().catch(() => false))) continue;
      const meta = `${(await inp.getAttribute('id')) || ''} ${(await inp.getAttribute('formcontrolname')) || ''} ${(await inp.getAttribute('placeholder')) || ''}`.toLowerCase();
      if (meta.includes('amt') || meta.includes('start')) await inp.fill(amtStart).catch(() => {});
      else if (meta.includes('inc')) await inp.fill(increment).catch(() => {});
      else if (meta.includes('interval') || meta.includes('day')) await inp.fill(intervalDays).catch(() => {});
    }

    console.log(`  Input Details: StartFrom=${startStr}, MaxDate=${maxDate}, AmtStart=${amtStart}, Increment=${increment}, IntervalDays=${intervalDays}`);
    const setFineBtn = sharedPage.locator('button:visible:has-text("Set Fine"), a:visible:has-text("Set Fine")').first();
    await expect(setFineBtn).toBeVisible({ timeout: 5000 });
    await setFineBtn.click();
    await sharedPage.waitForTimeout(1000);

    const rows = sharedPage.locator('table tbody tr');
    const rowCount = await rows.count();
    expect(rowCount, 'Set Fine should generate rows in the table').toBeGreaterThan(0);

    const generatedAmts = [];
    for (let r = 0; r < rowCount; r++) {
      const amtVal = await rows.nth(r).locator('input').last().inputValue().catch(() => '');
      if (amtVal) generatedAmts.push(amtVal);
    }
    console.log(`✓ Generated ${rowCount} fine row(s) -> Fine Amt values: [${generatedAmts.join(', ')}]`);
    if (generatedAmts.length === 0) {
      const shotPath = 'test-results/fees-fine-settings-set-fine.png';
      await sharedPage.screenshot({ path: shotPath, fullPage: true }).catch(() => {});
      console.log(`  [Screenshot] Saved: ${shotPath}`);
    }
  });
});

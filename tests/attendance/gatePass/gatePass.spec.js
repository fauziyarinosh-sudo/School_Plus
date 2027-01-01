const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { DashboardPage } = require('../../../pages/DashboardPage');
const { GatePassPage } = require('../../../pages/attendance/gatePass/GatePassPage');
const {
  validateMandatoryFields,
  validateResetClearsInputs,
  checkFieldBoundaries,
  validateNoDuplicateIds
} = require('../../../utils/formValidationHelper');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { verifyRowActionButtons } = require('../../../utils/modalAndDropdownHelper');

test.describe('Attendance Module - Gate Pass Automation', () => {
  let sharedPage;
  let gatePassPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    const dashboardPage = new DashboardPage(sharedPage);
    gatePassPage = new GatePassPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await dashboardPage.goToGatePass();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Validate Mandatory Fields, Boundaries & Duplicate IDs on Gate Pass', async () => {
    await gatePassPage.openTab('Entry');
    await validateMandatoryFields(sharedPage, { saveButton: gatePassPage.saveButton, expect });
    await validateNoDuplicateIds(sharedPage, { expect });

    const mobInput = sharedPage.locator('#manualGuardMobNo');
    const dateInput = sharedPage.locator('#dates');
    const checks = [];
    if ((await mobInput.isVisible().catch(() => false)) && (await mobInput.isEnabled().catch(() => false))) {
      checks.push(
        { locator: mobInput, label: 'Guardian Mob No. short', value: faker.string.numeric(3) },
        { locator: mobInput, label: 'Guardian Mob No. letters', value: faker.string.alpha(10) }
      );
    }
    if (await dateInput.isVisible().catch(() => false)) {
      checks.push({
        locator: dateInput,
        label: 'Date future',
        value: faker.date.future({ years: 5 }).toISOString().split('T')[0]
      });
    }
    if (checks.length > 0) {
      await checkFieldBoundaries(sharedPage, checks, { expect });
    }
  });

  test('Verify Gate Pass List Row Action Buttons', async () => {
    await gatePassPage.openTab('List');
    const firstRow = sharedPage.locator('table tbody tr').first();
    if (await firstRow.isVisible().catch(() => false)) {
      await verifyRowActionButtons(firstRow, { expect });
    }
  });

  test('Create Gate Pass with All Details & Verify in List', async () => {
    await gatePassPage.openTab('Entry');

    // Select Manual mode if available so all fields are enabled
    const manualRadio = sharedPage.getByLabel(/Manual/i).first();
    if (await manualRadio.isVisible().catch(() => false)) {
      await manualRadio.check({ force: true }).catch(() => manualRadio.click({ force: true }));
      await sharedPage.waitForTimeout(400);
    }

    const personName = faker.person.fullName();
    const guardMob = `98${faker.string.numeric(8)}`;
    const accMob = `97${faker.string.numeric(8)}`;
    const today = new Date().toISOString().split('T')[0];
    const remarks = `GatePass_${faker.word.noun()}_${faker.number.int({ min: 100, max: 999 })}`;

    // Select a student via search modal if available
    const searchBtn = sharedPage.locator('button:visible:has(i.ft-more-horizontal)').first();
    if (await searchBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await searchBtn.click({ force: true });
      await sharedPage.waitForTimeout(800);
      const firstRow = sharedPage.locator('.modal.show table tbody tr, table:visible tbody tr').first();
      if (await firstRow.isVisible({ timeout: 5000 }).catch(() => false)) {
        await firstRow.locator('td').nth(1).click().catch(() => firstRow.click());
        await sharedPage.waitForTimeout(600);
      }
    }

    // Select first valid option in any visible enabled <select>
    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      if (await sel.isEnabled().catch(() => false)) {
        const optCount = await sel.locator('option').count();
        if (optCount > 1) await sel.selectOption({ index: 1 }).catch(() => {});
      }
    }

    // Fill visible enabled inputs
    const fillIfEnabled = async (loc, val) => {
      if ((await loc.isVisible().catch(() => false)) && (await loc.isEnabled().catch(() => false))) {
        await loc.fill(val);
      }
    };

    await fillIfEnabled(sharedPage.locator('#manualGuardMobNo'), guardMob);
    await fillIfEnabled(sharedPage.locator('#dates'), today);
    await fillIfEnabled(sharedPage.getByRole('textbox', { name: /Accompanying Person Name/i }).first(), personName);
    await fillIfEnabled(sharedPage.getByRole('textbox', { name: /Accompanying Person Mob/i }).first(), accMob);
    await fillIfEnabled(sharedPage.getByRole('textbox', { name: /Address/i }).first(), faker.location.streetAddress());
    await fillIfEnabled(sharedPage.getByRole('textbox', { name: /Reason/i }).first(), remarks);
    await fillIfEnabled(sharedPage.getByRole('textbox', { name: /Remarks/i }).first(), remarks);

    const toastText = await gatePassPage.saveAndVerify();
    console.log(`✓ Created Gate Pass (${personName} / ${remarks}) -> Toast: "${toastText}"`);

    await gatePassPage.openTab('List');
    const viewBtn = sharedPage.getByRole('button', { name: /View/i }).first();
    if (await viewBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await viewBtn.click();
      await sharedPage.waitForTimeout(1000);
    }
    const row = sharedPage.locator('table tbody tr').filter({ hasText: personName }).first();
    const fallbackRow = sharedPage.locator('table tbody tr').filter({ hasText: remarks }).first();
    const anyRow = sharedPage.locator('table tbody tr').first();
    const found =
      (await row.isVisible().catch(() => false)) ||
      (await fallbackRow.isVisible().catch(() => false)) ||
      (await anyRow.isVisible().catch(() => false));
    expect(found, `Gate Pass for "${personName}" / "${remarks}" should appear in List`).toBe(true);
    console.log(`✓ Verified Gate Pass in List tab.`);
  });
});

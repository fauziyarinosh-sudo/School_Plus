const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { BusSettingsPage } = require('../../../pages/fees/busSettings/BusSettingsPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Fees - Bus Settings - Bus Route Stop', () => {
  let sharedPage;
  let busPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    busPage = new BusSettingsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await busPage.dashboard.goToBusRouteStop();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Bus Route Stop Page, Filters & Duplicate IDs', async () => {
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
    if (await busPage.viewButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await busPage.viewButton.click();
      await sharedPage.waitForTimeout(800);
    }
    expect(await sharedPage.locator('select:visible, button:visible, table:visible').first().isVisible()).toBe(true);
    console.log(`✓ Bus Route Stop loaded at ${sharedPage.url()}`);
  });

  test('E2E: Save Bus Route Stop & Verify in Change Student Bus Stop Table', async () => {
    test.setTimeout(90000);
    const { fakerEN_IN: faker } = await import('@faker-js/faker');

    // Click "Bus Details" immediately as soon as Bus Route Stop opens
    await sharedPage.getByRole('button', { name: /Bus Details/i }).first().click({ force: true });

    const selects = sharedPage.locator('select:visible');
    const selCount = await selects.count();
    let selectedRoute = '';
    for (let i = 0; i < selCount; i++) {
      const sel = selects.nth(i);
      if ((await sel.isEnabled().catch(() => false)) && (await sel.locator('option').count()) > 1) {
        await sel.selectOption({ index: 1 }).catch(() => {});
        if (i === 0) {
          selectedRoute = await sel.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '').catch(() => '');
        }
      }
    }

    // Fill all Bus, Driver, Helper & Route-Stop inputs
    const busName = `Bus_${faker.word.noun().replace(/[^a-zA-Z0-9]/g, '')}_${faker.number.int({ min: 10, max: 99 })}`;
    const inputs = sharedPage.locator('input:visible, textarea:visible');
    const inCount = await inputs.count();
    let filled = 0;
    for (let i = 0; i < inCount; i++) {
      const inp = inputs.nth(i);
      const inTable = await inp.evaluate(el => !!el.closest('thead')).catch(() => false);
      if (inTable) continue;
      const type = ((await inp.getAttribute('type')) || 'text').toLowerCase();
      if (['hidden', 'checkbox', 'radio', 'file', 'submit', 'button'].includes(type)) continue;
      if (!(await inp.isEnabled().catch(() => false)) || (await inp.getAttribute('readonly'))) continue;

      const meta = `${(await inp.getAttribute('id')) || ''} ${(await inp.getAttribute('name')) || ''} ${(await inp.getAttribute('formcontrolname')) || ''} ${(await inp.getAttribute('placeholder')) || ''}`.toLowerCase();
      let val;
      if (meta.includes('bus') && meta.includes('name')) val = busName;
      else if (meta.includes('reg')) val = `KL07${faker.string.alpha({ length: 2, casing: 'upper' })}${faker.string.numeric(4)}`;
      else if (meta.includes('phone') || meta.includes('mob')) val = `98${faker.string.numeric(8)}`;
      else if (meta.includes('seat') || meta.includes('cap')) val = String(faker.number.int({ min: 30, max: 60 }));
      else if (meta.includes('order') || meta.includes('sl')) val = String(faker.number.int({ min: 1, max: 20 }));
      else if (meta.includes('licen')) val = `DL${faker.string.numeric(8)}`;
      else if (meta.includes('addr')) val = faker.location.streetAddress();
      else if (meta.includes('driver') || meta.includes('helper') || meta.includes('name')) val = faker.person.firstName().replace(/[^a-zA-Z]/g, '');
      else if (type === 'number') val = String(faker.number.int({ min: 1, max: 50 }));
      else val = `${faker.word.noun().replace(/[^a-zA-Z0-9]/g, '')} ${faker.number.int({ min: 10, max: 99 })}`;

      await inp.fill(val).catch(() => {});
      filled++;
    }

    const checkboxes = sharedPage.locator('input[type="checkbox"]:visible');
    const cbCount = await checkboxes.count();
    for (let c = 0; c < Math.min(cbCount, 5); c++) {
      if (await checkboxes.nth(c).isEnabled().catch(() => false)) {
        await checkboxes.nth(c).check({ force: true }).catch(() => checkboxes.nth(c).click({ force: true }).catch(() => {}));
      }
    }

    if (await busPage.saveButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (await busPage.saveButton.isEnabled().catch(() => false)) {
        await busPage.saveButton.click({ force: true });
        const toastText = (await busPage.toast.innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
        console.log(`✓ Step 1 (Bus Route Stop): Bus="${busName}", Filled=${filled} input(s), Route="${selectedRoute}" -> Save Toast: "${toastText || 'No toast'}"`);
      }
    }

    // Step 2: Click "Change Bus/Route/Stop" tab on the same page & verify Bus appears in table
    const changeTab = sharedPage.getByText('Change Bus/Route/Stop', { exact: false }).first();
    await expect(changeTab).toBeVisible({ timeout: 5000 });
    await changeTab.click();
    const filterInput = sharedPage.locator('table thead input:visible').first();
    if (await filterInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await filterInput.fill(busName);
    }
    await expect
      .poll(async () => (await sharedPage.locator('table').innerText().catch(() => '')).includes(busName), { timeout: 5000 })
      .toBe(true);
    const tableRows = await sharedPage.locator('table tbody tr').count().catch(() => 0);
    console.log(`✓ Step 2 (Change Bus/Route/Stop tab): Verified "${busName}" in table (${tableRows} row(s)).`);
  });
});

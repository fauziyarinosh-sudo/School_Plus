const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { StaffRegisterPage } = require('../../pages/staff/StaffRegisterPage');

test.describe('Staff Register - Automate All Dropdowns Across All Tabs', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let staffPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    staffPage = new StaffRegisterPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await staffPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  async function automateDropdown(selector, label) {
    const select = sharedPage.locator(selector).first();
    await expect(select, `${label} (${selector}) should be visible`).toBeVisible();
    await expect(select, `${label} (${selector}) should be enabled`).toBeEnabled();

    const options = await select.locator('option').evaluateAll(opts =>
      opts.map((o, idx) => ({ index: idx, value: o.value, text: o.text.trim() }))
    );
    expect(options.length, `${label} should have at least 1 option`).toBeGreaterThan(0);

    const validOption = options.find(o => o.value && !/^-*select-*$/i.test(o.text)) || options[1] || options[0];
    await select.selectOption({ index: validOption.index });
    const selectedValue = await select.inputValue();
    expect(selectedValue).toBe(validOption.value);
    console.log(`  ✓ ${label}: selected "${validOption.text}" (total options: ${options.length})`);
    return validOption;
  }

  test('Tab 1: Staff Details - Automate all 7 dropdowns', async () => {
    await staffPage.openTab('staffDetails');
    await automateDropdown('#salutation', 'Salutation');
    await automateDropdown('#maritalstatus', 'Marital Status');
    await automateDropdown('#gender', 'Gender');
    await automateDropdown('#religionId', 'Religion');
    await automateDropdown('#casteId', 'Caste');
    await automateDropdown('#community', 'Community');
    await automateDropdown('#nationalityId', 'Nationality');
  });

  test('Tab 2: Appointment Details - Automate all 2 dropdowns', async () => {
    await staffPage.openTab('appointmentDetails');
    await automateDropdown('#appointmentModeId', 'Appointment Mode');
    await automateDropdown('#reasonId', 'Reason');
  });

  test('Tab 3: Service Details - Automate all 2 dropdowns', async () => {
    await staffPage.openTab('serviceDetails');
    await automateDropdown('#section', 'Section');
    await automateDropdown('#designationId', 'Designation');
  });

  test('Tab 4: Qualification - Automate all 4 dropdowns', async () => {
    await staffPage.openTab('qualification');
    await automateDropdown('#qualificationForPresentJobId', 'Qualification For Present Job');
    await automateDropdown('#highest_Quali', 'Highest Qualification');
    await automateDropdown('#special_Quali', 'Special Qualification');
    await automateDropdown('#qualification', 'Qualification');
  });

  test('Tab 7: Custom Information - Automate Information 1 & 2 dropdowns', async () => {
    await staffPage.openTab('customInformation');
    await automateDropdown('#information1Id', 'Information 1');
    await automateDropdown('#information2Id', 'Information 2');
  });
});

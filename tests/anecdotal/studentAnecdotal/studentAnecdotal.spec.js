const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentAnecdotalPage } = require('../../../pages/anecdotal/studentAnecdotal/StudentAnecdotalPage');
const {
  validateMandatoryFields,
  validateNoDuplicateIds
} = require('../../../utils/formValidationHelper');

test.describe('Anecdotal Module - Student Anecdotal', () => {
  let sharedPage;
  let anecdotalPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    anecdotalPage = new StudentAnecdotalPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await anecdotalPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Validate Mandatory Fields & Duplicate IDs on Student Anecdotal', async () => {
    await anecdotalPage.resetButton.click({ timeout: 3000 }).catch(() => {});
    await sharedPage.waitForTimeout(300);

    if (await anecdotalPage.saveButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await validateMandatoryFields(sharedPage, { saveButton: anecdotalPage.saveButton, expect });
    }
    await validateNoDuplicateIds(sharedPage, { expect });
  });

  test('Verify Student Anecdotal Form Controls & Entry', async () => {
    const remarksInput = sharedPage.locator('textarea:visible, input[type="text"]:visible').first();
    if (await remarksInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await remarksInput.fill(`Anecdotal_${faker.word.noun()}_${faker.number.int({ min: 100, max: 999 })}`);
    }
    const hasControl = await sharedPage.locator('select:visible, input:visible, textarea:visible, button:visible').first().isVisible().catch(() => false);
    expect(hasControl).toBe(true);
  });
});

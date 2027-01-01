const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentAnecdotalPage } = require('../../../pages/student/anecdotal/StudentAnecdotalPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Module - Anecdotal', () => {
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
    await anecdotalPage.navigateToEntry();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Student Anecdotal Page Controls & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    await expect(anecdotalPage.categorySelect).toBeVisible();
    await expect(anecdotalPage.remarksInput).toBeVisible();
    await expect(anecdotalPage.saveButton).toBeVisible();
    console.log(`✓ Student Anecdotal entry page loaded at ${sharedPage.url()}`);
  });

  test('E2E: Add Student Anecdotal Entry & Verify in Anecdotal Report', async () => {
    test.setTimeout(90000);
    const { fakerEN_IN: faker } = await import('@faker-js/faker');
    await anecdotalPage.navigateToEntry();

    const student = await anecdotalPage.selectRandomStudent();
    await anecdotalPage.categorySelect.selectOption({ index: 1 });
    const categoryLabel = await anecdotalPage.categorySelect.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
    if ((await anecdotalPage.subjectSelect.locator('option').count()) > 1) {
      await anecdotalPage.subjectSelect.selectOption({ index: 1 }).catch(() => {});
    }

    const today = new Date().toISOString().split('T')[0];
    await anecdotalPage.dateInput.fill(today).catch(() => {});
    const remark = `Anecdotal_${faker.word.adjective()}_${faker.string.numeric(4)}`;
    await anecdotalPage.remarksInput.fill(remark);
    await anecdotalPage.isImportantCheckbox.check({ force: true }).catch(() => {});
    await anecdotalPage.saveButton.click();

    const toast = await anecdotalPage.getToastText();
    console.log(`✓ Saved Anecdotal for "${student.name}" (${student.admNo}) | Category="${categoryLabel}", Remark="${remark}" -> Toast: "${toast || 'No toast'}"`);

    await anecdotalPage.navigateToReport();
    if (await anecdotalPage.showDateCheckbox.isVisible({ timeout: 2000 }).catch(() => false)) {
      await anecdotalPage.showDateCheckbox.check({ force: true }).catch(() => {});
      await anecdotalPage.fromDateInput.fill(today).catch(() => {});
      await anecdotalPage.toDateInput.fill(today).catch(() => {});
    }
    if (await anecdotalPage.viewButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await anecdotalPage.viewButton.click();
      await sharedPage.waitForTimeout(1500);
    }

    const reportText = await sharedPage.evaluate(() => document.body.innerText || '');
    const foundStudent = reportText.includes(student.name) || (student.admNo && reportText.includes(student.admNo));
    const foundRemark = reportText.includes(remark);
    console.log(`✓ Anecdotal Report Verification -> StudentFound=${foundStudent}, RemarkFound=${foundRemark}`);
    expect.soft(foundStudent || foundRemark, `Expected "${student.name}" (${student.admNo}) or "${remark}" in Anecdotal Report`).toBe(true);
  });
});

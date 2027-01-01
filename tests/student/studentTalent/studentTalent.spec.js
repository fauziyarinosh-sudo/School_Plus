const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { StudentTalentPage } = require('../../../pages/student/studentTalent/StudentTalentPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Module - Student Talent', () => {
  let sharedPage;
  let talentPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    talentPage = new StudentTalentPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await talentPage.navigateToEntry();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Student Talent Page Controls & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    await expect(talentPage.talentSelect).toBeVisible();
    await expect(talentPage.gradeSelect).toBeVisible();
    await expect(talentPage.remarksInput).toBeVisible();
    await expect(talentPage.saveButton).toBeVisible();
    console.log(`✓ Student Talent entry page loaded at ${sharedPage.url()}`);
  });

  test('E2E: Add Student Talent & Verify in Talents Report', async () => {
    test.setTimeout(90000);
    const { fakerEN_IN: faker } = await import('@faker-js/faker');
    await talentPage.navigateToEntry();

    const student = await talentPage.selectRandomStudent();
    await talentPage.talentSelect.selectOption({ index: 1 });
    const talentLabel = await talentPage.talentSelect.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
    await talentPage.gradeSelect.selectOption({ index: 1 });
    const gradeLabel = await talentPage.gradeSelect.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');

    const remark = `Talent_${faker.word.adjective()}_${faker.string.numeric(4)}`;
    await talentPage.remarksInput.fill(remark);
    await talentPage.saveButton.click();

    const toast = await talentPage.getToastText();
    console.log(`✓ Saved Talent for "${student.name}" (${student.admNo}) | Talent="${talentLabel}", Grade="${gradeLabel}", Remark="${remark}" -> Toast: "${toast || 'No toast'}"`);

    await talentPage.navigateToReport();
    if (await talentPage.viewButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await talentPage.viewButton.click();
      await sharedPage.waitForTimeout(1500);
    }

    const reportText = await sharedPage.locator('table').innerText().catch(() => '');
    const foundStudent = reportText.includes(student.name) || (student.admNo && reportText.includes(student.admNo));
    const foundRemark = reportText.includes(remark);
    console.log(`✓ Talents Report Verification -> StudentFound=${foundStudent}, RemarkFound=${foundRemark}`);
    expect.soft(foundStudent || foundRemark, `Expected "${student.name}" (${student.admNo}) or "${remark}" in Talents Report`).toBe(true);
  });
});

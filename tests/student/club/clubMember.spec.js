const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { ClubMemberPage } = require('../../../pages/student/club/ClubMemberPage');
const { validateNoDuplicateIds } = require('../../../utils/formValidationHelper');

test.describe('Student Module - Club', () => {
  let sharedPage;
  let clubPage;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(60000);
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    clubPage = new ClubMemberPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await clubPage.navigateToEntry();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Verify Club Member Page Controls & Duplicate IDs', async () => {
    await validateNoDuplicateIds(sharedPage, { expect });
    await expect(clubPage.clubSelect).toBeVisible();
    await expect(clubPage.roleSelect).toBeVisible();
    await expect(clubPage.saveButton).toBeVisible();
    console.log(`✓ Club Member entry page loaded at ${sharedPage.url()}`);
  });

  test('E2E: Add Student to Club & Verify in Club Membership Report', async () => {
    test.setTimeout(90000);
    const { fakerEN_IN: faker } = await import('@faker-js/faker');
    await clubPage.navigateToEntry();

    await clubPage.clubSelect.selectOption({ index: 1 });
    const clubLabel = await clubPage.clubSelect.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
    const student = await clubPage.selectRandomStudent();
    if ((await clubPage.roleSelect.locator('option').count()) > 1) {
      await clubPage.roleSelect.selectOption({ index: 1 }).catch(() => {});
    }
    const roleLabel = await clubPage.roleSelect.evaluate(el => el.options[el.selectedIndex]?.text?.trim() || '');
    const today = new Date().toISOString().split('T')[0];
    await clubPage.joinDateInput.fill(today).catch(() => {});

    const remark = `Club_${faker.word.adjective()}_${faker.string.numeric(4)}`;
    await clubPage.remarksInput.fill(remark).catch(() => {});
    await clubPage.saveButton.click();

    const toast = await clubPage.getToastText();
    console.log(`✓ Added "${student.name}" (${student.admNo}) to Club="${clubLabel}" Role="${roleLabel}" Remark="${remark}" -> Toast: "${toast || 'No toast'}"`);

    await clubPage.navigateToReport();
    if (clubLabel && (await clubPage.reportClubSelect.isVisible({ timeout: 2000 }).catch(() => false))) {
      await clubPage.reportClubSelect.selectOption({ label: clubLabel }).catch(() => {});
    }
    if (await clubPage.reportShowAllRadio.isVisible({ timeout: 1000 }).catch(() => false)) {
      await clubPage.reportShowAllRadio.check({ force: true }).catch(() => {});
    }
    if (await clubPage.viewButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await clubPage.viewButton.click();
      await sharedPage.waitForTimeout(1500);
    }

    const reportText = await sharedPage.locator('table').innerText().catch(() => '');
    const foundStudent = reportText.includes(student.name) || (student.admNo && reportText.includes(student.admNo));
    const foundClub = reportText.includes(clubLabel);
    console.log(`✓ Club Membership Report Verification -> StudentFound=${foundStudent}, ClubFound=${foundClub}`);
    expect.soft(foundStudent, `Expected "${student.name}" (${student.admNo}) in Club Membership Report for "${clubLabel}"`).toBe(true);
  });
});

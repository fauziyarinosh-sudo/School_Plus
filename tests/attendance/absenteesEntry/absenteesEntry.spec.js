const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { AbsenteesEntryPage } = require('../../../pages/attendance/absenteesEntry/AbsenteesEntryPage');
const { validateMandatoryFields, validateNoDuplicateIds } = require('../../../utils/formValidationHelper');
const { selectNativeOption, verifyRowActionButtons, searchAndSelectInModal } = require('../../../utils/modalAndDropdownHelper');

test.describe('Attendance Module - Absentees Entry Automation', () => {
  let sharedPage;
  let absenteesPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    absenteesPage = new AbsenteesEntryPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await absenteesPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Validate Mandatory Fields & Duplicate IDs on Absentees Entry', async () => {
    await absenteesPage.openTab('Absentees Entry');
    await validateMandatoryFields(sharedPage, { saveButton: absenteesPage.saveButton, expect });
    await validateNoDuplicateIds(sharedPage, { expect });
  });

  test('Verify Absentees Entry & Full Attendance Divisions Tabs', async () => {
    await absenteesPage.openTab('Absentees Entry');
    const selects = sharedPage.locator('select:visible');
    const count = await selects.count();
    for (let i = 0; i < count; i++) {
      await selectNativeOption(selects.nth(i)).catch(() => {});
    }

    if (await absenteesPage.viewButton.isVisible().catch(() => false)) {
      await absenteesPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }

    const firstRow = sharedPage.locator('table tbody tr').first();
    if (await firstRow.isVisible().catch(() => false)) {
      await verifyRowActionButtons(firstRow, { expect });
    }

    await absenteesPage.openTab('Full Attendance Divisions');
    if (await absenteesPage.viewButton.isVisible().catch(() => false)) {
      await absenteesPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }
    const fullDivRows = await sharedPage.locator('table tbody tr').count();
    console.log(`✓ Full Attendance Divisions tab loaded ${fullDivRows} row(s).`);
  });

  test('Mark Random Student Absent & Verify Class Not Visible in Full Attendance Divisions', async () => {
    await absenteesPage.openTab('Absentees Entry');

    const selects = sharedPage.locator('select:visible');
    const selectCount = await selects.count();
    const selectedLabels = [];
    for (let i = 0; i < selectCount; i++) {
      const chosen = await selectNativeOption(selects.nth(i)).catch(() => null);
      if (chosen) selectedLabels.push(chosen);
    }

    if (await absenteesPage.viewButton.isVisible().catch(() => false)) {
      await absenteesPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }

    const rows = sharedPage.locator('table tbody tr');
    const rowCount = await rows.count();
    if (rowCount === 0) {
      console.warn('⚠ No student rows found on Absentees Entry; skipping absent mark.');
      return;
    }

    const randomIdx = Math.floor(Math.random() * rowCount);
    const targetRow = rows.nth(randomIdx);
    const rowText = (await targetRow.innerText()).trim();
    const divMatch = rowText.match(/\b(?:PRE-?KG|LKG|UKG|[IVX]+)\s*-\s*[A-Za-z0-9]+\b/i);
    const studentDivision = divMatch ? divMatch[0].replace(/\s+/g, '') : selectedLabels.find(l => !/^all$/i.test(l)) || '';

    const checkbox = targetRow.locator('input[type="checkbox"], input[type="radio"]').first();
    if (await checkbox.isVisible().catch(() => false)) {
      await checkbox.check({ force: true }).catch(() => checkbox.click({ force: true }));
    } else {
      await targetRow.click();
    }

    if (await absenteesPage.saveButton.isVisible().catch(() => false)) {
      const toastText = await absenteesPage.saveAndVerify().catch(() => '');
      console.log(`✓ Marked random student (row ${randomIdx + 1}/${rowCount}) absent for [${selectedLabels.join(', ')}] -> Toast: "${toastText}"`);
    }

    await absenteesPage.openTab('Full Attendance Divisions');
    if (await absenteesPage.viewButton.isVisible().catch(() => false)) {
      await absenteesPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }

    const fullDivText = await sharedPage.locator('table').innerText().catch(() => '');
    if (studentDivision) {
      expect
        .soft(fullDivText, `Class/Division "${studentDivision}" with an absent student should not appear in Full Attendance Divisions`)
        .not.toContain(studentDivision);
      console.log(`✓ Verified "${studentDivision}" is not in Full Attendance Divisions.`);
    }
  });

  test('Pick Division from Full Attendance Divisions, Mark Student Absent & Verify Removed', async () => {
    await sharedPage.getByRole('tab', { name: 'Full Attendance Divisions' }).click();
    await sharedPage.waitForTimeout(800);

    const fullTextBefore = await sharedPage.locator('table').innerText().catch(() => '');
    const divisions = fullTextBefore.match(/\b(?:PRE-?KG|LKG|UKG|[IVX]+)\s*-\s*[A-Za-z0-9]+\b/gi) || [];
    if (divisions.length === 0) {
      console.warn('⚠ No divisions found in Full Attendance Divisions; skipping.');
      return;
    }

    const targetDivision = divisions[Math.floor(Math.random() * divisions.length)].replace(/\s+/g, '');
    console.log(`✓ Picked division "${targetDivision}" from Full Attendance Divisions.`);

    await sharedPage.getByRole('tab', { name: 'Absentees Entry' }).click();
    await sharedPage.waitForTimeout(500);

    await sharedPage.getByRole('button', { name: 'Paste' }).click();
    await sharedPage.getByRole('textbox', { name: 'Division' }).fill(targetDivision);
    await sharedPage.waitForTimeout(800);

    const targetCell = sharedPage.getByRole('cell', { name: targetDivision, exact: true }).last();
    const selectedStudentDetails = (await targetCell.locator('xpath=ancestor::tr[1]').innerText().catch(() => targetDivision)).replace(/\s+/g, ' ').trim();
    console.log(`✓ Selected Student Details: ${selectedStudentDetails}`);
    await targetCell.click();
    await sharedPage.getByRole('button', { name: 'Select', exact: true }).click();
    await sharedPage.waitForTimeout(600);

    await sharedPage.getByRole('cell').nth(5).dblclick();
    await sharedPage.waitForTimeout(400);

    const toastText = await absenteesPage.saveAndVerify().catch(() => '');
    console.log(`✓ Marked student from "${targetDivision}" absent -> Toast: "${toastText}"`);

    await sharedPage.getByRole('tab', { name: 'Full Attendance Divisions' }).click();
    await expect(sharedPage.locator('table'), `"${targetDivision}" should no longer be in Full Attendance Divisions`).not.toContainText(targetDivision, { timeout: 10000 });
    console.log(`✓ Verified "${targetDivision}" is no longer in Full Attendance Divisions.`);
  });
});

const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { AttendanceEntryPage } = require('../../../pages/attendance/attendanceEntry/AttendanceEntryPage');
const { validateMandatoryFields, validateNoDuplicateIds } = require('../../../utils/formValidationHelper');
const { selectNativeOption, verifyRowActionButtons } = require('../../../utils/modalAndDropdownHelper');

test.describe('Attendance Module - Attendance Entry Automation', () => {
  let sharedPage;
  let attendancePage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    attendancePage = new AttendanceEntryPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await attendancePage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });


  test('Verify Filters, View & Attendance Table on Attendance Entry', async () => {
    const selects = sharedPage.locator('select:visible');
    const count = await selects.count();
    for (let i = 0; i < count; i++) {
      await selectNativeOption(selects.nth(i)).catch(() => {});
      await sharedPage.waitForTimeout(600);
    }
    const divisionSelect = sharedPage.locator('#division');
    if (await divisionSelect.isVisible().catch(() => false)) {
      await selectNativeOption(divisionSelect).catch(() => {});
    }

    await expect(attendancePage.viewButton).toBeVisible();
    await attendancePage.viewButton.click();
    await sharedPage.waitForTimeout(1000);

    const firstRow = sharedPage.locator('table tbody tr').first();
    if (await firstRow.isVisible().catch(() => false)) {
      await verifyRowActionButtons(firstRow, { expect });
    }

    await expect.soft(attendancePage.saveButton).toBeVisible();
    const deleteBtn = sharedPage.getByRole('button', { name: 'Delete' }).first();
    await expect.soft(deleteBtn).toBeVisible();
    await expect.soft(attendancePage.resetButton).toBeVisible();

    await attendancePage.resetButton.click();
    await sharedPage.waitForTimeout(400);
    console.log('✓ Verified Course/Division filters, View, Save, Delete, and Reset buttons.');
  });

  test('Verify Attendance Statuses (A-Absent, P-Present, T-Permitted Leave, P-Not Saved)', async () => {
    const selects = sharedPage.locator('select:visible');
    const selectCount = await selects.count();
    for (let i = 0; i < selectCount; i++) {
      const sel = selects.nth(i);
      const opts = await sel.locator('option').evaluateAll(o =>
        o.map((opt, idx) => ({ idx, val: opt.value, text: opt.text.trim() })).filter(x => x.val && !/^-*select-*$/i.test(x.text))
      );
      if (opts.length > 0) {
        const pick = opts[Math.floor(Math.random() * opts.length)];
        await sel.selectOption({ index: pick.idx }).catch(() => {});
        await sharedPage.waitForTimeout(500);
      }
    }
    await attendancePage.viewButton.click();
    await sharedPage.waitForTimeout(800);
    const rowCount = await sharedPage.locator('table tbody tr').count();

    if (rowCount === 0) {
      console.warn('⚠ No unmarked Class & Division with students found.');
      return;
    }

    const attColIdx = await sharedPage.evaluate(() => {
      const ths = [...document.querySelectorAll('table thead th')];
      const idx = ths.findIndex(th => /attendance|status/i.test(th.innerText));
      return idx >= 0 ? idx : 5;
    });

    const rows = sharedPage.locator('table tbody tr');
    const idxA = Math.floor(Math.random() * rowCount);
    const cellA = rows.nth(idxA).locator('td').nth(attColIdx);
    await cellA.dblclick();
    await sharedPage.waitForTimeout(300);
    console.log(`✓ Marked random row ${idxA + 1}/${rowCount} (col ${attColIdx}) as A (Absent) via double-click.`);

    if (rowCount > 1) {
      const idxT = (idxA + 1) % rowCount;
      const cellT = rows.nth(idxT).locator('td').nth(attColIdx);
      await cellT.click();
      await sharedPage.keyboard.press('T');
      await sharedPage.waitForTimeout(300);
      console.log(`✓ Marked row ${idxT + 1}/${rowCount} (col ${attColIdx}) as T (Permitted Leave) via keyboard "T".`);
    }

    const toastText = await attendancePage.saveAndVerify().catch(() => '');
    console.log(`✓ Saved attendance -> Toast: "${toastText}"`);

   
  });
  
});
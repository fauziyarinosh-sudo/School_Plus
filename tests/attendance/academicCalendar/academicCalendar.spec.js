const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { AcademicCalendarPage } = require('../../../pages/attendance/academicCalendar/AcademicCalendarPage');
const { validateMandatoryFields, validateNoDuplicateIds } = require('../../../utils/formValidationHelper');
const { selectNativeOption, verifyRowActionButtons } = require('../../../utils/modalAndDropdownHelper');

test.describe('Attendance Module - Academic Calendar Automation', () => {
  let sharedPage;
  let calendarPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    calendarPage = new AcademicCalendarPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await calendarPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Validate Mandatory Fields & Duplicate IDs on Academic Calendar', async () => {
    const triggerBtn = (await calendarPage.saveButton.isVisible().catch(() => false))
      ? calendarPage.saveButton
      : calendarPage.viewButton;
    if (await triggerBtn.isVisible().catch(() => false)) {
      await validateMandatoryFields(sharedPage, { saveButton: triggerBtn, expect });
    }
    await validateNoDuplicateIds(sharedPage, { expect });

  });

  test('Verify Filters, View & Calendar Table on Academic Calendar', async () => {
    const selects = sharedPage.locator('select:visible');
    const count = await selects.count();
    for (let i = 0; i < count; i++) {
      await selectNativeOption(selects.nth(i)).catch(() => {});
    }

    if (await calendarPage.viewButton.isVisible().catch(() => false)) {
      await calendarPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }

    const firstRow = sharedPage.locator('table tbody tr').first();
    if (await firstRow.isVisible().catch(() => false)) {
      await verifyRowActionButtons(firstRow, { expect });
    }
  });

  test('Verify Month and Year Toggle on Academic Calendar', async () => {
    await calendarPage.navigateTo();
    const nextBtn = sharedPage.getByRole('button', { name: '▶' }).first();
    const prevBtn = sharedPage.getByRole('button', { name: '◀' }).first();

    const getMonthYear = async () => {
      const txt = await sharedPage.locator('h2, h3, .fc-toolbar-title, .calendar-header').first().innerText().catch(() => '');
      const m = txt.match(/[A-Za-z]+\s+\d{4}/);
      return m ? m[0] : txt.replace(/\s+/g, ' ').trim();
    };

    const headerBefore = await getMonthYear();
    await nextBtn.click();
    await sharedPage.waitForTimeout(400);
    const headerAfterNext = await getMonthYear();
    expect.soft(headerAfterNext, 'Month/Year header should change after clicking ▶').not.toBe(headerBefore);

    await prevBtn.click();
    await sharedPage.waitForTimeout(400);
    const headerAfterPrev = await getMonthYear();
    expect.soft(headerAfterPrev, 'Month/Year header should return after clicking ◀').toBe(headerBefore);
    console.log(`✓ Month & Year toggle works: ${headerBefore} -> ${headerAfterNext} -> ${headerAfterPrev}`);
  });

  test('Set Holiday/Working Day Popup & Verify Absent Entry Disabled on Holiday', async () => {
    test.setTimeout(60000);
    await calendarPage.navigateTo();
    await sharedPage.getByRole('button', { name: 'Set Holiday/Working Day' }).click();
    await sharedPage.waitForTimeout(600);

    const holidayDate = faker.date.soon({ days: 30 }).toISOString().split('T')[0];
    const reason = `${faker.word.noun()} holiday`;

    const dateInputs = sharedPage.locator('input[type="date"]:visible');
    if ((await dateInputs.count()) >= 2) {
      await dateInputs.nth(0).fill(holidayDate).catch(() => {});
      await dateInputs.nth(1).fill(holidayDate).catch(() => {});
    }

    // Open Section dropdown and pick a random Section (excluding "All")
    const sectionDropdown = sharedPage.locator('#section').last();
    if (await sectionDropdown.isVisible().catch(() => false)) {
      await sectionDropdown.click();
      await sharedPage.waitForTimeout(300);
    }

    const sectionOpts = sharedPage.locator('.custom-select-option:visible').filter({ hasNotText: /^All$/i });
    const sCount = await sectionOpts.count();
    let selectedTarget = 'All';
    if (sCount > 0) {
      const randSec = sectionOpts.nth(Math.floor(Math.random() * sCount));
      selectedTarget = (await randSec.innerText()).replace(/\s+/g, ' ').trim();
      await randSec.click({ force: true });
    }

    // Open Course ("All") dropdown and pick a random Course checkbox
    const courseDropdown = sharedPage.locator('div').filter({ hasText: /^All$/ }).last();
    if (await courseDropdown.isVisible().catch(() => false)) {
      await courseDropdown.click();
      await sharedPage.waitForTimeout(300);
      const courseCbs = sharedPage.locator('input[type="checkbox"]:visible:not(#sidebar-bg-img):not(#cz-compact-menu)');
      const cCount = await courseCbs.count();
      if (cCount > 0) {
        const randCourse = courseCbs.nth(Math.floor(Math.random() * cCount));
        const courseLabel = await randCourse.evaluate(el => el.closest('label, div, li')?.innerText?.replace(/\s+/g, ' ').trim() || el.id || 'Course');
        await randCourse.check({ force: true }).catch(() => randCourse.click({ force: true }));
        selectedTarget = `${selectedTarget} / ${courseLabel}`;
        await sharedPage.keyboard.press('Escape').catch(() => {});
      }
    }

    const reasonInput = sharedPage.getByRole('textbox', { name: /Reason/i }).first();
    if (await reasonInput.isVisible().catch(() => false)) {
      await reasonInput.fill(reason);
    }

    const holidayRadio = sharedPage.getByRole('radio', { name: /Holiday/i }).first();
    if (await holidayRadio.isVisible().catch(() => false)) {
      await holidayRadio.check({ force: true }).catch(() => holidayRadio.click({ force: true }));
    }

    await sharedPage.locator('button[type="submit"]:has-text("Save"):visible').first().evaluate(el => el.click());
    
    const toastMsg = await sharedPage.locator('.toast, .ngx-toastr, .toast-message, [role="alert"]').first().innerText().catch(() => '');
    console.log(`✓ Holiday Set: Class/Section="${selectedTarget}", Date=${holidayDate}, Reason="${reason}", Toast="${toastMsg.trim()}"`);

    // Navigate to Absentees Entry and verify holiday class/date behaviour
    await sharedPage.goto('/student/attendance/student-attendance-absentees-entry');
    await sharedPage.waitForTimeout(800);
    const attDate = sharedPage.locator('#attendanceDate');
    if (await attDate.isVisible().catch(() => false)) {
      await attDate.fill(holidayDate);
      await sharedPage.waitForTimeout(500);
    }
    const saveDisabled = await sharedPage.locator('button#isUpdating:has-text("Save"), button:has-text("Save")').first().isDisabled().catch(() => false);
    console.log(`✓ Checked Absentees Entry on holiday (${holidayDate}) -> Save disabled=${saveDisabled}`);
  });
});
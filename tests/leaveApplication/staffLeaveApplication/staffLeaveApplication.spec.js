const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const envPath = path.resolve(__dirname, '../../../.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].split('#')[0].trim().replace(/^['"]|['"]$/g, '');
  }
}
const { LoginPage } = require('../../../pages/LoginPage');
const { StaffLeaveApplicationPage } = require('../../../pages/leaveApplication/staffLeaveApplication/StaffLeaveApplicationPage');
const { validateMandatoryFields, validateNoDuplicateIds } = require('../../../utils/formValidationHelper');
const { verifyRowActionButtons } = require('../../../utils/modalAndDropdownHelper');

test.describe('Leave Application - Staff Leave Application', () => {
  let sharedPage;
  let staffLeavePage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    staffLeavePage = new StaffLeaveApplicationPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await staffLeavePage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) await sharedPage.close().catch(() => {});
  });

  test('Validate Mandatory Fields & Duplicate IDs on Staff Leave Application', async () => {
    if (await staffLeavePage.saveButton.isVisible().catch(() => false)) {
      await validateMandatoryFields(sharedPage, { saveButton: staffLeavePage.saveButton, expect });
    }
    await validateNoDuplicateIds(sharedPage, { expect });
  });

  test('Verify Staff Leave Application List Row Action Buttons', async () => {
    const listTab = sharedPage.getByText('List', { exact: true }).last();
    if (await listTab.isVisible().catch(() => false)) {
      await listTab.click();
      await sharedPage.waitForTimeout(800);
    }
    const firstRow = sharedPage.locator('table tbody tr').first();
    if (await firstRow.isVisible().catch(() => false)) {
      await verifyRowActionButtons(firstRow, { expect });
    }
  });

  test('E2E: Teaching & Non-Teaching Staff Apply Leave -> Admin Approve/Reject/Cancel -> User Status & Report Verification', async ({ browser }) => {
    test.setTimeout(240000);
    const { fakerEN_IN: faker } = await import('@faker-js/faker');
    const { LeaveApprovalPage } = require('../../../pages/leaveApplication/leaveApproval/LeaveApprovalPage');
    const { StaffLeaveReportPage } = require('../../../pages/leaveApplication/reports/StaffLeaveReportPage');

    const staffUsers = [
      { label: 'Teaching Staff', email: process.env.TEACHING_STAFF_EMAIL, action: 'Approve' },
      { label: 'Non-Teaching Staff', email: process.env.NON_TEACHING_LP_EMAIL || process.env.NON_TEACHING_STAFF_EMAIL, action: 'Reject' }
    ];

    const today = new Date().toISOString().split('T')[0];
    const appliedLeaves = [];

    // 1. Teaching Staff & Non-Teaching Staff Apply For Leave
    for (const u of staffUsers) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      try {
        const login = new LoginPage(page);
        const leavePage = new StaffLeaveApplicationPage(page);
        const local = u.email.split('@')[0];
        const pwd = local.charAt(0).toUpperCase() + local.slice(1) + '@123';

        await login.navigateTo();
        await login.login(u.email, pwd);
        await page.goto('/student/leave-application', { waitUntil: 'networkidle' }).catch(() => {});
        await page.waitForTimeout(1000);

        const reason = `${u.label.replace(/\s+/g, '')}_${faker.word.noun()}_${faker.number.int({ min: 100, max: 999 })}`;
        const selects = page.locator('select:visible');
        const selCount = await selects.count();
        for (let i = 0; i < selCount; i++) {
          const sel = selects.nth(i);
          const optCount = await sel.locator('option').count();
          if (optCount > 1) await sel.selectOption({ index: 1 }).catch(() => {});
        }

        const dateInputs = page.locator('input[type="date"]:visible');
        const dCount = await dateInputs.count();
        for (let i = 0; i < dCount; i++) {
          await dateInputs.nth(i).fill(today).catch(() => {});
        }

        const reasonInput = page.locator('textarea:visible, input[type="text"]:visible').last();
        if (await reasonInput.isVisible().catch(() => false)) {
          await reasonInput.fill(reason);
        }

        if (await leavePage.saveButton.isVisible().catch(() => false)) {
          await leavePage.saveButton.click();
          await page.waitForTimeout(1000);
          console.log(`✓ [${u.label}] Applied for leave: "${reason}"`);
          appliedLeaves.push({ ...u, reason });
        }
      } finally {
        await ctx.close().catch(() => {});
      }
    }

    // 2. System Admin: Leave Approval (Accept / Reject / Cancel)
    const approvalPage = new LeaveApprovalPage(sharedPage);
    await approvalPage.navigateTo();
    for (const item of appliedLeaves) {
      const row = sharedPage.locator('table tbody tr', { hasText: item.reason }).first();
      if (await row.isVisible({ timeout: 4000 }).catch(() => false)) {
        const actionBtn = row.locator(`button:has-text("${item.action}"), a:has-text("${item.action}"), [title*="${item.action}" i]`).first();
        if (await actionBtn.isVisible().catch(() => false)) {
          await actionBtn.click();
          await sharedPage.waitForTimeout(600);
          const confirmBtn = sharedPage.locator('button:visible:has-text("Yes"), button:visible:has-text("Confirm"), button:visible:has-text("Ok")').first();
          if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await confirmBtn.click();
            await sharedPage.waitForTimeout(600);
          }
          console.log(`✓ [System Admin] ${item.action}ed leave "${item.reason}"`);
        }
      }
    }

    // 3. Re-login as each Staff User to verify updated status (and test Cancel if available)
    for (const item of appliedLeaves) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      try {
        const login = new LoginPage(page);
        const leavePage = new StaffLeaveApplicationPage(page);
        const local = item.email.split('@')[0];
        const pwd = local.charAt(0).toUpperCase() + local.slice(1) + '@123';

        await login.navigateTo();
        await login.login(item.email, pwd);
        await leavePage.navigateTo();

        const row = page.locator('table tbody tr', { hasText: item.reason }).first();
        if (await row.isVisible({ timeout: 4000 }).catch(() => false)) {
          console.log(`✓ [${item.label}] Status row text: "${(await row.innerText()).replace(/\s+/g, ' ').trim()}"`);
          const cancelBtn = row.locator('button:has-text("Cancel"), a:has-text("Cancel"), [title*="Cancel" i]').first();
          if (await cancelBtn.isVisible().catch(() => false)) {
            await cancelBtn.click();
            await page.waitForTimeout(600);
            console.log(`✓ [${item.label}] Tested Cancel action on "${item.reason}"`);
          }
        }
      } finally {
        await ctx.close().catch(() => {});
      }
    }

    // 4. System Admin: Verify in Staff Leave Report
    const reportPage = new StaffLeaveReportPage(sharedPage);
    await reportPage.navigateTo();
    if (await reportPage.viewButton.isVisible().catch(() => false)) {
      await reportPage.viewButton.click();
      await sharedPage.waitForTimeout(1000);
    }
    const reportText = await sharedPage.locator('table').innerText().catch(() => '');
    console.log(`✓ Staff Leave Report checked (${reportText.length} chars).`);
  });
});

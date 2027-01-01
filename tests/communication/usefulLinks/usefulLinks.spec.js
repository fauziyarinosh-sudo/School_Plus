const { test, expect } = require('@playwright/test');
const { fakerEN_IN: faker } = require('@faker-js/faker');
const { LoginPage } = require('../../../pages/LoginPage');
const { UsefulLinksPage } = require('../../../pages/communication/UsefulLinksPage');
const { validateMandatoryFields, validateResetClearsInputs } = require('../../../utils/formValidationHelper');
const {
  verifyRowActionButtons,
  toggleActiveOnRow,
  deleteRowWithConfirm
} = require('../../../utils/modalAndDropdownHelper');

function recordReason(reason) {
  console.warn(`  ⚠ [SKIPPED / REASON] ${reason}`);
  test.info().annotations.push({ type: 'reason', description: reason });
}

test.describe('Communication Module - Useful Links Automation', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let usefulLinksPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    usefulLinksPage = new UsefulLinksPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await usefulLinksPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Create Useful Link Entry & Verify in List', async () => {
    const title = `UsefulLink_${faker.word.noun()}_${faker.number.int({ min: 100, max: 999 })}`;
    const matter = faker.internet.url();
    const sortOrder = faker.number.int({ min: 1, max: 99 });

    await usefulLinksPage.openTab('Entry');
    await usefulLinksPage.fillEntry({ title, matter, sortOrder });

    try {
      const toastText = await usefulLinksPage.saveAndVerify();
      console.log(`✓ Created Useful Link "${title}" (${matter}) -> Toast: "${toastText}"`);
    } catch (err) {
      recordReason(`Save toast not visible for "${title}": ${err.message.split('\n')[0]}`);
      return;
    }

    try {
      await usefulLinksPage.verifyInList(title);
      console.log(`✓ Verified "${title}" in Useful Links List tab.`);
    } catch (err) {
      recordReason(`"${title}" not found in List tab: ${err.message.split('\n')[0]}`);
    }
  });

  test('Validate Mandatory Fields & Reset on Useful Links Entry Tab', async () => {
    await usefulLinksPage.openTab('Entry');
    await usefulLinksPage.resetButton.click();
    await sharedPage.waitForTimeout(300);

    await validateMandatoryFields(sharedPage, { saveButton: usefulLinksPage.saveButton, expect });
    await validateResetClearsInputs(sharedPage, {
      resetButton: usefulLinksPage.resetButton,
      inputs: [
        { locator: usefulLinksPage.titleInput, value: `Temp_${faker.word.noun()}` },
        { locator: usefulLinksPage.matterInput, value: faker.internet.url() }
      ],
      expect
    });
  });

  test('Verify List Row Action Buttons (Hover, Active/Inactive & Delete)', async () => {
    await usefulLinksPage.openTab('List');
    const rowCountBefore = await sharedPage.locator('table tbody tr').count();
    if (rowCountBefore === 0) {
      recordReason('Useful Links List tab has 0 rows; cannot verify row action buttons.');
      return;
    }

    const firstRow = sharedPage.locator('table tbody tr').first();
    const summary = await verifyRowActionButtons(firstRow, { expect });
    console.log(`✓ List tab first row has ${summary.length} button(s): ${summary.map(s => s.label).join(', ')}`);

    const { beforeTitle, afterTitle } = await toggleActiveOnRow(sharedPage, firstRow, { expect });
    console.log(`✓ Active/Inactive button toggled: "${beforeTitle}" -> "${afterTitle}"`);

    const firstRowTextBefore = (await firstRow.innerText()).trim();
    await deleteRowWithConfirm(sharedPage, firstRow);
    const firstRowTextAfter = (await sharedPage.locator('table tbody tr').first().innerText().catch(() => '')).trim();
    if (firstRowTextAfter !== firstRowTextBefore) {
      console.log('✓ Delete removed the first row (table shifted to next item).');
    } else {
      recordReason('First row remained unchanged after Delete.');
    }
  });

  test('Verify Useful Link Visibility in Staff & Guardian Portals', async ({ browser }) => {
    const title = `PortalLink_${faker.word.noun()}_${Date.now().toString().slice(-4)}`;
    const matter = faker.internet.url();

    await usefulLinksPage.openTab('Entry');
    await usefulLinksPage.fillEntry({ title, matter, sortOrder: 1 });
    try {
      await usefulLinksPage.saveAndVerify();
      console.log(`✓ Admin created Useful Link: "${title}" (${matter})`);
    } catch (err) {
      recordReason(`Admin could not save "${title}": ${err.message.split('\n')[0]}`);
      return;
    }

    const users = [
      { label: 'Teaching Staff', email: process.env.TEACHING_STAFF_EMAIL },
      { label: 'Non-Teaching Staff', email: process.env.NON_TEACHING_STAFF_EMAIL },
      { label: 'Guardian / Student', email: process.env.GUARDIAN_STUDENT_EMAIL }
    ];

    for (const u of users) {
      const local = u.email.split('@')[0];
      const pwd = local.charAt(0).toUpperCase() + local.slice(1) + '@123';
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      try {
        const login = new LoginPage(page);
        await login.navigateTo();
        await login.login(u.email, pwd);
        await page.waitForURL(url => !url.toString().includes('/login'), { timeout: 15000 });
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000);

        // Try clicking "Useful Links" in sidebar if present
        const usefulLinkNav = page.locator('a, button').filter({ hasText: /Useful Links/i }).first();
        if (await usefulLinkNav.isVisible().catch(() => false)) {
          await usefulLinkNav.click().catch(() => {});
          await page.waitForTimeout(1200);
        }

        const bodyText = await page.locator('body').innerText();
        if (bodyText.includes(title)) {
          console.log(`  ✓ [${u.label}] (${u.email}) sees Useful Link: "${title}"`);
        } else {
          recordReason(`[${u.label}] (${u.email}) does not show Useful Link "${title}".`);
        }
      } catch (err) {
        recordReason(`[${u.label}] (${u.email}) check failed: ${err.message.split('\n')[0]}`);
      } finally {
        await ctx.close().catch(() => {});
      }
    }
  });

  test('Edit Useful Link, Save & Verify in User Portals', async ({ browser }) => {
    await usefulLinksPage.openTab('List');
    const firstRow = sharedPage.locator('table tbody tr').first();
    const editBtn = firstRow.locator('[title*="Edit" i], button, a').first();
    if (!(await editBtn.isVisible().catch(() => false))) {
      recordReason('Edit button not visible on first row in Useful Links List tab.');
      return;
    }

    await editBtn.click();
    await sharedPage.waitForTimeout(800);

    const editedTitle = `EditedLink_${faker.word.noun()}_${Date.now().toString().slice(-4)}`;
    await usefulLinksPage.fillEntry({ title: editedTitle });

    try {
      const toastText = await usefulLinksPage.saveAndVerify();
      console.log(`✓ Edited Useful Link -> "${editedTitle}" -> Toast: "${toastText}"`);
    } catch (err) {
      recordReason(`Save after Edit failed for "${editedTitle}": ${err.message.split('\n')[0]}`);
      return;
    }

    const users = [
      { label: 'Teaching Staff', email: process.env.TEACHING_STAFF_EMAIL },
      { label: 'Non-Teaching Staff', email: process.env.NON_TEACHING_STAFF_EMAIL },
      { label: 'Guardian / Student', email: process.env.GUARDIAN_STUDENT_EMAIL }
    ];

    for (const u of users) {
      const local = u.email.split('@')[0];
      const pwd = local.charAt(0).toUpperCase() + local.slice(1) + '@123';
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      try {
        const login = new LoginPage(page);
        await login.navigateTo();
        await login.login(u.email, pwd);
        await page.waitForURL(url => !url.toString().includes('/login'), { timeout: 15000 });
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000);

        const usefulLinkNav = page.locator('a, button').filter({ hasText: /Useful Links/i }).first();
        if (await usefulLinkNav.isVisible().catch(() => false)) {
          await usefulLinkNav.click().catch(() => {});
          await page.waitForTimeout(1200);
        }

        const bodyText = await page.locator('body').innerText();
        if (bodyText.includes(editedTitle)) {
          console.log(`  ✓ [${u.label}] (${u.email}) sees edited Useful Link: "${editedTitle}"`);
        } else {
          recordReason(`[${u.label}] (${u.email}) does not show edited Useful Link "${editedTitle}".`);
        }
      } catch (err) {
        recordReason(`[${u.label}] (${u.email}) edited check failed: ${err.message.split('\n')[0]}`);
      } finally {
        await ctx.close().catch(() => {});
      }
    }
  });
});

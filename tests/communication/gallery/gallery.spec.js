const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { LoginPage } = require('../../../pages/LoginPage');
const { GalleryPage } = require('../../../pages/communication/GalleryPage');

const IMAGE_TEST_DIR = 'C:\\Users\\fousia.p\\Desktop\\Test_samples';
const FALLBACK_PNG = {
  name: 'gallery_photo.png',
  mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
};

function getRandomImagePayload(dirPath) {
  if (!fs.existsSync(dirPath)) return FALLBACK_PNG;
  const files = fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.(png|jpe?g|gif|webp)$/i.test(entry.name))
    .map(entry => path.join(dirPath, entry.name));
  if (files.length === 0) return FALLBACK_PNG;
  return files[Math.floor(Math.random() * files.length)];
}

test.describe('Communication Module - Gallery Automation', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let galleryPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    galleryPage = new GalleryPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await galleryPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  async function createAndVerifyGallery(audience, audienceLabel) {
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });

    const today = new Date().toISOString().split('T')[0];
    const futureDate = faker.date.future({ years: 1 }).toISOString().split('T')[0];
    const title = `Gallery_${audienceLabel}_${faker.word.noun().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;
    const imagePayload = getRandomImagePayload(IMAGE_TEST_DIR);
    const imageName = typeof imagePayload === 'string' ? path.basename(imagePayload) : imagePayload.name;

    await galleryPage.navigateTo();
    await galleryPage.fillEntry({
      date: today,
      title,
      imagePayload,
      audience,
      fromDate: today,
      toDate: futureDate
    });

    const toastText = await galleryPage.saveAndVerify();
    console.log(`✓ Created Gallery [${audienceLabel}] "${title}" with image "${imageName}" -> Toast: "${toastText}"`);

    await galleryPage.verifyInList(title);
    console.log(`✓ Verified "${title}" in Gallery List tab.`);
  }

  test('Create Gallery Entry for All & Verify in List', async () => {
    test.setTimeout(60000);
    await createAndVerifyGallery('all', 'All');
  });

  test('Create Gallery Entry for Staffs & Verify in List', async () => {
    test.setTimeout(60000);
    await createAndVerifyGallery('staff', 'Staffs');
  });

  test('Create Gallery Entry for Students & Verify in List', async () => {
    test.setTimeout(60000);
    await createAndVerifyGallery('student', 'Students');
  });

  test('Validate Mandatory Fields & Reset on Gallery Entry Tab', async () => {
    await galleryPage.navigateTo();
    await galleryPage.openTab('entry');

    await galleryPage.saveBtn.click({ force: true });
    await sharedPage.waitForTimeout(500);

    const invalidCount = await sharedPage.locator('.ng-invalid:visible').count();
    expect(invalidCount).toBeGreaterThan(0);
    console.log(`✓ Empty Save triggered ${invalidCount} invalid control(s) on Gallery Entry.`);

    await galleryPage.titleInput.fill('TempResetTitle');
    await galleryPage.resetBtn.click({ force: true });
    await sharedPage.waitForTimeout(300);
    await expect(galleryPage.titleInput).toHaveValue('');
    console.log('✓ Reset cleared Gallery Entry Title.');
  });

  test('Verify Role-Based Gallery Visibility: All, Staffs (Teaching & Non-Teaching) and Students', async ({ browser }) => {
    test.setTimeout(180000);
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const today = new Date().toISOString().split('T')[0];
    const futureDate = faker.date.future({ years: 1 }).toISOString().split('T')[0];

    const createForAudience = async (audience, label) => {
      const title = `RoleVis_${label}_${faker.word.noun().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;
      await galleryPage.navigateTo();
      await galleryPage.fillEntry({
        date: today,
        title,
        imagePayload: getRandomImagePayload(IMAGE_TEST_DIR),
        audience,
        fromDate: today,
        toDate: futureDate
      });
      await galleryPage.saveAndVerify();
      console.log(`✓ Admin created [${label}] gallery: "${title}"`);
      return title;
    };

    const allTitle = await createForAudience('all', 'All');
    const staffTitle = await createForAudience('staff', 'Staff');
    const studentTitle = await createForAudience('student', 'Student');

    const verifyPortalVisibility = async (roleLabel, email, expectedVisible, expectedHidden) => {
      const local = email.split('@')[0];
      const pwd = local.charAt(0).toUpperCase() + local.slice(1) + '@123';
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      try {
        const login = new LoginPage(page);
        await login.navigateTo();
        await login.login(email, pwd);
        await page.waitForURL(u => !u.toString().includes('/login'), { timeout: 15000 });
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1500);

        const bodyText = await page.locator('body').innerText();
        for (const title of expectedVisible) {
          expect(bodyText, `${roleLabel} (${email}) should see "${title}"`).toContain(title);
          console.log(`  ✓ [${roleLabel}] Visible: "${title}"`);
        }
        for (const title of expectedHidden) {
          expect(bodyText, `${roleLabel} (${email}) should NOT see "${title}"`).not.toContain(title);
          console.log(`  ✓ [${roleLabel}] Hidden: "${title}"`);
        }
      } finally {
        await ctx.close().catch(() => {});
      }
    };

    await verifyPortalVisibility('Teaching Staff', process.env.TEACHING_STAFF_EMAIL, [allTitle, staffTitle], [studentTitle]);
    await verifyPortalVisibility('Non-Teaching Staff', process.env.NON_TEACHING_STAFF_EMAIL, [allTitle, staffTitle], [studentTitle]);
    await verifyPortalVisibility('Guardian / Student', process.env.GUARDIAN_STUDENT_EMAIL, [allTitle, studentTitle], [staffTitle]);
  });

  test('Verify Teaching & Non-Teaching Staff Gallery Visibility Across LP, UP, HSS', async ({ browser }) => {
    test.setTimeout(240000);
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const today = new Date().toISOString().split('T')[0];
    const futureDate = faker.date.future({ years: 1 }).toISOString().split('T')[0];

    const createStaffRoleGallery = async (staffRole, label) => {
      const title = `StaffRole_${label}_${faker.word.noun().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;
      await galleryPage.navigateTo();
      await galleryPage.fillEntry({
        date: today,
        title,
        imagePayload: getRandomImagePayload(IMAGE_TEST_DIR),
        audience: 'staff',
        staffRole,
        fromDate: today,
        toDate: futureDate
      });
      await galleryPage.saveAndVerify();
      console.log(`✓ Admin created [${label}] gallery: "${title}"`);
      return title;
    };

    const checkUser = async (label, email, expectedVisible, expectedHidden) => {
      const local = email.split('@')[0];
      const pwd = local.charAt(0).toUpperCase() + local.slice(1) + '@123';
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      try {
        const login = new LoginPage(page);
        await login.navigateTo();
        await login.login(email, pwd);
        await page.waitForURL(u => !u.toString().includes('/login'), { timeout: 15000 });
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1500);

        const bodyText = await page.locator('body').innerText();
        for (const t of expectedVisible) {
          expect(bodyText, `${label} (${email}) should see "${t}"`).toContain(t);
        }
        for (const t of expectedHidden) {
          expect(bodyText, `${label} (${email}) should NOT see "${t}"`).not.toContain(t);
        }
        console.log(`  ✓ [${label}] (${email}) -> Visible: [${expectedVisible.join(', ')}] | Hidden: [${expectedHidden.join(', ')}]`);
      } finally {
        await ctx.close().catch(() => {});
      }
    };

    const teachingUsers = [
      { label: 'Teaching LP', email: process.env.TEACHING_STAFF_EMAIL },
      { label: 'Teaching UP', email: process.env.TEACHING_UP_EMAIL },
      { label: 'Teaching HSS', email: process.env.TEACHING_HSS_EMAIL }
    ];
    const nonTeachingUsers = [
      { label: 'Non-Teaching LP', email: process.env.NON_TEACHING_STAFF_EMAIL },
      { label: 'Non-Teaching UP', email: process.env.NON_TEACHING_UP_EMAIL },
      { label: 'Non-Teaching HSS', email: process.env.NON_TEACHING_STAFF_EMAIL }
    ];

    const roleConfigs = [
      { staffRole: 'Teacher', label: 'Teaching', users: teachingUsers },
      { staffRole: 'NonTeachingStaff', label: 'NonTeaching', users: nonTeachingUsers }
    ];

    // Loop to create gallery entries for Teaching & Non-Teaching staff
    const createdByRole = [];
    for (const cfg of roleConfigs) {
      const title = await createStaffRoleGallery(cfg.staffRole, cfg.label);
      createdByRole.push({ ...cfg, title });
    }

    const allCreatedTitles = createdByRole.map(c => c.title);

    // Loop through every role & section (LP, UP, HSS) and verify visibility
    for (const cfg of createdByRole) {
      const hiddenTitles = allCreatedTitles.filter(t => t !== cfg.title);
      for (const u of cfg.users) {
        await checkUser(u.label, u.email, [cfg.title], hiddenTitles);
      }
    }
    await checkUser('Guardian / Student', process.env.GUARDIAN_STUDENT_EMAIL, [], allCreatedTitles);
  });
});

const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { LoginPage } = require('../../pages/LoginPage');
const { StaffRegisterPage } = require('../../pages/staff/StaffRegisterPage');

const IMAGE_TEST_DIR = 'C:\\Users\\fousia.p\\Desktop\\Image test';
const FALLBACK_PNG = {
  name: 'staff_photo.png',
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

test.describe('Staff Module - Staff Register (All 8 Tabs)', () => {
  test.describe.configure({ mode: 'serial' });

  let sharedPage;
  let staffPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    staffPage = new StaffRegisterPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await staffPage.navigateTo();
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });


  async function verifyStaffInReport(staffName, extraValues = []) {
    await sharedPage.goto('/staff/report/staffcompleteinforeport');
    await sharedPage.waitForLoadState('networkidle');
    await sharedPage.waitForTimeout(1000);

    const lookupBtn = sharedPage.locator('button:visible:has(i.ft-more-horizontal), button[aria-label="Copy"]').first();
    await lookupBtn.waitFor({ state: 'visible', timeout: 10000 });
    await lookupBtn.click({ force: true });
    await sharedPage.waitForTimeout(800);

    const modalTable = sharedPage.locator('table:visible').filter({ has: sharedPage.locator('thead input[type="text"]') }).first();
    await expect(modalTable).toBeVisible({ timeout: 10000 });
    const nameFilter = modalTable.locator('thead input[type="text"]').nth(1);
    await nameFilter.fill(staffName);
    await sharedPage.waitForTimeout(1000);

    const matchingRow = modalTable.locator('tbody tr', { hasText: staffName }).first();
    await expect(matchingRow).toBeVisible({ timeout: 10000 });
    await matchingRow.locator('td').nth(2).click();
    await sharedPage.waitForTimeout(1200);

    const reportText = await sharedPage.locator('body').innerText();
    expect(reportText).toContain(staffName);
    for (const val of extraValues) {
      expect(reportText).toContain(val);
    }
    console.log(`✓ Validated "${staffName}" in Staff Complete Information Report (${1 + extraValues.length} field(s) asserted).`);
  }

  async function verifyStaffRoleInCustomReport(staffName, staffType) {
    const roleValue = staffType === 'nonTeaching' ? 'NonTeachingStaff' : 'Teacher';
    const roleLabel = staffType === 'nonTeaching' ? 'Non-Teaching Staff' : 'Teaching Staff';

    await sharedPage.goto('/staff/report/customstaffreport');
    await sharedPage.waitForLoadState('networkidle');
    await sharedPage.waitForTimeout(800);

    const moreBtn = sharedPage.locator('button:visible:has-text("More")').first();
    await expect(moreBtn).toBeVisible({ timeout: 10000 });
    await moreBtn.click();
    await sharedPage.waitForTimeout(500);

    const roleSelect = sharedPage.locator('#role');
    await expect(roleSelect).toBeVisible({ timeout: 5000 });
    await roleSelect.selectOption({ value: roleValue });
    await sharedPage.waitForTimeout(300);

    const viewBtn = sharedPage.locator('button:visible:has-text("View")').first();
    await viewBtn.click();
    await sharedPage.waitForLoadState('networkidle');
    await sharedPage.waitForTimeout(1000);

    await expect
      .poll(async () => (await sharedPage.locator('body').innerText()).includes(staffName), {
        timeout: 15000,
        message: `Staff "${staffName}" should appear in Custom Staff Report under "${roleLabel}"`
      })
      .toBe(true);

    console.log(`✓ Verified "${staffName}" under Staff Role "${roleLabel}" in Custom Staff Report.`);
  }

  test('Register Teaching Staff with Mandatory Fields (Dynamic Faker Data)', async () => {
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const staffName = `${faker.person.firstName().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;

    await staffPage.navigateTo();
    await staffPage.fillMandatoryDetails({ staffType: 'teaching', name: staffName });
    const toastText = await staffPage.saveAndVerify();
    console.log(`✓ Registered Teaching Staff "${staffName}" -> Toast: "${toastText}"`);
    await verifyStaffInReport(staffName);
    await verifyStaffRoleInCustomReport(staffName, 'teaching');
  });

  test('Register Non-Teaching Staff with Mandatory Fields (Dynamic Faker Data)', async () => {
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const staffName = `${faker.person.firstName().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;

    await staffPage.navigateTo();
    await staffPage.fillMandatoryDetails({ staffType: 'nonTeaching', name: staffName });
    const toastText = await staffPage.saveAndVerify();
    console.log(`✓ Registered Non-Teaching Staff "${staffName}" -> Toast: "${toastText}"`);
    await verifyStaffInReport(staffName);
    await verifyStaffRoleInCustomReport(staffName, 'nonTeaching');
  });

  async function registerCompleteStaff(staffType) {
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });

    const dynData = {
      name: `${faker.person.firstName().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`,
      shortName: `SN${faker.string.alphanumeric(5)}`,
      fatherName: faker.person.fullName(),
      motherName: faker.person.fullName(),
      spouseName: faker.person.fullName(),
      phone: `98${faker.string.numeric(8)}`,
      email: `staff.${faker.string.alphanumeric(6).toLowerCase()}@example.com`,
      uid: `${faker.number.int({ min: 2, max: 9 })}${faker.string.numeric(11)}`,
      pincode: faker.location.zipCode('69####'),
      address: faker.location.streetAddress(),
      city: faker.location.city(),
      dob: faker.date.birthdate({ min: 25, max: 50, mode: 'age' }).toISOString().split('T')[0],
      pastFromDate: faker.date.past({ years: 5 }).toISOString().split('T')[0],
      pastToDate: faker.date.past({ years: 2 }).toISOString().split('T')[0],
      recentDate: new Date().toISOString().split('T')[0],
      futureDate: faker.date.future({ years: 2 }).toISOString().split('T')[0],
      code: `STF${faker.number.int({ min: 1000, max: 9999 })}`,
      pan: `${faker.string.alpha({ length: 5, casing: 'upper' })}${faker.string.numeric(4)}${faker.string.alpha({ length: 1, casing: 'upper' })}`,
      ifsc: `SBIN000${faker.string.numeric(4)}`,
      bankAcc: faker.string.numeric(12),
      bankName: `${faker.company.name().split(' ')[0]} Bank`,
      branchName: faker.location.city(),
      salaryAmount: String(faker.number.int({ min: 1500, max: 50000 })),
      uan: faker.string.numeric(12),
      esi: faker.string.numeric(10),
      percentage: String(faker.number.int({ min: 40, max: 100 })),
      textSample: faker.lorem.words(2)
    };

    await staffPage.navigateTo();
    await staffPage.selectStaffType(staffType);

    const uploadVisibleFiles = async (tabLabel) => {
      const fileInputs = sharedPage.locator('input[type="file"]:visible');
      const fileCount = await fileInputs.count();
      const uploadedNames = [];
      for (let i = 0; i < fileCount; i++) {
        const imagePayload = getRandomImagePayload(IMAGE_TEST_DIR);
        const imageName = typeof imagePayload === 'string' ? path.basename(imagePayload) : imagePayload.name;
        uploadedNames.push(imageName);

        const s3Imgs = sharedPage.locator('img[src*="amazonaws.com"]:visible, img[src*="eschoolfiles"]:visible');
        const beforeImgCount = await s3Imgs.count();

        const uploadPromise = sharedPage.waitForResponse(
          res => res.url().includes('/files/') && res.request().method() === 'POST',
          { timeout: 20000 }
        ).catch(() => null);

        await fileInputs.nth(i).setInputFiles(imagePayload);

        const cropModalBtn = sharedPage.locator('button[type="button"].btn-primary:has-text("Apply & Upload"), #crop_button, button:has-text("Crop & Use")').first();
        await cropModalBtn.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
        if (await cropModalBtn.isVisible().catch(() => false)) {
          await sharedPage.locator('.cropper-container').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
          await sharedPage.waitForTimeout(500);
          await cropModalBtn.click({ force: true });

          const uploadRes = await uploadPromise;
          expect(uploadRes, `Upload API response should succeed for ${imageName}`).not.toBeNull();
          expect(uploadRes.status(), `Upload API status for ${imageName}`).toBeLessThan(300);

          await cropModalBtn.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
          // Wait until the uploaded preview image is rendered and loaded
          await expect
            .poll(async () => {
              const count = await s3Imgs.count();
              if (count <= beforeImgCount) return false;
              return await s3Imgs.last().evaluate(img => img.complete && img.naturalWidth > 0).catch(() => false);
            }, { timeout: 15000, message: `Uploaded image "${imageName}" preview should load` })
            .toBe(true);
          await sharedPage.waitForTimeout(1000);
        } else {
          const uploadRes = await uploadPromise;
          if (uploadRes) {
            expect(uploadRes.status(), `Upload API status for ${imageName}`).toBeLessThan(300);
          }
          await sharedPage.waitForTimeout(1000);
        }
      }
      if (fileCount > 0) {
        console.log(`  ✓ ${tabLabel}: uploaded & verified [${uploadedNames.join(', ')}] across ${fileCount} file input(s)`);
      }
      return fileCount;
    };

    const fillCurrentTab = async (tabKey, tabLabel) => {
      await staffPage.openTab(tabKey);

      // Select random valid option for all visible <select> dropdowns
      const selects = sharedPage.locator('select:visible');
      const selCount = await selects.count();
      for (let i = 0; i < selCount; i++) {
        const sel = selects.nth(i);
        const opts = await sel.locator('option').evaluateAll(o =>
          o.map((opt, idx) => ({ idx, val: opt.value, text: opt.text.trim() }))
        );
        const validOpts = opts.filter(o => o.val && !/^-*select-*$/i.test(o.text));
        const chosen = validOpts.length > 0
          ? validOpts[Math.floor(Math.random() * validOpts.length)]
          : opts[1];
        if (chosen) {
          await sel.selectOption({ index: chosen.idx }).catch(() => {});
          await sharedPage.waitForTimeout(250);
        }
      }

      // Collect visible enabled inputs (including all date/calendar inputs) and fill via Playwright .fill()
      const fieldsMeta = await sharedPage.evaluate(({ label, d }) => {
        const inputs = Array.from(document.querySelectorAll(
          'input[type="text"], input[type="email"], input[type="number"], input[type="tel"], input[type="date"], textarea'
        ));
        const list = [];
        inputs.forEach((el, idx) => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0 || el.disabled || el.readOnly) return;
          const key = `${el.id} ${el.name} ${el.placeholder}`.toLowerCase();
          if (key.includes('select staff') || key.includes('search') || el.id === 'dateOfRelieving' || key.includes('relieving')) return;

          let val = `${label} ${d.textSample}`;
          if (el.id === 'name') val = d.name;
          else if (el.id === 'shortname') val = d.shortName;
          else if (el.id === 'code') val = d.code;
          else if (el.id === 'fathername') val = d.fatherName;
          else if (el.id === 'mothername') val = d.motherName;
          else if (el.id === 'spousename') val = d.spouseName;
          else if (el.type === 'date' || key.includes('date')) {
            if (key.includes('birth') || key.includes('dob')) val = d.dob;
            else if (key.includes('appointment')) val = d.pastToDate;
            else if (key.includes('retire') || key.includes('anticipatory') || key.includes('continuous') || key.includes('joining') || key.includes('designation')) val = d.futureDate;
            else if (key.includes('from')) val = d.pastFromDate;
            else if (key.includes('to')) val = d.pastToDate;
            else val = d.recentDate;
          }
          else if (key.includes('email')) val = d.email;
          else if (key.includes('phn') || key.includes('mobile') || key.includes('whatsapp') || key.includes('phone')) val = d.phone;
          else if (key.includes('uuid') || key.includes('aadhar')) val = d.uid;
          else if (key.includes('pin')) val = d.pincode;
          else if (key.includes('address')) val = d.address;
          else if (key.includes('place')) val = d.city;
          else if (el.id === 'pan') val = d.pan;
          else if (el.id === 'ifscCode') val = d.ifsc;
          else if (el.id === 'bankAccNumber') val = d.bankAcc;
          else if (el.id === 'bankName') val = d.bankName;
          else if (el.id === 'branchName') val = d.branchName;
          else if (key.includes('uan')) val = d.uan;
          else if (key.includes('esi')) val = d.esi;
          else if (key.includes('mark') || key.includes('percent') || key.includes('per')) val = d.percentage;
          else if (label === 'Salary Details' || el.type === 'number' || key.includes('salary') || key.includes('amount') || key.includes('pay') || key.includes('basic') || key.includes('pf') || key.includes('hra') || key.includes('da') || key.includes('ta') || key.includes('pen') || key.includes('sdo') || key.includes('insurance')) val = d.salaryAmount;
          else if (key.includes('year') || key.includes('exp') || key.includes('mark') || key.includes('per') || key.includes('month') || key.includes('day')) val = '85';

          if (el.maxLength > 0) val = val.slice(0, el.maxLength);
          el.setAttribute('data-staff-idx', String(idx));
          list.push({ idx, val, type: el.type });
        });
        return list;
      }, { label: tabLabel, d: dynData });

      for (const f of fieldsMeta) {
        const loc = sharedPage.locator(`[data-staff-idx="${f.idx}"]`).first();
        await loc.fill(f.val).catch(() => {});
        if (f.type === 'date') {
          await loc.dispatchEvent('change').catch(() => {});
        }
      }

      await uploadVisibleFiles(tabLabel);
      console.log(`  ✓ ${tabLabel}: selected ${selCount} dropdown(s), filled ${fieldsMeta.length} input(s)`);
    };

    sharedPage.on('response', async res => {
      if (res.url().includes('api.schooltestonline.xyz') && res.status() >= 400) {
        console.log(`  [${res.status()}] ${res.url()} ->`, await res.text().catch(() => ''));
      }
    });

    await fillCurrentTab('staffDetails', 'Staff Details');
    await fillCurrentTab('appointmentDetails', 'Appointment Details');
    await fillCurrentTab('serviceDetails', 'Service Details');
    await fillCurrentTab('qualification', 'Qualification');
    await fillCurrentTab('previousExperienceDetails', 'Previous Experience Details');
    await fillCurrentTab('salaryDetails', 'Salary Details');
    await fillCurrentTab('customInformation', 'Custom Information');
    await fillCurrentTab('uploadImages', 'Upload Images');

    const invalidBeforeSave = await sharedPage.locator('.ng-invalid:visible').evaluateAll(els => els.map(e => ({ id: e.id, tag: e.tagName })));
    if (invalidBeforeSave.length > 0) {
      console.log('  Invalid controls before Save:', JSON.stringify(invalidBeforeSave));
    }
    const finalToast = await staffPage.saveAndVerify();
    console.log(`✓ Saved Complete ${staffType === 'nonTeaching' ? 'Non-Teaching' : 'Teaching'} Staff (All 8 Tabs) -> Toast: "${finalToast}"`);

    // Validate & display all registered staff details in Staff Complete Information Report
    await verifyStaffInReport(dynData.name, [
      dynData.shortName,
      dynData.phone,
      dynData.email,
      dynData.uid,
      dynData.address,
      dynData.pincode
    ]);
    await verifyStaffRoleInCustomReport(dynData.name, staffType);
  }

  test('Register Teaching Staff with Complete Data Across All 8 Tabs (Dynamic Faker Data)', async () => {
    test.setTimeout(120000);
    await registerCompleteStaff('teaching');
  });

  test('Register Non-Teaching Staff with Complete Data Across All 8 Tabs (Dynamic Faker Data)', async () => {
    test.setTimeout(120000);
    await registerCompleteStaff('nonTeaching');
  });
});

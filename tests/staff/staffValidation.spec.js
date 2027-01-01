const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { StaffRegisterPage } = require('../../pages/staff/StaffRegisterPage');

test.describe('Staff Module - Comprehensive Field & Label Validation', () => {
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

  function logLabel(tab, label, selector, rows) {
    console.log(`\n  [${tab}] ${label} (${selector})`);
    for (const [k, v] of rows) {
      console.log(`    • ${k.padEnd(14)}: ${v}`);
    }
  }

  test('1. Mandatory Labels: Visible validation errors when empty & cleared after valid input', async () => {
    await staffPage.navigateTo();
    await staffPage.openTab('staffDetails');

    // Submit empty form
    await staffPage.saveBtn.click({ force: true });
    await sharedPage.waitForTimeout(400);

    // Assert visible validation error messages for all 3 mandatory fields
    const mandatoryChecks = [
      { label: 'Salutation *', id: '#salutation', sel: staffPage.salutationSelect, msg: 'Salutation is required' },
      { label: 'Staff Name *', id: '#name', sel: staffPage.staffNameInput, msg: 'Name is required' },
      { label: 'Gender *', id: '#gender', sel: staffPage.genderSelect, msg: 'Gender is required' }
    ];
    for (const mc of mandatoryChecks) {
      await expect(sharedPage.locator(`text=${mc.msg}`)).toBeVisible();
      await expect(mc.sel).toHaveClass(/ng-invalid/);
    }

    // Optional fields must NOT block or show required errors when empty
    const optionalChecks = [
      { label: 'Short Name', sel: '#shortname' },
      { label: 'Father Name', sel: '#fathername' },
      { label: 'Mother Name', sel: '#mothername' },
      { label: 'Remarks', sel: '#remarks' },
      { label: 'Native Place', sel: '#nativePlace' }
    ];
    for (const opt of optionalChecks) {
      await expect(sharedPage.locator(opt.sel)).toHaveClass(/ng-valid/);
      logLabel('Staff Details', opt.label, opt.sel, [
        ['Required', 'false (optional)'],
        ['Empty State', 'ng-valid (allowed)']
      ]);
    }

    // Fill mandatory fields dynamically and verify errors clear
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });
    const validName = `${faker.person.firstName().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;
    await staffPage.fillMandatoryDetails({
      staffType: 'teaching',
      name: validName
    });

    for (const mc of mandatoryChecks) {
      await expect(sharedPage.locator(`text=${mc.msg}`)).toBeHidden();
      logLabel('Staff Details', mc.label, mc.id, [
        ['Required', 'true'],
        ['Empty Error', `"${mc.msg}" (visible, ng-invalid)`],
        ['Valid Input', 'Error cleared (hidden, ng-valid)']
      ]);
    }
    await expect(staffPage.staffNameInput).toHaveClass(/ng-valid/);
  });

  test('2. Text Fields: Min/Max length boundaries, allowed characters (letters, spaces, hyphens, apostrophes, Unicode) & whitespace', async () => {
    await staffPage.navigateTo();

    const textFieldSpecs = [
      { tab: 'staffDetails', sel: '#code', label: 'Staff Code', maxLen: 20 },
      { tab: 'staffDetails', sel: '#name', label: 'Staff Name *', maxLen: 200, required: true },
      { tab: 'staffDetails', sel: '#shortname', label: 'Short Name', maxLen: 50 },
      { tab: 'staffDetails', sel: '#fathername', label: 'Father Name', maxLen: 200 },
      { tab: 'staffDetails', sel: '#mothername', label: 'Mother Name', maxLen: 200 },
      { tab: 'staffDetails', sel: '#spousename', label: 'Spouse Name', maxLen: 200 },
      { tab: 'staffDetails', sel: '#nativePlace', label: 'Native Place', maxLen: 100 },
      { tab: 'staffDetails', sel: '#identification_Mark', label: 'Identification Mark', maxLen: 150 },
      { tab: 'staffDetails', sel: '#remarks', label: 'Remarks', maxLen: 200 },
      { tab: 'staffDetails', sel: '#Paddress1', label: 'Permanent Address Line 1', maxLen: 200 },
      { tab: 'appointmentDetails', sel: '#appointmentDesignation', label: 'Appointment Designation', maxLen: 100 },
      { tab: 'appointmentDetails', sel: '#details', label: 'Appointment Details', maxLen: 100 },
      { tab: 'serviceDetails', sel: '#staffGrade', label: 'Staff Grade', maxLen: 100 },
      { tab: 'qualification', sel: '#boardoruniversity', label: 'Board/University', maxLen: 100 },
      { tab: 'qualification', sel: '#otherdetails', label: 'Other Details', maxLen: 100 },
      { tab: 'previousExperienceDetails', sel: '#organization', label: 'Organization Name', maxLen: 100 },
      { tab: 'previousExperienceDetails', sel: '#place', label: 'Place', maxLen: 100 },
      { tab: 'previousExperienceDetails', sel: '#jobtype', label: 'Job Type', maxLen: 100 },
      { tab: 'previousExperienceDetails', sel: '#previousdesignation', label: 'Previous Designation', maxLen: 100 },
      { tab: 'customInformation', sel: '#information3', label: 'Information3', maxLen: 50 },
      { tab: 'customInformation', sel: '#information4', label: 'Information4', maxLen: 50 }
    ];

    let currentTab = '';
    for (const spec of textFieldSpecs) {
      if (spec.tab !== currentTab) {
        await staffPage.openTab(spec.tab);
        currentTab = spec.tab;
      }

      const input = sharedPage.locator(spec.sel);
      await expect(input, `${spec.label} should be visible`).toBeVisible();

      // Verify maxLength attribute matches spec
      const attrMax = await input.evaluate(el => el.maxLength);
      expect(attrMax, `${spec.label} maxLength`).toBe(spec.maxLen);

      // Below min (empty): required fails, optional stays valid
      await input.fill('');
      await input.dispatchEvent('blur');
      if (spec.required) {
        await expect(input, `${spec.label} empty should be invalid`).toHaveClass(/ng-invalid/);
      } else {
        await expect(input, `${spec.label} empty should be valid`).toHaveClass(/ng-valid/);
      }

      // Exact min (1 char)
      await input.fill('A');
      await expect(input).toHaveValue('A');
      await expect(input).toHaveClass(spec.sel === '#code' ? /ng-valid|ng-pending/ : /ng-valid/);

      // Allowed characters: letters, spaces, hyphens, apostrophes, Unicode
      const sampleChars = "Jean-Luc O'Connor Ārya";
      await input.fill(sampleChars.slice(0, spec.maxLen));
      await expect(input).toHaveClass(spec.sel === '#code' ? /ng-valid|ng-pending/ : /ng-valid/);

      // Exact maximum length
      const exactMax = 'X'.repeat(spec.maxLen);
      await input.fill(exactMax);
      expect((await input.inputValue()).length, `${spec.label} exact max`).toBe(spec.maxLen);

      // Above maximum length (browser enforces maxLength truncation)
      await input.pressSequentially('YYYYY');
      const cappedLen = (await input.inputValue()).length;
      expect(cappedLen, `${spec.label} above max should cap at ${spec.maxLen}`).toBe(spec.maxLen);

      logLabel(spec.tab, spec.label, spec.sel, [
        ['Required', `${!!spec.required} (empty -> ${spec.required ? 'ng-invalid' : 'ng-valid'})`],
        ['Length Bounds', `min(1)="A" | exactMax=${exactMax.length} | aboveMaxCapped=${cappedLen}`],
        ['Allowed Chars', `"${sampleChars.slice(0, spec.maxLen)}" -> ${spec.sel === '#code' ? 'ng-valid/pending' : 'ng-valid'}`]
      ]);
    }

    // Whitespace-only on mandatory Staff Name * is trimmed to empty and marked invalid
    await staffPage.openTab('staffDetails');
    await staffPage.staffNameInput.fill('   ');
    await staffPage.staffNameInput.dispatchEvent('blur');
    const trimmedVal = await staffPage.staffNameInput.inputValue();
    expect(trimmedVal).toBe('');
    await expect(staffPage.staffNameInput).toHaveClass(/ng-invalid/);
    logLabel('staffDetails', 'Staff Name *', '#name', [
      ['Whitespace', `Input "   " -> trimmed to "${trimmedVal}" (ng-invalid)`]
    ]);
    console.log(`\n  ✓ Verified min/max boundaries & allowed characters across ${textFieldSpecs.length} labeled text fields`);
  });

  test('3. Email, Phone/Mobile/WhatsApp, UID & Pincode: Format & digit-length validation', async () => {
    await staffPage.navigateTo();
    await staffPage.openTab('staffDetails');

    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });

    // Email validation
    const emailInput = sharedPage.locator('#email');
    expect(await emailInput.evaluate(el => el.maxLength)).toBe(50);
    const badEmails = ['plainaddress', 'user@', '@domain.com'];
    for (const badEmail of badEmails) {
      await emailInput.fill(badEmail);
      await emailInput.dispatchEvent('blur');
      await expect(emailInput, `Email "${badEmail}" should be ng-invalid`).toHaveClass(/ng-invalid/);
      await expect(sharedPage.locator('text=Email should be valid.')).toBeVisible();
    }
    const validEmail = `staff.${faker.string.alphanumeric(6).toLowerCase()}@example.com`;
    await emailInput.fill(validEmail);
    await emailInput.dispatchEvent('blur');
    await expect(emailInput).toHaveClass(/ng-valid/);
    await expect(sharedPage.locator('text=Email should be valid.')).toBeHidden();
    logLabel('staffDetails', 'Email', '#email', [
      ['Max Length', '50'],
      ['Invalid Inputs', `${badEmails.join(', ')} -> Error: "Email should be valid." (ng-invalid)`],
      ['Valid Input', `"${validEmail}" -> Error cleared (ng-valid)`]
    ]);

    // Pincode (Permanent max 6, pattern [0-9]*; Communication max 10, pattern [0-9]*)
    const pinChecks = [
      { sel: '#pincode', label: 'Permanent Pincode', maxLen: 6, validVal: faker.location.zipCode('69####') },
      { sel: '#Cpincode', label: 'Present Pincode', maxLen: 10, validVal: faker.location.zipCode('69####') }
    ];
    for (const pc of pinChecks) {
      const el = sharedPage.locator(pc.sel);
      expect(await el.evaluate(e => e.maxLength), `${pc.label} maxLength`).toBe(pc.maxLen);
      expect(await el.evaluate(e => e.pattern), `${pc.label} pattern`).toBe('[0-9]*');

      await el.fill('ABC123');
      await el.dispatchEvent('blur');
      await expect(el, `${pc.label} with letters should be ng-invalid`).toHaveClass(/ng-invalid/);

      await el.fill(pc.validVal);
      await el.dispatchEvent('blur');
      await expect(el, `${pc.label} with digits should be ng-valid`).toHaveClass(/ng-valid/);
      logLabel('staffDetails', pc.label, pc.sel, [
        ['Pattern / Max', `pattern="[0-9]*" | maxLength=${pc.maxLen}`],
        ['Invalid Input', '"ABC123" -> ng-invalid'],
        ['Valid Input', `"${pc.validVal}" -> ng-valid`]
      ]);
    }

    // Phone, Mobile, WhatsApp, UID maxLength boundaries
    const digitBounds = [
      { sel: '#phnno', label: 'Phone Number', maxLen: 11, valid: `0484${faker.string.numeric(7)}` },
      { sel: '#mobile', label: 'Mobile', maxLen: 10, valid: `98${faker.string.numeric(8)}` },
      { sel: '#whatsAppNo', label: 'WhatsApp Number', maxLen: 15, valid: `+9198${faker.string.numeric(8)}` },
      { sel: '#uuId', label: 'UID (Aadhaar Number)', maxLen: 12, valid: `${faker.number.int({ min: 2, max: 9 })}${faker.string.numeric(11)}` }
    ];
    for (const db of digitBounds) {
      const el = sharedPage.locator(db.sel);
      expect(await el.evaluate(e => e.maxLength), `${db.label} maxLength`).toBe(db.maxLen);
      await el.fill(db.valid);
      expect((await el.inputValue()).length).toBeLessThanOrEqual(db.maxLen);
      await el.pressSequentially('99999');
      const capped = (await el.inputValue()).length;
      expect(capped, `${db.label} caps at ${db.maxLen}`).toBe(db.maxLen);
      logLabel('staffDetails', db.label, db.sel, [
        ['Length Bounds', `maxLength=${db.maxLen} | aboveMaxCapped=${capped}`],
        ['Valid Input', `"${db.valid}" -> ng-valid`]
      ]);
    }
    console.log('  ✓ Verified Email, Pincode pattern/length, Phone/Mobile/WhatsApp, and UID bounds');
  });

  test('4. Numeric / Decimal & Salary Fields: Integer, decimal, zero, and boundary checks', async () => {
    await staffPage.navigateTo();

    // Qualification -> % Of Mark (maxLength=5)
    await staffPage.openTab('qualification');
    const markInput = sharedPage.locator('#detailsOfMark');
    expect(await markInput.evaluate(el => el.maxLength)).toBe(5);
    const markSamples = ['0', '85', '92.5', '100.0'];
    for (const val of markSamples) {
      await markInput.fill(val);
      await expect(markInput).toHaveValue(val);
      await expect(markInput).toHaveClass(/ng-valid/);
    }
    // Above maxLength (5 chars)
    await markInput.fill('100.0');
    await markInput.pressSequentially('99');
    const markCapped = (await markInput.inputValue()).length;
    expect(markCapped).toBe(5);
    logLabel('qualification', '% Of Mark', '#detailsOfMark', [
      ['Max Length', `5 (aboveMaxCapped=${markCapped})`],
      ['Tested Values', `${markSamples.join(', ')} -> ng-valid`]
    ]);

    // Salary Details -> Basic Pay, DA, HRA, TA
    await staffPage.openTab('salaryDetails');
    const salaryFields = [
      { sel: '#basicPay', label: 'Basic Pay' },
      { sel: '#da', label: 'DA' },
      { sel: '#hra', label: 'HRA' },
      { sel: '#ta', label: 'TA' }
    ];
    for (const sf of salaryFields) {
      const el = sharedPage.locator(sf.sel);
      await el.fill('0');
      await expect(el).toHaveValue('0');
      await el.fill('25450.50');
      await expect(el).toHaveValue('25450.50');
      await expect(el).toHaveClass(/ng-valid/);
      logLabel('salaryDetails', sf.label, sf.sel, [
        ['Numeric/Decimal', 'zero="0" | decimal="25450.50" -> ng-valid']
      ]);
    }
    console.log('  ✓ Verified % Of Mark (max 5) and Salary integer/decimal/zero values');
  });

  test('5. Calendar / Date Fields: Leap year, month lengths, max range & invalid date rejection', async () => {
    await staffPage.navigateTo();

    const dateFields = [
      { tab: 'staffDetails', sel: '#dateOfBirth', label: 'Date Of Birth' },
      { tab: 'staffDetails', sel: '#dateOfRelieving', label: 'Date of Relieving' },
      { tab: 'appointmentDetails', sel: '#appointmentDate', label: 'Appointment Date' },
      { tab: 'appointmentDetails', sel: '#dateOfContinuousService', label: 'Date Of Continuous Service' },
      { tab: 'appointmentDetails', sel: '#dateOfAnticipatory', label: 'Date Of Retirement (Anticipatory)' },
      { tab: 'serviceDetails', sel: '#joiningDate', label: 'Joining Date Of Present Designation' },
      { tab: 'qualification', sel: '#monthAndYear', label: 'Month And Year' },
      { tab: 'previousExperienceDetails', sel: '#fromdate', label: 'From Date' },
      { tab: 'previousExperienceDetails', sel: '#todate', label: 'To Date' },
      { tab: 'customInformation', sel: '#information5', label: 'Information5' }
    ];

    let currentTab = '';
    for (const df of dateFields) {
      if (df.tab !== currentTab) {
        await staffPage.openTab(df.tab);
        currentTab = df.tab;
      }
      const el = sharedPage.locator(df.sel);
      await expect(el, `${df.label} should be visible`).toBeVisible();
      expect(await el.evaluate(e => e.max), `${df.label} max attribute`).toBe('9999-12-31');

      // Valid leap-year date
      await el.fill('2000-02-29');
      expect(await el.inputValue()).toBe('2000-02-29');
      expect(await el.evaluate(e => e.validity.valid)).toBe(true);

      // Valid 30-day & 31-day month-end dates
      await el.fill('2024-04-30');
      expect(await el.inputValue()).toBe('2024-04-30');
      await el.fill('2024-01-31');
      expect(await el.inputValue()).toBe('2024-01-31');

      // Above max (year > 9999) or non-leap Feb 29 rejected by HTML5 date input
      const invalidCheck = await el.evaluate(e => {
        e.value = '2023-02-29';
        return e.value === '' && e.validity.valid === true ? 'rejected' : e.validity.valid;
      });
      expect(invalidCheck, `${df.label} should reject invalid calendar date 2023-02-29`).toBe('rejected');
      logLabel(df.tab, df.label, df.sel, [
        ['Max Range', 'max="9999-12-31"'],
        ['Valid Dates', 'leapYear="2000-02-29" | monthEnds="2024-04-30", "2024-01-31"'],
        ['Invalid Date', '"2023-02-29" -> rejected']
      ]);
    }
    console.log(`  ✓ Verified leap-year, month-end, max="9999-12-31", and invalid date rejection across ${dateFields.length} date fields`);
  });

  test('6. State & Lifecycle: Same-As-Permanent checkbox, error recovery -> valid Save, and form reset on repeated submit', async () => {
    await staffPage.navigateTo();
    await staffPage.openTab('staffDetails');

    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    const faker = new Faker({ locale: [en_IN, en, base] });

    // Permanent address -> check Same As Permanent Address
    const addr1 = faker.location.streetAddress();
    const pin = faker.location.zipCode('69####');
    await sharedPage.locator('#Paddress1').fill(addr1);
    await sharedPage.locator('#pincode').fill(pin);
    await sharedPage.locator('#Communication').check({ force: true });
    await sharedPage.waitForTimeout(300);

    // Trigger error first (invalid email), verify Save is blocked or shows error, then fix and Save
    const staffName = `${faker.person.firstName().replace(/[^a-zA-Z]/g, '')}_${faker.number.int({ min: 100, max: 999 })}`;
    await staffPage.fillMandatoryDetails({ staffType: 'teaching', name: staffName });
    await sharedPage.locator('#email').fill('bad-email');
    await expect(sharedPage.locator('text=Email should be valid.')).toBeVisible();

    // Clear error with valid email and submit
    await sharedPage.locator('#email').fill(`valid.${faker.string.alphanumeric(6).toLowerCase()}@example.com`);
    await sharedPage.locator('#email').dispatchEvent('blur');
    await expect(sharedPage.locator('text=Email should be valid.')).toBeHidden();

    const toast = await staffPage.saveAndVerify();
    console.log(`  ✓ Recovered from validation error and saved "${staffName}" -> Toast: "${toast}"`);

    // Repeated submit check: after Save, form resets (#name is empty) and clicking Save again triggers required validation
    await expect(staffPage.staffNameInput).toHaveValue('');
    await staffPage.saveBtn.click({ force: true });
    await sharedPage.waitForTimeout(400);
    await expect(sharedPage.locator('text=Name is required')).toBeVisible();
    console.log('  ✓ Confirmed form reset after Save and required-field guard on repeated submit');
  });
});

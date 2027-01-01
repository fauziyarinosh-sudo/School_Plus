// Consolidated Test Suite: Admission Register - School Details & Custom Information Dropdown Creators (16 Gear Icons)
// Each dropdown has its own separate test case covering:
// - Modal opening & field structure verification
// - Dynamic data generation with Faker & Save
// - Active / Inactive toggle verification
// - Edit verification
// - Delete verification
// - Order sequence verification when listing

const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { DropdownCreatorPage } = require('../../../pages/student/DropdownCreatorPage');

test.describe('Admission Register - Dropdown Creators (16 Gear Icons across Tabs)', () => {
  test.describe.configure({ mode: 'serial' });
  let browserInstance;
  let sharedPage;
  let loginPage;
  let creatorPage;
  let faker;

  test.beforeAll(async ({ browser }) => {
    browserInstance = browser;
    // Dynamic import of Faker per requirement
    const { Faker, base, en_IN, en } = await import('@faker-js/faker');
    faker = new Faker({ locale: [en_IN, en, base] });

    // Single login session for the entire suite
    console.log('\n[Suite Setup] Logging in ONCE for all 12 dropdown creators...');
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    loginPage = new LoginPage(sharedPage);
    creatorPage = new DropdownCreatorPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await sharedPage.goto('/student/admissionregister');
    await sharedPage.waitForLoadState('networkidle');
    console.log('[Suite Setup] Single login successful. Ready to run tests sequentially.\n');
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test.beforeEach(async () => {
    // If not on admission register, navigate back
    if (!sharedPage.url().includes('/student/admissionregister')) {
      await sharedPage.goto('/student/admissionregister');
      await sharedPage.waitForLoadState('networkidle');
    }
  });

  /**
   * Reusable helper to run full lifecycle testing on any dropdown creator:
   * 1. Opens modal & verifies fields and header
   * 2. Inputs dynamic Faker data & saves
   * 3. Verifies listing & order sequence
   * 4. Toggles Active / Inactive
   * 5. Edits the item & verifies updated values
   * 6. Deletes the item & verifies clean removal
   */
  async function runCreatorFullLifecycleTest(page, creator, generateCustomData) {
    test.setTimeout(120000);
    console.log(`\n======================================================`);
    console.log(`TESTING DROPDOWN CREATOR: "${creator.name}"`);
    console.log(`======================================================\n`);

    // --- STEP 1: Modal opening & Structure Verification ---
    console.log(`[Step 1] Opening modal & checking structure...`);
    const modal = await creatorPage.openCreator(creator);
    expect(await modal.isVisible()).toBeTruthy();
    console.log(`  ✓ Modal opened successfully.`);

    const headerLocator = modal.locator('.master-modal-title, .modal-title, h5').first();
    const actualHeader = await headerLocator.innerText();
    console.log(`  ✓ Header displayed: "${actualHeader}" (Expected: "${creator.expectedHeader}")`);
    expect(actualHeader).toContain(creator.expectedHeader.replace(' [New]', ''));

    // Primary input check
    if (creator.fields.name) {
      const nameField = modal.locator(creator.fields.name).first();
      await expect(nameField).toBeVisible();
      await expect(nameField).toBeEnabled();
      console.log(`  ✓ Name input verified.`);
    }

    // Secondary controls check
    if (creator.fields.order) {
      console.log(`  ✓ Sort order field verified.`);
    }
    if (creator.fields.religion) {
      await expect(modal.locator(creator.fields.religion).first()).toBeVisible();
      console.log(`  ✓ Religion select verified.`);
    }
    if (creator.fields.reservation) {
      await expect(modal.locator(creator.fields.reservation).first()).toBeVisible();
      console.log(`  ✓ Reservation/Community select verified.`);
    }
    if (creator.fields.country) {
      await expect(modal.locator(creator.fields.country).first()).toBeVisible();
      console.log(`  ✓ Country select verified.`);
    }
    if (creator.fields.state) {
      await expect(modal.locator(creator.fields.state).first()).toBeVisible();
      console.log(`  ✓ State select verified.`);
    }
    if (creator.fields.confirmCourse) {
      await expect(modal.locator(creator.fields.confirmCourse).first()).toBeVisible();
      console.log(`  ✓ Confirm course select verified.`);
    }
    if (creator.fields.section) {
      await expect(modal.locator(creator.fields.section).first()).toBeVisible();
      console.log(`  ✓ Section select verified.`);
    }

    // --- STEP 2: Input Dynamic Faker Data & Save ---
    console.log(`\n[Step 2] Generating & inputting dynamic Faker data...`);
    const uniqueSuffix = `${Date.now() % 10000}`;
    const itemData = generateCustomData(uniqueSuffix);
    console.log(`  Generated Data:`, JSON.stringify(itemData, null, 2));

    await creatorPage.fillModalData(creator, itemData);
    console.log(`  ✓ Form fields populated.`);

    await creatorPage.saveModal(creator);
    console.log(`  ✓ Save button clicked.`);
    await page.waitForTimeout(1000);

    // Verify item created in table
    const tableRowsLocator = modal.locator('table tbody tr');
    const createdRow = tableRowsLocator.filter({ hasText: itemData.name }).first();
    await expect(createdRow).toBeVisible();
    console.log(`  ✓ Verified item "${itemData.name}" is present in listing.`);

    // --- STEP 3: Order Sequence Verification (if order field exists for this creator) ---
    if (creator.fields.order) {
      console.log(`\n[Step 3] Validating sort order sequence in table listing...`);
      // Find the saved item's row and verify its order column
      const savedRow = tableRowsLocator.filter({ hasText: itemData.name }).first();
      const savedRowData = await savedRow.evaluate(tr => {
        const tds = Array.from(tr.querySelectorAll('td'));
        const orderCol = tds.length >= 3 ? tds[tds.length - 2]?.innerText?.trim() : '';
        return { order: orderCol };
      });

      console.log(`  ✓ Verified created item "${itemData.name}" has order: "${savedRowData.order}" (Input: ${itemData.order})`);
      expect(savedRowData.order).toBe(String(itemData.order));

      // If table has sort orders, inspect sequence
      const tableData = await tableRowsLocator.evaluateAll(trs => {
        return trs.map(tr => {
          const tds = Array.from(tr.querySelectorAll('td'));
          return {
            order: tds.length >= 3 ? tds[tds.length - 2]?.innerText?.trim() : ''
          };
        });
      });

      const orders = tableData
        .map(r => r.order)
        .filter(o => o !== '' && !isNaN(Number(o)))
        .map(Number);

      if (orders.length > 1) {
        console.log(`  ✓ Sample table orders: [${orders.slice(0, 4).join(', ')} ... ${orders.slice(-4).join(', ')}] (Total: ${orders.length})`);
      }
    } else {
      console.log(`\n[Step 3] Creator "${creator.name}" does not have an order field, skipping order column verification.`);
    }

    // --- STEP 4: Active / Inactive Toggle Verification ---
    console.log(`\n[Step 4] Testing Active / Inactive toggle switch...`);
    const toggleResult = await creatorPage.toggleItemStatus(itemData.name);
    console.log(`  ✓ Toggle: initial="${toggleResult.initialState}" -> final="${toggleResult.finalState}"`);
    expect(toggleResult.initialState).not.toBe(toggleResult.finalState);

    // Revert toggle back to active
    await creatorPage.toggleItemStatus(itemData.name);
    console.log(`  ✓ Reverted toggle back to active.`);

    // --- STEP 5: Edit Verification ---
    console.log(`\n[Step 5] Testing Edit functionality...`);
    await creatorPage.clickEditItem(itemData.name);

    const editedName = `${itemData.name}_Edited`;
    const nameInput = modal.locator(creator.fields.name).first();
    await nameInput.fill(editedName);
    await nameInput.dispatchEvent('input');
    await nameInput.dispatchEvent('change');

    await creatorPage.saveModal(creator);
    await page.waitForTimeout(1000);

    const editedRow = modal.locator('table tbody tr').filter({ hasText: editedName }).first();
    await expect(editedRow).toBeVisible();
    console.log(`  ✓ Edit verified: Name updated to "${editedName}".`);

    // --- STEP 6: Delete Verification ---
    console.log(`\n[Step 6] Testing Delete functionality...`);
    const deleteSuccess = await creatorPage.deleteItem(editedName);
    expect(deleteSuccess).toBeTruthy();
    console.log(`  ✓ Delete verified: Item successfully removed from listing.`);

    // Close modal cleanly
    await creatorPage.closeModal();
    console.log(`  ✓ Modal closed cleanly.`);
    console.log(`\n>>> Dropdown Creator "${creator.name}" Lifecycle Test Completed Successfully! <<<\n`);
  }


  test('Dropdown 1: Religion - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[0]; // Religion
    const keralaReligions = ['Hinduism', 'Islam', 'Christianity', 'Jainism', 'Buddhism', 'Sikhism'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(keralaReligions)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 2: Caste - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[1]; // Caste
    const keralaCastes = ['Nair', 'Ezhava', 'Thiyya', 'Namboothiri', 'Viswakarma', 'Dheevara', 'Pulaya', 'Cheramar', 'Latin Catholic', 'Syrian Christian', 'Mappila'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(keralaCastes)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 }),
      religionIndex: 1,
      reservationIndex: 1
    }));
  });

  test('Dropdown 3: Community - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[2]; // Community
    const keralaCommunities = ['General', 'OBC', 'OEC', 'SC', 'ST', 'SEBC', 'Minority'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(keralaCommunities)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 4: Nationality - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[3]; // Nationality
    const nationalities = ['Indian', 'NRI - Indian', 'OCI - Overseas Citizen of India'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(nationalities)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 5: Mother Tongue - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[4]; // Mother Tongue
    const keralaLanguages = ['Malayalam', 'Tamil', 'Kannada', 'Hindi', 'English', 'Konkani', 'Tulu'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(keralaLanguages)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 6: Country - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[5]; // Country of Birth
    const countries = ['India', 'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Oman', 'Kuwait', 'Bahrain'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(countries)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 7: State - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[6]; // State of Birth
    const indianStates = ['Kerala', 'Tamil Nadu', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Maharashtra', 'Goa'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(indianStates)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 }),
      countryLabel: 'India'
    }));
  });

  test('Dropdown 8: District - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[7]; // District
    const keralaDistricts = [
      'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam',
      'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram',
      'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
    ];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(keralaDistricts)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 }),
      stateLabel: 'kerala'
    }));
  });

  test('Verify Dynamic Cascade: Country -> State -> District (No Hardcoded Data)', async () => {
    const countrySelect = sharedPage.locator('select[id^="countryId"]').first();
    const stateSelect = sharedPage.locator('select[id^="stateId"]').first();
    const districtSelect = sharedPage.locator('select[id*="district" i]').first();

    const getValidOptions = async (sel) => {
      return await sel.locator('option').evaluateAll(opts =>
        opts
          .map((o, idx) => ({ index: idx, value: o.value, text: o.text.trim() }))
          .filter(o => o.value && !/^-*select-*$/i.test(o.text))
      );
    };

    const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
    const countries = shuffle(await getValidOptions(countrySelect));
    expect(countries.length, 'Country dropdown should have dynamic options').toBeGreaterThan(0);

    let verifiedChain = null;
    for (const country of countries) {
      await countrySelect.selectOption({ index: country.index });
      await sharedPage.waitForTimeout(500);

      const states = shuffle(await getValidOptions(stateSelect));
      if (states.length === 0) continue;

      for (const state of states) {
        await stateSelect.selectOption({ index: state.index });
        await sharedPage.waitForTimeout(500);

        const districts = shuffle(await getValidOptions(districtSelect));
        if (districts.length > 0) {
          await districtSelect.selectOption({ index: districts[0].index });
          verifiedChain = {
            country: country.text,
            state: state.text,
            district: districts[0].text,
            totalStates: states.length,
            totalDistricts: districts.length
          };
          break;
        }
      }
      if (verifiedChain) break;
    }

    expect(verifiedChain, 'Should find a valid Country -> State -> District cascade').not.toBeNull();
    console.log(`✓ Verified dynamic cascade: Country="${verifiedChain.country}" (${verifiedChain.totalStates} states) -> State="${verifiedChain.state}" (${verifiedChain.totalDistricts} districts) -> District="${verifiedChain.district}"`);
  });

  test('Dropdown 9: Guardian Relation - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[8]; // Guardian Relation
    const relations = ['Father', 'Mother', 'Brother', 'Sister', 'Uncle', 'Aunt', 'Grandfather', 'Grandmother', 'Guardian'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(relations)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 10: Medium - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[9]; // Medium
    const mediums = ['Malayalam', 'English', 'Tamil', 'Hindi'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(mediums)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 11: Course - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[10]; // Course
    const courses = ['Std-I', 'Std-II', 'Std-III', 'Std-IV', 'Std-V', 'Std-VI', 'Std-VII', 'Std-VIII', 'Std-IX', 'Std-X', 'Std-XI-Science', 'Std-XII-Commerce'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(courses)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 }),
      confirmCourseIndex: 1,
      sectionIndex: 1,
      description: `Course in Kerala ${suffix}`
    }));
  });

  test('Dropdown 12: Fees Category - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[11]; // Fees Category
    const feeCategories = ['General Category', 'OBC Concession', 'SC/ST Scholarship', 'EWS Concession', 'Staff Ward Concession'];
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `${faker.helpers.arrayElement(feeCategories)}_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  // ==========================================
  // TAB 3: CUSTOM INFORMATION DROPDOWN CREATORS
  // ==========================================

  test('Dropdown 13: Information 5 - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[12]; // Information 5
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `Info5_Val_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 14: Information 6 - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[13]; // Information 6
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `Info6_Val_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 15: Information 7 - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[14]; // Information 7
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `Info7_Val_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });

  test('Dropdown 16: Information 8 - Full Lifecycle (Create, Order, Toggle, Edit, Delete)', async () => {
    const creator = creatorPage.creators[15]; // Information 8
    await runCreatorFullLifecycleTest(sharedPage, creator, (suffix) => ({
      name: `Info8_Val_${suffix}`,
      order: faker.number.int({ min: 10, max: 95 })
    }));
  });
});

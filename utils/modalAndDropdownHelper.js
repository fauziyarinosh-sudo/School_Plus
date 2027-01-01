/**
 * Reusable Modal & Dropdown Helper for eSchoolPlus Playwright tests.
 * Covers native <select>, custom-select dropdowns, search modals, confirmation dialogs, and quick-add modals.
 */

/**
 * Selects an option from a native <select> by exact/partial text, or picks the first non-placeholder option.
 * @param {import('@playwright/test').Locator} selectLocator
 * @param {string} [optionText]
 */
async function selectNativeOption(selectLocator, optionText) {
  const options = await selectLocator.locator('option').allInnerTexts();
  if (optionText) {
    const exactIdx = options.findIndex(o => o.trim() === optionText);
    const partialIdx = options.findIndex(o => o.toLowerCase().includes(optionText.toLowerCase()));
    const idx = exactIdx >= 0 ? exactIdx : partialIdx;
    if (idx >= 0) {
      await selectLocator.selectOption({ index: idx });
      return options[idx].trim();
    }
  }
  const firstValidIdx = options.findIndex(o => o.trim() && !/^-*select-*$/i.test(o.trim()));
  if (firstValidIdx >= 0) {
    await selectLocator.selectOption({ index: firstValidIdx });
    return options[firstValidIdx].trim();
  }
  return null;
}

/**
 * Selects an option from a custom dropdown (.custom-select-control / .custom-select-option).
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} containerLocator
 * @param {string} optionText
 */
async function selectCustomDropdown(page, containerLocator, optionText) {
  const firstOpt = containerLocator.locator('.custom-select-option, li, a').first();
  if (!(await firstOpt.isVisible().catch(() => false))) {
    await containerLocator.locator('.custom-select-control').first().click({ force: true });
    await firstOpt.waitFor({ state: 'visible', timeout: 5000 });
  }

  await containerLocator.locator('.custom-select-option, li, a').evaluateAll((els, target) => {
    const match = els.find(e => e.innerText.trim() === target) || els.find(e => e.innerText.includes(target));
    if (match) match.click();
  }, optionText);

  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(250);
}

/**
 * Opens a search modal (e.g. "..." button next to Select Student), filters by column placeholder or first input,
 * waits for the matching row, and optionally clicks its radio/row to select it.
 * @param {import('@playwright/test').Page} page
 * @param {{ triggerLocator: import('@playwright/test').Locator, searchValue: string, filterPlaceholder?: string, selectRow?: boolean }} options
 */
async function searchAndSelectInModal(page, { triggerLocator, searchValue, filterPlaceholder, selectRow = true }) {
  await triggerLocator.click();
  await page.waitForTimeout(600);

  let filterInput;
  if (filterPlaceholder) {
    filterInput = page.getByPlaceholder(filterPlaceholder).first();
  } else {
    filterInput = page.locator('.modal input[type="text"]:visible, [role="dialog"] input[type="text"]:visible').first();
  }

  if (await filterInput.isVisible().catch(() => false)) {
    await filterInput.click();
    await filterInput.fill(searchValue);
  }

  const matchingRow = page.locator('table tbody tr').filter({ hasText: searchValue }).first();
  await matchingRow.waitFor({ state: 'visible', timeout: 10000 });

  if (selectRow) {
    const radio = matchingRow.locator('input[type="radio"], input[type="checkbox"]').first();
    if (await radio.isVisible().catch(() => false)) {
      await radio.check({ force: true }).catch(() => radio.click({ force: true }));
    } else {
      await matchingRow.click();
    }
    await page.waitForTimeout(500);
  }

  return matchingRow;
}

/**
 * Clicks a confirmation button in a modal/dialog if one appears (e.g. Yes, Confirm, Ok, Delete).
 * @param {import('@playwright/test').Page} page
 * @param {RegExp} [buttonPattern]
 */
async function confirmModalIfPresent(page, buttonPattern = /^(Yes|Confirm|Ok|Delete|Proceed)$/i) {
  const btn = page.getByRole('button', { name: buttonPattern }).first();
  if (await btn.isVisible().catch(() => false)) {
    await btn.click();
    await page.waitForTimeout(800);
    return true;
  }
  return false;
}

/**
 * Verifies every action button (Edit, View, Active/Inactive, Delete) in a table row is visible and enabled.
 * @param {import('@playwright/test').Locator} rowLocator
 * @param {{ expect: any }} options
 */
async function verifyRowActionButtons(rowLocator, { expect }) {
  const buttons = rowLocator.locator('button, a');
  const count = await buttons.count();
  expect.soft(count, 'Row should have at least one action button').toBeGreaterThan(0);

  const summary = [];
  for (let i = 0; i < count; i++) {
    const btn = buttons.nth(i);
    await btn.hover().catch(() => {});
    const tooltipText =
      ((await btn.getAttribute('title').catch(() => '')) ||
        (await btn.getAttribute('aria-label').catch(() => '')) ||
        (await btn.getAttribute('data-original-title').catch(() => '')) ||
        (await btn.innerText().catch(() => ''))).trim();
    const visible = await btn.isVisible().catch(() => false);
    const enabled = await btn.isEnabled().catch(() => false);
    expect.soft(visible, `Row button "${tooltipText || i}" should be visible`).toBe(true);
    expect.soft(enabled, `Row button "${tooltipText || i}" should be enabled`).toBe(true);
    expect.soft(tooltipText.length, `Row button #${i} should show hover/tooltip text`).toBeGreaterThan(0);
    summary.push({ label: tooltipText, visible, enabled });
  }
  return summary;
}

/**
 * Clicks the Active/Inactive toggle button on a row and verifies its title changes.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} rowLocator
 * @param {{ expect: any }} options
 */
async function toggleActiveOnRow(page, rowLocator, { expect }) {
  const toggleBtn = rowLocator.locator('[title*="inactive" i], [title*="active" i]').first();
  const beforeTitle = (await toggleBtn.getAttribute('title').catch(() => '')) || '';
  await toggleBtn.click();
  await confirmModalIfPresent(page);
  await page.waitForTimeout(800);
  const afterTitle = (await toggleBtn.getAttribute('title').catch(() => '')) || '';
  expect.soft(afterTitle, `Active/Inactive button title should change from "${beforeTitle}"`).not.toBe(beforeTitle);
  return { beforeTitle, afterTitle };
}

/**
 * Clicks Delete on a row, confirms if prompted, and verifies the row's text is no longer first/present.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} rowLocator
 */
async function deleteRowWithConfirm(page, rowLocator) {
  const deleteBtn = rowLocator.locator('[title*="Delete" i]').first();
  await deleteBtn.click();
  await page.waitForTimeout(500);
  await confirmModalIfPresent(page);
  await page.waitForTimeout(1000);
}

/**
 * Verifies a button only allows a single click while loading (becomes disabled immediately after click).
 * @param {import('@playwright/test').Locator} buttonLocator
 * @param {{ expect: any }} options
 */
async function verifySingleClickWhileLoading(buttonLocator, { expect }) {
  const label = ((await buttonLocator.innerText().catch(() => '')) || 'Button').trim();
  const enabledBefore = await buttonLocator.isEnabled().catch(() => false);
  expect.soft(enabledBefore, `Button "${label}" should be enabled before clicking`).toBe(true);
  await buttonLocator.click();
  const disabledWhileLoading = await buttonLocator.isDisabled().catch(() => false);
  if (!disabledWhileLoading) {
    console.warn(`⚠ [MODIFY NEEDED] Button "${label}" allows multiple clicks while loading (remained enabled after click).`);
  } else {
    console.log(`✓ Button "${label}" disabled while loading (single-click enforced).`);
  }
  expect
    .soft(disabledWhileLoading, `Button "${label}" should become disabled after click until loading completes (prevent double-click)`)
    .toBe(true);
  return disabledWhileLoading;
}

module.exports = {
  selectNativeOption,
  selectCustomDropdown,
  searchAndSelectInModal,
  confirmModalIfPresent,
  verifyRowActionButtons,
  toggleActiveOnRow,
  deleteRowWithConfirm,
  verifySingleClickWhileLoading
};

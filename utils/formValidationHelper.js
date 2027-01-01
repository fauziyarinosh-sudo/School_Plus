/**
 * Reusable Form Validation Helper for eSchoolPlus Playwright tests.
 * Reference this in any spec file to standardize mandatory-field, reset, and boundary checks.
 */

/**
 * Clicks Save on an empty form and verifies every `*`-labeled mandatory field is marked `.ng-invalid`.
 * @param {import('@playwright/test').Page} page
 * @param {{ saveButton: import('@playwright/test').Locator, expect: any }} options
 */
async function validateMandatoryFields(page, { saveButton, expect }) {
  await saveButton.click();
  await page.waitForTimeout(400);

  const mandatoryResults = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('label')].filter(
      l => l.offsetParent !== null && l.innerText.includes('*')
    );
    return labels.map(l => {
      const container = l.closest('div');
      const ctrl =
        (l.htmlFor ? document.getElementById(l.htmlFor) : null) ||
        container?.querySelector('input, select, textarea');
      return {
        label: l.innerText.trim(),
        id: ctrl?.id || '(no-id)',
        found: Boolean(ctrl) && !ctrl.disabled,
        isInvalid: ctrl ? ctrl.classList.contains('ng-invalid') || /is required|required/i.test(container?.innerText || '') : false
      };
    });
  });

  for (const m of mandatoryResults) {
    if (m.found) {
      expect
        .soft(
          m.isInvalid,
          `Mandatory field "${m.label}" (#${m.id}) did not show a required validation error when clicking Save on an empty form.`
        )
        .toBe(true);
    }
  }

  return mandatoryResults;
}

/**
 * Fills given inputs, clicks Reset, and verifies all of them are cleared.
 * @param {import('@playwright/test').Page} page
 * @param {{ resetButton: import('@playwright/test').Locator, inputs: Array<{ locator: import('@playwright/test').Locator, value: string }>, expect: any }} options
 */
async function validateResetClearsInputs(page, { resetButton, inputs, expect }) {
  for (const item of inputs) {
    await item.locator.fill(item.value);
  }
  await resetButton.click();
  await page.waitForTimeout(300);

  for (const item of inputs) {
    await expect.soft(item.locator).toHaveValue('');
  }
}

/**
 * Tests format/boundary inputs (e.g. short pincode, letters in mobile, future DOB, numeric name)
 * and asserts each invalid input is marked `.ng-invalid`.
 * @param {import('@playwright/test').Page} page
 * @param {Array<{ locator: import('@playwright/test').Locator, label: string, value: string }>} checks
 * @param {{ expect: any }} options
 */
async function checkFieldBoundaries(page, checks, { expect }) {
  for (const c of checks) {
    await c.locator.fill(c.value);
    await c.locator.blur();
    await page.waitForTimeout(150);
    const isInvalid = await c.locator.evaluate(el => el.classList.contains('ng-invalid'));
    expect
      .soft(isInvalid, `Invalid input "${c.label}" was accepted by the form instead of showing a validation error.`)
      .toBe(true);
  }
}

/**
 * Verifies that `To Date` earlier than `From Date` is rejected as invalid.
 * @param {import('@playwright/test').Page} page
 * @param {{ fromInput: import('@playwright/test').Locator, toInput: import('@playwright/test').Locator, fromDate: string, invalidToDate: string, expect: any }} options
 */
async function validateDateRange(page, { fromInput, toInput, fromDate, invalidToDate, expect }) {
  await fromInput.fill(fromDate);
  await toInput.fill(invalidToDate);
  await toInput.blur();
  await page.waitForTimeout(200);
  const isInvalid = await toInput.evaluate(el => el.classList.contains('ng-invalid'));
  expect
    .soft(isInvalid, `End/To Date (${invalidToDate}) earlier than Start/From Date (${fromDate}) was accepted without validation.`)
    .toBe(true);
}

/**
 * Checks that no visible form controls share a duplicate `id` attribute.
 * @param {import('@playwright/test').Page} page
 * @param {{ expect: any }} options
 */
async function validateNoDuplicateIds(page, { expect }) {
  const duplicates = await page.evaluate(() => {
    const counts = {};
    for (const el of document.querySelectorAll('input[id], select[id], textarea[id]')) {
      if (el.offsetParent === null || !el.id) continue;
      counts[el.id] = (counts[el.id] || 0) + 1;
    }
    return Object.entries(counts).filter(([, c]) => c > 1).map(([id, c]) => `${id} (${c}x)`);
  });
  expect.soft(duplicates, `Duplicate element IDs found: ${duplicates.join(', ')}`).toEqual([]);
}

module.exports = {
  validateMandatoryFields,
  validateResetClearsInputs,
  checkFieldBoundaries,
  validateDateRange,
  validateNoDuplicateIds
};

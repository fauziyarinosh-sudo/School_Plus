const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { PresentDetailsPage } = require('../../../pages/student/presentDetails/PresentDetailsPage');
const { selectNativeOption } = require('../../../utils/modalAndDropdownHelper');

test.describe('Student Module - Present Details Dropdowns', () => {
  let sharedPage;
  let presentDetailsPage;

  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext();
    sharedPage = await context.newPage();
    const loginPage = new LoginPage(sharedPage);
    presentDetailsPage = new PresentDetailsPage(sharedPage);

    await loginPage.navigateTo();
    await loginPage.login();
    await sharedPage.goto('/student/presentdetails', { waitUntil: 'networkidle' });
    await sharedPage.waitForTimeout(1000);
  });

  test.afterAll(async () => {
    if (sharedPage) {
      await sharedPage.close().catch(() => {});
    }
  });

  test('Verify All Visible Dropdowns on Present Details', async () => {
    const selects = sharedPage.locator('select:visible');
    const count = await selects.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const selected = await selectNativeOption(selects.nth(i));
      console.log(`✓ Dropdown #${i + 1} selected: "${selected}"`);
    }
  });
});

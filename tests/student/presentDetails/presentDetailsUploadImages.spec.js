const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../../pages/LoginPage');
const { PresentDetailsPage } = require('../../../pages/student/presentDetails/PresentDetailsPage');

test.describe('Student Module - Present Details Upload Images', () => {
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

  test('Verify Upload Image Tab Inputs on Present Details', async () => {
    const uploadTab = sharedPage.getByText(/Upload Image/i).first();
    if (await uploadTab.isVisible().catch(() => false)) {
      await uploadTab.click();
      await sharedPage.waitForTimeout(800);
    }

    const fileInputs = sharedPage.locator('input[type="file"]');
    const count = await fileInputs.count();
    expect(count).toBeGreaterThan(0);

    const payload = presentDetailsPage.getRandomImagePayload();
    await fileInputs.first().setInputFiles(payload);
    console.log(`✓ Uploaded image payload to first file input on Upload Image tab.`);
  });
});

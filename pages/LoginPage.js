// Reusable login helper for eSchoolPlus system admin portal
const config = require('../config/env.config');

class LoginPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  /**
   * Navigate to login page
   * @param {string} [url]
   */
  async navigateTo(url = config.loginUrl) {
    await this.page.goto(url);
  }

  /**
   * Performs login
   * @param {string} [username]
   * @param {string} [password]
   */
  async login(username = config.credentials.username, password = config.credentials.password) {
    // Fill credentials (handling standard login inputs)
    const userInput = this.page.locator('input[type="email"], input[name*="user" i], input[name*="email" i], input[placeholder*="user" i], input[placeholder*="email" i]').first();
    const passInput = this.page.locator('input[type="password"]').first();
    const submitBtn = this.page.locator('button[type="submit"], input[type="submit"], button:has-text("Login"), button:has-text("Sign in")').first();

    await userInput.waitFor({ state: 'visible' });
    await userInput.fill(username);
    await passInput.fill(password);
    await submitBtn.click();
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = { LoginPage };

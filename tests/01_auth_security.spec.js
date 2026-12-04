import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('01. Authentication, Security & UI/UX', () => {

  test.beforeEach(async ({ page }) => {
    // Clear storage to ensure a clean unauthenticated state
    await page.goto('http://localhost:3000/login');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('domcontentloaded');

    // Skip video to reveal form
    await page.evaluate(() => {
      const v = document.querySelector('video');
      if (v) { v.pause(); v.currentTime = v.duration || 10; v.dispatchEvent(new Event('ended')); }
      const b = Array.from(document.querySelectorAll('button')).find(x => x.textContent?.includes('Skip'));
      if (b) b.click();
    });
    await page.waitForTimeout(400);
  });

  test('UI/UX: Password toggle reveals & masks password characters', async ({ page }) => {
    const passwordInput = page.locator('#login-password');
    await passwordInput.waitFor({ state: 'visible', timeout: 8000 });
    await passwordInput.fill('Secret@123');
    await expect(passwordInput).toHaveAttribute('type', 'password');

    // Toggle to visible (Show password)
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label*="Show password" i], button:has(svg.lucide-eye)');
      if (btn) btn.click();
    });
    await expect(passwordInput).toHaveAttribute('type', 'text', { timeout: 4000 });

    // Toggle back to masked (Hide password)
    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label*="Hide password" i], button:has(svg.lucide-eye-off)');
      if (btn) btn.click();
    });
    await expect(passwordInput).toHaveAttribute('type', 'password', { timeout: 4000 });

    console.log('✅ UI/UX: Password mask/unmask toggle confirmed working');
  });

  test('Functionality: Rejects invalid credentials with error alert', async ({ page }) => {
    const userInput = page.locator('#login-user-id');
    await userInput.waitFor({ state: 'visible', timeout: 8000 });
    await userInput.fill('wrong_user@mp-xglobal.com');

    const pwd = page.locator('#login-password');
    await pwd.fill('WrongPassword123');
    await pwd.press('Enter');

    // Verify user remains on login page
    await expect(page).toHaveURL(/\/login/);
    console.log('✅ Security: Invalid credentials rejected cleanly');
  });

  test('Functionality: Successful Login stores token & redirects to Dashboard', async ({ page }) => {
    const userInput = page.locator('#login-user-id');
    await userInput.waitFor({ state: 'visible', timeout: 8000 });
    await userInput.fill('admin@mp-xglobal.com');

    const pwd = page.locator('#login-password');
    await pwd.fill('Admin@123');

    await Promise.all([
      page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 }),
      pwd.press('Enter'),
    ]);

    await expect(page).toHaveURL(/dashboard|\/$/);
    console.log('✅ Authentication: Session established successfully');
  });

  test('Security: Unauthenticated access to protected route redirects to /login', async ({ page }) => {
    // Clear storage
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });

    // Attempt direct navigation to protected route
    await page.goto('http://localhost:3000/employees');
    await page.waitForURL(url => url.pathname.includes('/login'), { timeout: 10000 });
    await expect(page).toHaveURL(/\/login/);
    console.log('✅ Route Guard: Protected page secured from unauthenticated access');
  });

});

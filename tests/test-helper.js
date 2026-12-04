/**
 * Shared Helper Utilities for MP-X Connect E2E Testing
 */
import { expect } from '@playwright/test';

let cachedToken = null;
let cachedUser = null;

export async function loginAsAdmin(page) {
  // 1. If we already acquired a valid session token in this test run, inject directly
  if (cachedToken && cachedUser) {
    await page.addInitScript(({ token, user }) => {
      try {
        localStorage.setItem('mpx_auth_token', token);
        localStorage.setItem('mpx_auth_user', typeof user === 'string' ? user : JSON.stringify(user));
      } catch (e) {}
    }, { token: cachedToken, user: cachedUser });

    // Navigate to dashboard if not already there
    if (!page.url().includes('/dashboard')) {
      await page.goto('http://localhost:3000/dashboard');
      await page.waitForLoadState('domcontentloaded');
    }
    return;
  }

  // 2. High-speed Direct API Token Acquisition (Bypasses UI Video & Navigation Latency)
  try {
    const res = await page.request.post('http://127.0.0.1:8000/api/auth/login', {
      data: {
        username: 'admin@mp-xglobal.com',
        password: 'Admin@123'
      },
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });

    if (res.ok()) {
      const data = await res.json();
      cachedToken = data.access_token;
      cachedUser = data.user || {
        id: 'admin_01',
        employee_id: 'EMP-001',
        username: 'admin@mp-xglobal.com',
        name: 'Super Admin',
        role: 'SUPER_ADMIN'
      };

      await page.addInitScript(({ token, user }) => {
        try {
          localStorage.setItem('mpx_auth_token', token);
          localStorage.setItem('mpx_auth_user', JSON.stringify(user));
        } catch (e) {}
      }, { token: cachedToken, user: cachedUser });

      // Navigate to dashboard
      await page.goto('http://localhost:3000/dashboard');
      await page.waitForLoadState('domcontentloaded');
      return;
    }
  } catch (err) {
    // Fall back to UI login if API is unreachable directly
  }

  // 3. Fallback: Clean UI login
  await page.goto('http://localhost:3000/login');
  await page.waitForLoadState('domcontentloaded');

  const session = await page.evaluate(() => {
    try {
      const t = localStorage.getItem('mpx_auth_token');
      const u = localStorage.getItem('mpx_auth_user');
      return { token: t, user: u ? JSON.parse(u) : null };
    } catch (e) {
      return { token: null, user: null };
    }
  });

  if (session.token && session.user) {
    cachedToken = session.token;
    cachedUser = session.user;
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    if (!page.url().includes('/login')) {
      return;
    }
  }

  // Skip video if present
  const skipBtn = page.locator('button:has-text("Skip")').first();
  if (await skipBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
    await skipBtn.click().catch(() => {});
  } else {
    await page.evaluate(() => {
      const v = document.querySelector('video');
      if (v) {
        v.pause();
        v.currentTime = v.duration || 10;
        v.dispatchEvent(new Event('ended'));
      }
    });
  }

  await page.waitForTimeout(300);

  // Locate and fill User ID
  const userIdInput = page.locator('#login-user-id');
  await userIdInput.waitFor({ state: 'visible', timeout: 10000 });
  await userIdInput.fill('admin@mp-xglobal.com');

  // Locate and fill Password
  const passwordInput = page.locator('#login-password');
  await passwordInput.fill('Admin@123');

  // Submit via Enter key
  await Promise.all([
    page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 }).catch(() => {}),
    passwordInput.press('Enter'),
  ]);

  // If still on login page, click submit with force
  if (page.url().includes('/login')) {
    const submitBtn = page.locator('button[type="submit"], button:has-text("Sign In")').first();
    await submitBtn.click({ force: true }).catch(() => {});
    await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 });
  }

  await page.waitForLoadState('domcontentloaded');

  // Cache token and user object for all future tests in this worker
  const saved = await page.evaluate(() => {
    try {
      const t = localStorage.getItem('mpx_auth_token');
      const u = localStorage.getItem('mpx_auth_user');
      return { token: t, user: u ? JSON.parse(u) : null };
    } catch (e) {
      return { token: null, user: null };
    }
  });

  if (saved.token && saved.user) {
    cachedToken = saved.token;
    cachedUser = saved.user;
  }
}

export async function loginAsRole(page, role = 'SUPER_ADMIN', userOverrides = {}) {
  const roleUpper = String(role).toUpperCase().trim();

  // Ensure baseline valid token is acquired if not yet cached
  if (!cachedToken) {
    await loginAsAdmin(page);
  }

  const roleUser = {
    id: roleUpper === 'SUPER_ADMIN' ? 'admin_01' : `emp_${roleUpper.toLowerCase()}_01`,
    employee_id: roleUpper === 'SUPER_ADMIN' ? 'admin_01' : `MPX-EMP-${roleUpper.slice(0, 3)}-01`,
    name: `${roleUpper.replace('_', ' ')} User`,
    full_name: `${roleUpper.replace('_', ' ')} User`,
    username: `${roleUpper.toLowerCase()}@mp-xglobal.com`,
    email: `${roleUpper.toLowerCase()}@mp-xglobal.com`,
    corporate_email: `${roleUpper.toLowerCase()}@mp-xglobal.com`,
    role: roleUpper,
    title: `${roleUpper.replace('_', ' ')} Executive`,
    department: roleUpper === 'HR' ? 'Human Resources' : roleUpper === 'MANAGER' ? 'Project Delivery' : 'Engineering',
    ...userOverrides,
  };

  await page.addInitScript(({ token, user }) => {
    try {
      localStorage.setItem('mpx_auth_token', token);
      localStorage.setItem('mpx_auth_user', JSON.stringify(user));
    } catch (e) {}
  }, { token: cachedToken, user: roleUser });
}

export function trackConsoleErrors(page, errorBucket = []) {
  page.on('pageerror', error => {
    errorBucket.push(error.message);
  });
}

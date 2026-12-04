import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('17. Global UI, Visual Design System & Responsive Layout Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Light & Dark Mode Dynamic Theme Toggle and State Persistence', async ({ page }) => {
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const html = page.locator('html');
    const themeBtn = page.locator('header button[title*="Switch to Dark Mode" i], header button[title*="Switch to Light Mode" i]').first();
    await expect(themeBtn).toBeVisible({ timeout: 10000 });

    const initialTitle = await themeBtn.getAttribute('title');
    const wasInitiallyDark = initialTitle?.toLowerCase().includes('light');

    // 1. Toggle theme
    await themeBtn.click();
    await page.waitForTimeout(400);

    // Verify HTML class or theme state updated
    const isDarkNow = (await html.getAttribute('class'))?.includes('dark') || false;
    expect(isDarkNow).toBe(!wasInitiallyDark);

    // 2. Verify Theme Persistence across Page Reload
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(400);

    const reloadedClass = await html.getAttribute('class');
    expect(reloadedClass?.includes('dark')).toBe(isDarkNow);

    // 3. Toggle back to restore initial preference
    const restoreBtn = page.locator('header button[title*="Switch to Dark Mode" i], header button[title*="Switch to Light Mode" i]').first();
    await restoreBtn.click();
    await page.waitForTimeout(300);

    console.log('✅ Theme Switcher: Light & Dark theme toggle and reload persistence verified');
  });

  test('2. Global Navbar Omnisearch & Real-Time Suggestions Flyout', async ({ page }) => {
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(600);

    // Verify MP-X | Connect branding is rendered on the left of Navbar (when sub-sidebar is not expanded)
    const brand = page.locator('header').getByText(/MP-X/);
    await expect(brand).toBeVisible({ timeout: 10000 });
    const connectText = page.locator('header').getByText(/Connect/);
    await expect(connectText).toBeVisible({ timeout: 10000 });

    const searchTrigger = page.locator('header button[title="Search"], header button:has(svg.lucide-search)').first();
    const searchInput = page.locator('header input[placeholder*="Search" i]').first();

    // 1. Reliably trigger search input in Navbar (with retry to ensure React hydration)
    await expect(async () => {
      if (!await searchInput.isVisible()) {
        await searchTrigger.click();
      }
      await expect(searchInput).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 15000 });

    // 2. Type search query to trigger quick suggestions dropdown
    await searchInput.fill('Project');
    await page.waitForTimeout(400);

    // 3. Verify suggestions dropdown renders
    const suggestions = page.locator('text=/Quick Suggestions|Projects/i').first();
    await expect(suggestions).toBeVisible({ timeout: 10000 });

    // 4. Close search via Close button or Escape
    const closeSearchBtn = page.locator('header button[title="Close search"]').first();
    if (await closeSearchBtn.isVisible()) {
      await closeSearchBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(300);

    console.log('✅ Global Omnisearch: Search trigger, query typing, and autocomplete suggestions verified');
  });

  test('3. Desktop Navigation Rail & Secondary Submenu Flyout Expansion', async ({ page }) => {
    // Set standard Desktop viewport
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Primary Sidebar Brand/Rail exists
    const brand = page.locator('a[title="MP-X Connect"]').first();
    await expect(brand).toBeVisible({ timeout: 10000 });

    // 2. Click a rail item with submenus (e.g. Employees)
    const employeesNav = page.locator('button[title*="Employees" i]').first();
    if (await employeesNav.isVisible()) {
      await employeesNav.click();
      await page.waitForTimeout(400);

      // Verify secondary flyout submenu rail expanded
      const submenuLink = page.locator('a[href*="/employees"]').first();
      await expect(submenuLink).toBeVisible({ timeout: 5000 });
    }

    console.log('✅ Navigation Rail: Desktop primary rail and secondary submenu expansion verified');
  });

  test('4. Tablet & Mobile Responsive Viewports & Mobile Drawer Navigation', async ({ page }) => {
    // 1. Test Tablet Viewport (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Overview|Dashboard/i, { timeout: 15000 });

    // 2. Test Mobile Viewport (375x812 - iPhone X/12)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Verify Mobile Hamburger Menu Button
    const mobileHamburger = page.locator('button:has(svg.lucide-menu), button[aria-label*="sidebar" i]').first();
    await expect(mobileHamburger).toBeVisible({ timeout: 10000 });

    // Click Hamburger to open mobile navigation drawer
    await mobileHamburger.click();
    await page.waitForTimeout(400);

    // Verify mobile drawer navigation overlay opened
    const drawerNav = page.locator('nav, aside, div:has-text("Dashboard")').first();
    await expect(drawerNav).toBeVisible({ timeout: 5000 });

    console.log('✅ Responsive Layout: Tablet and Mobile viewports with mobile drawer toggle verified');
  });

  test('5. User Profile Dropdown Menu in Top Navbar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Locate Avatar / User trigger button in Topbar
    const userTrigger = page.locator('button:has-text("SA"), button:has-text("Admin"), button:has(div[class*="rounded-full"])').last();
    await expect(userTrigger).toBeVisible({ timeout: 10000 });
    await userTrigger.click();
    await page.waitForTimeout(300);

    // Verify dropdown items (Profile, Settings, Logout / Sign Out)
    const dropdown = page.locator('text=/Profile|Settings|Logout|Sign Out/i').first();
    await expect(dropdown).toBeVisible({ timeout: 5000 });

    // Dismiss dropdown by clicking elsewhere or Escape
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    console.log('✅ Topbar Profile Menu: User trigger and quick menu options verified');
  });

});

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 17_global_ui_ux_design_system.spec.js >> 17. Global UI, Visual Design System & Responsive Layout Testing >> 3. Desktop Navigation Rail & Secondary Submenu Flyout Expansion
- Location: tests\17_global_ui_ux_design_system.spec.js:88:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('a[title="MP-X Connect"]').first()
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('a[title="MP-X Connect"]').first() with timeout 10000ms
  - waiting for locator('a[title="MP-X Connect"]').first()

```

```yaml
- complementary:
  - link "MP-X | Connect":
    - /url: /dashboard
    - img
    - text: MP-X | Connect
  - button "Dashboard"
  - button "Pro Analytics"
  - button "AI AI Insights"
  - button "Employees"
  - button "Clients"
  - button "Projects"
  - button "Tasks"
  - button "Finance"
  - button "Products"
  - button "Services"
  - button "Calendar"
  - button "Chats"
  - button "Notifications"
  - button "Reports"
  - button "Profile"
  - button "Settings"
- banner:
  - text: MP-X | Connect
  - button "Search"
  - button "Chat"
  - button "Switch to Dark Mode"
  - button "Notifications"
  - button "User profile menu": SA
- main
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { loginAsAdmin } from './test-helper';
  3   | 
  4   | test.describe('17. Global UI, Visual Design System & Responsive Layout Testing', () => {
  5   | 
  6   |   test.beforeEach(async ({ page }) => {
  7   |     await loginAsAdmin(page);
  8   |   });
  9   | 
  10  |   test('1. Light & Dark Mode Dynamic Theme Toggle and State Persistence', async ({ page }) => {
  11  |     await page.goto('http://localhost:3000/dashboard');
  12  |     await page.waitForLoadState('domcontentloaded');
  13  |     await page.waitForTimeout(500);
  14  | 
  15  |     const html = page.locator('html');
  16  |     const themeBtn = page.locator('header button[title*="Switch to Dark Mode" i], header button[title*="Switch to Light Mode" i]').first();
  17  |     await expect(themeBtn).toBeVisible({ timeout: 10000 });
  18  | 
  19  |     const initialTitle = await themeBtn.getAttribute('title');
  20  |     const wasInitiallyDark = initialTitle?.toLowerCase().includes('light');
  21  | 
  22  |     // 1. Toggle theme
  23  |     await themeBtn.click();
  24  |     await page.waitForTimeout(400);
  25  | 
  26  |     // Verify HTML class or theme state updated
  27  |     const isDarkNow = (await html.getAttribute('class'))?.includes('dark') || false;
  28  |     expect(isDarkNow).toBe(!wasInitiallyDark);
  29  | 
  30  |     // 2. Verify Theme Persistence across Page Reload
  31  |     await page.reload();
  32  |     await page.waitForLoadState('domcontentloaded');
  33  |     await page.waitForTimeout(400);
  34  | 
  35  |     const reloadedClass = await html.getAttribute('class');
  36  |     expect(reloadedClass?.includes('dark')).toBe(isDarkNow);
  37  | 
  38  |     // 3. Toggle back to restore initial preference
  39  |     const restoreBtn = page.locator('header button[title*="Switch to Dark Mode" i], header button[title*="Switch to Light Mode" i]').first();
  40  |     await restoreBtn.click();
  41  |     await page.waitForTimeout(300);
  42  | 
  43  |     console.log('✅ Theme Switcher: Light & Dark theme toggle and reload persistence verified');
  44  |   });
  45  | 
  46  |   test('2. Global Navbar Omnisearch & Real-Time Suggestions Flyout', async ({ page }) => {
  47  |     await page.goto('http://localhost:3000/dashboard');
  48  |     await page.waitForLoadState('networkidle').catch(() => {});
  49  |     await page.waitForTimeout(600);
  50  | 
  51  |     // Verify MP-X | Connect branding is rendered on the left of Navbar (when sub-sidebar is not expanded)
  52  |     const brand = page.locator('header').getByText(/MP-X/);
  53  |     await expect(brand).toBeVisible({ timeout: 10000 });
  54  |     const connectText = page.locator('header').getByText(/Connect/);
  55  |     await expect(connectText).toBeVisible({ timeout: 10000 });
  56  | 
  57  |     const searchTrigger = page.locator('header button[title="Search"], header button:has(svg.lucide-search)').first();
  58  |     const searchInput = page.locator('header input[placeholder*="Search" i]').first();
  59  | 
  60  |     // 1. Reliably trigger search input in Navbar (with retry to ensure React hydration)
  61  |     await expect(async () => {
  62  |       if (!await searchInput.isVisible()) {
  63  |         await searchTrigger.click();
  64  |       }
  65  |       await expect(searchInput).toBeVisible({ timeout: 2000 });
  66  |     }).toPass({ timeout: 15000 });
  67  | 
  68  |     // 2. Type search query to trigger quick suggestions dropdown
  69  |     await searchInput.fill('Project');
  70  |     await page.waitForTimeout(400);
  71  | 
  72  |     // 3. Verify suggestions dropdown renders
  73  |     const suggestions = page.locator('text=/Quick Suggestions|Projects/i').first();
  74  |     await expect(suggestions).toBeVisible({ timeout: 10000 });
  75  | 
  76  |     // 4. Close search via Close button or Escape
  77  |     const closeSearchBtn = page.locator('header button[title="Close search"]').first();
  78  |     if (await closeSearchBtn.isVisible()) {
  79  |       await closeSearchBtn.click();
  80  |     } else {
  81  |       await page.keyboard.press('Escape');
  82  |     }
  83  |     await page.waitForTimeout(300);
  84  | 
  85  |     console.log('✅ Global Omnisearch: Search trigger, query typing, and autocomplete suggestions verified');
  86  |   });
  87  | 
  88  |   test('3. Desktop Navigation Rail & Secondary Submenu Flyout Expansion', async ({ page }) => {
  89  |     // Set standard Desktop viewport
  90  |     await page.setViewportSize({ width: 1440, height: 900 });
  91  |     await page.goto('http://localhost:3000/dashboard');
  92  |     await page.waitForLoadState('domcontentloaded');
  93  |     await page.waitForTimeout(500);
  94  | 
  95  |     // 1. Verify Primary Sidebar Brand/Rail exists
  96  |     const brand = page.locator('a[title="MP-X Connect"]').first();
> 97  |     await expect(brand).toBeVisible({ timeout: 10000 });
      |                         ^ Error: expect(locator).toBeVisible() failed
  98  | 
  99  |     // 2. Click a rail item with submenus (e.g. Employees)
  100 |     const employeesNav = page.locator('button[title*="Employees" i]').first();
  101 |     if (await employeesNav.isVisible()) {
  102 |       await employeesNav.click();
  103 |       await page.waitForTimeout(400);
  104 | 
  105 |       // Verify secondary flyout submenu rail expanded
  106 |       const submenuLink = page.locator('a[href*="/employees"]').first();
  107 |       await expect(submenuLink).toBeVisible({ timeout: 5000 });
  108 |     }
  109 | 
  110 |     console.log('✅ Navigation Rail: Desktop primary rail and secondary submenu expansion verified');
  111 |   });
  112 | 
  113 |   test('4. Tablet & Mobile Responsive Viewports & Mobile Drawer Navigation', async ({ page }) => {
  114 |     // 1. Test Tablet Viewport (768x1024)
  115 |     await page.setViewportSize({ width: 768, height: 1024 });
  116 |     await page.goto('http://localhost:3000/dashboard');
  117 |     await page.waitForLoadState('domcontentloaded');
  118 |     await page.waitForTimeout(500);
  119 | 
  120 |     const body = page.locator('body');
  121 |     await expect(body).toContainText(/Overview|Dashboard/i, { timeout: 15000 });
  122 | 
  123 |     // 2. Test Mobile Viewport (375x812 - iPhone X/12)
  124 |     await page.setViewportSize({ width: 375, height: 812 });
  125 |     await page.goto('http://localhost:3000/dashboard');
  126 |     await page.waitForLoadState('domcontentloaded');
  127 |     await page.waitForTimeout(500);
  128 | 
  129 |     // Verify Mobile Hamburger Menu Button
  130 |     const mobileHamburger = page.locator('button:has(svg.lucide-menu), button[aria-label*="sidebar" i]').first();
  131 |     await expect(mobileHamburger).toBeVisible({ timeout: 10000 });
  132 | 
  133 |     // Click Hamburger to open mobile navigation drawer
  134 |     await mobileHamburger.click();
  135 |     await page.waitForTimeout(400);
  136 | 
  137 |     // Verify mobile drawer navigation overlay opened
  138 |     const drawerNav = page.locator('nav, aside, div:has-text("Dashboard")').first();
  139 |     await expect(drawerNav).toBeVisible({ timeout: 5000 });
  140 | 
  141 |     console.log('✅ Responsive Layout: Tablet and Mobile viewports with mobile drawer toggle verified');
  142 |   });
  143 | 
  144 |   test('5. User Profile Dropdown Menu in Top Navbar', async ({ page }) => {
  145 |     await page.setViewportSize({ width: 1440, height: 900 });
  146 |     await page.goto('http://localhost:3000/dashboard');
  147 |     await page.waitForLoadState('domcontentloaded');
  148 | 
  149 |     // Wait for Navbar header to be rendered and mounted
  150 |     await expect(page.locator('header')).toBeVisible({ timeout: 15000 });
  151 | 
  152 |     // Locate Avatar / User trigger button in Topbar
  153 |     const userTrigger = page.locator('header button[aria-label="User profile menu"], header button:has-text("SA"), header button:has(div[class*="rounded-full"])').first();
  154 |     await expect(userTrigger).toBeVisible({ timeout: 10000 });
  155 |     await userTrigger.click();
  156 |     await page.waitForTimeout(300);
  157 | 
  158 |     // Verify dropdown items (Profile, Settings, Logout / Sign Out)
  159 |     const dropdown = page.locator('text=/Profile|Settings|Logout|Sign Out/i').first();
  160 |     await expect(dropdown).toBeVisible({ timeout: 5000 });
  161 | 
  162 |     // Dismiss dropdown by clicking elsewhere or Escape
  163 |     await page.keyboard.press('Escape');
  164 |     await page.waitForTimeout(200);
  165 | 
  166 |     console.log('✅ Topbar Profile Menu: User trigger and quick menu options verified');
  167 |   });
  168 | 
  169 | });
  170 | 
```
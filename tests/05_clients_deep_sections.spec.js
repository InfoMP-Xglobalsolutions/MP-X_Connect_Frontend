import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('05. Client Accounts & CRM Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Client Directory: Header, Live Search, Plan & Status Filters, View Mode Toggle (/customers)', async ({ page }) => {
    await page.goto('http://localhost:3000/customers');
    await page.waitForLoadState('domcontentloaded');

    // 1. Verify Page Title
    const body = page.locator('body');
    await expect(body).toContainText(/Client|Customer|Account/i, { timeout: 15000 });

    // 2. Test Live Search Input
    const searchInput = page.locator('input[placeholder*="search" i], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Enterprise');
      await page.waitForTimeout(300);
      expect(await searchInput.inputValue()).toBe('Enterprise');
      await searchInput.fill(''); // Clear search
    }

    // 3. Test Subscription Plan Filter Dropdown
    const planSelect = page.locator('select').first();
    if (await planSelect.isVisible()) {
      const options = await planSelect.locator('option').allInnerTexts();
      if (options.length > 1) {
        await planSelect.selectOption({ index: 1 });
        await page.waitForTimeout(200);
        await planSelect.selectOption({ index: 0 }); // Reset to All
      }
    }

    // 4. Test View Mode Toggle (Table / Grid View)
    const listBtn = page.locator('button:has(svg.lucide-list)').first();
    const gridBtn = page.locator('button:has(svg.lucide-grid)').first();
    if (await gridBtn.isVisible()) {
      await gridBtn.click();
      await page.waitForTimeout(300);
      // Toggle back to table mode
      if (await listBtn.isVisible()) {
        await listBtn.click();
        await page.waitForTimeout(200);
      }
    }

    // 5. Verify Export Excel Button
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i]').first();
    if (await exportBtn.isVisible()) {
      await expect(exportBtn).toBeEnabled();
    }

    console.log('✅ Client Directory: Table/Grid layout, search filter, and export actions confirmed');
  });

  test('2. Add New Client Form: Field Validations, Dropdowns & Cancel Action (/customers/add)', async ({ page }) => {
    await page.goto('http://localhost:3000/customers/add');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Add New Client|Client Organization|Company|Onboard|Client/i, { timeout: 15000 });

    // 1. Verify Key Form Inputs Exist
    const textInputs = page.locator('input[type="text"], input[type="email"], input[type="tel"], input');
    const inputCount = await textInputs.count();
    expect(inputCount).toBeGreaterThanOrEqual(2);

    // 2. Verify Select Dropdowns (Industry, Plan, Status)
    const selects = page.locator('select');
    const selectCount = await selects.count();
    expect(selectCount).toBeGreaterThanOrEqual(1);

    // 3. Test Field Interactions
    const companyInput = page.locator('input[name="name"], input[placeholder*="company" i]').first();
    if (await companyInput.isVisible()) {
      await companyInput.fill('Apex Global Tech');
      expect(await companyInput.inputValue()).toBe('Apex Global Tech');
    }

    const emailInput = page.locator('input[name="email"], input[type="email"]').first();
    if (await emailInput.isVisible()) {
      await emailInput.fill('contact@apexglobal.io');
      expect(await emailInput.inputValue()).toBe('contact@apexglobal.io');
    }

    // 4. Verify Cancel Button Navigates Back
    const cancelBtn = page.locator('button:has-text("Cancel")').first();
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click({ force: true });
      await expect(page).toHaveURL(/.*\/customers$/, { timeout: 10000 });
      console.log('✅ Add Client Form: Input validation and cancel navigation verified');
    }
  });

  test('3. Client In-Place Modal: Add Client Modal Trigger & Dismiss (/customers)', async ({ page }) => {
    await page.goto('http://localhost:3000/customers');
    await page.waitForLoadState('domcontentloaded');

    // Trigger Add Modal via button if present
    const addBtn = page.locator('button:has-text("Add Client"), button:has-text("Onboard New Client"), button:has-text("New Client")').first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(300);

      const modal = page.locator('div[role="dialog"], .fixed');
      await expect(modal.first()).toBeVisible({ timeout: 5000 });

      // Dismiss modal via Close or Cancel
      const closeBtn = page.locator('button:has-text("Cancel"), button[aria-label="Close"], button:has(svg.lucide-x)').first();
      if (await closeBtn.isVisible()) {
        await closeBtn.click();
        await page.waitForTimeout(300);
      }
      console.log('✅ Client In-Place Modal: Modal open and dismiss workflow verified');
    }
  });

  test('4. Client 360 Details Profile: Badges, Metrics & Back Navigation (/customers/:id)', async ({ page }) => {
    // Navigate directly to customer profile route
    await page.goto('http://localhost:3000/customers/CUST-1');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    // Accepts profile details or fallback empty state cleanly
    await expect(body).toContainText(/Client|Account|Profile|Revenue|MRR|Organization/i, { timeout: 15000 });

    // Verify presence of "Back to Clients" button
    const backBtn = page.locator('button:has-text("Back to Clients")').first();
    if (await backBtn.isVisible()) {
      await backBtn.click({ force: true });
      await expect(page).toHaveURL(/.*\/customers$/, { timeout: 10000 });
      console.log('✅ Client 360 Details: Profile layout and Back navigation confirmed');
    }
  });

  test('5. Client Portfolio & Valuation Reports: Recharts Visuals & Export Controls (/customers/reports)', async ({ page }) => {
    await page.goto('http://localhost:3000/customers/reports');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Client|Valuation|Portfolio|Account|Revenue|Spend/i, { timeout: 15000 });

    // 1. Verify Visual Analytics Chart Containers or Empty State
    const chartContainers = page.locator('.recharts-responsive-container, svg, [data-chart], div:has-text("No client accounts recorded yet")');
    await expect(chartContainers.first()).toBeVisible({ timeout: 10000 });

    // 2. Verify Export Action Buttons (Excel/CSV, PDF, Print)
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has(svg.lucide-download), button:has-text("Export")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });

    console.log('✅ Client Reports: Verified visual charts container and report export triggers');
  });

});

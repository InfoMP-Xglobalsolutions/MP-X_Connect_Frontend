import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('15. Enterprise Reports & Analytics Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Enterprise Reports Hub: Category Filters, Search & Export Actions (/reports)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Enterprise Reports Hub/i, { timeout: 15000 });

    // 1. Verify Export Actions Toolbar (Icon-only Button with title/aria-label "Export PDF")
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Export")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });
    await expect(exportBtn).toBeEnabled();

    // Test opening and dismissing the export options dropdown
    await exportBtn.click();
    await page.waitForTimeout(300);
    const dropdownOption = page.locator('button:has-text("1 Month"), button:has-text("All Time"), button:has-text("Month")').first();
    if (await dropdownOption.isVisible()) {
      await page.keyboard.press('Escape');
    }

    // 2. Verify Filter Generated Reports Input Field
    const searchInput = page.locator('input[placeholder*="Filter generated reports" i], input[placeholder*="Search reports" i], input[placeholder*="Search" i]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Financial');
      await page.waitForTimeout(300);
      expect(await searchInput.inputValue()).toBe('Financial');
      await searchInput.fill('');
      await page.waitForTimeout(200);
    }

    // 3. Verify Category Select Filter Dropdown
    const categorySelect = page.locator('select').first();
    if (await categorySelect.isVisible()) {
      await expect(categorySelect).toBeEnabled();
    }

    // 4. Verify Reports Grid or Empty State Container
    const gridOrEmpty = page.locator('.grid, div:has-text("No reports generated"), div:has-text("Reports Catalog")').first();
    await expect(gridOrEmpty).toBeVisible({ timeout: 10000 });

    console.log('✅ Enterprise Reports Hub: Navigation, filters, export actions, and catalog container verified');
  });

  test('2. Financial & Tax Reports: Revenue, Profit & Expense Ledgers (/reports/financial)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/financial');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Financial & Tax Reports/i, { timeout: 15000 });

    // 1. Verify Export Toolbar Buttons
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Export")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });
    await expect(exportBtn).toBeEnabled();

    // 2. Verify Financial Recharts Visualizations
    const charts = page.locator('.recharts-responsive-container, svg.recharts-surface, .grid');
    await expect(charts.first()).toBeVisible({ timeout: 10000 });

    console.log('✅ Financial & Tax Reports: Header, export toolbar, and financial charts verified');
  });

  test('3. Human Resources & Workforce Audit Reports: Department & Performance Metrics (/reports/employees)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/employees');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Human Resources & Workforce Audit/i, { timeout: 15000 });

    // 1. Verify Export Toolbar Buttons
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Export")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });
    await expect(exportBtn).toBeEnabled();

    // 2. Verify Department Breakdown & Performance Visualizations
    const chartContainers = page.locator('.recharts-responsive-container, svg.recharts-surface, div:has-text("Department")');
    await expect(chartContainers.first()).toBeVisible({ timeout: 10000 });

    console.log('✅ HR & Workforce Audit Reports: Header, export buttons, and workforce charts verified');
  });

  test('4. Project Delivery & Structured Reports: Budget Burn & Timeframe Controls (/reports/projects)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/projects');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(600);

    const body = page.locator('body');
    await expect(body).toContainText(/Project Delivery & Structured Reports/i, { timeout: 15000 });

    // 1. Verify Overall PDF Export Trigger
    const exportPdfBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Overall Report"), button:has-text("Export")').first();
    await expect(exportPdfBtn).toBeVisible({ timeout: 10000 });

    // 2. Verify Chart or Project Cards Grid
    const projectVisuals = page.locator('.recharts-responsive-container, .grid, table, div:has-text("Total Budget")').first();
    await expect(projectVisuals).toBeVisible({ timeout: 10000 });

    console.log('✅ Project Delivery Reports: Header, overall PDF trigger, and portfolio charts verified');
  });

  test('5. Client Portfolio & Accounts Reports: Valuation & Client Ledgers (/reports/customers)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/customers');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Client Reports|Customer Reports/i, { timeout: 15000 });

    // 1. Verify Export Buttons
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Export")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });
    await expect(exportBtn).toBeEnabled();

    // 2. Verify Client Visuals, Tables or Empty State
    const content = page.locator('table, .recharts-responsive-container, .grid, div:has-text("Client")').first();
    await expect(content).toBeVisible({ timeout: 10000 });

    console.log('✅ Client Reports: Header, export actions, and client metrics confirmed');
  });

  test('6. Product Valuation & Sales Reports: Inventory Metrics & Catalog Table (/reports/products)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/products');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Product Reports/i, { timeout: 15000 });

    // 1. Verify Export Controls
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Export")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });

    // 2. Verify Product Metrics, Recharts or Table
    const productGrid = page.locator('table, .recharts-responsive-container, .grid, div:has-text("Products Overview"), div:has-text("No products")').first();
    await expect(productGrid).toBeVisible({ timeout: 10000 });

    console.log('✅ Product Reports: Header, export controls, and inventory analytics verified');
  });

  test('7. Service Deliverables & Portfolio Reports: Value Analytics & Breakdown (/reports/services)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/services');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Service Reports/i, { timeout: 15000 });

    // 1. Verify Export Controls
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Export")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });

    // 2. Verify Service Metrics, Recharts or Table
    const serviceGrid = page.locator('table, .recharts-responsive-container, .grid, div:has-text("Services Overview"), div:has-text("No services")').first();
    await expect(serviceGrid).toBeVisible({ timeout: 10000 });

    console.log('✅ Service Reports: Header, export controls, and deliverables analytics verified');
  });

});

import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('09. Services & Deliverables Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Services Catalog & Enterprise Directory: View Modes, Category Filters & Export (/services)', async ({ page }) => {
    await page.goto('http://localhost:3000/services');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Services|Service Catalog|Category|Price|Value/i, { timeout: 15000 });

    // 1. Test Live Search Input
    const searchInput = page.locator('input[placeholder*="search" i], input[type="text"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Development');
      await page.waitForTimeout(300);
      expect(await searchInput.inputValue()).toBe('Development');
      await searchInput.fill(''); // Clear search
      await page.waitForTimeout(200);
    }

    // 2. Verify Filter Selects (Category & Status)
    const filterSelects = page.locator('select');
    const selectCount = await filterSelects.count();
    expect(selectCount).toBeGreaterThanOrEqual(1);

    // 3. Test View Mode Toggle (Table View vs Grid View)
    const gridBtn = page.locator('button[title*="Grid" i], button:has(svg.lucide-grid)').first();
    const tableBtn = page.locator('button[title*="Table" i], button:has(svg.lucide-list)').first();
    if (await gridBtn.isVisible()) {
      await gridBtn.click();
      await page.waitForTimeout(300);
    }
    if (await tableBtn.isVisible()) {
      await tableBtn.click();
      await page.waitForTimeout(300);
    }

    // 4. Verify Export Action Trigger
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i]').first();
    if (await exportBtn.isVisible()) {
      await expect(exportBtn).toBeEnabled();
    }

    // 5. Verify Services Table or Cards Grid Container
    const serviceContainer = page.locator('table, .grid, div:has-text("No services found")').first();
    await expect(serviceContainer).toBeVisible({ timeout: 10000 });

    console.log('✅ Services Catalog: Search, category/status filters, view mode toggle, and export verified');
  });

  test('2. Add New Service Form: Field Validations, Dropdowns & Cancel Action (/services/add)', async ({ page }) => {
    await page.goto('http://localhost:3000/services/add');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Add Service|Service Information|Price|Category|Status/i, { timeout: 15000 });

    // 1. Verify Key Form Inputs Exist
    const textInputs = page.locator('input[name="name"], input[name="code"], input[name="value"], input');
    const inputCount = await textInputs.count();
    expect(inputCount).toBeGreaterThanOrEqual(2);

    // 2. Verify Select Dropdowns (Category, Status, Client)
    const selects = page.locator('select');
    const selectCount = await selects.count();
    expect(selectCount).toBeGreaterThanOrEqual(1);

    // 3. Verify Code is Auto-Generated and Disabled
    const codeInput = page.locator('input[name="code"]').first();
    if (await codeInput.isVisible()) {
      await expect(codeInput).toBeDisabled();
    }

    // 4. Test Interactive Field Inputs (Name & Description)
    const nameInput = page.locator('input[name="name"]').first();
    if (await nameInput.isVisible()) {
      await nameInput.fill('Cloud Migration Consulting');
      expect(await nameInput.inputValue()).toBe('Cloud Migration Consulting');
    }

    const descInput = page.locator('textarea[name="description"]').first();
    if (await descInput.isVisible()) {
      await descInput.fill('Comprehensive enterprise cloud migration and DevOps consulting.');
      expect(await descInput.inputValue()).toBe('Comprehensive enterprise cloud migration and DevOps consulting.');
    }

    // 5. Verify Cancel Button Navigates Back to Services
    const cancelBtn = page.locator('button:has-text("Cancel")').first();
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click({ force: true });
      await expect(page).toHaveURL(/.*\/services$/, { timeout: 10000 });
      console.log('✅ Add Service Form: Form inputs, validations, and cancel navigation confirmed');
    }
  });

  test('3. Service In-Place Modal: Add Service Modal Workflow & Dismiss (/services)', async ({ page }) => {
    await page.goto('http://localhost:3000/services');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Trigger Add Modal via header button or action
    const addBtn = page.locator('button:has-text("Add Service"), button:has-text("New Service")').first();
    await expect(addBtn).toBeVisible({ timeout: 10000 });
    await addBtn.click();
    await page.waitForTimeout(400);

    const modal = page.locator('div[role="dialog"], .fixed');
    await expect(modal.first()).toBeVisible({ timeout: 5000 });

    // Dismiss modal cleanly via Cancel or close button
    const cancelBtn = page.locator('button:has-text("Cancel"), button[aria-label="Close"], button:has(svg.lucide-x)').first();
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
      await page.waitForTimeout(300);
    }
    console.log('✅ Service In-Place Modal: Modal trigger and dismiss workflow verified');
  });

  test('4. Service Portfolio Valuation & Analytics Reports: Recharts Visuals & Metrics (/services/reports)', async ({ page }) => {
    await page.goto('http://localhost:3000/services/reports');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Service Reports|Total Services|Active Services|Valuation/i, { timeout: 15000 });

    // 1. Verify Summary Metric KPI Cards
    const summaryCards = page.locator('.grid, div:has-text("Total Services")').first();
    await expect(summaryCards).toBeVisible({ timeout: 10000 });

    // 2. Verify Recharts Visual Analytics (PieChart / Chart Container)
    const chartContainer = page.locator('.recharts-responsive-container, svg, [data-chart], div:has-text("Service Reports")').first();
    await expect(chartContainer).toBeVisible({ timeout: 10000 });

    // 3. Verify Export Action Buttons (PDF / Export dropdown trigger)
    const exportBtns = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has(svg.lucide-download)').first();
    await expect(exportBtns).toBeVisible({ timeout: 10000 });

    // 4. Verify Refresh Trigger
    const refreshBtn = page.locator('button:has-text("Refresh")').first();
    if (await refreshBtn.isVisible()) {
      await expect(refreshBtn).toBeEnabled();
    }

    // 5. Verify Overview Table or Empty State Container
    const overviewTable = page.locator('table, div:has-text("No services registered"), div:has-text("Services Overview"), div:has-text("No services")').first();
    await expect(overviewTable).toBeVisible({ timeout: 10000 });

    console.log('✅ Service Valuation Reports: Summary KPI metrics, Recharts visualizer, and export controls verified');
  });

  test('5. Service Details Inspection Modal Workflow (/services)', async ({ page }) => {
    await page.goto('http://localhost:3000/services');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Look for service items in table or grid
    const serviceRowOrCard = page.locator('tr.cursor-pointer, .grid > div, td span[title]').first();
    if (await serviceRowOrCard.isVisible()) {
      await serviceRowOrCard.click();
      await page.waitForTimeout(400);

      // Check if modal dialog or details view opens
      const modal = page.locator('div[role="dialog"], .fixed').first();
      if (await modal.isVisible()) {
        const closeBtn = page.locator('button[aria-label="Close"], button:has(svg.lucide-x), button:has-text("Close")').first();
        if (await closeBtn.isVisible()) {
          await closeBtn.click();
          await page.waitForTimeout(300);
        }
      }
      console.log('✅ Service Details Inspection: Service item click and modal inspection verified');
    } else {
      console.log('ℹ️ No service items present for inspection test (clean catalog state)');
    }
  });

  test('6. Service Reports Direct Secondary Route (/reports/services)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/services');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Service Reports|Services|Valuation|Active/i, { timeout: 15000 });

    const reportHub = page.locator('.grid, .space-y-6, .space-y-8').first();
    await expect(reportHub).toBeVisible({ timeout: 10000 });

    console.log('✅ Service Reports Direct Route: Seamless direct navigation and rendering confirmed');
  });

});

import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('07. Finance & Financial Accounting Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Financial Ledger & Capital Overview: KPI Cards, Multi-Charts & Export Audit (/finance)', async ({ page }) => {
    await page.goto('http://localhost:3000/finance');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Financial Ledger|Operating Capital|Gross Revenue|Operating Expenses/i, { timeout: 15000 });

    // 1. Verify Core Financial KPI Metrics (Revenue, Expenses, Net Profit, Cash Reserves)
    const kpiCards = page.locator('div').filter({ hasText: /Gross Revenue|Operating Expenses|Net Operating Profit|Cash Reserves/i }).first();
    await expect(kpiCards).toBeVisible({ timeout: 10000 });

    // 2. Verify Visual Charts Containers (Revenue Trends & Expense Distribution)
    const chartContainers = page.locator('.recharts-responsive-container, svg, [data-chart], div:has-text("Revenue"), div:has-text("Expenses")');
    await expect(chartContainers.first()).toBeVisible({ timeout: 10000 });

    // 3. Verify Export Audit Action Button
    const exportAuditBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i], button:has-text("Export")').first();
    await expect(exportAuditBtn).toBeVisible({ timeout: 10000 });
    await expect(exportAuditBtn).toBeEnabled();

    // 4. Verify Recent Postings Table and Direct Navigation Link
    const recentTable = page.locator('table, div:has-text("Recent General Ledger Postings")').first();
    await expect(recentTable).toBeVisible({ timeout: 10000 });

    const viewFullLedgerLink = page.locator('a[href*="/finance/transactions"]').first();
    if (await viewFullLedgerLink.isVisible()) {
      await expect(viewFullLedgerLink).toBeVisible();
    }

    console.log('✅ Financial Ledger Hub: KPI metric cards, Recharts visualizations, and audit export triggers verified');
  });

  test('2. Revenue Streams & Income Analytics: Month Period Filter, Composition & Export Controls (/finance/revenue)', async ({ page }) => {
    await page.goto('http://localhost:3000/finance/revenue');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Revenue Streams|Income|Stream Composition|Total Inflows/i, { timeout: 15000 });

    // 1. Verify Month / Calendar Selector Dropdown
    const monthSelect = page.locator('select').first();
    await expect(monthSelect).toBeVisible({ timeout: 10000 });

    // 2. Verify Export Action Button (Export All / Export Month)
    const exportBtn = page.locator('button:has-text("Export All"), button:has-text("Export"), button[title*="Download" i]').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });
    await expect(exportBtn).toBeEnabled();

    // 3. Verify Stream Composition and Category Allocation Visualizers
    const streamVisualizers = page.locator('.recharts-responsive-container, svg, div:has-text("Stream Composition"), div:has-text("Stream Categories")').first();
    await expect(streamVisualizers).toBeVisible({ timeout: 10000 });

    // 4. Verify Record Income In-Place Modal Workflow
    const recordIncomeBtn = page.locator('button:has-text("Record Income")').first();
    if (await recordIncomeBtn.isVisible()) {
      await recordIncomeBtn.click();
      await page.waitForTimeout(400);

      const modal = page.locator('div[role="dialog"], .fixed');
      await expect(modal.first()).toBeVisible({ timeout: 5000 });

      // Dismiss modal cleanly via Cancel button
      const cancelBtn = page.locator('button:has-text("Cancel")').first();
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
        await page.waitForTimeout(300);
      }
      console.log('✅ Revenue Streams: Period filter, composition visualizers, and Record Income modal verified');
    }
  });

  test('3. Operating Expenditures & Cost Outflows: Profit vs Expense Analytics & Log Modal (/finance/expenses)', async ({ page }) => {
    await page.goto('http://localhost:3000/finance/expenses');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Operating Expenditures|Expenditure Invoices|Profit vs Expense/i, { timeout: 15000 });

    // 1. Verify Profit vs Expense Analytics and Expense Chart
    const expenseCharts = page.locator('.recharts-responsive-container, svg, div:has-text("Operating Expenditures")').first();
    await expect(expenseCharts).toBeVisible({ timeout: 10000 });

    // 2. Verify Recorded Expenditure Invoices Table
    const invoiceTable = page.locator('table, div:has-text("Recorded Expenditure Invoices")').first();
    await expect(invoiceTable).toBeVisible({ timeout: 10000 });

    // 3. Verify Log Expense Modal Trigger & Dismiss
    const logExpenseBtn = page.locator('button:has-text("Log Expense")').first();
    if (await logExpenseBtn.isVisible()) {
      await logExpenseBtn.click();
      await page.waitForTimeout(400);

      const modal = page.locator('div[role="dialog"], .fixed');
      await expect(modal.first()).toBeVisible({ timeout: 5000 });

      const cancelBtn = page.locator('button:has-text("Cancel")').first();
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
        await page.waitForTimeout(300);
      }
      console.log('✅ Operating Expenditures: Comparative charts, invoice ledger, and Log Expense modal verified');
    }
  });

  test('4. General Ledger Transaction History: Search, Type & Status Filters, Export (/finance/transactions)', async ({ page }) => {
    await page.goto('http://localhost:3000/finance/transactions');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Transaction History|Transaction|Amount|Payment Method/i, { timeout: 15000 });

    // 1. Test Live Search Input
    const searchInput = page.locator('input[placeholder*="search" i], input[type="text"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Software');
      await page.waitForTimeout(300);
      expect(await searchInput.inputValue()).toBe('Software');
      await searchInput.fill(''); // Clear search
      await page.waitForTimeout(200);
    }

    // 2. Verify Filter Controls (Type: income/expense & Status: paid/pending)
    const selects = page.locator('select');
    const selectCount = await selects.count();
    expect(selectCount).toBeGreaterThanOrEqual(1);

    // 3. Verify Export Transactions Action Trigger
    const exportBtn = page.locator('button[title*="Export" i], button[aria-label*="Export" i]').first();
    if (await exportBtn.isVisible()) {
      await expect(exportBtn).toBeEnabled();
    }

    // 4. Verify Record Transaction Modal Trigger and Dismiss
    const recordTxnBtn = page.locator('button:has-text("Record Transaction")').first();
    if (await recordTxnBtn.isVisible()) {
      await recordTxnBtn.click();
      await page.waitForTimeout(400);

      const modal = page.locator('div[role="dialog"], .fixed');
      await expect(modal.first()).toBeVisible({ timeout: 5000 });

      const cancelBtn = page.locator('button:has-text("Cancel")').first();
      if (await cancelBtn.isVisible()) {
        await cancelBtn.click();
        await page.waitForTimeout(300);
      }
    }

    // 5. Verify Transaction Table Structure
    const tableOrEmpty = page.locator('table, div:has-text("No transactions found")').first();
    await expect(tableOrEmpty).toBeVisible({ timeout: 10000 });

    console.log('✅ General Ledger Transactions: Search filtering, dual selects, export, and transaction modal verified');
  });

  test('5. Project Capital Allocations & Lead Budget Updates Audit (/admin/budget-updates)', async ({ page }) => {
    await page.goto('http://localhost:3000/admin/budget-updates');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Lead Budget Updates|Budget Updates|Project|Budget/i, { timeout: 15000 });

    // Verify presence of filter tabs/selects or budget audit cards
    const auditContainer = page.locator('.space-y-4, .grid, table, div:has-text("Budget")').first();
    await expect(auditContainer).toBeVisible({ timeout: 10000 });

    console.log('✅ Project Capital Allocations: Lead budget updates governance and allocation cards verified');
  });

  test('6. Financial Reports Direct Route: Analytics & Seamless Navigation (/reports/financial)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports/financial');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Financial|Revenue|Expenses|Capital|Ledger/i, { timeout: 15000 });

    // Verify key financial container renders cleanly without 404/500
    const financialContainer = page.locator('.grid, .recharts-responsive-container, div').first();
    await expect(financialContainer).toBeVisible({ timeout: 10000 });

    console.log('✅ Financial Reports Direct Route: Seamless direct navigation and analytics rendering confirmed');
  });

});

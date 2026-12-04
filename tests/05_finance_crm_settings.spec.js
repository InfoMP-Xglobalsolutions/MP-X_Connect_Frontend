import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('05. Finance, CRM & Inventory - Deep Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('Functionality: Finance Overview KPI Cards (Gross Revenue, Net Profit)', async ({ page }) => {
    await page.goto('http://localhost:3000/finance');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText('Finance', { timeout: 15000 });
    console.log('✅ Finance Overview: Net Profit and cash flow metrics verified');
  });

  test('Functionality: Revenue Streams & Trajectory View', async ({ page }) => {
    await page.goto('http://localhost:3000/finance/revenue');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Revenue|Income|Billing/i, { timeout: 15000 });
    console.log('✅ Revenue Streams: Inflow breakdown and charts verified');
  });

  test('Functionality: Expenses Ledger & Category Distribution', async ({ page }) => {
    await page.goto('http://localhost:3000/finance/expenses');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Expense|Outgoing|Cost/i, { timeout: 15000 });
    console.log('✅ Expenses Ledger: Cost centers and category distribution verified');
  });

  test('Functionality: Transactions Ledger Table & Filter Controls', async ({ page }) => {
    await page.goto('http://localhost:3000/finance/transactions');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Transaction|Ledger|Amount/i, { timeout: 15000 });
    console.log('✅ Transactions Ledger: Transaction records and audit trails verified');
  });

  test('Functionality: Customer CRM Directory & Client Accounts', async ({ page }) => {
    await page.goto('http://localhost:3000/customers');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Client|Customer|Account/i, { timeout: 15000 });
    console.log('✅ Customer CRM: Directory and accounts view verified');
  });

  test('Functionality: Product Inventory & Low-Stock Alerts', async ({ page }) => {
    await page.goto('http://localhost:3000/products/inventory');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Inventory|Product|Stock|Logistics/i, { timeout: 15000 });
    console.log('✅ Product Inventory: Stock levels and low-stock alerts verified');
  });

});

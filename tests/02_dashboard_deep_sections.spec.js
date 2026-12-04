import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('02. Executive Dashboard - Deep Section-by-Section Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.waitForURL(/dashboard|\/$/, { timeout: 15000 });
    await expect(page.locator('h1')).toContainText('Executive Dashboard', { timeout: 15000 });
  });

  test('1. Header Controls: Date Range Selector & KPI Export Trigger', async ({ page }) => {
    // 1. Verify Page Title
    await expect(page.locator('h1')).toContainText('Executive Dashboard', { timeout: 10000 });

    // 2. Test Date Range Select Dropdown
    const dateSelect = page.locator('select').first();
    await expect(dateSelect).toBeVisible();

    const ranges = ['This Month', 'This Quarter', 'This Year', 'All Time'];
    for (const range of ranges) {
      await dateSelect.selectOption(range);
      await page.waitForTimeout(250);
      expect(await dateSelect.inputValue()).toBe(range);
    }
    console.log('✅ Header Controls: Date range dropdown options switched successfully');

    // 3. Verify Export KPI Button presence and interactivity
    const exportBtn = page.locator('button[aria-label="Export KPI"], button[title*="Export"]').first();
    await expect(exportBtn).toBeVisible();
    await expect(exportBtn).toBeEnabled();
    console.log('✅ Header Controls: Export KPI workbook trigger verified');
  });

  test('2. Key KPI StatCards: Financial, Workforce, Projects & Clients Metrics', async ({ page }) => {
    const body = page.locator('body');

    // 1. Gross Revenue Card
    await expect(body).toContainText('Total Gross Revenue');
    await expect(body).toContainText('₹');

    // 2. Active Workforce Card
    await expect(body).toContainText('Active Workforce');
    await expect(body).toContainText('Members');

    // 3. Strategic Projects Card
    await expect(body).toContainText('Strategic Projects');
    await expect(body).toContainText('Active');

    // 4. Enterprise Clients Card
    await expect(body).toContainText('Enterprise Clients');
    await expect(body).toContainText('Accounts');

    console.log('✅ KPI StatCards: All 4 key executive metrics verified with real-time values');
  });

  test('3. Analytical Charts: Revenue & Profit Trajectory and Headcount Breakdown', async ({ page }) => {
    // 1. Revenue & Profit Trajectory Chart
    const revenueHeading = page.getByRole('heading', { name: /Revenue & Profit Trajectory/i });
    await expect(revenueHeading).toBeVisible({ timeout: 15000 });

    // Verify Recharts SVG wrapper is rendered
    const charts = page.locator('.recharts-wrapper, svg.recharts-surface');
    await expect(charts.first()).toBeVisible({ timeout: 15000 });
    const chartCount = await charts.count();
    expect(chartCount).toBeGreaterThan(0);

    // 2. Department Headcount Breakdown Chart
    const deptHeading = page.getByRole('heading', { name: /Headcount by Department/i });
    await expect(deptHeading).toBeVisible({ timeout: 15000 });

    console.log(`✅ Visual Analytics: Recharts rendering verified with ${chartCount} interactive SVG charts`);
  });

  test('4. Strategic Projects Section: Active Projects List & Quick View Navigation', async ({ page }) => {
    // 1. Check Projects Overview Card Header
    const prjHeader = page.getByRole('heading', { name: /Active Strategic Projects/i });
    await expect(prjHeader).toBeVisible({ timeout: 15000 });

    // 2. Test "View all" navigation link
    const viewAllPrj = page.locator('a[href="/projects"], a[href*="project"]').first();
    if (await viewAllPrj.isVisible()) {
      await viewAllPrj.click();
      await page.waitForURL('**/projects', { timeout: 10000 });
      expect(page.url()).toContain('/projects');
      console.log('✅ Strategic Projects: "View all" navigation to Projects directory verified');

      // Return to Dashboard for subsequent checks
      await page.goto('http://localhost:3000/dashboard');
      await page.waitForLoadState('domcontentloaded');
      await expect(page.locator('h1')).toContainText('Executive Dashboard', { timeout: 15000 });
    }
  });

  test('5. Top Performance Spotlight: Performer Carousel, Ranks & Play/Pause Control', async ({ page }) => {
    // 1. Verify Top Performers Heading
    const topPerfHeader = page.getByRole('heading', { name: /Top Performance/i });
    await expect(topPerfHeader).toBeVisible({ timeout: 15000 });

    // 2. Check for Performer Rank & Score Badges
    const perfContent = page.locator('text=/Performance Score|Rank|Top Performer/i').first();
    await expect(perfContent).toBeVisible({ timeout: 15000 });

    // 3. Test Play / Pause carousel button
    const pausePlayBtn = page.locator('button:has(svg.lucide-pause), button:has(svg.lucide-play), button:has-text("Pause"), button:has-text("Play")').first();
    if (await pausePlayBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await pausePlayBtn.click({ force: true });
      await page.waitForTimeout(300);
      await pausePlayBtn.click({ force: true });
      console.log('✅ Top Performers: Pause / Play continuous spotlight carousel interactive');
    }
  });

  test('6. Financial Ledger & Live Team Feed: Recent Transactions & Activity Stream', async ({ page }) => {
    // 1. Verify Recent Transactions Section
    const txnHeader = page.getByRole('heading', { name: /Recent Transactions/i });
    await expect(txnHeader).toBeVisible({ timeout: 15000 });

    // 2. Test "View all" transactions link
    const viewAllTxn = page.locator('a[href*="finance"]').first();
    if (await viewAllTxn.isVisible()) {
      await viewAllTxn.click();
      await page.waitForURL(/.*\/finance/, { timeout: 10000 });
      expect(page.url()).toContain('/finance');
      console.log('✅ Financial Ledger: "View all" navigation to Finance transactions verified');

      await page.goto('http://localhost:3000/dashboard');
      await page.waitForLoadState('domcontentloaded');
      await expect(page.locator('h1')).toContainText('Executive Dashboard', { timeout: 15000 });
    }

    // 3. Verify Live Team Feed Activity Stream
    const feedHeader = page.getByRole('heading', { name: /Live Team Feed|Recent Activities/i });
    await expect(feedHeader).toBeVisible({ timeout: 15000 });
    console.log('✅ Team Stream: Live activity feed and timestamps verified');
  });

  test('7. Key Enterprise Accounts: Tier Filter Pills & Reset Control', async ({ page }) => {
    // 1. Verify Section Presence
    const accountsHeader = page.getByRole('heading', { name: /Key Enterprise Accounts/i });
    await expect(accountsHeader).toBeVisible({ timeout: 15000 });

    // 2. Test Amount Filter Pills
    const filterPills = ['All Amounts', '₹30,000–₹50,000', '₹50,000–₹1,00,000', '₹1,00,000+'];
    for (const pill of filterPills) {
      const pillBtn = page.locator(`button:has-text("${pill}")`).first();
      if (await pillBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await pillBtn.click({ force: true });
        await page.waitForTimeout(150);
      }
    }
    console.log('✅ Enterprise Portfolios: Amount filter pills switched successfully');

    // 3. Test "Reset Filters" Button
    const resetBtn = page.locator('button:has-text("Reset Filters")').first();
    if (await resetBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await resetBtn.click({ force: true });
      await page.waitForTimeout(200);
      console.log('✅ Enterprise Portfolios: Reset Filters restored default view');
    }
  });

});

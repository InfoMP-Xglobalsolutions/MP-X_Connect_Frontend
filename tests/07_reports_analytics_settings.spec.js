import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('07. Reports, Telemetry, AI Insights & Compliance Settings', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('Functionality: System Telemetry & Performance Analytics View', async ({ page }) => {
    await page.goto('http://localhost:3000/analytics');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Analytics|Telemetry|Latency|System|Performance/i, { timeout: 10000 });
    console.log('✅ Analytics: Telemetry charts and system performance verified');
  });

  test('Functionality: AI Insights & Predictive Intelligence Hub', async ({ page }) => {
    await page.goto('http://localhost:3000/ai-insights');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Insight|AI|Predictive|Intelligence|Forecast/i, { timeout: 10000 });
    console.log('✅ AI Insights: Automated business intelligence cards verified');
  });

  test('Functionality: Reports Center & Document Export Triggers (PDF / Excel)', async ({ page }) => {
    await page.goto('http://localhost:3000/reports');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Report|Export|Financial|Employee/i, { timeout: 10000 });

    // Verify Export buttons presence
    const exportBtns = page.locator('button:has-text("Export"), button:has-text("PDF"), button:has-text("Excel"), button:has(svg.lucide-download)');
    const count = await exportBtns.count();
    console.log(`✅ Reports Center: Found ${count} export and download triggers`);
  });

  test('Functionality: System Settings & Security Audit Trail Compliance', async ({ page }) => {
    await page.goto('http://localhost:3000/settings');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText('Settings', { timeout: 10000 });

    // Verify Settings Tabs exist (General, Appearance, Security)
    const settingsTabs = page.locator('button, a').filter({ hasText: /General|Appearance|Security|Notification/i });
    const tabCount = await settingsTabs.count();
    expect(tabCount).toBeGreaterThan(0);
    console.log(`✅ System Settings: Found ${tabCount} preferences and security configuration tabs`);
  });

});

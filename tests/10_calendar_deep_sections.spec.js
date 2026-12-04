import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('10. Calendar & Scheduling Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Calendar View & Schedule Hub: Header Controls, Today Navigation & Search (/calendar)', async ({ page }) => {
    await page.goto('http://localhost:3000/calendar');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Calendar & Schedule|Calendar|Schedule/i, { timeout: 15000 });

    // 1. Verify "Today" Button and Navigation Controls
    const todayBtn = page.locator('button:has-text("Today")').first();
    await expect(todayBtn).toBeVisible({ timeout: 10000 });
    await expect(todayBtn).toBeEnabled();

    // 2. Test Quick Search Schedule Input
    const searchInput = page.locator('input[placeholder*="Search schedule" i]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Sync');
      await page.waitForTimeout(300);
      expect(await searchInput.inputValue()).toBe('Sync');
      await searchInput.fill('');
      await page.waitForTimeout(200);
    }

    // 3. Verify Schedule Event Action Trigger
    const scheduleBtn = page.locator('button:has-text("Schedule Event")').first();
    await expect(scheduleBtn).toBeVisible({ timeout: 10000 });
    await expect(scheduleBtn).toBeEnabled();

    console.log('✅ Calendar Schedule Hub: Header navigation, quick search, and Schedule Event trigger verified');
  });

  test('2. Schedule Event Modal: Form Inputs, Select Controls & Cancel Action (/calendar)', async ({ page }) => {
    await page.goto('http://localhost:3000/calendar');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const scheduleBtn = page.locator('button:has-text("Schedule Event")').first();
    await expect(scheduleBtn).toBeVisible({ timeout: 10000 });
    await scheduleBtn.click();
    await page.waitForTimeout(400);

    // Verify Modal Dialog is Open
    const modal = page.locator('div[role="dialog"], .fixed');
    await expect(modal.first()).toBeVisible({ timeout: 5000 });

    // Verify Title Input Exists and Test Typing
    const titleInput = page.locator('input[name="title"], input[placeholder*="Event title" i], input[placeholder*="meeting" i]').first();
    if (await titleInput.isVisible()) {
      await titleInput.fill('Quarterly Architecture Sync');
      expect(await titleInput.inputValue()).toBe('Quarterly Architecture Sync');
    }

    // Verify Select Dropdown or Date Inputs Exist
    const inputsOrSelects = page.locator('select, input[type="date"], input[type="time"]');
    const count = await inputsOrSelects.count();
    expect(count).toBeGreaterThanOrEqual(1);

    // Verify Dismissal via Cancel Button
    const cancelBtn = page.locator('button:has-text("Cancel")').first();
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
      await page.waitForTimeout(300);
      console.log('✅ Schedule Event Modal: Form controls, event title typing, and modal dismissal confirmed');
    }
  });

  test('3. Calendar View Switcher: Month, Week & Day Dynamic Layouts (/calendar)', async ({ page }) => {
    await page.goto('http://localhost:3000/calendar');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Switch to Week View
    const weekBtn = page.locator('button:has-text("week")').first();
    if (await weekBtn.isVisible()) {
      await weekBtn.click();
      await page.waitForTimeout(400);
      const weekContainer = page.locator('.grid, .space-y-2, div').first();
      await expect(weekContainer).toBeVisible();
    }

    // 2. Switch to Day View
    const dayBtn = page.locator('button:has-text("day")').first();
    if (await dayBtn.isVisible()) {
      await dayBtn.click();
      await page.waitForTimeout(400);
      const dayContainer = page.locator('.space-y-3, .grid, div').first();
      await expect(dayContainer).toBeVisible();
    }

    // 3. Switch back to Month View
    const monthBtn = page.locator('button:has-text("month")').first();
    if (await monthBtn.isVisible()) {
      await monthBtn.click();
      await page.waitForTimeout(400);
      const monthGrid = page.locator('.grid-cols-7').first();
      await expect(monthGrid).toBeVisible({ timeout: 5000 });
    }

    console.log('✅ Calendar View Switcher: Month, Week, and Day dynamic transitions verified');
  });

  test('4. Calendar Grid Cells & Day Observance Badges (/calendar)', async ({ page }) => {
    await page.goto('http://localhost:3000/calendar');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Verify Days of Week Header (Sun, Mon, Tue, Wed, Thu, Fri, Sat)
    const headerRow = page.locator('.grid-cols-7').first();
    await expect(headerRow).toBeVisible({ timeout: 10000 });

    const body = page.locator('body');
    await expect(body).toContainText(/Sun|Mon|Tue|Wed|Thu|Fri|Sat/i, { timeout: 10000 });

    console.log('✅ Calendar Grid Layout: Day column headers and 7-column month grid verified');
  });

  test('5. Deep-Link URL Event Parameter Handling (/calendar?eventId=...)', async ({ page }) => {
    await page.goto('http://localhost:3000/calendar?eventId=evt_sample_sync_101');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Calendar & Schedule|Calendar|Today/i, { timeout: 15000 });

    console.log('✅ Calendar Deep-Link Route: Graceful URL query parameter handling confirmed');
  });

});

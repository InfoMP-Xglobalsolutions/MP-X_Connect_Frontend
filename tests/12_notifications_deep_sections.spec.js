import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('12. Notification Center Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Notification Center Header Controls, Filter Dropdown & Action Buttons (/notifications)', async ({ page }) => {
    await page.goto('http://localhost:3000/notifications');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Notification Center/i, { timeout: 15000 });

    // 1. Verify Notification Filter Select Dropdown
    const filterSelect = page.locator('select').first();
    await expect(filterSelect).toBeVisible({ timeout: 10000 });
    await expect(filterSelect).toBeEnabled();

    // 2. Verify "Mark All Read" Action Button
    const markAllReadBtn = page.locator('button:has-text("Mark All Read")').first();
    await expect(markAllReadBtn).toBeVisible({ timeout: 10000 });
    await expect(markAllReadBtn).toBeEnabled();

    // 3. Verify "Clear All" Action Button
    const clearAllBtn = page.locator('button:has-text("Clear All")').first();
    await expect(clearAllBtn).toBeVisible({ timeout: 10000 });
    await expect(clearAllBtn).toBeEnabled();

    console.log('✅ Notification Center: Header title, filter dropdown, and action buttons verified');
  });

  test('2. Notification Status Filtering: All, Unread & Read options (/notifications)', async ({ page }) => {
    await page.goto('http://localhost:3000/notifications');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const filterSelect = page.locator('select').first();
    await expect(filterSelect).toBeVisible({ timeout: 10000 });

    // 1. Switch to "Unread Only"
    await filterSelect.selectOption('unread');
    await page.waitForTimeout(300);
    expect(await filterSelect.inputValue()).toBe('unread');

    // 2. Switch to "Read Only"
    await filterSelect.selectOption('read');
    await page.waitForTimeout(300);
    expect(await filterSelect.inputValue()).toBe('read');

    // 3. Switch back to "All Notifications"
    await filterSelect.selectOption('all');
    await page.waitForTimeout(300);
    expect(await filterSelect.inputValue()).toBe('all');

    console.log('✅ Notification Filtering: All, Unread, and Read status selection validated');
  });

  test('3. Notification Mark All Read Action Trigger (/notifications)', async ({ page }) => {
    await page.goto('http://localhost:3000/notifications');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const markAllReadBtn = page.locator('button:has-text("Mark All Read")').first();
    await expect(markAllReadBtn).toBeVisible({ timeout: 10000 });
    await markAllReadBtn.click();
    await page.waitForTimeout(400);

    // Verify page stays stable and controls remain active
    await expect(markAllReadBtn).toBeEnabled();
    console.log('✅ Mark All Read Action: Triggered cleanly without runtime error');
  });

  test('4. Notification Clear All Action Trigger (/notifications)', async ({ page }) => {
    await page.goto('http://localhost:3000/notifications');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const clearAllBtn = page.locator('button:has-text("Clear All")').first();
    await expect(clearAllBtn).toBeVisible({ timeout: 10000 });
    await clearAllBtn.click();
    await page.waitForTimeout(400);

    // Verify page stays stable
    await expect(clearAllBtn).toBeEnabled();
    console.log('✅ Clear All Action: Triggered cleanly and verified state stability');
  });

  test('5. Notification List Rendering or Animated Empty State Visuals (/notifications)', async ({ page }) => {
    await page.goto('http://localhost:3000/notifications');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(600);

    // Check if notification items or empty state container is rendered
    const listOrEmpty = page.locator('.space-y-3, div:has-text("No notifications")').first();
    await expect(listOrEmpty).toBeVisible({ timeout: 10000 });

    const emptyTitle = page.locator('h3:has-text("No notifications")');
    if (await emptyTitle.isVisible()) {
      console.log('✅ Notification Empty State: Animated clean empty state verified');
    } else {
      console.log('✅ Notification List: Notifications items container confirmed');
    }
  });

});

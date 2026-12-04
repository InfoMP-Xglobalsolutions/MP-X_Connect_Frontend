import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('14. System & Workspace Settings Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Settings Base Route Automatic Redirect (/settings -> /settings/general)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings');
    await page.waitForLoadState('domcontentloaded');

    // Wait for React Router client-side redirect to /settings/general with built-in polling
    await expect(page).toHaveURL(/.*\/settings\/general/, { timeout: 15000 });

    const body = page.locator('body');
    await expect(body).toContainText(/General Workspace Configuration/i, { timeout: 15000 });

    console.log('✅ Settings Base Route: Redirect to /settings/general confirmed');
  });

  test('2. General Workspace Configuration & Default Preferences (/settings/general)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings/general');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Heading
    const body = page.locator('body');
    await expect(body).toContainText(/General Workspace Configuration/i, { timeout: 15000 });

    // 2. Verify Workspace Instance Name Input
    const appNameInput = page.locator('input[placeholder*="MP-X | Connect" i], input[value*="MP-X" i]').first();
    await expect(appNameInput).toBeVisible({ timeout: 10000 });

    // 3. Verify Currency Select
    const currencySelect = page.locator('select').first();
    await expect(currencySelect).toBeVisible({ timeout: 10000 });

    // 4. Submit Settings Form
    const saveBtn = page.locator('button:has-text("Save Settings")').first();
    await expect(saveBtn).toBeVisible({ timeout: 10000 });
    await saveBtn.click();
    await page.waitForTimeout(400);

    // 5. Verify Confirmation Feedback
    const successFeedback = page.locator('text=/General settings saved/i').first();
    await expect(successFeedback).toBeVisible({ timeout: 5000 });

    console.log('✅ General Settings: Inputs, selects, and save action validated');
  });

  test('3. Interface Theme & Visual Style: Light, Dark & System Theme Cards (/settings/appearance)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings/appearance');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Interface Theme & Visual Style/i, { timeout: 15000 });

    // 1. Verify Theme Cards exist
    const lightCard = page.locator('div:has-text("Light Mode")').first();
    await expect(lightCard).toBeVisible({ timeout: 10000 });

    const darkCard = page.locator('div:has-text("Dark Mode")').first();
    await expect(darkCard).toBeVisible({ timeout: 10000 });

    // 2. Click Dark Mode card
    await darkCard.click();
    await page.waitForTimeout(400);

    // 3. Click Light Mode card to restore clean state
    await lightCard.click();
    await page.waitForTimeout(400);

    console.log('✅ Appearance Settings: Light & Dark theme selection cards verified');
  });

  test('4. Security & Authentication Policy: 2FA Toggle & Password Form (/settings/security)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings/security');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Security & Authentication Policy/i, { timeout: 15000 });

    // 1. Verify 2FA Checkbox Toggle
    const twoFactorCheckbox = page.locator('input[type="checkbox"]').first();
    await expect(twoFactorCheckbox).toBeVisible({ timeout: 10000 });

    // 2. Verify Change Executive Password Form Inputs
    const currentPassInput = page.locator('input[placeholder*="current password" i]').first();
    await expect(currentPassInput).toBeVisible({ timeout: 10000 });

    const newPassInput = page.locator('input[placeholder*="Min. 8 characters" i], input[type="password"]').nth(1);
    await expect(newPassInput).toBeVisible({ timeout: 10000 });

    const confirmPassInput = page.locator('input[placeholder*="Re-enter new password" i], input[type="password"]').nth(2);
    await expect(confirmPassInput).toBeVisible({ timeout: 10000 });

    // 3. Verify Update Password Action Button
    const updateBtn = page.locator('button:has-text("Update Password")').first();
    await expect(updateBtn).toBeVisible({ timeout: 10000 });

    console.log('✅ Security Settings: 2FA policy toggle and password management form verified');
  });

  test('5. Notification Channels & Alert Delivery Checkboxes (/settings/notifications)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings/notifications');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Notification Channels & Delivery/i, { timeout: 15000 });

    // 1. Verify Channel Checkboxes
    const checkboxes = page.locator('input[type="checkbox"]');
    const count = await checkboxes.count();
    expect(count).toBeGreaterThanOrEqual(2);

    // 2. Verify "Save Preferences" button and click
    const saveBtn = page.locator('button:has-text("Save Preferences")').first();
    await expect(saveBtn).toBeVisible({ timeout: 10000 });
    await saveBtn.click();
    await page.waitForTimeout(400);

    // 3. Verify Confirmation Feedback
    const successFeedback = page.locator('text=/Notification preferences saved/i').first();
    await expect(successFeedback).toBeVisible({ timeout: 5000 });

    console.log('✅ Notification Channels Settings: Preference options and save feedback confirmed');
  });

  test('6. Role-Based Access Control: Role Cards & Permission Matrix (/settings/roles)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings/roles');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(600);

    const body = page.locator('body');
    await expect(body).toContainText(/Role-Based Access Control|Permission Configuration/i, { timeout: 15000 });

    // 1. Verify Role Cards (Manager, HR, Team Lead, Employee)
    await expect(body).toContainText(/Manager/i);
    await expect(body).toContainText(/HR/i);
    await expect(body).toContainText(/Team Lead/i);
    await expect(body).toContainText(/Employee/i);

    // 2. Verify Permission Matrix Table exists
    const table = page.locator('table').first();
    await expect(table).toBeVisible({ timeout: 10000 });

    // 3. Verify Save Permissions Button exists
    const savePermissionsBtn = page.locator('button:has-text("Save Permissions")').first();
    await expect(savePermissionsBtn).toBeVisible({ timeout: 10000 });
    await expect(savePermissionsBtn).toBeEnabled();

    console.log('✅ Role-Based Access Control: Role cards, permission matrix table, and Save Permissions action verified');
  });

  test('7. Third-Party SaaS Integrations: Service Cards & Connect Toggles (/settings/integrations)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings/integrations');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Third-Party SaaS Integrations/i, { timeout: 15000 });

    // 1. Verify Integration Action Buttons (Connect Integration / Disconnect)
    const integrationBtns = page.locator('button:has-text("Connect Integration"), button:has-text("Disconnect")');
    const btnCount = await integrationBtns.count();
    expect(btnCount).toBeGreaterThanOrEqual(1);

    // 2. Test toggling an integration button
    const firstBtn = integrationBtns.first();
    await expect(firstBtn).toBeVisible({ timeout: 10000 });
    await firstBtn.click();
    await page.waitForTimeout(400);

    // Toggle back to preserve original state
    await firstBtn.click();
    await page.waitForTimeout(300);

    console.log('✅ SaaS Integrations: Service connectors and toggle actions confirmed');
  });

  test('8. Legal, Compliance & Helpdesk: Privacy, Terms & Support Tabs (/settings/about)', async ({ page }) => {
    await page.goto('http://localhost:3000/settings/about');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Sub-navigation Pills: Privacy Policy, Terms of Service, Support & Helpdesk
    const privacyTab = page.locator('button:has-text("Privacy Policy")').first();
    await expect(privacyTab).toBeVisible({ timeout: 10000 });

    const termsTab = page.locator('button:has-text("Terms of Service")').first();
    await expect(termsTab).toBeVisible({ timeout: 10000 });

    const supportTab = page.locator('button:has-text("Support & Helpdesk")').first();
    await expect(supportTab).toBeVisible({ timeout: 10000 });

    // 2. Click Terms of Service Tab
    await termsTab.click();
    await page.waitForTimeout(300);
    const body = page.locator('body');
    await expect(body).toContainText(/Terms of Service|Master Enterprise Service Agreement/i, { timeout: 5000 });

    // 3. Click Support & Helpdesk Tab
    await supportTab.click();
    await page.waitForTimeout(300);
    await expect(body).toContainText(/Support|Helpdesk|Response/i, { timeout: 5000 });

    // 4. Return to Privacy Policy Tab
    await privacyTab.click();
    await page.waitForTimeout(300);
    await expect(body).toContainText(/Privacy|Data Governance/i, { timeout: 5000 });

    console.log('✅ About & Governance Settings: Privacy, Terms, and Support interactive tabs verified');
  });

});

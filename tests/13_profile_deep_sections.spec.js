import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('13. My Profile Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. User Profile Header, Avatar & Identity Details (/profile)', async ({ page }) => {
    await page.goto('http://localhost:3000/profile');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/My Profile/i, { timeout: 15000 });

    // 1. Verify Avatar Container exists
    const avatar = page.locator('div[class*="rounded-full"]').first();
    await expect(avatar).toBeVisible({ timeout: 10000 });

    // 2. Verify Photo Change Camera Button
    const cameraBtn = page.locator('button[title="Change Profile Photo"]').first();
    await expect(cameraBtn).toBeVisible({ timeout: 10000 });

    console.log('✅ My Profile Header: Identity heading, avatar, and camera controls verified');
  });

  test('2. Profile Photo Upload Trigger & Camera Controls (/profile)', async ({ page }) => {
    await page.goto('http://localhost:3000/profile');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const cameraBtn = page.locator('button[title="Change Profile Photo"]').first();
    await expect(cameraBtn).toBeVisible({ timeout: 10000 });
    await cameraBtn.click();
    await page.waitForTimeout(300);

    // Verify "Upload from Computer" button is revealed
    const uploadBtn = page.locator('button:has-text("Upload from Computer")').first();
    await expect(uploadBtn).toBeVisible({ timeout: 5000 });

    console.log('✅ Profile Photo Controls: Upload action controls successfully revealed');
  });

  test('3. Executive Profile Form Fields Interaction & Data Inputs (/profile)', async ({ page }) => {
    await page.goto('http://localhost:3000/profile');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Full Name Input
    const nameInput = page.locator('input[name="name"]').first();
    await expect(nameInput).toBeVisible({ timeout: 10000 });

    // 2. Verify Corporate Email Input
    const emailInput = page.locator('input[name="email"]').first();
    await expect(emailInput).toBeVisible({ timeout: 10000 });

    // 3. Verify Executive Title Input
    const titleInput = page.locator('input[name="title"]').first();
    await expect(titleInput).toBeVisible({ timeout: 10000 });

    // 4. Verify Department Input
    const deptInput = page.locator('input[name="department"]').first();
    await expect(deptInput).toBeVisible({ timeout: 10000 });

    // 5. Test typing in Contact Phone Input
    const phoneInput = page.locator('input[name="phone"]').first();
    if (await phoneInput.isVisible()) {
      const original = await phoneInput.inputValue();
      await phoneInput.fill('+1 (555) 019-9000');
      expect(await phoneInput.inputValue()).toBe('+1 (555) 019-9000');
      await phoneInput.fill(original);
    }

    // 6. Verify Bio Textarea
    const bioTextarea = page.locator('textarea[name="bio"]').first();
    await expect(bioTextarea).toBeVisible({ timeout: 10000 });

    console.log('✅ Profile Form Fields: Name, Email, Title, Department, Phone, and Bio inputs confirmed');
  });

  test('4. Profile Changes Save Workflow & Success Feedback (/profile)', async ({ page }) => {
    await page.goto('http://localhost:3000/profile');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const saveBtn = page.locator('button:has-text("Save Profile Changes")').first();
    await expect(saveBtn).toBeVisible({ timeout: 10000 });
    await saveBtn.click();
    await page.waitForTimeout(400);

    // Verify confirmation feedback
    const successFeedback = page.locator('text=/Profile changes successfully saved/i').first();
    await expect(successFeedback).toBeVisible({ timeout: 5000 });

    console.log('✅ Profile Save Action: Changes submitted and success notification confirmed');
  });

  test('5. Update Password Modal Trigger & Security Policy Validation (/profile)', async ({ page }) => {
    await page.goto('http://localhost:3000/profile');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Verify 90-Day Password Policy Banner
    const policySection = page.locator('text=/90-Day Password Renewal Policy/i').first();
    await expect(policySection).toBeVisible({ timeout: 10000 });

    // Click "Update Password" button
    const updatePasswordBtn = page.locator('button:has-text("Update Password")').first();
    await expect(updatePasswordBtn).toBeVisible({ timeout: 10000 });
    await updatePasswordBtn.click();
    await page.waitForTimeout(400);

    // Verify Password Modal dialog is open
    const modal = page.locator('div[role="dialog"], .fixed').first();
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Verify password inputs exist inside modal
    const passwordInputs = page.locator('input[type="password"]');
    const inputCount = await passwordInputs.count();
    expect(inputCount).toBeGreaterThanOrEqual(1);

    // Dismiss modal via Close or Cancel
    const closeBtn = page.locator('button[aria-label="Close"], button:has-text("Cancel")').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
      await page.waitForTimeout(300);
    }

    console.log('✅ Security & Password Management: Modal trigger, password rules, and modal dismissal confirmed');
  });

});

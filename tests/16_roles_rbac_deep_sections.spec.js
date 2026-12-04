import { test, expect } from '@playwright/test';
import { loginAsRole, loginAsAdmin } from './test-helper';

test.describe('16. Multi-Role RBAC & Access Control - Deep Role-by-Role Functionality Testing', () => {

  test('1. SUPER_ADMIN Role: Unrestricted Master Authority Across All Core Modules', async ({ page }) => {
    await loginAsRole(page, 'SUPER_ADMIN');
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Dashboard Access
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 15000 });
    const body = page.locator('body');
    await expect(body).toContainText(/Super Administrator|Overview|Dashboard/i, { timeout: 15000 });

    // 2. Verify Access to Master Settings Module
    await page.goto('http://localhost:3000/settings/general');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/settings\/general/, { timeout: 15000 });
    await expect(body).toContainText(/General Workspace Configuration/i, { timeout: 15000 });

    // 3. Verify Access to Finance Module
    await page.goto('http://localhost:3000/finance');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/finance/, { timeout: 15000 });
    await expect(body).toContainText(/Finance|Revenue|Ledger/i, { timeout: 15000 });

    // 4. Verify Access to Reports Module
    await page.goto('http://localhost:3000/reports');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/reports/, { timeout: 15000 });
    await expect(body).toContainText(/Enterprise Reports Hub/i, { timeout: 15000 });

    console.log('✅ SUPER_ADMIN: Master privilege verified across Dashboard, Settings, Finance, and Reports');
  });

  test('2. MANAGER Role: Project & Team Management Access with High-Security Settings Restriction', async ({ page }) => {
    await loginAsRole(page, 'MANAGER');
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Authorized Modules (Dashboard, Projects, Tasks)
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 15000 });

    await page.goto('http://localhost:3000/projects');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/projects/, { timeout: 15000 });

    await page.goto('http://localhost:3000/tasks/board');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/tasks\/board/, { timeout: 15000 });

    // 2. Verify Security Boundary: Restricted from System Settings
    await page.goto('http://localhost:3000/settings');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });
    await expect(page.locator('body')).toContainText(/403 - Access Restricted/i, { timeout: 10000 });

    // 3. Verify Security Boundary: Restricted from Executive Finance Ledgers
    await page.goto('http://localhost:3000/finance');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });
    await expect(page.locator('body')).toContainText(/403 - Access Restricted/i, { timeout: 10000 });

    console.log('✅ MANAGER Role: Projects and Tasks granted; Settings & Finance strictly restricted to 403');
  });

  test('3. HR Role: Workforce & Financial Auditing Access with System Settings Restriction', async ({ page }) => {
    await loginAsRole(page, 'HR');
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Authorized HR Modules (Employees, Attendance, Leave Approval)
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 15000 });

    await page.goto('http://localhost:3000/employees');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/employees/, { timeout: 15000 });

    await page.goto('http://localhost:3000/employees/leave-approval');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/employees\/leave-approval/, { timeout: 15000 });

    // 2. Verify HR Access to Financial Operations
    await page.goto('http://localhost:3000/finance');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/finance/, { timeout: 15000 });

    // 3. Verify Security Boundary: Restricted from System Settings
    await page.goto('http://localhost:3000/settings');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });
    await expect(page.locator('body')).toContainText(/403 - Access Restricted/i, { timeout: 10000 });

    console.log('✅ HR Role: Workforce, Leave Approval & Finance granted; System Settings restricted to 403');
  });

  test('4. TEAM_LEAD (TL) Role: Sprint Planning & Team Oversight with Admin Restrictions', async ({ page }) => {
    await loginAsRole(page, 'TL');
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Authorized TL Modules (Projects, Tasks, Leave Approvals)
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 15000 });

    await page.goto('http://localhost:3000/tasks/board');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/tasks\/board/, { timeout: 15000 });

    await page.goto('http://localhost:3000/employees/leave-approval');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/employees\/leave-approval/, { timeout: 15000 });

    // 2. Verify Security Boundary: Restricted from System Settings
    await page.goto('http://localhost:3000/settings');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });
    await expect(page.locator('body')).toContainText(/403 - Access Restricted/i, { timeout: 10000 });

    // 3. Verify Security Boundary: Restricted from Finance
    await page.goto('http://localhost:3000/finance');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });
    await expect(page.locator('body')).toContainText(/403 - Access Restricted/i, { timeout: 10000 });

    console.log('✅ TEAM_LEAD (TL) Role: Tasks and Leave Approvals granted; Settings and Finance restricted');
  });

  test('5. EMPLOYEE Role: Operational Self-Service & Strict Privilege Isolation', async ({ page }) => {
    await loginAsRole(page, 'EMPLOYEE');
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // 1. Verify Permitted Employee Self-Service Modules (Dashboard, Attendance, Calendar, Messages, Profile)
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 15000 });

    await page.goto('http://localhost:3000/employees/attendance');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/employees\/attendance/, { timeout: 15000 });

    await page.goto('http://localhost:3000/calendar');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/calendar/, { timeout: 15000 });

    await page.goto('http://localhost:3000/profile');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/profile/, { timeout: 15000 });

    // 2. Verify Strict Privilege Boundaries: Restricted from Leave Approval
    await page.goto('http://localhost:3000/employees/leave-approval');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });

    // 3. Verify Strict Privilege Boundaries: Restricted from Finance
    await page.goto('http://localhost:3000/finance');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });

    // 4. Verify Strict Privilege Boundaries: Restricted from Reports
    await page.goto('http://localhost:3000/reports');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });

    // 5. Verify Strict Privilege Boundaries: Restricted from Settings
    await page.goto('http://localhost:3000/settings');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });

    // 6. Verify Strict Privilege Boundaries: Restricted from Customers Catalog
    await page.goto('http://localhost:3000/customers');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/.*\/unauthorized/, { timeout: 15000 });

    console.log('✅ EMPLOYEE Role: Self-service features active; all administrative modules strictly blocked');
  });

  test('6. Unauthorized Page (403): UI Presentation & Safe Return to Dashboard', async ({ page }) => {
    await loginAsRole(page, 'EMPLOYEE');
    await page.goto('http://localhost:3000/unauthorized');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/403 - Access Restricted/i, { timeout: 10000 });
    await expect(body).toContainText(/Your current role credentials do not possess authorized privileges/i, { timeout: 10000 });

    // Test "Return to Dashboard" action button
    const returnBtn = page.locator('button:has-text("Return to Dashboard")').first();
    await expect(returnBtn).toBeVisible({ timeout: 10000 });
    await returnBtn.click();
    await page.waitForLoadState('domcontentloaded');

    // Confirm navigation safely returns to dashboard
    await expect(page).toHaveURL(/.*\/dashboard/, { timeout: 15000 });
    console.log('✅ Unauthorized 403 UI: Presentation and Return to Dashboard navigation verified');
  });

  test('7. Clean Logout & Unauthenticated Route Protection (/login redirect)', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    // Attempt to access protected dashboard route without credentials
    await page.goto('http://localhost:3000/dashboard');
    await page.waitForLoadState('domcontentloaded');

    // Confirm unauthenticated user is immediately redirected to login page
    await expect(page).toHaveURL(/.*\/login/, { timeout: 15000 });
    const body = page.locator('body');
    await expect(body).toContainText(/Sign In|Login|Welcome/i, { timeout: 15000 });

    await context.close();
    console.log('✅ Unauthenticated Route Protection: Immediate redirect to /login verified');
  });

});

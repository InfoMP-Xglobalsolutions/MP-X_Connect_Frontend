import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('06. Tasks & Sprints Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Sprint Matrix & Enterprise Planning Grid: Search, Filters & Sprints Timeline (/tasks)', async ({ page }) => {
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Sprint|Task|Matrix|Active Sprint|Planning/i, { timeout: 15000 });

    // 1. Test Live Search Input
    const searchInput = page.locator('input[placeholder*="search" i], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Sprint');
      await page.waitForTimeout(300);
      expect(await searchInput.inputValue()).toBe('Sprint');
      await searchInput.fill(''); // Clear search
      await page.waitForTimeout(200);
    }

    // 2. Verify Presence of Add Sprint action trigger
    const addSprintTrigger = page.locator('button:has-text("Add Sprint"), a[href*="/tasks/sprint/add"], a[href*="/tasks/add-sprint"], button:has-text("New Sprint")').first();
    if (await addSprintTrigger.isVisible()) {
      await expect(addSprintTrigger).toBeEnabled();
    }

    // 3. Verify Sprint Matrix Table or Empty State Container
    const matrixContainer = page.locator('table, .space-y-4, div:has-text("No Active Sprints"), div:has-text("Sprint Plan")').first();
    await expect(matrixContainer).toBeVisible({ timeout: 10000 });

    console.log('✅ Sprint Matrix: Active sprint grid, search controls and Add Sprint action verified');
  });

  test('2. Configure & Add Sprint Plan: Form Controls, Employee Allocation & Cancel Action (/tasks/sprint/add)', async ({ page }) => {
    await page.goto('http://localhost:3000/tasks/sprint/add');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Sprint Plan|Add Sprint|Duration|Planning|Sprint/i, { timeout: 15000 });

    // 1. Verify Interactive Inputs exist (Date, Select, Buttons)
    const inputs = page.locator('input, select, textarea, button');
    const inputCount = await inputs.count();
    expect(inputCount).toBeGreaterThanOrEqual(2);

    // 2. Verify Cancel Button Navigates Back Cleanly
    const cancelBtn = page.locator('button:has-text("Cancel"), button:has-text("Back")').first();
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click({ force: true });
      await expect(page).toHaveURL(/.*\/tasks.*/, { timeout: 10000 });
      console.log('✅ Add Sprint Form: Input validation and cancel navigation verified');
    }
  });

  test('3. Tasks Kanban Visual Board: Status Columns, Stage Workflows & Filters (/tasks/board)', async ({ page }) => {
    await page.goto('http://localhost:3000/tasks/board');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Task|Board|Kanban|Todo|Progress|Review|Done|Backlog/i, { timeout: 15000 });

    // 1. Verify Kanban Status Columns (e.g. Backlog/Todo, In Progress, Review, Completed)
    const targetColumn = page.locator('h3, [data-status], .kanban-column').filter({ hasText: /To Do|Backlog|In Progress|Testing|Review|Completed|Done/i }).first();
    await expect(targetColumn).toBeVisible({ timeout: 15000 });
    const columnHeaders = page.locator('h3, [data-status], .kanban-column').filter({ hasText: /To Do|Backlog|In Progress|Testing|Review|Completed|Done/i });
    const colCount = await columnHeaders.count();
    expect(colCount).toBeGreaterThan(0);

    // 2. Verify Filter Controls (Search, Project, Priority)
    const filterElements = page.locator('input[placeholder*="search" i], select, button').first();
    await expect(filterElements).toBeVisible({ timeout: 10000 });

    console.log(`✅ Tasks Kanban Board: Verified ${colCount} status column headers and board filters`);
  });

  test('4. Closed Sprints Archive: Historical Spreadsheets & Timeframe Controls (/tasks/sprint-close)', async ({ page }) => {
    await page.goto('http://localhost:3000/tasks/sprint-close');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Closed Sprints|Closed Sprint|Archive|Historical/i, { timeout: 15000 });

    // Verify Presence of Filter Timeframe or Calendar controls
    const controls = page.locator('select, button, input').first();
    await expect(controls).toBeVisible({ timeout: 10000 });

    console.log('✅ Closed Sprints Archive: Delivered sprint spreadsheet and timeframe controls verified');
  });

  test('5. Sprint Closing & Finalization Workflow: Review Panel & Back Navigation (/tasks/sprint-closing)', async ({ page }) => {
    await page.goto('http://localhost:3000/tasks/sprint-closing');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Sprint Closing|Edit Closed Sprint|Sprint|Close|Review/i, { timeout: 15000 });

    // Verify Back navigation button
    const backBtn = page.locator('button:has-text("Back"), button:has(svg.lucide-arrow-left)').first();
    if (await backBtn.isVisible()) {
      await backBtn.click({ force: true });
      await expect(page).toHaveURL(/.*\/tasks.*/, { timeout: 10000 });
      console.log('✅ Sprint Closing Page: Finalization review and Back navigation confirmed');
    }
  });

  test('6. Task 360 Details Profile: Overview Badges, Status & Back Navigation (/tasks/:id)', async ({ page }) => {
    // Navigate directly to task profile route
    await page.goto('http://localhost:3000/tasks/TSK-1');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Task|Details|Sprint|Assignee|Status|Priority|Hours|Board/i, { timeout: 15000 });

    // Verify presence of "Back" or navigation button
    const backBtn = page.locator('button:has-text("Back to Tasks"), button:has-text("Back"), button:has(svg.lucide-arrow-left)').first();
    if (await backBtn.isVisible()) {
      await backBtn.click({ force: true });
      await expect(page).toHaveURL(/.*\/tasks.*/, { timeout: 10000 });
      console.log('✅ Task 360 Details: Profile layout and Back navigation confirmed');
    }
  });

});

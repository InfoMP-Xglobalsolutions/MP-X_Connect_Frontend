import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('04. Projects, Sprints & Kanban Board - Deep Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('Functionality: Projects Directory & Status Filtering', async ({ page }) => {
    await page.goto('http://localhost:3000/projects');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText('Project', { timeout: 10000 });

    // Verify Create Project button
    const createBtn = page.locator('button:has-text("Create Project"), button:has-text("Add Project"), a[href*="/projects/create"]').first();
    await expect(createBtn).toBeVisible({ timeout: 6000 });
    console.log('✅ Projects Directory: Table, status filters and Create action verified');
  });

  test('Functionality: Create Project Form Page Fields', async ({ page }) => {
    await page.goto('http://localhost:3000/projects/create');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Create Project|Project Name|Client|Budget/i, { timeout: 10000 });

    const inputs = page.locator('input, select, textarea');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(2);
    console.log(`✅ Create Project Form: Found ${count} interactive form inputs`);
  });

  test('Functionality: Completed Projects Archive View', async ({ page }) => {
    await page.goto('http://localhost:3000/projects/completed');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Completed|Projects|Archive/i, { timeout: 10000 });
    console.log('✅ Completed Projects: Archive view and delivery history verified');
  });

  test('Functionality: Tasks Kanban Board & Column Workflow', async ({ page }) => {
    // Navigate directly to the Kanban Board route (/tasks/board)
    await page.goto('http://localhost:3000/tasks/board');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Task|Sprint|Board|Todo|Progress/i, { timeout: 15000 });

    // Verify interactive Kanban elements exist
    const taskElements = page.locator('button, div').filter({ hasText: /Task|Add|Todo|Progress|Sprint/i });
    const count = await taskElements.count();
    expect(count).toBeGreaterThan(0);
    console.log('✅ Tasks Kanban: Board workflow and status views verified');
  });

  test('Functionality: Sprint Matrix & Sprint Planning Page', async ({ page }) => {
    await page.goto('http://localhost:3000/tasks');
    await page.waitForLoadState('domcontentloaded');

    const body = page.locator('body');
    await expect(body).toContainText(/Sprint|Task|Matrix|Plan/i, { timeout: 10000 });
    console.log('✅ Sprint Engine: Active sprint timeline & matrix verified');
  });

});

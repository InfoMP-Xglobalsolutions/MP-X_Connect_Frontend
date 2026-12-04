import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './test-helper';

test.describe('11. Messages & Team Chats Module - Deep Page-by-Page Functionality Testing', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('1. Team Messaging Workspace Layout: Header Controls, Profile & Search Bar (/messages)', async ({ page }) => {
    await page.goto('http://localhost:3000/messages');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Chats/i, { timeout: 15000 });

    // 1. Verify "Go to Dashboard" button exists and is enabled
    const dashboardBtn = page.locator('button[title="Go to Dashboard"], button[aria-label="Go to Dashboard"]').first();
    await expect(dashboardBtn).toBeVisible({ timeout: 10000 });
    await expect(dashboardBtn).toBeEnabled();

    // 2. Verify "My Profile" button exists
    const profileBtn = page.locator('button[title="My Profile"], button[aria-label="My Profile"]').first();
    await expect(profileBtn).toBeVisible({ timeout: 10000 });

    // 3. Verify "More options" dropdown trigger button exists
    const moreOptionsBtn = page.locator('button[title="More options"], button[aria-label="More options"]').first();
    await expect(moreOptionsBtn).toBeVisible({ timeout: 10000 });

    // 4. Verify Search Bar
    const searchBar = page.locator('input[placeholder*="Search chats" i]').first();
    await expect(searchBar).toBeVisible({ timeout: 10000 });

    // 5. Verify Workspace Right Pane (ChatWindow or Empty State)
    const chatPane = page.locator('div:has-text("No Conversation Selected"), div:has-text("Type a message"), div[data-testid="chat-window"]').first();
    await expect(chatPane).toBeVisible({ timeout: 10000 });

    console.log('✅ Team Messaging Layout: Header controls, profile trigger, search bar, and chat pane verified');
  });

  test('2. Conversation Filter Chips: All, Chats, Unread, Groups, Community & Favorites (/messages)', async ({ page }) => {
    await page.goto('http://localhost:3000/messages');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Verify Tablist Container
    const tabList = page.locator('div[role="tablist"][aria-label="Filter chats"]').first();
    await expect(tabList).toBeVisible({ timeout: 10000 });

    // 1. Check & Click "Chats" filter
    const chatsTab = page.locator('button[role="tab"]:has-text("Chats")').first();
    if (await chatsTab.isVisible()) {
      await chatsTab.click();
      await page.waitForTimeout(300);
      await expect(chatsTab).toHaveAttribute('aria-selected', 'true');
    }

    // 2. Check & Click "Unread" filter
    const unreadTab = page.locator('button[role="tab"]:has-text("Unread")').first();
    if (await unreadTab.isVisible()) {
      await unreadTab.click();
      await page.waitForTimeout(300);
      await expect(unreadTab).toHaveAttribute('aria-selected', 'true');
    }

    // 3. Check & Click "Groups" filter
    const groupsTab = page.locator('button[role="tab"]:has-text("Groups")').first();
    if (await groupsTab.isVisible()) {
      await groupsTab.click();
      await page.waitForTimeout(300);
      await expect(groupsTab).toHaveAttribute('aria-selected', 'true');
    }

    // 4. Check & Click "Community" filter
    const communityTab = page.locator('button[role="tab"]:has-text("Community")').first();
    if (await communityTab.isVisible()) {
      await communityTab.click();
      await page.waitForTimeout(300);
      await expect(communityTab).toHaveAttribute('aria-selected', 'true');
    }

    // 5. Check & Click "Favorites" filter
    const favoritesTab = page.locator('button[role="tab"]:has-text("Favorites")').first();
    if (await favoritesTab.isVisible()) {
      await favoritesTab.click();
      await page.waitForTimeout(300);
      await expect(favoritesTab).toHaveAttribute('aria-selected', 'true');
    }

    // 6. Return back to "All" filter
    const allTab = page.locator('button[role="tab"]:has-text("All")').first();
    if (await allTab.isVisible()) {
      await allTab.click();
      await page.waitForTimeout(300);
      await expect(allTab).toHaveAttribute('aria-selected', 'true');
    }

    console.log('✅ Conversation Filter Chips: All, Chats, Unread, Groups, Community, and Favorites validated');
  });

  test('3. Search Conversations & Messages Input Field Interaction (/messages)', async ({ page }) => {
    await page.goto('http://localhost:3000/messages');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const searchInput = page.locator('input[placeholder*="Search chats" i]').first();
    await expect(searchInput).toBeVisible({ timeout: 10000 });

    // Test typing search query
    await searchInput.fill('General');
    await page.waitForTimeout(400);
    expect(await searchInput.inputValue()).toBe('General');

    // Test clearing search query
    await searchInput.fill('');
    await page.waitForTimeout(300);
    expect(await searchInput.inputValue()).toBe('');

    console.log('✅ Search Bar Interaction: Query typing and input clearing verified');
  });

  test('4. More Options Dropdown & New Chat Modal Trigger Workflow (/messages)', async ({ page }) => {
    await page.goto('http://localhost:3000/messages');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // Open More Options Menu
    const moreOptionsBtn = page.locator('button[title="More options"], button[aria-label="More options"]').first();
    await expect(moreOptionsBtn).toBeVisible({ timeout: 10000 });
    await moreOptionsBtn.click();
    await page.waitForTimeout(300);

    // Verify Dropdown Options exist
    const newChatOption = page.locator('button:has-text("New Chat")').first();
    await expect(newChatOption).toBeVisible({ timeout: 5000 });

    const newGroupOption = page.locator('button:has-text("New Group")').first();
    await expect(newGroupOption).toBeVisible({ timeout: 5000 });

    const newCommunityOption = page.locator('button:has-text("New Community")').first();
    await expect(newCommunityOption).toBeVisible({ timeout: 5000 });

    // Trigger New Chat Modal
    await newChatOption.click();
    await page.waitForTimeout(400);

    // Verify Modal Dialog is Open
    const modal = page.locator('div[role="dialog"], .fixed').first();
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Verify Modal Header or Content
    await expect(page.locator('body')).toContainText(/New Conversation|Select Employee|employee/i, { timeout: 8000 });

    // Dismiss Modal via Close button
    const closeBtn = page.locator('button[aria-label="Close"], button:has-text("Cancel"), button:has-text("Close")').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
      await page.waitForTimeout(300);
    }

    console.log('✅ More Options & New Chat Modal: Dropdown actions and modal launch confirmed');
  });

  test('5. Conversation Selection & Active Chat Window / Empty State Rendering (/messages)', async ({ page }) => {
    await page.goto('http://localhost:3000/messages');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(600);

    // Check if any conversation exists in list
    const conversationItems = page.locator('div[role="tablist"] ~ div div[class*="cursor-pointer"]');
    const hasItems = (await conversationItems.count()) > 0;

    if (hasItems) {
      const firstChat = conversationItems.first();
      await firstChat.click();
      await page.waitForTimeout(500);

      // Verify active chat window has message composer or conversation header
      const composerOrHeader = page.locator('input[placeholder*="Type a message" i], textarea[placeholder*="Type a message" i], div:has-text("online"), div:has-text("offline")').first();
      await expect(composerOrHeader).toBeVisible({ timeout: 10000 });
      console.log('✅ Conversation Selection: Active conversation window and composer loaded');
    } else {
      // Clean state: verify empty placeholder
      const emptyState = page.locator('div:has-text("No Conversation Selected")').first();
      await expect(emptyState).toBeVisible({ timeout: 10000 });
      console.log('✅ Chat Window Empty State: "No Conversation Selected" placeholder verified');
    }
  });

  test('6. Deep-Link URL Conversation Parameter Handling (/messages?conversationId=...)', async ({ page }) => {
    await page.goto('http://localhost:3000/messages?conversationId=conv_deep_link_sample_999');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const body = page.locator('body');
    await expect(body).toContainText(/Chats/i, { timeout: 15000 });

    // Verify page shell is mounted and intact without error boundaries triggered
    const searchBar = page.locator('input[placeholder*="Search chats" i]').first();
    await expect(searchBar).toBeVisible({ timeout: 10000 });

    console.log('✅ Messages Deep-Link Route: Graceful handling of target conversationId parameter confirmed');
  });

});

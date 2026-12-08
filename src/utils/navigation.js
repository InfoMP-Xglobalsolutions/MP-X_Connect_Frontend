/**
 * Navigation utility for MP-X Dashboard and Messages multi-tab/window management.
 * Provides browser-safe named window switching, tab activation, opener retention,
 * document title synchronization, and graceful fallbacks.
 */

export const DASHBOARD_WINDOW_NAME = 'mpx-dashboard';
export const MESSAGES_WINDOW_NAME = 'mpx-messages';
export const NAV_BROADCAST_CHANNEL = 'mpx_navigation_channel';

/**
 * Returns the expected tab title for Dashboard based on the user's role.
 * @param {string} [role]
 * @returns {string}
 */
export const getDashboardTitle = (role) => {
  const normRole = (role || '').toUpperCase().trim();
  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'SUPERADMIN'].includes(normRole);
  return isAdmin ? 'Executive Dashboard | MP-X' : 'Employee Dashboard | MP-X';
};

/**
 * Opens or focuses the Messages window/tab from the Dashboard.
 * Ensures the current Dashboard window is named 'mpx-dashboard',
 * and targets the named window 'mpx-messages' while retaining window.opener.
 */
export const openOrFocusMessages = (navigate, convId) => {
  const navFn = typeof navigate === 'function' ? navigate : null;
  const conversationId = typeof navigate === 'string' ? navigate : convId;
  const targetUrl = conversationId ? `/messages?conversationId=${conversationId}` : '/messages';

  try {
    window.name = DASHBOARD_WINDOW_NAME;
  } catch (err) {
    // Ignore window.name assignment error
  }

  // 1. Notify any existing Messages tab via BroadcastChannel
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel(NAV_BROADCAST_CHANNEL);
      channel.postMessage({ type: 'ACTIVATE_MESSAGES', conversationId });
      channel.close();
    }
  } catch (err) {
    // Ignore
  }

  // 2. Open or focus the named window 'mpx-messages'
  // Use HashRouter URL (#/messages) anchored to current origin+pathname so GitHub Pages,
  // subpath deployments, and page refreshes NEVER hit server 404.
  const hashRoute = conversationId
    ? `#/messages?conversationId=${encodeURIComponent(conversationId)}`
    : '#/messages';
  const baseHref =
    typeof window !== 'undefined' && window.location
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const fullUrl = `${baseHref}${hashRoute}`;

  let msgWin = null;
  let popupOpened = false;
  try {
    msgWin = window.open(fullUrl, MESSAGES_WINDOW_NAME);
    if (msgWin && !msgWin.closed) {
      msgWin.focus();
      popupOpened = true;
    }
  } catch (err) {
    console.warn('Failed to open or focus messages window via window.open:', err);
  }

  // 3. Fallback: if window.open was blocked, navigate via React Router (avoids full reload / 404)
  if (!popupOpened) {
    if (navFn) {
      navFn(targetUrl);
    } else {
      window.location.hash = hashRoute;
    }
  }
};

/**
 * Handles navigation from Messages to Dashboard.
 * 
 * 1. Checks whether an existing browser tab/window already has the MP-X Dashboard open:
 *    - Checks window.opener (if valid, not closed, and on same origin).
 *    - Sends an activation ping via BroadcastChannel so any open Dashboard tab focuses itself.
 * 2. If an existing Dashboard tab is available, focuses/activates it.
 * 3. Does NOT create duplicate tabs: Uses the named browsing context 'mpx-dashboard'.
 * 4. Safely closes the current /messages tab if it was opened as a separate tab/window
 *    and it is safe/allowed by the browser.
 * 5. If closing the tab is not allowed by the browser (e.g. direct navigation where window.close
 *    is blocked by the browser sandbox), or if window.open was blocked by a popup blocker:
 *    Falls back gracefully by navigating the current tab to /dashboard and updating document.title immediately.
 * 
 * @param {Function} [navigate] - React Router navigate function
 * @param {string} [role] - Current user role ('EMPLOYEE', 'SUPER_ADMIN', etc.)
 */
export const openOrFocusDashboard = (navigate, role) => {
  const dashboardUrl = '/dashboard';
  const dashboardHash = '#/dashboard';
  const baseHref =
    typeof window !== 'undefined' && window.location
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const fullDashboardUrl = `${baseHref}${dashboardHash}`;
  const dashboardTitle = getDashboardTitle(role);

  // 1. Notify any existing Dashboard tabs via BroadcastChannel
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel(NAV_BROADCAST_CHANNEL);
      channel.postMessage({ type: 'ACTIVATE_DASHBOARD' });
      channel.close();
    }
  } catch (err) {
    // Ignore BroadcastChannel errors
  }

  // 2. Check if window.opener is available and belongs to our same origin
  let openerHandled = false;
  try {
    if (window.opener && !window.opener.closed) {
      if (window.opener.location.origin === window.location.origin) {
        if (!window.opener.location.hash.includes('#/dashboard') && !window.opener.location.pathname.startsWith('/dashboard')) {
          window.opener.location.hash = dashboardHash;
        }
        window.opener.focus();
        openerHandled = true;
      }
    }
  } catch (err) {
    // Cross-origin access restriction if opener was navigated away
  }

  // If opener successfully handled and focused the dashboard tab, attempt to close current tab
  if (openerHandled) {
    try {
      window.close();
      return;
    } catch (err) {
      // Fall through if window.close failed
    }
  }

  // 3. Open or focus the named window 'mpx-dashboard'
  let dashWin = null;
  try {
    dashWin = window.open(fullDashboardUrl, DASHBOARD_WINDOW_NAME);
    if (dashWin) {
      dashWin.focus();
    }
  } catch (err) {
    console.warn('window.open to named dashboard window failed:', err);
  }

  // 4. Try closing current window if script-opened
  try {
    window.close();
  } catch (err) {
    // Ignore
  }

  // 5. Fallback for popup blocker or unclosed direct tab
  // If window.open was blocked (dashWin is null):
  if (!dashWin) {
    document.title = dashboardTitle;
    if (navigate) {
      navigate(dashboardUrl);
    } else {
      window.location.hash = dashboardHash;
    }
    return;
  }

  // If dashWin was created/focused, but this tab wasn't closed by window.close()
  // (e.g. direct navigation where the browser blocks script window.close):
  setTimeout(() => {
    if (!window.closed && !window.opener) {
      document.title = dashboardTitle;
      if (navigate) {
        navigate(dashboardUrl);
      } else {
        window.location.hash = dashboardHash;
      }
    }
  }, 150);
};

import { createSlice } from '@reduxjs/toolkit';

const getCurrentUserKey = (passedKey) => {
  if (passedKey) return passedKey;
  try {
    const saved = sessionStorage.getItem('mpx_auth_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.role === 'SUPER_ADMIN' || parsed?.role === 'ADMIN') return 'ADMIN';
      return parsed?.email || parsed?.username || parsed?.name || parsed?.role || 'EMPLOYEE';
    }
  } catch (e) {}
  return 'ADMIN';
};

const getInitialClearedAt = (userKey) => {
  try {
    const key = getCurrentUserKey(userKey);
    return Number(localStorage.getItem(`mpx_notif_cleared_at_${key}`) || 0);
  } catch (e) {
    return 0;
  }
};

const getInitialClearedIds = (userKey) => {
  try {
    const key = getCurrentUserKey(userKey);
    return JSON.parse(localStorage.getItem(`mpx_cleared_notif_ids_${key}`) || '[]');
  } catch (e) {
    return [];
  }
};

const getInitialDeletedIds = (userKey) => {
  try {
    const key = getCurrentUserKey(userKey);
    return JSON.parse(localStorage.getItem(`mpx_deleted_notif_ids_${key}`) || '[]');
  } catch (e) {
    return [];
  }
};

const getInitialReadIds = (userKey) => {
  try {
    const key = getCurrentUserKey(userKey);
    return JSON.parse(localStorage.getItem(`mpx_read_notif_ids_${key}`) || '[]');
  } catch (e) {
    return [];
  }
};

const parseTimestamp = (str) => {
  if (!str) return 0;
  const ddmmyyyy = str.match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
  if (ddmmyyyy) {
    let [_, day, month, year, hours, mins, ampm] = ddmmyyyy;
    hours = parseInt(hours, 10);
    mins = parseInt(mins, 10);
    if (ampm) {
      if (ampm.toUpperCase() === 'PM' && hours < 12) hours += 12;
      if (ampm.toUpperCase() === 'AM' && hours === 12) hours = 0;
    }
    return new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10), hours, mins).getTime();
  }
  const parsed = new Date(str).getTime();
  return isNaN(parsed) ? 0 : parsed;
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    notifications: [],
    filter: 'all', // all | unread | read
  },
  reducers: {
    setNotifications: (state, action) => {
      let list = [];
      let passedUserKey = null;

      if (Array.isArray(action.payload)) {
        list = action.payload;
      } else if (action.payload && action.payload.notifications) {
        list = action.payload.notifications;
        passedUserKey = action.payload.userKey;
      }

      const userKey = getCurrentUserKey(passedUserKey);
      const clearedAt = getInitialClearedAt(userKey);
      const clearedIds = getInitialClearedIds(userKey);
      const deletedIds = getInitialDeletedIds(userKey);
      const readIds = getInitialReadIds(userKey).map(String);

      state.notifications = list
        .filter((n) => {
          const nid = String(n.notification_id || n.id);
          if (deletedIds.includes(nid) || deletedIds.includes(String(n.id)) || (n.notification_id && deletedIds.includes(String(n.notification_id)))) {
            return false;
          }
          if (clearedIds.includes(nid) || clearedIds.includes(String(n.id)) || (n.notification_id && clearedIds.includes(String(n.notification_id)))) {
            return false;
          }
          if (clearedAt > 0) {
            const timeStr = n.created_at || n.timestamp;
            const notifTime = parseTimestamp(timeStr);
            if (notifTime > 0 && notifTime <= clearedAt) {
              return false;
            }
          }
          return true;
        })
        .map((n) => {
          const nid = String(n.notification_id || n.id);
          const isRead = n.isRead || readIds.includes(nid) || readIds.includes(String(n.id)) || (n.notification_id && readIds.includes(String(n.notification_id)));
          if (n.isRead && !readIds.includes(nid)) {
            readIds.push(nid);
          }
          return {
            ...n,
            isRead: !!isRead,
          };
        })
        .sort((a, b) => {
          const timeA = parseTimestamp(a.created_at || a.timestamp);
          const timeB = parseTimestamp(b.created_at || b.timestamp);
          if (timeA !== timeB) {
            return timeB - timeA;
          }
          return String(b.notification_id || b.id).localeCompare(String(a.notification_id || a.id));
        });

      try {
        localStorage.setItem(`mpx_read_notif_ids_${userKey}`, JSON.stringify(readIds));
      } catch (e) {}
    },
    markAsRead: (state, action) => {
      let notifId = action.payload;
      let passedUserKey = null;

      if (typeof action.payload === 'object' && action.payload !== null) {
        notifId = action.payload.id || action.payload.notification_id;
        passedUserKey = action.payload.userKey;
      }

      const userKey = getCurrentUserKey(passedUserKey);
      const readIds = getInitialReadIds(userKey).map(String);

      const targetIdStr = String(notifId);

      const item = state.notifications.find(
        (n) => String(n.id) === targetIdStr || String(n.notification_id) === targetIdStr
      );
      if (item) item.isRead = true;

      if (notifId && !readIds.includes(targetIdStr)) {
        readIds.push(targetIdStr);
        if (item && item.id && !readIds.includes(String(item.id))) {
          readIds.push(String(item.id));
        }
        if (item && item.notification_id && !readIds.includes(String(item.notification_id))) {
          readIds.push(String(item.notification_id));
        }
        try {
          localStorage.setItem(`mpx_read_notif_ids_${userKey}`, JSON.stringify(readIds));
        } catch (e) {}
      }
    },
    markAllAsRead: (state, action) => {
      const userKey = getCurrentUserKey(action.payload);
      const readIds = getInitialReadIds(userKey);

      state.notifications.forEach((n) => {
        n.isRead = true;
        const nid = n.notification_id || n.id;
        if (nid && !readIds.includes(nid)) {
          readIds.push(nid);
        }
      });

      try {
        localStorage.setItem(`mpx_read_notif_ids_${userKey}`, JSON.stringify(readIds));
      } catch (e) {}
    },
    deleteNotification: (state, action) => {
      let notifId = action.payload;
      let passedUserKey = null;

      if (typeof action.payload === 'object' && action.payload !== null) {
        notifId = action.payload.id;
        passedUserKey = action.payload.userKey;
      }

      const userKey = getCurrentUserKey(passedUserKey);
      const deletedIds = getInitialDeletedIds(userKey);

      state.notifications = state.notifications.filter((n) => n.id !== notifId && n.notification_id !== notifId);
      if (!deletedIds.includes(notifId)) {
        deletedIds.push(notifId);
        try {
          localStorage.setItem(`mpx_deleted_notif_ids_${userKey}`, JSON.stringify(deletedIds));
        } catch (e) {}
      }
    },
    clearAllNotifications: (state, action) => {
      const userKey = getCurrentUserKey(action.payload);
      const now = Date.now();

      const currentIds = state.notifications.map((n) => n.notification_id || n.id).filter(Boolean);
      const clearedIds = getInitialClearedIds(userKey);
      currentIds.forEach((id) => {
        if (!clearedIds.includes(id)) {
          clearedIds.push(id);
        }
      });

      try {
        localStorage.setItem(`mpx_cleared_notif_ids_${userKey}`, JSON.stringify(clearedIds));
        localStorage.setItem(`mpx_notif_cleared_at_${userKey}`, now.toString());
      } catch (e) {}

      state.notifications = [];
    },
    toggleSaveNotification: (state, action) => {
      let notifId = action.payload;
      if (typeof action.payload === 'object' && action.payload !== null) {
        notifId = action.payload.id;
      }
      const item = state.notifications.find((n) => n.id === notifId || n.notification_id === notifId);
      if (item) {
        item.isSaved = !item.isSaved;
      }
    },
    addNotification: (state, action) => {
      const payload = action.payload || {};
      const nid = String(payload.notification_id || payload.id || `NOTIF-${Date.now()}`);
      const userKey = getCurrentUserKey(payload.userKey);
      const readIds = getInitialReadIds(userKey).map(String);
      const deletedIds = getInitialDeletedIds(userKey).map(String);
      const clearedIds = getInitialClearedIds(userKey).map(String);

      if (deletedIds.includes(nid) || clearedIds.includes(nid)) {
        return;
      }

      const existingIndex = state.notifications.findIndex(
        (n) => String(n.notification_id || n.id) === nid
      );
      if (existingIndex >= 0) {
        const existing = state.notifications[existingIndex];
        const isRead = existing.isRead || payload.isRead || readIds.includes(nid);
        state.notifications[existingIndex] = {
          ...existing,
          ...payload,
          isRead: !!isRead,
        };
        return;
      }

      const isRead = payload.isRead || readIds.includes(nid);
      state.notifications.unshift({
        ...payload,
        id: nid,
        notification_id: nid,
        timestamp: payload.timestamp || payload.timestamp_label || 'Just now',
        isRead: !!isRead,
        isSaved: !!payload.isSaved,
      });
    },
    setNotificationFilter: (state, action) => {
      state.filter = action.payload;
    },
  },
});

export const {
  setNotifications,
  markAsRead,
  markAllAsRead,
  toggleSaveNotification,
  deleteNotification,
  clearAllNotifications,
  addNotification,
  setNotificationFilter,
} = notificationSlice.actions;

export default notificationSlice.reducer;

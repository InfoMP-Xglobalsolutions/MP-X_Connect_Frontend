import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  FolderKanban,
  Users,
  Layers,
  X,
  ExternalLink,
  MessageSquare,
  Calendar,
  DollarSign,
  Clock,
} from '@/icons/pageIcons';
import { realtimeMessageService } from '../../services/realtimeMessageService';
import { addNotification, markAsRead } from '../../store/slices/notificationSlice';

// Session-level memory of displayed toast IDs to prevent duplicate popups across reconnects and re-renders
const displayedToastIds = new Set();

/**
 * Validates whether the incoming notification is meant for the logged-in user.
 */
const isNotificationForUser = (notif, currentUser) => {
  if (!notif || !currentUser) return false;

  const userRole = String(currentUser.role || '').toUpperCase().trim();
  const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN' || userRole === 'SUPERADMIN';

  const userIdentifiers = [
    currentUser.id,
    currentUser.employee_id,
    currentUser.empId,
    currentUser.username,
    currentUser.email,
    currentUser.name,
    currentUser.full_name,
  ]
    .filter(Boolean)
    .map((x) => String(x).toLowerCase().trim());

  // 1. Exclude the performer / creator from receiving self-popups
  const excludedUser = String(notif.excluded_user || notif.excludedUser || '').toLowerCase().trim();
  if (excludedUser && userIdentifiers.includes(excludedUser)) {
    return false;
  }

  // 2. Direct recipient user targeting
  const recipientUser = String(notif.recipient_user || notif.recipientUser || '').toLowerCase().trim();
  if (recipientUser && recipientUser !== 'none' && recipientUser !== 'null') {
    if (userIdentifiers.some((id) => id === recipientUser || id.includes(recipientUser) || recipientUser.includes(id))) {
      return true;
    }
    // If targeted to admin role and user is admin
    const notifRole = String(notif.recipient_role || notif.recipientRole || '').toUpperCase().trim();
    if (isAdmin && ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(notifRole)) {
      return true;
    }
    return false;
  }

  // 3. Role-based targeting
  const recipientRole = String(notif.recipient_role || notif.recipientRole || 'ALL').toUpperCase().trim();
  if (recipientRole === 'ALL') {
    return true;
  }
  if (isAdmin && ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(recipientRole)) {
    return true;
  }
  if (['TL', 'LEAD', 'PROJECT_LEAD', 'TEAM_LEAD'].includes(recipientRole) && ['TL', 'LEAD', 'PROJECT_LEAD', 'TEAM_LEAD'].includes(userRole)) {
    return true;
  }
  if (['MANAGER', 'PROJECT_MANAGER'].includes(recipientRole) && ['MANAGER', 'PROJECT_MANAGER', 'HR'].includes(userRole)) {
    return true;
  }
  if (recipientRole === 'EMPLOYEE' && userRole === 'EMPLOYEE') {
    return true;
  }

  return false;
};

/**
 * Checks if notification is recent (created within the last 3 minutes and unread)
 * to avoid popping up old notifications on page refresh or login.
 */
const isRecentNotification = (notif) => {
  if (!notif) return false;
  if (notif.isRead || notif.is_read) return false;

  const timeStr = notif.created_at || notif.createdAt;
  if (timeStr) {
    const createdTime = new Date(timeStr).getTime();
    if (!isNaN(createdTime)) {
      const ageMs = Date.now() - createdTime;
      // Stale if created more than 3 minutes ago
      if (ageMs > 180000) {
        return false;
      }
    }
  }
  return true;
};

export const NotificationToast = () => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isAuthenticated, user: currentUser } = useSelector((state) => state.auth);

  // Maintain global WebSocket connection across route changes
  useEffect(() => {
    if (isAuthenticated && currentUser) {
      const currentUserId =
        currentUser.employee_id ||
        currentUser.empId ||
        currentUser.id ||
        currentUser.username ||
        currentUser.email;
      if (currentUserId) {
        realtimeMessageService.connect(currentUserId);
      }
    }
  }, [isAuthenticated, currentUser]);

  const removeToast = useCallback((id) => {
    // Clear dismissal timer
    if (timersRef.current.has(id)) {
      clearTimeout(timersRef.current.get(id));
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleIncomingNotification = useCallback(
    (notifData) => {
      if (!notifData) return;
      const notif = notifData.notification || notifData;
      if (!notif || !notif.title) return;

      const toastId = String(notif.id || notif.notification_id || `toast-${Date.now()}-${Math.random()}`);

      // 1. Prevent duplicate toast popups for the same notification ID
      if (displayedToastIds.has(toastId)) {
        return;
      }

      // 2. Filter: Only show popup for the intended recipient
      if (!isNotificationForUser(notif, currentUser)) {
        return;
      }

      // 3. Filter: Do not display old or already-read notifications as new popups
      if (!isRecentNotification(notif)) {
        return;
      }

      displayedToastIds.add(toastId);

      // Immediately update Redux notification state -> instant unread count badge update
      dispatch(addNotification({ ...notif, id: toastId, notification_id: toastId, isRead: false }));

      const actionLink = notif.action_url || notif.actionUrl || notif.link || '/notifications';
      const creator = notif.creator_name || notif.creatorName || '';
      const msg = notif.message || '';

      const newToast = {
        id: toastId,
        title: notif.title,
        message: msg,
        creatorName: creator,
        type: notif.type || 'info',
        link: actionLink,
        relatedEntityType: notif.related_entity_type || notif.relatedEntityType,
        relatedEntityId: notif.related_entity_id || notif.relatedEntityId,
        timestamp: notif.timestamp || notif.timestamp_label || 'Just now',
        createdAt: Date.now(),
      };

      setToasts((prev) => {
        // Keep at most 4 active toasts stacked
        const filtered = prev.filter((t) => t.id !== toastId);
        return [newToast, ...filtered.slice(0, 3)];
      });

      // Automatically dismiss popup after 6 seconds (within 5–7 seconds requirement)
      const timerId = setTimeout(() => {
        removeToast(toastId);
      }, 6000);
      timersRef.current.set(toastId, timerId);
    },
    [currentUser, dispatch, removeToast]
  );

  useEffect(() => {
    // 1. Listen to FastAPI WebSocket real-time notification events
    const unsubscribeWs = realtimeMessageService.on('new_notification', (data) => {
      handleIncomingNotification(data);
    });

    // 2. Listen to custom DOM event for intra-window dispatches
    const handleCustomToast = (event) => {
      if (event?.detail) {
        handleIncomingNotification(event.detail);
      }
    };
    window.addEventListener('mpx_notification_toast', handleCustomToast);

    return () => {
      if (typeof unsubscribeWs === 'function') {
        unsubscribeWs();
      }
      window.removeEventListener('mpx_notification_toast', handleCustomToast);
    };
  }, [handleIncomingNotification]);

  // Clean up any remaining timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((tId) => clearTimeout(tId));
      timersRef.current.clear();
    };
  }, []);

  if (toasts.length === 0) return null;

  const getIcon = (toast) => {
    const titleLower = (toast.title || '').toLowerCase();
    const typeLower = (toast.type || '').toLowerCase();

    if (titleLower.includes('leave')) {
      return <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400" />;
    }
    if (titleLower.includes('sprint')) {
      return <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
    }
    if (titleLower.includes('team') || titleLower.includes('member') || titleLower.includes('assign')) {
      return <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
    }
    if (titleLower.includes('comment') || titleLower.includes('mention')) {
      return <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    }
    if (titleLower.includes('project') || titleLower.includes('task')) {
      return <FolderKanban className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    }
    if (typeLower === 'success') {
      return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    }
    if (typeLower === 'warning' || typeLower === 'alert') {
      return <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    }
    return <Bell className="w-4 h-4 text-primary-600 dark:text-primary-400" />;
  };

  const handleToastClick = (toast) => {
    // Mark as read in store
    const userKey = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN' ? 'ADMIN' : (currentUser?.email || currentUser?.username || 'EMPLOYEE');
    dispatch(markAsRead({ id: toast.id, userKey }));
    removeToast(toast.id);

    if (toast.link) {
      navigate(toast.link);
    }
  };

  return (
    <aside
      aria-live="polite"
      aria-label="Real-time Notifications"
      className="fixed top-5 right-5 z-[9999] pointer-events-none flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          onClick={() => handleToastClick(toast)}
          className="pointer-events-auto w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-slate-950/50 rounded-2xl p-4 transition-all duration-300 animate-slide-up select-none overflow-hidden group cursor-pointer hover:border-primary-500/50 hover:shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            {/* Notification Icon */}
            <div className="shrink-0 mt-0.5">
              <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200/50 dark:border-primary-900/40 flex items-center justify-center shadow-2xs">
                {getIcon(toast)}
              </div>
            </div>

            {/* Notification Title, Sender & Message Body */}
            <div className="flex-1 min-w-0 pr-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100 tracking-tight truncate">
                  {toast.title}
                </h4>
                {toast.creatorName && (
                  <span className="text-[10px] font-semibold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/70 px-1.5 py-0.5 rounded-md border border-primary-200/60 dark:border-primary-800/40 truncate max-w-[140px]">
                    {toast.creatorName}
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed line-clamp-2">
                {toast.message}
              </p>

              <div className="flex items-center gap-2 mt-2">
                <span className="text-[10px] text-slate-400 font-medium">
                  {toast.timestamp}
                </span>
                <span className="text-[10px] text-primary-600 dark:text-primary-400 font-semibold inline-flex items-center gap-0.5 group-hover:underline">
                  Open Details <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </div>
            </div>

            {/* Dismiss Button */}
            <div
              className="flex items-center gap-1 shrink-0 self-start"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Dismiss notification"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Animated 6-second duration progress indicator */}
          <div className="w-full h-0.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-3">
            <div className="h-full bg-primary-600 dark:bg-primary-400 rounded-full animate-pulse-subtle w-full" />
          </div>
        </div>
      ))}
    </aside>
  );
};

export default NotificationToast;

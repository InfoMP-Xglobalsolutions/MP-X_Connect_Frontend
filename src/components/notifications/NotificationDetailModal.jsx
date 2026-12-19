import React, { useState, useMemo, useEffect } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import ConfirmDialog from '../common/ConfirmDialog';
import { 
  Bell, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  ArrowUpRight, 
  User, 
  Clock, 
  ExternalLink, 
  Bookmark, 
  Trash2,
  ShieldAlert,
  FolderKanban,
  FileText
} from '@/icons/pageIcons';
import { formatTimeAgo } from '../../utils/cn';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { markAsRead } from '../../store/slices/notificationSlice';
import { notificationService } from '../../services/notificationService';

export const NotificationDetailModal = ({
  isOpen,
  onClose,
  notification,
  onDelete,
  onToggleSave,
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const reduxProjects = useSelector((state) => state.projects?.projects || []);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [navigationError, setNavigationError] = useState('');

  const userRole = (user?.role || '').toUpperCase();

  // Mark notification as read immediately upon opening the modal
  useEffect(() => {
    if (isOpen && notification && !notification.isRead) {
      const nid = notification.id || notification.notification_id;
      const userKey = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'ADMIN' : (user?.name || user?.email || user?.username || user?.role || 'EMPLOYEE');
      notificationService.markAsRead(nid, userKey).catch(console.error);
      dispatch(markAsRead({ id: nid, userKey }));
    }
  }, [isOpen, notification?.id, notification?.notification_id, notification?.isRead, dispatch, user]);

  // Clear any existing navigation error when the modal opens or notification changes
  useEffect(() => {
    setNavigationError('');
  }, [notification?.id, notification?.notification_id, isOpen]);

  // Determine entity properties, permissions, and destination URL
  const { resolvedUrl, entityType, entityId, actionLabel, permissionAllowed, permissionReason } = useMemo(() => {
    if (!notification) {
      return { 
        resolvedUrl: '/dashboard', 
        entityType: 'general', 
        entityId: '', 
        actionLabel: 'Open Related Page', 
        permissionAllowed: true, 
        permissionReason: '' 
      };
    }

    const titleLower = (notification.title || '').toLowerCase();
    const messageLower = (notification.message || '').toLowerCase();

    let eType = (notification.related_entity_type || notification.relatedEntityType || '').toLowerCase().trim();
    let eId = String(notification.related_entity_id || notification.relatedEntityId || '').trim();
    let directUrl = (notification.action_url || notification.actionUrl || notification.link || '').trim();

    // Fallback: Infer entity type from title & message if not explicitly stored
    if (!eType) {
      if (titleLower.includes('leave') || messageLower.includes('leave')) {
        eType = 'leave';
      } else if (titleLower.includes('sprint') || messageLower.includes('sprint')) {
        if (titleLower.includes('close') || titleLower.includes('closed') || messageLower.includes('closed')) {
          eType = 'sprint_closed';
        } else {
          eType = 'sprint_plan';
        }
      } else if (
        titleLower.includes('team assignment') || 
        titleLower.includes('team updated') || 
        messageLower.includes('assigned you to the project') ||
        messageLower.includes('assigned to the project')
      ) {
        eType = 'project_team';
      } else if (titleLower.includes('project') || messageLower.includes('project')) {
        eType = 'project';
      } else if (titleLower.includes('overtime') || messageLower.includes('overtime')) {
        eType = 'overtime';
      } else if (titleLower.includes('transaction') || titleLower.includes('finance') || titleLower.includes('invoice')) {
        eType = 'finance';
      } else if (titleLower.includes('meeting') || titleLower.includes('calendar') || titleLower.includes('event')) {
        eType = 'calendar';
      } else if (notification.type === 'message' || notification.type === 'chat' || titleLower.includes('message') || directUrl.startsWith('/messages')) {
        eType = 'message';
      } else if (titleLower.includes('task')) {
        eType = 'task';
      } else {
        eType = 'general';
      }
    }

    // Fallback: Infer Entity ID if missing
    if (!eId) {
      if (eType === 'leave') {
        const idMatch = directUrl.match(/[?&]leave_id=(\d+)/i) || directUrl.match(/[?&]id=(\d+)/i);
        if (idMatch) eId = idMatch[1];
      } else if (eType === 'sprint_plan') {
        const idMatch = directUrl.match(/[?&]sprint_id=(\w+)/i) || directUrl.match(/[?&]id=(\w+)/i);
        if (idMatch) eId = idMatch[1];
      } else if (eType === 'project' || eType === 'project_team') {
        const idMatch = (notification.message || '').match(/\(ID:\s*([^)]+)\)/i) || 
                        (notification.title || '').match(/\(ID:\s*([^)]+)\)/i) ||
                        (directUrl || '').match(/\/projects\/([^\/?#]+)/i);
        if (idMatch && idMatch[1] && !idMatch[1].includes('completed')) {
          eId = idMatch[1].trim();
        } else {
          const projMatch = (notification.message || '').match(/project\s+["“]([^"”]+)["”]/i) || 
                            (notification.message || '').match(/["“]([^"”]+)["”]/i) || 
                            (notification.title || '').match(/project\s+["“]([^"”]+)["”]/i);
          const quoted = projMatch ? projMatch[1].trim() : '';
          if (quoted) {
            const found = reduxProjects.find((p) => {
              const pid = String(p.project_id || p.id || '').toLowerCase();
              const ptitle = String(p.title || p.project_title || '').toLowerCase();
              return pid === quoted.toLowerCase() || ptitle === quoted.toLowerCase();
            });
            if (found) {
              eId = found.project_id || found.id;
            } else {
              eId = quoted;
            }
          }
        }
      } else if (eType === 'task') {
        const idMatch = (notification.related_entity_id || '').trim() ||
                        (directUrl || '').match(/\/tasks\/([^\/?#]+)/i)?.[1] ||
                        (notification.message || '').match(/\[([A-Z0-9]+-[A-Z0-9]+-TSK-\d+|[A-Z0-9]+-TSK-\d+|TSK-\d+)\]/i)?.[1] ||
                        (notification.message || '').match(/task\s+\[?([\w-]+)\]?/i)?.[1];
        if (idMatch) eId = idMatch;
      }
    }

    // Build the resolved destination URL
    let url = directUrl;

    if (eType === 'leave') {
      url = eId ? `/employees/leave?leave_id=${eId}` : (directUrl.includes('/employees/leave') ? directUrl : '/employees/leave');
    } else if (eType === 'sprint_closed') {
      url = directUrl.includes('/tasks/sprint-close') ? directUrl : '/tasks/sprint-close';
    } else if (eType === 'sprint_plan') {
      url = eId ? `/tasks/sprint?sprint_id=${eId}` : (directUrl.includes('/tasks/sprint') ? directUrl : '/tasks/sprint');
    } else if (eType === 'project_team') {
      url = eId ? `/projects/${eId}?tab=team#team` : (directUrl.includes('/projects') ? directUrl : '/projects');
    } else if (eType === 'project') {
      if (directUrl && directUrl.includes('/projects')) {
        url = directUrl;
      } else {
        url = eId ? `/projects/${eId}` : '/projects';
      }
    } else if (eType === 'overtime') {
      url = eId ? `/employees/attendance?tab=overtime&id=${eId}#overtime` : '/employees/attendance#overtime';
    } else if (eType === 'task') {
      url = eId ? `/tasks/${eId}` : '/tasks/board';
    } else if (eType === 'finance') {
      url = '/finance/transactions';
    } else if (eType === 'calendar') {
      url = '/calendar';
    } else if (eType === 'message') {
      url = eId ? `/messages?conversation_id=${eId}` : '/messages';
    } else if (!url) {
      url = '/dashboard';
    }

    // Label: "Open Related Page" as required
    let label = 'Open Related Page';
    if (eType === 'message') {
      label = 'Open Conversation';
    }

    // Role-based permission check
    let allowed = true;
    let reason = '';

    const basePath = url.split('?')[0].split('#')[0];

    // Finance routes restricted to SUPER_ADMIN, ADMIN, HR
    if (basePath.startsWith('/finance')) {
      const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'HR'];
      if (!allowedRoles.includes(userRole)) {
        allowed = false;
        reason = 'Access restricted: Only Finance, HR, and Admin accounts have permission to view Finance records.';
      }
    } 
    // Admin configuration routes restricted to SUPER_ADMIN, ADMIN
    else if (basePath.startsWith('/admin')) {
      const allowedRoles = ['SUPER_ADMIN', 'ADMIN'];
      if (!allowedRoles.includes(userRole)) {
        allowed = false;
        reason = 'Access restricted: Only Administrator accounts can access this section.';
      }
    }
    // Customers CRM restricted to SUPER_ADMIN, ADMIN, MANAGER, HR
    else if (basePath.startsWith('/customers')) {
      const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR'];
      if (!allowedRoles.includes(userRole)) {
        allowed = false;
        reason = 'Access restricted: Your role does not have permission to view customer accounts.';
      }
    }
    // Client / Viewer roles restricted to Dashboard, Calendar, Profile
    else if (['CLIENT', 'VIEWER'].includes(userRole)) {
      const clientAllowed = ['/dashboard', '/calendar', '/profile'];
      if (!clientAllowed.some((r) => basePath.startsWith(r))) {
        allowed = false;
        reason = 'Access restricted: External Client accounts cannot access internal workspace pages.';
      }
    }

    return {
      resolvedUrl: url,
      entityType: eType,
      entityId: eId,
      actionLabel: label,
      permissionAllowed: allowed,
      permissionReason: reason,
    };
  }, [notification, userRole, reduxProjects]);

  if (!notification) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-6 h-6 text-emerald-500" />;
      case 'warning':
      case 'alert':
        return <AlertTriangle className="w-6 h-6 text-amber-500" />;
      default:
        return <Info className="w-6 h-6 text-primary-500" />;
    }
  };

  const displayTime = notification.created_at
    ? formatTimeAgo(notification.created_at)
    : notification.timestamp || 'Just now';

  const isSaved = !!notification.isSaved;

  const handleConfirmDelete = async () => {
    if (!onDelete) return;
    try {
      setIsDeleting(true);
      await onDelete(notification.id);
      setIsConfirmOpen(false);
      onClose();
    } catch (err) {
      console.error('Failed to delete notification:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleNavigate = () => {
    setNavigationError('');

    if (!permissionAllowed) {
      setNavigationError(permissionReason || 'You do not have permission to access this page.');
      return;
    }

    if (!resolvedUrl) {
      setNavigationError('The destination page is unavailable.');
      return;
    }

    onClose();

    navigate(resolvedUrl, {
      state: {
        fromNotification: true,
        notificationId: notification.id || notification.notification_id,
        relatedEntityType: entityType,
        relatedEntityId: entityId,
        highlightId: entityId,
      },
    });
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Notification Details"
        subtitle="Complete event notice and reference information"
        maxWidth="max-w-lg"
      >
        <div className="space-y-5">
          {/* Header Card */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shrink-0 shadow-xs">
              {getIcon(notification.type)}
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {notification.title}
                </h4>
                <Badge
                  variant={
                    notification.type === 'success'
                      ? 'success'
                      : notification.type === 'warning' || notification.type === 'alert'
                      ? 'warning'
                      : 'primary'
                  }
                  size="sm"
                >
                  {notification.recipient_role || 'ALL'}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-slate-400 text-xs">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {displayTime}
                </span>
                {isSaved && (
                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-200/60 dark:border-amber-800/60">
                    Saved
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Message Content Box */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Notification Message
            </label>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {notification.message}
            </div>
          </div>

          {/* Navigation Error Notice (Shown when permission denied or route unavailable) */}
          {navigationError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">
                {navigationError}
              </div>
            </div>
          )}

          {/* Action Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 gap-2">
            <div className="flex items-center gap-2">
              {onDelete && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 dark:border-rose-900/40"
                  icon={Trash2}
                  onClick={() => setIsConfirmOpen(true)}
                >
                  Delete
                </Button>
              )}
              {onToggleSave && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Bookmark}
                  className={isSaved ? 'text-amber-500 border-amber-300' : ''}
                  onClick={() => onToggleSave(notification.id)}
                >
                  {isSaved ? 'Saved' : 'Save'}
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                icon={ExternalLink}
                onClick={handleNavigate}
              >
                {actionLabel}
              </Button>
              <Button variant="secondary" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Notification"
        message="Are you sure you want to delete this notification?"
        confirmText="Yes, Delete"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
};

export default NotificationDetailModal;

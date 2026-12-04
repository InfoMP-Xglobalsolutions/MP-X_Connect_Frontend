import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import NotificationList from '../../components/notifications/NotificationList';
import NotificationDetailModal from '../../components/notifications/NotificationDetailModal';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import {
  markAsRead,
  markAllAsRead,
  toggleSaveNotification,
  deleteNotification,
  clearAllNotifications,
  setNotificationFilter,
} from '../../store/slices/notificationSlice';
import { notificationService } from '../../services/notificationService';
import { useAuth } from '../../hooks/useAuth';

export const Notifications = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth.user);
  const { user: hookUser } = useAuth();
  const user = authUser || hookUser;
  const userIdentifier = user?.email || user?.username || user?.name || '';
  const userKey = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'ADMIN' : (userIdentifier || user?.role || 'EMPLOYEE');
  const { notifications, filter } = useSelector((state) => state.notifications);
  const [selectedNotif, setSelectedNotif] = useState(null);

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'read') return n.isRead;
    return true;
  });

  return (
    <div className="w-full space-y-4 sm:space-y-5 animate-fade-in">
      {/* Unified Header & Controls Toolbar in a Single Line */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Notification Center
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-36 sm:w-40">
            <Select
              value={filter}
              onChange={(e) => dispatch(setNotificationFilter(e.target.value))}
              options={[
                { label: 'All Notifications', value: 'all' },
                { label: 'Unread Only', value: 'unread' },
                { label: 'Read Only', value: 'read' },
              ]}
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await notificationService.markAllAsRead();
                dispatch(markAllAsRead(userKey));
              } catch (err) {
                console.error(err);
              }
            }}
          >
            Mark All Read
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              dispatch(clearAllNotifications(userKey));
            }}
          >
            Clear All
          </Button>
        </div>
      </div>

      <NotificationList
        notifications={filtered}
        onMarkAsRead={async (id) => {
          try {
            await notificationService.markAsRead(id);
            dispatch(markAsRead({ id, userKey }));
          } catch (err) {
            console.error(err);
          }
        }}
        onToggleSave={async (id) => {
          try {
            await notificationService.toggleSaveNotification(id);
            dispatch(toggleSaveNotification(id));
          } catch (err) {
            console.error('Failed to toggle save notification:', err);
          }
        }}
        onDelete={async (id) => {
          try {
            await notificationService.deleteNotification(id);
            dispatch(deleteNotification({ id, userKey }));
          } catch (err) {
            console.error('Failed to delete notification from DB:', err);
          }
        }}
        onNotificationClick={async (n) => {
          try {
            if (!n.isRead) {
              await notificationService.markAsRead(n.id);
              dispatch(markAsRead({ id: n.id, userKey }));
            }
            setSelectedNotif(n);
          } catch (err) {
            console.error(err);
          }
        }}
      />

      <NotificationDetailModal
        isOpen={Boolean(selectedNotif)}
        onClose={() => setSelectedNotif(null)}
        notification={selectedNotif}
        onDelete={async (id) => {
          try {
            await notificationService.deleteNotification(id);
            dispatch(deleteNotification({ id, userKey }));
          } catch (err) {
            console.error('Failed to delete notification:', err);
          }
        }}
        onToggleSave={async (id) => {
          try {
            await notificationService.toggleSaveNotification(id);
            dispatch(toggleSaveNotification(id));
            if (selectedNotif && selectedNotif.id === id) {
              setSelectedNotif((prev) => prev ? { ...prev, isSaved: !prev.isSaved } : null);
            }
          } catch (err) {
            console.error('Failed to toggle save notification:', err);
          }
        }}
      />
    </div>
  );
};

export default Notifications;

import React, { useState } from 'react';
import NotificationItem from './NotificationItem';
import AnimatedEmptyNotifications from './AnimatedEmptyNotifications';
import ConfirmDialog from '../common/ConfirmDialog';

export const NotificationList = ({ notifications = [], onMarkAsRead, onToggleSave, onDelete, onNotificationClick }) => {
  const [deletingNotifId, setDeletingNotifId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (notifications.length === 0) {
    return <AnimatedEmptyNotifications />;
  }

  const handleConfirmDelete = async () => {
    if (!deletingNotifId || !onDelete) return;
    try {
      setIsDeleting(true);
      await onDelete(deletingNotifId);
      setDeletingNotifId(null);
    } catch (err) {
      console.error('Failed to delete notification:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="space-y-3">
        {notifications.map((n) => (
          <NotificationItem
            key={n.id}
            notification={n}
            onMarkAsRead={onMarkAsRead}
            onToggleSave={onToggleSave}
            onDelete={onDelete ? (id) => setDeletingNotifId(id) : undefined}
            onClick={() => onNotificationClick && onNotificationClick(n)}
          />
        ))}
      </div>

      {/* Delete Notification Confirmation Modal */}
      <ConfirmDialog
        isOpen={Boolean(deletingNotifId)}
        onClose={() => setDeletingNotifId(null)}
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

export default NotificationList;

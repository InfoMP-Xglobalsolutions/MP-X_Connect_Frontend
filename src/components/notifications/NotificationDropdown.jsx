import React from 'react';
import NotificationList from './NotificationList';
import Button from '../common/Button';

export const NotificationDropdown = ({
  notifications = [],
  onMarkAllAsRead,
  onViewAll,
  onMarkAsRead,
  onDelete,
}) => {
  return (
    <div className="w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">Notifications</h4>
        {onMarkAllAsRead && (
          <button
            onClick={onMarkAllAsRead}
            className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-semibold"
          >
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-72 overflow-y-auto pr-1">
        <NotificationList
          notifications={notifications.slice(0, 4)}
          onMarkAsRead={onMarkAsRead}
          onDelete={onDelete}
        />
      </div>

      {onViewAll && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
          <button
            onClick={onViewAll}
            className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
          >
            View all alerts
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;

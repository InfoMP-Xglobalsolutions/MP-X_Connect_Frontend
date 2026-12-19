import React from 'react';
import { CheckCircle2, AlertTriangle, Info, Bell, Trash2, Check, Bookmark } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import { formatTimeAgo } from '../../utils/cn';

export const NotificationItem = ({ notification, onMarkAsRead, onToggleSave, onDelete, onClick }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />;
      case 'warning':
      case 'alert':
        return <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-primary-500 shrink-0" />;
    }
  };

  const displayTime = notification.created_at
    ? formatTimeAgo(notification.created_at)
    : notification.timestamp || 'Just now';

  const isSaved = !!notification.isSaved;

  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-2xl border transition-all duration-200 flex items-start justify-between gap-4 cursor-pointer ${
        !notification.isRead
          ? 'bg-primary-50/40 dark:bg-primary-950/20 border-primary-200/60 dark:border-primary-900/40'
          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50'
      }`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0 mt-0.5">
          {getIcon(notification.type)}
        </div>
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
              {notification.title}
            </h4>
            {isSaved && (
              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.5 rounded-full border border-amber-200/50 dark:border-amber-800/50">
                Saved
              </span>
            )}
            {!notification.isRead && (
              <span className="w-2 h-2 rounded-full bg-primary-500 ring-2 ring-white dark:ring-slate-900" />
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {notification.message}
          </p>
          <span className="text-[10px] text-slate-400 block">{displayTime}</span>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
        {!notification.isRead && onMarkAsRead && (
          <button
            onClick={() => onMarkAsRead(notification.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Mark as read"
          >
            <Check className="w-4 h-4" />
          </button>
        )}
        {onToggleSave && (
          <button
            onClick={() => onToggleSave(notification.id)}
            className={`p-1.5 rounded-lg transition-colors ${
              isSaved
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title={isSaved ? 'Saved permanently in DB (click to remove save)' : 'Save notification permanently in DB'}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-500' : ''}`} />
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(notification.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            title="Delete notification"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default NotificationItem;

import React from 'react';
import Avatar from '../common/Avatar';

export const RecentActivities = ({ activities = [] }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm h-full flex flex-col justify-between">
      <div className="mb-4">
        <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Live Team Feed</h2>
      </div>

      <div className="space-y-4 flex-1 flex flex-col justify-center">
        <div className="flex items-center gap-3">
          <Avatar name="Web Application Team" size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Web Application Team
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecentActivities;

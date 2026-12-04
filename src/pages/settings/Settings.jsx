import React from 'react';
import { Outlet } from 'react-router-dom';

export const Settings = () => {
  return (
    <div className="w-full max-w-5xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          System & Workspace Settings
        </h1>
      </div>

      {/* Settings Sub-view Outlet */}
      <div>
        <Outlet />
      </div>
    </div>
  );
};

export default Settings;

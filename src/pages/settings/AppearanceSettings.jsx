import React from 'react';
import { useTheme } from '../../hooks/useTheme';
import { Sun, Moon, Monitor } from '@/icons/pageIcons';

export const AppearanceSettings = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          Interface Theme & Visual Style
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {/* Light Theme Card */}
        <div
          onClick={() => setTheme('light')}
          className={`p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3 ${
            theme === 'light'
              ? 'border-primary-600 bg-primary-50/20 dark:bg-primary-950/20 shadow-sm'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
              <Sun className="w-5 h-5" />
            </div>
            {theme === 'light' && <span className="text-xs font-bold text-primary-600">Active</span>}
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">Light Mode</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Clean and crisp white workspace theme</p>
          </div>
        </div>

        {/* Dark Theme Card */}
        <div
          onClick={() => setTheme('dark')}
          className={`p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3 ${
            theme === 'dark'
              ? 'border-primary-600 bg-primary-50/20 dark:bg-primary-950/20 shadow-sm'
              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Moon className="w-5 h-5" />
            </div>
            {theme === 'dark' && <span className="text-xs font-bold text-primary-600">Active</span>}
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">Dark Mode (OLED Slate)</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Reduced eye strain in low-light environments</p>
          </div>
        </div>

        {/* System Theme Card */}
        <div
          onClick={() => {
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            setTheme(prefersDark ? 'dark' : 'light');
          }}
          className={`p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3 border-slate-200 dark:border-slate-800 hover:border-slate-300`}
        >
          <div className="flex items-center justify-between">
            <div className="p-2.5 rounded-xl bg-slate-500/10 text-slate-500 dark:text-slate-400">
              <Monitor className="w-5 h-5" />
            </div>
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">System Synchronized</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Automatically match OS appearance settings</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppearanceSettings;

import React from 'react';
import { clsx as cn } from 'clsx';

export const Loading = ({ message = 'Loading data...', fullScreen = false, className = '' }) => {
  const content = (
    <div className={cn('flex flex-col items-center justify-center p-8 text-center space-y-3 animate-smooth-fade', className)}>
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-4 border-primary-500/20 border-t-primary-600 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-4 h-4 rounded-full bg-primary-500 animate-ping opacity-50" />
        </div>
      </div>
      {message && <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-wide">{message}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm">
        {content}
      </div>
    );
  }

  return content;
};

export default Loading;

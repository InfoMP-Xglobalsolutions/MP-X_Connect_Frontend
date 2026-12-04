import React from 'react';
import { formatChatDateSeparator } from '../../utils/formatDate';

/**
 * WhatsApp-style date separator pill rendered centered horizontally between message groups.
 */
export const ChatDateSeparator = ({ label, date, className = '' }) => {
  const displayLabel = label || (date ? formatChatDateSeparator(date) : null);
  if (!displayLabel) return null;

  return (
    <div
      className={`flex items-center justify-center my-3 sm:my-3.5 select-none pointer-events-none ${className}`}
      role="separator"
      aria-label={`Messages from ${displayLabel}`}
    >
      <span className="inline-block px-3.5 py-1 rounded-lg bg-white/95 dark:bg-slate-800/95 text-slate-600 dark:text-slate-300 text-[11px] font-medium shadow-xs border border-slate-200/80 dark:border-slate-700/70 tracking-tight backdrop-blur-xs transition-colors">
        {displayLabel}
      </span>
    </div>
  );
};

export default ChatDateSeparator;

import React from 'react';
import Logo from '../common/Logo';

export const MPXLetterheadPad = ({
  title = 'MP-X EXECUTIVE REPORT',
  subtitle = null,
  children,
  className = '',
}) => {
  return (
    <div className={`relative bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden ${className}`}>
      {/* Top Right Royal Blue Angled Accent Polygon */}
      <div 
        className="absolute top-0 right-0 w-36 sm:w-56 h-12 sm:h-16 bg-[#0052cc] z-10 pointer-events-none"
        style={{
          clipPath: 'polygon(35% 0%, 100% 0%, 100% 100%, 0% 100%)',
        }}
      />

      {/* Header Block */}
      <div className="relative pt-5 pb-4 px-6 sm:px-8 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-4 sm:gap-5 pr-28 sm:pr-48">
          {/* Brand Emblem */}
          <div className="shrink-0">
            <Logo size="md" symbolOnly={true} showSubtitle={false} />
          </div>

          {/* Vertical Royal Blue Line */}
          <div className="w-0.5 h-10 bg-[#0052cc] shrink-0" />

          {/* Company Details */}
          <div className="min-w-0 flex-1">
            <h2 className="text-xs sm:text-sm font-medium text-[#002060] dark:text-blue-400 tracking-tight uppercase leading-tight truncate">
              MP-X GLOBAL SOLUTIONS PRIVATE LIMITED,
            </h2>
            <p className="text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              2nd floor, Narasima complex, 1544/10, Kottaikalam street,
            </p>
            <p className="text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              Theni-625 531, Tamil Nadu-India
            </p>
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              +91 9597404952
            </p>
          </div>
        </div>
      </div>

      {/* Document Sub-Bar */}
      <div className="bg-slate-100 dark:bg-slate-800/80 px-6 sm:px-8 py-2.5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <h3 className="text-xs sm:text-sm font-medium text-[#0052cc] dark:text-cyan-400 tracking-wider uppercase">
          {title}
        </h3>
        {subtitle && (
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {subtitle}
          </span>
        )}
      </div>

      {/* Pad Content Body */}
      <div className="p-5 sm:p-6 space-y-5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
        {children}
      </div>

      {/* Pad Footer */}
      <div className="px-6 sm:px-8 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 font-medium">
        <span className="hover:text-slate-700 dark:hover:text-slate-300">www.mp-xglobalsolutions.com</span>
        <span className="hover:text-slate-700 dark:hover:text-slate-300">info@mp-xglobalsolutions.com</span>
      </div>
    </div>
  );
};

export default MPXLetterheadPad;

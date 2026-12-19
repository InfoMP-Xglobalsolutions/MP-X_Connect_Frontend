import React, { useState, useEffect, useRef } from 'react';
import { Download, ChevronDown } from '@/icons/pageIcons';
import Button from '../common/Button';

export const ExportButtons = ({ onExportPDF }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleExport = (period) => {
    if (onExportPDF) {
      onExportPDF(period);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="outline"
        size="sm"
        icon={Download}
        onClick={() => setIsOpen(!isOpen)}
        title="Export PDF"
        aria-label="Export PDF"
        className="px-2.5 bg-white/90 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-slate-100 hover:shadow-xs active:scale-95 transition-all duration-200 ease-out"
      />

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg shadow-slate-900/10 dark:shadow-slate-950/40 z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="p-1 space-y-0.5">
            <button
              onClick={() => handleExport('1month')}
              className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-primary-50/80 dark:hover:bg-primary-950/40 hover:text-primary-700 dark:hover:text-primary-300 rounded-lg transition-colors"
            >
              Last 1 Month
            </button>
            <button
              onClick={() => handleExport('6months')}
              className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-primary-50/80 dark:hover:bg-primary-950/40 hover:text-primary-700 dark:hover:text-primary-300 rounded-lg transition-colors"
            >
              Last 6 Months
            </button>
            <button
              onClick={() => handleExport('1year')}
              className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-primary-50/80 dark:hover:bg-primary-950/40 hover:text-primary-700 dark:hover:text-primary-300 rounded-lg transition-colors"
            >
              Last 1 Year
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExportButtons;

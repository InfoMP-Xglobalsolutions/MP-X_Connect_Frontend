import React from 'react';
import { Calendar } from '@/icons/pageIcons';
import { cn } from '../../utils/cn';

export const DatePicker = ({
  label,
  value,
  onChange,
  error,
  className = '',
  id,
  required = false,
  ...props
}) => {
  const dateId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={dateId} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        <div className="absolute left-3.5 pointer-events-none text-slate-400">
          <Calendar className="w-4 h-4" />
        </div>
        <input
          id={dateId}
          type="date"
          value={value}
          onChange={onChange}
          className={cn(
            'w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 pl-10 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 transition-all duration-200 focus:outline-none focus:ring-0 focus:border-primary-500',
            error && 'border-rose-500 focus:ring-0 focus:border-rose-500',
            className
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
};

export default DatePicker;

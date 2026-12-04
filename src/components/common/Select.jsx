import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Select = ({
  label,
  options = [],
  error,
  helperText,
  placeholder,
  className = '',
  labelClassName = '',
  id,
  required = false,
  action,
  ...props
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const accessibleName = props['aria-label'] || (!label && !props['aria-labelledby'] ? (placeholder || props.title || 'Select option') : undefined);

  return (
    <div className="w-full space-y-1">
      {label && (
        <label htmlFor={selectId} className={cn("block text-[11.5px] font-medium text-slate-700 dark:text-slate-300", labelClassName)}>
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          aria-label={accessibleName}
          className={cn(
            'w-full appearance-none rounded-none bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 transition-colors duration-200 focus:outline-none focus:ring-0 focus:border-primary-500 cursor-pointer disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:cursor-not-allowed',
            action ? 'pr-14' : 'pr-10',
            error && 'border-rose-500 focus:ring-0 focus:border-rose-500',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="">
              {placeholder}
            </option>
          )}
          {options.map((opt, idx) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const lbl = typeof opt === 'object' ? opt.label : opt;
            const disabled = typeof opt === 'object' && opt.disabled;
            return (
              <option key={idx} value={val} disabled={disabled}>
                {lbl}
              </option>
            );
          })}
        </select>
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
          {action && (
            <div className="z-10 flex items-center pointer-events-auto">
              {action}
            </div>
          )}
          <div className="text-slate-400">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>
      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
      {!error && helperText && <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>}
    </div>
  );
};

export default Select;

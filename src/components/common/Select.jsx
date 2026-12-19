import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from '@/icons/pageIcons';
import { cn } from '../../utils/cn';

export const Select = ({
  label,
  options = [],
  error,
  helperText,
  placeholder,
  className = '',
  labelClassName = '',
  menuPlacement = 'bottom',
  id,
  required = false,
  action,
  value,
  onChange,
  disabled = false,
  name,
  title,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const accessibleName =
    ariaLabel || (!label && !ariaLabelledBy ? placeholder || title || 'Select option' : undefined);

  const normalizedOptions = options.map((opt) =>
    typeof opt === 'object'
      ? { value: opt.value, label: opt.label, disabled: Boolean(opt.disabled), className: opt.className || '' }
      : { value: opt, label: String(opt), disabled: false }
  );

  const selectedOption = normalizedOptions.find((opt) => String(opt.value) === String(value ?? ''));
  const displayLabel = selectedOption ? selectedOption.label : placeholder || normalizedOptions[0]?.label || '';

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const handleSelect = (opt) => {
    if (opt.disabled) return;
    setIsOpen(false);
    if (onChange) {
      onChange({ target: { value: opt.value, name } });
    }
  };

  return (
    <div className="w-full space-y-1" ref={containerRef}>
      {label && (
        <label
          htmlFor={selectId}
          className={cn('block text-[11.5px] font-medium text-slate-700 dark:text-slate-300', labelClassName)}
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative w-full">
        <button
          id={selectId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={accessibleName}
          aria-labelledby={ariaLabelledBy}
          title={title}
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
          className={cn(
            'w-full flex items-center justify-between text-left rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 transition-colors duration-200 focus:outline-none focus:ring-0 focus:border-primary-500 cursor-pointer disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:cursor-not-allowed',
            action ? 'pr-14' : 'pr-9',
            error && 'border-rose-500 focus:ring-0 focus:border-rose-500',
            className
          )}
        >
          <span className={cn('truncate', !selectedOption && placeholder && 'text-slate-400 dark:text-slate-500', selectedOption?.className)}>
            {displayLabel}
          </span>
        </button>

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
          {action && <div className="z-10 flex items-center pointer-events-auto">{action}</div>}
          <div className="text-slate-400">
            <ChevronDown className={cn('w-4 h-4 transition-transform duration-200', isOpen && 'rotate-180')} />
          </div>
        </div>

        {isOpen && (
          <ul
            role="listbox"
            className={cn(
              'absolute left-0 right-0 w-full max-w-full max-h-60 overflow-y-auto z-50 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1 text-xs sm:text-[13px]',
              menuPlacement === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
            )}
          >
            {placeholder && (
              <li
                role="option"
                aria-selected={String(value ?? '') === ''}
                onClick={() => handleSelect({ value: '', label: placeholder, disabled: false })}
                className={cn(
                  'px-3 py-2 cursor-pointer flex items-center justify-between gap-2 transition-colors',
                  String(value ?? '') === ''
                    ? 'bg-primary-50 text-primary-700 font-medium dark:bg-primary-900/30 dark:text-primary-300'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                <span className="truncate">{placeholder}</span>
              </li>
            )}
            {normalizedOptions.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value ?? '');
              return (
                <li
                  key={`${opt.value}-${idx}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={opt.disabled}
                  onClick={() => handleSelect(opt)}
                  className={cn(
                    'px-3 py-2 flex items-center justify-between gap-2 transition-colors',
                    opt.disabled
                      ? 'opacity-50 cursor-not-allowed text-slate-400'
                      : isSelected
                      ? 'bg-primary-50 text-primary-700 font-medium cursor-pointer dark:bg-primary-900/30 dark:text-primary-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                  , opt.className)}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-primary-600 dark:text-primary-400" />}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
      {!error && helperText && <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>}
    </div>
  );
};

export default Select;

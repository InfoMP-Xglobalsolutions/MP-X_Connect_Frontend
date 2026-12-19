import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from '@/icons/pageIcons';
import { cn } from '../../utils/cn';

import paypalImg from '../../assets/payment-methods/paypal.png';
import chequeImg from '../../assets/payment-methods/cheque.jpg';
import cashImg from '../../assets/payment-methods/cash.jpg';
import upiImg from '../../assets/payment-methods/upi.png';

export const PAYMENT_METHODS = [
  {
    id: 'Net Banking',
    label: 'Net Banking',
    renderIcon: (className = 'w-8 h-8') => (
      <div className={cn('rounded-lg flex items-center justify-center bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800 shrink-0 p-1', className)}>
        <svg className="w-full h-full text-blue-600 dark:text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="21" x2="21" y2="21" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="M5 6l7-3 7 3" />
          <line x1="4" y1="10" x2="4" y2="21" />
          <line x1="20" y1="10" x2="20" y2="21" />
          <line x1="8" y1="14" x2="8" y2="17" />
          <line x1="12" y1="14" x2="12" y2="17" />
          <line x1="16" y1="14" x2="16" y2="17" />
        </svg>
      </div>
    ),
  },
  {
    id: 'UPI',
    label: 'UPI',
    renderIcon: (className = 'w-8 h-8') => (
      <img
        src={upiImg}
        alt="UPI"
        width={32}
        height={32}
        loading="lazy"
        decoding="async"
        className={cn('object-contain rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white p-0.5 shrink-0 shadow-2xs', className)}
      />
    ),
  },
  {
    id: 'Cheque',
    label: 'Cheque',
    renderIcon: (className = 'w-8 h-8') => (
      <img
        src={chequeImg}
        alt="Cheque"
        width={32}
        height={32}
        loading="lazy"
        decoding="async"
        className={cn('object-cover rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white shrink-0 shadow-2xs', className)}
      />
    ),
  },
  {
    id: 'Cash',
    label: 'Cash',
    renderIcon: (className = 'w-8 h-8') => (
      <img
        src={cashImg}
        alt="Cash"
        width={32}
        height={32}
        loading="lazy"
        decoding="async"
        className={cn('object-cover rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white shrink-0 shadow-2xs', className)}
      />
    ),
  },
  {
    id: 'PayPal',
    label: 'PayPal',
    renderIcon: (className = 'w-8 h-8') => (
      <img
        src={paypalImg}
        alt="PayPal"
        width={32}
        height={32}
        loading="lazy"
        decoding="async"
        className={cn('object-contain rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white p-0.5 shrink-0 shadow-2xs', className)}
      />
    ),
  },
];

export const getPaymentMethodMeta = (name = '') => {
  const norm = String(name).toLowerCase().replace(/[\s-_]/g, '');
  if (norm.includes('netbank') || norm.includes('wire') || norm.includes('bank') || norm.includes('transfer')) {
    return PAYMENT_METHODS[0]; // Net Banking
  }
  if (norm.includes('upi') || norm.includes('gpay') || norm.includes('phonepe') || norm.includes('paytm')) {
    return PAYMENT_METHODS[1]; // UPI
  }
  if (norm.includes('cheque') || norm.includes('check') || norm.includes('draft')) {
    return PAYMENT_METHODS[2]; // Cheque
  }
  if (norm.includes('cash')) {
    return PAYMENT_METHODS[3]; // Cash
  }
  if (norm.includes('paypal')) {
    return PAYMENT_METHODS[4]; // PayPal
  }
  return PAYMENT_METHODS[0];
};

export const PaymentMethodBadge = ({ method, showIcon = true, className = '' }) => {
  const meta = getPaymentMethodMeta(method);
  return (
    <div className={cn("inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs", className)}>
      {showIcon && meta.renderIcon('w-5 h-5 shrink-0')}
      <span>{meta.label}</span>
    </div>
  );
};

export const PaymentMethodSelect = ({
  label = 'Payment Method',
  value,
  onChange,
  name = 'paymentMethod',
  required = false,
  error,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef(null);

  const selectedMeta = getPaymentMethodMeta(value || 'Net Banking');

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen || !containerRef.current) return;
    const rafId = requestAnimationFrame(() => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const modalContainer = containerRef.current.closest('.overflow-y-auto') || containerRef.current.closest('.max-h-\\[90vh\\]');
      if (modalContainer) {
        const modalRect = modalContainer.getBoundingClientRect();
        if (modalRect.bottom - rect.bottom < 260) {
          setOpenUpward(true);
          return;
        }
      }
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 260 && rect.top > 260);
    });
    return () => cancelAnimationFrame(rafId);
  }, [isOpen]);

  const handleSelect = (item) => {
    if (onChange) {
      onChange({
        target: {
          name,
          value: item.id,
        },
      });
    }
    setIsOpen(false);
  };

  return (
    <div className={cn("w-full space-y-1 relative", className)} ref={containerRef}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'w-full flex items-center justify-between rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 transition-all duration-200 hover:border-slate-400 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 text-left cursor-pointer shadow-2xs',
          isOpen && 'ring-2 ring-primary-500/30 border-primary-500',
          error && 'border-rose-500 focus:ring-rose-500/30 focus:border-rose-500'
        )}
      >
        <div className="flex items-center gap-2.5 truncate">
          {selectedMeta.renderIcon('w-7 h-7 shrink-0')}
          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate">
            {selectedMeta.label}
          </span>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ml-2", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div
          className={cn(
            "absolute z-50 left-0 right-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-1.5 animate-slide-up focus:outline-none space-y-1",
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          )}
        >
          {PAYMENT_METHODS.map((item) => {
            const isSelected = selectedMeta.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors duration-150 group hover:bg-slate-100 dark:hover:bg-slate-800',
                  isSelected && 'bg-primary-50 dark:bg-primary-950/60'
                )}
              >
                <div className="flex items-center gap-3">
                  {item.renderIcon('w-7 h-7 shrink-0 transition-transform group-hover:scale-105')}
                  <span className={cn('block text-sm font-semibold', isSelected ? 'text-primary-600 dark:text-primary-400 font-bold' : 'text-slate-900 dark:text-slate-100')}>
                    {item.label}
                  </span>
                </div>
                {isSelected && (
                  <div className="p-1 rounded-full bg-primary-100 dark:bg-primary-900/50 text-primary-600 dark:text-primary-400 ml-2 shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
};

export default PaymentMethodSelect;

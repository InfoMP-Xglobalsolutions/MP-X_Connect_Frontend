import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowDownRight, ArrowUpRight } from '@/icons/pageIcons';
import { cn } from '../../utils/cn';

export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl', // max-w-md | max-w-lg | max-w-xl | max-w-2xl | max-w-4xl
  footer,
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  theme = 'default', // default | income | expense
}) => {
  const containerRef = React.useRef(null);
  const modalBoxRef = React.useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (closeOnEscape && e.key === 'Escape' && isOpen) onClose();
    };

    let originalBodyOverflow = '';
    let originalDocOverflow = '';

    if (isOpen) {
      originalBodyOverflow = document.body.style.overflow;
      originalDocOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalDocOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, closeOnEscape]);

  // Non-passive event listener to prevent background page scroll when wheeling/swiping on the blurred backdrop overlay
  useEffect(() => {
    if (!isOpen || !containerRef.current) return;

    const containerEl = containerRef.current;

    const handleWheelAndTouch = (e) => {
      const isBackdrop = e.target === containerEl || e.target.getAttribute('data-backdrop') === 'true';
      if (isBackdrop) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();

        // Forward scroll input to active modal content body
        if (modalBoxRef.current) {
          const bodyEl = modalBoxRef.current.querySelector('.overflow-y-auto');
          if (bodyEl) {
            bodyEl.scrollTop += e.deltaY || 0;
          }
        }
      }
    };

    containerEl.addEventListener('wheel', handleWheelAndTouch, { passive: false });
    containerEl.addEventListener('touchmove', handleWheelAndTouch, { passive: false });

    return () => {
      containerEl.removeEventListener('wheel', handleWheelAndTouch);
      containerEl.removeEventListener('touchmove', handleWheelAndTouch);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isIncome = theme === 'income';
  const isExpense = theme === 'expense';

  const modalContent = (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
    >
      {/* Backdrop */}
      <div
        data-backdrop="true"
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={closeOnBackdropClick ? onClose : undefined}
      />

      {/* Modal Dialog */}
      <div
        ref={modalBoxRef}
        className={cn(
          'relative w-full bg-white dark:bg-slate-900 rounded-3xl overflow-hidden z-10 flex flex-col my-auto max-h-[90vh] transition-all duration-300 animate-scale-in',
          isIncome && 'border-2 border-emerald-300/80 dark:border-emerald-600/70 shadow-[0_0_40px_rgba(16,185,129,0.28)]',
          isExpense && 'border-2 border-rose-300/80 dark:border-rose-600/70 shadow-[0_0_40px_rgba(239,68,68,0.28)]',
          !isIncome && !isExpense && 'border border-slate-200 dark:border-slate-800 shadow-2xl',
          maxWidth
        )}
      >
        {/* Header */}
        <div
          className={cn(
            'relative flex items-center justify-between p-5 sm:p-6 border-b shrink-0 overflow-hidden',
            isIncome && 'bg-gradient-to-r from-emerald-50 via-emerald-50/40 to-transparent dark:from-emerald-950/40 dark:via-emerald-950/20 dark:to-transparent border-emerald-100 dark:border-emerald-900/50',
            isExpense && 'bg-gradient-to-r from-rose-50 via-rose-50/40 to-transparent dark:from-rose-950/40 dark:via-rose-950/20 dark:to-transparent border-rose-100 dark:border-rose-900/50',
            !isIncome && !isExpense && 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800/80'
          )}
        >
          {/* Decorative Wave & Watermark Art for Income */}
          {isIncome && (
            <>
              {/* Background ambient light waves */}
              <div className="absolute right-0 top-0 bottom-0 w-64 pointer-events-none opacity-40 overflow-hidden">
                <svg className="w-full h-full text-emerald-300 dark:text-emerald-700" viewBox="0 0 200 80" fill="none" preserveAspectRatio="none">
                  <path d="M0 40 Q 60 10 120 45 T 200 15 L 200 80 L 0 80 Z" fill="currentColor" fillOpacity="0.18" />
                  <path d="M0 55 Q 50 25 110 50 T 200 30 L 200 80 L 0 80 Z" fill="currentColor" fillOpacity="0.25" />
                </svg>
              </div>
              {/* Watermark Green Arrow Bars */}
              <div className="absolute right-16 bottom-1 flex items-end gap-1.5 opacity-20 pointer-events-none">
                <div className="w-2.5 h-6 bg-emerald-500 rounded-t-sm" />
                <div className="w-2.5 h-9 bg-emerald-500 rounded-t-sm" />
                <div className="w-2.5 h-12 bg-emerald-500 rounded-t-sm" />
                <svg className="w-6 h-6 text-emerald-500 -ml-1 -mb-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17L17 7M17 7H7M17 7V17" />
                </svg>
              </div>
            </>
          )}

          {/* Decorative Wave & Watermark Art for Expense */}
          {isExpense && (
            <>
              {/* Background ambient light waves */}
              <div className="absolute right-0 top-0 bottom-0 w-64 pointer-events-none opacity-40 overflow-hidden">
                <svg className="w-full h-full text-rose-300 dark:text-rose-700" viewBox="0 0 200 80" fill="none" preserveAspectRatio="none">
                  <path d="M0 30 Q 70 65 130 25 T 200 50 L 200 80 L 0 80 Z" fill="currentColor" fillOpacity="0.18" />
                  <path d="M0 45 Q 60 70 120 35 T 200 60 L 200 80 L 0 80 Z" fill="currentColor" fillOpacity="0.25" />
                </svg>
              </div>
              {/* Watermark Red Downward Arrow */}
              <div className="absolute right-16 top-3 opacity-20 pointer-events-none">
                <svg className="w-10 h-10 text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M19 12l-7 7-7-7" />
                </svg>
              </div>
            </>
          )}

          {/* Title and Subtitle */}
          <div className="relative z-10 pr-4">
            {title && (
              <h3
                className={cn(
                  'text-base font-semibold tracking-tight',
                  isIncome && 'text-emerald-950 dark:text-emerald-50',
                  isExpense && 'text-rose-950 dark:text-rose-50',
                  !isIncome && !isExpense && 'text-slate-900 dark:text-slate-100'
                )}
              >
                {title}
              </h3>
            )}
            {subtitle && (
              <p
                className={cn(
                  'text-xs mt-1 font-medium',
                  isIncome && 'text-emerald-700/80 dark:text-emerald-300/80',
                  isExpense && 'text-rose-700/80 dark:text-rose-300/80',
                  !isIncome && !isExpense && 'text-slate-500 dark:text-slate-400'
                )}
              >
                {subtitle}
              </p>
            )}
          </div>

          {/* Right Header Badges and Close Button */}
          <div className="relative z-10 flex items-center gap-3 shrink-0">
            {/* Income Animated Growth Badge */}
            {isIncome && (
              <div className="flex items-center justify-center p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-800 shadow-lg shadow-emerald-500/20 border border-emerald-200/80 dark:border-emerald-700/80 text-emerald-600 dark:text-emerald-400 animate-pulse-subtle">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                  {/* Upward Growth Bars */}
                  <rect x="3" y="14" width="3.5" height="7" rx="1" fill="currentColor" fillOpacity="0.8" />
                  <rect x="8.5" y="10" width="3.5" height="11" rx="1" fill="currentColor" fillOpacity="0.9" />
                  <rect x="14" y="6" width="3.5" height="15" rx="1" fill="currentColor" />
                  {/* Upward dynamic arrow */}
                  <path d="M4 10L10 4L14 8L19.5 2.5M19.5 2.5H15.5M19.5 2.5V6.5" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}

            {/* Expense Animated Card Badge */}
            {isExpense && (
              <div className="flex items-center justify-center p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-800 shadow-lg shadow-rose-500/20 border border-rose-200/80 dark:border-rose-700/80 text-rose-600 dark:text-rose-400 animate-pulse-subtle">
                <div className="relative">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                    <rect x="2" y="6" width="20" height="13" rx="2.5" fill="#FFE4E6" stroke="#F43F5E" strokeWidth="1.5" className="dark:fill-rose-950 dark:stroke-rose-500" />
                    <line x1="2" y1="10" x2="22" y2="10" stroke="#F43F5E" strokeWidth="1.5" className="dark:stroke-rose-500" />
                    <rect x="5" y="14" width="4" height="2" rx="0.5" fill="#E11D48" />
                    <rect x="11" y="14" width="2" height="2" rx="0.5" fill="#FDA4AF" />
                  </svg>
                  <div className="absolute -top-1.5 -left-1.5 p-0.5 rounded-full bg-white dark:bg-slate-800 text-rose-600">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 4v16M19 13l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            )}

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className={cn(
                  'p-1.5 rounded-xl transition-all duration-200 active:scale-90',
                  isIncome && 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/50',
                  isExpense && 'text-rose-700 dark:text-rose-300 hover:bg-rose-100/60 dark:hover:bg-rose-900/50',
                  !isIncome && !isExpense && 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-end gap-3 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default Modal;

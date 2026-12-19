import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X, Loader2, AlertCircle, AlertTriangle, Edit3 } from '@/icons/pageIcons';
import Button from './Button';
import { cn } from '../../utils/cn';

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Delete Transaction',
  subtitle,
  message = 'Are you sure you want to delete this transaction?',
  confirmText = 'Yes, Delete',
  cancelText = 'Cancel',
  showWarning = false,
  showCancel = true,
  warningText = 'This action cannot be revert back.',
  variant = 'danger',
  isLoading = false,
  error = null,
  seamless = false,
  contained = false,
  portal = true,
}) => {
  const isSeamless = seamless || title === 'Delete message for everyone?' || title === 'Delete message for everyone';
  const isContained = contained || !portal || isSeamless;
  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning' || showWarning;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !isLoading) onClose();
    };
    if (isOpen) {
      if (!isContained) {
        document.body.style.overflow = 'hidden';
      }
      window.addEventListener('keydown', handleKeyDown);
    } else {
      if (!isContained) {
        document.body.style.overflow = 'unset';
      }
    }
    return () => {
      if (!isContained) {
        document.body.style.overflow = 'unset';
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, isLoading, isContained]);

  if (!isOpen) return null;

  const content = isSeamless ? (
    <div
      className={cn(
        isContained
          ? 'absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto'
          : 'fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto'
      )}
    >
      {/* Blurred & darkened backdrop */}
      <div
        className={cn(
          isContained ? 'absolute inset-0' : 'fixed inset-0',
          'bg-black/40 dark:bg-black/60 backdrop-blur-xs transition-opacity'
        )}
        onClick={isLoading ? undefined : onClose}
      />

      {/* Centered white modal matching exact screenshot */}
      <div
        className={cn(
          'relative w-full max-w-[360px] sm:max-w-[380px] bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 z-10 flex flex-col my-auto',
          'border border-slate-200/70 dark:border-slate-800 shadow-2xl transition-all'
        )}
      >
        {/* Header Row */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/50 text-rose-600 dark:text-rose-400 border border-red-100/60 dark:border-red-900/40 shrink-0">
              <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 leading-snug">
                {title}
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 font-normal">
                {subtitle || 'Confirmation required'}
              </p>
            </div>
          </div>

          {/* Close (×) Button */}
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-5 mb-7">
          <p className="text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
            {message}
          </p>

          {/* Error Message if deletion fails */}
          {error && (
            <div className="mt-3 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[#BE123C] hover:bg-[#9F1239] dark:bg-rose-600 dark:hover:bg-rose-700 text-white shadow-xs transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  ) : (
    /* Standard ConfirmDialog for other modules */
    <div
      className={cn(
        isContained
          ? 'absolute inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto'
          : 'fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto'
      )}
    >
      {/* Backdrop */}
      <div
        className={cn(
          isContained ? 'absolute inset-0' : 'fixed inset-0',
          'bg-slate-950/60 backdrop-blur-sm'
        )}
        onClick={isLoading ? undefined : onClose}
      />

      {/* Dialog Card */}
      <div
        className={cn(
          'relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl overflow-hidden z-10 flex flex-col my-auto',
          'border border-slate-200 dark:border-slate-800 shadow-xl'
        )}
      >
        {/* Header */}
        <div className="p-5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex items-center justify-center w-10 h-10 rounded-xl shrink-0',
                isDanger
                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                  : isWarning
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                  : 'bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-cyan-400'
              )}
            >
              {isDanger ? (
                <Trash2 className="w-5 h-5" />
              ) : isWarning ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Edit3 className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 leading-snug">
                {title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle || 'Confirmation required'}
              </p>
            </div>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
            {message}
          </p>

          {showWarning && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{warningText || 'This action cannot be revert back.'}</span>
            </div>
          )}

          {error && (
            <div className="mt-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
          {showCancel && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={isLoading}
              className="rounded-lg px-4 font-medium"
            >
              {cancelText}
            </Button>
          )}
          <Button
            variant={isDanger ? 'danger' : 'primary'}
            size="sm"
            onClick={onConfirm || onClose}
            isLoading={isLoading}
            className={cn(
              'rounded-lg px-4 font-medium text-white',
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700'
                : isWarning
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-primary-600 hover:bg-primary-700 dark:bg-cyan-600 dark:hover:bg-cyan-700'
            )}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );

  if (isContained || !portal) {
    return content;
  }

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};

export default ConfirmDialog;

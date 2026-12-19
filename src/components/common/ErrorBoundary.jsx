import React from 'react';
import { AlertTriangle, RotateCcw, X } from '@/icons/pageIcons';
import { reportClientError, reportClientRecovery } from '../../utils/errorReporter';

export const formatErrorDetails = (error) => {
  if (!error) return 'Unknown error occurred.';
  if (error instanceof Error) {
    return error.stack || error.message;
  }
  if (typeof error === 'object') {
    try {
      const propNames = Object.getOwnPropertyNames(error);
      const obj = {};
      for (const key of propNames) {
        obj[key] = error[key];
      }
      return JSON.stringify(obj, null, 2);
    } catch {
      try {
        return JSON.stringify(error, null, 2);
      } catch {
        return String(error);
      }
    }
  }
  return String(error);
};

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, resetKey: props.resetKey, children: props.children };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  static getDerivedStateFromProps(props, state) {
    const shouldReset = state.hasError && (
      state.resetKey !== props.resetKey || state.children !== props.children
    );
    if (shouldReset || state.resetKey !== props.resetKey || state.children !== props.children) {
      return {
        ...(shouldReset ? { hasError: false, error: null, errorInfo: null } : {}),
        resetKey: props.resetKey,
        children: props.children,
      };
    }
    return null;
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    this.lastErrorPage = `${window.location.pathname}${window.location.hash}`.slice(0, 300);
    const formatted = formatErrorDetails(error);
    console.error('ErrorBoundary caught a render error:', formatted, error, errorInfo);
    reportClientError({ message: error?.message || formatted, stack: `${error?.stack || ''}\n${errorInfo?.componentStack || ''}`, source: 'React Error' });
  }

  componentDidUpdate(_prevProps, prevState) {
    if (prevState?.hasError && !this.state.hasError && this.lastErrorPage) {
      const currentPage = `${window.location.pathname}${window.location.hash}`.slice(0, 300);
      if (currentPage === this.lastErrorPage) {
        reportClientRecovery(null, currentPage);
      }
      this.lastErrorPage = null;
    }
  }

  handleTryAgain = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleClose = () => {
    if (typeof this.props.onClose === 'function') {
      this.setState({ hasError: false, error: null, errorInfo: null });
      this.props.onClose();
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.hash = '#/dashboard';
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return typeof this.props.fallback === 'function'
          ? this.props.fallback({ error: this.state.error, reset: this.handleTryAgain })
          : this.props.fallback;
      }

      return (
        <div className="min-h-[340px] flex flex-col items-center justify-center p-6 sm:p-10 text-center space-y-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm my-4 max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <div className="space-y-2 max-w-md">
            <h3 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              Oops! Something went wrong
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              We couldn&apos;t load this page right now. Please try again in a moment.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your data is safe. This issue may be temporary.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleTryAgain}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Try Again
            </button>
            <button
              type="button"
              onClick={this.handleClose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all active:scale-95 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Close
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;


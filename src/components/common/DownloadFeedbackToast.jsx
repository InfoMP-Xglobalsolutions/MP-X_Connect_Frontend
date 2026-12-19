import React from 'react';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  X,
  FileSpreadsheet,
  FileText,
  FileCode,
  FileArchive,
  File,
} from '@/icons/pageIcons';
import downloadFeedbackManager from '../../utils/downloadFeedbackManager';

/**
 * Helper to determine appropriate filetype icon based on extension
 */
const getFileIcon = (filename) => {
  if (!filename || typeof filename !== 'string') return File;
  const lower = filename.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
    return FileSpreadsheet;
  }
  if (lower.endsWith('.pdf') || lower.endsWith('.doc') || lower.endsWith('.docx')) {
    return FileText;
  }
  if (lower.endsWith('.zip') || lower.endsWith('.rar') || lower.endsWith('.tar') || lower.endsWith('.gz')) {
    return FileArchive;
  }
  if (lower.endsWith('.json') || lower.endsWith('.js') || lower.endsWith('.html')) {
    return FileCode;
  }
  return File;
};

/**
 * DownloadFeedbackToast
 * Non-blocking, native MP-X styled toast notifications for download progress.
 */
export const DownloadFeedbackToast = ({ downloads = [] }) => {
  if (!downloads || downloads.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Download Notifications"
      className="fixed bottom-6 right-6 z-[9999] pointer-events-none flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full px-4 sm:px-0"
    >
      {downloads.map((item) => {
        const isDownloading = item.status === 'downloading';
        const isCompleted = item.status === 'completed';
        const isFailed = item.status === 'failed';
        const FileTypeIcon = getFileIcon(item.filename);

        return (
          <div
            key={item.id}
            role="status"
            className="pointer-events-auto w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-slate-950/50 rounded-2xl p-3.5 transition-all duration-300 animate-slide-up select-none overflow-hidden group"
          >
            <div className="flex items-start justify-between gap-3">
              {/* Status Icon */}
              <div className="shrink-0 mt-0.5">
                {isDownloading && (
                  <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center shadow-2xs">
                    <Loader2 className="w-4.5 h-4.5 animate-spin" />
                  </div>
                )}
                {isCompleted && (
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-2xs">
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                )}
                {isFailed && (
                  <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-2xs">
                    <AlertCircle className="w-4.5 h-4.5 text-rose-600 dark:text-rose-400" />
                  </div>
                )}
              </div>

              {/* Status Message & Filename */}
              <div className="flex-1 min-w-0 pr-1">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100 tracking-tight">
                    {isDownloading && 'Downloading…'}
                    {isCompleted && 'Download completed'}
                    {isFailed && 'Download failed'}
                  </h4>
                </div>

                {/* Filename with icon */}
                {item.filename && (
                  <div
                    className="flex items-center gap-1.5 mt-0.5 text-slate-500 dark:text-slate-400 text-[11px] truncate"
                    title={item.filename}
                  >
                    <FileTypeIcon className="w-3 h-3 shrink-0 text-slate-400 dark:text-slate-500" />
                    <span className="truncate font-mono">{item.filename}</span>
                  </div>
                )}

                {/* Error message on failure */}
                {isFailed && item.error && (
                  <p className="text-[11px] text-rose-500 dark:text-rose-400 mt-1 line-clamp-1">
                    {item.error}
                  </p>
                )}
              </div>

              {/* Action Buttons (Retry / Dismiss) */}
              <div className="flex items-center gap-1 shrink-0 self-center">
                {isFailed && item.retryFn && (
                  <button
                    type="button"
                    onClick={() => downloadFeedbackManager.retryDownload(item.id)}
                    className="px-2.5 py-1 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-500 active:bg-primary-700 rounded-lg shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
                    title="Retry Download"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => downloadFeedbackManager.dismissDownload(item.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Dismiss notification"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Subtle progress indicator when downloading */}
            {isDownloading && (
              <div className="w-full h-0.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2.5">
                <div className="h-full bg-primary-600 dark:bg-primary-400 rounded-full animate-pulse-subtle w-full" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default DownloadFeedbackToast;

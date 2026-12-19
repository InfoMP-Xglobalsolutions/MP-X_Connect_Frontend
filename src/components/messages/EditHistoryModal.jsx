import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { X, Pencil, Clock, CheckCircle2, AlertCircle, RefreshCw } from '@/icons/pageIcons';
import messageService from '../../services/messageService';

/**
 * Tokenizes text preserving whitespace, punctuation, and words.
 */
function tokenize(text = '') {
  if (!text) return [];
  return text.match(/[\w\d]+|[^\w\d\s]+|\s+/gu) || [];
}

/**
 * Computes word-level diff between two text versions using LCS.
 * Returns array of { value: string, type: 'same' | 'added' | 'removed' }.
 */
export function computeWordDiff(oldText = '', newText = '') {
  if (oldText === newText) {
    return [{ value: newText || '', type: 'same' }];
  }
  if (!oldText) {
    return [{ value: newText || '', type: 'added' }];
  }
  if (!newText) {
    return [{ value: oldText || '', type: 'removed' }];
  }

  const words1 = tokenize(oldText);
  const words2 = tokenize(newText);
  const n = words1.length;
  const m = words2.length;

  // Max bound to ensure instant responsiveness on large texts
  if (n * m > 250000) {
    return [
      { value: oldText, type: 'removed' },
      { value: newText, type: 'added' },
    ];
  }

  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (words1[i - 1] === words2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = n;
  let j = m;
  const rawDiff = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && words1[i - 1] === words2[j - 1]) {
      rawDiff.push({ value: words1[i - 1], type: 'same' });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      rawDiff.push({ value: words2[j - 1], type: 'added' });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      rawDiff.push({ value: words1[i - 1], type: 'removed' });
      i--;
    }
  }

  rawDiff.reverse();

  // Merge contiguous segments of the same type
  const merged = [];
  for (const part of rawDiff) {
    if (merged.length > 0 && merged[merged.length - 1].type === part.type) {
      merged[merged.length - 1].value += part.value;
    } else {
      merged.push({ ...part });
    }
  }

  return merged;
}

/**
 * Formats a date into Zoho Cliq-style header, e.g. "Today, 24 October".
 */
function formatHistoryDateHeader(dateStr) {
  if (!dateStr) return 'Today';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Today';
  const now = new Date();
  const istParts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long',
  }).formatToParts(d);
  const ist = Object.fromEntries(istParts.map(({ type, value }) => [type, value]));
  const istToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' }).format(d) === new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' }).format(now);
  const yesterday = new Date(now.getTime() - 86400000);
  const istYesterday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' }).format(d) === new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', dateStyle: 'short' }).format(yesterday);
  const dayOfMonth = ist.day;
  const monthName = ist.month;
  const yearStr = ist.year !== new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(now) ? ` ${ist.year}` : '';

  if (istToday) return `Today, ${dayOfMonth} ${monthName}${yearStr}`;
  if (istYesterday) return `Yesterday, ${dayOfMonth} ${monthName}${yearStr}`;
  return `${ist.weekday}, ${dayOfMonth} ${monthName}${yearStr}`;
}

/**
 * Formats timestamp e.g. "11:42 AM".
 */
function formatHistoryTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
}

export const EditHistoryModal = ({
  isOpen,
  onClose,
  message,
  currentUserId,
}) => {
  const [viewChanges, setViewChanges] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const messageId = message?.id;

  const fetchHistory = useCallback(async () => {
    if (!messageId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await messageService.getMessageEditHistory(messageId, currentUserId);
      const data = res?.data || res;
      setHistoryData(data);
    } catch (err) {
      console.error('Failed to load edit history:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to load edit history.');
    } finally {
      setIsLoading(false);
    }
  }, [messageId, currentUserId]);

  useEffect(() => {
    if (isOpen && messageId) {
      fetchHistory();
    } else {
      setHistoryData(null);
      setError(null);
      setViewChanges(false);
    }
  }, [isOpen, messageId, fetchHistory]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Group versions by date header
  const groupedVersions = useMemo(() => {
    const rawVersions = historyData?.versions || [];
    if (!Array.isArray(rawVersions) || rawVersions.length === 0) {
      // Fallback if message object passed has content
      if (message) {
        return [
          {
            dateHeader: formatHistoryDateHeader(message.createdAt || message.timestamp),
            versions: [
              {
                version_number: 1,
                text: message.text || '',
                previous_text: null,
                is_original: true,
                is_latest: true,
                edited_at: message.createdAt || message.timestamp,
                editor_name: message.senderName || 'Author',
              },
            ],
          },
        ];
      }
      return [];
    }

    const groups = [];
    let currentHeader = null;
    let currentList = [];

    for (const v of rawVersions) {
      const header = formatHistoryDateHeader(v.edited_at);
      if (header !== currentHeader) {
        if (currentHeader && currentList.length > 0) {
          groups.push({ dateHeader: currentHeader, versions: currentList });
        }
        currentHeader = header;
        currentList = [v];
      } else {
        currentList.push(v);
      }
    }
    if (currentHeader && currentList.length > 0) {
      groups.push({ dateHeader: currentHeader, versions: currentList });
    }

    return groups;
  }, [historyData, message]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-history-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity cursor-pointer"
        onClick={onClose}
      />

      {/* Modal Dialog Card */}
      <div
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl overflow-hidden z-10 flex flex-col my-auto max-h-[88vh] border border-slate-200 dark:border-slate-800 shadow-2xl transition-all duration-300 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-800/40 shrink-0">
          {/* Left: Title with icon */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shrink-0 border border-[#D6E4FF] dark:border-blue-900/60">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="edit-history-modal-title"
                className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-tight"
              >
                Edit History
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {historyData?.versions?.length
                  ? `${historyData.versions.length} version${historyData.versions.length === 1 ? '' : 's'} recorded`
                  : 'Message revision timeline'}
              </p>
            </div>
          </div>

          {/* Right: View changes toggle + Close button */}
          <div className="flex items-center gap-3 shrink-0">
            {/* View Changes Toggle (Zoho Cliq Style) */}
            <label
              className="inline-flex items-center gap-2 cursor-pointer select-none group px-2 py-1 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
              title="Toggle highlighted differences between consecutive versions"
            >
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                View changes
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={viewChanges}
                onClick={() => setViewChanges((prev) => !prev)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#3155D9] focus:ring-offset-2 dark:focus:ring-offset-slate-900 ${
                  viewChanges ? 'bg-[#3155D9]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    viewChanges ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close edit history"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* Loading State */}
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center">
              <div className="w-9 h-9 border-3 border-[#3155D9] border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Loading edit history...
              </p>
            </div>
          ) : error ? (
            /* Error State */
            <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center mb-3">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Failed to load history
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs leading-relaxed">
                {error}
              </p>
              <button
                type="button"
                onClick={fetchHistory}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3155D9] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try again</span>
              </button>
            </div>
          ) : groupedVersions.length === 0 ? (
            /* Empty State */
            <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-[#3155D9] dark:text-blue-400 flex items-center justify-center mb-3">
                <Clock className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No revisions found
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs leading-relaxed">
                This message has not been edited yet or revision history is unavailable.
              </p>
            </div>
          ) : (
            /* Zoho Cliq Timeline Groups */
            groupedVersions.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-4">
                {/* Date Separator Header (e.g. "Today, 24 October") */}
                <div className="flex items-center justify-center gap-3">
                  <div className="h-px bg-slate-200 dark:bg-slate-700/80 flex-1" />
                  <span className="px-3 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200/80 dark:border-slate-700/60 shadow-2xs">
                    {group.dateHeader}
                  </span>
                  <div className="h-px bg-slate-200 dark:bg-slate-700/80 flex-1" />
                </div>

                {/* Vertical Timeline Track */}
                <div className="relative pl-6 sm:pl-7 border-l-2 border-slate-200 dark:border-slate-700/80 ml-4 sm:ml-5 space-y-6">
                  {group.versions.map((ver, verIdx) => {
                    const isLatest = ver.is_latest;
                    const isOriginal = ver.is_original;
                    const timeStr = formatHistoryTime(ver.edited_at);
                    const editorName = ver.editor_name || 'Author';

                    // Compute word diff if viewChanges is active and previous_text exists
                    const diffParts = viewChanges && !isOriginal && ver.previous_text !== null
                      ? computeWordDiff(ver.previous_text, ver.text)
                      : null;

                    return (
                      <div key={verIdx} className="relative group">
                        {/* Timeline Bullet Node */}
                        <div
                          className={`absolute -left-[31px] sm:-left-[35px] top-1.5 w-4 h-4 rounded-full flex items-center justify-center transition-all ${
                            isLatest
                              ? 'bg-[#3155D9] ring-4 ring-blue-100 dark:ring-blue-950/80 shadow-xs'
                              : isOriginal
                              ? 'bg-slate-400 dark:bg-slate-600 ring-4 ring-slate-100 dark:ring-slate-800'
                              : 'bg-blue-400 dark:bg-blue-500 ring-4 ring-blue-50 dark:ring-blue-950/50'
                          }`}
                        >
                          <div className="w-1.5 h-1.5 rounded-full bg-white" />
                        </div>

                        {/* Version Meta Header */}
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {editorName}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              •
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                              <Clock className="w-3 h-3 opacity-70" />
                              {timeStr || 'Time unavailable'}
                            </span>
                          </div>

                          {/* Version Badge */}
                          <div className="shrink-0">
                            {isLatest ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-[#EEF4FF] dark:bg-blue-950/80 text-[#3155D9] dark:text-blue-300 border border-[#D6E4FF] dark:border-blue-900/60 shadow-2xs">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                Latest
                              </span>
                            ) : isOriginal ? (
                              <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shadow-2xs">
                                Original message
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                Version {ver.version_number}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Version Content Container */}
                        <div
                          className={`rounded-2xl p-4 text-sm leading-relaxed transition-colors ${
                            isLatest
                              ? 'bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 shadow-2xs'
                              : 'bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50'
                          }`}
                        >
                          {/* Render Diff or Plain Text */}
                          {diffParts ? (
                            <div className="whitespace-pre-wrap break-words text-slate-800 dark:text-slate-200">
                              {diffParts.map((part, pIdx) => {
                                if (part.type === 'added') {
                                  return (
                                    <span
                                      key={pIdx}
                                      className="bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 font-medium px-1 py-0.5 rounded mx-0.5 underline decoration-emerald-500 decoration-2 underline-offset-2"
                                      title="Added text"
                                    >
                                      {part.value}
                                    </span>
                                  );
                                }
                                if (part.type === 'removed') {
                                  return (
                                    <span
                                      key={pIdx}
                                      className="bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 line-through px-1 py-0.5 rounded mx-0.5 opacity-75"
                                      title="Removed text"
                                    >
                                      {part.value}
                                    </span>
                                  );
                                }
                                return <span key={pIdx}>{part.value}</span>;
                              })}
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap break-words text-slate-800 dark:text-slate-200">
                              {ver.text || <span className="italic text-slate-400 dark:text-slate-500">(Empty text)</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            {viewChanges ? 'Viewing highlighted differences' : 'Viewing plain text versions'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditHistoryModal;

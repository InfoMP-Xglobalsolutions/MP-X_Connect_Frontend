/**
 * downloadFeedbackManager.js
 * Centralized, reactive state manager for tracking download status across MP-X Dashboard.
 * 
 * Provides instant status feedback ("Downloading…", "Download completed", "Download failed")
 * with retry capabilities and non-blocking toast notifications.
 */

class DownloadFeedbackManager {
  constructor() {
    this.downloads = [];
    this.listeners = new Set();
    this.timers = new Map();
    this.recentClickDownload = null;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  notify() {
    const state = [...this.downloads];
    this.listeners.forEach((listener) => {
      try {
        listener(state);
      } catch (err) {
        console.error('Error in downloadFeedback listener:', err);
      }
    });
  }

  getDownloads() {
    return [...this.downloads];
  }

  clearTimer(id) {
    if (this.timers.has(id)) {
      clearTimeout(this.timers.get(id));
      this.timers.delete(id);
    }
  }

  startDownload(optionsOrFilename, retryFn = null) {
    const options =
      typeof optionsOrFilename === 'string'
        ? { filename: optionsOrFilename, retryFn }
        : optionsOrFilename || {};

    const rawFilename = options.filename || 'File';
    const cleanFilename = String(rawFilename).trim();
    const source = options.source || 'programmatic';

    // De-duplicate: If a download with the same filename is already in progress or completed within the last 2500ms,
    // merge into that existing item rather than stacking duplicate toasts
    const now = Date.now();
    const existingDuplicate = this.downloads.find(
      (d) =>
        d.filename &&
        d.filename.toLowerCase() === cleanFilename.toLowerCase() &&
        (d.status === 'downloading' ||
          (d.completedAt && now - d.completedAt < 2500) ||
          (d.createdAt && now - d.createdAt < 2500))
    );
    if (existingDuplicate) {
      if (options.retryFn) {
        existingDuplicate.retryFn = options.retryFn;
      }
      return existingDuplicate.id;
    }

    if (
      this.recentClickDownload &&
      now - this.recentClickDownload.timestamp < 1500
    ) {
      const existing = this.downloads.find((d) => d.id === this.recentClickDownload.id);
      if (existing && (existing.status === 'downloading' || existing.filename === cleanFilename)) {
        existing.filename = cleanFilename;
        if (options.retryFn) {
          existing.retryFn = options.retryFn;
        }
        this.notify();
        return existing.id;
      }
    }

    const id = options.id || `dl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    this.clearTimer(id);

    const downloadItem = {
      id,
      filename: cleanFilename,
      status: 'downloading',
      error: null,
      retryFn: options.retryFn || retryFn,
      createdAt: now,
      source,
    };

    if (source === 'click') {
      this.recentClickDownload = { id, timestamp: now };
    }

    // Keep up to 3 most recent download toasts to avoid cluttering screen
    this.downloads = [downloadItem, ...this.downloads.filter((d) => d.id !== id)].slice(0, 3);
    this.notify();
    return id;
  }

  completeDownload(id, filename = null) {
    this.clearTimer(id);
    const item = this.downloads.find((d) => d.id === id);
    if (!item) return;

    item.status = 'completed';
    if (filename) {
      item.filename = String(filename).trim();
    }
    item.completedAt = Date.now();
    this.notify();

    // Automatically dismiss successful downloads after 3.5 seconds
    const timer = setTimeout(() => {
      this.dismissDownload(id);
    }, 3500);
    this.timers.set(id, timer);
  }

  failDownload(id, error = null, filename = null, retryFn = null) {
    this.clearTimer(id);
    const item = this.downloads.find((d) => d.id === id);
    if (!item) return;

    item.status = 'failed';
    item.error = error?.message || (typeof error === 'string' ? error : 'Download failed. Please try again.');
    if (filename) {
      item.filename = String(filename).trim();
    }
    if (retryFn) {
      item.retryFn = retryFn;
    }
    item.failedAt = Date.now();
    this.notify();

    // Failed downloads remain visible longer (10 seconds) to allow the user to click Retry
    const timer = setTimeout(() => {
      this.dismissDownload(id);
    }, 10000);
    this.timers.set(id, timer);
  }

  dismissDownload(id) {
    this.clearTimer(id);
    this.downloads = this.downloads.filter((d) => d.id !== id);
    this.notify();
  }

  async retryDownload(id) {
    const item = this.downloads.find((d) => d.id === id);
    if (!item || !item.retryFn) {
      this.dismissDownload(id);
      return;
    }

    this.clearTimer(id);
    item.status = 'downloading';
    item.error = null;
    this.notify();

    try {
      const result = item.retryFn();
      if (result && typeof result.then === 'function') {
        await result;
      }
      this.completeDownload(id, item.filename);
    } catch (err) {
      console.error('Download retry failed:', err);
      this.failDownload(id, err, item.filename, item.retryFn);
    }
  }

  /**
   * Helper wrapper to track any sync or async download routine cleanly
   */
  async trackDownload(filenameOrOptions, downloadFn) {
    const filename =
      typeof filenameOrOptions === 'string' ? filenameOrOptions : filenameOrOptions?.filename || 'File';
    const retryFn = () => this.trackDownload(filenameOrOptions, downloadFn);
    const id = this.startDownload({ filename, retryFn });

    try {
      const result = downloadFn();
      if (result && typeof result.then === 'function') {
        const asyncResult = await result;
        this.completeDownload(id, filename);
        return asyncResult;
      }
      this.completeDownload(id, filename);
      return result;
    } catch (err) {
      console.error(`Download failed for ${filename}:`, err);
      this.failDownload(id, err, filename, retryFn);
      throw err;
    }
  }
}

export const downloadFeedbackManager = new DownloadFeedbackManager();
export default downloadFeedbackManager;

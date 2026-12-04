import React, { createContext, useContext, useState, useEffect, useCallback, lazy, Suspense } from 'react';
import downloadFeedbackManager from '../utils/downloadFeedbackManager';

const DownloadFeedbackToast = lazy(() => import('../components/common/DownloadFeedbackToast'));

const DownloadFeedbackContext = createContext(null);

export const useDownloadFeedback = () => {
  const ctx = useContext(DownloadFeedbackContext);
  if (!ctx) {
    return {
      downloads: downloadFeedbackManager.getDownloads(),
      startDownload: downloadFeedbackManager.startDownload.bind(downloadFeedbackManager),
      completeDownload: downloadFeedbackManager.completeDownload.bind(downloadFeedbackManager),
      failDownload: downloadFeedbackManager.failDownload.bind(downloadFeedbackManager),
      dismissDownload: downloadFeedbackManager.dismissDownload.bind(downloadFeedbackManager),
      retryDownload: downloadFeedbackManager.retryDownload.bind(downloadFeedbackManager),
      trackDownload: downloadFeedbackManager.trackDownload.bind(downloadFeedbackManager),
    };
  }
  return ctx;
};

/**
 * Extracts a friendly filename or label from a clicked DOM element
 */
const extractFilenameFromElement = (element) => {
  if (!element) return 'File';

  // 1. Check download attribute on <a> tag
  const downloadAttr = element.getAttribute('download');
  if (downloadAttr && typeof downloadAttr === 'string' && downloadAttr !== 'true') {
    return downloadAttr;
  }

  // 2. Check href for URL filename
  const href = element.getAttribute('href');
  if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
    try {
      const cleanPath = href.split('?')[0].split('#')[0];
      const parts = cleanPath.split('/');
      const lastPart = parts[parts.length - 1];
      if (lastPart && (lastPart.includes('.') || lastPart.length > 2)) {
        return decodeURIComponent(lastPart);
      }
    } catch {
      // ignore URL parsing error
    }
  }

  // 3. Check title or aria-label
  const titleAttr = element.getAttribute('title') || element.getAttribute('aria-label');
  if (titleAttr && /download|export/i.test(titleAttr)) {
    const cleaned = titleAttr.replace(/^(download|export)\s*/i, '').trim();
    if (cleaned && cleaned.length > 2 && !/^(file|document|now)$/i.test(cleaned)) {
      return cleaned;
    }
  }

  // 4. Check element text content
  const text = (element.innerText || element.textContent || '').trim();
  if (text && /download|export/i.test(text)) {
    const cleaned = text.replace(/^(download|export)\s*/i, '').trim();
    if (cleaned && cleaned.length > 2 && !/^(file|document|now)$/i.test(cleaned)) {
      return cleaned;
    }
  }

  return 'Document';
};

/**
 * Checks whether an interactive DOM element represents a download action
 */
const isDownloadTriggerElement = (element) => {
  if (!element || typeof element.getAttribute !== 'function') return false;

  // Ignore internal programmatic download triggers or explicit opt-outs
  if (
    element.hasAttribute('data-internal-download') ||
    element.hasAttribute('data-no-download-feedback') ||
    element.getAttribute('data-download-internal') === 'true'
  ) {
    return false;
  }

  // Ignore temporary blob or data URLs used internally to save files
  const href = element.getAttribute('href') || '';
  if (href.startsWith('blob:') || href.startsWith('data:')) {
    return false;
  }

  // Has explicit download attribute
  if (element.hasAttribute('download')) return true;

  // Has data-download or data-export attribute
  if (element.hasAttribute('data-download') || element.hasAttribute('data-export')) return true;

  // Exclude explicit print actions
  const title = (element.getAttribute('title') || '').toLowerCase();
  const aria = (element.getAttribute('aria-label') || '').toLowerCase();
  const text = (element.innerText || element.textContent || '').toLowerCase().trim();
  if (text.includes('print') || title.includes('print') || aria.includes('print')) {
    return false;
  }

  // Contains a Lucide download icon
  const hasDownloadIcon = Boolean(
    element.querySelector('.lucide-download, [data-icon="download"], svg.lucide-download') ||
    (element.tagName === 'svg' && element.classList.contains('lucide-download'))
  );
  if (hasDownloadIcon) return true;

  // Check button text or attributes for download keywords
  if (
    /download/i.test(text) ||
    /download/i.test(title) ||
    /download/i.test(aria)
  ) {
    return true;
  }

  // Check for export keywords if in a button or link
  if (
    /export/i.test(text) ||
    /export/i.test(title) ||
    /export/i.test(aria)
  ) {
    // Make sure it's an export button/link, not just a label or table cell
    const tagName = element.tagName.toLowerCase();
    if (['button', 'a'].includes(tagName) || element.getAttribute('role') === 'button') {
      return true;
    }
  }

  return false;
};

export const DownloadFeedbackProvider = ({ children }) => {
  const [downloads, setDownloads] = useState(() => downloadFeedbackManager.getDownloads());

  useEffect(() => {
    const unsub = downloadFeedbackManager.subscribe((newDownloads) => {
      setDownloads(newDownloads);
    });
    return unsub;
  }, []);

  // Global click capture to detect user clicking any Download / Export button
  useEffect(() => {
    const handleGlobalClick = (event) => {
      try {
        // Ignore synthetic/untrusted clicks dispatched programmatically (e.g., link.click())
        if (!event || event.isTrusted === false) return;

        const target = event.target?.closest?.('button, a, [role="button"]');
        if (!target || !isDownloadTriggerElement(target)) return;

        const filename = extractFilenameFromElement(target);
        const retryFn = () => {
          try {
            target.click();
          } catch (e) {
            console.warn('Retry click failed:', e);
          }
        };

        const downloadId = downloadFeedbackManager.startDownload({
          filename,
          retryFn,
          source: 'click',
        });

        // If this was a direct anchor link or static action not followed by a programmatic download,
        // complete the download feedback once the browser trigger has initiated
        setTimeout(() => {
          const current = downloadFeedbackManager.getDownloads().find((d) => d.id === downloadId);
          if (current && current.status === 'downloading' && current.source === 'click') {
            downloadFeedbackManager.completeDownload(downloadId, current.filename);
          }
        }, 850);
      } catch (err) {
        console.error('Error handling download click feedback:', err);
      }
    };

    document.addEventListener('click', handleGlobalClick, { capture: true });
    return () => {
      document.removeEventListener('click', handleGlobalClick, { capture: true });
    };
  }, []);

  const startDownload = useCallback((options, retryFn) => {
    return downloadFeedbackManager.startDownload(options, retryFn);
  }, []);

  const completeDownload = useCallback((id, filename) => {
    downloadFeedbackManager.completeDownload(id, filename);
  }, []);

  const failDownload = useCallback((id, error, filename, retryFn) => {
    downloadFeedbackManager.failDownload(id, error, filename, retryFn);
  }, []);

  const dismissDownload = useCallback((id) => {
    downloadFeedbackManager.dismissDownload(id);
  }, []);

  const retryDownload = useCallback((id) => {
    return downloadFeedbackManager.retryDownload(id);
  }, []);

  const trackDownload = useCallback((filenameOrOptions, downloadFn) => {
    return downloadFeedbackManager.trackDownload(filenameOrOptions, downloadFn);
  }, []);

  const contextValue = {
    downloads,
    startDownload,
    completeDownload,
    failDownload,
    dismissDownload,
    retryDownload,
    trackDownload,
  };

  return (
    <DownloadFeedbackContext.Provider value={contextValue}>
      {children}
      {downloads.length > 0 && (
        <Suspense fallback={null}>
          <DownloadFeedbackToast downloads={downloads} />
        </Suspense>
      )}
    </DownloadFeedbackContext.Provider>
  );
};

export default DownloadFeedbackProvider;

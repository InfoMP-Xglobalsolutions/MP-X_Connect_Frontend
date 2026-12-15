const resolveBackendUrl = () => {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  return `${window.location.protocol}//${host}:8000`;
};

const redact = (value) => String(value || '')
  .replace(/bearer\s+[\w.-]+/gi, 'Bearer [REDACTED]')
  .replace(/(password|token|secret|authorization)(\s*[:=]\s*)[^\s,;]+/gi, '$1$2[REDACTED]')
  .slice(0, 8000);

let lastReport = { key: '', at: 0 };
const QUEUE_KEY = 'mpx_pending_operational_errors';
const ACTIVE_OPERATIONS_KEY = 'mpx_active_operational_error_operations';
const pendingReportByOperation = new Map();

const readActiveOperations = () => {
  try {
    const entries = JSON.parse(localStorage.getItem(ACTIVE_OPERATIONS_KEY) || '[]');
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
};

const writeActiveOperations = (entries) => {
  try {
    localStorage.setItem(ACTIVE_OPERATIONS_KEY, JSON.stringify([...new Set(entries)].slice(-50)));
  } catch {
    // Keep reporting best effort if browser storage is unavailable.
  }
};

const enqueueFailedReport = (payload) => {
  try {
    const queued = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    queued.push(payload);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queued.slice(-50)));
  } catch {
    // Storage can be unavailable in private browsing; keep reporting best effort.
  }
};

const flushFailedReports = async () => {
  let queued = [];
  try {
    queued = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return;
  }
  if (!Array.isArray(queued) || queued.length === 0) return;

  const baseUrl = resolveBackendUrl();
  const token = sessionStorage.getItem('mpx_auth_token') || localStorage.getItem('mpx_auth_token');
  try {
    const response = await fetch(`${baseUrl}/api/audit-logs/client-error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      keepalive: true,
      body: JSON.stringify(queued[0]),
    });
    if (!response.ok) return;
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('mpx_audit_logs_changed'));
    queued.shift();
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queued));
    if (queued.length) await flushFailedReports();
  } catch {
    // Retry on the next successful API request or browser online event.
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', flushFailedReports);
  window.addEventListener('load', flushFailedReports, { once: true });
}

export const reportClientError = ({ message, stack, source = 'frontend', requestId, operation } = {}) => {
  if (typeof window === 'undefined') return;
  const safeMessage = redact(message || 'Unknown client error');
  const key = `${source}:${safeMessage}`;
  const now = Date.now();
  if (key === lastReport.key && now - lastReport.at < 3000) return;
  lastReport = { key, at: now };

  const baseUrl = resolveBackendUrl();
  if (!baseUrl) return;
  const token = sessionStorage.getItem('mpx_auth_token') || localStorage.getItem('mpx_auth_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const payload = {
    message: safeMessage,
    stack: redact(stack),
    source: redact(source).slice(0, 80),
    page: `${window.location.pathname}${window.location.hash}`.slice(0, 300),
    request_id: requestId || undefined,
    operation: redact(operation).slice(0, 300) || undefined,
  };
  if (operation) writeActiveOperations([...readActiveOperations(), operation]);
  if (payload.page && source === 'React Error') {
    writeActiveOperations([...readActiveOperations(), `page:${payload.page}`]);
  }

  const reportPromise = fetch(`${baseUrl}/api/audit-logs/client-error`, {
    method: 'POST',
    headers,
    keepalive: true,
    body: JSON.stringify(payload),
  }).then((response) => {
    if (!response.ok) enqueueFailedReport(payload);
    else window.dispatchEvent(new Event('mpx_audit_logs_changed'));
  }).catch(() => enqueueFailedReport(payload));
  if (operation) {
    pendingReportByOperation.set(operation, reportPromise);
    reportPromise.finally(() => {
      if (pendingReportByOperation.get(operation) === reportPromise) {
        pendingReportByOperation.delete(operation);
      }
    });
  }
};

export const reportClientRecovery = (operation, page) => {
  const pageKey = page ? `page:${page}` : '';
  const active = readActiveOperations();
  if (typeof window === 'undefined' || (!operation && !page) || !active.includes(operation || pageKey)) return;
  const baseUrl = resolveBackendUrl();
  if (!baseUrl) return;
  const token = sessionStorage.getItem('mpx_auth_token') || localStorage.getItem('mpx_auth_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const pendingReport = operation ? pendingReportByOperation.get(operation) : null;
  Promise.resolve(pendingReport).then(() => flushFailedReports()).then(() => fetch(`${baseUrl}/api/audit-logs/client-recovery`, {
    method: 'POST',
    headers,
    keepalive: true,
    body: JSON.stringify({ operation: operation || undefined, page: page || undefined }),
  })).then((response) => {
    if (!response.ok) return;
    writeActiveOperations(readActiveOperations().filter((entry) => entry !== operation && entry !== pageKey));
    window.dispatchEvent(new Event('mpx_audit_logs_changed'));
  }).catch(() => {});
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, RefreshCw, Search } from '@/icons/pageIcons';
import api from '../../services/api';
import { formatDate as formatAppDate } from '../../utils/formatDate';

const PAGE_SIZE = 50;

const formatDate = (value) => {
  return value ? formatAppDate(value, 'full') : '-';
};

const getDetails = (item) => {
  try {
    return typeof item.new_values === 'string' ? JSON.parse(item.new_values) : (item.new_values || {});
  } catch {
    return {};
  }
};

export default function AuditLog() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestSequence = useRef(0);

  const loadLogs = useCallback(async (nextSkip = 0) => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError('');
    try {
      const fetchPage = (pageSkip) => api.get('/api/audit-logs/', {
        params: {
          category: 'APP_ERROR',
          status: 'FAILED',
          search: search.trim() || undefined,
          source: source === 'ALL' ? undefined : source,
          skip: pageSkip,
          limit: PAGE_SIZE,
        },
        cache: false,
      });
      let pageSkip = nextSkip;
      let result = await fetchPage(pageSkip);
      if (result?.total > 0 && pageSkip >= result.total) {
        pageSkip = Math.floor((result.total - 1) / PAGE_SIZE) * PAGE_SIZE;
        result = await fetchPage(pageSkip);
      }
      if (requestId !== requestSequence.current) return;
      setItems(result?.items || []);
      setTotal(result?.total || 0);
      setSkip(result?.total ? pageSkip : 0);
    } catch (loadError) {
      if (requestId !== requestSequence.current) return;
      setError(loadError?.message || 'Could not load audit logs.');
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [search, source]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadLogs(0), search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [loadLogs, search]);

  useEffect(() => {
    const handleAuditLogChange = () => loadLogs(skip);
    window.addEventListener('mpx_audit_logs_changed', handleAuditLogChange);
    return () => window.removeEventListener('mpx_audit_logs_changed', handleAuditLogChange);
  }, [loadLogs, skip]);

  return (
    <section className="w-full min-w-0 space-y-4 animate-fade-in sm:space-y-5">
      <header className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-600">System Monitoring</p>
          <h1 className="mt-1 text-sm font-semibold tracking-tight text-slate-900 sm:text-base dark:text-slate-100">Audit Log</h1>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <label className="relative block min-w-0 w-full sm:w-64 md:w-72 lg:w-80">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} maxLength={200} onChange={(event) => setSearch(event.target.value)} placeholder="Search error, page or request ID" className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-400 dark:border-slate-700 dark:bg-slate-950" />
          </label>
          <select value={source} onChange={(event) => setSource(event.target.value)} className="w-36 min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:w-40 dark:border-slate-700 dark:bg-slate-950">
            <option value="ALL">All sources</option>
            <optgroup label="Frontend">
              <option value="Frontend Error">Frontend errors</option>
              <option value="API Error">API errors</option>
              <option value="Network Error">Network errors</option>
              <option value="React Error">React errors</option>
              <option value="Promise Error">Promise errors</option>
              <option value="Browser Error">Browser errors</option>
              <option value="Realtime Error">Realtime errors</option>
            </optgroup>
            <optgroup label="Backend">
              <option value="Database Error">Database errors</option>
              <option value="Server Error">Server errors</option>
              <option value="Middleware Error">Middleware errors</option>
              <option value="Background Job Error">Background job errors</option>
              <option value="Scheduler Error">Scheduler errors</option>
              <option value="Email Delivery Error">Email delivery errors</option>
              <option value="Storage Error">Storage errors</option>
            </optgroup>
          </select>
          <button type="button" onClick={() => loadLogs(skip)} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </header>

      <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <p className="border-b border-slate-100 px-4 py-2 text-xs text-slate-500 dark:border-slate-800">Incidents clear after the failing request succeeds or a page error boundary recovers. Repeated failures appear again automatically.</p>
        {error && <div role="alert" className="m-3 flex min-w-0 items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300 sm:m-4"><AlertTriangle size={17} className="mt-0.5 shrink-0" /><span className="min-w-0 break-words">{error}</span></div>}
        <div className="hidden overflow-x-auto xl:block">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/70">
              <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Error</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Request ID</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {!loading && items.length === 0 && !error && <tr><td colSpan="5" className="px-4 py-14 text-center text-slate-500">No unresolved application errors.</td></tr>}
              {items.map((item) => {
                const details = getDetails(item);
                return <tr key={item.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">{formatDate(item.created_at)}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${String(item.entity_type).toLowerCase() === 'backend' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'}`}>{details.source || item.entity_type || 'frontend'}</span><div className="mt-1 text-xs text-slate-500">{details.error_type || details.page || ''}</div>{details.database_object && <div className="mt-1 text-xs text-slate-500">Table: {details.database_object}</div>}</td>
                  <td className="max-w-[560px] px-4 py-3"><p className="break-words font-medium text-slate-800 dark:text-slate-100">{item.description}</p>{details.occurrences > 1 && <p className="mt-1 text-xs text-slate-500">Repeated {details.occurrences} times</p>}{details.stack && <details className="mt-2"><summary className="cursor-pointer text-xs text-violet-600">View details</summary><pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-950 p-3 text-xs text-slate-100">{details.stack}</pre></details>}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.actor_email || 'system'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{item.request_id || '—'}</td>
                </tr>;
              })}
              {loading && <tr><td colSpan="5" className="px-4 py-14 text-center text-slate-500">Loading errors…</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-slate-100 xl:hidden dark:divide-slate-800">
          {!loading && items.length === 0 && !error && <p className="px-4 py-12 text-center text-sm text-slate-500">No unresolved application errors.</p>}
          {items.map((item) => {
            const details = getDetails(item);
            const isBackend = String(item.entity_type).toLowerCase() === 'backend';
            return <article key={item.id} className="min-w-0 space-y-3 p-4">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <span className={`max-w-full break-all rounded-full px-2 py-1 text-xs font-semibold ${isBackend ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'}`}>{details.source || item.entity_type || 'frontend'}</span>
                <time className="text-right text-xs text-slate-500">{formatDate(item.created_at)}</time>
              </div>
              {details.page && <p className="break-all text-xs text-slate-500">{details.page}</p>}
              {details.error_type && <p className="text-xs text-slate-500">Type: {details.error_type}</p>}
              {details.database_object && <p className="break-all text-xs text-slate-500">Table: {details.database_object}</p>}
              <p className="break-words text-sm font-medium text-slate-800 dark:text-slate-100">{item.description}</p>
              {details.occurrences > 1 && <p className="text-xs text-slate-500">Repeated {details.occurrences} times</p>}
              <div className="grid min-w-0 grid-cols-1 gap-2 text-xs text-slate-500 sm:grid-cols-2">
                <p className="min-w-0 break-all">User: {item.actor_email || 'system'}</p>
                <p className="min-w-0 break-all font-mono">Request: {item.request_id || '-'}</p>
              </div>
              {details.stack && <details><summary className="cursor-pointer text-xs text-violet-600">View details</summary><pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-950 p-3 text-xs text-slate-100">{details.stack}</pre></details>}
            </article>;
          })}
          {loading && <p className="px-4 py-12 text-center text-sm text-slate-500">Loading errors...</p>}
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3 py-3 text-sm text-slate-500 sm:px-4 dark:border-slate-800">
          <span>{total ? `${skip + 1}–${skip + items.length} of ${total}` : '0 errors'}</span>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous page" disabled={skip === 0 || loading} onClick={() => loadLogs(Math.max(0, skip - PAGE_SIZE))} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Next page" disabled={skip + PAGE_SIZE >= total || loading} onClick={() => loadLogs(skip + PAGE_SIZE)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"><ChevronRight size={18} /></button>
          </div>
        </footer>
      </div>
    </section>
  );
}

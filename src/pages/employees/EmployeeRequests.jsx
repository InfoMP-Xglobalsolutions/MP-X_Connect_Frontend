import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, UserRoundCheck, XCircle, Clock3 } from 'lucide-react';
import api from '../../services/api';

export const EmployeeRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadRequests = useCallback(async () => {
    setError('');
    try {
      const rows = await api.get('/api/employees/approval-requests', { params: { _ts: Date.now() } });
      setRequests(Array.isArray(rows) ? rows : []);
    } catch (requestError) {
      setError(requestError.message || 'Could not load employee requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const reviewRequest = async (request, approved) => {
    setProcessingId(request.employee_id);
    setError('');
    setNotice('');
    try {
      const result = await api.post(`/api/employees/${encodeURIComponent(request.employee_id)}/approval`, { approved });
      setRequests((current) => current.filter((item) => item.employee_id !== request.employee_id));
      setNotice(result.message || (approved ? 'Employee approved.' : 'Employee request rejected.'));
      window.dispatchEvent(new Event('mpx_employee_requests_changed'));
    } catch (requestError) {
      setError(requestError.message || 'Could not review this request.');
    } finally {
      setProcessingId('');
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Employee Requests</h1>
        </div>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">{notice}</div>}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">Loading employee requests…</div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Clock3 className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 font-semibold text-slate-800 dark:text-slate-100">No pending requests</h2>
        </div>
      ) : (
        <section className="space-y-3">
          {requests.map((request) => {
            const isProcessing = processingId === request.employee_id;
            return (
              <article key={request.employee_id} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">{request.full_name}</h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{request.corporate_email}</p>
                  <p className="mt-1 text-xs text-slate-500">{request.department || 'Department not set'} · {request.position || 'Position not set'} · Requested by {request.created_by || 'Manager'}</p>
                  {request.contact_phone && <p className="mt-1 text-xs text-slate-500">{request.contact_phone}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => reviewRequest(request, true)}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <UserRoundCheck className="h-4 w-4" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewRequest(request, false)}
                    disabled={isProcessing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/30"
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
};

export default EmployeeRequests;

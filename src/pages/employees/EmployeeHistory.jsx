import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock3, RefreshCw } from '@/icons/pageIcons';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import employeeService from '../../services/employeeService';
import { EMPLOYMENT_STATUS_OPTIONS, getEmploymentStatusTextClass } from '../../utils/employmentStatusStyles';

const formatDate = (value) => {
  if (!value) return '—';
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const EmployeeHistory = () => {
  const [entries, setEntries] = useState([]);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const employees = await employeeService.getEmployees();
      setEmployeeCount(employees.length);
      const results = await Promise.allSettled(
        employees.map(async (employee) => {
          const response = await employeeService.getEmploymentStatusHistory(employee.id);
          return (response?.history || []).map((record) => ({
            ...record,
            employeeId: employee.id,
            employeeName: employee.name,
            employeeRole: employee.role,
            employeeDepartment: employee.department,
            currentStatus: response.current_status || employee.status,
          }));
        })
      );

      const historyEntries = results.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
      setEntries(historyEntries.sort((a, b) => {
        const dateOrder = String(b.start_date || '').localeCompare(String(a.start_date || ''));
        if (dateOrder) return dateOrder;

        const sameEmployee = String(a.employeeId) === String(b.employeeId);
        if (sameEmployee) return Number(b.id || 0) - Number(a.id || 0);

        return String(a.employeeName || '').localeCompare(String(b.employeeName || ''));
      }));
      if (results.length > 0 && historyEntries.length === 0) {
        setError('Employee status history could not be loaded. Please refresh and try again.');
      }
    } catch (requestError) {
      setError(requestError?.detail || requestError?.message || 'Could not load employee history.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
    window.addEventListener('mpx_employee_status_updated', loadHistory);
    return () => window.removeEventListener('mpx_employee_status_updated', loadHistory);
  }, [loadHistory]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesSearch = !query || [entry.employeeName, entry.employeeId, entry.employeeRole, entry.employeeDepartment]
        .some((value) => String(value || '').toLowerCase().includes(query));
      const matchesStatus = statusFilter === 'All statuses' || entry.status === statusFilter;
      const periodEnd = entry.end_date || '9999-12-31';
      const matchesDateRange = (!fromDate || periodEnd >= fromDate) && (!toDate || entry.start_date <= toDate);
      return matchesSearch && matchesStatus && matchesDateRange;
    });
  }, [entries, search, statusFilter, fromDate, toDate]);

  return (
    <main className="w-full min-w-0 py-3 sm:py-5 space-y-5">
      <header className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-3 min-w-0">
        <div>
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Clock3 className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            <h1 className="text-xl font-semibold">Employee History</h1>
          </div>
        </div>
      </header>

      <section className="rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] items-stretch gap-3">
          <label className="w-full min-w-0">
            <span className="sr-only">Search employees</span>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search by employee, ID, role..."
              className="w-full max-w-none"
              inputClassName="h-[38px] rounded-[8px] border-slate-300 shadow-none dark:border-slate-700"
            />
          </label>
          <div className="w-full min-w-0">
            <Select
              aria-label="Filter status history"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              options={['All statuses', ...EMPLOYMENT_STATUS_OPTIONS]}
              className="rounded-[8px]"
            />
          </div>
          <label className="w-full min-w-0">
              <span className="sr-only">From date</span>
              <input
                type="date"
                aria-label="History from date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="h-[38px] w-full rounded-[8px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 sm:px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
              />
          </label>
          <label className="w-full min-w-0">
              <span className="sr-only">To date</span>
              <input
                type="date"
                aria-label="History to date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="h-[38px] w-full rounded-[8px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 sm:px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
              />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
          <span>{isLoading ? 'Loading employee history...' : `${filteredEntries.length} status period${filteredEntries.length === 1 ? '' : 's'} shown`}</span>
          <span>{employeeCount} employee{employeeCount === 1 ? '' : 's'}</span>
        </div>

        {error && <p role="alert" className="rounded-lg bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}

        {!isLoading && !error && filteredEntries.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {entries.length === 0 ? 'No employee status history has been recorded yet.' : 'No history matches your search.'}
          </div>
        )}

        {filteredEntries.length > 0 && (
          <>
            <div className="hidden xl:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Employee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Period</th>
                    <th className="px-4 py-3 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredEntries.map((entry, index) => (
                    <tr key={entry.id || `${entry.employeeId}-${entry.start_date}-${index}`} className="text-slate-700 dark:text-slate-300">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{entry.employeeName}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{entry.employeeId}{entry.employeeRole ? ` · ${entry.employeeRole}` : ''}</p>
                      </td>
                      <td className="px-4 py-3"><span className={`text-xs font-semibold ${getEmploymentStatusTextClass(entry.status)}`}>{entry.status}</span></td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">{formatDate(entry.start_date)} – {entry.end_date ? formatDate(entry.end_date) : 'Present'}</td>
                      <td className="px-4 py-3 text-xs break-words">{entry.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-3 xl:hidden">
              {filteredEntries.map((entry, index) => (
                <article key={entry.id || `${entry.employeeId}-${entry.start_date}-${index}`} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 min-w-0">
                  <div className="flex flex-col min-[420px]:flex-row min-[420px]:items-start min-[420px]:justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-medium text-sm text-slate-900 dark:text-slate-100 break-words">{entry.employeeName}</h2>
                      <p className="mt-0.5 text-xs text-slate-500 break-words">{entry.employeeId}{entry.employeeRole ? ` · ${entry.employeeRole}` : ''}</p>
                    </div>
                    <span className={`self-start shrink-0 text-xs font-semibold ${getEmploymentStatusTextClass(entry.status)}`}>{entry.status}</span>
                  </div>
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-2 text-xs">
                    <span className="text-slate-500">Period: </span>
                    <span className="text-slate-700 dark:text-slate-300">{formatDate(entry.start_date)} – {entry.end_date ? formatDate(entry.end_date) : 'Present'}</span>
                  </div>
                  {entry.notes && <p className="text-xs text-slate-600 dark:text-slate-300 break-words">{entry.notes}</p>}
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
};

export default EmployeeHistory;

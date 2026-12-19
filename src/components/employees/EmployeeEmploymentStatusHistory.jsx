import React, { useEffect, useMemo, useState } from 'react';
import { History, Plus } from '@/icons/pageIcons';
import Button from '../common/Button';
import Select from '../common/Select';
import Badge from '../common/Badge';
import employeeService from '../../services/employeeService';
import { EMPLOYMENT_STATUS_OPTIONS, getEmploymentStatusBadgeClass, getEmploymentStatusOptionClass } from '../../utils/employmentStatusStyles';

const getToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const formatDate = (value) => {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const EmployeeEmploymentStatusHistory = ({ employeeId, currentStatus, onStatusChanged }) => {
  const [history, setHistory] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(currentStatus || 'Active');
  const [effectiveDate, setEffectiveDate] = useState(getToday);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedStatus(currentStatus || 'Active');
  }, [currentStatus]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    employeeService.getEmploymentStatusHistory(employeeId)
      .then((response) => {
        if (!isMounted) return;
        setHistory(response?.history || []);
        if (response?.current_status) {
          setSelectedStatus(response.current_status);
          onStatusChanged?.(response.current_status);
        }
      })
      .catch((requestError) => {
        if (isMounted) setError(requestError?.detail || requestError?.message || 'Could not load employment history.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [employeeId, onStatusChanged]);

  const latestRecord = history[history.length - 1];
  const statusOptions = useMemo(
    () => EMPLOYMENT_STATUS_OPTIONS.map((status) => ({
      label: status,
      value: status,
      className: getEmploymentStatusOptionClass(status),
    })),
    []
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!effectiveDate) {
      setError('Choose the date this status started.');
      return;
    }
    if (latestRecord?.start_date && effectiveDate < latestRecord.start_date) {
      setError(`The new status date must be ${formatDate(latestRecord.start_date)} or later.`);
      return;
    }

    setIsSaving(true);
    try {
      const response = await employeeService.changeEmploymentStatus(employeeId, {
        status: selectedStatus,
        effective_date: effectiveDate,
        notes: notes.trim() || null,
      });
      setHistory(response?.history || []);
      const nextStatus = response?.current_status || selectedStatus;
      setSelectedStatus(nextStatus);
      onStatusChanged?.(nextStatus);
      setNotes('');
      setEffectiveDate(getToday());
    } catch (requestError) {
      setError(requestError?.detail || requestError?.message || 'Could not save the status update.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-4 sm:p-6 space-y-4 sm:space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <History className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            <h2 className="text-sm font-semibold">Employment Status History</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Track each status period and when it changed.</p>
        </div>
        <Badge variant="neutral" size="sm" className={getEmploymentStatusBadgeClass(currentStatus)}>
          {currentStatus || 'Active'}
        </Badge>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end min-w-0">
        <Select
          label="New Status"
          value={selectedStatus}
          onChange={(event) => setSelectedStatus(event.target.value)}
          options={statusOptions}
        />
        <label className="block space-y-1">
          <span className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">Effective Date</span>
          <input
            type="date"
            value={effectiveDate}
            min={latestRecord?.start_date || undefined}
            max={getToday()}
            onChange={(event) => setEffectiveDate(event.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
            required
          />
        </label>
        <label className="block space-y-1 md:col-span-2">
          <span className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">Note <span className="text-slate-400">(optional)</span></span>
          <input
            type="text"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
            placeholder="Add a short note about this change"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary-500"
          />
        </label>
        <div className="sm:col-span-2 flex justify-end">
          <Button type="submit" size="sm" className="w-full sm:w-auto" icon={isSaving ? undefined : Plus} isLoading={isSaving}>
            Save Status Update
          </Button>
        </div>
      </form>

      {error && <p role="alert" className="rounded-lg bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
        {isLoading ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading status history…</p>
        ) : history.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">No status history yet.</p>
        ) : (
          <ol className="space-y-0">
            {[...history].reverse().map((record, index) => (
              <li key={record.id || `${record.status}-${record.start_date}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
                {index < history.length - 1 && <span className="absolute left-[7px] top-4 bottom-0 w-px bg-slate-200 dark:bg-slate-700" />}
                <span className="relative mt-1.5 w-4 h-4 rounded-full border-4 border-white dark:border-slate-900 bg-primary-500 shadow-sm shrink-0" />
                <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5">
                  <div>
                    <Badge variant="neutral" size="sm" className={getEmploymentStatusBadgeClass(record.status)}>{record.status}</Badge>
                    {record.notes && <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{record.notes}</p>}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-right break-words">
                    {formatDate(record.start_date)} – {record.end_date ? formatDate(record.end_date) : 'Present'}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
};

export default EmployeeEmploymentStatusHistory;

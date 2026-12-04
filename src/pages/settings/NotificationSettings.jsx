import React, { useState } from 'react';
import Button from '../../components/common/Button';

export const NotificationSettings = () => {
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [invoiceAlerts, setInvoiceAlerts] = useState(true);
  const [systemUptimeAlerts, setSystemUptimeAlerts] = useState(true);
  const [taskAssignments, setTaskAssignments] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          Notification Channels & Delivery
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Email Digest & Weekly KPI Reports</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Receive summary digest every Monday morning</p>
          </div>
          <input
            type="checkbox"
            checked={emailAlerts}
            onChange={(e) => setEmailAlerts(e.target.checked)}
            className="w-4 h-4 rounded text-primary-600 cursor-pointer"
          />
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Client Payments & Overdue Invoices</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Instant alerts when invoices pass due dates</p>
          </div>
          <input
            type="checkbox"
            checked={invoiceAlerts}
            onChange={(e) => setInvoiceAlerts(e.target.checked)}
            className="w-4 h-4 rounded text-primary-600 cursor-pointer"
          />
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">High-Latency & Infrastructure Alerts</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Critical notifications if system uptime drops</p>
          </div>
          <input
            type="checkbox"
            checked={systemUptimeAlerts}
            onChange={(e) => setSystemUptimeAlerts(e.target.checked)}
            className="w-4 h-4 rounded text-primary-600 cursor-pointer"
          />
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Sprint Task Assignments & Mentions</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Real-time alerts for @mentions in sprint tasks</p>
          </div>
          <input
            type="checkbox"
            checked={taskAssignments}
            onChange={(e) => setTaskAssignments(e.target.checked)}
            className="w-4 h-4 rounded text-primary-600 cursor-pointer"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
        {saved ? (
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            ✓ Notification preferences saved!
          </span>
        ) : <span />}
        <Button variant="primary" size="md" onClick={handleSave}>
          Save Preferences
        </Button>
      </div>
    </div>
  );
};

export default NotificationSettings;

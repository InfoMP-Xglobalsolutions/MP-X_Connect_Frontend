import React from 'react';
import BarChart from '../charts/BarChart';

export const SalesChart = ({ data = [] }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
      <div className="mb-6">
        <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">Sales vs Target Quotas</h3>
      </div>
      <BarChart
        data={data}
        xAxisKey="name"
        height={300}
        bars={[
          { key: 'target', color: '#94a3b8', name: 'Target (₹)' },
          { key: 'actual', color: '#6366f1', name: 'Actual Closed (₹)' },
        ]}
      />
    </div>
  );
};

export default SalesChart;

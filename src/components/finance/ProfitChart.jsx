import React from 'react';
import LineChart from '../charts/LineChart';

export const ProfitChart = ({ data = [] }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">Net Profit Margin Analysis</h3>
      </div>
      <LineChart
        data={data}
        xAxisKey="month"
        height={300}
        lines={[{ key: 'profit', color: '#10b981', name: 'Net Operating Profit (₹)' }]}
      />
    </div>
  );
};

export default ProfitChart;

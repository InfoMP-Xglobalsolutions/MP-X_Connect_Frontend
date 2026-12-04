import React from 'react';
import LineChart from '../charts/LineChart';
import BarChart from '../charts/BarChart';

export const ReportChart = ({ type = 'line', title, data = [], lines, bars, xAxisKey = 'name' }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
      {title && <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 mb-4">{title}</h3>}
      {type === 'line' ? (
        <LineChart data={data} lines={lines} xAxisKey={xAxisKey} height={300} />
      ) : (
        <BarChart data={data} bars={bars} xAxisKey={xAxisKey} height={300} />
      )}
    </div>
  );
};

export default ReportChart;

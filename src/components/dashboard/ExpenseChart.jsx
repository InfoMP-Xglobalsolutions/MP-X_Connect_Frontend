import React from 'react';
import DonutChart from '../charts/DonutChart';

export const ExpenseChart = ({ data = [] }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">Expense Allocation</h3>
      </div>
      <DonutChart data={data} nameKey="name" dataKey="value" height={280} />
    </div>
  );
};

export default ExpenseChart;

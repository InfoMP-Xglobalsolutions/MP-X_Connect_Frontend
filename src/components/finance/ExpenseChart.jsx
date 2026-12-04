import React from 'react';
import DonutChart from '../charts/DonutChart';
import { formatCurrency } from '../../utils/formatCurrency';

const CATEGORY_COLORS = [
  '#6366f1', // Indigo
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#f43f5e', // Rose
  '#3b82f6', // Blue
];

export const ExpenseChart = ({ data = [] }) => {
  const chartData = data.map((item, idx) => ({
    ...item,
    amount: parseFloat(item.amount) || 0,
    color: item.color || CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
  }));

  const totalExpense = chartData.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-5 h-full flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
            Operational Expenditure Breakdown
          </h3>
        </div>
        {totalExpense > 0 && (
          <div className="text-right shrink-0">
            <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500 block">
              Total Budget
            </span>
            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(totalExpense)}
            </span>
          </div>
        )}
      </div>

      {/* Donut Visualizer */}
      <DonutChart data={chartData} nameKey="category" dataKey="amount" height={240} />

      {/* Category-Wise Breakdown List */}
      <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
          <span>Category</span>
          <span>Amount & Share</span>
        </div>

        <div className="space-y-2">
          {chartData.map((item, idx) => {
            const pct = totalExpense > 0 ? (item.amount / totalExpense) * 100 : 0;
            const sliceColor = item.color || CATEGORY_COLORS[idx % CATEGORY_COLORS.length];

            return (
              <div
                key={item.category || idx}
                className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                      style={{ backgroundColor: sliceColor }}
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.category || item.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.amount)}
                    </span>
                    <span
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    >
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Relative Progress Bar */}
                <div className="w-full bg-slate-200 dark:bg-slate-700/60 h-1 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min(Math.max(pct, 2), 100)}%`,
                      backgroundColor: sliceColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ExpenseChart;

import React, { useMemo } from 'react';
import AreaChart from '../charts/AreaChart';
import { TrendingUp, Minus } from '@/icons/pageIcons';

export const RevenueChart = ({ data = [] }) => {
  const growthMetric = useMemo(() => {
    if (!data || data.length < 2) return null;
    const nowMonthIdx = new Date().getMonth(); // 0 to 11
    const curMonthData = data[nowMonthIdx] || data[data.length - 1];
    const prevMonthData = nowMonthIdx > 0 ? data[nowMonthIdx - 1] : null;

    const curRev = parseFloat(curMonthData?.revenue) || 0;
    const prevRev = parseFloat(prevMonthData?.revenue) || 0;

    if (prevRev > 0) {
      const pct = ((curRev - prevRev) / prevRev) * 100;
      return { pct: pct.toFixed(1), isPositive: pct >= 0 };
    }
    return null;
  }, [data]);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow duration-300 h-full flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Revenue & Profit Trajectory</h2>
            {growthMetric ? (
              <span
                className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  growthMetric.isPositive
                    ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10'
                    : 'text-rose-700 dark:text-rose-400 bg-rose-500/10'
                }`}
              >
                <TrendingUp className="w-3 h-3" />
                {growthMetric.isPositive ? `+${growthMetric.pct}%` : `${growthMetric.pct}%`} MoM
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Real-time ledger
              </span>
            )}
          </div>
        </div>
      </div>

      <AreaChart
        data={data}
        xAxisKey="month"
        height={320}
        areas={[
          { key: 'revenue', color: '#6366f1', name: 'Gross Revenue (₹)' },
          { key: 'profit', color: '#10b981', name: 'Net Profit (₹)' },
        ]}
      />
    </div>
  );
};

export default RevenueChart;

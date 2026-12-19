import React, { useState, useMemo } from 'react';
import { Scale, TrendingUp, BarChart2, Calendar } from '@/icons/pageIcons';
import BarChart from '../charts/BarChart';
import AreaChart from '../charts/AreaChart';
import { formatCurrency } from '../../utils/formatCurrency';

export const ProfitVsExpenseChart = ({ data = [], height = 420 }) => {
  const [chartType, setChartType] = useState('bar'); // 'bar' | 'area'
  const [selectedMonth, setSelectedMonth] = useState('ALL');

  // Dynamic month list
  const availableMonths = useMemo(() => {
    return data.map((d) => ({
      key: d.monthKey || d.month,
      month: d.month,
      year: d.year || new Date().getFullYear(),
      label: d.fullLabel || `${d.month} ${d.year || new Date().getFullYear()}`,
      profit: parseFloat(d.profit) || 0,
      expenses: parseFloat(d.expenses) || 0,
    })).filter(d => Boolean(d.month));
  }, [data]);

  // Compute displayed data based on selection
  const displayedData = useMemo(() => {
    if (selectedMonth === 'ALL') return data;
    const idx = data.findIndex(d => d.monthKey === selectedMonth || d.month === selectedMonth);
    if (idx === -1) return data;
    return data.slice(0, idx + 1);
  }, [data, selectedMonth]);

  // Dynamic summary stats
  const activeMetrics = useMemo(() => {
    if (selectedMonth === 'ALL') {
      const totProfit = data.reduce((acc, curr) => acc + (parseFloat(curr.profit) || 0), 0);
      const totExpense = data.reduce((acc, curr) => acc + (parseFloat(curr.expenses) || 0), 0);
      return {
        label: 'Annual 12-Month Aggregate',
        profit: totProfit,
        expenses: totExpense,
      };
    }
    const currentItem = data.find(d => d.monthKey === selectedMonth || d.month === selectedMonth);
    return {
      label: currentItem?.fullLabel || `${selectedMonth} Metrics`,
      profit: currentItem ? parseFloat(currentItem.profit) || 0 : 0,
      expenses: currentItem ? parseFloat(currentItem.expenses) || 0 : 0,
    };
  }, [data, selectedMonth]);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow duration-300 space-y-5 h-full flex flex-col justify-between">
      {/* Header with Title and Comparison Indicators */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
              Profit vs Operating Expenditure
            </h3>
            <span className="p-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Scale className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Right Side Controls: View Mode Toggle & Calendar Selector */}
        <div className="flex items-center gap-2.5 self-end sm:self-center">
          {/* Chart Type Toggle (Bar vs Area) */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setChartType('bar')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                chartType === 'bar'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Bar Comparison"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bars</span>
            </button>
            <button
              onClick={() => setChartType('area')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                chartType === 'area'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Area Trend Trajectory"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Trend</span>
            </button>
          </div>

          {/* Month / Calendar Selector */}
          <div className="relative flex items-center">
            <div className="absolute left-3 pointer-events-none text-slate-400 dark:text-slate-500">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none pl-8 pr-7 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer shadow-sm"
              title="Select Period"
            >
              <option value="ALL">All 12 Months (1Y)</option>
              {availableMonths.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
            <div className="absolute right-2.5 pointer-events-none text-[10px] text-slate-400">
              ▼
            </div>
          </div>
        </div>
      </div>

      {/* Mini Comparative KPI Banner */}
      <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
            <span>Net Profit</span>
          </div>
          <p className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(activeMetrics.profit)}
          </p>
        </div>

        <div className="space-y-0.5 border-l border-slate-200 dark:border-slate-700 pl-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
            <span>Operating Expenses</span>
          </div>
          <p className="text-sm sm:text-base font-extrabold text-rose-500 dark:text-rose-400">
            {formatCurrency(activeMetrics.expenses)}
          </p>
        </div>
      </div>

      {/* Extended Chart Visualizer */}
      <div className="flex-1 w-full min-h-[360px] pt-1">
        {chartType === 'bar' ? (
          <BarChart
            data={displayedData}
            xAxisKey="month"
            height={height}
            barSize={18}
            bars={[
              { key: 'profit', color: '#10b981', name: 'Net Profit (₹)' },
              { key: 'expenses', color: '#f43f5e', name: 'Operating Expenses (₹)' },
            ]}
          />
        ) : (
          <AreaChart
            data={displayedData}
            xAxisKey="month"
            height={height}
            areas={[
              { key: 'profit', color: '#10b981', name: 'Net Profit (₹)' },
              { key: 'expenses', color: '#f43f5e', name: 'Operating Expenses (₹)' },
            ]}
          />
        )}
      </div>
    </div>
  );
};

export default ProfitVsExpenseChart;

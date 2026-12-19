import React, { useState, useMemo } from 'react';
import { Calendar, TrendingUp, Download } from '@/icons/pageIcons';
import AreaChart from '../charts/AreaChart';
import { formatCurrency } from '../../utils/formatCurrency';
import { financeService } from '../../services/financeService';

export const RevenueChart = ({
  data = [],
  height = 420,
  selectedMonth: controlledMonth,
  onMonthChange,
  showControls = false,
}) => {
  const [internalMonth, setInternalMonth] = useState('ALL');
  const selectedMonth = controlledMonth !== undefined ? controlledMonth : internalMonth;
  const setSelectedMonth = onMonthChange || setInternalMonth;
  const [downloading, setDownloading] = useState(false);

  // Available months dynamically extracted with their actual years
  const availableMonths = useMemo(() => {
    return data.map(d => ({
      key: d.monthKey || d.month,
      month: d.month,
      year: d.year || new Date().getFullYear(),
      label: d.fullLabel || `${d.month} ${d.year || new Date().getFullYear()}`,
      revenue: parseFloat(d.revenue) || 0,
    })).filter(d => Boolean(d.month));
  }, [data]);

  // Compute displayed data based on selection
  const displayedData = useMemo(() => {
    if (selectedMonth === 'ALL') return data;
    const idx = data.findIndex(d => (d.monthKey === selectedMonth || d.month === selectedMonth));
    if (idx === -1) return data;
    return data.slice(0, idx + 1);
  }, [data, selectedMonth]);

  // Active revenue stat for the selected month or total
  const activeStat = useMemo(() => {
    if (selectedMonth === 'ALL') {
      const total = data.reduce((acc, curr) => acc + (parseFloat(curr.revenue) || 0), 0);
      return { label: 'Total Revenue (12 Months)', amount: total };
    }
    const currentItem = data.find(d => (d.monthKey === selectedMonth || d.month === selectedMonth));
    const amount = currentItem ? parseFloat(currentItem.revenue) || 0 : 0;
    const label = currentItem ? (currentItem.fullLabel || `${currentItem.month} ${currentItem.year || ''} Inflows`) : `${selectedMonth} Revenue Inflow`;
    return { label, amount };
  }, [data, selectedMonth]);

  const selectedMonthObj = useMemo(() => {
    if (selectedMonth === 'ALL') return null;
    return availableMonths.find(m => m.key === selectedMonth || m.month === selectedMonth);
  }, [availableMonths, selectedMonth]);

  const handleDownloadExcel = async () => {
    try {
      setDownloading(true);
      const yearToExport = selectedMonthObj?.year || (data[0]?.year) || new Date().getFullYear();
      await financeService.downloadRevenueExcel(yearToExport, selectedMonth);
    } catch (err) {
      console.error('Failed to download Excel:', err);
    } finally {
      setTimeout(() => setDownloading(false), 800);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-4 h-full flex flex-col justify-between">
      {/* Header with Title and Right Corner Calendar Selector & Metric */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
              Revenue Growth Matrix
            </h3>
            <span className="p-1 rounded-md bg-primary-500/10 text-primary-600 dark:text-primary-400">
              <TrendingUp className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Right Side Controls: Calendar / Month Selector & Corner Revenue Stat */}
        <div className="flex items-center gap-2.5 sm:gap-3 self-end sm:self-center">
          {/* Corner Revenue Display */}
          <div className="text-right hidden sm:block">
            <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500 block">
              {activeStat.label}
            </span>
            <span className="text-sm font-extrabold text-primary-600 dark:text-primary-400">
              {formatCurrency(activeStat.amount)}
            </span>
          </div>

          {showControls && (
            <>
              {/* Month / Calendar Selector (Dynamic for all 12 months) */}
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

              {/* Export Monthly Revenue Excel Button (Adapts to selected month or All) */}
              <button
                onClick={handleDownloadExcel}
                disabled={downloading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/40 dark:hover:bg-primary-900/60 text-primary-700 dark:text-primary-300 border border-primary-200/80 dark:border-primary-800/80 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                title={selectedMonth === 'ALL' ? 'Download All 12 Months' : `Download ${selectedMonthObj?.label || selectedMonth}`}
              >
                <Download className={`w-3.5 h-3.5 text-primary-600 dark:text-primary-400 ${downloading ? 'animate-bounce' : ''}`} />
                <span className="hidden sm:inline">
                  {downloading ? 'Exporting...' : selectedMonth === 'ALL' ? 'Export All' : `Export ${selectedMonthObj?.month || 'Month'}`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile-only corner stat display */}
      <div className="sm:hidden flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {activeStat.label}:
        </span>
        <span className="text-xs font-extrabold text-primary-600 dark:text-primary-400">
          {formatCurrency(activeStat.amount)}
        </span>
      </div>

      {/* Extended Area Chart */}
      <div className="flex-1 w-full min-h-[360px] pt-2">
        <AreaChart
          data={displayedData}
          xAxisKey="month"
          height={height}
          areas={[{ key: 'revenue', color: '#6366f1', name: 'Gross Revenue (₹)' }]}
        />
      </div>
    </div>
  );
};

export default RevenueChart;

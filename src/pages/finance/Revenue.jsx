import React, { useEffect, useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Download, Plus, Calendar } from '@/icons/pageIcons';
import RevenueChart from '../../components/finance/RevenueChart';
import DonutChart from '../../components/charts/DonutChart';
import ExpenseForm from '../../components/finance/ExpenseForm';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import PageSkeleton from '../../components/common/PageSkeleton';
import { formatCurrency } from '../../utils/formatCurrency';
import { financeService } from '../../services/financeService';
import { dashboardService } from '../../services/dashboardService';
import { setRevenueStreams, addTransaction, setSummary } from '../../store/slices/financeSlice';
import { setOverview } from '../../store/slices/dashboardSlice';

const STREAM_COLORS = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#3b82f6', // Blue
  '#14b8a6', // Teal
];

export const Revenue = () => {
  const dispatch = useDispatch();
  const revenueSeries = useSelector((state) => state.dashboard.revenueSeries);
  const revenueStreams = useSelector((state) => state.finance.revenueStreams);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [downloading, setDownloading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Available months dynamically extracted with their actual years
  const availableMonths = useMemo(() => {
    return (revenueSeries || []).map(d => ({
      key: d.monthKey || d.month,
      month: d.month,
      year: d.year || new Date().getFullYear(),
      label: d.fullLabel || `${d.month} ${d.year || new Date().getFullYear()}`,
      revenue: parseFloat(d.revenue) || 0,
    })).filter(d => Boolean(d.month));
  }, [revenueSeries]);

  const selectedMonthObj = useMemo(() => {
    if (selectedMonth === 'ALL') return null;
    return availableMonths.find(m => m.key === selectedMonth || m.month === selectedMonth);
  }, [availableMonths, selectedMonth]);

  const refreshRevenueData = async () => {
    try {
      const [streamRes, overviewRes, summaryRes] = await Promise.allSettled([
        financeService.getRevenue(),
        dashboardService.getOverview(),
        financeService.getFinancialSummary(),
      ]);
      if (streamRes.status === 'fulfilled' && streamRes.value) {
        dispatch(setRevenueStreams(streamRes.value));
      }
      if (overviewRes.status === 'fulfilled' && overviewRes.value) {
        dispatch(setOverview(overviewRes.value));
      }
      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        dispatch(setSummary(summaryRes.value));
      }
    } catch (err) {
      console.error('Failed to refresh revenue data:', err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [streamRes, overviewRes] = await Promise.allSettled([
          financeService.getRevenue(),
          dashboardService.getOverview(),
        ]);
        if (streamRes.status === 'fulfilled' && streamRes.value) {
          dispatch(setRevenueStreams(streamRes.value));
        }
        if (overviewRes.status === 'fulfilled' && overviewRes.value) {
          dispatch(setOverview(overviewRes.value));
        }
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [dispatch]);

  const handleDownloadExcel = async () => {
    try {
      setDownloading(true);
      const yearToExport = selectedMonthObj?.year || (revenueSeries && revenueSeries[0]?.year) || new Date().getFullYear();
      await financeService.downloadRevenueExcel(yearToExport, selectedMonth);
    } catch (err) {
      console.error('Failed to download Excel:', err);
    } finally {
      setTimeout(() => setDownloading(false), 800);
    }
  };

  const handleCreateIncome = async (data) => {
    try {
      setIsSubmitting(true);
      const res = await financeService.createTransaction({ ...data, type: 'income' });
      if (res) {
        dispatch(addTransaction(res));
        await refreshRevenueData();
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error('Failed to record income:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const streamsChartData = revenueStreams.map((s, idx) => ({
    name: s.stream || s.category || s.department || 'Unknown',
    value: parseFloat(s.amount) || 0,
    amount: parseFloat(s.amount) || 0,
    percentage: s.percentage !== undefined ? parseFloat(s.percentage) : 0,
    color: STREAM_COLORS[idx % STREAM_COLORS.length],
  }));

  const totalStreamRevenue = streamsChartData.reduce((acc, curr) => acc + curr.value, 0);

  if (isLoading && revenueStreams.length === 0 && (!revenueSeries || revenueSeries.length === 0)) {
    return <PageSkeleton type="finance" />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Revenue Streams & Analysis
          </h1>
        </div>

        {/* Top-Right Action Controls: Month Selection Dropdown + Export All/Month + Record Income */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 self-start sm:self-auto">
          {/* Month / Calendar Selector */}
          <div className="relative flex items-center">
            <div className="absolute left-3 pointer-events-none text-slate-400 dark:text-slate-500">
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="appearance-none pl-8 pr-7 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer shadow-sm"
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

          {/* Export All / Month Button */}
          <button
            onClick={handleDownloadExcel}
            disabled={downloading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/40 dark:hover:bg-primary-900/60 text-primary-700 dark:text-primary-300 border border-primary-200/80 dark:border-primary-800/80 transition-all shadow-sm active:scale-95 disabled:opacity-50"
            title={selectedMonth === 'ALL' ? 'Download All 12 Months Excel' : `Download ${selectedMonthObj?.label || selectedMonth} Excel`}
          >
            <Download className={`w-3.5 h-3.5 text-primary-600 dark:text-primary-400 ${downloading ? 'animate-bounce' : ''}`} />
            <span>
              {downloading ? 'Exporting...' : selectedMonth === 'ALL' ? 'Export All' : `Export ${selectedMonthObj?.month || 'Month'}`}
            </span>
          </button>

          {/* Record Income Button */}
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setIsModalOpen(true)}
          >
            Record Income
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RevenueChart
            data={revenueSeries}
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            showControls={false}
          />
        </div>

        {/* Stream Composition Visualizer Card */}
        <div className="lg:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                Stream Composition
              </h3>
            </div>
            {totalStreamRevenue > 0 && (
              <div className="text-right shrink-0">
                <span className="text-[10px] uppercase font-semibold text-slate-400 dark:text-slate-500 block">
                  Total Inflows
                </span>
                <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(totalStreamRevenue)}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 flex items-center justify-center py-2">
            <DonutChart data={streamsChartData} nameKey="name" dataKey="value" height={280} />
          </div>
        </div>
      </div>

      {/* Stream Categories Breakdown (Separately structured to manage screen space) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
              Stream Categories & Allocation
            </h3>
          </div>
          {totalStreamRevenue > 0 && (
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Active Channels: <span className="text-slate-900 dark:text-slate-100">{streamsChartData.length} Categories</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 pt-1">
          {streamsChartData.map((s, idx) => {
            const pct = totalStreamRevenue > 0 ? (s.value / totalStreamRevenue) * 100 : s.percentage || 0;
            const sliceColor = s.color;

            return (
              <div
                key={s.name || idx}
                className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-all hover:shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                      style={{ backgroundColor: sliceColor }}
                    />
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                      {s.name}
                    </span>
                  </div>

                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 shrink-0">
                    {pct.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {formatCurrency(s.value)}
                  </span>
                </div>

                {/* Relative Progress Bar */}
                <div className="w-full bg-slate-200 dark:bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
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

      {/* Record Income Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Income"
        subtitle="Post a new revenue or client remittance entry into revenue streams"
        theme="income"
      >
        <ExpenseForm
          onSubmit={handleCreateIncome}
          onCancel={() => setIsModalOpen(false)}
          isLoading={isSubmitting}
          defaultType="income"
          isTypeLocked={true}
          submitLabel="Record Income"
        />
      </Modal>
    </div>
  );
};

export default Revenue;

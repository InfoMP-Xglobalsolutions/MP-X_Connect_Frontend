import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { BarChart3, TrendingUp, Activity, Globe, Cpu, Zap, Download } from '@/icons/pageIcons';
import StatCard from '../../components/dashboard/StatCard';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import AreaChart from '../../components/charts/AreaChart';
import DonutChart from '../../components/charts/DonutChart';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import { downloadExcel } from '../../utils/helpers';

export const Analytics = () => {
  const [timeframe, setTimeframe] = useState('Last 30 Days');

  const handleDownloadReport = () => {
    const data = [
      { Metric: 'Active Users', Value: '1,429', Change: '+12.5%', Period: timeframe },
      { Metric: 'System Uptime', Value: '99.98%', Change: '+0.02%', Period: timeframe },
      { Metric: 'API Requests', Value: '2.4M', Change: '+18.2%', Period: timeframe },
      { Metric: 'Average Latency', Value: '42ms', Change: '-8.5%', Period: timeframe },
    ];
    downloadExcel(data, `analytics_report_${timeframe.toLowerCase().replace(/\s+/g, '_')}.xlsx`, 'Analytics Summary');
  };

  const performanceMetrics = [];
  const trafficSources = [];

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            System & Business Analytics
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-40">
            <Select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              options={['Today', 'Last 7 Days', 'Last 30 Days', 'This Quarter']}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleDownloadReport}
            title="Download Report"
            aria-label="Download Report"
            className="px-2.5 active:scale-95 transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total API Invocations"
          value="0"
          change={0}
          isPositive={true}
          icon={Zap}
          color="primary"
        />
        <StatCard
          title="Avg Gateway Latency"
          value="0 ms"
          change={0}
          isPositive={true}
          icon={Activity}
          color="emerald"
        />
        <StatCard
          title="Compute Utilization"
          value="0%"
          change={0}
          isPositive={true}
          icon={Cpu}
          color="cyan"
        />
        <StatCard
          title="Uptime SLA Target"
          value="100%"
          change={0}
          isPositive={true}
          icon={Globe}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 mb-4">Compute & Memory Telemetry</h3>
          <AreaChart
            data={performanceMetrics}
            xAxisKey="time"
            height={320}
            areas={[
              { key: 'cpuUsage', color: '#6366f1', name: 'CPU Load (%)' },
              { key: 'memUsage', color: '#06b6d4', name: 'Memory (%)' },
            ]}
          />
        </div>

        <div className="lg:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 mb-4">Traffic Channels</h3>
          <DonutChart data={trafficSources} nameKey="name" dataKey="value" height={280} />
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 mb-4">Global Latency Distribution</h3>
        <LineChart
          data={performanceMetrics}
          xAxisKey="time"
          height={280}
          lines={[{ key: 'apiLatency', color: '#10b981', name: 'API Latency (ms)' }]}
        />
      </div>
    </div>
  );
};

export default Analytics;

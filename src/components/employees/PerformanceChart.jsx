import React from 'react';
import BarChart from '../charts/BarChart';
import PieChart from '../charts/PieChart';
import DonutChart from '../charts/DonutChart';

const METRICS = [
  { key: 'attendance', color: '#10b981', name: 'Leave & Attendance (%)' },
  { key: 'sprint', color: '#f59e0b', name: 'Sprint Plan Velocity (%)' },
  { key: 'projects', color: '#0ea5e9', name: 'Project Completion (%)' },
];

export const PerformanceChart = ({ employees = [], timeframe = 'Quarterly', chartType = 'bar' }) => {
  const chartData = employees.slice(0, 8).map((emp) => {
    const attendanceScore = emp.attendance !== undefined ? emp.attendance : (emp.attendanceScore !== undefined ? emp.attendanceScore : 0);
    const sprintScore = emp.sprint !== undefined ? emp.sprint : (emp.sprintScore !== undefined ? emp.sprintScore : 0);
    const projectScore = emp.projects !== undefined ? emp.projects : (emp.projectScore !== undefined ? emp.projectScore : 0);

    return {
      name: emp.name ? emp.name.split(' ')[0] : 'Employee',
      attendance: Number(attendanceScore) || 0,
      sprint: Number(sprintScore) || 0,
      projects: Number(projectScore) || 0,
    };
  });

  const distributionData = METRICS.map((metric) => ({
    name: metric.name.replace(' (%)', ''),
    value: chartData.length
      ? Math.round(chartData.reduce((total, item) => total + item[metric.key], 0) / chartData.length)
      : 0,
    color: metric.color,
  }));

  const renderChart = () => {
    if (chartType === 'pie') {
      return <PieChart data={distributionData} nameKey="name" dataKey="value" height={280} />;
    }
    if (chartType === 'donut') {
      return <DonutChart data={distributionData} nameKey="name" dataKey="value" height={280} />;
    }
    return <BarChart data={chartData} xAxisKey="name" height={280} bars={METRICS} />;
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
            {employees.length === 1 ? `${employees[0].name || employees[0].fullName || 'Employee'} Performance` : 'Workforce Performance Pillars'} ({timeframe})
          </h3>
        </div>
      </div>

      {renderChart()}
    </div>
  );
};

export default PerformanceChart;

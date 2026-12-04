import React from 'react';
import BarChart from '../charts/BarChart';

export const EmployeeChart = ({ data = [], headingAs: Heading = 'h3' }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow duration-300 h-full flex flex-col justify-between">
      <div className="mb-4">
        <Heading className="text-base font-medium text-slate-900 dark:text-slate-100">Headcount by Department</Heading>
      </div>
      <div className="flex-1 flex flex-col justify-end">
        <BarChart
          data={data}
          xAxisKey="department"
          height={280}
          isCurrency={false}
          bars={[{ key: 'count', color: '#06b6d4', name: 'Employees' }]}
        />
      </div>
    </div>
  );
};

export default EmployeeChart;

import React from 'react';
import { formatCurrency } from '../../utils/formatCurrency';

export const ProjectProgress = ({ project }) => {
  if (!project) return null;

  const budgetUsagePercent = Math.min(100, Math.round((project.spent / (project.budget || 1)) * 100));

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm space-y-5">
      <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">Budget & Execution Velocity</h3>

      {/* Task Completion */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Deliverable Completion</span>
          <span className="font-bold text-primary-600 dark:text-primary-400">{project.progress}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary-600 to-cyan-500 transition-all duration-500"
            style={{ width: `${project.progress}%` }}
          />
        </div>
      </div>

      {/* Budget burn */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">
            Budget Burn ({formatCurrency(project.spent)} / {formatCurrency(project.budget)})
          </span>
          <span className="font-bold text-slate-800 dark:text-slate-200">{budgetUsagePercent}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              budgetUsagePercent > 90 ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${budgetUsagePercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default ProjectProgress;

import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp } from '@/icons/pageIcons';
import Badge from '../common/Badge';

export const DeliveryProgress = ({ project, onSaveProgress }) => {
  const [progress, setProgress] = useState(project?.progress || 0);

  React.useEffect(() => {
    setProgress(project?.progress || 0);
  }, [project?.progress]);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSaveProgress = () => {
    if (onSaveProgress) {
      onSaveProgress(project.id, progress);
    }
  };

  const getDaysOverdue = () => {
    if (!project.dueDate) return null;
    const dueDate = new Date(project.dueDate);
    const today = new Date();
    const diffTime = today - dueDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? `${diffDays} days overdue` : null;
  };

  const daysOverdue = getDaysOverdue();

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">Delivery Progress</h3>
        </div>
        <Badge
          variant={project.status === 'completed' ? 'success' : project.status === 'in_progress' ? 'primary' : 'warning'}
          size="sm"
        >
          {project.status.replace('_', ' ')}
        </Badge>
      </div>

      {/* Circular Progress */}
      <div className="flex items-center justify-center mb-6">
        <div className="relative w-32 h-32">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth="8"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              className="stroke-indigo-500"
              strokeWidth="8"
              strokeDasharray={`${progress * 2.83}, 283`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">{progress}%</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Complete</span>
          </div>
        </div>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Date</span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {project.startDate || 'Not set'}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Due Date</span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {project.dueDate || 'Not set'}
          </p>
        </div>
      </div>

      {/* Schedule Window */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Schedule window</span>
          {daysOverdue && (
            <span className="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-1 rounded-full">
              {daysOverdue}
            </span>
          )}
        </div>
        <div className="relative h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-between px-2">
            <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
            <div className="w-2 h-2 rounded-full bg-indigo-500" />
            <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>
        </div>
        <div className="flex justify-between mt-1 text-[10px] text-slate-400">
          <span>{project.startDate || 'Start'}</span>
          <span>Today</span>
          <span>{project.dueDate || 'Due'}</span>
        </div>
      </div>

      {/* Progress Slider */}
      <div className="border-t border-slate-100 dark:border-slate-800/60 pt-4">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center justify-between w-full text-left mb-3"
        >
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Update progress percentage
          </span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {isExpanded && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 w-12 text-right">
                {progress}%
              </span>
            </div>
            <button
              onClick={handleSaveProgress}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition-colors"
            >
              Save Progress
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryProgress;

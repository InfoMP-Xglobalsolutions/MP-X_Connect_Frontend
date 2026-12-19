import React from 'react';
import { Calendar, User, Eye, Edit2, Trash2 } from '@/icons/pageIcons';
import { getKanbanTaskId } from '../../utils/helpers';

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'done':
    case 'completed':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'review':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300';
    case 'in_progress':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
    default:
      return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
  }
};

const getPriorityBadgeClass = (priority) => {
  switch (priority) {
    case 'high':
    case 'urgent':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
    case 'medium':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
    default:
      return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
  }
};

export const TaskTimelineView = ({ tasks = [], onView, onEdit, onDelete, onStatusChange }) => {
  const timeframes = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];

  const getTimelineStyle = (task) => {
    let startPercent = 10;
    let widthPercent = 45;

    if (task.status === 'done') {
      startPercent = 0;
      widthPercent = 100;
    } else if (task.status === 'review') {
      startPercent = 30;
      widthPercent = 50;
    } else if (task.status === 'in_progress') {
      startPercent = 15;
      widthPercent = 55;
    } else {
      startPercent = 5;
      widthPercent = 35;
    }

    return {
      left: `${startPercent}%`,
      width: `${widthPercent}%`,
    };
  };

  const getBarColor = (status) => {
    switch (status) {
      case 'done':
        return 'bg-emerald-500 text-white';
      case 'review':
        return 'bg-purple-600 text-white';
      case 'in_progress':
        return 'bg-primary-600 text-white';
      default:
        return 'bg-slate-500 text-white';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
        <div>
          <h3 className="font-medium text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary-600 dark:text-cyan-400" />
            Task Delivery Schedule & Sprint Timeline
          </h3>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          {/* Header Row */}
          <div className="grid grid-cols-12 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 py-3 px-4">
            <div className="col-span-5">Task Details & Assignee</div>
            <div className="col-span-7 grid grid-cols-6 text-center divide-x divide-slate-200 dark:divide-slate-700/50">
              {timeframes.map((tf) => (
                <div key={tf} className="px-1 text-[11px] uppercase tracking-wider font-semibold text-slate-600 dark:text-slate-400">
                  {tf}
                </div>
              ))}
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {tasks.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No tasks available for timeline schedule view.
              </div>
            ) : (
              tasks.map((task) => {
                const timelineStyle = getTimelineStyle(task);
                const pName = task.projectName || task.project_association || task.project || task.project_name;

                return (
                  <div key={task.id} className="grid grid-cols-12 items-center px-4 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors group">
                    {/* Left Column */}
                    <div className="col-span-5 pr-4 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          {getKanbanTaskId(task) || task.id}
                        </span>
                        <h4
                          onClick={() => onView && onView(task)}
                          className="font-bold text-sm text-slate-900 dark:text-slate-100 hover:text-primary-600 dark:hover:text-cyan-400 cursor-pointer transition-colors truncate"
                        >
                          {task.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        {pName && (
                          <span className="text-[11px] font-semibold text-primary-600 dark:text-cyan-400 bg-primary-50 dark:bg-cyan-950/40 px-2 py-0.5 rounded">
                            {pName}
                          </span>
                        )}
                        <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                          <User className="w-3 h-3 text-slate-400" />
                          {task.assignee || 'Unassigned'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${getStatusBadgeClass(task.status)}`}>
                          {(task.status || 'todo').replace('_', ' ')}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${getPriorityBadgeClass(task.priority)}`}>
                          {task.priority || 'medium'}
                        </span>
                      </div>
                    </div>

                    {/* Right Column: Visual Timeline Bar */}
                    <div className="col-span-7 relative h-9 flex items-center bg-slate-100/50 dark:bg-slate-800/40 rounded-xl px-2 border border-slate-200/50 dark:border-slate-800">
                      <div className="absolute inset-0 grid grid-cols-6 divide-x divide-slate-200/40 dark:divide-slate-700/30 pointer-events-none" />

                      <div
                        style={timelineStyle}
                        className={`absolute h-7 rounded-lg shadow-sm flex items-center justify-between px-2.5 text-xs transition-all duration-300 ${getBarColor(task.status)}`}
                        title={`Task ${task.id}: ${task.title} (${task.status})`}
                      >
                        <span className="font-bold text-[11px] truncate mr-1 drop-shadow-sm">
                          {task.status === 'done' ? 'Completed' : task.status === 'review' ? 'In Review' : task.status === 'in_progress' ? 'In Progress' : 'Planned'}
                        </span>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 px-1 rounded">
                          {onView && (
                            <button
                              type="button"
                              onClick={() => onView(task)}
                              className="p-1 hover:text-white hover:bg-black/30 rounded"
                              title="View Details"
                            >
                              <Eye className="w-3 h-3" />
                            </button>
                          )}
                          {onEdit && (
                            <button
                              type="button"
                              onClick={() => onEdit(task)}
                              className="p-1 hover:text-white hover:bg-black/30 rounded"
                              title="Edit Task"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          )}
                          {onDelete && (
                            <button
                              type="button"
                              onClick={() => onDelete(task.id)}
                              className="p-1 hover:text-rose-200 hover:bg-rose-600/50 rounded"
                              title="Delete Task"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskTimelineView;

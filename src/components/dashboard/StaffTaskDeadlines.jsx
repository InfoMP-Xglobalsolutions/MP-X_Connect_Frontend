import React, { useState, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Filter,
  CheckCircle,
  Briefcase,
  AlertTriangle,
} from '@/icons/pageIcons';
import Badge from '../common/Badge';

export const StaffTaskDeadlines = ({
  user,
  userRole,
  tasks = [],
}) => {
  const [activeTab, setActiveTab] = useState('ALL');

  const todayStr = new Date().toISOString().split('T')[0];

  const processedTasks = useMemo(() => {
    const list = Array.isArray(tasks) ? tasks : [];

    return list.map((t) => {
      const rawDue = t.dueDate || t.due_date || '';
      const dueStr = rawDue ? String(rawDue).split('T')[0] : '';
      const isDone = t.status === 'done';
      const isToday = dueStr === todayStr && !isDone;
      const isOverdue = dueStr && dueStr < todayStr && !isDone;
      const isReview = t.status === 'review' || t.status === 'testing';
      const isPending = t.status === 'todo' || t.status === 'in_progress';

      return {
        ...t,
        dueStr,
        isDone,
        isToday,
        isOverdue,
        isReview,
        isPending,
      };
    });
  }, [tasks, todayStr]);

  // Counts for tabs
  const counts = useMemo(() => {
    return {
      all: processedTasks.length,
      today: processedTasks.filter((t) => t.isToday).length,
      pending: processedTasks.filter((t) => t.isPending).length,
      overdue: processedTasks.filter((t) => t.isOverdue).length,
      review: processedTasks.filter((t) => t.isReview).length,
      done: processedTasks.filter((t) => t.isDone).length,
    };
  }, [processedTasks]);

  const filteredTasks = useMemo(() => {
    switch (activeTab) {
      case 'TODAY':
        return processedTasks.filter((t) => t.isToday);
      case 'PENDING':
        return processedTasks.filter((t) => t.isPending);
      case 'OVERDUE':
        return processedTasks.filter((t) => t.isOverdue);
      case 'REVIEW':
        return processedTasks.filter((t) => t.isReview);
      case 'DONE':
        return processedTasks.filter((t) => t.isDone);
      default:
        return processedTasks;
    }
  }, [processedTasks, activeTab]);

  const formatDueDate = (dateStr) => {
    if (!dateStr) return 'No due date';
    if (dateStr === todayStr) return 'Due Today';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getPriorityBadge = (priority) => {
    const p = (priority || 'medium').toLowerCase();
    if (p === 'urgent' || p === 'critical') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900">URGENT</span>;
    }
    if (p === 'high') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-900">HIGH</span>;
    }
    if (p === 'medium') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-900">MEDIUM</span>;
    }
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">LOW</span>;
  };

  const getStatusBadge = (status) => {
    const s = (status || 'todo').toLowerCase();
    if (s === 'done' || s === 'completed') {
      return <Badge variant="success" size="sm">done</Badge>;
    }
    if (s === 'review') {
      return <Badge variant="purple" size="sm">in review</Badge>;
    }
    if (s === 'testing') {
      return <Badge variant="cyan" size="sm">testing</Badge>;
    }
    if (s === 'in_progress') {
      return <Badge variant="primary" size="sm">in progress</Badge>;
    }
    return <Badge variant="neutral" size="sm">to do</Badge>;
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
            My Tasks & Deadlines
          </h3>
          {counts.overdue > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900 animate-pulse">
              <AlertTriangle className="w-3 h-3" /> {counts.overdue} Overdue
            </span>
          )}
        </div>
        <NavLink
          to="/tasks"
          className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
        >
          Go to Tasks Board <ArrowRight className="w-3.5 h-3.5" />
        </NavLink>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-b border-slate-100 dark:border-slate-800">
        {[
          { key: 'ALL', label: 'All', count: counts.all },
          { key: 'TODAY', label: "Today's", count: counts.today },
          { key: 'PENDING', label: 'Pending', count: counts.pending },
          { key: 'OVERDUE', label: 'Overdue', count: counts.overdue, badgeColor: 'text-rose-600' },
          { key: 'REVIEW', label: 'In Review', count: counts.review },
          { key: 'DONE', label: 'Completed', count: counts.done },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeTab === tab.key
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Task List */}
      {filteredTasks.length > 0 ? (
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-0.5">
          {filteredTasks.slice(0, 8).map((task) => (
            <NavLink
              to={`/tasks/${task.id || task.task_id}`}
              key={task.id}
              className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group ${
                task.isOverdue
                  ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200/60 dark:border-rose-900/40'
                  : task.isToday
                  ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/60 dark:border-amber-900/40'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="mt-0.5 shrink-0">
                  {task.isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : task.isOverdue ? (
                    <AlertCircle className="w-4 h-4 text-rose-500" />
                  ) : task.isReview ? (
                    <Clock className="w-4 h-4 text-purple-500" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-slate-300 dark:border-slate-600" />
                  )}
                </span>
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {task.title}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-primary-600 dark:text-primary-400 truncate max-w-[150px]">
                      {task.projectName || task.department || 'Sprint Task'}
                    </span>
                    {task.assignee && task.assignee !== 'Unassigned' && (
                      <span>• Assignee: {task.assignee}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {/* Due Date Indicator */}
                {task.dueStr && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1 ${
                      task.isOverdue
                        ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 border-rose-300'
                        : task.isToday
                        ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 border-amber-300 font-extrabold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {formatDueDate(task.dueStr)}
                  </span>
                )}
                {getPriorityBadge(task.priority)}
                {getStatusBadge(task.status)}
              </div>
            </NavLink>
          ))}
        </div>
      ) : (
        <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
          <CheckCircle className="w-8 h-8 text-emerald-500/70 mx-auto" />
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            {processedTasks.length === 0
              ? 'No tasks assigned yet'
              : activeTab === 'OVERDUE'
              ? 'Great work! No overdue tasks.'
              : activeTab === 'TODAY'
              ? 'No tasks due today.'
              : activeTab === 'REVIEW'
              ? 'No tasks pending review.'
              : 'No tasks assigned yet'}
          </p>
          <NavLink to="/tasks">
            <button className="mt-2 text-xs font-bold px-3 py-1.5 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 transition-colors">
              Explore Task Board
            </button>
          </NavLink>
        </div>
      )}
    </div>
  );
};

export default StaffTaskDeadlines;

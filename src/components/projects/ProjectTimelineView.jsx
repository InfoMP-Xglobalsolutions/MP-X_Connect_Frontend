import React from 'react';
import { useSelector } from 'react-redux';
import { Calendar, User, Eye, UserPlus, Edit2, Trash2, XCircle, RefreshCw } from '@/icons/pageIcons';
import { isDesignatedProjectLead } from '../../utils/helpers';

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'completed':
    case 'done':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
    case 'in_progress':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300';
    case 'on_hold':
    case 'pending':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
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

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric', year: 'numeric' });
  } catch (e) {
    return dateStr;
  }
};

export const ProjectTimelineView = ({ projects = [], onView, onAssignTeam, onEdit, onDelete, onCancel, onResume }) => {
  const user = useSelector((state) => state.auth?.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  // Generate timeline months headers
  const months = ['Oct 2026', 'Nov 2026', 'Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027'];

  // Helper to calculate timeline bar position (%)
  const getTimelineStyle = (proj) => {
    let startPercent = 5;
    let widthPercent = 40;

    if (proj.status === 'completed') {
      startPercent = 0;
      widthPercent = 100;
    } else if (proj.status === 'on_hold' || proj.status === 'pending') {
      startPercent = 15;
      widthPercent = 35;
    } else {
      // Base on progress
      const p = Number(proj.progress || 0);
      startPercent = Math.min(Math.max((p / 2), 5), 40);
      widthPercent = Math.min(Math.max(p, 30), 85);
    }

    return {
      left: `${startPercent}%`,
      width: `${widthPercent}%`,
    };
  };

  const getBarColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500 text-white';
      case 'on_hold':
      case 'pending':
        return 'bg-amber-500 text-white';
      default:
        return 'bg-primary-600 text-white';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
        <div>
          <h3 className="font-medium text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary-600 dark:text-cyan-400" />
            Project Schedule & Strategic Timeline
          </h3>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          {/* Header Row */}
          <div className="grid grid-cols-12 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 py-3 px-4">
            <div className="col-span-5">Project Details & Lead</div>
            <div className="col-span-7 grid grid-cols-6 text-center divide-x divide-slate-200 dark:divide-slate-700/50">
              {months.map((m) => (
                <div key={m} className="px-1 text-[11px] uppercase tracking-wider font-semibold text-slate-600 dark:text-slate-400">
                  {m}
                </div>
              ))}
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {projects.map((proj) => {
              const timelineStyle = getTimelineStyle(proj);
              const progressVal = Number(proj.progress || 0);

              return (
                <div key={proj.id} className="grid grid-cols-12 items-center px-4 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors group">
                  {/* Left Column: Project metadata */}
                  <div className="col-span-5 pr-4 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {proj.code || proj.id}
                      </span>
                      <h4
                        onClick={() => onView && onView(proj)}
                        className="font-bold text-sm text-slate-900 dark:text-slate-100 hover:text-primary-600 dark:hover:text-cyan-400 cursor-pointer transition-colors truncate"
                      >
                        {proj.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                        <User className="w-3 h-3 text-slate-400" />
                        {proj.lead || 'Unassigned'}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${getStatusBadgeClass(proj.status)}`}>
                        {(proj.status || 'in_progress').replace('_', ' ')}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${getPriorityBadgeClass(proj.priority)}`}>
                        {proj.priority || 'medium'}
                      </span>
                    </div>
                  </div>

                  {/* Right Column: Visual Timeline Bar */}
                  <div className="col-span-7 relative h-9 flex items-center bg-slate-100/50 dark:bg-slate-800/40 rounded-xl px-2 border border-slate-200/50 dark:border-slate-800">
                    {/* Background Grid Lines */}
                    <div className="absolute inset-0 grid grid-cols-6 divide-x divide-slate-200/40 dark:divide-slate-700/30 pointer-events-none" />

                    {/* Timeline Pill */}
                    <div
                      style={timelineStyle}
                      className={`absolute h-7 rounded-lg shadow-sm flex items-center justify-between px-2.5 text-xs transition-all duration-300 ${getBarColor(proj.status)}`}
                      title={`${proj.title}: ${progressVal}% Completed | Deadline: ${formatDate(proj.deadline)}`}
                    >
                      <span className="font-bold text-[11px] truncate mr-1 drop-shadow-sm">
                        {progressVal}% Complete
                      </span>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 px-1 rounded">
                        {onView && (
                          <button
                            type="button"
                            onClick={() => onView(proj)}
                            className="p-1 hover:text-white hover:bg-black/30 rounded"
                            title="View Project Details"
                          >
                            <Eye className="w-3 h-3" />
                          </button>
                        )}
                        {onAssignTeam && (isAdmin || isDesignatedProjectLead(proj, user)) && (
                          <button
                            type="button"
                            onClick={() => onAssignTeam(proj)}
                            className="p-1 hover:text-white hover:bg-black/30 rounded"
                            title="Assign Team"
                          >
                            <UserPlus className="w-3 h-3" />
                          </button>
                        )}
                        {isAdmin && onCancel && proj.status !== 'cancelled' && proj.status !== 'canceled' && (
                          <button
                            type="button"
                            onClick={() => onCancel(proj)}
                            className="p-1 hover:text-amber-200 hover:bg-amber-600/50 rounded"
                            title="Cancel Project"
                          >
                            <XCircle className="w-3 h-3" />
                          </button>
                        )}
                        {isAdmin && onResume && (proj.status === 'cancelled' || proj.status === 'canceled') && (
                          <button
                            type="button"
                            onClick={() => onResume(proj)}
                            className="p-1 hover:text-emerald-200 hover:bg-emerald-600/50 rounded"
                            title="Resume Project"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </button>
                        )}
                        {isAdmin && onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(proj)}
                            className="p-1 hover:text-white hover:bg-black/30 rounded"
                            title="Edit Project"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        )}
                        {isAdmin && onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(proj.id)}
                            className="p-1 hover:text-rose-200 hover:bg-rose-600/50 rounded"
                            title="Delete Project"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectTimelineView;

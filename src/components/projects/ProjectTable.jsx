import React from 'react';
import { useSelector } from 'react-redux';
import { Eye, Edit2, Trash2, UserPlus, CheckSquare, Download, XCircle, RefreshCw } from 'lucide-react';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import { formatCurrency } from '../../utils/formatCurrency';
import { exportProjectPDF } from '../../utils/exportProjectPDF';
import { isDesignatedProjectLead, isProjectTeamMember, getPriorityBadgeProps } from '../../utils/helpers';

const statusVariant = (status) => {
  if (status === 'completed') return 'success';
  if (status === 'in_progress') return 'primary';
  return 'warning';
};

const accentClass = (status) => {
  if (status === 'completed') return 'from-emerald-400 to-teal-500';
  if (status === 'in_progress') return 'from-sky-400 to-indigo-500';
  if (status === 'on_hold') return 'from-amber-400 to-orange-500';
  return 'from-violet-400 to-fuchsia-500';
};

export const ProjectTable = ({
  projects = [],
  onView,
  onAssignTeam,
  onAddTask,
  onEdit,
  onDelete,
  onCancel,
  onResume,
  showActions = { view: true, edit: true, delete: true },
}) => {
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isLeadOrManager = ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'MANAGER', 'LEAD', 'PROJECT_LEAD', 'PROJECT LEAD', 'ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isEmployee = userRole === 'EMPLOYEE';
  const effectiveShowActions = isEmployee && !isAdmin
    ? { view: true, edit: false, delete: false }
    : showActions;
  return (
    <div className="space-y-3">
      {projects.map((proj) => (
        <div
          key={proj.id}
          className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm hover:shadow-md transition-all"
        >
          <div className={`absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${accentClass(proj.status)}`} />
          <div className="pl-5 pr-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-4 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-bold text-slate-400">{proj.project_id || proj.id}</span>
                {(proj.projectType || proj.project_type) && (
                  <span className="text-xs font-bold text-black dark:text-white">
                    {proj.projectType || proj.project_type}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onView?.(proj)}
                className="block text-left text-sm font-extrabold text-slate-900 dark:text-slate-100 hover:text-primary-600 truncate w-full"
              >
                {proj.title}
              </button>
              <p className="text-xs text-slate-500 truncate">{proj.client}</p>
            </div>

            <div className="lg:col-span-2 flex flex-wrap items-center gap-1.5">
              <Badge variant={statusVariant(proj.status)} size="sm">
                {String(proj.status || '').replace('_', ' ')}
              </Badge>
              {proj.priority && (() => {
                const pProps = getPriorityBadgeProps(proj.priority);
                return (
                  <Badge variant={pProps.variant} size="sm" className={pProps.className}>
                    {proj.priority}
                  </Badge>
                );
              })()}
            </div>

            <div className="lg:col-span-2">
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 shrink-0">
                  <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90">
                    <circle cx="18" cy="18" r="15" fill="none" className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="4" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15"
                      fill="none"
                      className="stroke-sky-500"
                      strokeWidth="4"
                      strokeDasharray={`${(Number(proj.progress) || 0) * 0.942}, 94.2`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-[9px] font-extrabold text-slate-800 dark:text-slate-100">
                    {Number(proj.progress) || 0}%
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Progress</p>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {proj.budget !== null && proj.budget !== undefined && Number(proj.budget) > 0
                      ? formatCurrency(proj.budget)
                      : 'No Budget'}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center gap-2 min-w-0">
              <Avatar src={proj.leadAvatar} name={proj.lead || 'Lead'} size="xs" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Lead & Manager</p>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{proj.lead || 'Unassigned'}</p>
                {(proj.manager || proj.project_manager) && (proj.manager !== 'Unassigned' && proj.project_manager !== 'Unassigned') && (
                  <p className="text-[10px] text-primary-600 dark:text-primary-400 font-bold truncate">
                    Mgr: {String(proj.manager || proj.project_manager).replace(/^\[.*?\]\s*/, '')}
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Due</p>
                <p className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">
                  {proj.dueDate || proj.deadline || '—'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {effectiveShowActions.view && (
                  <button
                    type="button"
                    onClick={() => onView?.(proj)}
                    title="View Project"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => exportProjectPDF(proj)}
                  title="Download PDF"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </button>

                {onAssignTeam && (isAdmin || isDesignatedProjectLead(proj, user)) && proj.status !== 'cancelled' && proj.status !== 'canceled' && (
                  <button
                    type="button"
                    onClick={() => onAssignTeam?.(proj)}
                    title="Assign Team"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                  </button>
                )}

                {(() => {
                  const isAssignedLead = isDesignatedProjectLead(proj, user);
                  const canCancelOrResume = isAdmin;
                  if (!canCancelOrResume) return null;
                  if (onCancel && proj.status !== 'cancelled' && proj.status !== 'canceled') {
                    return (
                      <button
                        type="button"
                        onClick={() => onCancel?.(proj)}
                        title="Cancel Project"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    );
                  }
                  if (onResume && (proj.status === 'cancelled' || proj.status === 'canceled')) {
                    return (
                      <button
                        type="button"
                        onClick={() => onResume?.(proj)}
                        title="Resume Project"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    );
                  }
                  return null;
                })()}
                {['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes((user?.role || '').toUpperCase()) && effectiveShowActions.edit && (
                  <button
                    type="button"
                    onClick={() => onEdit?.(proj)}
                    title="Edit Project"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
                {['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes((user?.role || '').toUpperCase()) && effectiveShowActions.delete && onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete?.(proj.project_id || proj.id)}
                    title="Delete Project"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProjectTable;

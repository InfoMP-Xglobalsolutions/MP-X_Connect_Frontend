import React from 'react';
import { useSelector } from 'react-redux';
import { Calendar, Clock, MoreVertical, Eye, Edit2, Trash2, UserPlus, Download, ShieldCheck, XCircle, RefreshCw } from 'lucide-react';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import Dropdown from '../common/Dropdown';
import { formatCurrency } from '../../utils/formatCurrency';
import { exportProjectPDF } from '../../utils/exportProjectPDF';
import { isDesignatedProjectLead, isProjectTeamMember, getPriorityBadgeProps } from '../../utils/helpers';

const formatDateVal = (dateStr) => {
  if (!dateStr) return 'Not Set';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'Asia/Kolkata' });
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

export const ProjectCard = ({ project, onView, onAssignTeam, onAddTask, onEdit, onDelete, onCancel, onResume, readOnly = false }) => {
  if (!project) return null;
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isAssignedLead = isDesignatedProjectLead(project, user);
  const isTeamMember = isProjectTeamMember(project, user);

  const dropdownItems = [];
  dropdownItems.push({ label: 'View Details', icon: Eye, onClick: () => onView(project) });
  dropdownItems.push({ label: 'Download PDF', icon: Download, onClick: () => exportProjectPDF(project) });

  const isManagement = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'MANAGER', 'TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD', 'PROJECT_LEAD', 'PROJECT LEAD'].includes(userRole);
  const canCancelOrResume = isAdmin;

  if (onAssignTeam && (isAdmin || isAssignedLead) && project.status !== 'cancelled' && project.status !== 'canceled') {
    dropdownItems.push({
      label: 'Assign Team',
      icon: UserPlus,
      onClick: () => onAssignTeam(project),
    });
  }

  if (isAdmin && onEdit) {
    dropdownItems.push({ divider: true });
    dropdownItems.push({ label: 'Edit Project', icon: Edit2, onClick: () => onEdit && onEdit(project) });
  }

  if (canCancelOrResume && onCancel && project.status !== 'cancelled' && project.status !== 'canceled') {
    dropdownItems.push({ divider: true });
    dropdownItems.push({
      label: 'Cancel Project',
      icon: XCircle,
      className: 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30',
      onClick: () => onCancel && onCancel(project),
    });
  } else if (canCancelOrResume && onResume && (project.status === 'cancelled' || project.status === 'canceled')) {
    dropdownItems.push({ divider: true });
    dropdownItems.push({
      label: 'Resume Project',
      icon: RefreshCw,
      className: 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30',
      onClick: () => onResume && onResume(project),
    });
  }

  if (isAdmin && onDelete) {
    dropdownItems.push({ divider: true });
    dropdownItems.push({ label: 'Delete Project', icon: Trash2, danger: true, onClick: () => onDelete && onDelete(project) });
  }

  // Progress percentage (safely parsed and bounded 0-100)
  const currentProgress = Math.min(100, Math.max(0, Number(project.progress !== undefined ? project.progress : project.progress_percentage || 0)));
  const startDateText = formatDateVal(project.startDate || project.start_date);
  const dueDateText = formatDateVal(project.dueDate || project.due_date);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
      <div>
        {/* 1. Header: Project ID & Options Menu */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">{project.project_id || project.id}</span>
              {(project.projectType || project.project_type) && (
                <span className="text-xs font-bold text-black dark:text-white">
                  {project.projectType || project.project_type}
                </span>
              )}
            </div>
            {/* 2. Project Title */}
            <h4
              onClick={() => onView(project)}
              className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 cursor-pointer transition-colors"
            >
              {project.title}
            </h4>
            {/* 3. Client / Sponsor Account */}
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{project.client || 'General Account'}</p>
          </div>
          <Dropdown
            trigger={
              <button className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <MoreVertical className="w-4 h-4" />
              </button>
            }
            items={dropdownItems}
          />
        </div>

        {/* 4. Description */}
        <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
          {project.description || 'No description provided'}
        </p>

        {/* 5. Start Date & Due Date Section */}
        <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] gap-2">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-primary-500 shrink-0" />
            <span><strong className="font-semibold text-slate-500 dark:text-slate-400">Start:</strong> {startDateText}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span><strong className="font-semibold text-slate-500 dark:text-slate-400">Due:</strong> {dueDateText}</span>
          </div>
        </div>

        {/* 6. Progress Percentage & Bar */}
        <div className="mt-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Progress</span>
            <span className="font-extrabold text-primary-600 dark:text-primary-400">{currentProgress}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                currentProgress === 100
                  ? 'bg-emerald-500'
                  : currentProgress > 50
                  ? 'bg-primary-600'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${currentProgress}%` }}
            />
          </div>
        </div>

        {/* 7. Status and Priority Badges & Quick Action */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge
              variant={
                project.status === 'completed'
                  ? 'success'
                  : project.status === 'in_progress'
                  ? 'primary'
                  : 'warning'
              }
              size="sm"
            >
              {(project.status || 'in_progress').replace('_', ' ')}
            </Badge>
            {project.status !== 'completed' && (() => {
              const pProps = getPriorityBadgeProps(project.priority);
              return (
                <Badge
                  variant={pProps.variant}
                  size="sm"
                  className={pProps.className}
                >
                  {pProps.label}
                </Badge>
              );
            })()}
          </div>


        </div>
      </div>

      {/* 8. Footer: Lead & Budget & Reviewer Banner */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Avatar src={project.leadAvatar} name={project.lead || 'Lead'} size="xs" />
            <span className="truncate font-medium">{project.lead || 'Unassigned'}</span>
          </div>
          <span className="font-bold text-slate-900 dark:text-slate-100">
            {project.budget !== null && project.budget !== undefined && Number(project.budget) > 0
              ? formatCurrency(project.budget, 'INR', true)
              : 'No Budget'}
          </span>
        </div>
        {(project.manager || project.project_manager) && (project.manager !== 'Unassigned' && project.project_manager !== 'Unassigned') && (
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary-600 dark:text-cyan-400 bg-primary-500/10 px-2.5 py-1 rounded-lg">
            <span className="truncate">Manager: {String(project.manager || project.project_manager).replace(/^\[.*?\]\s*/, '')}</span>
          </div>
        )}
        {(project.reviewerName || project.reviewer) && (project.reviewerName !== 'Unassigned' && project.reviewer !== 'Unassigned') && (
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Reviewer: {project.reviewerName || project.reviewer}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectCard;

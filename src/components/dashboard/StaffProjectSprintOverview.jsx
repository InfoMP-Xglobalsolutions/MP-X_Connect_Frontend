import React, { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import {
  FolderKanban,
  Flag,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  TrendingUp,
  Layers,
  Calendar,
  Sparkles,
} from '@/icons/pageIcons';

export const StaffProjectSprintOverview = ({
  user,
  userRole,
  projects = [],
  tasks = [],
  sprints = [],
}) => {
  const normRole = (userRole || '').toUpperCase().trim();
  const isPM = ['MANAGER', 'PROJECT_MANAGER', 'PROJECT MANAGER', 'OPERATIONS_MANAGER'].includes(normRole);
  const isPL = ['PROJECT_LEAD', 'PROJECT LEAD', 'LEAD'].includes(normRole);
  const isTL = ['TL', 'TEAM_LEAD', 'TEAM LEAD'].includes(normRole);

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  // Active Projects with dynamic task-based progress
  const activeProjectsWithProgress = useMemo(() => {
    const list = Array.isArray(projects) ? projects : [];
    const allTasks = Array.isArray(tasks) ? tasks : [];

    return list
      .filter((p) => {
        const status = (p.project_status || p.status || '').toLowerCase();
        return status !== 'completed' && status !== 'cancelled' && status !== 'archived';
      })
      .map((p) => {
        const pTitle = (p.project_title || p.title || '').trim().toLowerCase();
        const pId = String(p.project_id || p.id || '').trim().toLowerCase();

        // Find tasks associated with this project
        const projectTasks = allTasks.filter((t) => {
          const tProj = (t.projectName || t.project_association || t.project || '').trim().toLowerCase();
          const tProjId = String(t.projectId || t.project_id || '').trim().toLowerCase();
          return (pTitle && tProj === pTitle) || (pId && tProjId === pId);
        });

        const totalTasks = projectTasks.length;
        const doneTasks = projectTasks.filter((t) => t.status === 'done').length;
        const pendingTasks = totalTasks - doneTasks;
        const calculatedProgress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : (p.progress_percentage || 0);

        return {
          ...p,
          id: p.project_id || p.id,
          title: p.project_title || p.title || 'Untitled Project',
          client: p.client_sponsor || p.client || 'Enterprise Client',
          manager: p.project_manager || 'Project Manager',
          lead: p.project_lead || 'Project Lead',
          totalTasks,
          doneTasks,
          pendingTasks,
          progress: Math.min(100, Math.max(0, calculatedProgress)),
          dueDate: p.due_date || p.dueDate || '',
        };
      })
      .sort((a, b) => b.totalTasks - a.totalTasks);
  }, [projects, tasks]);

  // Current Active Sprint
  const currentSprint = useMemo(() => {
    const allSprints = Array.isArray(sprints) ? sprints : [];
    const allTasks = Array.isArray(tasks) ? tasks : [];

    // Group sprint plans by sprint name/duration
    let activeSprintObj = null;

    if (allSprints.length > 0) {
      // Find sprint that is not closed or ends in the future
      const validSprints = allSprints.filter((s) => {
        const closingDate = s.sprintClosingDate || s.sprint_closing_date || s.endDate || '';
        return !closingDate || closingDate >= todayStr;
      });

      activeSprintObj = validSprints[0] || allSprints[0];
    }

    if (!activeSprintObj) {
      // Try to derive from tasks sprint metadata
      const sprintTasks = allTasks.filter(t => t.sprint || t.isSprintTask);
      if (sprintTasks.length > 0) {
        const first = sprintTasks[0];
        activeSprintObj = {
          name: first.sprint || 'Current Sprint',
          sprintStartDate: first.sprintStartDate || todayStr,
          sprintClosingDate: first.sprintClosingDate || '',
        };
      }
    }

    if (!activeSprintObj) return null;

    const sprintName = activeSprintObj.name || activeSprintObj.sprint_duration || activeSprintObj.sprint || 'Current Sprint';
    const startDate = activeSprintObj.sprintStartDate || activeSprintObj.sprint_start_date || activeSprintObj.startDate || todayStr;
    const closingDate = activeSprintObj.sprintClosingDate || activeSprintObj.sprint_closing_date || activeSprintObj.endDate || '';

    // Calculate sprint tasks
    const sprintTasks = allTasks.filter((t) => {
      const sName = (t.sprint || t.sprint_duration || '').toLowerCase();
      return sName && sName === sprintName.toLowerCase();
    });

    const totalSprintTasks = sprintTasks.length;
    const doneSprintTasks = sprintTasks.filter((t) => t.status === 'done').length;
    const inProgressTasks = sprintTasks.filter((t) => t.status === 'in_progress').length;
    const reviewTasks = sprintTasks.filter((t) => t.status === 'review' || t.status === 'testing').length;
    const todoTasks = totalSprintTasks - doneSprintTasks - inProgressTasks - reviewTasks;
    const sprintProgress = totalSprintTasks > 0 ? Math.round((doneSprintTasks / totalSprintTasks) * 100) : 0;

    let daysLeft = null;
    let isOverdue = false;
    if (closingDate) {
      const diffMs = new Date(closingDate) - new Date(todayStr);
      daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      isOverdue = daysLeft < 0;
    }

    return {
      name: sprintName,
      startDate,
      closingDate,
      daysLeft,
      isOverdue,
      totalSprintTasks,
      doneSprintTasks,
      inProgressTasks,
      reviewTasks,
      todoTasks: Math.max(0, todoTasks),
      sprintProgress,
    };
  }, [sprints, tasks, todayStr]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Current Sprint Status Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Flag className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                {currentSprint?.name || 'Sprint Execution'}
              </h3>
            </div>
          </div>
          <NavLink
            to="/tasks"
            className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
          >
            Sprint Board <ArrowRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>

        {currentSprint ? (
          <div className="space-y-4">
            {/* Sprint Schedule & Deadline Pill */}
            <NavLink
              to={`/tasks?sprint_id=${currentSprint.id || ''}&sprint=${encodeURIComponent(currentSprint.name || '')}`}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-100 dark:border-slate-800 text-xs transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {currentSprint.startDate} {currentSprint.closingDate ? `→ ${currentSprint.closingDate}` : ''}
                </span>
              </div>
              {currentSprint.closingDate && (
                <div>
                  <span
                    className={`px-2.5 py-1 rounded-full font-bold text-[11px] border ${
                      currentSprint.isOverdue
                        ? 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-900'
                        : currentSprint.daysLeft <= 2
                        ? 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-900 animate-pulse'
                        : 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900'
                    }`}
                  >
                    {currentSprint.isOverdue
                      ? `Overdue by ${Math.abs(currentSprint.daysLeft)} days`
                      : currentSprint.daysLeft === 0
                      ? 'Closing Today'
                      : `${currentSprint.daysLeft} days remaining`}
                  </span>
                </div>
              )}
            </NavLink>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-300">Sprint Completion</span>
                <span className="text-indigo-600 dark:text-indigo-400">{currentSprint.sprintProgress}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-primary-600 transition-all duration-500"
                  style={{ width: `${currentSprint.sprintProgress}%` }}
                />
              </div>
            </div>

            {/* Task Breakdown Counters */}
            <div className="grid grid-cols-4 gap-2 pt-1 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{currentSprint.totalSprintTasks}</span>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Total</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">{currentSprint.doneSprintTasks}</span>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Done</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-sm font-extrabold text-sky-600 dark:text-sky-400">{currentSprint.inProgressTasks}</span>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">In Progress</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <span className="text-sm font-extrabold text-purple-600 dark:text-purple-400">{currentSprint.reviewTasks}</span>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Review</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5">
            <Flag className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">No active sprints</p>
          </div>
        )}
      </div>

      {/* 2. Active Projects Portfolio Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400">
              <FolderKanban className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                {isPM ? 'Managed Projects Portfolio' : isPL ? 'Lead Projects Overview' : 'My Active Projects'}
              </h3>
            </div>
          </div>
          <NavLink
            to="/projects"
            className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
          >
            All Projects <ArrowRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>

        {activeProjectsWithProgress.length > 0 ? (
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-0.5">
            {activeProjectsWithProgress.slice(0, 3).map((proj) => (
              <NavLink
                to={`/projects/${proj.id || proj.project_id}`}
                key={proj.id}
                className="block p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2.5 transition-all hover:bg-slate-100/80 dark:hover:bg-slate-800 group cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {proj.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {proj.client} • Lead: {proj.lead}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200/60 shrink-0">
                    {proj.pendingTasks} Pending
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Task Progress ({proj.doneTasks}/{proj.totalTasks})</span>
                    <span className="font-bold text-cyan-600 dark:text-cyan-400">{proj.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-cyan-500 transition-all duration-300"
                      style={{ width: `${proj.progress}%` }}
                    />
                  </div>
                </div>
              </NavLink>
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5">
            <FolderKanban className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">No projects assigned yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffProjectSprintOverview;

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock } from '@/icons/pageIcons';
import Badge from '../common/Badge';

export const ProjectOverview = ({ projects = [] }) => {
  const navigate = useNavigate();
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm h-full flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Active Strategic Projects</h2>
        </div>
        <NavLink
          to="/projects"
          aria-label="View all projects"
          className="text-xs font-semibold text-primary-700 dark:text-primary-400 hover:underline flex items-center gap-1 py-1"
        >
          View all <span className="sr-only">projects</span> <ArrowRight className="w-3.5 h-3.5" />
        </NavLink>
      </div>

      <div className="space-y-4 flex-1 flex flex-col justify-center">
        {projects.length > 0 ? (
          projects.slice(0, 3).map((proj) => (
            <div
              key={proj.id}
              onClick={() => navigate(`/projects/${proj.project_id || proj.rawId || proj.id}`)}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-3 cursor-pointer hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">{proj.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{proj.client}</p>
                </div>
                <Badge
                  variant={proj.status === 'completed' ? 'success' : proj.status === 'in_progress' ? 'primary' : 'warning'}
                  size="sm"
                >
                  {proj.status ? proj.status.replace('_', ' ') : 'Draft'}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Completion</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{proj.progress || 0}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary-600 to-cyan-500 transition-[width] duration-500"
                    style={{ width: `${proj.progress || 0}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Due {proj.dueDate || 'N/A'}
                </span>
                <span>Lead: {proj.lead || 'Unassigned'}</span>
              </div>
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-400 text-center py-6">No active strategic projects currently tracked.</p>
        )}
      </div>
    </div>
  );
};

export default ProjectOverview;

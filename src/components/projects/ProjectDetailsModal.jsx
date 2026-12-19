import React from 'react';
import Modal from '../common/Modal';
import Badge from '../common/Badge';
import Button from '../common/Button';
import Avatar from '../common/Avatar';
import { formatCurrency } from '../../utils/formatCurrency';
import { Calendar, Clock, IndianRupee, UserRound, FolderKanban, ExternalLink, ShieldCheck } from '@/icons/pageIcons';
import { useNavigate } from 'react-router-dom';

export const ProjectDetailsModal = ({ isOpen, onClose, project }) => {
  const navigate = useNavigate();

  if (!project) return null;

  const currentProgress = Math.min(100, Math.max(0, Number(project.progress !== undefined ? project.progress : project.progress_percentage || 0)));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={project.title || project.projectName || 'Project Details'}
      subtitle={`ID: ${project.project_id || project.id || project.rawId || 'MPX-PRJ-001'}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Badges & Client */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Client / Sponsor</span>
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{project.client || 'General Account'}</span>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={project.status === 'completed' ? 'success' : 'primary'} size="sm">
              {(project.status || 'in_progress').replace('_', ' ')}
            </Badge>
            {project.priority && (
              <Badge variant={project.priority === 'urgent' ? 'danger' : project.priority === 'high' ? 'warning' : 'neutral'} size="sm">
                {project.priority} priority
              </Badge>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 border border-slate-100 dark:border-slate-800">
          <h4 className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">Project Overview</h4>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {project.description || 'No description provided.'}
          </p>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-2.5 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400">
              <UserRound className="w-4 h-4" />
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Project Lead</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{project.lead || project.project_lead || 'Unassigned'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <UserRound className="w-4 h-4" />
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Project Manager</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{String(project.manager || project.project_manager || project.projectManager || 'Unassigned').replace(/^\[.*?\]\s*/, '')}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Project Reviewer</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{project.reviewerName || project.reviewer || 'Unassigned'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <IndianRupee className="w-4 h-4" />
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Budget & Capital Spent</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {formatCurrency(project.budget || 0, 'INR', true)} (Spent: {formatCurrency(project.spent || 0, 'INR', true)})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Timeline</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {project.startDate || 'N/A'} - {project.dueDate || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Delivery Progress Bar */}
        <div className="space-y-1.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-bold">Overall Project Progress</span>
            <span className="font-extrabold text-primary-600 dark:text-primary-400">{currentProgress}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${currentProgress}%` }}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>

          {project.rawId || project.id ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                const targetId = project.project_id || project.rawId || project.id;
                navigate(`/projects/${targetId}`);
              }}
              className="flex items-center gap-1.5"
            >
              <span>Go to Project Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          ) : null}
        </div>
      </div>
    </Modal>
  );
};

export default ProjectDetailsModal;

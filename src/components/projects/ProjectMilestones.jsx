import React from 'react';
import { CheckCircle2, Circle, Clock } from '@/icons/pageIcons';

export const ProjectMilestones = ({ milestones = [], onToggleMilestone }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm space-y-4">
      <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">Project Milestones & Key Gates</h3>

      <div className="space-y-3">
        {milestones.length === 0 ? (
          <p className="text-xs text-slate-400">No milestones set for this project.</p>
        ) : (
          milestones.map((m) => (
            <div
              key={m.id}
              onClick={() => onToggleMilestone && onToggleMilestone(m.id)}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                {m.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <span
                  className={`text-xs font-semibold ${
                    m.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.title}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {m.dueDate}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ProjectMilestones;

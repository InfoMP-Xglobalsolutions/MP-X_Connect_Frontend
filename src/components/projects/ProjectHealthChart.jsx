import React, { useMemo, useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { CalendarDays, Flag } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import Button from '../common/Button';

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  const date = parseDate(value);
  if (!date) return 'Not set';
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const daysBetween = (start, end) => {
  if (!start || !end) return null;
  return Math.round((end.getTime() - start.getTime()) / 86400000);
};

const statusVariant = (status) => {
  if (status === 'completed') return 'success';
  if (status === 'in_progress') return 'primary';
  if (status === 'on_hold') return 'warning';
  return 'warning';
};

export const ProjectHealthChart = ({ project, onProgressSave, canEditProgress = true }) => {
  const [progress, setProgress] = useState(Number(project?.progress) || 0);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setProgress(Number(project?.progress) || 0);
  }, [project?.progress, project?.id]);

  const timeline = useMemo(() => {
    const start = parseDate(project?.startDate);
    const due = parseDate(project?.dueDate);
    const now = new Date();
    const plannedDays = start && due ? Math.max(1, daysBetween(start, due)) : 0;
    const elapsedDays = start ? Math.max(0, daysBetween(start, now)) : 0;
    const remainingDays = due ? daysBetween(now, due) : null;
    const schedulePct = plannedDays ? Math.min(100, Math.max(0, Math.round((elapsedDays / plannedDays) * 100))) : 0;

    return {
      start,
      due,
      plannedDays,
      elapsedDays,
      remainingDays,
      schedulePct,
    };
  }, [project?.startDate, project?.dueDate]);

  if (!project) return null;

  const chartData = [
    { name: 'Progress', value: Math.min(100, Math.max(0, progress)) },
    { name: 'Remaining', value: Math.max(0, 100 - Math.min(100, Math.max(0, progress))) },
  ];

  const handleSave = async () => {
    if (!onProgressSave) return;
    setIsSaving(true);
    try {
      await onProgressSave(Number(progress) || 0);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-5 sm:p-6 shadow-lg text-white">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-medium">Delivery Progress</h3>
        </div>
        <Badge variant={statusVariant(project.status)} size="md">
          {String(project.status || 'pending').replace('_', ' ')}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
        <div className="lg:col-span-2 relative h-52">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                startAngle={210}
                endAngle={-30}
                innerRadius={68}
                outerRadius={92}
                stroke="none"
                paddingAngle={2}
              >
                <Cell fill="#38bdf8" />
                <Cell fill="#334155" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pt-4">
            <span className="text-3xl font-extrabold tracking-tight">{progress}%</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Complete</span>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" /> Start Date
              </p>
              <p className="text-sm font-bold mt-1">{formatDate(project.startDate)}</p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5" /> Due Date
              </p>
              <p className="text-sm font-bold mt-1">{formatDate(project.dueDate)}</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
              <span>Schedule window</span>
              <span>
                {timeline.remainingDays == null
                  ? 'No due date'
                  : timeline.remainingDays >= 0
                  ? `${timeline.remainingDays} day${timeline.remainingDays === 1 ? '' : 's'} remaining`
                  : `${Math.abs(timeline.remainingDays)} day${Math.abs(timeline.remainingDays) === 1 ? '' : 's'} overdue`}
              </span>
            </div>
            <div className="relative h-2.5 rounded-full bg-slate-700 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-sky-400/80"
                style={{ width: `${timeline.schedulePct}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-sky-300"
                style={{ left: `calc(${Math.min(100, progress)}% - 5px)` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-1.5 font-mono">
              <span>{formatDate(project.startDate)}</span>
              <span>Today</span>
              <span>{formatDate(project.dueDate)}</span>
            </div>
          </div>

          {canEditProgress ? (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-200">Update progress percentage</label>
                <span className="text-sm font-extrabold text-sky-300">{progress}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={(event) => setProgress(Number(event.target.value))}
                className="w-full accent-sky-400"
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={handleSave} isLoading={isSaving} disabled={progress === Number(project.progress || 0)}>
                  Save Progress
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-300">This project is closed. Progress is locked at {progress}%.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectHealthChart;

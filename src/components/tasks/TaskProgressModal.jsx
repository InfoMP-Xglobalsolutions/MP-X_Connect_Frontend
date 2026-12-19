import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import { useDispatch } from 'react-redux';
import { useAuth } from '../../hooks/useAuth';
import { updateTask } from '../../store/slices/taskSlice';
import { taskService, toBackendStatus } from '../../services/taskService';
import { getKanbanTaskId, getTaskProgressPercentage, isUserMatchingMember } from '../../utils/helpers';
import SpinningProgressGauge from './SpinningProgressGauge';
import { CheckCircle2 } from '@/icons/pageIcons';

export const TaskProgressModal = ({
  isOpen,
  onClose,
  task,
  allTasks = [],
  projectsList = [],
  onProgressSaved,
}) => {
  const dispatch = useDispatch();
  const { user } = useAuth();

  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setProgress(getTaskProgressPercentage(task));
    }
  }, [task]);

  if (!isOpen || !task) return null;

  const taskAssignee = task.assignee || task.employee || task.assigned_employee || task.assignee_name || task.assigned_to || '';
  const taskAssigneeId = task.assigneeId || task.assignee_id || task.assignedToId || '';
  const isTaskAssignedPerson = Boolean(
    isUserMatchingMember(taskAssignee, user) ||
    (taskAssigneeId && user && (String(user.id) === String(taskAssigneeId) || String(user.empId) === String(taskAssigneeId) || String(user.employee_id) === String(taskAssigneeId)))
  );
  const isCompletedStage = ['done', 'completed', 'delivered'].includes(String(task?.status || task?.task_status || '').toLowerCase().trim());

  const handleSave = async () => {
    if (!isTaskAssignedPerson) {
      alert(`Permission Denied: Only the assigned person (${taskAssignee}) can update this task's progress.`);
      return;
    }

    setSaving(true);
    try {
      const taskId = task.id || task.task_id || task.rawId;
      const numProgress = Math.min(100, Math.max(0, Number(progress) || 0));

      let newStatus = task.status || 'todo';
      if (numProgress === 100) {
        newStatus = 'done';
      } else if (numProgress === 0) {
        newStatus = 'todo';
      } else if (numProgress >= 90) {
        newStatus = task.status === 'review' ? 'review' : 'testing';
      } else if (numProgress > 0) {
        newStatus = 'in_progress';
      }

      const keysToSave = [taskId, task.id, task.task_id, task.rawId].filter(Boolean);
      for (const k of keysToSave) {
        try {
          localStorage.setItem(`task_progress_${k}`, String(numProgress));
        } catch {}
      }

      const updatedTaskData = {
        ...task,
        progress: numProgress,
        task_progress: numProgress,
        efficiency_status: `${numProgress}%`,
        status: newStatus,
        task_status: toBackendStatus(newStatus),
      };

      let updatedTaskObj;
      if (taskId) {
        try {
          updatedTaskObj = await taskService.updateTask(taskId, updatedTaskData);
        } catch (err) {
          console.warn('Backend updateTask failed, using local update:', err.message);
          updatedTaskObj = updatedTaskData;
        }
      } else {
        updatedTaskObj = updatedTaskData;
      }

      const finalTask = {
        ...updatedTaskObj,
        id: taskId,
        rawId: task.rawId || taskId,
        progress: numProgress,
        task_progress: numProgress,
        efficiency_status: `${numProgress}%`,
        status: newStatus,
      };

      dispatch(updateTask(finalTask));

      if (onProgressSaved) {
        await onProgressSaved(numProgress, finalTask);
      }

      onClose();
    } catch (err) {
      console.error('Failed to update task progress:', err);
      alert(err.message || 'Failed to update task progress');
    } finally {
      setSaving(false);
    }
  };

  const currentTaskId = getKanbanTaskId(task, allTasks, projectsList) || task.id || task.task_id;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isTaskAssignedPerson ? 'Update Task Progress' : 'Task Progress Details'}
      subtitle={isCompletedStage ? `Task "${task.title}" is finalized and completed at 100%` : (isTaskAssignedPerson ? `Set completion percentage for "${task.title}"` : `View completion percentage for "${task.title}"`)}
    >
      <div className="space-y-5">
        {/* Task Info Card */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
            {task.title}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-200 dark:border-slate-700">
            <span>
              Assigned to: <strong className="text-slate-800 dark:text-slate-200">{taskAssignee || 'Unassigned'}</strong>
            </span>
            <span className="font-mono text-[10px] bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300">
              {currentTaskId}
            </span>
          </div>
        </div>

        {isCompletedStage && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>This task has reached <strong>Completed</strong> status and is locked at <strong>100%</strong>.</span>
          </div>
        )}

        {/* Live Spinning Circular Gauge */}
        <div className="flex items-center justify-center py-1">
          <SpinningProgressGauge value={progress} label="COMPLETED" size="md" />
        </div>

        {/* Progress Value Header */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Task Completion Percentage
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min="0"
              max="100"
              value={progress}
              disabled={!isTaskAssignedPerson || isCompletedStage}
              onChange={(e) => {
                if (!isTaskAssignedPerson || isCompletedStage) return;
                const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                setProgress(val);
              }}
              className={`w-16 px-2 py-1 text-center font-extrabold text-sm rounded-lg border ${
                !isTaskAssignedPerson
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700 cursor-not-allowed opacity-80'
                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500'
              }`}
            />
            <span className="font-extrabold text-sky-600 dark:text-sky-400 text-sm">%</span>
          </div>
        </div>

        {/* Quick Preset Selector Buttons */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
            Quick Presets
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {[
              { label: '0%', val: 0 },
              { label: '25%', val: 25 },
              { label: '50%', val: 50 },
              { label: '75%', val: 75 },
              { label: '100%', val: 100 },
            ].map((preset) => {
              const isSelected = progress === preset.val;
              return (
                <button
                  key={preset.val}
                  type="button"
                  disabled={!isTaskAssignedPerson || isCompletedStage}
                  onClick={() => {
                    if (!isTaskAssignedPerson || isCompletedStage) return;
                    setProgress(preset.val);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border ${
                    !isTaskAssignedPerson
                      ? isSelected
                        ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600 cursor-not-allowed opacity-75'
                        : 'bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700/60 cursor-not-allowed opacity-60'
                      : isSelected
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-sky-950/40'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Status Indicator */}
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-xs">
          <span className="text-slate-600 dark:text-slate-400">Kanban Board Status:</span>
          <span className="font-bold px-2 py-0.5 rounded-md text-[11px] uppercase bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
            {progress === 100
              ? 'Completed'
              : progress >= 90
              ? 'Testing / QA'
              : progress > 0
              ? 'In Progress'
              : 'To Do / Backlog'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          {isTaskAssignedPerson && !isCompletedStage ? (
            <>
              <Button
                variant="outline"
                type="button"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSave}
                loading={saving}
                className="bg-sky-600 hover:bg-sky-700 text-white font-bold"
              >
                Save Percentage
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              type="button"
              onClick={onClose}
            >
              Close
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default TaskProgressModal;

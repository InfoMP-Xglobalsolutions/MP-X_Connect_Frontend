import React, { useState } from 'react';
import TaskCard from './TaskCard';
import { Edit2, Trash2 } from '@/icons/pageIcons';

export const KanbanColumn = React.memo(({

  column,
  columns = [],
  tasks = [],
  allTasks = [],
  projectsList = [],
  onViewTask,
  onView,
  onEditTask,
  onEdit,
  onDeleteTask,
  onDelete,
  onStatusChange,
  onAddTask,
  onReview,
  onViewProject,
  onEditColumn,
  onDeleteColumn,
  canChangeStatus = true,
  isMinimized = true,
}) => {
  const effectiveViewTask = onViewTask || onView;
  const effectiveEditTask = onEditTask || onEdit;
  const effectiveDeleteTask = onDeleteTask || onDelete;
  const [isDragOver, setIsDragOver] = useState(false);

  const columnHeaderColors = {
    todo: 'border-slate-400 text-slate-700 dark:text-slate-300',
    in_progress: 'border-primary-500 text-primary-600 dark:text-primary-400',
    review: 'border-amber-500 text-amber-600 dark:text-amber-400',
    done: 'border-emerald-500 text-emerald-600 dark:text-emerald-400',
  };

  const handleDragOver = (e) => {
    if (!canChangeStatus) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    // Only turn off if leaving column container
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!canChangeStatus) return;
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId && onStatusChange) {
      onStatusChange(taskId, column.id);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex flex-col flex-1 ${
        isMinimized
          ? 'min-w-[220px] max-w-[260px] bg-slate-100/60 dark:bg-slate-900/50 border rounded-xl p-2.5 space-y-2'
          : 'min-w-[280px] bg-slate-100/60 dark:bg-slate-900/50 border rounded-2xl p-3 sm:p-4 space-y-3'
      } transition-all duration-200 ${
        isDragOver
          ? 'border-primary-500 ring-2 ring-primary-500/30 bg-primary-50/20 dark:bg-primary-950/20'
          : 'border-slate-200/60 dark:border-slate-800/60'
      }`}
    >
      {/* Header */}
      <div className={`flex items-center justify-between ${isMinimized ? 'px-0.5' : 'px-1'}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          <h3 className={`${isMinimized ? 'text-[11px]' : 'text-xs'} font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200 truncate`} title={column.title}>
            {column.title}
          </h3>
        </div>

        {/* Column Actions (Edit / Delete) for ALL columns */}
        <div className="flex items-center gap-1 opacity-80 hover:opacity-100 transition-opacity shrink-0">
          {onEditColumn && (
            <button
              type="button"
              onClick={() => onEditColumn(column)}
              className={`${isMinimized ? 'p-0.5' : 'p-1'} rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors cursor-pointer`}
              title={`Edit "${column.title}" status`}
            >
              <Edit2 className={`${isMinimized ? 'w-3 h-3' : 'w-3.5 h-3.5'}`} />
            </button>
          )}
          {onDeleteColumn && (
            <button
              type="button"
              onClick={() => onDeleteColumn(column)}
              className={`${isMinimized ? 'p-0.5' : 'p-1'} rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors cursor-pointer`}
              title={`Delete "${column.title}" status`}
            >
              <Trash2 className={`${isMinimized ? 'w-3 h-3' : 'w-3.5 h-3.5'}`} />
            </button>
          )}
        </div>
      </div>

      {/* Task List */}
      <div className={`flex-1 overflow-y-auto max-h-[calc(100vh-280px)] pr-1 ${isMinimized ? 'space-y-1.5' : 'space-y-3'}`}>
        {tasks.length === 0 ? (
          <div className="p-6 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-slate-400 text-xs">
            No tasks in {column.title.toLowerCase()}
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              allTasks={allTasks}
              projectsList={projectsList}
              columns={columns}
              columnId={column.id}
              onView={effectiveViewTask}
              onViewTask={effectiveViewTask}
              onEdit={effectiveEditTask}
              onEditTask={effectiveEditTask}
              onDelete={effectiveDeleteTask}
              onDeleteTask={effectiveDeleteTask}
              onStatusChange={canChangeStatus ? onStatusChange : undefined}
              onReview={canChangeStatus ? onReview : undefined}
              onViewProject={onViewProject}
              canChangeStatus={canChangeStatus}
              isMinimized={isMinimized}
            />
          ))
        )}
      </div>
    </div>
  );
});

KanbanColumn.displayName = 'KanbanColumn';
export default KanbanColumn;

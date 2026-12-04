import React, { useState, useMemo } from 'react';
import KanbanColumn from './KanbanColumn';
import AddKanbanStatusModal from './AddKanbanStatusModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { isSprintTask, isTaskForKanbanBoard, isUserAllowedToViewTask,
  getUserAssignedProjectContext, canUserManageKanbanStatuses, placeKanbanColumn, deduplicateTasks } from '../../utils/helpers';
import { useAuth } from '../../hooks/useAuth';

const DEFAULT_COLUMNS = [
  { id: 'todo', title: 'To Do / Backlog', color: 'bg-slate-400' },
  { id: 'in_progress', title: 'In Progress', color: 'bg-primary-500' },
  { id: 'testing', title: 'Testing', color: 'bg-purple-500' },
  { id: 'review', title: 'Review', color: 'bg-amber-500' },
  { id: 'done', title: 'Completed', color: 'bg-emerald-500' },
];

export const KanbanBoard = ({
  tasks = [],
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
  isMinimized: isMinimizedProp = true,
  onToggleMinimized: onToggleMinimizedProp,
  columns: columnsProp,
  customColumns: customColumnsProp,
  onAddColumn: onAddColumnProp,
  onEditColumn: onEditColumnProp,
  onDeleteColumn: onDeleteColumnProp,
  canManageStatus: canManageStatusProp,
}) => {
  const effectiveViewTask = onViewTask || onView;
  const effectiveEditTask = onEditTask || onEdit;
  const effectiveDeleteTask = onDeleteTask || onDelete;
  const { user } = useAuth();
  const canManageStatus = canManageStatusProp !== undefined
    ? canManageStatusProp
    : canUserManageKanbanStatuses(user);
  const [isMinimizedInternal, setIsMinimizedInternal] = useState(true);

  // Fallback internal state for all columns if not passed from parent
  const [internalColumns, setInternalColumns] = useState(() => {
    try {
      const savedAll = localStorage.getItem('mpx_kanban_all_columns');
      if (savedAll) {
        const parsed = JSON.parse(savedAll);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      const savedCustom = localStorage.getItem('mpx_kanban_custom_columns');
      if (savedCustom) {
        const parsed = JSON.parse(savedCustom);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const beforeDone = parsed.filter((c) => c.placement !== 'end');
          const atEnd = parsed.filter((c) => c.placement === 'end');
          return [
            DEFAULT_COLUMNS[0],
            DEFAULT_COLUMNS[1],
            DEFAULT_COLUMNS[2],
            DEFAULT_COLUMNS[3],
            ...beforeDone,
            DEFAULT_COLUMNS[4],
            ...atEnd,
          ];
        }
      }
    } catch {}
    return DEFAULT_COLUMNS;
  });

  const allColumns = useMemo(() => {
    if (columnsProp && Array.isArray(columnsProp) && columnsProp.length > 0) {
      return columnsProp;
    }
    if (customColumnsProp && Array.isArray(customColumnsProp)) {
      const hasDefault = customColumnsProp.some((c) => c.id === 'todo' || c.id === 'in_progress');
      if (hasDefault) return customColumnsProp;
      const beforeDone = customColumnsProp.filter((c) => c.placement !== 'end');
      const atEnd = customColumnsProp.filter((c) => c.placement === 'end');
      return [
        DEFAULT_COLUMNS[0],
        DEFAULT_COLUMNS[1],
        DEFAULT_COLUMNS[2],
        DEFAULT_COLUMNS[3],
        ...beforeDone,
        DEFAULT_COLUMNS[4],
        ...atEnd,
      ];
    }
    return internalColumns;
  }, [columnsProp, customColumnsProp, internalColumns]);

  // Add / Edit / Delete modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState(null);
  const [deletingColumn, setDeletingColumn] = useState(null);

  const isMinimized = isMinimizedProp !== undefined ? isMinimizedProp : isMinimizedInternal;
  const toggleMinimized = onToggleMinimizedProp || (() => {
    setIsMinimizedInternal((prev) => !prev);
  });

  const canChangeStatus = true;

  const handleAddColumn = (columnData) => {
    setInternalColumns((prev) => {
      const next = placeKanbanColumn(prev, columnData);
      try {
        localStorage.setItem('mpx_kanban_all_columns', JSON.stringify(next));
        localStorage.setItem('mpx_kanban_custom_columns', JSON.stringify(next));
        window.dispatchEvent(new Event('mpx_kanban_columns_updated'));
      } catch {}
      return next;
    });
    if (onAddColumnProp) {
      onAddColumnProp(columnData);
    }
  };

  const handleEditColumn = (colId, columnData) => {
    setInternalColumns((prev) => {
      const next = placeKanbanColumn(prev, columnData, colId);
      try {
        localStorage.setItem('mpx_kanban_all_columns', JSON.stringify(next));
        localStorage.setItem('mpx_kanban_custom_columns', JSON.stringify(next));
        window.dispatchEvent(new Event('mpx_kanban_columns_updated'));
      } catch {}
      return next;
    });
    if (onEditColumnProp) {
      onEditColumnProp(colId, columnData);
    }
  };

  const handleDeleteColumn = (colId) => {
    setInternalColumns((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((c) => c.id !== colId);
      try {
        localStorage.setItem('mpx_kanban_all_columns', JSON.stringify(next));
        localStorage.setItem('mpx_kanban_custom_columns', JSON.stringify(next));
        window.dispatchEvent(new Event('mpx_kanban_columns_updated'));
      } catch {}
      return next;
    });
    if (onDeleteColumnProp) {
      onDeleteColumnProp(colId);
    }
  };

  // Ensure ONLY tasks belonging to an actual Project are displayed on the Kanban Board.
  const uniqueTasks = useMemo(() => {
    const list = (tasks || []).filter((task) => !isSprintTask(task) && isTaskForKanbanBoard(task, projectsList));
    return deduplicateTasks(list);
  }, [tasks, projectsList]);

  const userProjectContext = useMemo(() => {
    return getUserAssignedProjectContext(user, projectsList, tasks);
  }, [user, projectsList, tasks]);

  // Requirement: Role-based visibility filtering for Kanban tasks
  const visibleKanbanTasks = useMemo(() => {
    if (!user) return uniqueTasks;
    const role = String(user.role || user.job_role || '').toUpperCase();
    if (['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'HR', 'HR_MANAGER', 'HR_EXECUTIVE', 'TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD', 'PROJECT_LEAD', 'MANAGER', 'PROJECT_MANAGER'].includes(role)) {
      return uniqueTasks;
    }
    return uniqueTasks.filter((task) => isUserAllowedToViewTask(task, user, projectsList, tasks, userProjectContext));
  }, [uniqueTasks, user, projectsList, tasks, userProjectContext]);

  const normalizeStatus = (taskOrStatus) => {
    if (!taskOrStatus) return allColumns[0]?.id || 'todo';
    const statusVal = typeof taskOrStatus === 'object'
      ? (taskOrStatus.status || taskOrStatus.task_status || taskOrStatus.status_name || '')
      : String(taskOrStatus);

    if (!statusVal || String(statusVal).trim() === '') return allColumns[0]?.id || 'todo';

    const raw = String(statusVal).trim().toLowerCase();
    const s = raw.replace(/[\s_\-\/]+/g, '');

    // 1. Check exact match against current allColumns (by id, title, or normalized string)
    const exactMatch = (allColumns || []).find((c) => {
      const cId = String(c.id).toLowerCase().trim();
      const cTitle = String(c.title).toLowerCase().trim();
      const cNorm = cTitle.replace(/[\s_\-\/]+/g, '');
      return raw === cId || raw === cTitle || s === cNorm || raw.includes(cId) || raw.includes(cTitle);
    });
    if (exactMatch) {
      return exactMatch.id;
    }

    // 2. Completed / Done fallback
    if (
      raw === 'done' ||
      raw === 'completed' ||
      raw === 'complete' ||
      raw === 'closed' ||
      raw === 'delivered' ||
      s.includes('done') ||
      s.includes('complet') ||
      s.includes('closed') ||
      s.includes('deliver')
    ) {
      const doneCol = allColumns.find(
        (c) => c.id === 'done' || c.title.toLowerCase().includes('complet') || c.title.toLowerCase().includes('done')
      );
      return doneCol ? doneCol.id : (allColumns[allColumns.length - 1]?.id || 'done');
    }

    // 3. Review fallback
    if (
      raw === 'review' ||
      raw === 'code_review' ||
      raw === 'code review' ||
      raw === 'code review & qa' ||
      raw === 'code review and qa' ||
      s.includes('review') ||
      s.includes('code')
    ) {
      const revCol = allColumns.find((c) => c.id === 'review' || c.title.toLowerCase().includes('review'));
      return revCol ? revCol.id : (allColumns[0]?.id || 'todo');
    }

    // 4. Testing fallback
    if (
      raw === 'testing' ||
      raw === 'test' ||
      raw === 'qa' ||
      raw === 'qa test' ||
      raw === 'qa testing' ||
      raw === 'testing / qa' ||
      raw === 'testing/qa' ||
      s.includes('testing') ||
      s.includes('qatest') ||
      s === 'qa' ||
      s.startsWith('qa') ||
      s.endsWith('qa')
    ) {
      const testCol = allColumns.find(
        (c) => c.id === 'testing' || c.title.toLowerCase().includes('test') || c.title.toLowerCase().includes('qa')
      );
      return testCol ? testCol.id : (allColumns[0]?.id || 'todo');
    }

    // 5. In Progress fallback
    if (
      raw === 'in_progress' ||
      raw === 'inprogress' ||
      raw === 'in progress' ||
      raw === 'doing' ||
      raw === 'dev' ||
      raw === 'development' ||
      raw === 'active' ||
      s.includes('progress') ||
      s.includes('doing') ||
      s.includes('dev') ||
      s.includes('active')
    ) {
      const inProgCol = allColumns.find(
        (c) => c.id === 'in_progress' || c.title.toLowerCase().includes('progress')
      );
      return inProgCol ? inProgCol.id : (allColumns[0]?.id || 'todo');
    }

    // 6. To Do fallback
    if (
      raw === 'todo' ||
      raw === 'to do' ||
      raw === 'backlog' ||
      raw === 'open' ||
      raw === 'pending' ||
      s.includes('todo') ||
      s.includes('backlog') ||
      s.includes('open') ||
      s.includes('pending')
    ) {
      const todoCol = allColumns.find(
        (c) => c.id === 'todo' || c.title.toLowerCase().includes('todo') || c.title.toLowerCase().includes('backlog')
      );
      return todoCol ? todoCol.id : (allColumns[0]?.id || 'todo');
    }

    return allColumns[0]?.id || 'todo';
  };


  // High performance single-pass column bucketing (eliminates repeated O(C*N) filter passes on render)
  const tasksByColumn = useMemo(() => {
    const map = {};
    for (let i = 0; i < allColumns.length; i++) {
      map[allColumns[i].id] = [];
    }
    const defaultColId = allColumns[0]?.id || 'todo';
    for (let i = 0; i < visibleKanbanTasks.length; i++) {
      const task = visibleKanbanTasks[i];
      const colId = normalizeStatus(task);
      if (map[colId]) {
        map[colId].push(task);
      } else {
        if (map[defaultColId]) map[defaultColId].push(task);
      }
    }
    return map;
  }, [visibleKanbanTasks, allColumns]);

  const handleOpenEditColumn = (col) => {
    setEditingColumn(col);
    setIsAddModalOpen(true);
  };

  const handleOpenDeleteColumn = (col) => {
    setDeletingColumn(col);
  };

  const handleConfirmDelete = () => {
    if (!deletingColumn) return;
    if (allColumns.length <= 1) {
      alert('At least one status column must remain on the board.');
      setDeletingColumn(null);
      return;
    }

    const remainingColumns = allColumns.filter((c) => c.id !== deletingColumn.id);
    const fallbackTargetColumn = remainingColumns[0];

    // If any tasks are currently in this column, move them to the first remaining column
    const tasksInColumn = uniqueTasks.filter((t) => normalizeStatus(t) === deletingColumn.id);
    tasksInColumn.forEach((t) => {
      if (onStatusChange && fallbackTargetColumn) {
        onStatusChange(t.id, fallbackTargetColumn.id, { skipModal: true, force: true });
      }
    });

    handleDeleteColumn(deletingColumn.id);
    setDeletingColumn(null);
  };

  const fallbackColumnTitle = allColumns.find((c) => c.id !== deletingColumn?.id)?.title || 'another column';
  const deletingColumnTasksCount = deletingColumn
    ? uniqueTasks.filter((t) => normalizeStatus(t) === deletingColumn.id).length
    : 0;

  return (
    <div className="space-y-4">
      {/* Columns Container */}
      <div className={`flex ${isMinimized ? 'gap-2.5' : 'gap-4'} overflow-x-auto pb-4 items-start`}>
        {allColumns.map((column) => {
          const columnTasks = tasksByColumn[column.id] || [];
          return (
            <KanbanColumn
              key={column.id}
              column={column}
              columns={allColumns}
              tasks={columnTasks}
              allTasks={uniqueTasks}
              projectsList={projectsList}
              onViewTask={effectiveViewTask}
              onView={effectiveViewTask}
              onEditTask={effectiveEditTask}
              onEdit={effectiveEditTask}
              onDeleteTask={effectiveDeleteTask}
              onDelete={effectiveDeleteTask}
              onStatusChange={canChangeStatus ? onStatusChange : undefined}
              onAddTask={canChangeStatus ? onAddTask : undefined}
              onReview={canChangeStatus ? onReview : undefined}
              onViewProject={onViewProject}
              onEditColumn={canManageStatus ? handleOpenEditColumn : undefined}
              onDeleteColumn={canManageStatus ? handleOpenDeleteColumn : undefined}
              canChangeStatus={canChangeStatus}
              isMinimized={isMinimized}
            />
          );
        })}
      </div>

      {/* Add / Edit Status Modal */}
      {isAddModalOpen && canManageStatus && (
        <AddKanbanStatusModal
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingColumn(null);
          }}
          initialData={editingColumn}
          existingColumns={allColumns}
          onSave={(data) => {
            if (editingColumn) {
              handleEditColumn(editingColumn.id, data);
            } else {
              handleAddColumn(data);
            }
          }}
        />
      )}

      {/* Confirm Delete Status Column Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingColumn)}
        onClose={() => setDeletingColumn(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Status Column"
        message={
          deletingColumnTasksCount > 0
            ? `The "${deletingColumn?.title}" status column currently contains ${deletingColumnTasksCount} task(s). Deleting this column will move these tasks to "${fallbackColumnTitle}". Are you sure you want to delete this status?`
            : `Are you sure you want to permanently delete the "${deletingColumn?.title}" status column?`
        }
        confirmText="Delete Column"
      />
    </div>
  );
};

export default KanbanBoard;

import React from 'react';
import SearchBar from '../common/SearchBar';
import Select from '../common/Select';
import Button from '../common/Button';
import { Plus, LayoutGrid, List, Maximize2, Minimize2 } from '@/icons/pageIcons';

export const TaskFilters = ({
  searchQuery,
  onSearchChange,
  project,
  filterProject,
  onProjectChange,
  projects = [],
  priority,
  filterPriority,
  onPriorityChange,
  status,
  filterStatus,
  onStatusChange,
  viewMode, // 'board' | 'table'
  onViewModeChange,
  onAddTask,
  onCreateTask,
  isMinimized = true,
  onToggleMinimized,
  showMinimizeToggle = false,
  columns = [],
  customColumns = [],
  onAddStatus,
}) => {
  const activeProject = project || filterProject || 'All';
  const activePriority = priority || filterPriority || 'All';
  const activeStatus = status || filterStatus || 'All';
  const handleAdd = onAddTask || onCreateTask;

  const PROJECT_OPTIONS = [
    { label: 'All Projects', value: 'All' },
    ...(projects || []).map((p) => {
      const title = p.title || p.project_title || p.name || 'Untitled Project';
      const val = String(p.id || p.project_id || p.rawId || title);
      return {
        label: title,
        value: val,
      };
    }),
  ];

  const allCols = columns && columns.length > 0 ? columns : customColumns;
  const STATUS_OPTIONS = [
    { label: 'All Statuses', value: 'All' },
    ...(allCols && allCols.length > 0
      ? allCols.map((col) => ({
          label: col.title,
          value: col.id,
        }))
      : [
          { label: 'To Do / Backlog', value: 'todo' },
          { label: 'In Progress', value: 'in_progress' },
          { label: 'Testing', value: 'testing' },
          { label: 'Review', value: 'review' },
          { label: 'Completed', value: 'done' },
        ]),
  ];

  const PRIORITY_OPTIONS = [
    { label: 'All Priorities', value: 'All' },
    { label: 'High', value: 'high' },
    { label: 'Medium', value: 'medium' },
    { label: 'Low', value: 'low' },
  ];

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0 flex-1">
        <SearchBar
          size="sm"
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search by task title..."
          className="w-full sm:w-44 md:w-52 min-w-[130px] shrink-0"
        />
        <div className="w-full sm:w-36 md:w-40 shrink-0">
          <Select
            value={activeProject}
            onChange={(e) => onProjectChange && onProjectChange(e.target.value)}
            options={PROJECT_OPTIONS}
            title="Filter by Project"
            className="rounded-xl py-1.5 text-xs h-9"
          />
        </div>
        <div className="w-full sm:w-28 md:w-32 shrink-0">
          <Select
            value={activePriority}
            onChange={(e) => onPriorityChange && onPriorityChange(e.target.value)}
            options={PRIORITY_OPTIONS}
            className="rounded-xl py-1.5 text-xs h-9"
          />
        </div>
        <div className="w-full sm:w-32 md:w-36 shrink-0">
          <Select
            value={activeStatus}
            onChange={(e) => onStatusChange && onStatusChange(e.target.value)}
            options={STATUS_OPTIONS}
            className="rounded-xl py-1.5 text-xs h-9"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
        {showMinimizeToggle && onToggleMinimized && (
          <button
            type="button"
            onClick={onToggleMinimized}
            className={`inline-flex items-center justify-center h-9 w-9 rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer ${
              isMinimized
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
            }`}
            title={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
          </button>
        )}

        {viewMode === 'board' ? (
          onAddStatus ? (
            <Button variant="primary" size="sm" icon={Plus} onClick={onAddStatus} className="h-9 whitespace-nowrap">
              Add New Status
            </Button>
          ) : null
        ) : (
          handleAdd && (
            <Button variant="primary" size="sm" icon={Plus} onClick={handleAdd} className="h-9 whitespace-nowrap">
              New Task
            </Button>
          )
        )}
      </div>
    </div>
  );
};

export default TaskFilters;

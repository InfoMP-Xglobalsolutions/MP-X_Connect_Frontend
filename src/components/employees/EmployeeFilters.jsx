import React from 'react';
import SearchBar from '../common/SearchBar';
import Select from '../common/Select';
import Button from '../common/Button';
import { Download, Grid, List } from 'lucide-react';
import { DEPARTMENTS } from '../../utils/constants';

export const EmployeeFilters = ({
  searchQuery,
  onSearchChange,
  department,
  onDepartmentChange,
  viewMode, // 'grid' | 'table'
  onViewModeChange,
  onExport,
  onExportPDF,
}) => {
  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
      {/* Search & Dept */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search by name, role, email, office..."
          className="max-w-xs"
        />
        <div className="w-full sm:w-48">
          <Select
            value={department}
            onChange={(e) => onDepartmentChange(e.target.value)}
            options={['All Departments', ...DEPARTMENTS]}
          />
        </div>
      </div>

      {/* View mode toggle & Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 justify-start sm:justify-end">
        {/* Toggle Grid/Table */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => onViewModeChange('table')}
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'table'
                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => onViewModeChange('grid')}
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
            title="Grid View"
          >
            <Grid className="w-4 h-4" />
          </button>
        </div>

        {onExportPDF && (
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={onExportPDF}
            title="Export PDF"
            aria-label="Export PDF"
            className="px-2.5"
          />
        )}
      </div>
    </div>
  );
};

export default EmployeeFilters;

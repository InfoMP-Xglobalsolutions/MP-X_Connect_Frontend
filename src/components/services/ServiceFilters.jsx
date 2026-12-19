import React from 'react';
import SearchBar from '../common/SearchBar';
import Select from '../common/Select';
import Button from '../common/Button';
import { Wrench, Grid, List, Download } from '@/icons/pageIcons';

export const ServiceFilters = ({
  searchQuery,
  onSearchChange,
  categoryFilter = 'All',
  onCategoryFilterChange,
  statusFilter,
  onStatusFilterChange,
  viewMode,
  onViewModeChange,
  onExport,
}) => {
  const SERVICE_CATEGORIES = [
    'All Categories',
    'Software Development',
    'Web Development',
    'Mobile App Development',
    'UI/UX Design & Consulting',
    'Cloud & DevOps Services',
    'Cybersecurity Consulting',
    'Maintenance & Support',
    'IT Consulting',
    'System Integration',
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search services, codes, clients..."
          className="max-w-xs"
        />
        {onCategoryFilterChange && (
          <div className="w-full sm:w-52">
            <Select
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              options={SERVICE_CATEGORIES}
            />
          </div>
        )}
        <div className="w-full sm:w-44">
          <Select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            options={[
              'All Statuses',
              'Active',
              'Inactive',
            ]}
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 justify-end">
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => onViewModeChange('table')}
            title="Table View"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'table'
                ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => onViewModeChange('grid')}
            title="Grid View"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>
        </div>

        {onExport && (
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={onExport}
            title="Export Services"
            aria-label="Export Services"
            className="px-2.5 active:scale-95 transition-all shadow-sm"
          />
        )}
      </div>
    </div>
  );
};

export default ServiceFilters;

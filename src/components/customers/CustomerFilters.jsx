import React from 'react';
import SearchBar from '../common/SearchBar';
import Select from '../common/Select';
import Button from '../common/Button';
import { Download, Grid, List } from '@/icons/pageIcons';

export const CustomerFilters = ({
  searchQuery,
  onSearchChange,
  plan,
  onPlanChange,
  status,
  onStatusChange,
  viewMode,
  onViewModeChange,
  onExport,
}) => {
  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search accounts, contacts, verticals..."
          className="max-w-xs"
        />
        <div className="w-full sm:w-44">
          <Select
            value={plan}
            onChange={(e) => onPlanChange(e.target.value)}
            options={['All Plans', 'Enterprise Tier', 'Professional', 'Starter', 'Custom Enterprise']}
          />
        </div>
        <div className="w-full sm:w-36">
          <Select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            options={[
              { label: 'All Statuses', value: 'All Statuses' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
              { label: 'On Hold', value: 'on_hold' },
              { label: 'Pending', value: 'pending' },
            ]}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 justify-start sm:justify-end">
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => onViewModeChange('table')}
            title="Table View"
            aria-label="Table View"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'table'
                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            title="Grid View"
            aria-label="Grid View"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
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
            title="Export Excel"
            aria-label="Export Excel"
            className="px-2.5 active:scale-95 transition-all shadow-sm"
          />
        )}
      </div>
    </div>
  );
};

export default CustomerFilters;

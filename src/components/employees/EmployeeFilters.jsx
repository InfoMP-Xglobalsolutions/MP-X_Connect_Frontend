import React from 'react';
import SearchBar from '../common/SearchBar';
import Select from '../common/Select';
import Button from '../common/Button';
import { Download } from '@/icons/pageIcons';

export const EmployeeFilters = ({
  searchQuery,
  onSearchChange,
  department,
  onDepartmentChange,
  role,
  onRoleChange,
  position,
  onPositionChange,
  roles = [],
  departments = [],
  positions = [],
  showAttributeFilters = true,
  onExport,
  onExportPDF,
}) => {
  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
      {/* Search and employee attributes */}
      <div className={`grid grid-cols-1 ${showAttributeFilters ? 'sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]' : ''} items-stretch gap-3 flex-1 min-w-0`}>
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search by name, role, email, office..."
          className="w-full"
          size="md"
          inputClassName="h-[38px] rounded-[8px] border-slate-300 shadow-none dark:border-slate-700"
        />
        {showAttributeFilters && <div className="w-full">
          <Select
            aria-label="Filter by role"
            value={role}
            onChange={(e) => onRoleChange(e.target.value)}
            options={['All Roles', ...roles]}
            className="h-[38px] rounded-[8px]"
          />
        </div>}
        {showAttributeFilters && <div className="w-full">
          <Select
            aria-label="Filter by department"
            value={department}
            onChange={(e) => onDepartmentChange(e.target.value)}
            options={['All Departments', ...departments]}
            className="h-[38px] rounded-[8px]"
          />
        </div>}
        {showAttributeFilters && <div className="w-full">
          <Select
            aria-label="Filter by position"
            value={position}
            onChange={(e) => onPositionChange(e.target.value)}
            options={['All Positions', ...positions]}
            className="h-[38px] rounded-[8px]"
          />
        </div>}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 justify-start sm:justify-end">
        {onExportPDF && (
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={onExportPDF}
            title="Export PDF"
            aria-label="Export PDF"
            className="px-2.5 rounded-[8px]"
          />
        )}
      </div>
    </div>
  );
};

export default EmployeeFilters;

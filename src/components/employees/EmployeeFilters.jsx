import React from 'react';
import SearchBar from '../common/SearchBar';
import Select from '../common/Select';
import Button from '../common/Button';
import { Download } from 'lucide-react';
import { DEPARTMENTS } from '../../utils/constants';

export const EmployeeFilters = ({
  searchQuery,
  onSearchChange,
  department,
  onDepartmentChange,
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
            className="px-2.5"
          />
        )}
      </div>
    </div>
  );
};

export default EmployeeFilters;

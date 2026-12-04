import React from 'react';
import SearchBar from '../common/SearchBar';
import Select from '../common/Select';
import DatePicker from '../common/DatePicker';

export const ReportFilters = ({
  searchQuery,
  onSearchChange,
  category,
  onCategoryChange,
  dateRange,
  onDateRangeChange,
}) => {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
      <SearchBar
        value={searchQuery}
        onChange={onSearchChange}
        placeholder="Filter generated reports..."
        className="max-w-xs"
      />

      <div className="flex items-center gap-3">
        <div className="w-44">
          <Select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            options={['All Categories', 'Financial', 'HR & Attendance', 'Projects & Velocity', 'Customer Success']}
          />
        </div>
        <div className="w-36">
          <Select
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value)}
            options={['This Month', 'Last Month', 'Q3 2026', 'This Year']}
          />
        </div>
      </div>
    </div>
  );
};

export default ReportFilters;

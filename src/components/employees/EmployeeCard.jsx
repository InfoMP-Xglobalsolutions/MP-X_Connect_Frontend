import React from 'react';
import { Mail, Phone, MapPin, MoreVertical, Edit2, Eye, Key, Calendar } from '@/icons/pageIcons';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import Dropdown from '../common/Dropdown';
import { getEmploymentStatusBadgeClass } from '../../utils/employmentStatusStyles';

export const EmployeeCard = ({ employee, onView, onEdit, onCredentials }) => {
  const statusLower = String(employee.status || 'Active').trim().toLowerCase();
  const isRelieved = ['relieved', 'inactive', 'terminated', 'resigned'].includes(statusLower);
  const isActive = statusLower === 'active';
  const displayStatus = statusLower === 'inactive' ? 'Relieved' : (employee.status || 'Active');

  const dropdownItems = [
    { label: 'View Profile', icon: Eye, onClick: () => onView(employee) },
    { label: 'Portal Credentials', icon: Key, onClick: () => onCredentials && onCredentials(employee) },
    { label: 'Edit Details', icon: Edit2, onClick: () => onEdit(employee) },
  ];

  return (
    <div
      className={`rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200 relative group flex flex-col justify-between border ${
        isRelieved
          ? 'bg-slate-50/80 dark:bg-slate-900/70 border-rose-200/80 dark:border-rose-900/50 opacity-85'
          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800/80'
      }`}
    >
      <div>
        {/* Header with avatar & options */}
        <div className="flex items-start justify-between">
          <Avatar src={employee.avatar} name={employee.name} size="lg" status={isRelieved ? undefined : 'online'} />
          <div className="flex items-center gap-1.5">
            <Badge
              variant={isRelieved ? 'danger' : isActive ? 'success' : 'neutral'}
              size="sm"
              className={getEmploymentStatusBadgeClass(displayStatus)}
            >
              {displayStatus}
            </Badge>
            <Dropdown
              trigger={
                <button className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <MoreVertical className="w-4 h-4" />
                </button>
              }
              items={dropdownItems}
            />
          </div>
        </div>

        {/* Info */}
        <div className="mt-4 space-y-1">
          <h4
            onClick={() => onView(employee)}
            className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 cursor-pointer transition-colors"
          >
            {employee.name}
          </h4>
          <p className="text-xs text-primary-600 dark:text-primary-400 font-medium">{employee.role}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{employee.department}</p>
          {employee.position && <p className="text-xs text-slate-500 dark:text-slate-400">{employee.position}</p>}
        </div>

        {/* Contact info */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/60 space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 truncate">
            <Mail className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{employee.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span>{employee.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="min-w-0">{[employee.location, employee.country].filter(Boolean).join(', ') || '—'}</span>
          </div>
        </div>

        {/* Leave Dates Info */}
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
            <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Leave Dates:</span>
          </span>
          {employee.leaveDates && employee.leaveDates.length > 0 ? (
            <span
              className="px-2 py-0.5 rounded-md font-bold text-[11px] bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200/70 truncate max-w-[150px]"
              title={employee.leaveDates.join(', ')}
            >
              {employee.leaveSummary || `${employee.leaveDates.length} days`}
            </span>
          ) : (
            <span className="text-slate-400 font-medium text-[11px]">None</span>
          )}
        </div>
      </div>

      {/* Footer Metrics & Credential Button */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => onCredentials && onCredentials(employee)}
          className="text-primary-600 dark:text-cyan-400 font-bold hover:underline flex items-center gap-1"
        >
          <Key className="w-3.5 h-3.5" /> Portal Key
        </button>
        <Badge variant="primary" size="sm">
          {employee.role || 'Employee'}
        </Badge>
      </div>
    </div>
  );
};

export default EmployeeCard;

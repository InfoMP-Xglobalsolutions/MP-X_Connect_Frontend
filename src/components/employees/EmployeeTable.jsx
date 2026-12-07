import React from 'react';
import { useSelector } from 'react-redux';
import { Edit2, Trash2, Key } from 'lucide-react';
import Avatar from '../common/Avatar';
import { formatCurrency } from '../../utils/formatCurrency';

export const EmployeeTable = ({
  employees = [],
  onView,
  onEdit,
  onDelete,
  onCredentials,
}) => {
  const currency = useSelector((state) => state.user.preferences.currency);

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
          <tr>
            <th className="py-3.5 px-4">Employee</th>
            <th className="py-3.5 px-4">Department & Role</th>
            <th className="py-3.5 px-4">Location</th>
            <th className="py-3.5 px-4">Annual LPA</th>
            <th className="py-3.5 px-4">Status</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {employees.map((emp) => {
            const statusLower = String(emp.status || 'Active').trim().toLowerCase();
            const isRelieved = ['relieved', 'inactive', 'terminated', 'resigned'].includes(statusLower);
            const isActive = statusLower === 'active';

            return (
              <tr
                key={emp.id}
                onClick={() => onView && onView(emp)}
                className={`transition-colors group cursor-pointer ${
                  isRelieved
                    ? 'bg-rose-50/30 dark:bg-rose-950/10 hover:bg-rose-50/60 dark:hover:bg-rose-950/20 opacity-85'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                }`}
              >
                {/* Employee info */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <Avatar src={emp.avatar} name={emp.name} size="sm" />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors block">
                        {emp.name}
                      </span>
                      <span className="text-[11px] text-slate-400">{emp.email}</span>
                    </div>
                  </div>
                </td>

                {/* Department & Role */}
                <td className="py-3.5 px-4">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">{emp.role}</span>
                  <span className="text-[11px] text-slate-400">{emp.department}</span>
                </td>

                {/* Location */}
                <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                  {emp.location}
                </td>

                {/* Salary / LPA */}
                <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                  {emp.salary !== undefined && emp.salary !== null && emp.salary !== '' && !isNaN(emp.salary)
                    ? `${emp.salary} LPA`
                    : 'N/A'}
                </td>

                {/* Status */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span
                    className={`font-semibold text-xs capitalize ${
                      isRelieved
                        ? 'text-rose-600 dark:text-rose-400'
                        : isActive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {isRelieved ? 'Relieved' : (emp.status || 'Active')}
                  </span>
                </td>

                {/* Direct Action Icons without scrolling dropdown */}
                <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCredentials && onCredentials(emp);
                      }}
                      title="Portal Login Credentials"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 dark:hover:text-cyan-400 hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Key className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit && onEdit(emp);
                      }}
                      title="Edit Member"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete && onDelete(emp.id);
                      }}
                      title="Delete Record"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default EmployeeTable;

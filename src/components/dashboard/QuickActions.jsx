import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { UserPlus, PlusCircle, CheckSquare, IndianRupee, PackagePlus, FileText } from '@/icons/pageIcons';

export const QuickActions = () => {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN' || userRole === 'SUPERADMIN';

  const allActions = [
    { label: 'Add Employee', icon: UserPlus, color: 'text-blue-500 bg-blue-500/10 hover:bg-blue-500/20', path: '/employees/add', adminOnly: true },
    { label: 'Create Project', icon: PlusCircle, color: 'text-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20', path: '/projects/create', adminOnly: true },
    { label: 'New Task', icon: CheckSquare, color: 'text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20', path: '/tasks' },
    { label: 'Record Transaction', icon: IndianRupee, color: 'text-amber-500 bg-amber-500/10 hover:bg-amber-500/20', path: '/finance' },
    { label: 'Add Product', icon: PackagePlus, color: 'text-cyan-500 bg-cyan-500/10 hover:bg-cyan-500/20', path: '/products/add', adminOnly: true },
    { label: 'Generate Report', icon: FileText, color: 'text-purple-500 bg-purple-500/10 hover:bg-purple-500/20', path: '/reports' },
  ];

  const actions = allActions.filter((act) => !act.adminOnly || isAdmin);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">Quick Shortcuts</h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {actions.map((act, idx) => {
          const Icon = act.icon;
          return (
            <button
              key={idx}
              onClick={() => navigate(act.path)}
              className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-200 group text-center space-y-2"
            >
              <div className={`p-2.5 rounded-xl transition-transform group-hover:scale-110 ${act.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400">
                {act.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default QuickActions;

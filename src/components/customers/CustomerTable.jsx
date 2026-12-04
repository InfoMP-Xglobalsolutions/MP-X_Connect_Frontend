import React from 'react';
import { Eye, Edit2, Trash2, Building2 } from 'lucide-react';
import Badge from '../common/Badge';
import { formatCurrency } from '../../utils/formatCurrency';

export const CustomerTable = ({ customers = [], onView, onEdit, onDelete }) => {
  const hasActions = Boolean(onView || onEdit || onDelete);

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
          <tr>
            <th className="py-3.5 px-4">Client Organization</th>
            <th className="py-3.5 px-4">Primary Contact</th>
            <th className="py-3.5 px-4">Subscription Plan</th>
            <th className="py-3.5 px-4">Status</th>
            <th className="py-3.5 px-4">Monthly MRR</th>
            <th className="py-3.5 px-4">Lifetime Spend</th>
            {hasActions && <th className="py-3.5 px-4 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {customers.map((cust) => {
            return (
              <tr
                key={cust.id}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
              >
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      {onView ? (
                        <span
                          onClick={() => onView(cust)}
                          className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 cursor-pointer block"
                        >
                          {cust.name}
                        </span>
                      ) : (
                        <span className="font-bold text-slate-900 dark:text-slate-100 block">
                          {cust.name}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">{cust.industry}</span>
                    </div>
                  </div>
                </td>

                <td className="py-3.5 px-4">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">{cust.contactPerson}</span>
                  <span className="text-[11px] text-slate-400">{cust.email}</span>
                </td>

                <td className="py-3.5 px-4">
                  <Badge variant={cust.plan === 'Enterprise Tier' ? 'primary' : 'neutral'} size="sm">
                    {cust.plan}
                  </Badge>
                </td>

                <td className="py-3.5 px-4">
                  <Badge
                    variant={
                      cust.status === 'active'
                        ? 'success'
                        : cust.status === 'pending'
                        ? 'warning'
                        : 'neutral'
                    }
                    size="sm"
                    dot
                  >
                    {cust.status}
                  </Badge>
                </td>

                <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                  {formatCurrency(cust.mrr)}
                </td>

                <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                  {formatCurrency(cust.spent)}
                </td>

                {hasActions && (
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      {onView && (
                        <button
                          type="button"
                          onClick={() => onView(cust)}
                          title="View Client Profile"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 dark:hover:text-cyan-400 hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(cust)}
                          title="Edit Client"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(cust.id)}
                          title="Delete Client"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default CustomerTable;

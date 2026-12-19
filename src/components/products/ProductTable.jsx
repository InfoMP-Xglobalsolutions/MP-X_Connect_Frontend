import React from 'react';
import { Eye, Edit2, Trash2, Box, Building2 } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import { formatCurrency } from '../../utils/formatCurrency';

export const ProductTable = ({ products = [], onView, onEdit, onDelete, pagination }) => {
  const getStatusBadgeVariant = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'active') return 'success';
    if (s === 'inactive') return 'neutral';
    return 'default';
  };

  return (
    <div className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
          <tr>
            <th className="py-3.5 px-4">Product Name</th>
            <th className="py-3.5 px-4">Code</th>
            <th className="py-3.5 px-4">Client</th>
            <th className="py-3.5 px-4">Category</th>
            <th className="py-3.5 px-4">Value</th>
            <th className="py-3.5 px-4">Status</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {products.map((prod) => {
            const itemCode = prod.code || prod.sku || '-';
            const itemValue = prod.value !== undefined ? prod.value : prod.price;

            return (
              <tr key={prod.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group">
                {/* Name */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold shrink-0 bg-primary-500/10 text-primary-600 dark:text-primary-400">
                      <Box className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span
                        onClick={() => onView(prod)}
                        className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 cursor-pointer block truncate max-w-xs"
                        title={prod.name}
                      >
                        {prod.name}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Code */}
                <td className="py-3.5 px-4">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
                    {itemCode}
                  </span>
                </td>

                {/* Client */}
                <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                  <div className="flex items-center gap-1.5 truncate max-w-[180px]" title={prod.client}>
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{prod.client || '-'}</span>
                  </div>
                </td>

                {/* Category */}
                <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-medium">
                  {prod.category}
                </td>

                {/* Value */}
                <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(itemValue)}
                </td>

                {/* Status */}
                <td className="py-3.5 px-4">
                  <Badge
                    variant={getStatusBadgeVariant(prod.status)}
                    size="sm"
                    dot
                  >
                    {prod.status === 'Inactive' ? 'Inactive' : 'Active'}
                  </Badge>
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onView(prod)}
                      title="View Details"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 dark:hover:text-cyan-400 hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(prod)}
                      title="Edit"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(prod.id)}
                      title="Delete"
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
      {pagination}
    </div>
  );
};

export default ProductTable;

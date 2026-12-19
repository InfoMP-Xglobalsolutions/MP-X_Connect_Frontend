import React from 'react';
import { Plus, Minus, AlertTriangle, CheckCircle2 } from '@/icons/pageIcons';
import Badge from '../common/Badge';

export const InventoryTable = ({ products = [], onAdjustStock }) => {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
          <tr>
            <th className="py-3.5 px-4">Product / SKU</th>
            <th className="py-3.5 px-4">Threshold</th>
            <th className="py-3.5 px-4">Stock Level</th>
            <th className="py-3.5 px-4">Status</th>
            <th className="py-3.5 px-4 text-right">Quick Restock / Adjust</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {products.map((prod) => (
            <tr key={prod.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
              <td className="py-3.5 px-4">
                <span className="font-bold text-slate-900 dark:text-slate-100 block">{prod.name}</span>
                <span className="text-[10px] text-slate-400 font-mono">{prod.sku}</span>
              </td>

              <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                Min {prod.lowStockThreshold} units
              </td>

              <td className="py-3.5 px-4">
                <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                  {prod.stock}
                </span>{' '}
                <span className="text-slate-400">units</span>
              </td>

              <td className="py-3.5 px-4">
                <Badge
                  variant={
                    prod.status === 'in_stock'
                      ? 'success'
                      : prod.status === 'low_stock'
                      ? 'warning'
                      : 'danger'
                  }
                  size="sm"
                  dot
                >
                  {prod.status.replace('_', ' ')}
                </Badge>
              </td>

              <td className="py-3.5 px-4 text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    onClick={() => onAdjustStock && onAdjustStock(prod.id, -1)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                    title="Deduct 1"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onAdjustStock && onAdjustStock(prod.id, 1)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                    title="Add 1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onAdjustStock && onAdjustStock(prod.id, 10)}
                    className="px-2 py-1 rounded-lg bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 text-primary-600 dark:text-primary-400 font-bold hover:bg-primary-100 transition-colors"
                    title="Restock +10"
                  >
                    +10
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default InventoryTable;

import React from 'react';
import { PackageCheck, AlertCircle, AlertTriangle } from '@/icons/pageIcons';

export const StockStatus = ({ products = [] }) => {
  const inStockCount = products.filter(p => p.status === 'in_stock').length;
  const lowStockCount = products.filter(p => p.status === 'low_stock').length;
  const outOfStockCount = products.filter(p => p.status === 'out_of_stock').length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
          <PackageCheck className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold block">Adequate Inventory</span>
          <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">{inStockCount} SKUs</span>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold block">Low Stock Alert</span>
          <span className="text-xl font-extrabold text-amber-700 dark:text-amber-300">{lowStockCount} SKUs</span>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-600 dark:text-rose-400">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold block">Out of Stock</span>
          <span className="text-xl font-extrabold text-rose-700 dark:text-rose-300">{outOfStockCount} SKUs</span>
        </div>
      </div>
    </div>
  );
};

export default StockStatus;

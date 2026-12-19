import React from 'react';
import { NavLink } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, ArrowRight } from '@/icons/pageIcons';
import { formatCurrency } from '../../utils/formatCurrency';
import Badge from '../common/Badge';

export const RecentTransactions = ({ transactions = [] }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm h-full flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Recent Transactions</h2>
        </div>
        <NavLink
          to="/finance/transactions"
          aria-label="View all transactions"
          className="text-xs font-semibold text-primary-700 dark:text-primary-400 hover:underline flex items-center gap-1 py-1"
        >
          View all <span className="sr-only">transactions</span> <ArrowRight className="w-3.5 h-3.5" />
        </NavLink>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/60 flex-1 flex flex-col justify-center">
        {transactions.length > 0 ? (
          transactions.slice(0, 4).map((txn) => {
            const isIncome = txn.type === 'income';
            return (
              <div key={txn.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0 flex items-center justify-center">
                    {isIncome ? (
                      <ArrowDownLeft className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5 text-rose-700 dark:text-rose-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {txn.description}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">{txn.date} • {txn.category}</p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className={`text-xs font-bold ${isIncome ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                    {isIncome ? '+' : '-'}{formatCurrency(txn.amount)}
                  </p>
                  <Badge variant={txn.status === 'paid' ? 'success' : 'warning'} size="sm">
                    {txn.status}
                  </Badge>
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-400 text-center py-6">No general ledger transactions posted yet.</p>
        )}
      </div>
    </div>
  );
};

export default RecentTransactions;

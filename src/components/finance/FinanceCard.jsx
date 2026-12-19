import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from '@/icons/pageIcons';
import { formatCurrency } from '../../utils/formatCurrency';

export const FinanceCard = ({
  title,
  amount,
  change,
  isPositive,
  icon: Icon,
  variant = 'primary', // primary | emerald | rose | cyan
}) => {
  const styles = {
    primary: {
      card: 'border-primary-500/20 hover:border-primary-500/50 hover:shadow-primary-500/10 from-primary-500/5 to-transparent',
      bar: 'from-primary-500 to-indigo-500',
      iconBg: 'bg-primary-500/10 text-primary-600 dark:text-primary-400 group-hover:bg-primary-500 group-hover:text-white',
      badge: 'text-primary-600 dark:text-primary-400',
    },
    emerald: {
      card: 'border-emerald-500/20 hover:border-emerald-500/50 hover:shadow-emerald-500/10 from-emerald-500/5 to-transparent',
      bar: 'from-emerald-500 to-teal-500',
      iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white',
      badge: 'text-emerald-600 dark:text-emerald-400',
    },
    rose: {
      card: 'border-rose-500/20 hover:border-rose-500/50 hover:shadow-rose-500/10 from-rose-500/5 to-transparent',
      bar: 'from-rose-500 to-pink-500',
      iconBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 group-hover:bg-rose-500 group-hover:text-white',
      badge: 'text-rose-600 dark:text-rose-400',
    },
    cyan: {
      card: 'border-cyan-500/20 hover:border-cyan-500/50 hover:shadow-cyan-500/10 from-cyan-500/5 to-transparent',
      bar: 'from-cyan-500 to-sky-500',
      iconBg: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 group-hover:bg-cyan-500 group-hover:text-white',
      badge: 'text-cyan-600 dark:text-cyan-400',
    },
  };

  const currentStyle = styles[variant] || styles.primary;
  const hasChange = change !== undefined && change !== null && !isNaN(Number(change));
  const numericChange = hasChange ? Number(change) : null;
  const positive = isPositive !== undefined ? isPositive : (numericChange !== null ? numericChange >= 0 : true);

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border p-5 shadow-sm hover:shadow-md transition-all duration-300 ease-out hover:-translate-y-1 cursor-pointer bg-gradient-to-br ${currentStyle.card}`}
    >
      {/* Top accent line that glows on hover */}
      <div
        className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${currentStyle.bar} opacity-60 group-hover:opacity-100 transition-opacity duration-300`}
      />

      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors">
          {title}
        </span>
        {Icon && (
          <div
            className={`p-2.5 rounded-xl transition-all duration-300 transform group-hover:scale-105 shadow-sm ${currentStyle.iconBg}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <h3 className="text-2xl sm:text-3xl font-medium text-slate-900 dark:text-slate-100 tracking-tight transition-transform duration-300 group-hover:translate-x-0.5 mt-2">
        {formatCurrency(amount || 0)}
      </h3>

      {hasChange ? (
        <div className="flex items-center gap-1.5 text-xs transition-transform duration-300 group-hover:translate-x-0.5 mt-1">
          <span
            className={`inline-flex items-center font-bold ${
              positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {numericChange > 0 ? (
              <ArrowUpRight className="w-3.5 h-3.5" />
            ) : numericChange < 0 ? (
              <ArrowDownRight className="w-3.5 h-3.5" />
            ) : (
              <Minus className="w-3.5 h-3.5" />
            )}
            {numericChange > 0 ? `+${numericChange.toFixed(1)}%` : `${numericChange.toFixed(1)}%`}
          </span>
          <span className="text-slate-400 dark:text-slate-500">vs previous period</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 mt-1">
          <span>Real-time DB balance</span>
        </div>
      )}
    </div>
  );
};

export default FinanceCard;

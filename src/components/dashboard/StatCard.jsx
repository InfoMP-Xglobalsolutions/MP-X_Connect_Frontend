import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export const StatCard = ({
  title,
  value,
  change,
  isPositive = true,
  changePeriod = 'vs last month',
  icon: Icon,
  color = 'primary', // primary | emerald | amber | cyan | purple | rose
  className = '',
}) => {
  const stylesMap = {
    primary: {
      bg: 'bg-blue-300 dark:bg-blue-900/60 hover:bg-blue-300/90 dark:hover:bg-blue-900/70',
      iconColor: 'text-blue-900 dark:text-blue-100',
    },
    emerald: {
      bg: 'bg-emerald-300 dark:bg-emerald-900/60 hover:bg-emerald-300/90 dark:hover:bg-emerald-900/70',
      iconColor: 'text-emerald-900 dark:text-emerald-100',
    },
    amber: {
      bg: 'bg-amber-300 dark:bg-amber-900/60 hover:bg-amber-300/90 dark:hover:bg-amber-900/70',
      iconColor: 'text-amber-900 dark:text-amber-100',
    },
    cyan: {
      bg: 'bg-cyan-300 dark:bg-cyan-900/60 hover:bg-cyan-300/90 dark:hover:bg-cyan-900/70',
      iconColor: 'text-cyan-900 dark:text-cyan-100',
    },
    purple: {
      bg: 'bg-purple-300 dark:bg-purple-900/60 hover:bg-purple-300/90 dark:hover:bg-purple-900/70',
      iconColor: 'text-purple-900 dark:text-purple-100',
    },
    rose: {
      bg: 'bg-rose-300 dark:bg-rose-900/60 hover:bg-rose-300/90 dark:hover:bg-rose-900/70',
      iconColor: 'text-rose-900 dark:text-rose-100',
    },
  };

  const currentStyle = stylesMap[color] || stylesMap.primary;

  const renderFormattedValue = (val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      const spaceIdx = trimmed.indexOf(' ');
      if (spaceIdx > 0) {
        const numPart = trimmed.substring(0, spaceIdx);
        const unitPart = trimmed.substring(spaceIdx + 1);
        if (!isNaN(numPart)) {
          return (
            <span className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                {numPart}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                {unitPart}
              </span>
            </span>
          );
        }
      }
    }
    return (
      <span className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
        {val}
      </span>
    );
  };

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-none p-4 sm:p-4.5 xl:p-5 shadow-xs hover:shadow-md transition-transform duration-300 ease-out hover:-translate-y-1 cursor-pointer',
        currentStyle.bg,
        className
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="space-y-1 flex-1 min-w-0">
          <p
            className="text-[10.5px] sm:text-[11px] xl:text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide leading-tight whitespace-normal break-words"
            title={title}
          >
            {title}
          </p>
          <div className="mt-1">
            {renderFormattedValue(value)}
          </div>
        </div>

        {Icon && (
          <div className="shrink-0 transition-transform duration-300 transform group-hover:scale-110 mt-0.5">
            <Icon className={cn('w-5 h-5 xl:w-6 xl:h-6', currentStyle.iconColor)} />
          </div>
        )}
      </div>

      {change !== undefined && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-bold px-2 py-0.5 rounded-none shadow-xs',
              isPositive
                ? 'bg-white text-emerald-800 dark:bg-slate-900 dark:text-emerald-300'
                : 'bg-white text-rose-800 dark:bg-slate-900 dark:text-rose-300'
            )}
          >
            {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {change}%
          </span>
          {changePeriod && (
            <span className="text-slate-800 dark:text-slate-200 font-medium text-[10.5px] sm:text-[11px]">
              {changePeriod}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default StatCard;

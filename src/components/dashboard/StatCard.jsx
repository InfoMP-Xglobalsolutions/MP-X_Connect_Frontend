import React from 'react';
import { ArrowUpRight, ArrowDownRight } from '@/icons/pageIcons';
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
  onClick,
}) => {
  const stylesMap = {
    primary: {
      card: 'bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 border-blue-500/60 hover:border-blue-400/80 hover:shadow-blue-600/30 dark:from-blue-800 dark:via-blue-900 dark:to-indigo-950 dark:border-blue-700/80',
      dot: 'bg-blue-200',
      title: 'text-blue-100',
      iconBox: 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs',
      watermark: 'text-white/[0.10]',
    },
    emerald: {
      card: 'bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-900 border-emerald-500/60 hover:border-emerald-400/80 hover:shadow-emerald-600/30 dark:from-emerald-800 dark:via-teal-900 dark:to-emerald-950 dark:border-emerald-700/80',
      dot: 'bg-emerald-200',
      title: 'text-emerald-100',
      iconBox: 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs',
      watermark: 'text-white/[0.10]',
    },
    amber: {
      card: 'bg-gradient-to-br from-amber-600 via-orange-700 to-amber-900 border-amber-500/60 hover:border-amber-400/80 hover:shadow-amber-600/30 dark:from-amber-800 dark:via-orange-900 dark:to-amber-950 dark:border-amber-700/80',
      dot: 'bg-amber-200',
      title: 'text-amber-100',
      iconBox: 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs',
      watermark: 'text-white/[0.10]',
    },
    cyan: {
      card: 'bg-gradient-to-br from-cyan-600 via-sky-700 to-cyan-900 border-cyan-500/60 hover:border-cyan-400/80 hover:shadow-cyan-600/30 dark:from-cyan-800 dark:via-sky-900 dark:to-cyan-950 dark:border-cyan-700/80',
      dot: 'bg-cyan-200',
      title: 'text-cyan-100',
      iconBox: 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs',
      watermark: 'text-white/[0.10]',
    },
    purple: {
      card: 'bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-900 border-purple-500/60 hover:border-purple-400/80 hover:shadow-purple-600/30 dark:from-purple-800 dark:via-purple-900 dark:to-indigo-950 dark:border-purple-700/80',
      dot: 'bg-purple-200',
      title: 'text-purple-100',
      iconBox: 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs',
      watermark: 'text-white/[0.10]',
    },
    rose: {
      card: 'bg-gradient-to-br from-rose-600 via-rose-700 to-pink-900 border-rose-500/60 hover:border-rose-400/80 hover:shadow-rose-600/30 dark:from-rose-800 dark:via-rose-900 dark:to-pink-950 dark:border-rose-700/80',
      dot: 'bg-rose-200',
      title: 'text-rose-100',
      iconBox: 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs',
      watermark: 'text-white/[0.10]',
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
              <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white tabular-nums leading-none">
                {numPart}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-white/80">
                {unitPart}
              </span>
            </span>
          );
        }
      }
    }
    return (
      <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white tabular-nums leading-none">
        {val}
      </span>
    );
  };

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      } : undefined}
      className={cn(
        'group relative overflow-hidden rounded-[12px] border p-4 sm:p-5 shadow-xs hover:shadow-lg transition-all duration-300 ease-out hover:-translate-y-0.5 cursor-pointer',
        currentStyle.card,
        className
      )}
    >
      {/* Large subtle watermark icon */}
      {Icon && (
        <Icon
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -bottom-3 -right-2 w-24 h-24 -rotate-12 transition-transform duration-500 ease-out group-hover:rotate-0 group-hover:scale-110',
            currentStyle.watermark
          )}
        />
      )}

      {/* Top row: title + icon pill */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <p
          className={cn(
            'text-[11px] font-bold uppercase tracking-wider leading-tight truncate min-w-0',
            currentStyle.title
          )}
          title={title}
        >
          {title}
        </p>

        {Icon && (
          <div
            className={cn(
              'w-9 h-9 rounded-[10px] shrink-0 flex items-center justify-center shadow-xs transition-transform duration-300 ease-out group-hover:scale-105',
              currentStyle.iconBox
            )}
          >
            <Icon className="w-[18px] h-[18px]" />
          </div>
        )}
      </div>

      {/* Main bold metric */}
      <div className="relative z-10 mt-3">
        {renderFormattedValue(value)}
      </div>

      {/* Bottom pill trend badge */}
      {change !== undefined && (
        <div className="relative z-10 mt-3.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-semibold px-2.5 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/75 backdrop-blur-xs shadow-2xs ring-1',
              isPositive
                ? 'text-emerald-700 ring-emerald-500/20 dark:text-emerald-400 dark:ring-emerald-400/25'
                : 'text-rose-700 ring-rose-500/20 dark:text-rose-400 dark:ring-rose-400/25'
            )}
          >
            {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {change}%
          </span>
          {changePeriod && (
            <span className="text-white/80 font-medium">
              {changePeriod}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default StatCard;

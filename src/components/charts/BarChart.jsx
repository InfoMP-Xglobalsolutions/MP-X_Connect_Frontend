import React from 'react';
import {
  BarChart as RechartsBar,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts';

const CustomTooltip = ({ active, payload, label, isCurrency }) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-700/80 p-3 shadow-xl space-y-2 min-w-[170px]">
      <p className="text-xs font-bold text-slate-300 border-b border-slate-700/60 pb-1.5">
        {payload[0]?.payload?.fullLabel || payload[0]?.payload?.department || label}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const val = Number(entry.value) || 0;
          const isProfit = entry.dataKey === 'profit' || (entry.name && entry.name.toLowerCase().includes('profit'));
          const isExpense = entry.dataKey === 'expenses' || (entry.name && entry.name.toLowerCase().includes('expense'));
          const isRevenue = entry.dataKey === 'revenue' || (entry.name && entry.name.toLowerCase().includes('revenue'));
          const isCount = entry.dataKey === 'count' || (entry.name && entry.name.toLowerCase().includes('employee'));

          // Colors
          let textColor = 'text-slate-100';
          let dotColor = entry.color || '#6366f1';

          if (isProfit) {
            textColor = 'text-emerald-400';
            dotColor = '#10b981';
          } else if (isExpense) {
            textColor = 'text-rose-400';
            dotColor = '#f43f5e';
          } else if (isRevenue) {
            textColor = 'text-indigo-400';
            dotColor = '#6366f1';
          } else if (isCount) {
            textColor = 'text-cyan-400';
            dotColor = '#06b6d4';
          }

          // Format value
          let formattedVal;
          if (isCurrency) {
            formattedVal = val < 0
              ? `-₹${Math.abs(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
          } else if (isCount) {
            formattedVal = `${val} ${val === 1 ? 'Employee' : 'Employees'}`;
          } else {
            formattedVal = Number.isInteger(val) ? val.toLocaleString('en-US') : val.toFixed(1);
          }

        return (
        <div key={idx} className="flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
            <span className={`font-semibold ${textColor}`}>{entry.name}</span>
          </div>
          <span className={`font-extrabold ${textColor}`}>
            {formattedVal}
          </span>
        </div>
        );
        })}
      </div>
    </div>
  );
};

export const BarChart = ({
  data = [],
  bars = [{ key: 'value', color: '#6366f1', name: 'Value' }],
  xAxisKey = 'name',
  height = 300,
  showGrid = true,
  barSize = 14,
  isCurrency = undefined,
}) => {
  if (!data || data.length === 0) {
    return (
      <div
        style={{ width: '100%', height }}
        className="flex flex-col items-center justify-center text-slate-600 dark:text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl"
      >
        <p>No data recorded yet</p>
      </div>
    );
  }

  const isFinancial = isCurrency !== undefined
    ? isCurrency
    : bars.some(b => ['profit', 'expenses', 'revenue', 'amount', 'spent', 'budget'].includes(b.key));

  const hasNegativeValues = data.some(d => bars.some(b => Number(d[b.key]) < 0));

  // Pre-configured elegant gradients
  const gradientPresets = {
    '#10b981': { from: '#34d399', to: '#059669' }, // Emerald
    '#f43f5e': { from: '#fb7185', to: '#e11d48' }, // Rose / Light Red
    '#6366f1': { from: '#818cf8', to: '#4f46e5' }, // Indigo
    '#06b6d4': { from: '#38bdf8', to: '#0284c7' }, // Cyan
    '#f59e0b': { from: '#fbbf24', to: '#d97706' }, // Amber
    '#8b5cf6': { from: '#a78bfa', to: '#7c3aed' }, // Purple
  };

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <RechartsBar
          data={data}
          barGap={6}
          barCategoryGap="22%"
          margin={{ top: 12, right: 12, left: isFinancial ? -5 : 0, bottom: 0 }}
        >
          <defs>
            {bars.map((bar, idx) => {
              const preset = gradientPresets[bar.color] || {
                from: bar.gradientFrom || bar.color || '#6366f1',
                to: bar.gradientTo || bar.color || '#4f46e5',
              };
              return (
                <linearGradient key={idx} id={`bar-gradient-${idx}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={preset.from} stopOpacity={0.95} />
                  <stop offset="100%" stopColor={preset.to} stopOpacity={0.95} />
                </linearGradient>
              );
            })}
          </defs>

          {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.12} vertical={false} />}

          {hasNegativeValues && (
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" opacity={0.3} />
          )}

          <XAxis
            dataKey={xAxisKey}
            tickLine={false}
            axisLine={{ stroke: '#94a3b8', opacity: 0.2 }}
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
            dy={4}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            domain={isFinancial ? ['auto', 'auto'] : [0, 'auto']}
            tickFormatter={(val) => {
              if (!isFinancial) {
                return Number.isInteger(val) ? val : '';
              }
              if (Math.abs(val) >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
              if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
              if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
              return `₹${val}`;
            }}
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
            dx={-4}
          />
          <Tooltip
            cursor={{ fill: 'rgba(99, 102, 241, 0.05)', radius: 8 }}
            content={<CustomTooltip isCurrency={isFinancial} />}
          />
          <Legend
            wrapperStyle={{ fontSize: '11px', paddingTop: '12px', fontWeight: 600 }}
            iconType="circle"
          />
          {bars.map((bar, idx) => (
            <Bar
              key={idx}
              dataKey={bar.key}
              name={bar.name || bar.key}
              fill={`url(#bar-gradient-${idx})`}
              barSize={barSize}
              radius={[6, 6, 2, 2]}
              isAnimationActive={false}
            />
          ))}
        </RechartsBar>
      </ResponsiveContainer>
    </div>
  );
};

export default BarChart;

import React from 'react';
import {
  AreaChart as RechartsArea,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-700/80 p-3 shadow-xl space-y-2 min-w-[180px]">
      <p className="text-xs font-bold text-slate-300 border-b border-slate-700/60 pb-1.5">
        {payload[0]?.payload?.fullLabel || label}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const val = Number(entry.value) || 0;
          const isProfit = entry.dataKey === 'profit' || (entry.name && entry.name.toLowerCase().includes('profit'));
          const isExpense = entry.dataKey === 'expenses' || (entry.name && entry.name.toLowerCase().includes('expense'));
          const isRevenue = entry.dataKey === 'revenue' || (entry.name && entry.name.toLowerCase().includes('revenue'));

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
          }

          // Format value with sign
          const formattedVal = val < 0
            ? `-₹${Math.abs(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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

export const AreaChart = ({
  data = [],
  areas = [{ key: 'value', color: '#6366f1', name: 'Value' }],
  xAxisKey = 'name',
  height = 300,
  showGrid = true,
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

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <RechartsArea data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            {areas.map((area, idx) => (
              <linearGradient key={idx} id={`gradient-${idx}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={area.color || '#6366f1'} stopOpacity={0.4} />
                <stop offset="95%" stopColor={area.color || '#6366f1'} stopOpacity={0.0} />
              </linearGradient>
            ))}
          </defs>
          {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.15} />}
          <XAxis
            dataKey={xAxisKey}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#64748b', fontSize: 11 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => {
              if (Math.abs(val) >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
              if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
              if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
              return `₹${val}`;
            }}
            tick={{ fill: '#64748b', fontSize: 11 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
          {areas.map((area, idx) => (
            <Area
              key={idx}
              type="monotone"
              dataKey={area.key}
              name={area.name || area.key}
              stroke={area.color || '#6366f1'}
              strokeWidth={3}
              fillOpacity={1}
              fill={`url(#gradient-${idx})`}
              isAnimationActive={false}
            />
          ))}
        </RechartsArea>
      </ResponsiveContainer>
    </div>
  );
};

export default AreaChart;

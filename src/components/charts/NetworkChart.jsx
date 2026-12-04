import React from 'react';

export const NetworkChart = ({ data = [], height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div
        style={{ width: '100%', height }}
        className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl"
      >
        <p>No data recorded yet</p>
      </div>
    );
  }

  // Create a simple network visualization using SVG
  const width = 600;
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = Math.min(width, height) / 2 - 40;

  // Generate node positions in a circular layout
  const nodes = data.map((item, index) => {
    const angle = (index / data.length) * 2 * Math.PI - Math.PI / 2;
    const radius = 40 + (item.budget / Math.max(...data.map(d => d.budget))) * (maxRadius - 40);
    return {
      ...item,
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
      size: 20 + (item.budget / Math.max(...data.map(d => d.budget))) * 30,
    };
  });

  // Generate connections between nodes
  const connections = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < maxRadius * 1.5) {
        connections.push({
          from: nodes[i],
          to: nodes[j],
          opacity: 1 - distance / (maxRadius * 1.5),
        });
      }
    }
  }

  return (
    <div style={{ width: '100%', height }} className="relative">
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        {/* Connections */}
        {connections.map((conn, index) => (
          <line
            key={`conn-${index}`}
            x1={conn.from.x}
            y1={conn.from.y}
            x2={conn.to.x}
            y2={conn.to.y}
            stroke="#6366f1"
            strokeWidth="1"
            opacity={conn.opacity * 0.3}
          />
        ))}

        {/* Central hub */}
        <circle
          cx={centerX}
          cy={centerY}
          r="15"
          fill="#6366f1"
          opacity="0.1"
        />
        <circle
          cx={centerX}
          cy={centerY}
          r="8"
          fill="#6366f1"
        />

        {/* Nodes */}
        {nodes.map((node, index) => (
          <g key={`node-${index}`}>
            {/* Outer glow */}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.size + 5}
              fill="#6366f1"
              opacity="0.1"
            />
            {/* Main circle */}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.size}
              fill={index % 2 === 0 ? '#6366f1' : '#10b981'}
              opacity="0.8"
            />
            {/* Inner circle */}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.size * 0.4}
              fill="#ffffff"
              opacity="0.3"
            />
            {/* Label */}
            <text
              x={node.x}
              y={node.y + node.size + 15}
              textAnchor="middle"
              className="text-[9px] fill-slate-600 dark:fill-slate-400 font-medium"
            >
              {node.name.substring(0, 8)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export default NetworkChart;

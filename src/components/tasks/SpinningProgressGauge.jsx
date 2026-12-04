import React, { useId, useMemo } from 'react';

/**
 * Helper to compute Cartesian coordinates from Polar angle & radius
 */
function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(2)),
    y: Number((cy + r * Math.sin(rad)).toFixed(2)),
  };
}

/**
 * Helper to generate SVG Arc path string
 */
function describeArc(cx, cy, r, startAngleDeg, endAngleDeg, sweep = 1) {
  const start = polarToCartesian(cx, cy, r, startAngleDeg);
  const end = polarToCartesian(cx, cy, r, endAngleDeg);
  let diff = endAngleDeg - startAngleDeg;
  if (sweep === 0 && diff > 0) diff -= 360;
  if (sweep === 1 && diff < 0) diff += 360;
  const largeArc = Math.abs(diff) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} ${sweep} ${end.x} ${end.y}`;
}

/**
 * Helper to generate SVG Arrowhead polygon points along the circle tangent
 */
function getArrowPoints(cx, cy, r, angleDeg, clockwise = true, size = 5.5) {
  const tip = polarToCartesian(cx, cy, r, angleDeg);
  const rad = (angleDeg * Math.PI) / 180;
  const tangent = rad + (clockwise ? Math.PI / 2 : -Math.PI / 2);
  const wingAngle1 = tangent + Math.PI - 0.52;
  const wingAngle2 = tangent + Math.PI + 0.52;
  const w1 = {
    x: Number((tip.x + size * Math.cos(wingAngle1)).toFixed(2)),
    y: Number((tip.y + size * Math.sin(wingAngle1)).toFixed(2)),
  };
  const w2 = {
    x: Number((tip.x + size * Math.cos(wingAngle2)).toFixed(2)),
    y: Number((tip.y + size * Math.sin(wingAngle2)).toFixed(2)),
  };
  return `${tip.x},${tip.y} ${w1.x},${w1.y} ${w2.x},${w2.y}`;
}

/**
 * Generate a Scalloped Rosette Ribbon path for the inner badge
 */
function getScallopPath(cx, cy, r0 = 40, a = 2.4, n = 22, samples = 132) {
  let d = '';
  for (let i = 0; i < samples; i++) {
    const theta = (2 * Math.PI * i) / samples;
    const r = r0 + a * Math.cos(n * theta);
    const x = (cx + r * Math.cos(theta)).toFixed(2);
    const y = (cy + r * Math.sin(theta)).toFixed(2);
    d += (i === 0 ? 'M ' : ' L ') + x + ' ' + y;
  }
  return d + ' Z';
}

/**
 * SpinningProgressGauge
 *
 * Implements a high-precision, GPU-accelerated spinning orbital gauge
 * inspired by circular progress trackers with orbital arrows, accent planetary nodes,
 * scalloped rosette badge, and animated completion percentage.
 *
 * @param {number} value - Task completion percentage (0 - 100)
 * @param {string} label - Subtitle label (defaults to 'COMPLETED')
 * @param {'xs'|'sm'|'md'|'lg'|'xl'} size - Visual size preset
 * @param {string} className - Optional container CSS class
 * @param {function} onClick - Optional click handler
 */
export const SpinningProgressGauge = ({
  value = 0,
  label = 'COMPLETED',
  size = 'lg',
  className = '',
  onClick,
}) => {
  const uniqueId = useId().replace(/:/g, '');
  const clampedValue = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));

  // Size configurations
  const dimensions = {
    xs: { px: 46, textScale: 'text-[9px]', subScale: 'hidden', strokeW: 8 },
    sm: { px: 76, textScale: 'text-xs', subScale: 'text-[6px]', strokeW: 10 },
    md: { px: 130, textScale: 'text-lg', subScale: 'text-[8px]', strokeW: 11 },
    lg: { px: 180, textScale: 'text-2xl', subScale: 'text-[9px]', strokeW: 12 },
    xl: { px: 220, textScale: 'text-3xl', subScale: 'text-[10px]', strokeW: 13 },
  }[size] || { px: 180, textScale: 'text-2xl', subScale: 'text-[9px]', strokeW: 12 };

  // Circular progress math
  const cx = 100;
  const cy = 100;
  const trackRadius = 55;
  const circumference = 2 * Math.PI * trackRadius; // ~345.58
  const strokeDashoffset = circumference * (1 - clampedValue / 100);

  // Scalloped badge path
  const scallopPath = useMemo(() => getScallopPath(cx, cy, 39, 2.3, 22), []);

  // Precomputed Orbital Elements
  // 1. Outer Orbit (Counter-Clockwise) with Arrows
  const rOuter = 91;
  const arcOuter1 = useMemo(() => describeArc(cx, cy, rOuter, 10, 190, 0), []);
  const arrowOuter1 = useMemo(() => getArrowPoints(cx, cy, rOuter, 190, false, 5.5), []);

  const arcOuter2 = useMemo(() => describeArc(cx, cy, rOuter, 170, 20, 0), []);
  const arrowOuter2 = useMemo(() => getArrowPoints(cx, cy, rOuter, 20, false, 5.5), []);

  // 2. Mid Orbit (Clockwise) with Arrows
  const rMid = 81;
  const arcMid1 = useMemo(() => describeArc(cx, cy, rMid, 210, 330, 1), []);
  const arrowMid1 = useMemo(() => getArrowPoints(cx, cy, rMid, 330, true, 5.2), []);

  const arcMid2 = useMemo(() => describeArc(cx, cy, rMid, 30, 150, 1), []);
  const arrowMid2 = useMemo(() => getArrowPoints(cx, cy, rMid, 150, true, 5.2), []);

  // 3. Accent Orbit (Clockwise) with arrow
  const rInner = 73;
  const arcInner1 = useMemo(() => describeArc(cx, cy, rInner, 130, 215, 1), []);
  const arrowInner1 = useMemo(() => getArrowPoints(cx, cy, rInner, 215, true, 4.8), []);

  return (
    <div
      onClick={onClick}
      style={{ width: `${dimensions.px}px`, height: `${dimensions.px}px` }}
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      title={`${clampedValue}% ${label}`}
    >
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          {/* Main Progress Gradient (matching vibrant purple/indigo in reference image) */}
          <linearGradient id={`progGrad-${uniqueId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="50%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>

          {/* Secondary Arc Gradient */}
          <linearGradient id={`orbitGrad-${uniqueId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>

          {/* Self-contained scoped keyframe animations */}
          <style>{`
            @keyframes spin-cw-${uniqueId} {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
            @keyframes spin-ccw-${uniqueId} {
              from { transform: rotate(0deg); }
              to { transform: rotate(-360deg); }
            }
            @keyframes pulse-subtle-${uniqueId} {
              0%, 100% { transform: scale(1); opacity: 0.9; }
              50% { transform: scale(1.03); opacity: 1; }
            }
            .orbit-cw-${uniqueId} {
              transform-origin: 100px 100px;
              animation: spin-cw-${uniqueId} 12s linear infinite;
            }
            .orbit-ccw-${uniqueId} {
              transform-origin: 100px 100px;
              animation: spin-ccw-${uniqueId} 16s linear infinite;
            }
            .orbit-accent-${uniqueId} {
              transform-origin: 100px 100px;
              animation: spin-cw-${uniqueId} 8s linear infinite;
            }
            .orbit-nodes-${uniqueId} {
              transform-origin: 100px 100px;
              animation: spin-ccw-${uniqueId} 22s linear infinite;
            }
          `}</style>
        </defs>

        {/* ============================================================== */}
        {/* LAYER 1: OUTER COUNTER-CLOCKWISE ORBIT WITH ARROWS              */}
        {/* ============================================================== */}
        <g className={`orbit-ccw-${uniqueId}`}>
          {/* Top CCW Arc & Arrow */}
          <path
            d={arcOuter1}
            fill="none"
            stroke={`url(#orbitGrad-${uniqueId})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          <polygon
            points={arrowOuter1}
            fill="#8B5CF6"
          />

          {/* Bottom CCW Arc & Arrow */}
          <path
            d={arcOuter2}
            fill="none"
            stroke={`url(#orbitGrad-${uniqueId})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          <polygon
            points={arrowOuter2}
            fill="#8B5CF6"
          />
        </g>

        {/* ============================================================== */}
        {/* LAYER 2: MID CLOCKWISE ORBIT WITH ARROWS                        */}
        {/* ============================================================== */}
        <g className={`orbit-cw-${uniqueId}`}>
          {/* Top-Right CW Arc & Arrow */}
          <path
            d={arcMid1}
            fill="none"
            stroke="#7C3AED"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.9"
          />
          <polygon
            points={arrowMid1}
            fill="#7C3AED"
          />

          {/* Bottom-Left CW Arc & Arrow */}
          <path
            d={arcMid2}
            fill="none"
            stroke="#7C3AED"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.9"
          />
          <polygon
            points={arrowMid2}
            fill="#7C3AED"
          />
        </g>

        {/* ============================================================== */}
        {/* LAYER 3: INNER FAST ACCENT ORBIT WITH ARROW                     */}
        {/* ============================================================== */}
        <g className={`orbit-accent-${uniqueId}`}>
          <path
            d={arcInner1}
            fill="none"
            stroke="#A855F7"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.8"
          />
          <polygon
            points={arrowInner1}
            fill="#A855F7"
          />
        </g>

        {/* ============================================================== */}
        {/* LAYER 4: DASHED CELESTIAL ORBIT WITH PLANETARY ACCENT DOTS      */}
        {/* ============================================================== */}
        <g className={`orbit-nodes-${uniqueId}`}>
          <circle
            cx="100"
            cy="100"
            r="87"
            fill="none"
            stroke="#C084FC"
            strokeWidth="1.1"
            strokeDasharray="2.5 5"
            strokeOpacity="0.45"
          />

          {/* Orbital Nodes (Dots) */}
          <circle cx="177" cy="62" r="2.8" fill="#8B5CF6" />
          <circle cx="23" cy="138" r="2.8" fill="#A855F7" />
          <circle cx="100" cy="187" r="2.2" fill="#C084FC" strokeOpacity="0.8" />
        </g>

        {/* ============================================================== */}
        {/* LAYER 5: BASE CIRCULAR PROGRESS TRACK                          */}
        {/* ============================================================== */}
        <circle
          cx="100"
          cy="100"
          r={trackRadius}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth={dimensions.strokeW}
          className="dark:stroke-slate-800/80 transition-colors"
        />

        {/* ============================================================== */}
        {/* LAYER 6: ACTIVE PURPLE/INDIGO PROGRESS ARC                     */}
        {/* ============================================================== */}
        {clampedValue > 0 && (
          <circle
            cx="100"
            cy="100"
            r={trackRadius}
            fill="none"
            stroke={`url(#progGrad-${uniqueId})`}
            strokeWidth={dimensions.strokeW}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
            className="transition-all duration-700 ease-out"
          />
        )}

        {/* ============================================================== */}
        {/* LAYER 7: CENTRAL SCALLOPED ROSETTE BADGE                       */}
        {/* ============================================================== */}
        <path
          d={scallopPath}
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth="1.2"
          className="dark:fill-slate-900 dark:stroke-slate-700 transition-colors"
          style={{
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.04))',
          }}
        />

        {/* ============================================================== */}
        {/* LAYER 8: CENTER TYPOGRAPHY (PERCENTAGE & STATUS)                */}
        {/* ============================================================== */}
        <text
          x="100"
          y={dimensions.subScale === 'hidden' || clampedValue === 0 ? '100' : '97'}
          textAnchor="middle"
          dominantBaseline="central"
          className="font-black fill-slate-900 dark:fill-slate-100 font-sans tracking-tight"
          style={{
            fontSize: size === 'xs' ? '14px' : size === 'sm' ? '18px' : size === 'md' ? '22px' : size === 'xl' ? '30px' : '25px',
          }}
        >
          {clampedValue}%
        </text>

        {dimensions.subScale !== 'hidden' && clampedValue > 0 && (
          <text
            x="100"
            y="114"
            textAnchor="middle"
            dominantBaseline="central"
            className="font-extrabold tracking-widest uppercase fill-slate-400 dark:fill-slate-500 font-sans"
            style={{
              fontSize: size === 'sm' ? '7px' : size === 'md' ? '9px' : '10px',
              letterSpacing: '0.12em',
            }}
          >
            {label}
          </text>
        )}
      </svg>
    </div>
  );
};

export default SpinningProgressGauge;

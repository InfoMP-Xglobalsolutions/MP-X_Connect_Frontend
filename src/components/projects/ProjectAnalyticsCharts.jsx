import React, { useState, useEffect, useMemo } from 'react';
import { Activity, CheckCircle2, TrendingUp } from '@/icons/pageIcons';
import { calculateProjectOverallProgress } from '../../utils/helpers';

export const ProjectAnalyticsCharts = ({ project, projectTasks = [], team = [] }) => {
  // Dynamic project percentage calculated from team members' tasks
  const targetProgress = useMemo(() => {
    return calculateProjectOverallProgress(project, projectTasks);
  }, [project, projectTasks]);

  // 2. Animated progress values
  const [animatedDisplayVal, setAnimatedDisplayVal] = useState(0);
  const [animatedStrokeVal, setAnimatedStrokeVal] = useState(0);

  useEffect(() => {
    // Trigger stroke animation after mount
    const timer = setTimeout(() => {
      setAnimatedStrokeVal(targetProgress);
    }, 150);

    // Number counting animation
    let startTimestamp = null;
    const duration = 1200; // ms

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progressRatio = Math.min(elapsed / duration, 1);
      // Ease out quad
      const easedRatio = 1 - Math.pow(1 - progressRatio, 3);
      const currentVal = Math.round(easedRatio * targetProgress);
      
      setAnimatedDisplayVal(currentVal);

      if (progressRatio < 1) {
        window.requestAnimationFrame(step);
      }
    };

    const animFrame = window.requestAnimationFrame(step);

    return () => {
      clearTimeout(timer);
      window.cancelAnimationFrame(animFrame);
    };
  }, [targetProgress]);

  // SVG Gauge calculations
  const size = 260;
  const center = size / 2;
  const progressRadius = 72;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * progressRadius;
  const strokeDashoffset = circumference - (animatedStrokeVal / 100) * circumference;

  const isCompleted = targetProgress >= 100 || project?.status === 'completed' || project?.status === 'closed';

  // Helper function to build scalloped wavy circle path
  const buildScallopedPath = (cx, cy, r, amplitude = 2.2, bumps = 18) => {
    let path = '';
    const points = bumps * 8;
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const currentR = r + Math.sin(angle * bumps) * amplitude;
      const x = cx + currentR * Math.cos(angle);
      const y = cy + currentR * Math.sin(angle);
      if (i === 0) {
        path += `M ${x.toFixed(2)} ${y.toFixed(2)}`;
      } else {
        path += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
    }
    path += ' Z';
    return path;
  };

  // Helper to construct polar arc path string
  const describeArc = (x, y, radius, startAngle, endAngle) => {
    const polarToCartesian = (cx, cy, r, angleInDegrees) => {
      const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
      return {
        x: cx + r * Math.cos(angleInRadians),
        y: cy + r * Math.sin(angleInRadians)
      };
    };
    const start = polarToCartesian(x, y, radius, endAngle);
    const end = polarToCartesian(x, y, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
    return [
      'M', start.x.toFixed(2), start.y.toFixed(2),
      'A', radius, radius, 0, largeArcFlag, 0, end.x.toFixed(2), end.y.toFixed(2)
    ].join(' ');
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${isCompleted ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' : 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400'}`}>
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
              Project Progress Percentage
            </h3>

          </div>
        </div>

        <div className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-2xs border ${
          isCompleted 
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
            : targetProgress >= 50
            ? 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-950/50 dark:text-primary-300 dark:border-primary-800'
            : targetProgress > 0
            ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
            : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700'
        }`}>
          {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
          <span>{isCompleted ? 'Project Completed' : targetProgress >= 50 ? 'On Track' : targetProgress > 0 ? 'In Progress' : 'Not Started'}</span>
        </div>
      </div>

      {/* Main Orbital Animated Circle Gauge */}
      <div className="flex flex-col items-center justify-center py-2 relative">
        <div className="relative flex items-center justify-center">
          <svg width={size} height={size} className="overflow-visible">
            <defs>
              {/* Arrowhead markers */}
              <marker id="arrow1" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6366f1" />
              </marker>
              <marker id="arrow2" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#8b5cf6" />
              </marker>
              <marker id="arrow3" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#3b82f6" />
              </marker>

              {/* Gradients */}
              <linearGradient id="blueGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#5b73e8" />
                <stop offset="100%" stopColor="#7654e8" />
              </linearGradient>

              <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a155e8" />
                <stop offset="100%" stopColor="#8a4ee8" />
              </linearGradient>

              <linearGradient id="completedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>

            {/* Glowing particle swoosh on left side */}
            <path
              d={describeArc(center, center, 118, 160, 290)}
              stroke="url(#purpleGradient)"
              strokeWidth="1.2"
              strokeOpacity="0.4"
              fill="none"
              strokeDasharray="4 4"
            />
            <circle cx={center - 118 * Math.cos(Math.PI / 6)} cy={center + 118 * Math.sin(Math.PI / 6)} r="4" fill="#a155e8" className="animate-ping opacity-60" />
            <circle cx={center - 118 * Math.cos(Math.PI / 6)} cy={center + 118 * Math.sin(Math.PI / 6)} r="3" fill="#a155e8" />

            {/* Outer Spinning Orbit 1 (Clockwise) */}
            <g className="animate-[spin_12s_linear_infinite]" style={{ transformOrigin: `${center}px ${center}px` }}>
              <path d={describeArc(center, center, 106, 0, 80)} stroke="#6366f1" strokeWidth="1.8" fill="none" markerEnd="url(#arrow1)" />
              <path d={describeArc(center, center, 106, 120, 200)} stroke="#6366f1" strokeWidth="1.8" fill="none" markerEnd="url(#arrow1)" />
              <path d={describeArc(center, center, 106, 240, 320)} stroke="#6366f1" strokeWidth="1.8" fill="none" markerEnd="url(#arrow1)" />
            </g>

            {/* Middle Spinning Orbit 2 (Counter-Clockwise) */}
            <g className="animate-[spin_16s_linear_infinite_reverse]" style={{ transformOrigin: `${center}px ${center}px` }}>
              <path d={describeArc(center, center, 94, 30, 110)} stroke="#8b5cf6" strokeWidth="1.8" fill="none" markerEnd="url(#arrow2)" />
              <path d={describeArc(center, center, 94, 150, 230)} stroke="#8b5cf6" strokeWidth="1.8" fill="none" markerEnd="url(#arrow2)" />
              <path d={describeArc(center, center, 94, 270, 350)} stroke="#8b5cf6" strokeWidth="1.8" fill="none" markerEnd="url(#arrow2)" />
            </g>

            {/* Background Track Circle */}
            <circle
              cx={center}
              cy={center}
              r={progressRadius}
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-slate-100 dark:text-slate-800/80"
              fill="none"
            />

            {/* Segment 1: Main Animated Progress Arc (Top-Right) */}
            {animatedStrokeVal > 0 && (
              <circle
                cx={center}
                cy={center}
                r={progressRadius}
                stroke={isCompleted ? 'url(#completedGradient)' : 'url(#blueGradient)'}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="none"
                className="transform -rotate-90"
                style={{
                  transformOrigin: `${center}px ${center}px`,
                  transition: 'stroke-dashoffset 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
              />
            )}

            {/* Segment 2: Decorative Accent Arc (Bottom-Left) */}
            {!isCompleted && (
              <g className="animate-[spin_20s_linear_infinite]" style={{ transformOrigin: `${center}px ${center}px` }}>
                <path
                  d={describeArc(center, center, progressRadius, 140, 220)}
                  stroke="url(#purpleGradient)"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            )}

            {/* Inner Scalloped Wavy Border framing text */}
            <path
              d={buildScallopedPath(center, center, 53, 2.2, 18)}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="1.5"
              className="dark:stroke-slate-700/80 drop-shadow-2xs"
            />
          </svg>

          {/* Center Text Indicator */}
          <div className="absolute flex flex-col items-center justify-center text-center pointer-events-none transition-opacity duration-300">
            <span className="text-4xl font-black tracking-tight text-slate-900 dark:text-slate-100">
              {animatedDisplayVal}%
            </span>
            {animatedDisplayVal > 0 && (
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                Completed
              </span>
            )}
          </div>
        </div>


      </div>
    </div>
  );
};

export default ProjectAnalyticsCharts;

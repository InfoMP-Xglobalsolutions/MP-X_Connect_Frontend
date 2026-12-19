import React from 'react';
import { Sparkles } from '@/icons/pageIcons';

export const AnimatedEmptyNotifications = () => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center select-none animate-fade-in">
      <style>{`
        @keyframes mpxBellSwing {
          0% { transform: rotate(0deg); }
          15% { transform: rotate(14deg); }
          30% { transform: rotate(-12deg); }
          45% { transform: rotate(8deg); }
          60% { transform: rotate(-5deg); }
          75% { transform: rotate(2deg); }
          85%, 100% { transform: rotate(0deg); }
        }
        @keyframes mpxClapperSwing {
          0% { transform: rotate(0deg); }
          15% { transform: rotate(-10deg); }
          30% { transform: rotate(12deg); }
          45% { transform: rotate(-8deg); }
          60% { transform: rotate(4deg); }
          75% { transform: rotate(-2deg); }
          85%, 100% { transform: rotate(0deg); }
        }
        @keyframes mpxChimeLeft {
          0%, 10% { opacity: 0; transform: translateX(0) scale(0.7); }
          30% { opacity: 0.95; transform: translateX(-4px) scale(1); }
          60% { opacity: 0.4; transform: translateX(-9px) scale(1.15); }
          85%, 100% { opacity: 0; transform: translateX(-14px) scale(1.25); }
        }
        @keyframes mpxChimeRight {
          0%, 10% { opacity: 0; transform: translateX(0) scale(0.7); }
          30% { opacity: 0.95; transform: translateX(4px) scale(1); }
          60% { opacity: 0.4; transform: translateX(9px) scale(1.15); }
          85%, 100% { opacity: 0; transform: translateX(14px) scale(1.25); }
        }
        @keyframes mpxRadarRing1 {
          0% { transform: scale(0.65); opacity: 0.6; }
          50% { opacity: 0.3; }
          100% { transform: scale(1.35); opacity: 0; }
        }
        @keyframes mpxRadarRing2 {
          0% { transform: scale(0.5); opacity: 0.7; }
          50% { opacity: 0.35; }
          100% { transform: scale(1.55); opacity: 0; }
        }
        @keyframes mpxSparkleTwinkle1 {
          0%, 100% { transform: translateY(0) scale(0.9) rotate(0deg); opacity: 0.6; }
          50% { transform: translateY(-7px) scale(1.25) rotate(45deg); opacity: 1; }
        }
        @keyframes mpxSparkleTwinkle2 {
          0%, 100% { transform: translateY(0) scale(1.1) rotate(0deg); opacity: 0.7; }
          50% { transform: translateY(-9px) scale(0.85) rotate(-35deg); opacity: 1; }
        }
      `}</style>

      {/* Animation Stage */}
      <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center mb-2">
        {/* Ambient Radial Glowing Aura */}
        <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-blue-500/20 via-indigo-500/25 to-purple-500/20 dark:from-blue-500/15 dark:via-cyan-500/15 dark:to-indigo-500/15 blur-2xl pointer-events-none" />

        {/* Radar Ring 1 */}
        <div
          className="absolute w-36 h-36 rounded-full border border-blue-400/30 dark:border-cyan-400/25 pointer-events-none"
          style={{ animation: 'mpxRadarRing1 3.2s cubic-bezier(0.2, 0.8, 0.2, 1) infinite' }}
        />

        {/* Radar Ring 2 */}
        <div
          className="absolute w-44 h-44 rounded-full border border-indigo-400/20 dark:border-blue-400/15 pointer-events-none"
          style={{ animation: 'mpxRadarRing2 3.2s cubic-bezier(0.2, 0.8, 0.2, 1) infinite', animationDelay: '1.2s' }}
        />

        {/* Floating Twinkle Sparkle Top Left */}
        <div
          className="absolute top-4 left-6 text-amber-400 dark:text-amber-300 pointer-events-none"
          style={{ animation: 'mpxSparkleTwinkle1 2.8s ease-in-out infinite' }}
        >
          <Sparkles className="w-4 h-4 drop-shadow-sm" />
        </div>

        {/* Floating Twinkle Sparkle Top Right */}
        <div
          className="absolute top-6 right-7 text-blue-400 dark:text-cyan-300 pointer-events-none"
          style={{ animation: 'mpxSparkleTwinkle2 3.2s ease-in-out infinite', animationDelay: '0.8s' }}
        >
          <Sparkles className="w-3.5 h-3.5 drop-shadow-sm" />
        </div>

        {/* Floating Twinkle Sparkle Bottom Left */}
        <div
          className="absolute bottom-6 left-8 text-indigo-400 dark:text-purple-300 pointer-events-none"
          style={{ animation: 'mpxSparkleTwinkle2 3s ease-in-out infinite', animationDelay: '1.5s' }}
        >
          <Sparkles className="w-3 h-3 drop-shadow-sm" />
        </div>

        {/* Main High-Definition Animated Bell SVG */}
        <svg
          viewBox="0 0 160 160"
          className="w-32 h-32 sm:w-36 sm:h-36 drop-shadow-xl overflow-visible relative z-10"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Bell Body Vibrant Gradient */}
            <linearGradient id="bellGrad" x1="40" y1="20" x2="120" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="35%" stopColor="#3B82F6" />
              <stop offset="75%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>

            {/* Bell Inner Dark Depth */}
            <linearGradient id="bellDarkGrad" x1="80" y1="90" x2="80" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>

            {/* Glossy Curved Highlight */}
            <linearGradient id="glossHighlight" x1="60" y1="35" x2="70" y2="105" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Golden Clapper Gradient */}
            <linearGradient id="clapperGrad" x1="75" y1="105" x2="85" y2="125" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FCD34D" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>

            {/* Soft Ambient Glow Filter */}
            <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#2563EB" floodOpacity="0.28" />
            </filter>
          </defs>

          {/* Left Sound Waves */}
          <g style={{ animation: 'mpxChimeLeft 3s cubic-bezier(0.16, 1, 0.3, 1) infinite', transformOrigin: '80px 75px' }}>
            <path
              d="M 38 60 A 30 30 0 0 0 38 90"
              stroke="#60A5FA"
              strokeWidth="3"
              strokeLinecap="round"
              strokeOpacity="0.75"
            />
            <path
              d="M 28 50 A 44 44 0 0 0 28 100"
              stroke="#818CF8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeOpacity="0.5"
            />
          </g>

          {/* Right Sound Waves */}
          <g style={{ animation: 'mpxChimeRight 3s cubic-bezier(0.16, 1, 0.3, 1) infinite', transformOrigin: '80px 75px' }}>
            <path
              d="M 122 60 A 30 30 0 0 1 122 90"
              stroke="#60A5FA"
              strokeWidth="3"
              strokeLinecap="round"
              strokeOpacity="0.75"
            />
            <path
              d="M 132 50 A 44 44 0 0 1 132 100"
              stroke="#818CF8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeOpacity="0.5"
            />
          </g>

          {/* Top Hanging Mount Pivot */}
          <ellipse cx="80" cy="22" rx="7" ry="5.5" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="2.5" />

          {/* Swinging Pendulum Group */}
          <g
            style={{
              transformOrigin: '80px 22px',
              animation: 'mpxBellSwing 3s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite',
            }}
          >
            {/* Clapper Inside Bell */}
            <g
              style={{
                transformOrigin: '80px 85px',
                animation: 'mpxClapperSwing 3s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite',
              }}
            >
              <line x1="80" y1="88" x2="80" y2="114" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
              <circle cx="80" cy="116" r="9" fill="url(#clapperGrad)" stroke="#B45309" strokeWidth="1.5" />
              <circle cx="78" cy="114" r="2.5" fill="#FEF3C7" opacity="0.8" />
            </g>

            {/* Main Bell Body */}
            <path
              d="M 80 26 C 66 26 58 38 56 60 C 55 76 50 88 43 96 C 41 98 42 103 46 103 L 114 103 C 118 103 119 98 117 96 C 110 88 105 76 104 60 C 102 38 94 26 80 26 Z"
              fill="url(#bellGrad)"
              filter="url(#softGlow)"
            />

            {/* Bell Flare Lip Rim Base */}
            <path
              d="M 40 102 C 40 100 42 98 46 98 L 114 98 C 118 98 120 100 120 102 C 120 107 102 110 80 110 C 58 110 40 107 40 102 Z"
              fill="url(#bellDarkGrad)"
              opacity="0.95"
            />
            <ellipse cx="80" cy="103" rx="39" ry="5.5" fill="none" stroke="#60A5FA" strokeWidth="1.8" opacity="0.6" />

            {/* Glossy Arc Highlight Reflection */}
            <path
              d="M 72 32 C 64 36 60 46 60 62 C 60 76 56 86 52 92 C 54 84 57 74 57 60 C 57 46 62 38 72 32 Z"
              fill="url(#glossHighlight)"
            />

            {/* Top Light Accent Dot */}
            <circle cx="76" cy="36" r="2.5" fill="#FFFFFF" opacity="0.75" />
          </g>
        </svg>
      </div>

      {/* Narrative Typography */}
      <div className="mt-1 text-center">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 tracking-tight">
          No notifications
        </h3>
      </div>
    </div>
  );
};

export default AnimatedEmptyNotifications;

import React from 'react';
import { clsx as cn } from 'clsx';

export const Logo = ({
  size = 'md',
  showText = true,
  symbolOnly = false,
  showSubtitle = true,
  subtitle = 'Connect',
  className = '',
  textClassName = '',
  markClassName = '',
  titleClassName = '',
  subClassName = '',
  onWhiteBackground = false,
  onDarkBackground = false,
}) => {
  // Dimension sizing map with explicit pixel widths and heights
  const sizeMap = {
    xs: { mark: 'w-[20px] h-[17px]', title: 'text-[12px]', sub: 'text-[11px]' },
    sm: { mark: 'w-[25px] h-[21px]', title: 'text-[14px]', sub: 'text-[12.5px]' },
    md: { mark: 'w-[30px] h-[25px]', title: 'text-[16px]', sub: 'text-[14.5px]' },
    lg: { mark: 'w-[36px] h-[30px]', title: 'text-[20px]', sub: 'text-[18px]' },
    xl: { mark: 'w-[48px] h-[40px]', title: 'text-[26px]', sub: 'text-[23px]' },
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  return (
    <div className={cn('mpx-brand-logo', className)}>
      {/* Vector Animated Mark */}
      <svg
        className={cn('mpx-logo-mark', currentSize.mark, markClassName)}
        viewBox={symbolOnly ? "240 120 660 720" : "0 0 1062 880"}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="mpxCyanGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38e1ff" />
            <stop offset="50%" stopColor="#0cb5d2" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <filter id="mpxOrbGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="16" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Navy 'M' Bridge Structure */}
        <g className="mpx-bridge">
          <path
            d="M 318 760 L 318 245 Q 318 206, 350 206 C 440 230, 520 323, 605 323 C 690 323, 770 260, 808 238 Q 828 226, 828 250 L 828 625 Q 828 643, 802 643 Q 776 643, 776 625 L 776 322 C 730 338, 670 370, 605 370 C 540 370, 460 325, 390 295 L 390 760 Q 390 788, 354 788 Q 318 788, 318 760 Z"
            fill={onDarkBackground ? "#ffffff" : "#0e306d"}
            className={onWhiteBackground || onDarkBackground ? "" : "dark:fill-[#60A5FA]"}
          />
        </g>

        {/* Cyan Glowing Orb / Rolling Sphere */}
        <g className="mpx-orb-ambient">
          <circle cx="484" cy="211" r="70" fill="#0cb5d2" opacity="0.25" filter="url(#mpxOrbGlow)" />
          <circle cx="484" cy="211" r="64" fill="url(#mpxCyanGradient)" />
          <circle cx="466" cy="192" r="16" fill="#ffffff" opacity="0.65" />
        </g>
      </svg>

      {/* Typography Text Column */}
      {showText && !symbolOnly && (
        <div className={cn('mpx-brand-text min-w-0', textClassName)}>
          <div className="mpx-title-row">
            <span className={cn('mpx-main-title', titleClassName || currentSize.title)}>MP-X</span>
            {showSubtitle && (
              <>
                <span className="mpx-divider"></span>
                <span className={cn('mpx-sub-title', subClassName || currentSize.sub)}>{subtitle}</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Logo;

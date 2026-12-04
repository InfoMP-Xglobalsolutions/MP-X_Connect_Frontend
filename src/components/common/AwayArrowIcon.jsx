import React from 'react';

/**
 * AwayArrowIcon
 * Exact Break/Away status indicator arrow matching user reference image:
 * Left-pointing arrow in yellow/orange (#FFC42D) with rounded stroke,
 * identical proportions, wing angle, and stem length.
 */
export const AwayArrowIcon = ({
  className = 'w-3 h-3',
  color = '#FFC42D',
  strokeWidth = 2.4,
  ...props
}) => (
  <svg
    viewBox="0 0 28 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
    {...props}
  >
    {/* Arrowhead wings: diagonal strokes meeting at tip (8, 10.5) */}
    <path
      d="M13.5 4.5L8 10.5L13.5 16.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Horizontal stem: extends from tip (8, 10.5) to right end (21, 10.5) */}
    <path
      d="M8 10.5H21"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export default AwayArrowIcon;

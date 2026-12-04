import React, { useState, useEffect, useMemo } from 'react';
import { cn } from '../../utils/cn';
import AwayArrowIcon from './AwayArrowIcon';

export const resolveAvatarUrl = (src) => {
  if (!src || typeof src !== 'string') return null;
  const trimmed = src.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === 'None') return null;

  // Filter known 1x1 test dummy pixels (such as the 1x1 green test fixture from previous test runs)
  if (
    trimmed === 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' ||
    trimmed === 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' ||
    trimmed === 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='
  ) {
    return null;
  }

  // Valid base64 or blob URL
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  // Handle localhost URLs in production environments
  const isLocalHost = typeof window !== 'undefined' && 
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  if (trimmed.startsWith('http://127.0.0.1:8000') || trimmed.startsWith('http://localhost:8000')) {
    if (!isLocalHost) {
      const pathOnly = trimmed.replace(/^https?:\/\/[^/]+/, '');
      const apiBase = import.meta.env?.VITE_API_BASE_URL || '';
      return apiBase ? `${apiBase.replace(/\/+$/, '')}${pathOnly}` : pathOnly;
    }
    return trimmed;
  }

  // Handle full HTTP/HTTPS URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    if (trimmed.includes(':8000/api/') || trimmed.includes(':8000/uploads/')) {
      const pathOnly = trimmed.replace(/^https?:\/\/[^/]+/, '');
      if (isLocalHost) {
        return pathOnly;
      }
      const protocol = (typeof window !== 'undefined' && window.location?.protocol) || 'http:';
      const host = (typeof window !== 'undefined' && window.location?.hostname) || '127.0.0.1';
      return `${protocol}//${host}:8000${pathOnly}`;
    }
    return trimmed;
  }

  // Relative path (e.g., '/uploads/...' or 'uploads/...' or '/api/...')
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (isLocalHost) {
    return cleanPath;
  }
  const apiBase = import.meta.env?.VITE_API_BASE_URL;
  if (apiBase && !apiBase.includes('localhost') && !apiBase.includes('127.0.0.1')) {
    return `${apiBase.replace(/\/+$/, '')}${cleanPath}`;
  }
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const protocol = window.location.protocol || 'http:';
    return `${protocol}//${window.location.hostname}:8000${cleanPath}`;
  }
  return cleanPath;
};

export const Avatar = ({
  src,
  alt = '',
  name = '',
  size = 'md', // xs | sm | md | lg | xl
  status, // online | offline | busy | away
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);
  const resolvedSrc = useMemo(() => resolveAvatarUrl(src), [src]);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  const sizes = {
    '2xs': 'w-5 h-5 text-[8.5px]',
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
    '2xl': 'w-20 h-20 text-xl',
  };

  const statusSizes = {
    '2xs': 'w-1 h-1 ring-1',
    xs: 'w-1.5 h-1.5 ring-1',
    sm: 'w-2 h-2 ring-1.5',
    md: 'w-2.5 h-2.5 ring-2',
    lg: 'w-3 h-3 ring-2',
    xl: 'w-3.5 h-3.5 ring-2',
    '2xl': 'w-4.5 h-4.5 ring-2.5',
  };

  const awayBadgeSizes = {
    '2xs': 'w-2 h-2 p-0.5',
    xs: 'w-2.5 h-2.5 p-0.5',
    sm: 'w-3 h-3 p-0.5',
    md: 'w-4 h-4 p-0.5',
    lg: 'w-4.5 h-4.5 p-0.5',
    xl: 'w-5.5 h-5.5 p-1',
    '2xl': 'w-6.5 h-6.5 p-1',
  };

  const awayIconSizes = {
    '2xs': 'w-1.5 h-1.5',
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-4 h-4',
    '2xl': 'w-5 h-5',
  };

  const statusColors = {
    online: 'bg-emerald-500',
    offline: 'bg-slate-400',
    busy: 'bg-rose-500',
    away: 'bg-amber-500',
    checked_in: 'bg-emerald-500',
    'checked-in': 'bg-emerald-500',
    working: 'bg-emerald-500',
    // CHANGES
    checked_out: 'bg-[#546782]',
    // CHANGES
    'checked-out': 'bg-[#546782]',
    // CHANGES
    out_of_office: 'bg-[#546782]',
    // CHANGES
    'out-of-office': 'bg-[#546782]',
    // CHANGES
    not_checked_in: 'bg-[#546782]',
    // CHANGES
    'not-checked-in': 'bg-[#546782]',
  };

  const getInitials = (text) => {
    if (!text) return 'MP';
    const parts = text.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return text.slice(0, 2).toUpperCase();
  };

  const pixelSizes = {
    '2xs': 20,
    xs: 24,
    sm: 32,
    md: 40,
    lg: 48,
    xl: 64,
    '2xl': 80,
  };
  const dimension = pixelSizes[size] || 40;

  return (
    <div className={cn('relative inline-flex shrink-0 select-none', className)}>
      {resolvedSrc && !hasError ? (
        <img
          src={resolvedSrc}
          alt={alt || name}
          width={dimension}
          height={dimension}
          loading="lazy"
          decoding="async"
          onError={() => setHasError(true)}
          className={cn('rounded-full object-cover ring-2 ring-white dark:ring-slate-800 shadow-sm', sizes[size])}
        />
      ) : (
        <div
          className={cn(
            'rounded-full bg-gradient-to-tr from-primary-600 to-cyan-500 text-white font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-800 shadow-sm',
            sizes[size]
          )}
        >
          {getInitials(name || alt)}
        </div>
      )}

      {status === 'away' ? (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 rounded-full bg-white dark:bg-slate-900 ring-2 ring-white dark:ring-slate-900 shadow-xs flex items-center justify-center select-none',
            awayBadgeSizes[size] || awayBadgeSizes.md
          )}
          title="Away"
        >
          <AwayArrowIcon className={awayIconSizes[size] || awayIconSizes.md} />
        </span>
      ) : status ? (
        // CHANGES
        <span
          // CHANGES
          className={cn(
            // CHANGES
            'absolute bottom-0 right-0 rounded-full ring-white dark:ring-slate-900',
            // CHANGES
            statusSizes[size] || statusSizes.md,
            // CHANGES
            statusColors[status] || 'bg-slate-400'
          // CHANGES
          )}
          // CHANGES
          style={
            // CHANGES
            status === 'out_of_office' ||
            // CHANGES
            status === 'out-of-office' ||
            // CHANGES
            status === 'checked_out' ||
            // CHANGES
            status === 'checked-out' ||
            // CHANGES
            status === 'not_checked_in' ||
            // CHANGES
            status === 'not-checked-in'
              // CHANGES
              ? { backgroundColor: '#546782' }
              // CHANGES
              : undefined
          // CHANGES
          }
        // CHANGES
        />
      ) : null}
    </div>
  );
};

export default Avatar;

import React, { useEffect } from 'react';
import { clsx as cn } from 'clsx';

let activeFullScreenLoaders = 0;

export const dismissAppPreloaderIfIdle = () => {
  if (typeof document === 'undefined' || activeFullScreenLoaders > 0) return;
  const preloader = document.getElementById('app-preloader');
  if (preloader) {
    preloader.remove();
  }
};

export const Loading = ({ message = 'Loading data...', fullScreen = false, className = '' }) => {
  useEffect(() => {
    if (!fullScreen) return;
    activeFullScreenLoaders += 1;
    return () => {
      activeFullScreenLoaders = Math.max(0, activeFullScreenLoaders - 1);
      if (activeFullScreenLoaders === 0) {
        requestAnimationFrame(() => {
          requestAnimationFrame(dismissAppPreloaderIfIdle);
        });
      }
    };
  }, [fullScreen]);

  const isConnect = String(message || '').trim().toLowerCase() === 'connect';

  const content = (
    <div className={cn('sk-card', className)}>
      <div className="sk-orbit" aria-hidden="true">
        <div className="sk-ring-outer" />
        <div className="sk-ring-inner" />
        <div className="sk-core" />
      </div>
      {isConnect ? (
        <div className="sk-word" aria-label="Connect">
          <span>C</span>
          <span>o</span>
          <span>n</span>
          <span>n</span>
          <span>e</span>
          <span>c</span>
          <span>t</span>
        </div>
      ) : (
        message && <span className="sk-brand">{message}</span>
      )}
      <div className="sk-bar" aria-hidden="true" />
    </div>
  );

  if (fullScreen) {
    // Keep the initial HTML preloader seamlessly visible without resetting the spinner or blinking
    if (typeof document !== 'undefined' && document.getElementById('app-preloader')) {
      return null;
    }
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E2657]">
        {content}
      </div>
    );
  }

  return content;
};

export default Loading;

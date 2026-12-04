import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop Component
 * Resets viewport scroll cleanly on route changes inside rAF to avoid forced reflows.
 */
export default function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      // Read phase first to avoid synchronous layout thrashing
      const mainEl = document.querySelector('main');
      const rootEl = document.getElementById('root');
      const mainNeedsReset = Boolean(mainEl && mainEl.scrollTop > 0);
      const rootNeedsReset = Boolean(rootEl && rootEl.scrollTop > 0);

      // Write phase
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }

      if (mainNeedsReset) {
        mainEl.scrollTop = 0;
      }
      if (rootNeedsReset) {
        rootEl.scrollTop = 0;
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, search]);

  return null;
}

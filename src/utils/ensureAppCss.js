/**
 * Loads the deferred full application stylesheet (`dist/assets/index-*.css`) on demand
 * for authenticated routes or non-login routes, keeping initial /login free of unused CSS.
 */
export function ensureAppCssLoaded() {
  if (typeof document === 'undefined') return Promise.resolve();

  const existing = document.querySelector('link[data-app-css]');
  if (existing) {
    if (existing.dataset.appCss === 'loaded' || existing.media === 'all') {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => resolve(), { once: true });
      window.setTimeout(resolve, 2500);
    });
  }

  const meta = document.querySelector('meta[name="mpx-app-css"]');
  const href = meta?.getAttribute('content');
  if (!href) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      link.dataset.appCss = 'loaded';
      resolve();
    };
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.crossOrigin = 'anonymous';
    link.href = href;
    link.dataset.appCss = 'loading';
    link.addEventListener('load', finish, { once: true });
    link.addEventListener('error', finish, { once: true });
    document.head.appendChild(link);
    window.setTimeout(finish, 2500);
  });
}

export default ensureAppCssLoaded;

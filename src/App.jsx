import React, { lazy, Suspense, useEffect } from 'react';
import { HashRouter, useLocation } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { store, ensureDomainReducers } from './store/store';
import { ThemeProvider } from './context/ThemeContext';
import { ensureAppCssLoaded } from './utils/ensureAppCss';
import AppRoutes from './routes/AppRoutes';
import ScrollToTop from './components/common/ScrollToTop';
import Loading, { dismissAppPreloaderIfIdle } from './components/common/Loading';

const AuthenticatedProviders = lazy(() =>
  Promise.all([
    ensureDomainReducers(),
    ensureAppCssLoaded(),
    import('./routes/ProtectedRoute'),
    import('./routes/ProtectedRouteContent'),
    import('./components/layout/DashboardLayout'),
    import('./routes/AuthenticatedProviders'),
  ]).then(([, , , , , mod]) => ({ default: mod.default }))
);

const AppShell = () => {
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const userRole = useSelector((state) => state.auth?.user?.role);
  const { pathname } = useLocation();

  // Start dashboard data requests at the same time as the authenticated shell
  // and lazy page bundles, so the page does not wait for its component to mount.
  useEffect(() => {
    if (!isAuthenticated || pathname !== '/dashboard') return;
    const role = String(userRole || '').toUpperCase();
    const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'SUPERADMIN'].includes(role);
    const preloadDashboardData = async () => {
      try {
        const { default: api } = await import('./services/api');
        const paths = isAdmin
          ? ['/api/dashboard/overview', '/api/projects/', '/api/employees/']
          : [
              '/api/dashboard/staff-overview',
              '/api/employees/attendance/today',
              '/api/employees/leave/',
              '/api/employees/',
              '/api/events/',
            ];
        await Promise.allSettled(paths.map((path) => api.get(path)));
      } catch {
        // Dashboard performs its regular fetch if preloading cannot run.
      }
    };
    preloadDashboardData();
  }, [isAuthenticated, pathname, userRole]);

  useEffect(() => {
    if (pathname !== '/' && pathname !== '/login') {
      ensureAppCssLoaded();
    }
  }, [pathname]);

  useEffect(() => {
    const timer = setTimeout(() => {
      dismissAppPreloaderIfIdle();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  if (!isAuthenticated) {
    return <AppRoutes />;
  }

  return (
    <Suspense fallback={<Loading fullScreen message="Connect" />}>
      <AuthenticatedProviders>
        <AppRoutes />
      </AuthenticatedProviders>
    </Suspense>
  );
};

export function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <HashRouter>
          <ScrollToTop />
          <AppShell />
        </HashRouter>
      </ThemeProvider>
    </Provider>
  );
}

export default App;

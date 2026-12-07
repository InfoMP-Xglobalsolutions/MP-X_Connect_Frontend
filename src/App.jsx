import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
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
  const { pathname } = useLocation();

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
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <ScrollToTop />
          <AppShell />
        </BrowserRouter>
      </ThemeProvider>
    </Provider>
  );
}

export default App;

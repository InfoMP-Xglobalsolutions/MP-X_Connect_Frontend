import React, { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Loading from '../components/common/Loading';

const ProtectedRouteContent = lazy(() => import('./ProtectedRouteContent'));

export const ProtectedRoute = ({ allowedRoles = [], moduleKey, noLayout = false, superAdminOnly = false }) => {
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Suspense fallback={<Loading fullScreen message="Connect" />}>
      <ProtectedRouteContent
        allowedRoles={allowedRoles}
        moduleKey={moduleKey}
        noLayout={noLayout}
        superAdminOnly={superAdminOnly}
      />
    </Suspense>
  );
};

export default ProtectedRoute;

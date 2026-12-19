import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { usePermissions } from '../context/PermissionContext';
import Loading from '../components/common/Loading';
import { updateUserProfile } from '../store/slices/authSlice';
import api from '../services/api';

const DashboardLayout = lazy(() => import('../components/layout/DashboardLayout'));

export default function ProtectedRouteContent({ allowedRoles = [], moduleKey, noLayout = false, superAdminOnly = false }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  const { hasPermission } = usePermissions();

  // Background sync user profile & avatar from database (single source of truth)
  useEffect(() => {
    let isMounted = true;
    const syncProfileFromDb = async () => {
      try {
        const currentUser = userRef.current;
        const empId = currentUser?.employee_id || currentUser?.empId || currentUser?.id || (currentUser?.role === 'SUPER_ADMIN' ? 'admin_01' : null);
        let res;
        try {
          res = await api.get('/api/auth/me');
        } catch {
          if (empId) {
            res = await api.get(`/api/employees/${empId}`);
          }
        }
        const data = res?.data || res;
        const latestUser = userRef.current;
        if (data && isMounted) {
          const updates = {};
          const freshAvatar = data.avatar || data.profile_picture || '';
          const freshName = data.full_name || data.name;
          const freshEmail = data.corporate_email || data.email;
          let normalizedAvatar = freshAvatar;
          if (freshAvatar && freshAvatar.startsWith('data:') && empId) {
            normalizedAvatar = `/api/employees/${empId}/avatar`;
          }
          if (normalizedAvatar !== (latestUser?.avatar || '') || normalizedAvatar !== (latestUser?.profile_picture || '')) {
            updates.avatar = normalizedAvatar;
            updates.profile_picture = normalizedAvatar;
          }
          if (freshName && freshName !== latestUser?.name) {
            updates.name = freshName;
            updates.full_name = freshName;
          }
          if (freshEmail && freshEmail !== latestUser?.email) {
            updates.email = freshEmail;
          }
          if (Object.keys(updates).length > 0) {
            dispatch(updateUserProfile(updates));
          }
        }
      } catch {
        // Quiet fail
      }
    };
    syncProfileFromDb();
    return () => {
      isMounted = false;
    };
  }, [user?.employee_id, user?.id, user?.role, dispatch]);

  const userRole = (user?.role || 'EMPLOYEE').toUpperCase().trim();

  if (superAdminOnly && !['SUPER_ADMIN', 'ADMIN'].includes(userRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Super Admin and Admin have the same app access.
  if (userRole === 'SUPER_ADMIN' || userRole === 'ADMIN') {
    return noLayout ? (
      <Outlet />
    ) : (
      <Suspense fallback={<Loading fullScreen message="Connect" />}>
        <DashboardLayout>
          <Outlet />
        </DashboardLayout>
      </Suspense>
    );
  }

  // 1. Static role check if allowedRoles is provided
  if (allowedRoles.length > 0) {
    const formattedAllowed = allowedRoles.map((r) => r.toUpperCase().trim());
    const isAllowed =
      formattedAllowed.includes(userRole) ||
      (userRole === 'TEAM_LEAD' && formattedAllowed.includes('TL')) ||
      (userRole === 'TL' && formattedAllowed.includes('TEAM_LEAD'));
    if (!isAllowed) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // 2. Dynamic RBAC module check if moduleKey is provided
  if (moduleKey && !hasPermission(userRole, moduleKey)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (noLayout) {
    return <Outlet />;
  }

  return (
    <Suspense fallback={<Loading fullScreen message="Connect" />}>
      <DashboardLayout>
        <Outlet />
      </DashboardLayout>
    </Suspense>
  );
}

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const DEFAULT_PERMISSIONS = {
  LEADERSHIP: {
    dashboard: true,
    employees: true,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: true,
    sprint: true,
    kanban: true,
    projects: true,
    customers: true,
    finance: true,
    products: true,
    salary: true,
    reports: true,
    calendar: true,
    messages: true,
    notifications: true,
    profile: true,
    settings: false,
  },
  EXECUTIVE: {
    dashboard: true,
    employees: true,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: true,
    sprint: true,
    kanban: true,
    projects: true,
    customers: true,
    finance: true,
    products: true,
    salary: true,
    reports: true,
    calendar: true,
    messages: true,
    notifications: true,
    profile: true,
    settings: false,
  },
  MANAGER: {
    dashboard: true,
    employees: true,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: true,
    sprint: true,
    kanban: true,
    projects: true,
    customers: true,
    finance: false,
    products: true,
    services: true,
    salary: false,
    reports: true,
    calendar: true,
    messages: true,
    notifications: true,
    profile: true,
    settings: false,
  },
  HR: {
    dashboard: true,
    employees: true,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: true,
    sprint: true,
    kanban: false,
    projects: true,
    customers: false,
    finance: true,
    products: false,
    services: false,
    salary: true,
    reports: true,
    calendar: true,
    messages: true,
    notifications: true,
    profile: true,
    settings: false,
  },
  TL: {
    dashboard: true,
    employees: true,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: true,
    sprint: true,
    kanban: true,
    projects: true,
    customers: false,
    finance: false,
    products: false,
    services: false,
    salary: false,
    reports: true,
    calendar: true,
    messages: true,
    notifications: true,
    profile: true,
    settings: false,
  },
  EMPLOYEE: {
    dashboard: true,
    employees: false,
    attendance: true,
    leave: true,
    leave_approval: false,
    tasks: true,
    sprint: true,
    kanban: true,
    projects: true,
    customers: false,
    finance: false,
    products: false,
    services: false,
    salary: false,
    reports: false,
    calendar: true,
    messages: true,
    notifications: true,
    profile: true,
    settings: false,
  },
  ADMIN: {
    dashboard: true,
    employees: true,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: true,
    sprint: true,
    kanban: true,
    projects: true,
    customers: true,
    finance: true,
    products: true,
    services: true,
    salary: true,
    reports: true,
    calendar: true,
    messages: true,
    notifications: true,
    profile: true,
    settings: true,
  },
};

const PermissionContext = createContext();

export const PermissionProvider = ({ children }) => {
  const getCachedPermissions = () => {
    try {
      const saved = localStorage.getItem('mpx_cached_permissions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_PERMISSIONS, ...parsed };
        }
      }
    } catch {}
    return DEFAULT_PERMISSIONS;
  };

  const [permissions, setPermissions] = useState(getCachedPermissions);
  const [loadingPermissions, setLoadingPermissions] = useState(false);

  const fetchPermissions = useCallback(async () => {
    const token = sessionStorage.getItem('mpx_auth_token');
    if (!token) {
      setLoadingPermissions(false);
      return;
    }
    try {
      setLoadingPermissions(true);
      const { default: api } = await import('../services/api');
      const data = await api.get('/api/settings/permissions');
      if (data && typeof data === 'object') {
        const matrix = data.permissions || data;
        try {
          localStorage.setItem('mpx_cached_permissions', JSON.stringify(matrix));
        } catch {}
        setPermissions((prev) => ({
          ...prev,
          ...matrix,
        }));
      }
    } catch (error) {
      console.warn('Could not fetch dynamic permissions, using defaults:', error?.message);
    } finally {
      setLoadingPermissions(false);
    }
  }, []);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const hasPermission = useCallback((role, moduleKey) => {
    if (!role) return false;
    let formattedRole = role.toUpperCase();
    
    // Map TEAM_LEAD to TL for compatibility
    if (formattedRole === 'TEAM_LEAD') {
      formattedRole = 'TL';
    }
    
    // Super Admin and Admin have the same app module access.
    if (formattedRole === 'SUPER_ADMIN' || formattedRole === 'ADMIN') {
      return true;
    }

    // Role mapping aliases
    if (['TEAM_LEAD', 'TEAM LEAD', 'LEAD'].includes(formattedRole)) {
      formattedRole = 'TL';
    } else if (['LEADERSHIP', 'EXECUTIVE', 'CEO', 'DIRECTOR'].includes(formattedRole)) {
      formattedRole = 'LEADERSHIP';
    }

    if (!moduleKey) return true;

    const rolePerms = permissions[formattedRole];
    if (!rolePerms) {
      return true; // Default fallback if role is unknown
    }

    if (moduleKey === 'tasks' || moduleKey === 'sprint' || moduleKey === 'kanban') {
      return (rolePerms['tasks'] !== false) || (rolePerms['sprint'] !== false) || (rolePerms['kanban'] !== false);
    }

    return rolePerms[moduleKey] !== false;
  }, [permissions]);

  const contextValue = useMemo(() => ({
    permissions,
    loadingPermissions,
    refreshPermissions: fetchPermissions,
    hasPermission,
  }), [permissions, loadingPermissions, fetchPermissions, hasPermission]);

  return (
    <PermissionContext.Provider value={contextValue}>
      {children}
    </PermissionContext.Provider>
  );
};

export const usePermissions = () => {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermissions must be used within a PermissionProvider');
  }
  return context;
};

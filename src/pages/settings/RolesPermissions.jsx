import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Briefcase,
  UserCheck,
  Check,
  Save,
} from '@/icons/pageIcons';
import Badge from '../../components/common/Badge';
import PageSkeleton from '../../components/common/PageSkeleton';
import api from '../../services/api';
import { usePermissions } from '../../context/PermissionContext';

const ROLES = ['MANAGER', 'HR', 'TL', 'EMPLOYEE'];

const ROLE_LABELS = {
  MANAGER: 'Manager',
  HR: 'HR',
  TL: 'Team Lead',
  EMPLOYEE: 'Employee',
};

const PERMISSION_MODULES = [
  {
    key: 'dashboard',
    name: 'Dashboard',
    description: 'Access to dashboard and summary information',
  },
  {
    key: 'employees',
    name: 'Employees',
    description: 'View and manage employee details',
  },
  {
    key: 'attendance',
    name: 'Attendance & Clock-In / Out',
    description: 'View attendance and daily time records',
  },
  {
    key: 'leave',
    name: 'Leave & Time-off',
    description: 'Apply and view leave requests',
  },
  {
    key: 'leave_approval',
    name: 'Leave Approval',
    description: 'Approve or reject employee leave requests',
  },
  {
    key: 'tasks',
    name: 'Tasks',
    description: 'View and manage assigned tasks',
  },
  {
    key: 'sprint',
    name: 'Sprint Plan',
    description: 'View and manage sprint activities',
  },
  {
    key: 'kanban',
    name: 'Kanban Board',
    description: 'View and manage Kanban task board',
  },
  {
    key: 'projects',
    name: 'Projects',
    description: 'View and manage project information',
  },
  {
    key: 'customers',
    name: 'Customers',
    description: 'View and manage customer accounts',
  },
  {
    key: 'finance',
    name: 'Finance & Expenses',
    description: 'Access financial ledgers and operating expenses',
  },
  {
    key: 'products',
    name: 'Products & Inventory',
    description: 'Manage product catalog and inventory',
  },
  {
    key: 'services',
    name: 'Services',
    description: 'Manage client services and engagements',
  },
  {
    key: 'salary',
    name: 'Salary & Compensation',
    description: 'View salary and compensation information',
  },
  {
    key: 'reports',
    name: 'Reports',
    description: 'View and export business reports',
  },
  {
    key: 'calendar',
    name: 'Calendar & Meetings',
    description: 'View company events and meetings',
  },
  {
    key: 'messages',
    name: 'Team Chats',
    description: 'Access team communication and direct messaging',
  },
  {
    key: 'notifications',
    name: 'Notifications',
    description: 'View system alerts, leave updates and task notifications',
  },
  {
    key: 'profile',
    name: 'Personal Profile',
    description: 'View and update personal profile',
  },
  {
    key: 'settings',
    name: 'System Settings',
    description: 'Manage application settings',
  },
];

/*
 * Default permissions.
 *
 * true  = role can access
 * false = role cannot access
 */
const DEFAULT_PERMISSIONS = {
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
    salary: false,
    reports: true,
    calendar: true,
    messages: true,
    profile: true,
    settings: false,
    notifications: true,
  },

  HR: {
    dashboard: true,
    employees: true,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: false,
    sprint: false,
    kanban: false,
    projects: false,
    salary: true,
    reports: true,
    calendar: true,
    messages: true,
    profile: true,
    settings: false,
    notifications: true,
  },

  TL: {
    dashboard: true,
    employees: false,
    attendance: true,
    leave: true,
    leave_approval: true,
    tasks: true,
    sprint: true,
    kanban: true,
    projects: true,
    salary: false,
    reports: false,
    calendar: true,
    messages: true,
    profile: true,
    settings: false,
    notifications: true,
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
    salary: false,
    reports: false,
    calendar: true,
    messages: true,
    profile: true,
    settings: false,
    notifications: true,
  },
};

export const RolesPermissions = () => {
  const { refreshPermissions } = usePermissions();
  const [permissions, setPermissions] = useState(DEFAULT_PERMISSIONS);
  const [newRoleName, setNewRoleName] = useState('');
  const [roleError, setRoleError] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const allRoles = React.useMemo(() => {
    const list = [...ROLES];
    if (permissions && typeof permissions === 'object') {
      Object.keys(permissions).forEach((r) => {
        const upper = r.toUpperCase();
        if (
          !['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE'].includes(upper) &&
          !list.includes(upper)
        ) {
          list.push(upper);
        }
      });
    }
    return list;
  }, [permissions]);


  const loadPermissions = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/settings/permissions');
      console.log('Permissions loaded from backend:', response);
      const matrix = response?.permissions || response;
      if (matrix && typeof matrix === 'object') {
        setPermissions((prev) => ({
          ...prev,
          ...matrix,
        }));
      }
    } catch (error) {
      console.error('Failed to load permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPermissions();
  }, []);


  /*
   * Handle checkbox change
   */
  const handlePermissionChange = (role, moduleKey) => {
    setPermissions((previousPermissions) => {
      const rolePerms = previousPermissions?.[role] || {};
      return {
        ...previousPermissions,
        [role]: {
          ...rolePerms,
          [moduleKey]: !rolePerms[moduleKey],
        },
      };
    });
    setSaved(false);
  };

  const handleAddRole = (event) => {
    event.preventDefault();
    const role = newRoleName.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!role) {
      setRoleError('Enter a valid role name.');
      return;
    }
    if (['SUPERADMIN', 'SUPERADMINISTRATOR', 'ADMIN', 'ADMINISTRATOR'].includes(role.replace(/_/g, ''))) {
      setRoleError('Admin and Super Admin are reserved roles and cannot be created here.');
      return;
    }
    if (role.length > 50) {
      setRoleError('Role name must be 50 characters or fewer.');
      return;
    }
    if (allRoles.includes(role)) {
      setRoleError('This role already exists.');
      return;
    }

    setPermissions((previous) => ({
      ...previous,
      [role]: Object.fromEntries(PERMISSION_MODULES.map(({ key }) => [key, false])),
    }));
    setNewRoleName('');
    setRoleError('');
    setSaved(false);
  };

  
 const handleSavePermissions = async () => {
  try {
    setSaving(true);
    setSaved(false);

    const response = await api.put(
      '/api/settings/permissions/matrix',
      {
        permissions: permissions
      }
    );

    console.log('Permissions saved:', response);

    const matrix = response?.permissions || response;
    if (matrix && typeof matrix === 'object') {
      setPermissions((prev) => ({
        ...prev,
        ...matrix,
      }));
    }

    setSaved(true);
    await refreshPermissions();

    setTimeout(() => {
      setSaved(false);
    }, 3000);

  } catch (error) {
    console.error('Save permissions error:', error);

    alert(
      error.message || 'Failed to save permissions'
    );
  } finally {
    setSaving(false);
  }
};
  /*
   * Enable / disable all permissions for one role
   */
  const handleToggleAll = (role) => {
    const rolePerms = permissions?.[role] || {};
    const allEnabled = PERMISSION_MODULES.every(
      (module) => Boolean(rolePerms[module.key])
    );

    const updatedRolePermissions = {};

    PERMISSION_MODULES.forEach((module) => {
      updatedRolePermissions[module.key] = !allEnabled;
    });

    setPermissions((previousPermissions) => ({
      ...previousPermissions,
      [role]: updatedRolePermissions,
    }));

    setSaved(false);
  };

  if (loading) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-purple-600 dark:text-purple-400" />

          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
            Role-Based Access Control
          </h3>
        </div>
      </div>

      <form onSubmit={handleAddRole} className="flex flex-col sm:flex-row sm:items-end gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex-1 max-w-md">
          <label htmlFor="new-role-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Create a role</label>
          <input
            id="new-role-name"
            value={newRoleName}
            onChange={(event) => { setNewRoleName(event.target.value); setRoleError(''); }}
            placeholder="e.g. Quality Analyst"
            maxLength={50}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
          {roleError && <p role="alert" className="mt-1 text-xs text-red-600">{roleError}</p>}
        </div>
        <button type="submit" className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Add Role</button>
        <p className="text-xs text-slate-500 dark:text-slate-400">New roles start with all module access disabled. Configure permissions below, then save.</p>
      </form>

      {/* Role Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

        {/* Manager */}
        <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-600" />

            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Manager
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Team and operational management
          </p>
        </div>

        {/* HR */}
        <div className="p-4 rounded-xl border border-pink-500/20 bg-pink-500/5">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-pink-600" />

            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              HR
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Employee and HR management
          </p>
        </div>

        {/* TL */}
        <div className="p-4 rounded-xl border border-orange-500/20 bg-orange-500/5">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-orange-600" />

            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Team Lead
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Team and sprint management
          </p>
        </div>

        {/* Employee */}
        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />

            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Employee
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Operational employee access
          </p>
        </div>
      </div>

      {/* Permission Matrix */}
      <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">

        <table className="w-full text-left text-xs">

          {/* Header */}
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80">

            <tr>

              <th className="py-4 px-4 min-w-[300px]">
                <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  System Module
                </span>
              </th>

              {allRoles.map((role) => (
                <th
                  key={role}
                  className="py-4 px-4 text-center min-w-[130px]"
                >
                  <div className="font-bold text-slate-700 dark:text-slate-200">
                    {ROLE_LABELS[role] || role}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleAll(role)}
                    className="mt-1 text-[10px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-400"
                  >
                    Toggle all
                  </button>
                </th>
              ))}

            </tr>

          </thead>

          {/* Body */}
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">

            {PERMISSION_MODULES.map((module) => (

              <tr
                key={module.key}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >

                {/* Module */}
                <td className="py-4 px-4">

                  <div className="font-bold text-slate-900 dark:text-slate-100">
                    {module.name}
                  </div>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {module.description}
                  </div>

                </td>

                {/* Role Checkboxes */}
                {allRoles.map((role) => {
                  const isChecked = Boolean(permissions?.[role]?.[module.key]);
                  return (
                    <td
                      key={role}
                      className="py-4 px-4 text-center"
                    >

                      <label className="inline-flex items-center justify-center cursor-pointer">

                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            handlePermissionChange(
                              role,
                              module.key
                            )
                          }
                          className="sr-only peer"
                        />

                        <span
                          className="
                            w-6 h-6
                            rounded-md
                            border-2
                            border-slate-300
                            dark:border-slate-600
                            flex
                            items-center
                            justify-center
                            transition-all
                            peer-checked:bg-indigo-600
                            peer-checked:border-indigo-600
                            peer-focus:ring-2
                            peer-focus:ring-indigo-500/30
                          "
                        >

                          {isChecked && (
                            <Check className="w-4 h-4 text-white" />
                          )}

                        </span>

                      </label>

                    </td>
                  );
                })}

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      {/* Save Section */}
      <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">

        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Permission Configuration
          </p>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Changes will determine which modules each role can access.
          </p>
        </div>

        <div className="flex items-center gap-3">

          {saved && (
            <Badge variant="success" size="sm">
              Saved
            </Badge>
          )}

          <button
             type="button"
             onClick={handleSavePermissions}
             disabled={saving}
             className="
             inline-flex
             items-center
             gap-2
             px-4
             py-2
            rounded-lg
            bg-indigo-600
            hover:bg-indigo-700
            disabled:opacity-50
            disabled:cursor-not-allowed
            text-white
            text-sm
            font-semibold
            transition-colors">
            <Save className="w-4 h-4" />

          {saving ? 'Saving...' : 'Save Permissions'}
          </button>

        </div>

      </div>

      {/* Super Admin Information */}
      <div className="p-5 rounded-2xl bg-purple-500/5 border border-purple-500/20">

        <div className="flex items-center gap-2">

          <ShieldCheck className="w-5 h-5 text-purple-600 dark:text-purple-400" />

          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Super Administrator
          </h4>

          <Badge variant="primary" size="sm">
            Master Authority
          </Badge>

        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
          Super Admin automatically has full access to every module and
          cannot be restricted through this permission matrix. Super Admin
          can configure access for Manager, HR, Team Lead and Employee roles.
        </p>

      </div>

    </div>
  );
};

export default RolesPermissions;

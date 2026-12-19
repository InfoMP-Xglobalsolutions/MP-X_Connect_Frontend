import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Plus, X } from 'lucide-react';
import { useSidebar } from '../../context/SidebarContext';
import { usePermissions } from '../../context/PermissionContext';
import { NAVIGATION_ITEMS } from '../../constants/navigation';
import { cn } from '../../utils/cn';
import { getNavIcon } from '../../utils/navIcons';
import { openOrFocusMessages, MESSAGES_WINDOW_NAME } from '../../utils/navigation';
import Logo from '../common/Logo';

export const MobileMenu = () => {
  const { mobileOpen, closeMobileMenu, openAddEmployeeModal } = useSidebar();
  const { hasPermission } = usePermissions();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || 'SUPER_ADMIN').toUpperCase();
  const unreadMessageCount = useSelector((state) => state.messages?.unreadCount || 0);

  if (!mobileOpen) return null;

  const renderIcon = (iconName) => {
    const IconComponent = getNavIcon(iconName);
    return <IconComponent className="w-5 h-5 shrink-0" />;
  };

  const isRoleAllowed = (allowedRoles, role) => {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    const r = (role || 'EMPLOYEE').toUpperCase().trim();
    if (r === 'SUPER_ADMIN' || r === 'ADMIN') return true;
    if (allowedRoles.includes(r)) return true;
    // Any custom role is considered general workforce staff
    if (allowedRoles.includes('EMPLOYEE')) return true;
    if ((r === 'TL' || r === 'TEAM_LEAD' || r === 'TEAM LEAD') && (allowedRoles.includes('TL') || allowedRoles.includes('TEAM_LEAD'))) return true;
    if (r === 'HR' && allowedRoles.includes('HR')) return true;
    if ((r === 'MANAGER' || r === 'PROJECT MANAGER') && allowedRoles.includes('MANAGER')) return true;
    return false;
  };

  // Helper to determine if an individual leaf or action item is accessible
  const isItemAccessible = (item) => {
    if (item.id === 'admin-panel') return userRole === 'SUPER_ADMIN';
    if (item.id === 'audit-log') return userRole === 'SUPER_ADMIN';
    if (userRole === 'SUPER_ADMIN' || userRole === 'ADMIN') return true;

    // 1. Dynamic RBAC permission check: if moduleKey is defined, check dynamic permission
    if (item.moduleKey) {
      return hasPermission(userRole, item.moduleKey);
    }

    // 2. Role check: if item restricts roles without moduleKey
    if (item.roles && item.roles.length > 0 && !isRoleAllowed(item.roles, userRole)) {
      return false;
    }

    return true;
  };

  // Filter navigation items by role and dynamic permission matrix
  const accessibleItems = NAVIGATION_ITEMS.map((item) => {
    if (item.children && item.children.length > 0) {
      const accessibleChildren = item.children.filter((child) => isItemAccessible(child));
      if (accessibleChildren.length > 0) {
        return { ...item, children: accessibleChildren };
      }
      if (isItemAccessible(item)) {
        return { ...item, children: [] };
      }
      return null;
    }
    return isItemAccessible(item) ? item : null;
  }).filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm animate-fade-in"
        onClick={closeMobileMenu}
      />

      {/* Drawer Content */}
      <div className="relative w-4/5 max-w-xs bg-[#2E2657] border-r border-white/10 shadow-2xl h-full flex flex-col z-10 animate-slide-up text-white">
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white shadow-sm flex items-center justify-center p-1 shrink-0">
              <Logo size="lg" markClassName="w-[36px] h-[30px]" showText={false} symbolOnly={true} onWhiteBackground={true} />
            </div>
            <div className="flex items-center text-[16px] tracking-tight text-white antialiased">
              <span className="font-semibold text-white">MP-X</span>
              <span className="mx-2 font-light text-white/40">|</span>
              <span className="font-medium text-white">Connect</span>
            </div>
          </div>
          <button
            onClick={closeMobileMenu}
            aria-label="Close navigation menu"
            title="Close navigation menu"
            className="p-1.5 min-w-[28px] min-h-[28px] rounded-xl text-[#DEDFE9] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Links */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {accessibleItems.map((item) => {
            const hasChildren = item.children && item.children.length > 0;
            const isParentActive = hasChildren
              ? item.children.some(child => location.pathname === child.path)
              : location.pathname === item.path;

            return (
              <div key={item.id} className="space-y-1">
                {item.id === 'messages' ? (
                  <a
                    href="#/messages"
                    target={MESSAGES_WINDOW_NAME}
                    onClick={(e) => {
                      e.preventDefault();
                      closeMobileMenu();
                      openOrFocusMessages(navigate);
                    }}
                    className={cn(
                      'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors text-[#DEDFE9] hover:bg-white/10 hover:text-white cursor-pointer'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {renderIcon(item.icon)}
                      <span>{item.label}</span>
                    </div>
                    {(() => {
                      const effectiveBadge =
                        unreadMessageCount > 0 ? (unreadMessageCount > 99 ? '99+' : String(unreadMessageCount)) : null;

                      if (effectiveBadge) {
                        return (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-[#7D6BF4] text-white">
                            {effectiveBadge}
                          </span>
                        );
                      }
                      return null;
                    })()}
                  </a>
                ) : (
                  <NavLink
                    to={item.path}
                    onClick={closeMobileMenu}
                    className={cn(
                      'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors',
                      isParentActive
                        ? 'bg-[#7D6BF4] text-white font-semibold shadow-sm'
                        : 'text-[#DEDFE9] hover:bg-white/10 hover:text-white'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {renderIcon(item.icon)}
                      <span>{item.label}</span>
                    </div>
                    {(() => {
                      const effectiveBadge =
                        item.id === 'messages'
                          ? (unreadMessageCount > 0 ? (unreadMessageCount > 99 ? '99+' : String(unreadMessageCount)) : null)
                          : item.badge;

                      if (effectiveBadge) {
                        return (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-[#7D6BF4] text-white">
                            {effectiveBadge}
                          </span>
                        );
                      }
                      return null;
                    })()}
                  </NavLink>
                )}

                {hasChildren && (
                  <div className="pl-9 space-y-1 py-1">
                    {item.children.map((sub) => {
                      const canCreateProject = item.id === 'projects' && (userRole === 'SUPER_ADMIN' || userRole === 'ADMIN' || userRole === 'SUPERADMIN');
                      const canAddEmployee = item.id === 'employees' && (userRole === 'SUPER_ADMIN' || userRole === 'ADMIN');
                      return (
                        <div key={sub.id} className="flex items-center gap-1">
                          <NavLink
                            to={sub.path}
                            end={sub.path === item.path || ['/employees', '/projects', '/customers', '/finance', '/reports', '/products', '/services'].includes(sub.path)}
                            onClick={closeMobileMenu}
                            className={({ isActive }) =>
                              cn(
                                'flex-1 block px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors',
                                isActive
                                  ? 'text-[#7D6BF4] font-semibold'
                                  : 'text-[#DEDFE9] hover:text-white'
                              )
                            }
                          >
                            {sub.label}
                          </NavLink>
                          {canAddEmployee && sub.id === 'all-employees' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                closeMobileMenu();
                                openAddEmployeeModal();
                              }}
                              aria-label="Add employee"
                              title="Add employee"
                              className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          )}
                          {canCreateProject && sub.id === 'all-projects' && (
                            <NavLink
                              to="/projects/create"
                              onClick={closeMobileMenu}
                              aria-label="Create project"
                              title="Create project"
                              className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </NavLink>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;

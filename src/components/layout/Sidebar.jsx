import React, { useState, useEffect, useMemo, useCallback, startTransition } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { RotateCcw, PanelLeftClose, ChevronRight } from 'lucide-react';
import { useSidebar } from '../../context/SidebarContext';
import { usePermissions } from '../../context/PermissionContext';
import { NAVIGATION_ITEMS } from '../../constants/navigation';
import { fetchUnreadMessageCount } from '../../store/slices/messageSlice';
import { cn } from '../../utils/cn';
import { getNavIcon } from '../../utils/navIcons';
import { openOrFocusMessages } from '../../utils/navigation';
import api from '../../services/api';
import Logo from '../common/Logo';
import { useSidebarMenuOrder } from '../../hooks/useSidebarMenuOrder';

// Submenu icons map for sleek secondary rail items
const SUBITEM_ICONS = {
  // Employees
  'all-employees': 'Users',
  'employee-requests': 'FileText',
  'add-employee': 'UserPlus',
  attendance: 'Clock',
  leave: 'Calendar',
  performance: 'TrendingUp',

  // Clients / Customers
  'all-customers': 'Building',
  'add-customer': 'PlusCircle',
  'customer-reports': 'FileText',

  // Projects
  'all-projects': 'FolderKanban',
  'create-project': 'PlusCircle',
  'completed-projects': 'CheckCircle2',
  'project-reports': 'FileText',

  // Tasks
  'sprint-plan': 'Calendar',
  'add-sprint': 'PlusCircle',
  'kanban-board': 'Kanban',
  'closed-sprint': 'CheckSquare',

  // Finance
  'finance-overview': 'IndianRupee',
  revenue: 'TrendingUp',
  expenses: 'Receipt',
  transactions: 'History',

  // Products
  'all-products': 'Package',
  'add-product': 'PlusCircle',
  'product-reports': 'FileText',

  // Services
  'all-services': 'Wrench',
  'add-service': 'PlusCircle',
  'service-reports': 'FileText',

  // Reports
  'all-reports': 'FileSpreadsheet',
  'financial-reports': 'IndianRupee',
  'employee-reports': 'Users',
  'project-reports-link': 'FolderKanban',
  'customer-reports': 'Building',
  'product-reports-link': 'Package',
  'service-reports-link': 'Wrench',

  // Settings
  'settings-general': 'Sliders',
  'settings-appearance': 'Palette',
  'settings-security': 'ShieldCheck',
  'settings-notifications': 'Bell',
  'settings-roles': 'UserCog',
  'settings-integrations': 'Layers',
};

export const Sidebar = () => {
  const {
    activeSubmenu,
    setActiveSubmenu,
    setHasSubmenu,
    setCanShowSubmenu,
    isSubmenuClosed,
    setIsSubmenuClosed,
  } = useSidebar();
  const { hasPermission } = usePermissions();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || 'SUPER_ADMIN').toUpperCase();
  const unreadMessageCount = useSelector((state) => state.messages?.unreadCount || 0);
  const [employeeRequestCount, setEmployeeRequestCount] = useState(0);

  useEffect(() => {
    if (!['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      setEmployeeRequestCount(0);
      return undefined;
    }

    let isMounted = true;
    const refreshRequestCount = async () => {
      try {
        const rows = await api.get('/api/employees/approval-requests', { params: { _ts: Date.now() } });
        if (isMounted) setEmployeeRequestCount(Array.isArray(rows) ? rows.length : 0);
      } catch {
        // Keep the last known count when the API is temporarily unavailable.
      }
    };

    refreshRequestCount();
    const interval = window.setInterval(refreshRequestCount, 20000);
    window.addEventListener('mpx_employee_requests_changed', refreshRequestCount);
    return () => {
      isMounted = false;
      window.clearInterval(interval);
      window.removeEventListener('mpx_employee_requests_changed', refreshRequestCount);
    };
  }, [userRole]);

  const currentUserId =
    user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN'
      ? 'admin_01'
      : (user?.employee_id || user?.id || 'admin_01');

  useEffect(() => {
    if (!user || location.pathname === '/messages') return;
    dispatch(fetchUnreadMessageCount(currentUserId));
  }, [dispatch, currentUserId, user, location.pathname]);

  const renderIcon = (iconName, className = 'w-4 h-4', strokeWidth = 1.6) => {
    const IconComponent = getNavIcon(iconName);
    return (
      <IconComponent
        className={cn(className, 'shrink-0 transition-transform duration-200')}
        strokeWidth={strokeWidth}
      />
    );
  };

  const isRoleAllowed = (allowedRoles, role) => {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    const r = (role || 'EMPLOYEE').toUpperCase().trim();
    if (r === 'SUPER_ADMIN' || r === 'ADMIN') return true;
    if (allowedRoles.includes(r)) return true;
    if ((r === 'TL' || r === 'TEAM_LEAD' || r === 'TEAM LEAD') && (allowedRoles.includes('TL') || allowedRoles.includes('TEAM_LEAD'))) return true;
    if (r === 'HR' && allowedRoles.includes('HR')) return true;
    if ((r === 'MANAGER' || r === 'PROJECT MANAGER') && allowedRoles.includes('MANAGER')) return true;
    return false;
  };

  // Helper to determine if an individual leaf or action item is accessible
  const isItemAccessible = useCallback((item) => {
    if (item.id === 'admin-panel') return userRole === 'SUPER_ADMIN';
    if (item.id === 'audit-log') return ['SUPER_ADMIN', 'ADMIN'].includes(userRole);
    if (userRole === 'SUPER_ADMIN' || userRole === 'ADMIN') return true;

    if (item.roles && item.roles.length > 0 && !isRoleAllowed(item.roles, userRole)) {
      return false;
    }

    if (item.moduleKey && !hasPermission(userRole, item.moduleKey)) {
      return false;
    }

    return true;
  }, [userRole, hasPermission]);

  // Filter navigation items by role and dynamic permission matrix
  const accessibleItems = useMemo(() => {
    return NAVIGATION_ITEMS.map((item) => {
      // 1. If the top-level navigation item itself is not accessible to this role, exclude it completely
      if (!isItemAccessible(item)) {
        return null;
      }

      // 2. If it has children, filter children by access
      if (item.children && item.children.length > 0) {
        const accessibleChildren = item.children.filter((child) => isItemAccessible(child));
        if (accessibleChildren.length > 0) {
          return { ...item, children: accessibleChildren };
        }
        if (!item.path) {
          return null;
        }
        return { ...item, children: [] };
      }
      return item;
    }).filter(Boolean);
  }, [isItemAccessible]);

  const {
    orderedItems,
    draggedItemId,
    dragOverItemId,
    dropPosition,
    justDroppedId,
    isCustomized,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleDragEnd,
    resetOrder,
  } = useSidebarMenuOrder(accessibleItems, user, userRole);

  // Sync active module with current route
  const currentActiveModuleId = useMemo(() => {
    // 1. Direct path or sub-path match
    const matchedItem = accessibleItems.find((item) => {
      if (item.path && (location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(`${item.path}/`)))) {
        return true;
      }
      if (item.children && item.children.length > 0) {
        return item.children.some(
          (child) =>
            location.pathname === child.path ||
            (child.path !== '/' && location.pathname.startsWith(`${child.path}/`))
        );
      }
      return false;
    });

    if (matchedItem) return matchedItem.id;
    if (location.pathname === '/' || location.pathname === '/dashboard') return 'dashboard';
    return activeSubmenu || 'dashboard';
  }, [accessibleItems, location.pathname, activeSubmenu]);

  // Submenu items for the active module
  const currentActiveItem = useMemo(() => {
    const activeId = activeSubmenu || currentActiveModuleId;
    return accessibleItems.find((it) => it.id === activeId);
  }, [accessibleItems, activeSubmenu, currentActiveModuleId]);

  const currentSubmenuItems = useMemo(() => {
    return currentActiveItem?.children || [];
  }, [currentActiveItem]);

  const hasSubmenuItems = useMemo(() => {
    return Boolean(currentSubmenuItems && currentSubmenuItems.length > 0);
  }, [currentSubmenuItems]);

  const hasSubmenu = hasSubmenuItems && !isSubmenuClosed;

  const [lastSubmenuItems, setLastSubmenuItems] = useState([]);

  useEffect(() => {
    if (currentSubmenuItems.length > 0) {
      setLastSubmenuItems(currentSubmenuItems);
    }
  }, [currentSubmenuItems]);

  const displaySubmenuItems = hasSubmenu ? currentSubmenuItems : lastSubmenuItems;

  useEffect(() => {
    if (setCanShowSubmenu) {
      setCanShowSubmenu(hasSubmenuItems);
    }
    if (setHasSubmenu) {
      setHasSubmenu(hasSubmenu);
    }
  }, [hasSubmenuItems, hasSubmenu, setCanShowSubmenu, setHasSubmenu]);

  const handleRailItemClick = (item) => {
    if (item.id === 'messages') {
      openOrFocusMessages(navigate);
      return;
    }

    const itemHasChildren = Boolean(item.children && item.children.length > 0);
    if (setCanShowSubmenu) {
      setCanShowSubmenu(itemHasChildren);
    }
    if (itemHasChildren) {
      const isSameModule = item.id === currentActiveModuleId && (activeSubmenu === item.id || !activeSubmenu);
      if (isSameModule) {
        const nextClosed = !isSubmenuClosed;
        setIsSubmenuClosed(nextClosed);
        if (setHasSubmenu) {
          setHasSubmenu(!nextClosed);
        }
      } else {
        setIsSubmenuClosed(false);
        if (setHasSubmenu) {
          setHasSubmenu(true);
        }
      }
      setActiveSubmenu(item.id);
      if (item.path) {
        startTransition(() => {
          navigate(item.path);
        });
      }
    } else {
      setIsSubmenuClosed(false);
      if (setHasSubmenu) {
        setHasSubmenu(false);
      }
      setActiveSubmenu(null);
      if (item.path) {
        startTransition(() => {
          navigate(item.path);
        });
      }
    }
  };

  return (
    <aside className="hidden lg:block select-none">
      {/* 1. Permanently Fixed Top Brand Header: Logo + MP-X | Connect */}
      <div
        className={cn(
          'fixed top-0 left-0 h-16 z-40 flex items-center bg-[#2E2657] shrink-0 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
          hasSubmenu ? 'w-[278px]' : 'w-[68px]'
        )}
      >
        <NavLink
          to="/dashboard"
          className={cn(
            'w-full h-full flex items-center cursor-pointer group transition-colors duration-200 bg-white/10',
            hasSubmenu ? 'px-4 gap-3' : 'justify-center gap-0'
          )}
          title="MP-X Connect"
          aria-label="MP-X Connect Home"
        >
          {/* Logo mark without permanent box background */}
          <div className="w-12 h-12 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
            <Logo size="xl" markClassName="w-[42px] h-[36px]" showText={false} symbolOnly={true} onDarkBackground={true} />
          </div>

          <div
            className={cn(
              "flex items-center text-[16.5px] tracking-tight text-white antialiased transition-[opacity,max-width,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden whitespace-nowrap",
              hasSubmenu
                ? "opacity-100 max-w-[180px] translate-x-0"
                : "opacity-0 max-w-0 -translate-x-2 pointer-events-none"
            )}
          >
            <span className="font-semibold text-white">MP-X</span>
            <span className="mx-2 font-light text-white/40 select-none text-[15px]">
              |
            </span>
            <span className="font-medium text-white">
              Connect
            </span>
          </div>
        </NavLink>
      </div>

      {/* 2. Column 1: Primary Vertical Rail (68px wide) */}
      <div
        className={cn(
          'fixed top-16 left-0 bottom-0 w-[68px] z-40 flex flex-col bg-[#2E2657]',
          hasSubmenu && 'border-r border-white/10'
        )}
      >
        <div className="flex-1 overflow-y-auto py-2.5 px-0.5 space-y-2 scrollbar-none">
          {orderedItems.map((item) => {
            const isModuleActive = currentActiveModuleId === item.id;
            const isBeingDragged = draggedItemId === item.id;
            const isDropTarget = dragOverItemId === item.id;
            const isJustDropped = justDroppedId === item.id;
            const itemLabel = (item.label || '').replace(/^My\s+/i, '');

            const effectiveBadge =
              item.id === 'messages'
                ? unreadMessageCount > 0
                  ? unreadMessageCount > 99
                    ? '99+'
                    : String(unreadMessageCount)
                  : null
                : item.badge;

            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(e, item)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => handleDragOver(e, item)}
                onDragLeave={(e) => handleDragLeave(e, item)}
                onDrop={(e) => handleDrop(e, item)}
                className={cn(
                  'relative rounded-xl transition-all duration-200 group/tile',
                  isBeingDragged &&
                    'opacity-30 scale-95 border-2 border-dashed border-primary-500/80 bg-primary-50/40',
                  isJustDropped && 'ring-2 ring-primary-500/80 scale-[1.02]'
                )}
              >
                {/* Drag drop top/bottom indicator */}
                {isDropTarget && dropPosition === 'top' && (
                  <div className="absolute -top-1 left-1 right-1 h-[2px] bg-primary-500 rounded-full z-30 animate-pulse" />
                )}
                {isDropTarget && dropPosition === 'bottom' && (
                  <div className="absolute -bottom-1 left-1 right-1 h-[2px] bg-primary-500 rounded-full z-30 animate-pulse" />
                )}

                <button
                  type="button"
                  onClick={() => handleRailItemClick(item)}
                  title={itemLabel}
                  aria-label={itemLabel}
                  className="w-full flex flex-col items-center justify-center py-1.5 px-0 text-center transition-colors duration-200 group cursor-pointer"
                >
                  {/* Icon Container */}
                  <div
                    className={cn(
                      'relative flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-200 mb-1',
                      isModuleActive
                        ? 'text-[#7D6BF4]'
                        : 'text-white group-hover:text-white group-hover:bg-white/10'
                    )}
                  >
                    {renderIcon(item.icon, 'w-6 h-6', isModuleActive ? 1.75 : 1.5)}

                    {effectiveBadge && (
                      <span
                        className={cn(
                          'absolute -top-1 -right-1 px-1 min-w-[14px] h-3.5 text-[8.5px] font-bold rounded-full leading-none flex items-center justify-center shadow-xs ring-2 ring-[#2E2657]',
                          item.id === 'messages'
                            ? 'bg-rose-500 text-white'
                            : item.badge === 'Pro'
                            ? 'bg-[#7D6BF4] text-white'
                            : 'bg-[#7D6BF4] text-white'
                        )}
                      >
                        {effectiveBadge}
                      </span>
                    )}
                  </div>

                  {/* Clean Uppercase Label Below */}
                  <span
                    className={cn(
                      'font-bold uppercase text-center block w-full px-0.5 transition-colors leading-[1.1] break-words',
                      itemLabel && itemLabel.length > 10
                        ? 'text-[7.5px] tracking-tighter'
                        : 'text-[8.5px] tracking-tight',
                      isModuleActive
                        ? 'text-[#7D6BF4]'
                        : 'text-white group-hover:text-white'
                    )}
                  >
                    {itemLabel}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Customized Menu Reset Button */}
        {isCustomized && (
          <div className="p-2 border-t border-white/10 flex justify-center shrink-0">
            <button
              type="button"
              onClick={resetOrder}
              title="Reset menu order to default"
              aria-label="Reset menu order to default"
              className="p-1.5 min-w-[24px] min-h-[24px] rounded-lg text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Reopen Sub-sidebar Tab on Left Edge of Page (visible when sub-sidebar is closed) */}
      {hasSubmenuItems && isSubmenuClosed && (
        <button
          type="button"
          onClick={() => setIsSubmenuClosed(false)}
          title="Open sub-sidebar"
          aria-label="Open sub-sidebar"
          className="hidden lg:flex fixed top-[78px] left-[68px] z-40 w-5 h-9 items-center justify-center rounded-r-lg bg-[#433C68] hover:bg-[#52497d] text-white shadow-md border border-l-0 border-white/15 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}

      {/* 3. Column 2: Secondary Submenu Panel (210px wide, GPU-accelerated slide behind Column 1) */}
      <div
        className={cn(
          'fixed top-16 left-[68px] bottom-0 w-[210px] z-30 flex flex-col bg-[#433C68] border-l border-white/10 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform',
          hasSubmenu
            ? 'translate-x-0 pointer-events-auto'
            : '-translate-x-full pointer-events-none'
        )}
      >
        <div className="flex items-center justify-between px-3 pt-3 pb-2 border-b border-white/10 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/75 truncate">
            {currentActiveItem?.label || 'Menu'}
          </span>
          <button
            type="button"
            onClick={() => setIsSubmenuClosed(true)}
            title="Close sub-sidebar"
            aria-label="Close sub-sidebar"
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
        <div className="w-[210px] shrink-0 flex-1 overflow-y-auto px-2 py-2.5 space-y-1 scrollbar-thin">
          {displaySubmenuItems.map((subItem) => {
            const isSubExactActive = location.pathname === subItem.path;
            const subIconName = SUBITEM_ICONS[subItem.id] || 'Circle';
            const SubIconComponent = getNavIcon(subIconName);

            return (
              <NavLink
                key={subItem.id}
                to={subItem.path}
                end={
                  subItem.path === '/dashboard' ||
                  [
                    '/employees',
                    '/employees/requests',
                    '/projects',
                    '/customers',
                    '/finance',
                    '/reports',
                    '/products',
                    '/services',
                    '/tasks/sprint',
                  ].includes(subItem.path) ||
                  currentSubmenuItems.some(
                    (other) => other.path !== subItem.path && other.path.startsWith(`${subItem.path}/`)
                  )
                }
                onClick={() => navigate(subItem.path)}
                className={({ isActive }) =>
                  cn(
                    'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer group',
                    isActive || isSubExactActive
                      ? 'bg-[#7D6BF4] text-white font-semibold shadow-xs shadow-purple-500/30'
                      : 'text-white hover:bg-white/10 hover:text-white'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <SubIconComponent
                      className={cn(
                        'w-4 h-4 shrink-0 transition-colors',
                        isActive || isSubExactActive
                          ? 'text-white'
                          : 'text-white group-hover:text-white'
                      )}
                      strokeWidth={isActive || isSubExactActive ? 1.75 : 1.5}
                    />
                    <span className="truncate">{subItem.label}</span>
                    {subItem.id === 'employee-requests' && employeeRequestCount > 0 && (
                      <span className="ml-auto min-w-5 rounded-full bg-rose-500 px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">
                        {employeeRequestCount > 99 ? '99+' : employeeRequestCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

import React, { lazy, Suspense, useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  Bell,
  Search,
  CheckCircle2,
  AlertTriangle,
  Info,
  LogOut,
  LogIn,
  Coffee,
  Utensils,
  User as UserIcon,
  Settings as SettingsIcon,
  HelpCircle,
  Key,
  FileText,
  IndianRupee,
  TrendingUp,
  PieChart,
  Users,
  Clock,
  Calendar,
  UserCheck,
  FolderKanban,
  Layers,
  CheckSquare,
  Building,
  Package,
  Box,
  Shield,
  Activity,
  Sparkles,
  MessageSquare,
  PlusCircle,
  Briefcase,
  ChevronRight,
  ChevronDown,
  X,
  ArrowUpRight,
} from '@/icons/pageIcons';
import { useSidebar } from '../../context/SidebarContext';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { useSelector, useDispatch } from 'react-redux';
import { setNotifications, markAsRead, markAllAsRead } from '../../store/slices/notificationSlice';
import { setAttendance, updateAttendance, addAttendance } from '../../store/slices/employeeSlice';
import api from '../../services/api';
import { notificationService } from '../../services/notificationService';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import { fetchUnreadMessageCount } from '../../store/slices/messageSlice';
import { getEmployeePresenceStatus } from '../../utils/employeeStatus';
import { formatTimeAgo, cn } from '../../utils/cn';

const UpdatePasswordModal = lazy(() => import('../common/UpdatePasswordModal'));
const NotificationDetailModal = lazy(() => import('../notifications/NotificationDetailModal'));
const CompactChatWidget = lazy(() => import('../messages/CompactChatWidget'));

const SEARCH_DIRECTORY = [
  // 1. Dashboard & Core Analytics
  { id: 'dash', title: 'Dashboard', subtitle: 'Overview, key operational metrics & executive KPIs', path: '/dashboard', category: 'Dashboard', keywords: ['dashboard', 'home', 'kpi', 'revenue', 'overview', 'metrics'], icon: 'Activity' },
  { id: 'analytics', title: 'Analytics', subtitle: 'System throughput, API latency & telemetry benchmarks', path: '/analytics', category: 'Analytics', keywords: ['analytics', 'telemetry', 'api', 'latency', 'system', 'benchmarks'], icon: 'Activity' },
  { id: 'ai-insights', title: 'AI Insights', subtitle: 'Predictive intelligence & automated business recommendations', path: '/ai-insights', category: 'AI Insights', keywords: ['ai', 'ai insights', 'insights', 'intelligence', 'forecast', 'machine learning'], icon: 'Sparkles' },

  // 2. Employees Module
  { id: 'emp', title: 'Employees', subtitle: 'Workforce directory, team roles & employee profiles', path: '/employees', category: 'Employees', keywords: ['employees', 'staff', 'workforce', 'team', 'hr', 'directory', 'all employees'], icon: 'Users' },
  { id: 'emp-att', title: 'Attendance', subtitle: 'Clock-in logs, check-in history & overtime shifts', path: '/employees/attendance', category: 'Employees', keywords: ['attendance', 'clock in', 'timesheet', 'punch', 'overtime', 'shifts'], icon: 'Clock' },
  { id: 'emp-leave', title: 'Leave Requests', subtitle: 'Apply for leave, vacation days & approvals', path: '/employees/leave', category: 'Employees', keywords: ['leave', 'leave requests', 'vacation', 'time off', 'absence', 'sick leave'], icon: 'Calendar' },
  { id: 'emp-perf', title: 'Performance', subtitle: 'Employee appraisal scores, reviews & team rankings', path: '/employees/performance', category: 'Employees', keywords: ['performance', 'employee performance', 'appraisals', 'ratings', 'reviews', 'kpi'], icon: 'UserCheck' },
  { id: 'emp-add', title: 'Add Employee', subtitle: 'Register and onboard a new team member', path: '/employees/add', category: 'Employees', keywords: ['add employee', 'new staff', 'hire', 'onboard'], icon: 'PlusCircle' },

  // 3. Customers Module
  { id: 'cust', title: 'Clients', subtitle: 'Enterprise client directory, CRM accounts & contracts', path: '/customers', category: 'Clients', keywords: ['customers', 'all customers', 'clients', 'all clients', 'accounts', 'crm', 'companies'], icon: 'Building' },
  { id: 'cust-add', title: 'Add Client', subtitle: 'Register new enterprise client and billing tier', path: '/customers/add', category: 'Clients', keywords: ['add customer', 'add client', 'new client', 'register customer', 'register client'], icon: 'PlusCircle' },
  { id: 'cust-rep', title: 'Client Reports', subtitle: 'Client lifetime value (LTV), acquisition & retention', path: '/reports/customers', category: 'Reports', keywords: ['customer reports', 'client reports', 'client report', 'ltv', 'churn'], icon: 'FileText' },

  // 4. Projects Module
  { id: 'proj', title: 'Projects', subtitle: 'Strategic project deliverables, timelines & budgets', path: '/projects', category: 'Projects', keywords: ['projects', 'all projects', 'project list', 'deliverables', 'milestones'], icon: 'FolderKanban' },
  { id: 'proj-comp', title: 'Completed Projects', subtitle: 'Archived deliverables and completed project records', path: '/projects/completed', category: 'Projects', keywords: ['completed projects', 'archived projects', 'history'], icon: 'CheckSquare' },
  { id: 'proj-board', title: 'Kanban Board', subtitle: 'Interactive visual agile project workflow board', path: '/projects/board', category: 'Projects', keywords: ['kanban board', 'project kanban', 'project board', 'milestones', 'agile'], icon: 'Layers' },
  { id: 'proj-new', title: 'Create Project', subtitle: 'Initialize a new client or internal project workspace', path: '/projects/create', category: 'Projects', keywords: ['create project', 'new project', 'start project'], icon: 'PlusCircle' },
  { id: 'proj-rep-projects', title: 'Project Reports', subtitle: 'Milestone delivery rates, sprint completion & budget usage', path: '/projects/reports', category: 'Projects', keywords: ['project reports', 'delivery report', 'sprint metrics'], icon: 'FileText' },
  { id: 'proj-rep', title: 'Project Reports', subtitle: 'Milestone delivery rates, sprint completion & budget usage', path: '/reports/projects', category: 'Reports', keywords: ['project reports', 'delivery report', 'sprint metrics'], icon: 'FileText' },

  // 5. Tasks Module
  { id: 'task', title: 'Tasks', subtitle: 'Sprint plan, kanban workflow & closed sprint reviews', path: '/tasks', category: 'Tasks', keywords: ['tasks', 'sprint plan', 'closed sprint', 'kanban', 'tickets', 'backlog', 'todo', 'issues'], icon: 'CheckSquare' },
  { id: 'task-sprint', title: 'Sprint Plan', subtitle: 'Agile sprint planning, capacity allocation & roadmap', path: '/tasks/sprint', category: 'Tasks', keywords: ['sprint', 'sprint plan', 'roadmap', 'capacity', 'planning'], icon: 'Layers' },
  { id: 'task-board', title: 'Task Board', subtitle: 'Sprint task board with Todo, In Progress & Done columns', path: '/tasks/board', category: 'Tasks', keywords: ['task board', 'sprint board', 'kanban'], icon: 'FolderKanban' },

  // 6. Finance Module
  { id: 'fin', title: 'Finance', subtitle: 'Ledger overview, cash flow & financial telemetry', path: '/finance', category: 'Finance', keywords: ['finance', 'ledger overview', 'cash flow', 'accounting', 'balance', 'ledger'], icon: 'IndianRupee' },
  { id: 'fin-rev', title: 'Revenue Streams', subtitle: 'Monthly income trajectories, recurring fees & margins', path: '/finance/revenue', category: 'Finance', keywords: ['revenue', 'revenue streams', 'income', 'earnings', 'margin', 'growth'], icon: 'TrendingUp' },
  { id: 'fin-exp', title: 'Operating Expenses', subtitle: 'Corporate expenditures, vendor invoices & spend', path: '/finance/expenses', category: 'Finance', keywords: ['operating expenses', 'expenses', 'spend', 'bills', 'cost', 'vendor'], icon: 'PieChart' },
  { id: 'fin-txn', title: 'General Ledger', subtitle: 'Itemized transaction records, receipts & invoices', path: '/finance/transactions', category: 'Finance', keywords: ['general ledger', 'transactions', 'invoices', 'receipts', 'payments', 'ledger'], icon: 'Briefcase' },

  // 7. Products Module
  { id: 'prod', title: 'Products', subtitle: 'Catalog items, product pricing & SKU listings', path: '/products', category: 'Products', keywords: ['products', 'product catalog', 'items', 'services', 'pricing', 'all products'], icon: 'Package' },
  { id: 'prod-add', title: 'Add Product', subtitle: 'Create a new product SKU and catalog entry', path: '/products/add', category: 'Products', keywords: ['add product', 'new item', 'new sku', 'create product'], icon: 'PlusCircle' },
  { id: 'prod-inv', title: 'Stock & Inventory', subtitle: 'Stock quantities, inventory levels & warehouse status', path: '/products/inventory', category: 'Products', keywords: ['stock & inventory', 'inventory', 'stock', 'warehouse', 'supplies', 'sku'], icon: 'Box' },
  { id: 'prod-rep', title: 'Product Reports', subtitle: 'SKU turnover, valuation & product movement analysis', path: '/reports/products', category: 'Reports', keywords: ['product reports', 'inventory report', 'valuation'], icon: 'FileText' },

  // 8. Communication & Planning
  { id: 'cal', title: 'Calendar', subtitle: 'Company schedule, client meetings & key calendar events', path: '/calendar', category: 'Calendar', keywords: ['calendar', 'events', 'schedule', 'meetings', 'agenda'], icon: 'Calendar' },
  { id: 'msg', title: 'Chats', subtitle: 'Real-time team chat, direct conversations & channels', path: '/messages', category: 'Chats', keywords: ['chats', 'messages', 'chat', 'direct message', 'team chat', 'conversations'], icon: 'MessageSquare' },
  { id: 'notif', title: 'Notifications', subtitle: 'Notification center, system alerts & approval updates', path: '/notifications', category: 'Notifications', keywords: ['notifications', 'notification center', 'alerts', 'inbox', 'updates'], icon: 'Bell' },
  { id: 'prof', title: 'My Profile', subtitle: 'Personal credentials, role details & account preferences', path: '/profile', category: 'Profile', keywords: ['my profile', 'profile', 'account', 'user profile', 'avatar'], icon: 'UserIcon' },

  // 9. Reports Hub
  { id: 'rep', title: 'Reports', subtitle: 'Executive reports hub and KPI export downloads', path: '/reports', category: 'Reports', keywords: ['reports', 'reports hub', 'report', 'export', 'download', 'pdf', 'excel', 'kpi'], icon: 'FileText' },
  { id: 'rep-fin', title: 'Financial Reports', subtitle: 'Certified balance sheets, profit & loss and GAAP reports', path: '/reports/financial', category: 'Reports', keywords: ['financial reports', 'finance report', 'audit', 'p&l', 'balance sheet'], icon: 'FileText' },
  { id: 'rep-emp', title: 'Employee Reports', subtitle: 'Headcount metrics, payroll summaries & attendance packages', path: '/reports/employees', category: 'Reports', keywords: ['employee reports', 'staff report', 'payroll', 'headcount'], icon: 'FileText' },

  // 10. Settings & Administration
  { id: 'set-gen', title: 'General Settings', subtitle: 'Workspace instance name, default timezone & currency', path: '/settings/general', category: 'Settings', keywords: ['general settings', 'settings', 'general', 'config', 'workspace', 'system'], icon: 'Settings' },
  { id: 'set-app', title: 'Appearance & Theme', subtitle: 'Dark/Light mode, theme customization & layout styles', path: '/settings/appearance', category: 'Settings', keywords: ['appearance', 'theme', 'appearance & theme', 'dark mode', 'light mode'], icon: 'Sun' },
  { id: 'set-sec', title: 'Security & 2FA', subtitle: 'Two-factor authentication, security policies & session rules', path: '/settings/security', category: 'Settings', keywords: ['security', 'security & 2fa', '2fa', 'authentication', 'password', 'mfa'], icon: 'Key' },
  { id: 'set-notif', title: 'Notification Settings', subtitle: 'Email alert triggers, webhook notifications & preferences', path: '/settings/notifications', category: 'Settings', keywords: ['notification settings', 'email alerts', 'push alerts'], icon: 'Bell' },
  { id: 'set-role', title: 'Roles & Permissions', subtitle: 'Role-based access controls (RBAC) & user permission matrix', path: '/settings/roles', category: 'Settings', keywords: ['roles & permissions', 'roles', 'permissions', 'rbac', 'access', 'security'], icon: 'Shield' },
  { id: 'set-int', title: 'Integrations & API', subtitle: 'API gateways, webhooks & third-party platform connections', path: '/settings/integrations', category: 'Settings', keywords: ['integrations', 'integrations & api', 'api', 'webhooks'], icon: 'Activity' },
  { id: 'set-about', title: 'About & Legal', subtitle: 'System operational status, Privacy Policy, Terms of Service & Support', path: '/settings/about', category: 'Settings', keywords: ['about', 'privacy', 'terms', 'support', 'legal', 'license', 'system status'], icon: 'Info' },

  // 11. Admin Approvals & Updates
  { id: 'adm-lead', title: 'Lead / Employee Changes', subtitle: 'Review and approve role promotions and lead reassignments', path: '/admin/lead-employee-changes', category: 'Admin', keywords: ['lead changes', 'employee changes', 'lead / employee changes', 'lead', 'promotions'], icon: 'Shield' },
  { id: 'adm-budget', title: 'Budget Updates', subtitle: 'Review and approve department project budget adjustment requests', path: '/admin/budget-updates', category: 'Admin', keywords: ['budget updates', 'budget', 'budget approval', 'adjustments'], icon: 'IndianRupee' },
];

const EMPTY_ARRAY = [];

export const Navbar = () => {
  const { toggleMobileMenu, hasSubmenu } = useSidebar();
  const { isDark, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const notifications = useSelector((state) => state.notifications?.notifications) || EMPTY_ARRAY;
  const employees = useSelector((state) => state.employees?.employees) || EMPTY_ARRAY;
  const projects = useSelector((state) => state.projects?.projects) || EMPTY_ARRAY;
  const tasks = useSelector((state) => state.tasks?.tasks) || EMPTY_ARRAY;
  const customers = useSelector((state) => state.customers?.customers) || EMPTY_ARRAY;
  const attendance = useSelector((state) => state.employees?.attendance) || EMPTY_ARRAY;
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  const fetchAttendance = async () => {
    try {
      if (!sessionStorage.getItem('mpx_auth_token')) return;
// CHANGES
      let data;
// CHANGES
      try {
// CHANGES
        data = await api.get('/api/employees/attendance/today');
// CHANGES
      } catch {
// CHANGES
        data = await api.get('/api/employees/attendance/');
// CHANGES
      }
// CHANGES
      const mappedAttendance = (Array.isArray(data) ? data : []).map((item) => ({
// CHANGES
        id: item.id,
// CHANGES
        employeeId: item.employee_id,
// CHANGES
        employee_id: item.employee_id,
// CHANGES
        name: item.employee_name,
// CHANGES
        employee_name: item.employee_name,
// CHANGES
        date: item.attendance_date,
// CHANGES
        attendance_date: item.attendance_date,
// CHANGES
        checkIn: item.check_in,
// CHANGES
        check_in: item.check_in,
// CHANGES
        checkOut: item.check_out,
// CHANGES
        check_out: item.check_out,
// CHANGES
        shortBreakTime: item.short_break_time || '-',
// CHANGES
        short_break_time: item.short_break_time || '-',
// CHANGES
        mealTime: item.meal_time || '-',
// CHANGES
        meal_time: item.meal_time || '-',
// CHANGES
        breakStatus: item.break_status || 'None',
// CHANGES
        break_status: item.break_status || 'None',
// CHANGES
        hoursWorked: item.hours_logged,
// CHANGES
        regularHours: item.regular_hours,
// CHANGES
        overtimeHours: item.overtime_hours || 0,
// CHANGES
        status: item.status,
// CHANGES
      }));
// CHANGES
      dispatch(setAttendance(mappedAttendance));
    } catch (err) {
      console.error('Navbar attendance sync error:', err);
    }
  };

  // CHANGES
  const [isNetworkOnline, setIsNetworkOnline] = useState(
    // CHANGES
    typeof navigator !== 'undefined' ? navigator.onLine : true
  // CHANGES
  );

  // CHANGES
  useEffect(() => {
    // CHANGES
    const handleOnline = () => setIsNetworkOnline(true);
    // CHANGES
    const handleOffline = () => setIsNetworkOnline(false);
    // CHANGES
    window.addEventListener('online', handleOnline);
    // CHANGES
    window.addEventListener('offline', handleOffline);
    // CHANGES
    return () => {
      // CHANGES
      window.removeEventListener('online', handleOnline);
      // CHANGES
      window.removeEventListener('offline', handleOffline);
    // CHANGES
    };
  // CHANGES
  }, []);

  // CHANGES
  useEffect(() => {
    // CHANGES
    fetchAttendance();
    // CHANGES
    const handleAttendanceUpdated = () => {
      // CHANGES
      fetchAttendance();
    // CHANGES
    };
    // CHANGES
    window.addEventListener('mpx_attendance_updated', handleAttendanceUpdated);
    // CHANGES
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchAttendance();
    }, 60000);
    // CHANGES
    const handleFocus = () => fetchAttendance();
    // CHANGES
    window.addEventListener('focus', handleFocus);
    // CHANGES
    return () => {
      // CHANGES
      window.removeEventListener('mpx_attendance_updated', handleAttendanceUpdated);
      // CHANGES
      clearInterval(interval);
      // CHANGES
      window.removeEventListener('focus', handleFocus);
    // CHANGES
    };
  // CHANGES
  }, [user]);

  const getLocalDateStr = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = useMemo(() => getLocalDateStr(), []);

  const validIds = useMemo(() => {
    return [
      user?.employee_id,
      user?.empId,
      user?.id,
      user?.username,
    ].filter(Boolean).map((v) => String(v).trim().toLowerCase());
  }, [user]);

  // 1. Any currently OPEN shift (today or pending from yesterday/earlier where user forgot to check out)
  const myUnclosedRecord = useMemo(() => {
    return (
      (attendance || []).find((a) => {
        const aEmpId = String(a.employeeId || a.employee_id || '').trim().toLowerCase();
        return validIds.includes(aEmpId) && Boolean(a.checkIn) && !a.checkOut;
      }) || null
    );
  }, [attendance, validIds]);

  // 2. Today's attendance record (if any)
  const myTodayRecord = useMemo(() => {
    return (
      (attendance || []).find((a) => {
        const aEmpId = String(a.employeeId || a.employee_id || '').trim().toLowerCase();
        const aDate = String(a.date || a.attendance_date || '').slice(0, 10);
        return validIds.includes(aEmpId) && aDate === todayStr;
      }) || null
    );
  }, [attendance, validIds, todayStr]);

  // CHANGES
  // Single source of truth for current logged-in employee or admin presence and attendance status
  // CHANGES
  const userPresenceStatus = useMemo(() => {
    // CHANGES
    if (!user) return { avatarStatus: 'offline', label: 'Offline' };
    // CHANGES
    return getEmployeePresenceStatus({
      // CHANGES
      employee: {
        // CHANGES
        ...user,
        // CHANGES
        today_attendance: myUnclosedRecord || myTodayRecord,
      // CHANGES
      },
      // CHANGES
      attendanceList: attendance,
      // CHANGES
      currentUserId: user?.employee_id || user?.empId || user?.id,
      // CHANGES
      isOnline: isNetworkOnline,
    // CHANGES
    });
  // CHANGES
  }, [user, attendance, myUnclosedRecord, myTodayRecord, isNetworkOnline]);

  const authRole = (user?.role || '').toUpperCase();
  const isAdminRole = ['SUPER_ADMIN', 'ADMIN'].includes(authRole);
  const isAdminRoute = location.pathname.startsWith('/admin');
  const showPunchButtons = user && !isAdminRole && !isAdminRoute;
  const isDashboardPage = location.pathname === '/' || location.pathname === '/dashboard';
  const shiftCompletedToday = Boolean(myTodayRecord?.checkOut || myTodayRecord?.check_out);

  const handleAttendanceAction = async (endpoint, label, payload = {}) => {
    try {
      setAttendanceLoading(true);
      if (!sessionStorage.getItem('mpx_auth_token')) {
        throw new Error('Not authenticated. Please login again.');
      }

      const res = await api.post(`/api/employees/attendance/${endpoint}`, payload);
      const item = res?.attendance || res;

      if (item && item.id) {
        const mapped = {
          id: item.id,
          employeeId: item.employee_id,
          // CHANGES
          employee_id: item.employee_id,
          name: item.employee_name,
          // CHANGES
          employee_name: item.employee_name,
          date: String(item.attendance_date || '').slice(0, 10),
          // CHANGES
          attendance_date: item.attendance_date,
          checkIn: item.check_in,
          // CHANGES
          check_in: item.check_in,
          checkOut: item.check_out,
          // CHANGES
          check_out: item.check_out,
          shortBreakTime: item.short_break_time || '-',
          // CHANGES
          short_break_time: item.short_break_time || '-',
          mealTime: item.meal_time || '-',
          // CHANGES
          meal_time: item.meal_time || '-',
          breakStatus: item.break_status || 'None',
          // CHANGES
          break_status: item.break_status || 'None',
          hoursWorked: item.hours_logged,
          regularHours: item.regular_hours,
          overtimeHours: item.overtime_hours || 0,
          status: item.status,
        };

        const existing = (attendance || []).find((a) => a.id === mapped.id);
        if (existing) {
          dispatch(updateAttendance(mapped));
        } else {
          dispatch(addAttendance(mapped));
        }
      }
      await fetchAttendance();
      // CHANGES
      window.dispatchEvent(new CustomEvent('mpx_attendance_updated'));
    } catch (error) {
      console.error(`${label} error:`, error);
      const msg = error.response?.data?.detail || error.message || `Failed to process ${label}`;
      alert(msg);
    } finally {
      setAttendanceLoading(false);
    }
  };

  const [breakDropdownOpen, setBreakDropdownOpen] = useState(false);
  const breakDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (breakDropdownRef.current && !breakDropdownRef.current.contains(event.target)) {
        setBreakDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleStartBreak = async (duration, label) => {
    setBreakDropdownOpen(false);
    await handleAttendanceAction('break', `${label} Break`, { duration });
  };

  const handleEndBreak = async () => {
    setBreakDropdownOpen(false);
    await handleAttendanceAction('break', 'End Break');
  };

  const isOnBreak = Boolean(myUnclosedRecord?.breakStatus && myUnclosedRecord.breakStatus !== 'None');

  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const unreadCount = unreadNotifications.length;

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isUpdatePasswordOpen, setIsUpdatePasswordOpen] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
// CHANGES
  const chatButtonRef = useRef(null);

  const unreadChatCount = useSelector((state) => state.messages?.unreadCount || 0);
  const [isChatWidgetOpen, setIsChatWidgetOpen] = useState(false);
  const [hasOpenedChat, setHasOpenedChat] = useState(false);

  useEffect(() => {
    if (isChatWidgetOpen) {
      setHasOpenedChat(true);
    }
  }, [isChatWidgetOpen]);

// CHANGES
  const currentChatUserId = useMemo(() => {
// CHANGES
    return isAdminRole
// CHANGES
      ? 'admin_01'
// CHANGES
      : (user?.employee_id || user?.empId || user?.id || 'admin_01');
// CHANGES
  }, [isAdminRole, user]);

// CHANGES
  const currentChatUserName = useMemo(() => {
// CHANGES
    return user?.name || user?.username || (isAdminRole ? 'Administrator' : 'User');
// CHANGES
  }, [user, isAdminRole]);

// CHANGES
  useEffect(() => {
// CHANGES
    if (!currentChatUserId || location.pathname === '/messages') return;
// CHANGES
    dispatch(fetchUnreadMessageCount(currentChatUserId));
// CHANGES
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      dispatch(fetchUnreadMessageCount(currentChatUserId));
    }, 60000);
// CHANGES
    return () => clearInterval(interval);
// CHANGES
  }, [dispatch, currentChatUserId, location.pathname]);

  useEffect(() => {
    const fetchNotifications = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const userIdentifier = user?.email || user?.username || user?.name || '';
        const userKey = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'ADMIN' : (userIdentifier || user?.role || 'EMPLOYEE');
        const res = await notificationService.getNotifications(user?.role || '', userIdentifier);
        if (res) dispatch(setNotifications({ notifications: res, userKey }));
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [dispatch, user?.role, user?.name, user?.email, user?.username]);

  const handleMarkAllAsRead = async () => {
    try {
      const userKey = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'ADMIN' : (user?.name || user?.role || 'EMPLOYEE');
      await notificationService.markAllAsRead();
      dispatch(markAllAsRead(userKey));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      const userKey = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'ADMIN' : (user?.name || user?.role || 'EMPLOYEE');
      await notificationService.markAsRead(id);
      dispatch(markAsRead({ id, userKey }));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
        setIsSearchExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Filter and Rank Search Suggestions
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    // 1. Static Directory Matches
    const matchedPages = SEARCH_DIRECTORY.filter((item) => {
      if (item.id === 'proj-new' && !['SUPER_ADMIN', 'ADMIN', 'SUPERADMIN'].includes(authRole)) {
        return false;
      }
      const titleMatch = item.title.toLowerCase().includes(q);
      const subMatch = item.subtitle.toLowerCase().includes(q);
      const catMatch = item.category.toLowerCase().includes(q);
      const keywordMatch = (item.keywords || []).some((kw) => kw.toLowerCase().includes(q));
      return titleMatch || subMatch || catMatch || keywordMatch;
    });

    // Score & Rank: Prioritize items that START with the search term
    const sortedPages = [...matchedPages].sort((a, b) => {
      const aTitle = a.title.toLowerCase();
      const bTitle = b.title.toLowerCase();
      const aStarts = aTitle.startsWith(q) || aTitle.split(' ').some((w) => w.startsWith(q));
      const bStarts = bTitle.startsWith(q) || bTitle.split(' ').some((w) => w.startsWith(q));
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return 0;
    });

    // 2. Dynamic Live Entity Matches (Filter out empty/untitled records)
    const matchedEmployees = (employees || [])
      .filter((e) => e.name && e.name.trim() && e.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((e) => ({
        id: `emp-${e.id || e.employee_id}`,
        title: e.name,
        subtitle: `${e.job_role || e.designation || e.department || 'Employee'} • ${e.employee_id || ''}`,
        path: `/employees?search=${encodeURIComponent(e.name)}`,
        category: 'Employee',
        icon: 'Users',
      }));

    const matchedProjects = (projects || [])
      .filter((p) => {
        const title = (p.name || p.title || '').trim();
        return title && !title.toLowerCase().includes('untitled') && title.toLowerCase().includes(q);
      })
      .slice(0, 3)
      .map((p) => ({
        id: `proj-${p.id || p.project_id}`,
        title: p.name || p.title,
        subtitle: `${p.status || p.project_status || 'Active'} • Project`,
        path: `/projects`,
        category: 'Project',
        icon: 'FolderKanban',
      }));

    const matchedTasks = (tasks || [])
      .filter((t) => {
        const title = (t.title || '').trim();
        return title && !title.toLowerCase().includes('untitled') && title.toLowerCase().includes(q);
      })
      .slice(0, 3)
      .map((t) => ({
        id: `task-${t.id || t.task_id}`,
        title: t.title,
        subtitle: `Status: ${t.status || t.task_status || 'Todo'} • ${t.assignee ? `Assignee: ${t.assignee}` : 'Task'}`,
        path: `/tasks`,
        category: 'Task',
        icon: 'CheckSquare',
      }));

    const matchedCustomers = (customers || [])
      .filter((c) => {
        const name = (c.name || c.company || '').trim();
        return name && name.toLowerCase().includes(q);
      })
      .slice(0, 3)
      .map((c) => ({
        id: `cust-${c.id || c.customer_id}`,
        title: c.name || c.company,
        subtitle: `${c.plan || 'Enterprise'} Client Account`,
        path: `/customers`,
        category: 'Customer',
        icon: 'Building',
      }));

    return [...sortedPages, ...matchedEmployees, ...matchedProjects, ...matchedTasks, ...matchedCustomers];
  }, [searchQuery, employees, projects, tasks, customers]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  const handleSelectResult = (item) => {
    if (!item) return;
    navigate(item.path);
    setSearchQuery('');
    setSearchOpen(false);
    setIsSearchExpanded(false);
  };

  const handleKeyDown = (e) => {
    if (!searchOpen || searchResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (searchResults[selectedIndex]) {
        handleSelectResult(searchResults[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
      setIsSearchExpanded(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchResults.length > 0 && searchResults[selectedIndex]) {
      handleSelectResult(searchResults[selectedIndex]);
      return;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;

    if (q.includes('report')) {
      navigate('/reports');
    } else if (q.includes('revenue') || q.includes('finance') || q.includes('expense')) {
      navigate('/finance');
    } else if (q.includes('employee') || q.includes('staff')) {
      navigate('/employees');
    } else if (q.includes('project')) {
      navigate('/projects');
    } else if (q.includes('task')) {
      navigate('/tasks');
    } else if (q.includes('setting')) {
      navigate('/settings/general');
    } else {
      navigate(`/dashboard?q=${encodeURIComponent(searchQuery.trim())}`);
    }
    setSearchQuery('');
    setSearchOpen(false);
    setIsSearchExpanded(false);
  };

  const renderIcon = (iconName, className = 'w-4 h-4') => {
    switch (iconName) {
      case 'FileText': return <FileText className={className} />;
      case 'DollarSign':
      case 'IndianRupee': return <IndianRupee className={className} />;
      case 'TrendingUp': return <TrendingUp className={className} />;
      case 'PieChart': return <PieChart className={className} />;
      case 'Users': return <Users className={className} />;
      case 'Clock': return <Clock className={className} />;
      case 'Calendar': return <Calendar className={className} />;
      case 'UserCheck': return <UserCheck className={className} />;
      case 'FolderKanban': return <FolderKanban className={className} />;
      case 'Layers': return <Layers className={className} />;
      case 'CheckSquare': return <CheckSquare className={className} />;
      case 'Building': return <Building className={className} />;
      case 'Package': return <Package className={className} />;
      case 'Box': return <Box className={className} />;
      case 'Settings': return <SettingsIcon className={className} />;
      case 'Shield': return <Shield className={className} />;
      case 'Key': return <Key className={className} />;
      case 'Bell': return <Bell className={className} />;
      case 'Activity': return <Activity className={className} />;
      case 'Sparkles': return <Sparkles className={className} />;
      case 'MessageSquare': return <MessageSquare className={className} />;
      case 'PlusCircle': return <PlusCircle className={className} />;
      case 'UserIcon': return <UserIcon className={className} />;
      default: return <Search className={className} />;
    }
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
      case 'warning':
      case 'alert':
        return <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-primary-500 shrink-0" />;
    }
  };

  return (
    <>
      <header
        className={cn(
          "fixed top-0 right-0 left-0 lg:left-[68px] z-30 h-16 pr-3 sm:pr-6 pl-3 sm:pl-6 flex items-center justify-between transition-[padding-left,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] text-white",
          hasSubmenu ? "lg:pl-[234px] bg-[#433C68]" : "lg:pl-6 bg-[#2E2657]"
        )}
      >
      {/* Left: Mobile Toggle & Project Brand Title (When Sub-sidebar is collapsed/not open) */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={toggleMobileMenu}
          aria-label="Toggle navigation menu"
          title="Toggle navigation menu"
          className="lg:hidden p-2 rounded-xl text-white hover:bg-white/10 transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* On mobile (< lg) always keep MP-X | Connect visible; on desktop hide when sub-sidebar is expanded */}
        <div
          className={cn(
            "flex items-center text-[16px] sm:text-[17.5px] tracking-tight text-white antialiased select-none transition-[opacity,max-width,transform] duration-300 ease-in-out overflow-hidden whitespace-nowrap",
            !hasSubmenu
              ? "opacity-100 max-w-[200px] translate-x-0"
              : "opacity-100 max-w-[200px] translate-x-0 lg:opacity-0 lg:max-w-0 lg:-translate-x-3 lg:pointer-events-none"
          )}
        >
          <span className="font-semibold text-white">MP-X</span>
          <span className="mx-2 font-light text-white/60 select-none text-[15px]">
            |
          </span>
          <span className="font-medium text-white">
            Connect
          </span>
        </div>
      </div>

      {/* Right: Actions, Theme, Notifications & User Menu */}
      <div className="flex items-center gap-1 sm:gap-3 shrink-0">
        {/* Quick Attendance Punch Buttons (Hidden on Admin pages / for Admin roles) */}
        {showPunchButtons && (
          <div className="hidden sm:flex items-center gap-1.5 sm:gap-2 mr-1 sm:mr-2">
            {/* Check In */}
            <button
              type="button"
              onClick={() => handleAttendanceAction('check-in', 'Check-In')}
              disabled={attendanceLoading || Boolean(myUnclosedRecord) || shiftCompletedToday}
              className={cn(
                "inline-flex items-center justify-center font-medium text-xs bg-white/10 border border-white/15 text-white shadow-sm transition-all hover:bg-white/20 hover:border-white/25 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl",
                myUnclosedRecord && "bg-emerald-500/20 border-emerald-400/40 text-emerald-200",
                isDashboardPage ? "gap-2 px-3 py-1.5" : "p-2"
              )}
              title={
                shiftCompletedToday
                  ? 'Your attendance shift is already complete today'
                  : myUnclosedRecord
                  ? (myUnclosedRecord.date !== todayStr
                      ? `Please check out previous shift (${myUnclosedRecord.date}) first`
                      : 'Currently checked in')
                  : 'Check In'
              }
            >
              <LogIn className="w-4 h-4 text-emerald-400 shrink-0" />
              {isDashboardPage && <span className="text-white font-medium">Check In</span>}
            </button>

            {/* Unified Break with Duration Dropdown (15m, 30m, 45m, 60m) */}
            {isOnBreak ? (
              <button
                type="button"
                onClick={handleEndBreak}
                disabled={attendanceLoading}
                className={cn(
                  "inline-flex items-center justify-center font-medium text-xs bg-amber-500/25 border border-amber-400/50 text-amber-200 shadow-sm transition-all hover:bg-amber-500/35 rounded-xl ring-2 ring-amber-400/30 animate-pulse",
                  isDashboardPage ? "gap-2 px-3 py-1.5" : "p-2"
                )}
                title="Currently on break. Click to end break."
              >
                <Coffee className="w-4 h-4 text-amber-400 shrink-0" />
                {isDashboardPage && (
                  <span>
                    {myUnclosedRecord?.breakStatus && myUnclosedRecord.breakStatus !== 'None'
                      ? (myUnclosedRecord.breakStatus === 'Short Break' || myUnclosedRecord.breakStatus === 'Meal Break'
                          ? 'End Break'
                          : `End ${myUnclosedRecord.breakStatus}`)
                      : 'End Break'}
                  </span>
                )}
              </button>
            ) : (
              <div className="relative" ref={breakDropdownRef}>
                <button
                  type="button"
                  onClick={() => setBreakDropdownOpen((prev) => !prev)}
                  disabled={attendanceLoading || !myUnclosedRecord || myUnclosedRecord.date !== todayStr}
                  className={cn(
                    "inline-flex items-center justify-center font-medium text-xs bg-white/10 border border-white/15 text-white shadow-sm transition-all hover:bg-white/20 hover:border-white/25 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl",
                    isDashboardPage ? "gap-2 px-3 py-1.5" : "p-2"
                  )}
                  title={
                    !myUnclosedRecord
                      ? 'Check In required first'
                      : (myUnclosedRecord.date !== todayStr
                          ? `Please check out previous shift (${myUnclosedRecord.date}) first`
                          : 'Take a break (15m, 30m, 45m, 60m)')
                  }
                >
                  <Coffee className="w-4 h-4 text-amber-400 shrink-0" />
                  {isDashboardPage && (
                    <>
                      <span className="text-white font-medium">Break</span>
                      <span className="h-3.5 w-px bg-white/20" />
                      <ChevronDown className={cn("w-3.5 h-3.5 text-white/60 transition-transform duration-200", breakDropdownOpen && "rotate-180")} />
                    </>
                  )}
                </button>

                {breakDropdownOpen && (
                  <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-[#2E2657] border border-white/15 shadow-xl py-1.5 z-50 text-white animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-1.5 border-b border-white/10 text-[10px] font-semibold text-[#DEDFE9]/60 uppercase tracking-wider">
                      Break Duration
                    </div>
                    {[
                      { duration: 15, label: '15 mins', desc: 'Short Break' },
                      { duration: 30, label: '30 mins', desc: 'Tea Break' },
                      { duration: 45, label: '45 mins', desc: 'Extended Break' },
                      { duration: 60, label: '60 mins', desc: 'Meal Break' },
                    ].map((item) => (
                      <button
                        key={item.duration}
                        type="button"
                        onClick={() => handleStartBreak(item.duration, item.label)}
                        className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-[#DEDFE9] hover:bg-amber-500/20 hover:text-amber-300 transition-colors text-left"
                      >
                        <span className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span>{item.label}</span>
                        </span>
                        <span className="text-[10px] text-white/50 font-normal">{item.desc}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Check Out */}
            <button
              type="button"
              onClick={() => handleAttendanceAction('check-out', 'Check-Out')}
              disabled={attendanceLoading || !myUnclosedRecord}
              className={cn(
                "inline-flex items-center justify-center font-medium text-xs bg-white/10 border border-white/15 text-white shadow-sm transition-all hover:bg-white/20 hover:border-white/25 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl",
                isDashboardPage ? "gap-2 px-3 py-1.5" : "p-2"
              )}
              title={
                myUnclosedRecord
                  ? (myUnclosedRecord.date !== todayStr
                      ? `Check out previous unclosed shift (${myUnclosedRecord.date})`
                      : 'Check Out')
                  : 'Check In required first'
              }
            >
              <LogOut className="w-4 h-4 text-rose-400 shrink-0" />
              {isDashboardPage && (
                <span className="text-white font-medium">
                  {myUnclosedRecord && myUnclosedRecord.date !== todayStr ? `Out (${myUnclosedRecord.date})` : 'Check Out'}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Global Search Bar - Small Icon by Default, Expandable on Click (Beside Chat) */}
        <div ref={searchRef} className="relative hidden md:flex items-center min-w-0">
          {!isSearchExpanded ? (
            <button
              type="button"
              onClick={() => {
                setIsSearchExpanded(true);
                setTimeout(() => searchInputRef.current?.focus(), 50);
              }}
              className="p-2 rounded-xl text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Search"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          ) : (
            <div className="relative w-[calc(100vw-140px)] max-w-xs sm:w-80 md:w-96 animate-slide-up">
              <form onSubmit={handleSearchSubmit} className="relative w-full">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search reports, revenue, settings, employees, projects..."
                  className="w-full bg-white/10 border border-white/20 rounded-xl pl-10 pr-9 py-2 text-xs text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#7D6BF4]/50 focus:border-[#7D6BF4] focus:bg-white/15 transition-all shadow-inner"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                    setIsSearchExpanded(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/75 hover:text-white p-0.5"
                  title="Close search"
                  aria-label="Close search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Autocomplete Dropdown Below Search Bar (Right-aligned to avoid screen overflow) */}
              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 top-full mt-2 w-[calc(100vw-24px)] max-w-xs sm:w-80 md:w-96 rounded-2xl bg-[#2E2657] border border-white/15 shadow-2xl z-50 overflow-hidden animate-slide-up text-white">
                  <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between bg-white/5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#DEDFE9]/80">
                      Quick Suggestions ({searchResults.length})
                    </span>
                    <span className="text-[10px] text-white/50">
                      Press <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono text-[9px]">Enter ↵</kbd> to open
                    </span>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-white/10">
                    {searchResults.length === 0 ? (
                      <div className="p-6 text-center text-xs text-white/50 space-y-1">
                        <p className="font-semibold text-white">No matching items found</p>
                        <p className="text-[11px]">Try searching for "reports", "revenue", "employees", or "settings"</p>
                      </div>
                    ) : (
                      searchResults.slice(0, 8).map((item, idx) => {
                        const isSelected = idx === selectedIndex;
                        return (
                          <div
                            key={item.id || idx}
                            onClick={() => handleSelectResult(item)}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            className={cn(
                              'p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                              isSelected
                                ? 'bg-white/15 text-white'
                                : 'hover:bg-white/10 text-[#DEDFE9]'
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div
                                className={cn(
                                  'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border transition-colors',
                                  isSelected
                                    ? 'bg-[#7D6BF4] text-white border-[#7D6BF4] shadow-sm'
                                    : 'bg-white/10 text-[#DEDFE9] border-white/10'
                                )}
                              >
                                {renderIcon(item.icon, 'w-4 h-4')}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold truncate flex items-center gap-1.5 text-white">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-[#DEDFE9]/70 truncate mt-0.5">
                                  {item.subtitle}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-[#DEDFE9] border border-white/10">
                                {item.category}
                              </span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-white/50" />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {searchResults.length > 8 && (
                    <div className="p-2 border-t border-white/10 bg-white/5 text-center">
                      <span className="text-[11px] text-white/50">
                        +{searchResults.length - 8} more matches available
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Chat Widget Toggle Button */}
        <button
          ref={chatButtonRef}
          type="button"
          onClick={() => setIsChatWidgetOpen((prev) => !prev)}
          className="relative p-2 rounded-xl text-white hover:bg-white/10 transition-colors"
          title="Chat"
          aria-label="Chat"
        >
          <MessageSquare className="w-4 h-4" />
          {unreadChatCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#2E2657] animate-pulse">
              {unreadChatCount > 99 ? '99+' : unreadChatCount}
            </span>
          )}
        </button>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="hidden md:inline-flex p-2 rounded-xl text-white hover:bg-white/10 transition-colors"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-white" />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen(prev => !prev)}
            className="relative p-2 rounded-xl text-white hover:bg-white/10 transition-colors"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#2E2657] animate-pulse" />
            )}
          </button>

          {notifOpen && (
            <div className="fixed left-3 right-3 top-[72px] w-auto sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-2xl bg-[#2E2657] border border-white/15 shadow-2xl z-50 overflow-hidden animate-slide-up text-white">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-medium text-white">Notifications</h4>
                  {unreadCount > 0 && (
                    <Badge variant="primary" size="sm" className="bg-[#7D6BF4] text-white">
                      {unreadCount} new
                    </Badge>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-[11px] font-semibold text-[#A78BFA] hover:text-white hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-white/10">
                {unreadNotifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-white/50">No new notifications</div>
                ) : (
                  unreadNotifications.slice(0, 5).map((notif) => (
                    <div
                      key={notif.id || notif.notification_id}
                      onClick={() => {
                        handleMarkAsRead(notif.id || notif.notification_id);
                        setSelectedNotif(notif);
                        setNotifOpen(false);
                      }}
                      className="p-3.5 flex items-start gap-3 hover:bg-white/10 cursor-pointer transition-colors bg-white/5"
                    >
                      {getNotifIcon(notif.type)}
                      <div className="space-y-1 flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {notif.title}
                        </p>
                        <p className="text-[11px] text-[#DEDFE9]/80 line-clamp-2">
                          {notif.message}
                        </p>
                        <span className="text-[10px] text-white/50 block">
                          {notif.created_at ? formatTimeAgo(notif.created_at) : notif.timestamp || 'Just now'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2.5 border-t border-white/10 bg-white/5 text-center">
                <button
                  onClick={() => {
                    navigate('/notifications');
                    setNotifOpen(false);
                  }}
                  className="text-xs font-semibold text-[#A78BFA] hover:text-white hover:underline"
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center p-1 rounded-xl hover:bg-white/10 transition-colors"
            title={`${user?.name || 'User'} (${userPresenceStatus.label || 'Status'})`}
            aria-label="Open user profile menu"
          >
            <Avatar
              src={user?.avatar}
              name={user?.name || 'User'}
              size="sm"
              status={userPresenceStatus.avatarStatus}
            />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#2E2657] border border-white/15 shadow-2xl py-2 z-50 animate-slide-up text-white">
              <div className="px-4 py-2.5 border-b border-white/10">
                <p className="text-xs font-bold text-white truncate">
                  {user?.name || user?.email || 'Administrator'}
                </p>
                <p className="text-[11px] font-medium text-[#A78BFA] truncate mt-0.5">
                  {user?.role === 'SUPER_ADMIN'
                    ? 'Chief Executive & Super Administrator'
                    : (user?.title || user?.jobTitle || user?.role || user?.department || 'Employee')}
                </p>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    navigate('/profile');
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#DEDFE9] hover:bg-white/10 hover:text-white transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-white/60" />
                  My Profile
                </button>

                {user?.role === 'SUPER_ADMIN' && (
                  <button
                    onClick={() => {
                      navigate('/settings/general');
                      setProfileOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#DEDFE9] hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <SettingsIcon className="w-4 h-4 text-white/60" />
                    System Settings
                  </button>
                )}

                <button
                  onClick={() => {
                    setIsUpdatePasswordOpen(true);
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#DEDFE9] hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Key className="w-4 h-4 text-white/60" />
                  Update Password
                </button>
              </div>

              <div className="pt-1 border-t border-white/10">
                <button
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/15 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>

    <Suspense fallback={null}>
      {isUpdatePasswordOpen && (
        <UpdatePasswordModal
          isOpen={isUpdatePasswordOpen}
          onClose={() => setIsUpdatePasswordOpen(false)}
          userEmail={user?.email || user?.username}
        />
      )}

      {Boolean(selectedNotif) && (
        <NotificationDetailModal
          isOpen={Boolean(selectedNotif)}
          onClose={() => setSelectedNotif(null)}
          notification={selectedNotif}
        />
      )}

      {hasOpenedChat && (
        <CompactChatWidget
          isOpen={isChatWidgetOpen}
          onClose={() => setIsChatWidgetOpen(false)}
          toggleButtonRef={chatButtonRef}
          currentUserId={currentChatUserId}
          currentUserName={currentChatUserName}
          attendanceList={attendance}
        />
      )}
    </Suspense>
  </>
);
};

export default Navbar;

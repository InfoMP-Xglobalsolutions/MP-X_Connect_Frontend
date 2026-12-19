import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  Users,
  FolderKanban,
  UserCheck,
  TrendingUp,
  Download,
  Calendar as CalendarIcon,
  Sparkles,
  CheckCircle2,
  Clock,
  Briefcase,
  CalendarDays,
  ArrowRight,
  ShieldCheck,
  PlayCircle,
  Plus,
} from '@/icons/pageIcons';
import StatCard from '../../components/dashboard/StatCard';
import ProjectOverview from '../../components/dashboard/ProjectOverview';
import RecentActivities from '../../components/dashboard/RecentActivities';
import RecentTransactions from '../../components/dashboard/RecentTransactions';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Select from '../../components/common/Select';
import { formatCurrency } from '../../utils/formatCurrency';
import { isUserAssignedToProject } from '../../utils/helpers';
import { setDateRange, updateDashboardStats, setOverview } from '../../store/slices/dashboardSlice';
import { markAttendance, setEmployees, setLeaves, setAttendance } from '../../store/slices/employeeSlice';
import { setProjects } from '../../store/slices/projectSlice';
import { setTasks } from '../../store/slices/taskSlice';
import { setCustomers } from '../../store/slices/customerSlice';
import { setTransactions } from '../../store/slices/financeSlice';
import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { customerService } from '../../services/customerService';
import { dashboardService } from '../../services/dashboardService';
import { financeService } from '../../services/financeService';
import { employeeService } from '../../services/employeeService';
import { performanceService } from '../../services/performanceService';
import api from '../../services/api';
import DashboardSkeleton from '../../components/dashboard/DashboardSkeleton';
import { Flag, AlertCircle as AlertCircleIcon } from '@/icons/pageIcons';
import { findTodayAttendanceRecord } from '../../utils/employeeStatus';

// Lazy-load heavy analytics/carousel & role-specific dashboard sections
const RevenueChart = lazy(() => import('../../components/dashboard/RevenueChart'));
const EmployeeChart = lazy(() => import('../../components/dashboard/EmployeeChart'));
const TopEmployees = lazy(() => import('../../components/dashboard/TopEmployees'));
const TopCustomers = lazy(() => import('../../components/dashboard/TopCustomers'));
const StaffUpcomingEvents = lazy(() => import('../../components/dashboard/StaffUpcomingEvents'));
const StaffProjectSprintOverview = lazy(() => import('../../components/dashboard/StaffProjectSprintOverview'));
const StaffTaskDeadlines = lazy(() => import('../../components/dashboard/StaffTaskDeadlines'));

const formatTimeString = (timeVal) => {
  if (!timeVal) return '';
  if (typeof timeVal !== 'string') return String(timeVal);
  const trimmed = timeVal.trim();
  if (trimmed.includes('AM') || trimmed.includes('PM')) return trimmed;
  const parts = trimmed.split(':');
  if (parts.length >= 2) {
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    if (isNaN(hours)) return trimmed;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const strHours = hours < 10 ? `0${hours}` : `${hours}`;
    return `${strHours}:${minutes} ${ampm}`;
  }
  return trimmed;
};
import {
  DASHBOARD_WINDOW_NAME,
  MESSAGES_WINDOW_NAME,
  NAV_BROADCAST_CHANNEL,
  getDashboardTitle,
  openOrFocusMessages,
} from '../../utils/navigation';

export const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const authLoading = useSelector((state) => state.auth.loading);
  const userRole = (user?.role || '').toUpperCase().trim();
  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'SUPERADMIN'].includes(userRole);

  const dashboardState = useSelector((state) => state.dashboard);
  const {
    stats = {},
    revenueSeries = [],
    departmentBreakdown = [],
    recentActivities = [],
    recentTransactions = [],
    topRevenueAccounts = [],
    topPerformers = [],
    activeProjectsList = [],
    dateRange,
  } = dashboardState;
  const employees = useSelector((state) => state.employees.employees);
  const customers = useSelector((state) => state.customers.customers);
  const projects = useSelector((state) => state.projects.projects);
  const tasks = useSelector((state) => state.tasks.tasks);
  const leaves = useSelector((state) => state.employees.leaves);
  const transactions = useSelector((state) => state.finance.transactions);
  const attendance = useSelector((state) => state.employees?.attendance) || [];

  const [isLoading, setIsLoading] = useState(true);
  const [attendanceActionLoading, setAttendanceActionLoading] = useState(false);
  // Attendance status is derived directly from backend attendance records
  const [isExporting, setIsExporting] = useState(false);
  const [events, setEvents] = useState([]);
  const [sprints, setSprints] = useState([]);

  // Current-month revenue from pre-computed backend overview stats (Zero client-side computation)
  const currentMonthRevenue = useMemo(() => {
    return Number(stats.totalRevenue || 0);
  }, [stats.totalRevenue]);

  // Synchronized Revenue & Profit chart directly from pre-computed backend overview
  const effectiveRevenueSeries = revenueSeries || [];

  const handleExportKPI = async () => {
    try {
      setIsExporting(true);
      await dashboardService.downloadKpiExcel(dateRange || 'This Year');
    } catch (err) {
      console.error('Failed to export KPI report from server, generating client workbook fallback:', err);
      // Fallback in case of server offline
      const d = new Date();
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const formattedDate = `${String(d.getDate()).padStart(2, '0')}-${monthNames[d.getMonth()]}-${d.getFullYear()}`;

      const rows = [];
      rows.push(['MP-X | CONNECT — EXECUTIVE KPI REPORT']);
      rows.push([`Reporting Period: ${dateRange || 'This Year'} | Generated: ${formattedDate}`]);
      rows.push([]);
      rows.push(['1. EXECUTIVE KPI SUMMARY']);
      rows.push(['Total Gross Revenue', `₹${Number(currentMonthRevenue).toLocaleString('en-IN')}`]);
      rows.push(['Operating Profit Margin', `${stats.profitMargin !== undefined ? stats.profitMargin : 0}%`]);
      rows.push(['Active Workforce', stats.totalEmployees !== undefined ? stats.totalEmployees : employees.length]);
      rows.push(['Strategic Projects', stats.activeProjects !== undefined ? stats.activeProjects : projects.length]);
      rows.push(['Enterprise Clients', stats.customerCount !== undefined ? stats.customerCount : customers.length]);
      rows.push(['Pending Tasks', stats.pendingTasks !== undefined ? stats.pendingTasks : tasks.filter((t) => t.status !== 'done').length]);
      rows.push([]);
      rows.push(['2. MONTHLY FINANCIAL PERFORMANCE']);
      rows.push(['Month', 'Revenue (₹)', 'Expenses (₹)', 'Operating Profit (₹)', 'Margin %']);

      if (revenueSeries && revenueSeries.length > 0) {
        revenueSeries.forEach((m) => {
          const rev = Number(m.revenue || 0);
          const exp = Number(m.expenses || 0);
          const prof = Number(m.profit || (rev - exp));
          const margin = rev > 0 ? `${Math.round((prof / rev) * 100)}%` : '0%';
          rows.push([
            m.month,
            `₹${Math.round(rev).toLocaleString('en-IN')}`,
            `₹${Math.round(exp).toLocaleString('en-IN')}`,
            `₹${Math.round(prof).toLocaleString('en-IN')}`,
            margin,
          ]);
        });
      }

      const norm = (dateRange || 'This Year').toLowerCase().replace(/[-_]/g, ' ');
      const year = d.getFullYear();
      const monthStr = monthNames[d.getMonth()].toLowerCase();
      const qNum = Math.floor(d.getMonth() / 3) + 1;

      let filename = `kpi_report_this_year_${year}_${formattedDate}.xlsx`;
      if (norm.includes('month')) {
        filename = `kpi_report_this_month_${monthStr}_${year}_${formattedDate}.xlsx`;
      } else if (norm.includes('quarter')) {
        filename = `kpi_report_this_quarter_q${qNum}_${year}_${formattedDate}.xlsx`;
      } else if (norm.includes('all')) {
        filename = `kpi_report_all_time_${formattedDate}.xlsx`;
      }

      const { downloadAoaExcel } = await import('../../utils/helpers');
      await downloadAoaExcel(rows, filename, 'Executive KPI');
    } finally {
      setTimeout(() => setIsExporting(false), 500);
    }
  };

  // Top enterprise recurring revenue accounts (Pre-computed in Backend overview, zero client-side load)
  const effectiveTopRevenueAccounts = useMemo(() => {
    return Array.isArray(topRevenueAccounts) ? topRevenueAccounts : [];
  }, [topRevenueAccounts]);


  useEffect(() => {
    loadDashboardData();
  }, [userRole]);

  useEffect(() => {
    try {
      window.name = DASHBOARD_WINDOW_NAME;
    } catch (err) {
      // Ignore
    }
    document.title = getDashboardTitle(userRole);

    let channel = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        channel = new BroadcastChannel(NAV_BROADCAST_CHANNEL);
        channel.onmessage = (event) => {
          if (event?.data?.type === 'ACTIVATE_DASHBOARD') {
            window.focus();
          }
        };
      }
    } catch (err) {
      // Ignore
    }

    return () => {
      if (channel) {
        try {
          channel.close();
        } catch (err) {
          // Ignore
        }
      }
    };
  }, [userRole]);

  const fetchAttendanceData = async () => {
    try {
      if (!sessionStorage.getItem('mpx_auth_token')) return;
      let data;
      try {
        data = await api.get('/api/employees/attendance/today');
      } catch {
        data = await api.get('/api/employees/attendance/');
      }
      const rawList = Array.isArray(data) ? data : (data?.data || []);
      const mapped = rawList.map((item) => ({
        id: item.id,
        employeeId: item.employee_id,
        employee_id: item.employee_id,
        name: item.employee_name,
        employee_name: item.employee_name,
        date: item.attendance_date,
        attendance_date: item.attendance_date,
        checkIn: item.check_in,
        check_in: item.check_in,
        checkOut: item.check_out,
        check_out: item.check_out,
        shortBreakTime: item.short_break_time || '-',
        short_break_time: item.short_break_time || '-',
        mealTime: item.meal_time || '-',
        meal_time: item.meal_time || '-',
        breakStatus: item.break_status || 'None',
        break_status: item.break_status || 'None',
        status: item.status,
      }));
      dispatch(setAttendance(mapped));
    } catch (err) {
      console.error('Error fetching dashboard attendance:', err);
    }
  };

  useEffect(() => {
    const handleAttendanceUpdate = () => {
      fetchAttendanceData();
    };
    window.addEventListener('mpx_attendance_updated', handleAttendanceUpdate);
    return () => {
      window.removeEventListener('mpx_attendance_updated', handleAttendanceUpdate);
    };
  }, []);

  const refreshCalendarEvents = async () => {
    try {
      const latestEvents = await calendarService.getCalendarEvents(true);
      if (Array.isArray(latestEvents)) {
        setEvents(latestEvents);
      }
    } catch (err) {
      console.error('Error refreshing calendar events:', err);
    }
  };

  useEffect(() => {
    const handleCalendarUpdate = () => {
      refreshCalendarEvents();
    };
    window.addEventListener('mpx_calendar_updated', handleCalendarUpdate);
    return () => {
      window.removeEventListener('mpx_calendar_updated', handleCalendarUpdate);
    };
  }, []);

  // Derive user's current attendance record for today / active shift
  const activeAttendanceRecord = useMemo(() => {
    const targetId = user?.employee_id || user?.empId || user?.id || user?.username;
    const targetName = user?.name || user?.full_name || user?.username;
    const found = findTodayAttendanceRecord(attendance, targetId, targetName);
    if (found) return found;

    const validIds = [
      user?.employee_id,
      user?.empId,
      user?.id,
      user?.username,
    ].filter(Boolean).map((v) => String(v).trim().toLowerCase());

    const d = new Date();
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const openRecord = (attendance || []).find((a) => {
      const aEmpId = String(a.employeeId || a.employee_id || '').trim().toLowerCase();
      return validIds.includes(aEmpId) && Boolean(a.checkIn || a.check_in) && !a.checkOut && !a.check_out && String(a.status || '').toLowerCase() !== 'checked out';
    });
    if (openRecord) return openRecord;

    const todayRecord = (attendance || []).find((a) => {
      const aEmpId = String(a.employeeId || a.employee_id || '').trim().toLowerCase();
      const aDate = String(a.date || a.attendance_date || '').slice(0, 10);
      return validIds.includes(aEmpId) && (aDate === todayStr || !aDate);
    });
    return todayRecord || null;
  }, [attendance, user]);

  const {
    isClockedIn,
    isOnBreak,
    isCheckedOut,
    displayStatusText,
  } = useMemo(() => {
    if (!activeAttendanceRecord) {
      return {
        isClockedIn: false,
        isOnBreak: false,
        isCheckedOut: false,
        displayStatusText: 'Not Clocked In',
      };
    }

    const rawCheckIn = activeAttendanceRecord.check_in || activeAttendanceRecord.checkIn;
    const rawCheckOut = activeAttendanceRecord.check_out || activeAttendanceRecord.checkOut;
    const rawBreakStatus = activeAttendanceRecord.break_status || activeAttendanceRecord.breakStatus;
    const rawStatus = String(activeAttendanceRecord.status || '').toLowerCase().trim();

    const hasCheckIn = Boolean(
      rawCheckIn &&
      rawCheckIn !== '--:--' &&
      rawCheckIn !== '-' &&
      rawCheckIn !== 'null' &&
      rawCheckIn !== 'None' &&
      String(rawCheckIn).trim() !== ''
    );

    const hasCheckOut = Boolean(
      rawCheckOut &&
      rawCheckOut !== '--:--' &&
      rawCheckOut !== '-' &&
      rawCheckOut !== 'null' &&
      rawCheckOut !== 'None' &&
      String(rawCheckOut).trim() !== ''
    );

    const checkedOut = hasCheckOut || rawStatus === 'checked out';
    const onBreak = !checkedOut && Boolean(
      (rawBreakStatus &&
        rawBreakStatus !== 'None' &&
        rawBreakStatus !== 'none' &&
        rawBreakStatus !== '-' &&
        rawBreakStatus !== '') ||
      rawStatus === 'away'
    );
    const clockedIn = !checkedOut && !onBreak && (
      hasCheckIn ||
      rawStatus === 'active' ||
      rawStatus === 'present'
    );

    let statusText = 'Not Clocked In';
    if (clockedIn) {
      const inTimeFormatted = formatTimeString(rawCheckIn);
      statusText = inTimeFormatted ? `Clocked In (${inTimeFormatted})` : 'Clocked In';
    } else if (onBreak) {
      const breakLabel = (rawBreakStatus && rawBreakStatus !== 'None' && rawBreakStatus !== '-') ? rawBreakStatus : 'Break';
      statusText = `On Break (${breakLabel})`;
    } else if (checkedOut) {
      const outTimeFormatted = formatTimeString(rawCheckOut);
      statusText = outTimeFormatted ? `Checked Out (${outTimeFormatted})` : 'Checked Out';
    }

    return {
      isClockedIn: clockedIn,
      isOnBreak: onBreak,
      isCheckedOut: checkedOut,
      displayStatusText: statusText,
    };
  }, [activeAttendanceRecord]);

  const handleClockToggle = async () => {
    if (attendanceActionLoading) return;
    try {
      setAttendanceActionLoading(true);
      if (!sessionStorage.getItem('mpx_auth_token')) {
        throw new Error('Not authenticated. Please login again.');
      }

      if (isOnBreak) {
        await api.post('/api/employees/attendance/break', {});
      } else if (isClockedIn) {
        await api.post('/api/employees/attendance/check-out', {});
      } else {
        await api.post('/api/employees/attendance/check-in', {});
      }

      await fetchAttendanceData();
      window.dispatchEvent(new CustomEvent('mpx_attendance_updated'));
    } catch (err) {
      console.error('Attendance toggle error:', err);
      const msg = err.response?.data?.detail || err.message || 'Failed to update attendance status';
      alert(msg);
    } finally {
      setAttendanceActionLoading(false);
    }
  };

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      if (!isAdmin) {
        // Employee Dashboard: fetch dedicated staffOverview + attendance, leaves, employees in parallel (no duplicate calls)
        const [
          staffOverviewRes,
          attendanceData,
          leavesData,
          employeesData,
        ] = await Promise.allSettled([
          dashboardService.getStaffOverview(),
          fetchAttendanceData(),
          api.get('/api/employees/leave/'),
          employeeService.getEmployees(),
        ]);

        const staffOverview = staffOverviewRes.status === 'fulfilled' ? staffOverviewRes.value : null;

        if (staffOverview && Array.isArray(staffOverview.projects)) {
          dispatch(setProjects(staffOverview.projects));
        }
        if (staffOverview && Array.isArray(staffOverview.tasks)) {
          dispatch(setTasks(staffOverview.tasks));
        }
        if (staffOverview && Array.isArray(staffOverview.sprints)) {
          setSprints(staffOverview.sprints);
        }
        const overviewEvents = (staffOverview && Array.isArray(staffOverview.events)) ? staffOverview.events : [];
        let calEvents = [];
        try {
          const { calendarService } = await import('../../services/calendarservice');
          calEvents = await calendarService.getCalendarEvents(false);
        } catch (e) {
          calEvents = [];
        }
        const eventMap = new Map();
        overviewEvents.forEach((e) => {
          if (e && e.id) eventMap.set(String(e.id), e);
        });
        (calEvents || []).forEach((e) => {
          if (e && e.id) eventMap.set(String(e.id), e);
        });
        setEvents(Array.from(eventMap.values()));

        // Only fall back to individual endpoints if staffOverview failed
        if (!staffOverview) {
          const { calendarService } = await import('../../services/calendarservice');
          const [projectsData, tasksData, eventsData, sprintsData] = await Promise.allSettled([
            projectService.getProjects(),
            taskService.getTasks(),
            calendarService.getCalendarEvents(),
            taskService.getSprintPlans ? taskService.getSprintPlans() : api.get('/api/tasks/sprint/'),
          ]);
          if (projectsData.status === 'fulfilled' && projectsData.value) dispatch(setProjects(projectsData.value));
          if (tasksData.status === 'fulfilled' && tasksData.value) dispatch(setTasks(tasksData.value));
          if (eventsData.status === 'fulfilled' && eventsData.value) setEvents(eventsData.value);
          if (sprintsData.status === 'fulfilled' && sprintsData.value) setSprints(sprintsData.value);
        }

        if (attendanceData.status === 'fulfilled' && attendanceData.value) {
          const rawAtt = Array.isArray(attendanceData.value) ? attendanceData.value : attendanceData.value.data;
          if (Array.isArray(rawAtt)) {
            dispatch(setAttendance(rawAtt));
          }
        }
        if (leavesData.status === 'fulfilled' && leavesData.value) {
          const rawLeaves = Array.isArray(leavesData.value) ? leavesData.value : leavesData.value.data;
          if (Array.isArray(rawLeaves)) {
            dispatch(setLeaves(rawLeaves));
          }
        }
        if (employeesData.status === 'fulfilled' && employeesData.value) {
          const emps = Array.isArray(employeesData.value) ? employeesData.value : employeesData.value.data || [];
          dispatch(setEmployees(emps));
        }
        return;
      }

      // Executive / Admin Dashboard: single pre-computed overview endpoint from backend (Thin-Client Architecture)
      const [
        overviewData,
        projectsData,
        employeesData,
      ] = await Promise.allSettled([
        dashboardService.getOverview(),
        projectService.getProjects(),
        employeeService.getEmployees(),
      ]);

      if (overviewData.status === 'fulfilled' && overviewData.value) {
        dispatch(setOverview(overviewData.value));
      }
      if (projectsData.status === 'fulfilled' && projectsData.value) {
        dispatch(setProjects(projectsData.value));
      }
      if (employeesData.status === 'fulfilled' && employeesData.value) {
        dispatch(setEmployees(employeesData.value));
      }
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const hasExistingData = !isAdmin
    ? (projects && projects.length > 0) || (tasks && tasks.length > 0)
    : (projects && projects.length > 0) || (employees && employees.length > 0) || (dashboardState?.overview);

  if (authLoading || !user?.role || (isLoading && !hasExistingData)) {
    return <DashboardSkeleton userRole={userRole} />;
  }




  // -------------------------------------------------------------
  // 1. STAFF DASHBOARD VIEW (PM, PL, TL, EMPLOYEE, ETC.)
  // -------------------------------------------------------------
  if (!isAdmin) {
    const normRole = (userRole || '').toUpperCase().trim();
    const isPM = ['MANAGER', 'PROJECT_MANAGER', 'PROJECT MANAGER', 'OPERATIONS_MANAGER'].includes(normRole);
    const isPL = ['PROJECT_LEAD', 'PROJECT LEAD', 'LEAD'].includes(normRole);
    const isTL = ['TL', 'TEAM_LEAD', 'TEAM LEAD'].includes(normRole);
    const isEmp = !isPM && !isPL && !isTL;

    const userName = (user?.name || user?.username || '').toLowerCase().trim();
    const userEmpId = String(user?.employee_id || user?.id || '').toLowerCase().trim();

    // 1. Direct assigned tasks (Strictly assigned to logged-in employee, reviewer, or tester)
    const myTasks = tasks.filter((t) => {
      const assignee = (t.assignee || t.assigned_employee || t.assigned_to || t.assigned_to_name || '').toLowerCase().trim();
      const reviewer = (t.reviewerName || t.reviewer_name || '').toLowerCase().trim();
      const tester = (t.testerName || t.tester_name || '').toLowerCase().trim();
      if (!assignee && !reviewer && !tester) return false;
      return (
        (assignee && (assignee === userName || (userName && (assignee.includes(userName) || userName.includes(assignee))))) ||
        (reviewer && (reviewer === userName || (userName && (reviewer.includes(userName) || userName.includes(reviewer))))) ||
        (tester && (tester === userName || (userName && (tester.includes(userName) || userName.includes(tester))))) ||
        (t.assigned_to && String(t.assigned_to).toLowerCase().trim() === userEmpId) ||
        (t.assignee_id && String(t.assignee_id).toLowerCase().trim() === userEmpId)
      );
    });

    // 2. Assigned / Managed Projects
    const myAssignedProjects = projects.filter((p) => isUserAssignedToProject(p, user, tasks));

    // 3. Team / Managed Tasks for PM/PL/TL
    const teamTasks = isEmp
      ? myTasks
      : tasks.filter((t) => {
          const pTitle = (t.projectName || t.project_association || '').toLowerCase().trim();
          const isAssigned = myAssignedProjects.some(
            (p) => (p.project_title || p.title || '').toLowerCase().trim() === pTitle
          );
          const isMyTask = (t.assignee || '').toLowerCase().trim() === userName;
          const isReviewer = (t.reviewerName || '').toLowerCase().trim() === userName;
          const isTester = (t.testerName || '').toLowerCase().trim() === userName;
          return isAssigned || isMyTask || isReviewer || isTester;
        });

    // 4. Pending Review Tasks (within authorized project scope or assigned to user)
    const pendingReviewTasks = (isEmp ? myTasks : teamTasks).filter(
      (t) => t.status === 'review' || t.status === 'testing' || t.status === 'in_review'
    );

    // 5. Sprint Progress
    const sprintDone = sprints.filter((s) => s.status === 'done' || s.task_status === 'done').length;
    const sprintTotal = sprints.length || 1;
    const sprintProgress = Math.round((sprintDone / sprintTotal) * 100);

    // 6. My Leaves
    const myLeaves = (leaves || []).filter((l) => {
      const empName = (l.employeeName || l.employee_name || '').toLowerCase().trim();
      const empId = String(l.employeeId || l.employee_id || '').toLowerCase().trim();
      if (!empName && !empId) return true;
      return (
        empName === userName ||
        (userName && (empName.includes(userName) || userName.includes(empName))) ||
        (empId && userEmpId && empId === userEmpId)
      );
    });

    // Role display label
    const roleBadgeLabel = isPM
      ? 'Project Manager Workspace'
      : isPL
      ? 'Project Lead Workspace'
      : isTL
      ? 'Team Lead Workspace'
      : 'Employee Workspace';

    return (
      <div className="space-y-6 sm:space-y-8 animate-fade-in">
        {/* Welcome Header */}
        <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-primary-900 via-indigo-900 to-slate-900 text-white border border-primary-500/30 relative overflow-hidden shadow-xl">
          <div className="relative z-10 space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/20 border border-primary-400/30 text-primary-300 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> MP-X | Connect • {roleBadgeLabel}
            </div>
            <h1 className="text-sm sm:text-base font-semibold tracking-tight">
              Welcome, {user?.name || 'Employee'}!
            </h1>
          </div>
        </div>

        {/* Employee Quick Stats (4 cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Shift Status */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Shift Status</span>
              {isClockedIn ? (
                <span className="relative flex h-2.5 w-2.5" title="Clocked In">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                </span>
              ) : isOnBreak ? (
                <span className="relative flex h-2.5 w-2.5" title="On Break">
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500 shadow-sm shadow-amber-500/50" />
                </span>
              ) : (
                <span
                  className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600"
                  title={isCheckedOut ? 'Checked Out' : 'Not Clocked In'}
                />
              )}
            </div>
            <div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {displayStatusText}
              </p>
              <button
                onClick={handleClockToggle}
                disabled={attendanceActionLoading || isCheckedOut}
                className={`mt-2 text-xs font-bold px-3 py-1.5 rounded-xl border transition-colors ${
                  isClockedIn
                    ? 'bg-rose-500/10 text-rose-600 border-rose-500/20 hover:bg-rose-500/20'
                    : isOnBreak
                    ? 'bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500/20'
                    : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20'
                } ${attendanceActionLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                {attendanceActionLoading
                  ? 'Processing...'
                  : isCheckedOut
                  ? 'Shift Complete'
                  : isClockedIn
                  ? 'Punch Clock Out'
                  : isOnBreak
                  ? 'End Break'
                  : 'Punch Clock In Now'}
              </button>
            </div>
          </div>

          {/* Card 2: Tasks Metric */}
          <StatCard
            title={isPM ? 'Team Tasks' : isPL ? 'Sprint Tasks' : isTL ? 'Team Tasks' : 'My Assigned Tasks'}
            value={`${isEmp ? myTasks.length : teamTasks.length} Tasks`}
            icon={Briefcase}
            color="primary"
          />

          {/* Card 3: Sprint / Reviews / Leaves Metric */}
          <StatCard
            title={isPM ? 'Pending Reviews' : isPL ? 'Sprint Progress' : isTL ? 'Pending Reviews' : 'Leave Requests'}
            value={
              isPM
                ? `${pendingReviewTasks.length} Awaiting`
                : isPL
                ? `${sprintProgress}% Complete`
                : isTL
                ? `${pendingReviewTasks.length} Awaiting`
                : `${myLeaves.length} Filed`
            }
            icon={isPM || isTL ? AlertCircleIcon : isPL ? Flag : CalendarDays}
            color="purple"
          />

          {/* Card 4: Assigned / Managed Projects Metric */}
          <StatCard
            title={isPM ? 'Managed Projects' : isPL ? 'Lead Projects' : 'Assigned Projects'}
            value={`${myAssignedProjects.length} Active`}
            icon={FolderKanban}
            color="cyan"
          />
        </div>

        {/* B. Project & Sprint Overview */}
        <Suspense fallback={<div className="h-48 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40" />}>
          <StaffProjectSprintOverview
            user={user}
            userRole={userRole}
            projects={myAssignedProjects}
            tasks={tasks}
            sprints={sprints}
          />
        </Suspense>

        {/* C. Tasks & Deadlines (Left) + A. Upcoming Events & Quick Links (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Suspense fallback={<div className="h-64 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40" />}>
              <StaffTaskDeadlines
                user={user}
                userRole={userRole}
                tasks={isEmp ? myTasks : teamTasks}
              />
            </Suspense>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <Suspense fallback={<div className="h-48 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40" />}>
              <StaffUpcomingEvents
                user={user}
                userRole={userRole}
                events={events}
                projects={myAssignedProjects}
              />
            </Suspense>

            {/* Employee Quick Links (Preserved from Screenshot 2) */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Employee Quick Links</h2>
              </div>
              <div className="space-y-2">
                <NavLink
                  to="/employees/attendance"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <span>📅 My Attendance Log</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </NavLink>

                <NavLink
                  to="/employees/leave"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <span>🏖️ Apply for Leave / Absence</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </NavLink>

                <NavLink
                  to="/calendar"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <span>📆 Company Calendar & Events</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </NavLink>

                <a
                  href="#/messages"
                  target={MESSAGES_WINDOW_NAME}
                  onClick={(e) => {
                    e.preventDefault();
                    openOrFocusMessages(navigate);
                  }}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <span>💬 Team Chats</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2. EXECUTIVE DASHBOARD VIEW (ADMIN ONLY)
  // -------------------------------------------------------------
  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* 1. Page Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Business Overview
            </h1>
          </div>
        </div>

        {/* Action Buttons & Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-32 sm:w-36">
            <Select
              id="dashboard-date-range"
              aria-label="Reporting timeframe"
              value={dateRange}
              onChange={(e) => dispatch(setDateRange(e.target.value))}
              options={['This Month', 'This Quarter', 'This Year', 'All Time']}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExportKPI}
            disabled={isExporting}
            isLoading={isExporting}
            title={isExporting ? 'Exporting...' : 'Export KPI'}
            aria-label="Export KPI"
            className="px-2.5 active:scale-95 shadow-sm"
          />
        </div>
      </div>

      {/* 2. Key Stats KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 xl:gap-4">
        <StatCard
          title="Total Gross Revenue"
          value={formatCurrency(currentMonthRevenue)}
          change={stats.revenueGrowth}
          isPositive={Number(stats.revenueGrowth) >= 0}
          icon={IndianRupee}
          color="primary"
        />
        <StatCard
          title="Active Workforce"
          value={`${stats.totalEmployees !== undefined ? stats.totalEmployees : employees.length} Members`}
          change={stats.employeeGrowth}
          changePeriod="new hires vs last month"
          isPositive={Number(stats.employeeGrowth) >= 0}
          icon={Users}
          color="cyan"
          onClick={() => navigate('/employees')}
        />
        <StatCard
          title="Strategic Projects"
          value={`${stats.activeProjects !== undefined ? stats.activeProjects : projects.length} Active`}
          change={stats.projectGrowth}
          changePeriod="new projects vs last month"
          isPositive={Number(stats.projectGrowth) >= 0}
          icon={FolderKanban}
          color="emerald"
          onClick={() => navigate('/projects')}
        />
        <StatCard
          title="Enterprise Clients"
          value={`${stats.customerCount !== undefined ? stats.customerCount : customers.length} Accounts`}
          change={stats.customerGrowth}
          changePeriod="new clients vs last month"
          isPositive={Number(stats.customerGrowth) >= 0}
          icon={UserCheck}
          color="purple"
          onClick={() => navigate('/customers')}
        />
      </div>

      {/* 3. Balanced 2-Column Mixed Grid (Charts, Projects, Performance, Transactions & Feeds) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Row 1: Primary Analytical Charts (Matched Equal Height) */}
        <div className="flex flex-col h-full">
          <Suspense fallback={<div className="h-[380px] rounded-2xl bg-slate-100/70 dark:bg-slate-800/40" />}>
            <RevenueChart data={effectiveRevenueSeries} />
          </Suspense>
        </div>
        <div className="flex flex-col h-full">
          <Suspense fallback={<div className="h-[380px] rounded-2xl bg-slate-100/70 dark:bg-slate-800/40" />}>
            <EmployeeChart data={departmentBreakdown} headingAs="h2" />
          </Suspense>
        </div>

        {/* Row 2: Strategic Initiatives & Performance (Matched Equal Height) */}
        <div className="flex flex-col h-full">
          <ProjectOverview projects={activeProjectsList && activeProjectsList.length > 0 ? activeProjectsList : projects} />
        </div>
        <div className="flex flex-col h-full">
          <Suspense fallback={<div className="h-[420px] rounded-2xl bg-slate-100/70 dark:bg-slate-800/40" />}>
            <TopEmployees employees={employees} />
          </Suspense>
        </div>

        {/* Row 3: Financial Postings & Live Team Pulse (Matched Equal Height) */}
        <div className="flex flex-col h-full">
          <RecentTransactions transactions={recentTransactions && recentTransactions.length > 0 ? recentTransactions : transactions} />
        </div>
        <div className="flex flex-col h-full">
          <RecentActivities activities={recentActivities} />
        </div>
      </div>

      {/* 4. Key Enterprise Accounts Showcase Banner */}
      <div>
        <Suspense fallback={<div className="h-[240px] rounded-2xl bg-slate-100/70 dark:bg-slate-800/40" />}>
          <TopCustomers customers={effectiveTopRevenueAccounts} />
        </Suspense>
      </div>
    </div>
  );
};

export default Dashboard;

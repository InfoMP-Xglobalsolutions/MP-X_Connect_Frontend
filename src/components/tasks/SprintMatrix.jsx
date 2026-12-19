import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import Button from '../common/Button';
import Modal from '../common/Modal';
import SprintTaskModal from './SprintTaskModal';
import ConfirmDialog from '../common/ConfirmDialog';
import { setEmployees } from '../../store/slices/employeeSlice';
import { employeeService } from '../../services/employeeService';
import {
  ResponsiveContainer,
  PieChart as RechartsPie,
  Pie,
  Cell,
  BarChart as RechartsBar,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart as RechartsArea,
  Area,
} from 'recharts';
import {
  setSelectedSprint,
  setFilterEmployee,
  setFilterTaskType,
  setFilterPriority,
  setSearchQuery,
  addSprintTask,
  updateSprintTask,
  deleteSprintTask,
  buildTwoWeekSprints,
} from '../../store/slices/sprintSlice';
import {
  addTask,
  updateTask,
  deleteTask,
  setTasks,
} from '../../store/slices/taskSlice';
import { taskService } from '../../services/taskService';
import { Plus, Download, Printer, Search, Edit2, Trash2, Eye, Calendar, Clock, FileSpreadsheet, CheckCircle, BarChart3, PieChart as PieIcon, TrendingUp, Users, X, ChevronLeft, ChevronRight, ChevronDown, RotateCcw, Building2, ArrowLeft, ArrowRight } from '@/icons/pageIcons';
import { downloadSprintPlanExcel, exportSprintLetterheadPDF, formatDateAndDay, formatLeaveDateShort, calculateClosingFriday, snapToMonday, getSprintCapacityHours, getSprintWorkdaysList, isSprintTask, canUserManageSprint, sanitizeTaskType } from '../../utils/helpers';
import { useAuth } from '../../hooks/useAuth';
import { notificationService } from '../../services/notificationService';
import { setNotifications } from '../../store/slices/notificationSlice';

const getSprintWeeks = (startDate, closingDate) => {
  if (!startDate || !closingDate) return [];
  const dates = [];
  const cursor = new Date(`${startDate.slice(0, 10)}T00:00:00`);
  const end = new Date(`${closingDate.slice(0, 10)}T00:00:00`);

  while (cursor <= end) {
    if (cursor.getDay() !== 0 && cursor.getDay() !== 6) {
      dates.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const weeks = [];
  for (let i = 0; i < dates.length; i += 5) {
    const weekGroup = dates.slice(i, i + 5);
    if (weekGroup.length > 0) {
      weeks.push(weekGroup);
    }
  }
  return weeks;
};

const formatShortDate = (date) => date.toLocaleDateString('en-US', {
 timeZone: 'Asia/Kolkata',  month: 'short',
  day: 'numeric',
});

const getSprintMonth = (task) => {
  const startDate = task.sprintStartDate || task.sprint_start_date;
  if (startDate) {
    return new Date(`${startDate.slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'long' });
  }

  const duration = String(task.sprint || task.sprint_duration || '');
  const monthMatch = duration.match(/^([A-Za-z]+)/);
  return monthMatch ? monthMatch[1].charAt(0).toUpperCase() + monthMatch[1].slice(1).toLowerCase() : '-';
};

const MONTH_NAMES = [
  { short: 'Jan', full: 'January', index: 0 },
  { short: 'Feb', full: 'February', index: 1 },
  { short: 'Mar', full: 'March', index: 2 },
  { short: 'Apr', full: 'April', index: 3 },
  { short: 'May', full: 'May', index: 4 },
  { short: 'Jun', full: 'June', index: 5 },
  { short: 'Jul', full: 'July', index: 6 },
  { short: 'Aug', full: 'August', index: 7 },
  { short: 'Sep', full: 'September', index: 8 },
  { short: 'Oct', full: 'October', index: 9 },
  { short: 'Nov', full: 'November', index: 10 },
  { short: 'Dec', full: 'December', index: 11 },
];

const sprintMatchesMonthYear = (sprintGroup, filterYear, filterMonthIndex) => {
  if (!filterYear || filterMonthIndex === undefined || filterMonthIndex === null) return true;
  const startStr = sprintGroup?.sprintStartDate || sprintGroup?.sprint_start_date;
  const endStr = sprintGroup?.sprintClosingDate || sprintGroup?.sprint_closing_date;

  if (startStr) {
    const parts = String(startStr).slice(0, 10).split('-');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      if (y === filterYear && m === filterMonthIndex) return true;
    }
  }
  if (endStr) {
    const parts = String(endStr).slice(0, 10).split('-');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      if (y === filterYear && m === filterMonthIndex) return true;
    }
  }
  if (sprintGroup?.month && MONTH_NAMES[filterMonthIndex]) {
    const mName = String(sprintGroup.month).toLowerCase();
    if (
      mName.includes(MONTH_NAMES[filterMonthIndex].short.toLowerCase()) ||
      mName.includes(MONTH_NAMES[filterMonthIndex].full.toLowerCase())
    ) {
      if (!startStr || String(startStr).startsWith(String(filterYear))) return true;
    }
  }
  return false;
};

const getCutoffDate = (timeframe) => {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

  if (timeframe === 'One Month' || timeframe === '1 Month') {
    d.setMonth(d.getMonth() - 1);
  } else if (timeframe === 'Three Months' || timeframe === '3 Months' || timeframe === 'Quarterly') {
    d.setMonth(d.getMonth() - 3);
  } else if (timeframe === 'Six Months' || timeframe === '6 Months' || timeframe === 'Half Yearly' || timeframe === 'Halferly') {
    d.setMonth(d.getMonth() - 6);
  } else if (timeframe === '1 Year' || timeframe === 'One Year' || timeframe === 'Annually' || timeframe === 'Anually') {
    d.setFullYear(d.getFullYear() - 1);
  }
  return d;
};

const isSprintWithinTimeframe = (sprintGroup, timeframe) => {
  if (!timeframe || timeframe === 'All' || timeframe === 'All Time') return true;
  const cutoff = getCutoffDate(timeframe);
  const startStr = sprintGroup?.sprintStartDate || sprintGroup?.sprint_start_date;
  const endStr = sprintGroup?.sprintClosingDate || sprintGroup?.sprint_closing_date;

  if (endStr) {
    const endDate = new Date(`${String(endStr).slice(0, 10)}T23:59:59`);
    if (!isNaN(endDate.getTime()) && endDate >= cutoff) return true;
  }
  if (startStr) {
    const startDate = new Date(`${String(startStr).slice(0, 10)}T00:00:00`);
    if (!isNaN(startDate.getTime()) && startDate >= cutoff) return true;
  }
  try {
    const tsMap = JSON.parse(localStorage.getItem('mpx_closed_sprints_timestamps') || '{}');
    const dur = sprintGroup?.sprintName || sprintGroup?.sprint || '';
    const sDate = String(sprintGroup?.sprintStartDate || sprintGroup?.sprint_start_date || '').slice(0, 10);
    const ts =
      tsMap[sprintGroup?.sprintKey] ||
      (dur && sDate ? tsMap[`${dur}__${sDate}`] : null) ||
      (dur ? tsMap[dur] : null);
    if (ts) {
      const closeDate = new Date(ts);
      if (!isNaN(closeDate.getTime()) && closeDate >= cutoff) return true;
    }
  } catch {}

  return false;
};

export const SprintMatrix = ({
  tasks: propTasks = null,
  projectsList = [],
  onStatusChange,
  onEdit,
  onDelete,
  onReview,
  onViewTask,
  onViewProject,
  showCharts: externalShowCharts,
  onToggleCharts: externalToggleCharts,
  isClosedView = false,
  onOpenSprintClosing,
  onOpenAddSprint,
  selectedDepartment: externalSelectedDepartment,
  onSelectDepartment: externalOnSelectDepartment,
} = {}) => {
  const [internalShowCharts, setInternalShowCharts] = useState(false);
  const [commonLeaveModalGroup, setCommonLeaveModalGroup] = useState(null);
  const [commonLeaveSelectedDates, setCommonLeaveSelectedDates] = useState([]);
  const [commonLeaveTaskHours, setCommonLeaveTaskHours] = useState({});
  const [isApplyingCommonLeave, setIsApplyingCommonLeave] = useState(false);
  const [viewEmployeeModalData, setViewEmployeeModalData] = useState(null);
  const [viewSprintModalGroup, setViewSprintModalGroup] = useState(null);
  const [exportExcelModalOpen, setExportExcelModalOpen] = useState(false);
  const [internalSelectedDepartmentView, setInternalSelectedDepartmentView] = useState(null);
  const selectedDepartmentView = externalSelectedDepartment !== undefined ? externalSelectedDepartment : internalSelectedDepartmentView;
  const setSelectedDepartmentView = externalOnSelectDepartment || setInternalSelectedDepartmentView;
  const [selectedClosedSprintKey, setSelectedClosedSprintKey] = useState(null);
  const tableScrollRefs = useRef({});
  const [scrollMetrics, setScrollMetrics] = useState({});

  const syncScrollMetrics = (key) => {
    const el = tableScrollRefs.current[key];
    if (!el) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    const left = el.scrollLeft;
    setScrollMetrics((prev) => {
      if (prev[key]?.left === left && prev[key]?.max === max) return prev;
      return { ...prev, [key]: { left, max } };
    });
  };
  const showCharts = externalShowCharts !== undefined ? externalShowCharts : internalShowCharts;
  const toggleCharts = externalToggleCharts || (() => setInternalShowCharts((prev) => !prev));
  const dispatch = useDispatch();
  const {
    sprints,
    selectedSprint,
    filterEmployee,
    filterTaskType,
    filterPriority,
    searchQuery,
  } = useSelector((state) => state.sprint);

  const reduxTasks = useSelector((state) => state.tasks.tasks);
  const sprintSliceTasks = useSelector((state) => state.sprint.sprintTasks);
  const reduxEmployees = useSelector((state) => state.employees.employees);

  useEffect(() => {
    dispatch(setSelectedSprint(''));
    taskService.getTasks({}, { forceRefresh: true }).then((fresh) => {
      if (Array.isArray(fresh) && fresh.length > 0) {
        dispatch(setTasks(fresh));
      }
    }).catch(() => {});
    employeeService.getEmployees().then((list) => {
      if (Array.isArray(list) && list.length > 0) {
        dispatch(setEmployees(list));
      }
    }).catch(() => {});
  }, [dispatch]);
  const effectiveSprints = useMemo(
    () => (sprints.length > 0 ? sprints : buildTwoWeekSprints()),
    [sprints]
  );

  const officialEmployeeNames = useMemo(() => {
    return (reduxEmployees || [])
      .map((e) => (e.name || e.full_name || '').trim())
      .filter(Boolean);
  }, [reduxEmployees]);

  const empDeptMap = useMemo(() => {
    const m = {};
    (reduxEmployees || []).forEach((e) => {
      const name = String(e.name || e.full_name || '').trim().toLowerCase();
      const dept = String(e.department || '').trim();
      if (name && dept) m[name] = dept;
    });
    return m;
  }, [reduxEmployees]);

  const getTaskDepartment = (t) => {
    if (!t) return '';
    const explicit = String(t.department || t.sprint_department || '').trim();
    if (!explicit || ['general', 'unassigned'].includes(explicit.toLowerCase())) return '';
    return explicit;
  };

  const normalizeEmpName = (raw) => {
    if (!raw) return '';
    const trimmed = String(raw).trim();
    if (officialEmployeeNames.length === 0) return trimmed;
    const exact = officialEmployeeNames.find((n) => n === trimmed);
    if (exact) return exact;
    const lowerMatch = officialEmployeeNames.find((n) => n.toLowerCase() === trimmed.toLowerCase());
    if (lowerMatch) return lowerMatch;
    const partial = officialEmployeeNames.find(
      (n) => n.toLowerCase().includes(trimmed.toLowerCase()) || trimmed.toLowerCase().includes(n.toLowerCase())
    );
    return partial || trimmed;
  };

  const normalizePriority = (val) => {
    if (!val) return '';
    const s = String(val).trim().toLowerCase();
    if (s === 'high' || s === 'urgent') return 'High';
    if (s === 'low') return 'Low';
    if (s === 'medium') return 'Medium';
    return val;
  };

  const allTasks = useMemo(() => {
    const map = new Map();
    const sourceTasks = propTasks && propTasks.length > 0 ? propTasks : (reduxTasks || []);
    sourceTasks.forEach((t) => {
      if (t && (isSprintTask(t) || t.sprint || t.sprint_duration || t.sprintStartDate || t.sprint_start_date)) {
        const key = String(t.rawId || t.id);
        const cachedPri = key ? localStorage.getItem(`mpx_task_priority_${key}`) : null;
        const pri = normalizePriority(cachedPri || t.priority);
        if (key) map.set(key, { ...t, priority: pri });
      }
    });
    sprintSliceTasks.forEach((st) => {
      const key = String(st.rawId || st.id);
      if (key) {
        const cachedPri = localStorage.getItem(`mpx_task_priority_${key}`);
        const pri = normalizePriority(cachedPri || st.priority);
        if (!map.has(key)) {
          map.set(key, { ...st, priority: pri });
        } else {
          const existing = map.get(key);
          map.set(key, { ...existing, ...st, priority: pri, taskOrder: existing.taskOrder ?? st.taskOrder });
        }
      }
    });
    return Array.from(map.values());
  }, [propTasks, reduxTasks, sprintSliceTasks]);

  const { user } = useAuth();
  const reduxUser = useSelector((state) => state.auth?.user);
  const currentUser = user || reduxUser;

  const matchedEmp = useMemo(() => {
    if (!reduxEmployees || !currentUser) return null;
    const cEmail = String(currentUser.email || currentUser.username || '').toLowerCase().trim();
    const cId = String(currentUser.id || currentUser.empId || currentUser.employee_id || '').toLowerCase().trim();
    return reduxEmployees.find((e) => {
      const eEmail = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase().trim();
      const eId = String(e.id || e.empId || e.employee_id || '').toLowerCase().trim();
      return (eEmail && cEmail && eEmail === cEmail) || (eId && cId && eId === cId);
    });
  }, [reduxEmployees, currentUser]);

  const effectiveUser = useMemo(() => {
    const authRole = String(currentUser?.role || currentUser?.role_name || '').toUpperCase().trim();
    const isAuthPrivileged = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'HR', 'HR MANAGER', 'MANAGER', 'PROJECT MANAGER', 'TL', 'TEAM LEAD', 'LEAD'].some(r => authRole === r || authRole.includes(r));

    if (matchedEmp) {
      const empRole = String(matchedEmp.role || matchedEmp.job_role || '').toUpperCase().trim();
      return {
        ...currentUser,
        ...matchedEmp,
        role: isAuthPrivileged ? authRole : (empRole || authRole),
      };
    }
    return currentUser;
  }, [matchedEmp, currentUser]);

  const isPrivilegedRole = (roleStr) => {
    const r = String(roleStr || '').toUpperCase().trim();
    if (!r) return false;
    return ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'HR', 'HR MANAGER', 'HR_MANAGER', 'MANAGER', 'PROJECT MANAGER', 'PROJECT_MANAGER', 'TL', 'TEAM LEAD', 'TEAM_LEAD', 'LEAD'].some(
      (p) => r === p || r.includes(p)
    );
  };

  const isExplicitEmployee = (roleStr) => {
    const r = String(roleStr || '').toUpperCase().trim();
    return r === 'EMPLOYEE' || r === 'STAFF' || r.includes('EMPLOYEE');
  };

  const canManageSprint = useMemo(() => {
    const checkBool = (val) => val === true || val === 1 || val === 'true' || val === '1';
    const authRole = String(currentUser?.role || currentUser?.role_name || '').toUpperCase().trim();
    const empRole = String(matchedEmp?.role || matchedEmp?.job_role || '').toUpperCase().trim();

    // If strictly an employee and not privileged, cannot manage sprint
    if ((isExplicitEmployee(authRole) || isExplicitEmployee(empRole)) && !isPrivilegedRole(authRole) && !isPrivilegedRole(empRole)) {
      return false;
    }

    if (
      checkBool(currentUser?.is_admin) ||
      checkBool(currentUser?.is_manager) ||
      checkBool(currentUser?.is_lead) ||
      checkBool(currentUser?.is_hr)
    ) {
      return true;
    }

    return Boolean(canUserManageSprint(effectiveUser) || canUserManageSprint(currentUser));
  }, [currentUser, matchedEmp, effectiveUser]);

  const isRegularEmployee = useMemo(() => {
    const authRole = String(currentUser?.role || currentUser?.role_name || '').toUpperCase().trim();
    const empRole = String(matchedEmp?.role || matchedEmp?.job_role || '').toUpperCase().trim();
    if (isPrivilegedRole(authRole) || isPrivilegedRole(empRole)) {
      return false;
    }
    return isExplicitEmployee(authRole) || isExplicitEmployee(empRole) || !canManageSprint;
  }, [currentUser, matchedEmp, canManageSprint]);

  const canEditDeleteSprint = Boolean(canManageSprint && !isRegularEmployee);

  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [isClosingTask, setIsClosingTask] = useState(false);
  const [targetEmployeeForAdd, setTargetEmployeeForAdd] = useState('');
  const [presetSprintInfo, setPresetSprintInfo] = useState(null);
  const [openCarryForwardDirectly, setOpenCarryForwardDirectly] = useState(false);

  const handleOpenCarryForwardFromBoard = () => {
    setEditingTask(null);
    setTargetEmployeeForAdd('');
    setPresetSprintInfo(null);
    setOpenCarryForwardDirectly(true);
    setIsModalOpen(true);
  };
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filterMonth, setFilterMonth] = useState('All');
  const [filterWeek, setFilterWeek] = useState('All');
  const [filterSprintStatus, setFilterSprintStatus] = useState('All');
  const [closedSprints, setClosedSprints] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mpx_closed_sprints') || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.filter(
        (s) =>
          typeof s === 'string' &&
          s.trim() !== '' &&
          s !== 'ALL' &&
          s.includes('__')
      );
    } catch {
      return [];
    }
  });

  // Sync closedSprints state whenever localStorage is updated in another tab or component
  useEffect(() => {
    const syncClosedSprints = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('mpx_closed_sprints') || '[]');
        if (Array.isArray(saved)) {
          setClosedSprints(
            saved.filter(
              (s) =>
                typeof s === 'string' &&
                s.trim() !== '' &&
                s !== 'ALL' &&
                s.includes('__')
            )
          );
        }
      } catch {}
    };

    window.addEventListener('storage', syncClosedSprints);
    window.addEventListener('mpx_tasks_updated', syncClosedSprints);
    return () => {
      window.removeEventListener('storage', syncClosedSprints);
      window.removeEventListener('mpx_tasks_updated', syncClosedSprints);
    };
  }, []);

  // Clean any invalid format keys from closedSprints on mount without un-closing closed sprints
  useEffect(() => {
    setClosedSprints((prev) => {
      if (!Array.isArray(prev) || prev.length === 0) return prev;
      const cleaned = prev.filter(
        (s) =>
          typeof s === 'string' &&
          s.trim() !== '' &&
          s !== 'ALL' &&
          !['1 Week', '2 Weeks', '1 Month', 'Sprint'].includes(s.trim()) &&
          s.includes('__')
      );
      if (cleaned.length !== prev.length) {
        try {
          localStorage.setItem('mpx_closed_sprints', JSON.stringify(cleaned));
        } catch {}
      }
      return cleaned;
    });
  }, []);

  const [expandedWeeks, setExpandedWeeks] = useState({});

  const isProjectTask = (t) => {
    if (!t) return false;
    if (t.is_sprint_task || t.isSprintTask || t.sprint || t.sprint_duration) {
      return false;
    }
    const pName = t.projectName || t.project_association || t.project || t.project_name;
    if (pName && String(pName).trim() !== '' && String(pName).toLowerCase() !== 'general') {
      return true;
    }
    if (t.projectId || t.project_id) {
      return true;
    }
    return false;
  };

  // Identify whether the sprint group a task belongs to has been closed
  const isSprintClosedGroup = useMemo(() => {
    return (t) => {
      if (!t) return false;
      const dur = String(t.sprint || t.sprint_duration || t.sprintName || '').trim();
      const rawStart = t.sprintStartDate || t.sprint_start_date || '';
      const startDate = String(rawStart).slice(0, 10);
      const tDept = getTaskDepartment(t).toLowerCase();
      const sprintKey = t.sprintKey || `${dur}__${startDate}`;
      const deptSprintKey = tDept ? `${tDept}__${dur}__${startDate}` : sprintKey;

      // Check all sibling tasks belonging to this sprint (scoped by department when present)
      const siblingTasks = allTasks.filter((task) => {
        if (isProjectTask(task)) return false;
        const sDur = String(task.sprint || task.sprint_duration || '').trim();
        const sStart = String(task.sprintStartDate || task.sprint_start_date || '').slice(0, 10);
        if (`${sDur}__${sStart}` !== `${dur}__${startDate}`) return false;
        if (tDept) {
          const sDept = getTaskDepartment(task).toLowerCase();
          return sDept === tDept;
        }
        return true;
      });

      // If any task in this sprint is still active/open (e.g. To Do / Backlog / In Progress), it is NOT closed
      const hasOpenTasks = siblingTasks.some((stk) => {
        const st = String(stk.status || stk.task_status || '').toLowerCase().trim();
        return (
          st === 'todo' ||
          st.includes('to do') ||
          st.includes('backlog') ||
          st.includes('progress') ||
          st.includes('pending') ||
          st.includes('open')
        );
      });
      if (hasOpenTasks) {
        return false;
      }

      // 1. Explicitly closed in closedSprints storage
      if (
        closedSprints.includes(deptSprintKey) ||
        closedSprints.includes(sprintKey) ||
        (dur && startDate && closedSprints.includes(`${dur}__${startDate}`)) ||
        (dur && closedSprints.includes(dur))
      ) {
        return true;
      }

      if (siblingTasks.length === 0) {
        return Boolean(closedSprints.includes(deptSprintKey) || closedSprints.includes(sprintKey));
      }

      // 2. Or all tasks in this sprint are finalized
      const allFinalized = siblingTasks.every((stk) => {
        const st = String(stk.status || stk.task_status || '').toLowerCase().trim();
        return (
          st === 'delivered' ||
          st === 'completed' ||
          st === 'needs improvement' ||
          st === 'closed' ||
          st === 'done'
        );
      });

      return allFinalized;
    };
  }, [closedSprints, allTasks]);

  // All closed sprint groups sorted so that the LASTLY closed sprint is FIRST (in front)
  const allClosedSprintGroups = useMemo(() => {
    if (!isClosedView) return [];
    const map = {};
    allTasks.forEach((t) => {
      if (isProjectTask(t)) return;
      if (!isSprintClosedGroup(t)) return;

      const dur = String(t.sprint || t.sprint_duration || 'Sprint').trim();
      const rawStart = t.sprintStartDate || t.sprint_start_date || '';
      const startDate = String(rawStart).slice(0, 10);
      const sprintKey = `${dur}__${startDate}`;

      if (!map[sprintKey]) {
        const storedClosing = t.sprintClosingDate || t.sprint_closing_date || '';
        const closingDate = (storedClosing && String(storedClosing).slice(0, 10) > startDate)
          ? storedClosing
          : calculateClosingFriday(startDate, dur);
        map[sprintKey] = {
          sprintKey,
          sprintName: dur,
          sprintStartDate: startDate,
          sprintClosingDate: closingDate,
          month: getSprintMonth(t),
          tasks: [],
          maxTaskId: 0,
        };
      }

      map[sprintKey].tasks.push(t);
      const tid = Number(t.id || t.rawId) || 0;
      if (tid > map[sprintKey].maxTaskId) {
        map[sprintKey].maxTaskId = tid;
      }
    });

    let tsMap = {};
    try {
      tsMap = JSON.parse(localStorage.getItem('mpx_closed_sprints_timestamps') || '{}');
    } catch {}

    const list = Object.values(map);
    // Sort so that the LASTLY closed sprint is FIRST (index 0)
    list.sort((a, b) => {
      const tsA = tsMap[a.sprintKey] ? new Date(tsMap[a.sprintKey]).getTime() : 0;
      const tsB = tsMap[b.sprintKey] ? new Date(tsMap[b.sprintKey]).getTime() : 0;
      if (tsA && tsB && tsA !== tsB) return tsB - tsA;
      if (tsB && !tsA) return 1;
      if (tsA && !tsB) return -1;

      const idxA = closedSprints.indexOf(a.sprintKey);
      const idxB = closedSprints.indexOf(b.sprintKey);
      if (idxA !== -1 && idxB !== -1 && idxA !== idxB) return idxB - idxA;
      if (idxB !== -1 && idxA === -1) return 1;
      if (idxA !== -1 && idxB === -1) return -1;

      const dateA = a.sprintClosingDate || a.sprintStartDate || '';
      const dateB = b.sprintClosingDate || b.sprintStartDate || '';
      if (dateA && dateB && dateA !== dateB) return dateB.localeCompare(dateA);

      return b.maxTaskId - a.maxTaskId;
    });

    return list;
  }, [allTasks, isSprintClosedGroup, isClosedView, closedSprints]);

  const [closedTimeframe, setClosedTimeframe] = useState('Latest Closed');
  const [selectedMonthYear, setSelectedMonthYear] = useState(null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear());
  const calendarRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (calendarRef.current && !calendarRef.current.contains(e.target)) {
        setIsCalendarOpen(false);
      }
    };
    if (isCalendarOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCalendarOpen]);

  const baseFilteredTasks = useMemo(() => {
    return allTasks.filter((t) => {
      if (isProjectTask(t)) return false;
      // In active Sprint Plan, hide closed sprints; in Closed Sprint view, show ONLY closed sprints!
      const isClosed = isSprintClosedGroup(t);
      if (isClosedView ? !isClosed : isClosed) return false;

      // In closed sprint view:
      // By default (when no month is selected), ONLY the recently closed sprint is displayed on the view page!
      // Other closed sprints can be seen by selecting the month in the calendar.
      if (isClosedView) {
        const dur = String(t.sprint || t.sprint_duration || '').trim();
        const rawStart = t.sprintStartDate || t.sprint_start_date || '';
        const startDate = String(rawStart).slice(0, 10);
        const sprintKey = `${dur}__${startDate}`;

        const sprintGroup = allClosedSprintGroups.find((g) => g.sprintKey === sprintKey);
        const latestKey = allClosedSprintGroups[0]?.sprintKey;
        if (selectedMonthYear) {
          if (sprintGroup && !sprintMatchesMonthYear(sprintGroup, selectedMonthYear.year, selectedMonthYear.monthIndex)) {
            return false;
          }
        } else if (closedTimeframe === 'Latest Closed' || !closedTimeframe) {
          // Show ONLY the latest closed sprint by default
          if (sprintKey !== latestKey) {
            return false;
          }
        } else if (allClosedSprintGroups.some((g) => g.sprintKey === closedTimeframe)) {
          // If a specific sprint is selected from the dropdown
          if (sprintKey !== closedTimeframe) {
            return false;
          }
        } else {
          // If a timeframe is selected (One Month, Three Months, etc.)
          const isLatest = sprintKey === latestKey;
          if (!isLatest && sprintGroup && !isSprintWithinTimeframe(sprintGroup, closedTimeframe)) {
            return false;
          }
        }
      }

      const taskSprint = t.sprint || t.sprint_duration || '';
      const matchesSprint = !selectedSprint || !taskSprint || taskSprint === selectedSprint;
      const rawEmp = t.employee || t.assignee || t.assigned_employee || '';
      const emp = normalizeEmpName(rawEmp) || rawEmp;
      const matchesEmp = filterEmployee === 'All' || emp === filterEmployee || rawEmp === filterEmployee;
      const type = t.taskType || t.task_type || '';
      const matchesType = filterTaskType === 'All' || type === filterTaskType;
      const taskMonth = t.month || t.sprint_month || '';
      const taskWeek = t.week || t.sprint_week || '';
      const matchesMonth = filterMonth === 'All' || taskMonth === filterMonth;
      const matchesWeek = filterWeek === 'All' || taskWeek === filterWeek;
      const matchesPriority = filterPriority === 'All' || t.priority === filterPriority;

      const desc = t.description || t.title || t.task_description || '';
      const rem = t.remarks || '';
      const matchesSearch =
        !searchQuery ||
        desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rawEmp.toLowerCase().includes(searchQuery.toLowerCase()) ||
        type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rem.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesSprint && matchesEmp && matchesType && matchesMonth && matchesWeek && matchesPriority && matchesSearch;
    });
  }, [allTasks, isSprintClosedGroup, isClosedView, selectedMonthYear, closedTimeframe, allClosedSprintGroups, selectedSprint, filterEmployee, filterTaskType, filterMonth, filterWeek, filterPriority, searchQuery, officialEmployeeNames]);

  const departmentOverviewGroups = useMemo(() => {
    const map = {};
    const canonicalByLower = {};

    const ensureDeptBucket = (deptName) => {
      const clean = String(deptName || '').trim();
      const key = clean.toLowerCase();
      if (!clean || ['general', 'unassigned'].includes(key)) return null;
      if (!canonicalByLower[key]) {
        canonicalByLower[key] = clean;
        map[clean] = {
          name: clean,
          sprintKeys: new Set(),
          employees: new Set(),
          taskCount: 0,
        };
      }
      return map[canonicalByLower[key]];
    };

    const baseDepts = ['Web Development', 'AI & ML', 'Electrical Sector', 'server & Devops'];
    let savedCustom = [];
    try {
      const raw = localStorage.getItem('mpx_sprint_departments');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) savedCustom = parsed;
      }
    } catch {}
    [...baseDepts, ...savedCustom].forEach((d) => ensureDeptBucket(d));

    baseFilteredTasks.forEach((t) => {
      const dept = getTaskDepartment(t);
      const bucket = ensureDeptBucket(dept);
      if (!bucket) return;
      const dur = String(t.sprint || t.sprint_duration || 'Sprint 1').trim();
      const startDate = String(t.sprintStartDate || t.sprint_start_date || '').slice(0, 10);
      const sprintKey = `${dur}__${startDate}`;
      const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
      const emp = normalizeEmpName(rawEmp) || rawEmp;

      bucket.sprintKeys.add(sprintKey);
      if (emp) bucket.employees.add(emp);
      bucket.taskCount += 1;
    });
    return Object.values(map);
  }, [baseFilteredTasks, isClosedView, empDeptMap, officialEmployeeNames]);

  const filteredTasks = useMemo(() => {
    if (!selectedDepartmentView) return baseFilteredTasks;
    const targetLower = selectedDepartmentView.toLowerCase().trim();
    return baseFilteredTasks.filter((t) => getTaskDepartment(t).toLowerCase().trim() === targetLower);
  }, [baseFilteredTasks, selectedDepartmentView, empDeptMap, officialEmployeeNames]);

  const groupedBySprint = useMemo(() => {
    const map = {};
    filteredTasks.forEach((t) => {
      const dur = String(t.sprint || t.sprint_duration || 'Sprint 1').trim();
      const rawStart = t.sprintStartDate || t.sprint_start_date || '';
      const startDate = String(rawStart).slice(0, 10);
      const sprintKey = `${dur}__${startDate}`;

      if (!map[sprintKey]) {
        const storedClosing = t.sprintClosingDate || t.sprint_closing_date || '';
        const closingDate = (storedClosing && String(storedClosing).slice(0, 10) > startDate)
          ? storedClosing
          : calculateClosingFriday(startDate, dur);
        map[sprintKey] = {
          sprintKey,
          sprintName: dur,
          sprintStartDate: startDate,
          sprintClosingDate: closingDate,
          month: getSprintMonth(t),
          tasks: [],
          employeesMap: {},
        };
      }

      map[sprintKey].tasks.push(t);

      const rawEmp = String(t.employee || t.assignee || t.assigned_employee || 'Unassigned').trim();
      const emp = normalizeEmpName(rawEmp) || rawEmp;
      if (!map[sprintKey].employeesMap[emp]) {
        map[sprintKey].employeesMap[emp] = [];
      }
      map[sprintKey].employeesMap[emp].push(t);
    });

    Object.values(map).forEach((sprintGroup) => {
      Object.keys(sprintGroup.employeesMap).forEach((empName) => {
        sprintGroup.employeesMap[empName].sort((a, b) => {
          const orderA = a.taskOrder !== undefined && a.taskOrder !== null ? a.taskOrder : (a.topicIndex !== undefined && a.topicIndex !== null ? a.topicIndex : Infinity);
          const orderB = b.taskOrder !== undefined && b.taskOrder !== null ? b.taskOrder : (b.topicIndex !== undefined && b.topicIndex !== null ? b.topicIndex : Infinity);
          if (orderA !== Infinity && orderB !== Infinity && orderA !== orderB) {
            return orderA - orderB;
          }
          const numA = Number(a.rawId || String(a.id || '').replace(/\D/g, '')) || 0;
          const numB = Number(b.rawId || String(b.id || '').replace(/\D/g, '')) || 0;
          if (numA !== 0 && numB !== 0 && numA !== numB) {
            return numA - numB;
          }
          const dateA = new Date(a.created_at || a.createdAt || 0).getTime();
          const dateB = new Date(b.created_at || b.createdAt || 0).getTime();
          if (dateA !== 0 && dateB !== 0 && dateA !== dateB) {
            return dateA - dateB;
          }
          return String(a.id || '').localeCompare(String(b.id || ''));
        });
      });
    });

    return map;
  }, [filteredTasks]);

  const displayedSprintGroups = useMemo(() => {
    const groups = Object.values(groupedBySprint);
    if (isClosedView && allClosedSprintGroups.length > 0) {
      const orderMap = new Map();
      allClosedSprintGroups.forEach((g, idx) => orderMap.set(g.sprintKey, idx));
      groups.sort((a, b) => {
        const idxA = orderMap.has(a.sprintKey) ? orderMap.get(a.sprintKey) : 999;
        const idxB = orderMap.has(b.sprintKey) ? orderMap.get(b.sprintKey) : 999;
        return idxA - idxB;
      });
    }
    return groups;
  }, [groupedBySprint, isClosedView, allClosedSprintGroups]);

  const completedCount = useMemo(() => {
    return filteredTasks.filter((t) => {
      const rawSt = String(t.status || t.task_status || '').toLowerCase().trim();
      return rawSt === 'completed' || rawSt === 'delivered' || rawSt === 'done';
    }).length;
  }, [filteredTasks]);

  const delayedCount = useMemo(() => {
    return filteredTasks.filter((t) => {
      const rawSt = String(t.status || t.task_status || '').toLowerCase().trim();
      return rawSt !== 'completed' && rawSt !== 'delivered' && rawSt !== 'done';
    }).length;
  }, [filteredTasks]);

  const totalActualHours = useMemo(() => {
    return filteredTasks.reduce((acc, curr) => acc + (Number(curr.actualHours || curr.actual_hours) || 0), 0);
  }, [filteredTasks]);

  const totalEstimatedHours = useMemo(() => {
    return filteredTasks.reduce((acc, curr) => acc + (Number(curr.estimatedHours || curr.estimated_hours) || 0), 0);
  }, [filteredTasks]);

  const efficiencyPercent = useMemo(() => {
    if (filteredTasks.length === 0) return 100;
    return Math.round((completedCount / filteredTasks.length) * 100);
  }, [completedCount, filteredTasks.length]);

  const uniqueEmployees = useMemo(() => {
    if (officialEmployeeNames.length > 0) {
      return ['All', ...Array.from(new Set(officialEmployeeNames)).sort((a, b) => a.localeCompare(b))];
    }
    const set = new Set(allTasks.map((t) => t.employee || t.assignee || t.assigned_employee).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [officialEmployeeNames, allTasks]);

  const employeeSelectWidth = useMemo(() => {
    const val = filterEmployee || 'All';
    try {
      if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.font = '12px "Segoe UI", system-ui, -apple-system, sans-serif';
          const textWidth = ctx.measureText(val).width;
          const total = Math.ceil(textWidth + 40);
          return `${Math.min(240, Math.max(64, total))}px`;
        }
      }
    } catch {
      // fallback below
    }
    return val === 'All' ? '64px' : `${Math.min(240, Math.max(64, val.length * 8 + 36))}px`;
  }, [filterEmployee]);

  const uniqueTaskTypes = useMemo(() => {
    const set = new Set(allTasks.map((t) => t.taskType || t.task_type).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [allTasks]);

  const availableSprints = useMemo(() => {
    const sprintNames = new Set();
    allTasks
      .filter((task) => (isClosedView ? isSprintClosedGroup(task) : !isSprintClosedGroup(task)))
      .map((task) => task.sprint || task.sprint_duration || '')
      .map((sprintName) => String(sprintName).trim())
      .filter(Boolean)
      .forEach((sprintName) => sprintNames.add(sprintName));

    return Array.from(sprintNames);
  }, [allTasks, isSprintClosedGroup, isClosedView]);

  const availableMonths = useMemo(() => (
    ['All', ...new Set(allTasks.map((task) => task.month || task.sprint_month).filter(Boolean))]
  ), [allTasks]);

  const availableWeeks = useMemo(() => (
    ['All', ...new Set(allTasks.map((task) => task.week || task.sprint_week).filter(Boolean))]
  ), [allTasks]);

  const selectedSprintDefinition = effectiveSprints.find((sprint) => sprint.name === selectedSprint);
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  const selectedSprintTasks = selectedSprint
    ? allTasks.filter((task) => (task.sprint || task.sprint_duration || '') === selectedSprint)
    : allTasks;
  const selectedSprintClosingDate = selectedSprintTasks
    .map((task) => task.sprintClosingDate || task.sprint_closing_date)
    .find(Boolean) || selectedSprintDefinition?.endDate;
  
  const sprintHasClosed = Boolean(selectedSprintClosingDate && selectedSprintClosingDate <= todayKey);
  
  // Columns (Actual Hours, Status, Bugs, Remarks) show ONLY after sprint closes
  const showSprintCloseColumns = useMemo(() => {
    if (isClosedView) return true;
    if (filterSprintStatus === 'Closed') return true;
    if (filterSprintStatus === 'Active') return false;
    if (selectedSprint) {
      const hasActive = selectedSprintTasks.some((t) => {
        const st = String(t.status || t.task_status || '').toLowerCase().trim();
        const actVal = Number(
          t.actualHours !== undefined && t.actualHours !== null
            ? t.actualHours
            : (t.actual_hours || 0)
        );
        return (
          st === 'to do / backlog' ||
          st === 'to do' ||
          st === 'in progress' ||
          st === 'pending' ||
          (st !== 'delivered' && st !== 'completed' && st !== 'needs improvement' && actVal === 0)
        );
      });
      const allFinalized =
        selectedSprintTasks.length > 0 &&
        !hasActive &&
        selectedSprintTasks.every((t) => {
          const actVal = Number(
            t.actualHours !== undefined && t.actualHours !== null
              ? t.actualHours
              : (t.actual_hours || 0)
          );
          return actVal > 0;
        });
      const isClosedInStorage = closedSprints.some(
        (k) => k === selectedSprint || k.startsWith(`${selectedSprint}__`)
      );
      if ((allFinalized || isClosedInStorage) && !hasActive) return true;
      return false;
    }
    return false;
  }, [filterSprintStatus, selectedSprint, closedSprints, selectedSprintTasks]);

  const isSelectedSprintClosingFriday = selectedSprintTasks.some((task) => {
    const closingDateStr = task.sprintClosingDate || task.sprint_closing_date || calculateClosingFriday(task.sprintStartDate || task.sprint_start_date, task.sprint || task.sprint_duration);
    return closingDateStr === todayKey;
  }) || (selectedSprintClosingDate === todayKey);

  const canCloseSelectedSprint = isSelectedSprintClosingFriday && selectedSprintTasks.some(
    (task) => task.status !== 'done' && task.status !== 'Delivered' && task.review_decision !== 'approved'
  );

  // CHART DATASETS FOR ACTIVE SPRINT PERFORMANCE
  const statusChartData = useMemo(() => {
    const counts = { Delivered: 0, 'In Progress': 0, Pending: 0, Delayed: 0 };
    filteredTasks.forEach((t) => {
      const rawSt = String(t.status || t.task_status || '').toLowerCase().trim();
      if (rawSt === 'completed' || rawSt === 'delivered' || rawSt === 'done') {
        counts.Delivered++;
      } else if (rawSt === 'delayed') {
        counts.Delayed++;
      } else if (rawSt === 'pending') {
        counts.Pending++;
      } else {
        counts['In Progress']++;
      }
    });
    return [
      { name: 'Delivered', value: counts.Delivered, color: '#10b981' },
      { name: 'In Progress', value: counts['In Progress'], color: '#3b82f6' },
      { name: 'Pending', value: counts.Pending, color: '#f59e0b' },
      { name: 'Delayed', value: counts.Delayed, color: '#f43f5e' },
    ].filter((d) => d.value > 0);
  }, [filteredTasks]);

  const empChartData = useMemo(() => {
    const map = {};
    filteredTasks.forEach((t) => {
      const emp = t.employee || t.assignee || t.assigned_employee || 'Unassigned';
      map[emp] = (map[emp] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, tasks: count }));
  }, [filteredTasks]);

  const hoursChartData = useMemo(() => {
    const map = {};
    filteredTasks.forEach((t) => {
      const emp = t.employee || t.assignee || t.assigned_employee || 'Unassigned';
      if (!map[emp]) {
        map[emp] = { name: emp, planned: 0, actual: 0, estimated: 0 };
      }
      map[emp].estimated += Number(t.estimatedHours || t.estimated_hours) || 0;
      map[emp].actual += Number(t.actualHours || t.actual_hours) || 0;
      map[emp].planned += Number(t.planningHours || t.planning_hours) || 0;
    });
    return Object.values(map);
  }, [filteredTasks]);

  const progressChartData = useMemo(() => {
    const totalTasks = filteredTasks.length;
    const deliveredTasks = filteredTasks.filter((t) => {
      const rawSt = String(t.status || t.task_status || '').toLowerCase().trim();
      return rawSt === 'completed' || rawSt === 'delivered' || rawSt === 'done';
    }).length;
    const percent = totalTasks > 0 ? Math.round((deliveredTasks / totalTasks) * 100) : 0;
    return [
      { step: 'Start', completion: 0 },
      { step: 'Planning', completion: 25 },
      { step: 'In Progress', completion: Math.min(75, Math.max(25, percent)) },
      { step: 'Delivered', completion: percent },
    ];
  }, [filteredTasks]);

  const getSprintExportFileName = (extension = 'xlsx') => {
    return `Sprint Plan Report.${extension}`;
  };

  const exportGroupsToExcel = (groupsToExport, customTitle = null) => {
    if (!groupsToExport || groupsToExport.length === 0) return;

    const tasksToExport = groupsToExport.flatMap((g) => g.tasks || []);
    if (tasksToExport.length === 0) return;

    let compCount = 0;
    let delCount = 0;
    let estHrs = 0;
    let actHrs = 0;
    tasksToExport.forEach((t) => {
      const est = Number(t.estimatedHours || t.estimated_hours) || 0;
      const act = Number(t.actualHours || t.actual_hours) || 0;
      estHrs += est;
      actHrs += act;
      const st = String(t.status || t.task_status || '').toLowerCase();
      if (st === 'delivered' || st === 'completed' || st === 'done') compCount += 1;
      else if (st === 'needs improvement' || (act > est && est > 0)) delCount += 1;
    });
    const effPct = estHrs > 0 ? Math.min(100, Math.round((actHrs / estHrs) * 100)) : 0;

    const singleGroup = groupsToExport.length === 1 ? groupsToExport[0] : null;
    const labelName = singleGroup ? singleGroup.sprintName : (selectedSprint || 'All Sprints');

    const analyticsAoa = [
      ['ACTIVE SPRINT PERFORMANCE & ANALYTICS REPORT'],
      ['Generated On', new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })],
      ['Selected Sprint', labelName],
      [],
      ['1. SPRINT OVERVIEW METRICS'],
      ['Metric', 'Value'],
      ['Sprint Duration', labelName],
      ['Total Sprint Tasks', tasksToExport.length],
      ['Completed Tasks', compCount],
      ['Delayed Tasks', delCount],
      ['Total Estimated Hours', estHrs],
      ['Total Actual Hours', actHrs],
      ['Team Efficiency %', `${effPct}%`],
      [],
      ['2. SPRINT BREAKDOWN BY TIMELINE & DETAILS'],
      ['Sprint Name', 'Duration', 'Work Days', 'Start Date', 'End Date', 'Month', 'Status', 'Total Tasks'],
      ...groupsToExport.map((g) => [
        g.sprintName,
        g.sprintName,
        g.sprintName.toLowerCase().includes('month') ? 'Month Workdays' : 'Mon - Fri',
        formatDateAndDay(g.sprintStartDate),
        formatDateAndDay(g.sprintClosingDate),
        g.month,
        g.isSprintClosed ? 'Completed' : 'Active',
        (g.tasks || []).length,
      ]),
    ];

    const rawFileBase = singleGroup
      ? `Sprint Plan - ${singleGroup.sprintName}${singleGroup.sprintStartDate ? ` (${String(singleGroup.sprintStartDate).slice(0, 10)})` : ''}`
      : (customTitle || 'Sprint Plan Report');
    const safeFileBase = rawFileBase.replace(/[\\/:*?"<>|]/g, '-').trim();
    const exportFileName = `${safeFileBase}.xlsx`;
    const sheetTabName = safeFileBase.slice(0, 31);

    downloadSprintPlanExcel({
      sprintGroups: groupsToExport,
      kpiMetrics: {
        completedTasks: compCount,
        delayedTasks: delCount,
        totalActualHours: actHrs,
        efficiencyPercent: effPct,
      },
      analyticsAoa,
      filename: exportFileName,
      sheetName: sheetTabName,
    });
  };

  const handleExportExcel = (targetGroup = null) => {
    if (targetGroup && targetGroup.tasks) {
      exportGroupsToExcel([targetGroup]);
      return;
    }
    if (displayedSprintGroups.length === 0) return;
    if (displayedSprintGroups.length === 1) {
      exportGroupsToExcel([displayedSprintGroups[0]]);
      return;
    }
    setExportExcelModalOpen(true);
  };
  const handleExportPDF = () => {
    if (filteredTasks.length === 0) return;
    exportSprintLetterheadPDF({
      sprintGroups: Object.values(groupedBySprint),
      kpiMetrics: {
        completedTasks: completedCount,
        delayedTasks: delayedCount,
        totalActualHours,
        efficiencyPercent,
      },
      filename: getSprintExportFileName('pdf'),
    });
  };


  const handleSaveTask = async (taskData) => {
    if (!canEditDeleteSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to add, edit, or close sprint tasks.');
      return;
    }
    setIsSubmitting(true);
    try {
      const creatorRole = user?.role || 'SUPER_ADMIN';
      const creatorName = user?.name || (creatorRole === 'EMPLOYEE' ? 'Employee' : 'Admin');

      if (isClosingTask && editingTask) {
        const tasksToClose = (Array.isArray(taskData.tasks) && taskData.tasks.length > 0)
          ? taskData.tasks
          : ((editingTask.tasks && editingTask.tasks.length > 0) ? editingTask.tasks : [editingTask]);

        const { tasks: _closingList, originalTasks: _origList, topics: _topList, ...cleanClosingData } = taskData;

        for (let i = 0; i < tasksToClose.length; i++) {
          const t = tasksToClose[i];
          const tId = t.rawId || t.id;
          const tEst = Number(t.estimatedHours !== undefined ? t.estimatedHours : t.estimated_hours) || 0;
          const tActual = t.actualHours !== undefined && t.actualHours !== null && String(t.actualHours).trim() !== ''
            ? Number(t.actualHours)
            : (Number(taskData.actualHours) || 0);
          const tBugs = t.bugs !== undefined ? String(t.bugs).trim() : (taskData.bugs || '');
          const tRemarks = (t.remarks !== undefined && t.remarks !== null && String(t.remarks).trim().toLowerCase() !== 'added to sprint')
            ? String(t.remarks).trim()
            : ((taskData.remarks && String(taskData.remarks).trim().toLowerCase() !== 'added to sprint') ? String(taskData.remarks).trim() : '');
          const tStatus = (taskData.status !== undefined && taskData.status !== '')
            ? taskData.status
            : (t.status === 'Completed' || t.status === 'Delivered' || t.status === 'done' ? 'Completed' : (t.status || 'In Progress'));

          const updatedAssignedEmp = taskData.employee || t.employee || t.assignee || t.assigned_employee || t.assignedEmployee;
          const sprintData = {
            ...t,
            ...cleanClosingData,
            title: t.description || t.title || t.task_description || 'Sprint Task',
            task_title: t.taskType || t.task_type || 'Project',
            description: t.description || t.task_description || t.title || '',
            task_description: t.description || t.task_description || t.title || '',
            taskType: t.taskType || t.task_type || 'Project',
            task_type: t.taskType || t.task_type || 'Project',
            estimatedHours: tEst,
            estimated_hours: tEst,
            actualHours: tActual,
            actual_hours: tActual,
            status: tStatus,
            bugs: tBugs,
            bug_issue_tracker: tBugs,
            remarks: tRemarks,
            review_decision: 'approved',
            isSprintTask: true,
            is_sprint_task: true,
            employee: updatedAssignedEmp,
            assignee: updatedAssignedEmp,
            assigned_employee: updatedAssignedEmp,
            assignedEmployee: updatedAssignedEmp,
            sprint: taskData.sprint || t.sprint || selectedSprint || '2 Weeks',
            sprint_duration: taskData.sprint || t.sprint || selectedSprint || '2 Weeks',
            sprintStartDate: taskData.sprintStartDate || t.sprintStartDate,
            sprint_start_date: taskData.sprintStartDate || t.sprint_start_date,
            sprintClosingDate: taskData.sprintClosingDate || t.sprintClosingDate,
            sprint_closing_date: taskData.sprintClosingDate || t.sprint_closing_date,
            due_date: taskData.sprintClosingDate || t.due_date,
            dueDate: taskData.sprintClosingDate || t.due_date,
            leaveDates: taskData.leaveDates || t.leaveDates || [],
            leave_dates: taskData.leaveDates || t.leaveDates || [],
            leaveHours: taskData.leaveHours !== undefined ? taskData.leaveHours : t.leaveHours,
            leave_hours: taskData.leaveHours !== undefined ? taskData.leaveHours : t.leave_hours,
            totalHours: taskData.totalHours !== undefined ? taskData.totalHours : t.totalHours,
            total_hours: taskData.totalHours !== undefined ? taskData.totalHours : t.total_hours,
            holidayRemarks: taskData.holidayRemarks !== undefined ? taskData.holidayRemarks : (t.holidayRemarks || ''),
            holiday_remarks: taskData.holidayRemarks !== undefined ? taskData.holidayRemarks : (t.holiday_remarks || ''),
          };

          try {
            if (tBugs) {
              localStorage.setItem(`task_bugs_${tId}`, tBugs);
            }
            if (taskData.holidayRemarks) {
              localStorage.setItem(`task_holiday_remarks_${tId}`, taskData.holidayRemarks);
            }
          } catch {}

          const updated = taskService.updateSprintPlan
            ? await taskService.updateSprintPlan(tId, sprintData)
            : await taskService.updateTask(tId, sprintData);
          dispatch(updateSprintTask(updated));
          dispatch(updateTask(updated));
        }

        if (taskService.closeSprint && updatedAssignedEmp) {
          try {
            await taskService.closeSprint({
              sprint_duration: taskData.sprint || (editingTask && editingTask.sprint) || selectedSprint || '2 Weeks',
              sprint_start_date: taskData.sprintStartDate || (editingTask && (editingTask.sprintStartDate || editingTask.sprint_start_date)) || undefined,
              sprint_closing_date: taskData.sprintClosingDate || (editingTask && (editingTask.sprintClosingDate || editingTask.sprint_closing_date)) || undefined,
              assigned_employee: updatedAssignedEmp,
              task_ids: [tId],
              closing_status: 'Completed',
              closer_role: creatorRole,
              closer_name: creatorName,
              project_name: taskData.projectName || taskData.project_association || editingTask?.projectName || editingTask?.project_association || undefined,
              project_id: taskData.projectId || taskData.project_id || editingTask?.projectId || editingTask?.project_id || undefined,
            });
          } catch (closeErr) {
            console.warn('SprintMatrix close notification warning:', closeErr);
          }
        }

        const sDur = taskData.sprint || (editingTask && editingTask.sprint) || selectedSprint;
        const sStart = String(taskData.sprintStartDate || (editingTask && (editingTask.sprintStartDate || editingTask.sprint_start_date)) || '').slice(0, 10);
        const sKey = (sDur && sStart) ? `${sDur}__${sStart}` : '';
        if (sKey) {
          // Check if all tasks belonging to this sprint are now finalized
          const remainingActive = allTasks.filter((task) => {
            if (isProjectTask(task)) return false;
            const tDur = String(task.sprint || task.sprint_duration || '').trim();
            const tStart = String(task.sprintStartDate || task.sprint_start_date || '').slice(0, 10);
            if (`${tDur}__${tStart}` !== sKey) return false;
            const isJustClosed = tasksToClose.some((tc) => String(tc.rawId || tc.id) === String(task.rawId || task.id));
            if (isJustClosed) return false;
            const st = String(task.status || task.task_status || '').toLowerCase().trim();
            const act = Number(task.actualHours !== undefined && task.actualHours !== null ? task.actualHours : task.actual_hours || 0);
            return (
              st.includes('todo') ||
              st.includes('backlog') ||
              st.includes('progress') ||
              st.includes('pending') ||
              st.includes('open') ||
              act === 0
            );
          });

          if (remainingActive.length === 0) {
            setClosedSprints((prev) => {
              const next = [
                ...new Set([
                  ...prev.filter(
                    (s) =>
                      s &&
                      s !== 'ALL' &&
                      !['1 Week', '2 Weeks', '1 Month', 'Sprint'].includes(s) &&
                      s.includes('__')
                  ),
                  sKey,
                ]),
              ];
              try {
                localStorage.setItem('mpx_closed_sprints', JSON.stringify(next));
                const tsRaw = localStorage.getItem('mpx_closed_sprints_timestamps');
                const ts = tsRaw ? JSON.parse(tsRaw) : {};
                ts[sKey] = Date.now();
                localStorage.setItem('mpx_closed_sprints_timestamps', JSON.stringify(ts));
              } catch {}
              return next;
            });
          }
        }

        try {
          const freshTasks = await taskService.getTasks({}, { forceRefresh: true });
          if (Array.isArray(freshTasks) && freshTasks.length > 0) {
            dispatch(setTasks(freshTasks));
          }
        } catch {}

        setEditingTask(null);
        setIsClosingTask(false);
      } else if (editingTask && (editingTask.isPersonEdit || Array.isArray(taskData.originalTasks))) {
        // Person edit: Update, create, or delete multiple tasks for this employee's sprint plan
        const originalList = taskData.originalTasks || editingTask.tasks || [];
        const originalMap = new Map();
        originalList.forEach((orig) => {
          const idStr = String(orig.rawId || orig.id);
          originalMap.set(idStr, orig);
        });

        const newTopics = Array.isArray(taskData.topics) ? taskData.topics : [];
        const { topics: _tp, originalTasks: _ot, isPersonEdit: _pe, title: _t, task_title: _tt, description: _d, task_description: _td, ...cleanBaseData } = taskData;

        const sprintDuration = taskData.sprint || editingTask.sprint || editingTask.sprint_duration || selectedSprint || '2 Weeks';
        const sprintStartDate = taskData.sprintStartDate || editingTask.sprintStartDate || editingTask.sprint_start_date;
        const sprintClosingDate = taskData.sprintClosingDate || editingTask.sprintClosingDate || editingTask.sprint_closing_date || calculateClosingFriday(sprintStartDate, sprintDuration);
        const assignedEmployee = taskData.employee || editingTask.employee || editingTask.assignee || editingTask.assigned_employee || editingTask.assignedEmployee;

        const remainingOriginalIds = new Set();

        for (let i = 0; i < newTopics.length; i++) {
          const topic = newTopics[i];
          if (!topic.description?.trim()) continue;
          const topicRawId = topic.rawId || (topic.id && !String(topic.id).startsWith('staged-') ? topic.id : null);
          const topicPayload = {
            ...cleanBaseData,
            employee: assignedEmployee,
            assignee: assignedEmployee,
            assigned_employee: assignedEmployee,
            assignedEmployee: assignedEmployee,
            sprint: sprintDuration,
            sprint_duration: sprintDuration,
            sprintStartDate: sprintStartDate,
            sprint_start_date: sprintStartDate,
            sprintClosingDate: sprintClosingDate,
            sprint_closing_date: sprintClosingDate,
            due_date: sprintClosingDate || taskData.dueDate || taskData.due_date,
            dueDate: sprintClosingDate || taskData.dueDate || taskData.due_date,
            leaveDates: taskData.leaveDates || [],
            leave_dates: taskData.leaveDates || [],
            leaveHours: taskData.leaveHours !== undefined ? taskData.leaveHours : 0,
            leave_hours: taskData.leaveHours !== undefined ? taskData.leaveHours : 0,
            totalHours: taskData.totalHours !== undefined ? taskData.totalHours : cleanBaseData.totalHours,
            total_hours: taskData.totalHours !== undefined ? taskData.totalHours : cleanBaseData.total_hours,
            holidayRemarks: taskData.holidayRemarks !== undefined ? taskData.holidayRemarks : (cleanBaseData.holidayRemarks || ''),
            holiday_remarks: taskData.holidayRemarks !== undefined ? taskData.holidayRemarks : (cleanBaseData.holiday_remarks || ''),
            title: topic.description.trim(),
            task_title: topic.description.trim(),
            description: topic.description.trim(),
            task_description: topic.description.trim(),
            taskType: sanitizeTaskType(topic.taskType, topic.description),
            task_type: sanitizeTaskType(topic.taskType, topic.description),
            priority: topic.priority || '',
            estimatedHours: Number(topic.estimatedHours) || 0,
            estimated_hours: Number(topic.estimatedHours) || 0,
            taskOrder: i + 1,
            topicIndex: i + 1,
            is_sprint_task: true,
            isSprintTask: true,
            creator_role: creatorRole,
            creator_name: creatorName,
          };

          if (topicRawId && originalMap.has(String(topicRawId))) {
            remainingOriginalIds.add(String(topicRawId));
            try {
              if (topicPayload.priority) {
                localStorage.setItem(`mpx_task_priority_${topicRawId}`, topicPayload.priority);
              } else {
                localStorage.removeItem(`mpx_task_priority_${topicRawId}`);
              }
            } catch {}
            const updated = taskService.updateSprintPlan
              ? await taskService.updateSprintPlan(topicRawId, topicPayload)
              : await taskService.updateTask(topicRawId, topicPayload);
            dispatch(updateSprintTask({ ...updated, priority: topicPayload.priority }));
            dispatch(updateTask({ ...updated, priority: topicPayload.priority }));
          } else {
            const created = await taskService.createTask(topicPayload);
            const createdId = created?.rawId || created?.id;
            if (createdId) {
              try {
                if (topicPayload.priority) {
                  localStorage.setItem(`mpx_task_priority_${createdId}`, topicPayload.priority);
                } else {
                  localStorage.removeItem(`mpx_task_priority_${createdId}`);
                }
              } catch {}
            }
            dispatch(addTask({ ...created, priority: topicPayload.priority }));
            dispatch(addSprintTask({ ...created, priority: topicPayload.priority }));
          }
        }

        // Delete any tasks that were in original list but removed by the user
        for (const orig of originalList) {
          const origId = orig.rawId || orig.id;
          if (origId && !remainingOriginalIds.has(String(origId))) {
            try {
              await taskService.deleteTask(origId);
            } catch (delErr) {
              console.warn('Failed deleting orig task:', delErr);
            }
            dispatch(deleteSprintTask(origId));
            dispatch(deleteTask(origId));
            if (orig.id) {
              dispatch(deleteSprintTask(orig.id));
              dispatch(deleteTask(orig.id));
            }
            if (orig.rawId) {
              dispatch(deleteSprintTask(orig.rawId));
              dispatch(deleteTask(orig.rawId));
            }
          }
        }
        try {
          const freshTasks = await taskService.getTasks({}, { forceRefresh: true });
          if (Array.isArray(freshTasks) && freshTasks.length > 0) {
            dispatch(setTasks(freshTasks));
          }
        } catch (fetchErr) {
          console.warn('Failed refreshing fresh tasks from backend:', fetchErr);
        }

        if (sprintDuration && selectedSprint && selectedSprint === (editingTask.sprint || editingTask.sprint_duration)) {
          dispatch(setSelectedSprint(sprintDuration));
        }

        setEditingTask(null);
        setIsClosingTask(false);
      } else if (editingTask) {
        const targetId = editingTask.rawId || editingTask.id;
        const sprintDuration = editingTask.sprint || editingTask.sprint_duration || selectedSprint || '2 Weeks';
        const sprintStartDate = editingTask.sprintStartDate || editingTask.sprint_start_date || editingTask.sprintStartDate;
        const sprintClosingDate = editingTask.sprintClosingDate || editingTask.sprint_closing_date || calculateClosingFriday(sprintStartDate, sprintDuration);
        const assignedEmployee = editingTask.employee || editingTask.assignee || editingTask.assigned_employee || editingTask.assignedEmployee;

        const sprintData = {
          ...editingTask,
          ...taskData,
          employee: assignedEmployee,
          assignee: assignedEmployee,
          assigned_employee: assignedEmployee,
          assignedEmployee: assignedEmployee,
          sprint: sprintDuration,
          sprint_duration: sprintDuration,
          sprintStartDate: sprintStartDate,
          sprint_start_date: sprintStartDate,
          sprintClosingDate: sprintClosingDate,
          sprint_closing_date: sprintClosingDate,
          due_date: sprintClosingDate || taskData.dueDate || taskData.due_date,
          dueDate: sprintClosingDate || taskData.dueDate || taskData.due_date,
          leaveDates: taskData.leaveDates || editingTask.leaveDates || [],
          leave_dates: taskData.leaveDates || editingTask.leave_dates || [],
          leaveHours: taskData.leaveHours !== undefined ? taskData.leaveHours : editingTask.leaveHours,
          leave_hours: taskData.leaveHours !== undefined ? taskData.leaveHours : editingTask.leave_hours,
          totalHours: taskData.totalHours !== undefined ? taskData.totalHours : editingTask.totalHours,
          total_hours: taskData.totalHours !== undefined ? taskData.totalHours : editingTask.total_hours,
          holidayRemarks: taskData.holidayRemarks !== undefined ? taskData.holidayRemarks : (editingTask.holidayRemarks || ''),
          holiday_remarks: taskData.holidayRemarks !== undefined ? taskData.holidayRemarks : (editingTask.holiday_remarks || ''),
          isSprintTask: true,
          is_sprint_task: true,
          ...(isClosingTask ? { status: 'Delivered', review_decision: 'approved' } : {}),
        };
        if (sprintData.priority) {
          try {
            localStorage.setItem(`mpx_task_priority_${targetId}`, sprintData.priority);
          } catch {}
        }
        const updated = taskService.updateSprintPlan
          ? await taskService.updateSprintPlan(targetId, sprintData)
          : await taskService.updateTask(targetId, sprintData);
        dispatch(updateSprintTask({ ...updated, priority: sprintData.priority }));
        dispatch(updateTask({ ...updated, priority: sprintData.priority }));

        try {
          const freshTasks = await taskService.getTasks();
          if (Array.isArray(freshTasks) && freshTasks.length > 0) {
            dispatch(setTasks(freshTasks));
          }
        } catch {}

        if (sprintDuration && selectedSprint && selectedSprint === (editingTask.sprint || editingTask.sprint_duration)) {
          dispatch(setSelectedSprint(sprintDuration));
        }

        setEditingTask(null);
        setIsClosingTask(false);
      } else if (Array.isArray(taskData.topics) && taskData.topics.length > 0) {
        const { topics: subTopics, title: _t, task_title: _tt, description: _d, task_description: _td, ...cleanBaseData } = taskData;
        const createdList = [];
        for (let i = 0; i < subTopics.length; i++) {
          const topic = subTopics[i];
          if (!topic.description?.trim()) continue;
          const payload = {
            ...cleanBaseData,
            title: topic.description.trim(),
            task_title: topic.description.trim(),
            description: topic.description.trim(),
            task_description: topic.description.trim(),
            taskType: sanitizeTaskType(topic.taskType, topic.description),
            task_type: sanitizeTaskType(topic.taskType, topic.description),
            priority: topic.priority || '',
            estimatedHours: Number(topic.estimatedHours) || 0,
            estimated_hours: Number(topic.estimatedHours) || 0,
            taskOrder: i + 1,
            topicIndex: i + 1,
            is_sprint_task: true,
            isSprintTask: true,
            sprint: taskData.sprint || selectedSprint || '2 Weeks',
            sprint_duration: taskData.sprint || selectedSprint || '2 Weeks',
            creator_role: creatorRole,
            creator_name: creatorName,
          };
          const created = await taskService.createTask(payload);
          createdList.push({
            ...created,
            taskOrder: i + 1,
            topicIndex: i + 1,
            description: topic.description.trim(),
            taskType: topic.taskType || 'Project',
            priority: topic.priority || '',
            estimatedHours: Number(topic.estimatedHours) || 0,
          });
        }
        for (let i = 0; i < createdList.length; i++) {
          dispatch(addTask(createdList[i]));
          dispatch(addSprintTask(createdList[i]));
        }

        try {
          const freshTasks = await taskService.getTasks({}, { forceRefresh: true });
          if (Array.isArray(freshTasks) && freshTasks.length > 0) {
            const orderMap = {};
            const typeMap = {};
            const priorityMap = {};
            createdList.forEach((ct) => {
              if (ct.id) {
                orderMap[ct.id] = ct.taskOrder;
                typeMap[ct.id] = ct.taskType || ct.task_type;
                priorityMap[ct.id] = ct.priority;
                try {
                  if (ct.priority) {
                    localStorage.setItem(`mpx_task_priority_${ct.id}`, ct.priority);
                  } else {
                    localStorage.removeItem(`mpx_task_priority_${ct.id}`);
                  }
                } catch {}
              }
              if (ct.rawId) {
                orderMap[ct.rawId] = ct.taskOrder;
                typeMap[ct.rawId] = ct.taskType || ct.task_type;
                priorityMap[ct.rawId] = ct.priority;
                try {
                  if (ct.priority) {
                    localStorage.setItem(`mpx_task_priority_${ct.rawId}`, ct.priority);
                  } else {
                    localStorage.removeItem(`mpx_task_priority_${ct.rawId}`);
                  }
                } catch {}
              }
            });
            const mappedFresh = freshTasks.map((ft) => {
              const assignedType = typeMap[ft.id] || typeMap[ft.rawId] || ft.taskType || ft.task_type || 'Project';
              const assignedPriority = priorityMap[ft.id] || priorityMap[ft.rawId] || ft.priority || '';
              return {
                ...ft,
                taskOrder: orderMap[ft.id] || orderMap[ft.rawId] || ft.taskOrder,
                taskType: assignedType,
                task_type: assignedType,
                priority: normalizePriority(assignedPriority),
              };
            });
            const freshIds = new Set(mappedFresh.map((t) => String(t.id || t.rawId)));
            const missingCreated = createdList.filter((ct) => !freshIds.has(String(ct.id || ct.rawId)));
            dispatch(setTasks([...mappedFresh, ...missingCreated]));
          }
        } catch (fetchErr) {
          console.warn('Failed refreshing fresh tasks from backend:', fetchErr);
        }
      } else {
        const created = await taskService.createTask({
          ...taskData,
          is_sprint_task: true,
          isSprintTask: true,
          sprint: taskData.sprint || selectedSprint || '2 Weeks',
          sprint_duration: taskData.sprint || selectedSprint || '2 Weeks',
          creator_role: creatorRole,
          creator_name: creatorName,
        });
        dispatch(addTask(created));
        dispatch(addSprintTask(created));

        try {
          const freshTasks = await taskService.getTasks();
          if (Array.isArray(freshTasks) && freshTasks.length > 0) {
            dispatch(setTasks(freshTasks));
          }
        } catch (fetchErr) {
          console.warn('Failed refreshing fresh tasks from backend:', fetchErr);
        }
      }

      // Automatically switch to "All Sprints" view and clear filters so all sprints show
      dispatch(setSelectedSprint(''));
      dispatch(setFilterEmployee('All'));
      dispatch(setFilterTaskType('All'));
      dispatch(setFilterPriority('All'));
      dispatch(setSearchQuery(''));
      setFilterMonth('All');
      setFilterWeek('All');
      setFilterSprintStatus('All');

      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed to save sprint task to backend:', err);
      alert(err.message || 'Failed to save sprint task to backend');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = (taskId) => {
    if (!canEditDeleteSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to delete sprint tasks.');
      return;
    }
    setConfirmDialog({
      title: 'Delete Sprint Task',
      message: 'Are you sure you want to delete this sprint task?',
      confirmText: 'Yes, Delete',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
      if (taskService.deleteSprintPlan) {
        await taskService.deleteSprintPlan(taskId);
      } else {
        await taskService.deleteTask(taskId);
      }
      dispatch(deleteSprintTask(taskId));
    } catch (err) {
      console.error('Failed to delete task from backend:', err);
      alert(err.message || 'Failed to delete sprint task');
    }
      }
    });
  };

  const handleCloseSprint = async () => {
    if (!canManageSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to close sprints.');
      return;
    }
    if (selectedSprintTasks.length === 0) {
      alert('Select a sprint with tasks before closing it.');
      return;
    }

    // Prompt handled via confirmDialog
    setConfirmDialog({
      title: 'Close Sprint',
      message: `Are you sure you want to close sprint "${selectedSprint || 'current sprint'}"?`,
      confirmText: 'Yes, Close Sprint',
      variant: 'warning',
      onConfirm: async () => {
        setConfirmDialog(null);
        await performCloseSprint();
      }
    });
    return;
  };

  const handleOpenCommonLeaveModal = (sprintGroup) => {
    if (!sprintGroup) return;
    const empLists = Object.values(sprintGroup.employeesMap || {});
    let initialCommon = [];
    if (empLists.length > 0) {
      const firstDates = Array.isArray(empLists[0][0]?.leaveDates) ? empLists[0][0].leaveDates : [];
      initialCommon = firstDates.filter((d) =>
        empLists.every((tasksForEmp) => {
          const empDates = Array.isArray(tasksForEmp[0]?.leaveDates) ? tasksForEmp[0].leaveDates : [];
          return empDates.includes(d);
        })
      );
    }
    const hoursMap = {};
    (sprintGroup.tasks || []).forEach((t) => {
      const k = String(t.rawId || t.id);
      hoursMap[k] = Number(t.estimatedHours ?? t.estimated_hours ?? 0);
    });
    setCommonLeaveTaskHours(hoursMap);
    setCommonLeaveSelectedDates(initialCommon);
    setCommonLeaveModalGroup({ ...sprintGroup, _initialCommonDates: initialCommon });
  };

  const handleToggleCommonLeaveDateModal = (dateStr) => {
    setCommonLeaveSelectedDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr]
    );
  };

  const handleAutoAdjustEmployeeHours = (empTasks, targetPlanHrs) => {
    if (!Array.isArray(empTasks) || empTasks.length === 0) return;
    const currentTotal = empTasks.reduce((sum, t) => {
      const k = String(t.rawId || t.id);
      return sum + (Number(commonLeaveTaskHours[k] ?? t.estimatedHours ?? t.estimated_hours) || 0);
    }, 0);

    setCommonLeaveTaskHours((prev) => {
      const next = { ...prev };
      if (currentTotal <= 0) {
        return next;
      }
      let remaining = targetPlanHrs;
      empTasks.forEach((t, idx) => {
        const k = String(t.rawId || t.id);
        const cur = Number(prev[k] ?? t.estimatedHours ?? t.estimated_hours) || 0;
        if (idx === empTasks.length - 1) {
          next[k] = Math.max(0, Math.round(remaining * 10) / 10);
        } else {
          const scaled = Math.max(0, Math.round((cur / currentTotal) * targetPlanHrs));
          next[k] = scaled;
          remaining -= scaled;
        }
      });
      return next;
    });
  };

  const handleApplyCommonLeaveToSprint = async () => {
    if (!commonLeaveModalGroup || isApplyingCommonLeave) return;
    setIsApplyingCommonLeave(true);
    try {
      const initialCommon = commonLeaveModalGroup._initialCommonDates || [];
      const addedDates = commonLeaveSelectedDates.filter((d) => !initialCommon.includes(d));
      const removedDates = initialCommon.filter((d) => !commonLeaveSelectedDates.includes(d));
      const sprintTasksList = commonLeaveModalGroup.tasks || [];
      const taskUpdates = sprintTasksList.map((task) => {
        const taskKey = String(task.rawId || task.id);
        const existing = Array.isArray(task.leaveDates) ? task.leaveDates : [];
        const nextDates = Array.from(
          new Set([...existing.filter((d) => !removedDates.includes(d)), ...addedDates])
        ).sort();
        const editedEst = commonLeaveTaskHours[taskKey];
        const nextEstHours =
          editedEst !== undefined && editedEst !== '' && !isNaN(Number(editedEst))
            ? Number(editedEst)
            : Number(task.estimatedHours ?? task.estimated_hours ?? 0);
        return {
          taskId: task.rawId || task.id,
          leaveDates: nextDates,
          estimatedHours: nextEstHours,
        };
      });

      let updates = null;
      try {
        const bulkRes = await taskService.applyCommonLeaveBulk({
          taskIds: sprintTasksList.map((t) => t.rawId || t.id),
          addedDates,
          removedDates,
          taskUpdates,
        });
        const byId = {};
        bulkRes.forEach((u) => {
          const k = String(u.rawId || u.id).replace(/^sprint-/i, '');
          byId[k] = u;
        });
        updates = sprintTasksList.map((task, idx) => {
          const cleanKey = String(task.rawId || task.id).replace(/^sprint-/i, '');
          const upd = taskUpdates[idx];
          return {
            ...task,
            ...(byId[cleanKey] || {}),
            leaveDates: upd.leaveDates,
            leaveHours: upd.leaveDates.length * 8,
            estimatedHours: upd.estimatedHours,
            estimated_hours: upd.estimatedHours,
          };
        });
      } catch {
        updates = await Promise.all(
          sprintTasksList.map(async (task, idx) => {
            const upd = taskUpdates[idx];
            const nextLeaveHours = upd.leaveDates.length * 8;
            const payload = {
              ...task,
              leaveDates: upd.leaveDates,
              leave_dates: upd.leaveDates,
              leaveHours: nextLeaveHours,
              leave_hours: nextLeaveHours,
              estimatedHours: upd.estimatedHours,
              estimated_hours: upd.estimatedHours,
              isSprintTask: true,
              is_sprint_task: true,
            };
            const targetId = task.rawId || task.id;
            const updated = taskService.updateSprintPlan && /^(sprint-)?\d+$/i.test(String(targetId || '').trim())
              ? await taskService.updateSprintPlan(targetId, payload)
              : await taskService.updateTask(targetId, payload);
            return {
              ...task,
              ...updated,
              leaveDates: upd.leaveDates,
              leaveHours: nextLeaveHours,
              estimatedHours: upd.estimatedHours,
              estimated_hours: upd.estimatedHours,
            };
          })
        );
      }

      updates.forEach((updated) => {
        dispatch(updateSprintTask(updated));
        dispatch(updateTask(updated));
      });

      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
      } catch {}

      setCommonLeaveModalGroup(null);
      setCommonLeaveSelectedDates([]);
      setCommonLeaveTaskHours({});
    } catch (error) {
      console.error('Failed to apply common leave to sprint:', error);
      alert(error?.message || 'Failed to apply common leave. Please try again.');
    } finally {
      setIsApplyingCommonLeave(false);
    }
  };

  const performCloseSprint = async () => {
    if (!canManageSprint) return;
    try {
      const taskActualHours = {};
      selectedSprintTasks.forEach((task) => {
        const est = Number(task.estimatedHours || task.estimated_hours) || 0;
        const actVal = task.actualHours !== undefined && task.actualHours !== null ? task.actualHours : task.actual_hours;
        const hasAct = actVal !== undefined && actVal !== null && String(actVal).trim() !== '' && !isNaN(Number(actVal));
        const cleanKey = String(task.rawId || task.id).replace(/^sprint-/i, '');
        taskActualHours[cleanKey] = hasAct ? Number(actVal) : est;
      });

      let updates = null;
      try {
        const bulkRes = await taskService.bulkCloseSprint({
          taskIds: selectedSprintTasks.map((t) => t.rawId || t.id),
          sprintDuration: selectedSprint || '2 Weeks',
          sprintStartDate: selectedSprintTasks[0]?.sprintStartDate || selectedSprintTasks[0]?.sprint_start_date || null,
          sprintClosingDate: selectedSprintTasks[0]?.sprintClosingDate || selectedSprintTasks[0]?.sprint_closing_date || null,
          closingStatus: 'Delivered',
          closerRole: user?.role || null,
          closerName: user?.name || null,
          taskActualHours,
        });
        updates = bulkRes?.tasks || [];
      } catch {
        updates = await Promise.all(
          selectedSprintTasks.map((task) => {
            const est = Number(task.estimatedHours || task.estimated_hours) || 0;
            const actVal = task.actualHours !== undefined && task.actualHours !== null ? task.actualHours : task.actual_hours;
            const hasAct = actVal !== undefined && actVal !== null && String(actVal).trim() !== '' && !isNaN(Number(actVal));
            const act = hasAct ? Number(actVal) : est;
            const finalStatus = act <= est ? 'Delivered' : 'Needs Improvement';

            const payload = {
              ...task,
              status: finalStatus,
              actualHours: act,
              actual_hours: act,
              review_decision: 'approved',
              isSprintTask: true,
              is_sprint_task: true,
            };

            return taskService.updateSprintPlan
              ? taskService.updateSprintPlan(task.rawId || task.id, payload)
              : taskService.updateTask(task.rawId || task.id, payload);
          })
        );
      }
      updates.forEach((updated) => {
        dispatch(updateSprintTask(updated));
      });

      const sDur = selectedSprint || 'Sprint';
      const sStart = selectedSprintTasks[0]?.sprintStartDate || selectedSprintTasks[0]?.sprint_start_date || '';
      const sKey = (sDur && sStart) ? `${sDur}__${String(sStart).slice(0, 10)}` : '';
      if (sKey) {
        setClosedSprints((prev) => {
          const next = [
            ...new Set([
              ...prev.filter(
                (s) =>
                  s &&
                  s !== 'ALL' &&
                  !['1 Week', '2 Weeks', '1 Month', 'Sprint'].includes(s) &&
                  s.includes('__')
              ),
              sKey,
            ]),
          ];
              try {
              localStorage.setItem('mpx_closed_sprints', JSON.stringify(next));
              const tsRaw = localStorage.getItem('mpx_closed_sprints_timestamps');
              const ts = tsRaw ? JSON.parse(tsRaw) : {};
              ts[sKey] = Date.now();
              localStorage.setItem('mpx_closed_sprints_timestamps', JSON.stringify(ts));
            } catch {}
          return next;
        });
      }
      dispatch(closeSelectedSprint());
    } catch (err) {
      console.error('Failed to close sprint:', err);
      alert(err.message || 'Failed to close sprint');
    }
  };

  useEffect(() => {
    const handleOpenAddEvent = (e) => {
      const targetEmp = e?.detail?.employee || '';
      handleOpenAdd(targetEmp);
    };
    window.addEventListener('mpx_open_add_sprint_task', handleOpenAddEvent);
    return () => {
      window.removeEventListener('mpx_open_add_sprint_task', handleOpenAddEvent);
    };
  }, []);

  const handleOpenAdd = (empName = '') => {
    if (onOpenAddSprint) {
      onOpenAddSprint(empName);
      return;
    }
    setEditingTask(null);
    setIsClosingTask(false);
    setTargetEmployeeForAdd(empName);
    setPresetSprintInfo(null);
    setIsModalOpen(true);
  };

  const handleAddEmployeeToSprint = (sprintGroup) => {
    const firstTask = sprintGroup.tasks?.[0] || {};
    const duration = sprintGroup.sprintName || firstTask.sprint || firstTask.sprint_duration || selectedSprint || '2 Weeks';
    const startDate = sprintGroup.sprintStartDate || firstTask.sprintStartDate || firstTask.sprint_start_date;
    const closingDate = sprintGroup.sprintClosingDate || firstTask.sprintClosingDate || firstTask.sprint_closing_date || calculateClosingFriday(startDate, duration);
    const weekVal = firstTask.week || firstTask.sprint_week || '';
    const monthVal = sprintGroup.month || firstTask.month || firstTask.sprint_month || '';

    const empLists = Object.values(sprintGroup.employeesMap || {});
    let commonLeaveDates = [];
    if (empLists.length > 0) {
      const firstDates = Array.isArray(empLists[0][0]?.leaveDates) ? empLists[0][0].leaveDates : [];
      commonLeaveDates = firstDates.filter((d) =>
        empLists.every((tasksForEmp) => {
          const empDates = Array.isArray(tasksForEmp[0]?.leaveDates) ? tasksForEmp[0].leaveDates : [];
          return empDates.includes(d);
        })
      );
    }

    setEditingTask(null);
    setIsClosingTask(false);
    setTargetEmployeeForAdd('');
    setPresetSprintInfo({
      sprint: duration,
      startDate: startDate,
      closingDate: closingDate,
      week: weekVal,
      month: monthVal,
      leaveDates: commonLeaveDates,
      department: selectedDepartmentView || getTaskDepartment(firstTask),
    });
    setIsModalOpen(true);
  };

  const handleOpenClose = (task, empTasks = []) => {
    if (!canManageSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to close sprint tasks.');
      return;
    }
    setEditingTask({
      ...task,
      tasks: empTasks && empTasks.length > 0 ? empTasks : [task],
      isPersonEdit: true,
    });
    setIsClosingTask(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    if (!canEditDeleteSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to edit sprint tasks.');
      return;
    }
    setEditingTask(task);
    setIsClosingTask(false);
    setIsModalOpen(true);
  };

  const handleOpenEditPerson = (employeeName, empTasks, sprintGroup = null) => {
    if (!canEditDeleteSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to edit sprint tasks.');
      return;
    }
    if (!empTasks || empTasks.length === 0) return;
    const firstTask = empTasks[0];
    const duration = sprintGroup?.sprintName || firstTask.sprint || firstTask.sprint_duration || selectedSprint || '2 Weeks';
    const startDate = sprintGroup?.sprintStartDate || firstTask.sprintStartDate || firstTask.sprint_start_date;
    const closingDate = sprintGroup?.sprintClosingDate || firstTask.sprintClosingDate || firstTask.sprint_closing_date || calculateClosingFriday(startDate, duration);
    setEditingTask({
      ...firstTask,
      employee: employeeName,
      assignee: employeeName,
      assigned_employee: employeeName,
      sprint: duration,
      sprint_duration: duration,
      sprintStartDate: startDate,
      sprint_start_date: startDate,
      sprintClosingDate: closingDate,
      sprint_closing_date: closingDate,
      tasks: empTasks,
      employeesMap: null,
      isPersonEdit: true,
      isSingleEmployeeEdit: true,
    });
    setIsClosingTask(false);
    setTargetEmployeeForAdd('');
    setPresetSprintInfo(null);
    setIsModalOpen(true);
  };

  const handleDeletePersonTasks = (employeeName, empTasks) => {
    if (!canEditDeleteSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to delete sprint tasks.');
      return;
    }
    if (!empTasks || empTasks.length === 0) return;
    const count = empTasks.length;
    const confirmMsg = count === 1
      ? `Are you sure you want to delete the sprint task for ${employeeName}?`
      : `Are you sure you want to delete all ${count} sprint tasks for ${employeeName}?`;

    setConfirmDialog({
      title: 'Delete Tasks',
      message: confirmMsg,
      confirmText: 'Yes, Delete',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          const allDeletedIdStrings = [];
          const bulkDeleteIds = empTasks.map((t) => t.rawId || t.id).filter(Boolean);
          try {
            await taskService.bulkDeleteSprintPlans(bulkDeleteIds);
          } catch {
            for (const task of empTasks) {
              try {
                await taskService.deleteTask(task.rawId || task.id);
              } catch (e) {
                console.warn('Error deleting task via deleteTask:', e);
              }
            }
          }
          for (const task of empTasks) {
            const rawId = task.rawId || task.id;
            const id = task.id;
            if (rawId) allDeletedIdStrings.push(String(rawId));
            if (id) allDeletedIdStrings.push(String(id));
            dispatch(deleteSprintTask(rawId));
            dispatch(deleteTask(rawId));
            if (id) {
              dispatch(deleteSprintTask(id));
              dispatch(deleteTask(id));
            }
          }

          const deletedSet = new Set(
            allDeletedIdStrings.flatMap((s) => [
              s.toLowerCase().trim(),
              s.toLowerCase().trim().replace(/^sprint-/i, ''),
              `sprint-${s.toLowerCase().trim().replace(/^sprint-/i, '')}`
            ])
          );

          const remainingRedux = reduxTasks.filter((t) => {
            if (!t) return false;
            const t1 = String(t.id || '').toLowerCase().trim();
            const t2 = String(t.rawId || '').toLowerCase().trim();
            return !deletedSet.has(t1) && !deletedSet.has(t2) && !deletedSet.has(t1.replace(/^sprint-/i, '')) && !deletedSet.has(t2.replace(/^sprint-/i, ''));
          });
          dispatch(setTasks(remainingRedux));

          const freshTasks = await taskService.getTasks();
          if (Array.isArray(freshTasks)) {
            dispatch(setTasks(freshTasks));
          }
          if (onStatusChange) {
            onStatusChange(allDeletedIdStrings[0], 'deleted', { force: true, skipModal: true });
          }
        } catch (err) {
          console.error('Failed to batch delete person tasks:', err);
        }
      }
    });
  };

  const handleOpenSprintClosingPage = (sprintGroup) => {
    if (onOpenSprintClosing) {
      onOpenSprintClosing(sprintGroup);
      return;
    }
    const sprintKey = sprintGroup.sprintKey || `${sprintGroup.sprintName}__${sprintGroup.sprintStartDate}`;
    navigate(`/tasks/sprint-closing/${encodeURIComponent(sprintKey)}`, {
      state: {
        sprintGroup: {
          ...sprintGroup,
          department: sprintGroup.department || selectedDepartmentView || getTaskDepartment(sprintGroup.tasks?.[0]) || '',
        },
        sprintKey,
        sprintName: sprintGroup.sprintName,
        sprintStartDate: sprintGroup.sprintStartDate,
        sprintClosingDate: sprintGroup.sprintClosingDate,
        department: sprintGroup.department || selectedDepartmentView || getTaskDepartment(sprintGroup.tasks?.[0]) || '',
        month: sprintGroup.month,
        tasks: sprintGroup.tasks,
      },
    });
  };

  const isWithinOneDayAfterClosing = (sprintGroup) => {
    if (!sprintGroup) return true;
    const { sprintKey, sprintName, sprintStartDate, tasks: sprintTasks } = sprintGroup;

    let maxAllowedDeadline = 0;

    // 1. Nominal / Scheduled closing date of the sprint (allow through end of day + 1 day after closing date)
    const closingDateRaw =
      sprintGroup?.sprintClosingDate ||
      sprintGroup?.sprint_closing_date ||
      sprintTasks?.[0]?.sprintClosingDate ||
      sprintTasks?.[0]?.sprint_closing_date ||
      (sprintStartDate ? calculateClosingFriday(sprintStartDate, sprintName) : null);

    if (closingDateRaw) {
      const closingDateStr = String(closingDateRaw).slice(0, 10);
      const endOfClosingDate = new Date(`${closingDateStr}T23:59:59.999`).getTime();
      if (!isNaN(endOfClosingDate)) {
        // 1 day (24 hours) after the closing date
        const oneDayAfterClosingDate = endOfClosingDate + 24 * 60 * 60 * 1000;
        if (oneDayAfterClosingDate > maxAllowedDeadline) {
          maxAllowedDeadline = oneDayAfterClosingDate;
        }
      }
    }

    // 2. Actual closure timestamp (when sprint was closed)
    let timestamps = {};
    try {
      timestamps = JSON.parse(localStorage.getItem('mpx_closed_sprints_timestamps') || '{}');
    } catch {}

    const keyAliases = [
      sprintKey,
      sprintName && sprintStartDate ? `${sprintName}__${sprintStartDate}` : null,
      sprintName,
    ].filter(Boolean);

    let closedTime = null;
    for (const key of keyAliases) {
      if (timestamps[key]) {
        const parsed = new Date(timestamps[key]).getTime();
        if (!isNaN(parsed) && parsed > 0) {
          closedTime = parsed;
          break;
        }
      }
    }

    if (!closedTime) {
      const taskTimes = (sprintTasks || [])
        .map((t) => {
          const timeStr = t.updated_at || t.updatedAt || t.closed_at || t.closedAt;
          if (timeStr) {
            const parsed = new Date(timeStr).getTime();
            if (!isNaN(parsed) && parsed > 0) return parsed;
          }
          return null;
        })
        .filter(Boolean);

      if (taskTimes.length > 0) {
        closedTime = Math.max(...taskTimes);
      }
    }

    if (closedTime) {
      // 1 day (24 hours) after closure
      const oneDayAfterClosed = closedTime + 24 * 60 * 60 * 1000;
      if (oneDayAfterClosed > maxAllowedDeadline) {
        maxAllowedDeadline = oneDayAfterClosed;
      }
    }

    if (maxAllowedDeadline > 0) {
      return Date.now() <= maxAllowedDeadline;
    }

    return true;
  };

  const isWithin24HoursOfClosing = isWithinOneDayAfterClosing;

  const handleOpenEditSprint = (sprintGroup, targetEmp = null) => {
    if (!canEditDeleteSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to edit sprint tasks.');
      return;
    }

    const isSprintClosed = isClosedView || isSprintClosedGroup(sprintGroup?.tasks?.[0] || {});

    if (isSprintClosed && !isWithinOneDayAfterClosing(sprintGroup)) {
      alert('The edit option has expired for this closed sprint (only available for 1 day after the closing date).');
      return;
    }

    // After a sprint is closed, clicking Edit opens the Sprint Closing Review page
    if (isSprintClosed) {
      handleOpenSprintClosingPage(sprintGroup);
      return;
    }

    if (!sprintGroup.tasks || sprintGroup.tasks.length === 0) return;
    const empEntries = Object.entries(sprintGroup.employeesMap || {});
    if (empEntries.length === 0) return;

    // Pick target employee if provided, otherwise pick the first employee
    const [selectedEmp, selectedTasks] = targetEmp && sprintGroup.employeesMap?.[targetEmp]
      ? [targetEmp, sprintGroup.employeesMap[targetEmp]]
      : empEntries[0];

    const firstTask = selectedTasks[0] || sprintGroup.tasks[0] || {};
    setEditingTask({
      ...firstTask,
      employee: selectedEmp,
      assignee: selectedEmp,
      assigned_employee: selectedEmp,
      sprint: sprintGroup.sprintName,
      sprint_duration: sprintGroup.sprintName,
      sprintStartDate: sprintGroup.sprintStartDate,
      sprint_start_date: sprintGroup.sprintStartDate,
      sprintClosingDate: sprintGroup.sprintClosingDate,
      sprint_closing_date: sprintGroup.sprintClosingDate,
      tasks: selectedTasks,
      employeesMap: sprintGroup.employeesMap,
      isPersonEdit: true,
    });
    setIsClosingTask(false);
    setTargetEmployeeForAdd('');
    setPresetSprintInfo(null);
    setIsModalOpen(true);
  };

  const handleDeleteSprint = (sprintGroup) => {
    if (!canEditDeleteSprint) {
      alert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to delete sprint tasks.');
      return;
    }
    if (!sprintGroup || !sprintGroup.tasks || sprintGroup.tasks.length === 0) return;
    const count = sprintGroup.tasks.length;
    setConfirmDialog({
      title: `Delete Sprint "${sprintGroup.sprintName}"`,
      message: `Are you sure you want to delete all ${count} tasks in "${sprintGroup.sprintName}"? This action cannot be undone.`,
      confirmText: 'Yes, Delete Sprint',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          const allDeletedIdStrings = [];
          const bulkDeleteIds = sprintGroup.tasks.map((t) => t.rawId || t.id).filter(Boolean);
          try {
            await taskService.bulkDeleteSprintPlans(bulkDeleteIds);
          } catch {
            for (const task of sprintGroup.tasks) {
              try {
                await taskService.deleteTask(task.rawId || task.id);
              } catch (e) {
                console.warn('Error deleting task via deleteTask:', e);
              }
            }
          }
          for (const task of sprintGroup.tasks) {
            const rawId = task.rawId || task.id;
            const id = task.id;
            if (rawId) allDeletedIdStrings.push(String(rawId));
            if (id) allDeletedIdStrings.push(String(id));
            dispatch(deleteSprintTask(rawId));
            dispatch(deleteTask(rawId));
          }

          if (sprintGroup?.sprintKey) {
            setClosedSprints((prev) => {
              const next = prev.filter((k) => k !== sprintGroup.sprintKey && k !== `${sprintGroup.sprintName}__${sprintGroup.sprintStartDate}`);
              try {
                localStorage.setItem('mpx_closed_sprints', JSON.stringify(next));
              } catch {}
              return next;
            });
          }

          const freshTasks = await taskService.getTasks();
          if (Array.isArray(freshTasks)) {
            dispatch(setTasks(freshTasks));
          }
        } catch (err) {
          console.error('Failed to delete sprint:', err);
        }
      },
    });
  };

  const toggleWeek = (taskId, weekIndex) => {
    const key = `${taskId}-${weekIndex}`;
    setExpandedWeeks((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  return (
    <div className="w-full space-y-4 animate-fade-in text-slate-900 dark:text-slate-100">
      {/* 1. TOP HEADER & SPRINT CONTROLS WITH KPI SUMMARY */}
      {(selectedDepartmentView || isClosedView) && (uniqueEmployees.length > 1 || isClosedView || filteredTasks.length > 0) && (
        <div className="w-full">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* SPRINT CONTROLS, FILTERS & ACTION BUTTONS */}
            <div className="flex flex-wrap items-center gap-2.5">
              {selectedDepartmentView && (
                <button
                  type="button"
                  onClick={() => {
                    if (isClosedView && selectedClosedSprintKey) {
                      setSelectedClosedSprintKey(null);
                      dispatch(setFilterEmployee('All'));
                    } else {
                      setSelectedDepartmentView(null);
                      setSelectedClosedSprintKey(null);
                      dispatch(setFilterEmployee('All'));
                    }
                  }}
                  title={isClosedView && selectedClosedSprintKey ? 'Back to Closed Sprints' : 'Back to Departments'}
                  aria-label={isClosedView && selectedClosedSprintKey ? 'Back to Closed Sprints' : 'Back to Departments'}
                  className="inline-flex items-center justify-center p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}

              {/* Filter by Employee */}
              {selectedDepartmentView && (!isClosedView || selectedClosedSprintKey) && uniqueEmployees.length > 1 && (
                <select
                  value={filterEmployee}
                  onChange={(e) => dispatch(setFilterEmployee(e.target.value))}
                  style={{ width: employeeSelectWidth }}
                  className="text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer truncate transition-all duration-150"
                  title="Filter by Employee"
                >
                  {uniqueEmployees.map((emp) => (
                    <option key={emp} value={emp}>
                      {emp}
                    </option>
                  ))}
                </select>
              )}

            {/* 1. Calendar Month Picker in Closed Sprints View */}
            {isClosedView && (
              <div className="relative" ref={calendarRef}>
                <button
                  type="button"
                  onClick={() => setIsCalendarOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-xs cursor-pointer ${
                    selectedMonthYear
                      ? 'bg-primary-50 dark:bg-primary-950/70 border-primary-400 dark:border-primary-700 text-primary-700 dark:text-cyan-300'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  title="Filter Closed Sprints by Calendar Month"
                >
                  <Calendar className="w-3.5 h-3.5 text-primary-600 dark:text-cyan-400" />
                  <span>{selectedMonthYear ? `${selectedMonthYear.monthShort} ${selectedMonthYear.year}` : 'Select Month'}</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {/* Popover Calendar */}
                {isCalendarOpen && (
                  <div className="absolute left-0 top-full mt-1.5 z-50 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-3 animate-fade-in text-slate-900 dark:text-slate-100">
                    {/* Header Bar: Year with Previous/Next buttons */}
                    <div className="flex items-center justify-between px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-md mb-2.5">
                      <span className="font-bold text-sm text-slate-800 dark:text-slate-100">{pickerYear}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPickerYear((y) => y - 1);
                          }}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          title="Previous Year"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPickerYear((y) => y + 1);
                          }}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          title="Next Year"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 4x3 Months Grid */}
                    <div className="grid grid-cols-4 gap-1.5 text-center text-xs py-1">
                      {MONTH_NAMES.map((m) => {
                        const isSelected = selectedMonthYear && selectedMonthYear.year === pickerYear && selectedMonthYear.monthIndex === m.index;
                        const hasSprints = allClosedSprintGroups.some((g) => sprintMatchesMonthYear(g, pickerYear, m.index));

                        return (
                          <button
                            key={m.short}
                            type="button"
                            onClick={() => {
                              setSelectedMonthYear({
                                year: pickerYear,
                                monthIndex: m.index,
                                monthShort: m.short,
                                monthName: m.full,
                              });
                              setIsCalendarOpen(false);
                            }}
                            className={`py-2 px-1 rounded transition-all font-semibold flex flex-col items-center justify-center cursor-pointer ${
                              isSelected
                                ? 'border border-slate-700 dark:border-slate-500 bg-[#3f3f46] text-white font-bold shadow-xs'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span>{m.short}</span>
                            {hasSprints && (
                              <span className={`w-1 h-1 rounded-full mt-0.5 ${isSelected ? 'bg-cyan-300' : 'bg-primary-500'}`} />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Footer: Clear and This month links */}
                    <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMonthYear(null);
                          setIsCalendarOpen(false);
                        }}
                        className="text-sky-600 hover:text-sky-700 dark:text-cyan-400 font-semibold cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          const curY = now.getFullYear();
                          const curM = now.getMonth();
                          setPickerYear(curY);
                          setSelectedMonthYear({
                            year: curY,
                            monthIndex: curM,
                            monthShort: MONTH_NAMES[curM].short,
                            monthName: MONTH_NAMES[curM].full,
                          });
                          setIsCalendarOpen(false);
                        }}
                        className="text-sky-600 hover:text-sky-700 dark:text-cyan-400 font-semibold cursor-pointer"
                      >
                        This month
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. New Timeframe Filter Option in Closed Sprints View */}
            {isClosedView && (
              <label className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-black dark:text-white shadow-xs cursor-pointer">
                <Calendar className="h-4 w-4 text-black dark:text-white" />
                <select
                  value={closedTimeframe}
                  onChange={(e) => {
                    setClosedTimeframe(e.target.value);
                    setSelectedMonthYear(null);
                  }}
                  className="bg-transparent font-bold text-black dark:text-white focus:outline-none cursor-pointer"
                  title="Filter Closed Sprints"
                >
                  <option value="Latest Closed" className="text-black dark:text-white bg-white dark:bg-slate-900">
                    Latest Closed
                  </option>
                  <option value="One Month" className="text-black dark:text-white bg-white dark:bg-slate-900">One Month</option>
                  <option value="Quarterly" className="text-black dark:text-white bg-white dark:bg-slate-900">Quarterly</option>
                  <option value="Half Yearly" className="text-black dark:text-white bg-white dark:bg-slate-900">Half Yearly</option>
                  <option value="Annually" className="text-black dark:text-white bg-white dark:bg-slate-900">Annually</option>
                  <option value="All" className="text-black dark:text-white bg-white dark:bg-slate-900">All</option>
                </select>
              </label>
            )}

          </div>

          {/* RIGHT SIDE CORNER: ACTION BUTTONS & KPI MATRIX */}
          <div className="flex items-center justify-end gap-2.5 shrink-0">
            {filteredTasks.length > 0 && (
              <Button variant="outline" size="sm" icon={Download} onClick={() => handleExportExcel()} title="Download Sprint Plan Excel Report">
                Export Excel
              </Button>
            )}

            {/* KPI Summary Matrix Box (Shown on Closed Sprints View) */}
            {isClosedView && (
              <div className="overflow-x-auto shrink-0">
                <table className="border-collapse border border-slate-300 dark:border-slate-700 text-xs font-semibold">
                  <tbody>
                    <tr>
                      <td className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-1.5 text-slate-700 dark:text-slate-300 font-bold whitespace-nowrap">
                        Completed Tasks
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-4 py-1.5 font-mono font-extrabold text-slate-900 dark:text-white text-center min-w-[70px]">
                        {completedCount}
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-1.5 text-slate-700 dark:text-slate-300 font-bold whitespace-nowrap">
                        Delayed Tasks
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-4 py-1.5 font-mono font-extrabold text-slate-900 dark:text-white text-center min-w-[70px]">
                        {delayedCount}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-1.5 text-slate-700 dark:text-slate-300 font-bold whitespace-nowrap">
                        Total Actual Hours
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-4 py-1.5 font-mono font-extrabold text-slate-900 dark:text-white text-center">
                        {totalActualHours} hrs
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-1.5 text-slate-700 dark:text-slate-300 font-bold whitespace-nowrap">
                        Team Efficiency %
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 bg-[#093e38] text-white px-4 py-1.5 font-mono font-extrabold text-center">
                        {efficiencyPercent}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* ACTIVE SPRINT PERFORMANCE CHARTS */}
      {showCharts && (
        <div id="sprint-performance-charts" className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4 animate-fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-cyan-400">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-slate-900 dark:text-white">
                  Active Sprint Performance Analytics
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-primary-600 dark:text-cyan-400 bg-primary-50 dark:bg-primary-950/50 px-3 py-1 rounded-full border border-primary-200 dark:border-primary-800">
                Live Performance View
              </span>
              <button
                type="button"
                onClick={toggleCharts}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                title="Hide Charts"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Task Status Overview */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <PieIcon className="w-3.5 h-3.5 text-primary-600 dark:text-cyan-400" />
                  Status Overview
                </span>
                <span className="text-[10px] font-bold text-slate-400">{filteredTasks.length} Tasks</span>
              </div>
              <div className="w-full h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPie>
                    <Pie
                      data={statusChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={28}
                      outerRadius={50}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '11px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
                  </RechartsPie>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Employee Task Distribution */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Employee Distribution
                </span>
                <span className="text-[10px] font-bold text-slate-400">{empChartData.length} Team</span>
              </div>
              <div className="w-full h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBar data={empChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} />
                    <YAxis tick={{ fontSize: 9 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="tasks" fill="#6366f1" radius={[4, 4, 0, 0]} name="Tasks" />
                  </RechartsBar>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Planned vs Actual Hours */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Planned vs Actual Hrs
                </span>
                <span className="text-[10px] font-bold text-emerald-600">{totalEstimatedHours} Est</span>
              </div>
              <div className="w-full h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBar data={hoursChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} />
                    <YAxis tick={{ fontSize: 9 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '11px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Bar dataKey="estimated" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Est Hrs" />
                    {showSprintCloseColumns && (
                      <Bar dataKey="actual" fill="#10b981" radius={[4, 4, 0, 0]} name="Act Hrs" />
                    )}
                  </RechartsBar>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 4. Sprint Progress */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
                  Sprint Progress
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {efficiencyPercent}%
                </span>
              </div>
              <div className="w-full h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsArea data={progressChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="step" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 9 }} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '11px',
                      }}
                    />
                    <Area type="monotone" dataKey="completion" stroke="#f59e0b" fill="#fef3c7" name="Progress %" />
                  </RechartsArea>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. ENTERPRISE SPRINT PLAN SPREADSHEET MATRIX GROUPED BY SPRINT */}
      {!selectedDepartmentView ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {isClosedView
                ? 'Select a department to view its closed sprint plans.'
                : 'Select a department to view its active sprint plans.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {departmentOverviewGroups.map((dept) => (
              <button
                key={`dept-card-${dept.name}`}
                type="button"
                onClick={() => {
                  setSelectedDepartmentView(dept.name);
                  setSelectedClosedSprintKey(null);
                }}
                className="group text-left p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary-400 dark:hover:border-primary-600 hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-cyan-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {dept.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {dept.sprintKeys.size} {isClosedView ? (dept.sprintKeys.size === 1 ? 'Closed Sprint' : 'Closed Sprints') : (dept.sprintKeys.size === 1 ? 'Sprint' : 'Sprints')} &bull; {dept.employees.size} {dept.employees.size === 1 ? 'Employee' : 'Employees'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary-600 dark:group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="w-full py-12 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-cyan-400 flex items-center justify-center">
            <FileSpreadsheet className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
              {isClosedView
                ? `No Closed Sprints in ${selectedDepartmentView}`
                : `No Active Sprints in ${selectedDepartmentView}`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isClosedView
                ? `There are no closed sprint plans under ${selectedDepartmentView} for the selected timeframe.`
                : `No active sprint plans under ${selectedDepartmentView}. Create one using Add Sprint.`}
            </p>
          </div>
          {isClosedView && (
            <div className="flex items-center justify-center gap-3">
              {selectedMonthYear ? (
                <Button variant="outline" size="md" icon={RotateCcw} onClick={() => setSelectedMonthYear(null)}>
                  Clear Month Filter
                </Button>
              ) : (
                <Button variant="outline" size="md" icon={Calendar} onClick={() => setClosedTimeframe('1 Year')}>
                  View Past 1 Year
                </Button>
              )}
            </div>
          )}
        </div>
      ) : isClosedView && !selectedClosedSprintKey ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Select a closed sprint in {selectedDepartmentView} to view details.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {displayedSprintGroups.map((sg) => {
              const empCount = Object.keys(sg.employeesMap || {}).length;
              const safeShortDate = (d) => {
                if (!d) return '';
                const parsed = new Date(`${String(d).slice(0, 10)}T00:00:00`);
                return isNaN(parsed.getTime()) ? String(d).slice(0, 10) : formatShortDate(parsed);
              };
              const dateRange = sg.sprintStartDate && sg.sprintClosingDate
                ? `${safeShortDate(sg.sprintStartDate)} — ${safeShortDate(sg.sprintClosingDate)}`
                : (sg.sprintStartDate ? safeShortDate(sg.sprintStartDate) : '');
              return (
                <button
                  key={`closed-sprint-card-${sg.sprintKey}`}
                  type="button"
                  onClick={() => setSelectedClosedSprintKey(sg.sprintKey)}
                  className="group text-left p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary-400 dark:hover:border-primary-600 hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {sg.sprintName}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-emerald-700 bg-emerald-100 dark:bg-emerald-950/70 dark:text-emerald-300">
                        <CheckCircle className="w-3 h-3" />
                        Closed
                      </span>
                    </div>
                    {dateRange && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>{dateRange}</span>
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {empCount} {empCount === 1 ? 'Employee' : 'Employees'} &bull; {(sg.tasks || []).length} {(sg.tasks || []).length === 1 ? 'Task' : 'Tasks'}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary-600 dark:group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {(isClosedView && selectedClosedSprintKey
            ? displayedSprintGroups.filter((sg) => sg.sprintKey === selectedClosedSprintKey)
            : displayedSprintGroups
          ).map((sprintGroup) => {
            const {
              sprintKey,
              sprintName,
              sprintStartDate,
              sprintClosingDate,
              month,
              tasks: sprintTasks,
              employeesMap,
            } = sprintGroup;

            // Check if the sprint contains unfinalized or active tasks
            const hasActiveTasks =
              sprintTasks.length === 0 ||
              sprintTasks.some((t) => {
                const st = String(t.status || t.task_status || '').toLowerCase().trim();
                const actVal = Number(
                  t.actualHours !== undefined && t.actualHours !== null && String(t.actualHours).trim() !== ''
                    ? t.actualHours
                    : (t.actual_hours || 0)
                );
                return (
                  st.includes('todo') ||
                  st.includes('backlog') ||
                  st.includes('progress') ||
                  st.includes('pending') ||
                  st.includes('open') ||
                  (st !== 'delivered' && st !== 'completed' && st !== 'needs improvement')
                );
              });

            // Check if all tasks have been finalized with Delivered/Completed/Needs Improvement
            const allTasksFinalized =
              sprintTasks.length > 0 &&
              sprintTasks.every((t) => {
                const st = String(t.status || t.task_status || '').toLowerCase().trim();
                return st === 'delivered' || st === 'completed' || st === 'needs improvement' || st === 'closed' || st === 'done';
              });

            // A sprint is closed if in closed view or manually closed in closedSprints
            const isSprintClosed = isClosedView || isSprintClosedGroup(sprintTasks[0] || sprintGroup);
            const showCloseColsForGroup = isSprintClosed;
            // Show edit option for active sprints and for 1 day after closing date for closed sprints
            const canShowEditForSprint = !isSprintClosed || isWithinOneDayAfterClosing(sprintGroup);
            const isClosingFriday = Boolean(sprintClosingDate && sprintClosingDate === todayKey);
            const sprintWeeks = getSprintWeeks(sprintStartDate, sprintClosingDate);

            return (
              <div
                key={sprintKey}
                className="w-full rounded-2xl bg-white dark:bg-slate-900 overflow-hidden p-2 sm:p-3 space-y-4"
              >
                {/* Common Sprint Header & Actions Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="relative group/sprinthead flex flex-wrap items-center gap-2.5 cursor-pointer py-0.5 pr-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                        {sprintName}
                      </h3>
                    </div>

                    {month && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {month}
                      </span>
                    )}

                    {sprintStartDate && sprintClosingDate && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatDateAndDay(sprintStartDate)} &rarr; {formatDateAndDay(sprintClosingDate)}
                      </span>
                    )}

                    {isClosedView && allClosedSprintGroups[0]?.sprintKey === sprintKey && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-cyan-300 border border-primary-300 dark:border-primary-800">
                        ★ Latest Closed
                      </span>
                    )}

                    {!isSprintClosed && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
                        Active
                      </span>
                    )}

                    {/* Common Sprint Plan Hover Popup: View, Edit, Delete */}
                    <div className="absolute left-0 top-full pt-1.5 z-40 opacity-0 pointer-events-none group-hover/sprinthead:opacity-100 group-hover/sprinthead:pointer-events-auto transition-opacity duration-150">
                      <div className="flex items-center gap-1 p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewSprintModalGroup(sprintGroup);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                          <span>View</span>
                        </button>
                        {canEditDeleteSprint && canShowEditForSprint && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditSprint(sprintGroup);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/50 hover:text-primary-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-primary-600 dark:text-cyan-400" />
                            <span>Edit</span>
                          </button>
                        )}
                        {canEditDeleteSprint && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSprint(sprintGroup);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Common Sprint Actions (Outside the table) */}
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => handleExportExcel(sprintGroup)}
                      title={`Export ${sprintName} to Excel`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Excel</span>
                    </button>
                    {isSprintClosed ? (
                      <span
                        title="Closed Sprint"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-100 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 shadow-sm"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Closed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenSprintClosingPage(sprintGroup)}
                        title={canManageSprint ? 'Sprint Close' : 'View Sprint Close'}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 transition-colors cursor-pointer shadow-sm hover:shadow"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Sprint Close
                      </button>
                    )}

                    {canEditDeleteSprint && !isSprintClosed && (
                      <button
                        type="button"
                        onClick={() => handleOpenCommonLeaveModal(sprintGroup)}
                        title="Apply Common Leave to all employees in this sprint"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Common Leave</span>
                      </button>
                    )}
                  </div>
                </div>

                <div
                  ref={(el) => {
                    if (el) tableScrollRefs.current[sprintKey] = el;
                  }}
                  onScroll={() => syncScrollMetrics(sprintKey)}
                  className="w-full overflow-x-auto pb-1"
                >
                  <table
                    className={`w-full border-collapse text-left text-[11px] leading-tight ${
                      showCloseColsForGroup ? 'min-w-[1400px]' : 'min-w-[750px]'
                    }`}
                  >
                    <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-bold uppercase tracking-wider border-b border-slate-300 dark:border-slate-700 select-none">
                      <tr>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 whitespace-nowrap">
                          <div className="flex items-center justify-between gap-1.5">
                            <span>Employee</span>
                            {canEditDeleteSprint && !isSprintClosed && !isClosedView && (
                              <button
                                type="button"
                                onClick={() => handleAddEmployeeToSprint(sprintGroup)}
                                title={`Add task for other employee in ${sprintName}`}
                                className="inline-flex items-center justify-center p-1 rounded-md bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/80 dark:hover:bg-primary-900 text-primary-600 dark:text-cyan-400 border border-primary-200 dark:border-primary-800 shadow-2xs transition-transform active:scale-95 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                            )}
                          </div>
                        </th>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 whitespace-nowrap">
                          Task Type
                        </th>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 min-w-[180px]">
                          Description [Specific Topic]
                        </th>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center whitespace-nowrap">
                          Priority
                        </th>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center whitespace-nowrap">
                          Capacity
                        </th>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center whitespace-nowrap">
                          Leaves
                        </th>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center whitespace-nowrap">
                          Plan Hrs
                        </th>
                        <th className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center whitespace-nowrap">
                          Est. Hrs
                        </th>
                        {showCloseColsForGroup && (
                          <>
                            <th className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 text-center whitespace-nowrap">
                              Actual Hours
                            </th>
                            <th className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center whitespace-nowrap">
                              Status
                            </th>
                            <th className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 text-center whitespace-nowrap">
                              Bugs
                            </th>
                            <th className="border border-slate-300 dark:border-slate-700 py-2 px-3 text-left min-w-[150px]">
                              Remarks
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>

                    <tbody>
                      {Object.entries(employeesMap).map(([employeeName, empTasks]) => {
                        const firstTask = empTasks[0];
                        const startDateStr = firstTask.sprintStartDate || firstTask.sprint_start_date;
                        const durationStr = firstTask.sprint || firstTask.sprint_duration || '2 Weeks';
                        const closingDateStr = firstTask.sprintClosingDate || firstTask.sprint_closing_date || calculateClosingFriday(startDateStr, durationStr);

                        const defaultCap = getSprintCapacityHours(durationStr, startDateStr, closingDateStr);
                        const sprintTotalCapacity = Number(firstTask.totalHours) || defaultCap;
                        const leaveHrs = Number(firstTask.leaveHours) || (Array.isArray(firstTask.leaveDates) ? firstTask.leaveDates.length * 8 : 0);
                        const sprintPlanningHours = Math.max(0, sprintTotalCapacity - leaveHrs);

                        const totalGroupEstimatedHours = empTasks.reduce((sum, t) => sum + (Number(t.estimatedHours || t.estimated_hours) || 0), 0);
                        const remainingPlanningHours = sprintPlanningHours - totalGroupEstimatedHours;

                        const isTaskClosed = empTasks.some((t) => t.status === 'done' || t.status === 'Delivered' || t.status === 'Needs Improvement' || t.status === 'Completed' || (t.actualHours !== undefined && t.actualHours !== null && String(t.actualHours).trim() !== '' && Number(t.actualHours) > 0));

                        return (
                          <React.Fragment key={employeeName}>
                            {empTasks.map((task, taskIndex) => {
                              return (
                                <tr
                                  key={task.id ? `${task.id}-${taskIndex}` : `task-${employeeName}-${taskIndex}`}
                                  className="hover:bg-slate-50/90 dark:hover:bg-slate-800/60 transition-colors"
                                >
                                  {/* Employee Name with Hover Popup (View, Edit, Delete) */}
                                  {taskIndex === 0 && (
                                    <td
                                      rowSpan={empTasks.length}
                                      className="relative group/emp border border-slate-300 dark:border-slate-700 py-2.5 px-3 font-bold text-slate-800 dark:text-slate-100 bg-slate-50/40 dark:bg-slate-800/30 hover:bg-primary-50/40 dark:hover:bg-primary-950/20 align-middle whitespace-nowrap text-xs cursor-pointer transition-colors"
                                    >
                                      <span>{employeeName}</span>
                                      <div className="absolute left-full top-1/2 -translate-y-1/2 pl-1.5 z-40 opacity-0 pointer-events-none group-hover/emp:opacity-100 group-hover/emp:pointer-events-auto transition-opacity duration-150">
                                        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl whitespace-nowrap">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setViewEmployeeModalData({ employeeName, empTasks, sprintGroup });
                                            }}
                                            title={`View ${employeeName} sprint tasks`}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                          >
                                            <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                                            <span>View</span>
                                          </button>
                                          {canEditDeleteSprint && canShowEditForSprint && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenEditPerson(employeeName, empTasks, sprintGroup);
                                              }}
                                              title={`Edit ${employeeName} sprint tasks`}
                                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/50 hover:text-primary-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                                            >
                                              <Edit2 className="w-3.5 h-3.5 text-primary-600 dark:text-cyan-400" />
                                              <span>Edit</span>
                                            </button>
                                          )}
                                          {canEditDeleteSprint && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeletePersonTasks(employeeName, empTasks);
                                              }}
                                              title={`Delete ${employeeName} sprint tasks`}
                                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                              <span>Delete</span>
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                  )}

                                  {/* Task Type */}
                                  <td className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap align-middle">
                                    {sanitizeTaskType(task.taskType || task.task_type, task.description || task.title || task.task_description)}
                                  </td>

                                  {/* Description [Specific Topic] */}
                                  <td className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 font-medium text-slate-900 dark:text-slate-100 align-middle">
                                    <span className="font-semibold">{task.description || task.title || task.task_description}</span>
                                  </td>

                                  {/* Priority */}
                                  <td className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center align-middle">
                                    {normalizePriority(task.priority) ? (
                                      <span
                                        className={`text-[9px] font-bold ${
                                          String(task.priority).toLowerCase() === 'high' || String(task.priority).toLowerCase() === 'urgent'
                                            ? 'text-rose-600 dark:text-rose-400'
                                            : String(task.priority).toLowerCase() === 'medium'
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-slate-600 dark:text-slate-400'
                                        }`}
                                      >
                                        {normalizePriority(task.priority)}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] text-slate-400 font-medium">-</span>
                                    )}
                                  </td>

                                  {/* Total Hours */}
                                  {taskIndex === 0 && (
                                    <td
                                      rowSpan={empTasks.length}
                                      className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300 align-middle bg-white dark:bg-slate-900"
                                    >
                                      {sprintTotalCapacity}
                                    </td>
                                  )}

                                  {/* Leave Days & Hours */}
                                  {taskIndex === 0 && (
                                    <td
                                      rowSpan={empTasks.length}
                                      className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center font-mono text-slate-700 dark:text-slate-300 align-middle bg-white dark:bg-slate-900"
                                    >
                                      <div className="font-bold">{leaveHrs} hrs</div>
                                      {Array.isArray(firstTask.leaveDates) && firstTask.leaveDates.length > 0 && (
                                        <div className="flex flex-wrap gap-1 justify-center mt-1">
                                          {firstTask.leaveDates.map((dateStr) => (
                                            <span
                                              key={dateStr}
                                              className="text-[11px] font-bold text-black dark:text-white"
                                            >
                                              {formatLeaveDateShort(dateStr)}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </td>
                                  )}

                                  {/* Planning Hours */}
                                  {taskIndex === 0 && (
                                    <td
                                      rowSpan={empTasks.length}
                                      className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center font-mono font-extrabold align-middle bg-slate-50/50 dark:bg-slate-800/40"
                                    >
                                      <div className="text-xs font-bold text-primary-600 dark:text-cyan-400">
                                        {sprintPlanningHours} hrs
                                      </div>
                                      <div className="text-[9px] text-slate-500 font-medium mt-0.5">
                                        Est: {totalGroupEstimatedHours} hrs
                                      </div>
                                    </td>
                                  )}

                                  {/* Estimated Hours */}
                                  <td className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200 align-middle">
                                    {task.estimatedHours}
                                  </td>

                                  {/* THE FOUR SPRINT CLOSE COLUMNS (Actual Hours, Status, Bugs, Remarks) - ONLY SHOWN AFTER SPRINT CLOSES */}
                                  {showCloseColsForGroup && (
                                    <>
                                      {/* 1. Actual Hours */}
                                      <td className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200 align-middle">
                                        {(task.actualHours !== undefined && task.actualHours !== null && String(task.actualHours).trim() !== '' && Number(task.actualHours) > 0)
                                          ? `${task.actualHours} hrs`
                                          : ((task.actual_hours !== undefined && task.actual_hours !== null && String(task.actual_hours).trim() !== '' && Number(task.actual_hours) > 0)
                                            ? `${task.actual_hours} hrs`
                                            : '-')}
                                      </td>

                                      {/* 2. Status - Only red In Progress and green Completed */}
                                      <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center align-middle whitespace-nowrap min-w-[110px]">
                                        {(() => {
                                          const rawSt = String(task.status || task.task_status || '').toLowerCase().trim();
                                          const isCompleted = rawSt === 'completed' || rawSt === 'delivered' || rawSt === 'done';
                                          const isInProgress = rawSt === 'in progress' || rawSt === 'in_progress' || rawSt === 'needs improvement' || rawSt === 'pending' || rawSt === 'todo' || (!isCompleted && rawSt !== '' && rawSt !== '-');

                                          if (isCompleted) {
                                            return (
                                              <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold tracking-wide bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                                Completed
                                              </span>
                                            );
                                          } else if (isInProgress) {
                                            return (
                                              <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold tracking-wide bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                                                In Progress
                                              </span>
                                            );
                                          } else {
                                            return <span className="text-slate-400 font-mono text-xs">-</span>;
                                          }
                                        })()}
                                      </td>

                                      {/* 3. Bugs */}
                                      <td className="border border-slate-300 dark:border-slate-700 py-2 px-2 text-center text-slate-700 dark:text-slate-300 align-middle">
                                        {(() => {
                                          const bugVal = task.bugs !== undefined && task.bugs !== null ? String(task.bugs).trim() : '';
                                          const hasBugs = bugVal !== '' && bugVal !== '-' && bugVal !== '0';
                                          if (hasBugs) {
                                            return (
                                              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
                                                {bugVal}
                                              </span>
                                            );
                                          }
                                          return <span className="text-slate-400 font-mono text-xs">-</span>;
                                        })()}
                                      </td>

                                      {/* 4. Remarks */}
                                      <td className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 text-slate-600 dark:text-slate-400 align-middle text-xs">
                                        {task.remarks && String(task.remarks).trim() !== '' && String(task.remarks).trim() !== '-' && String(task.remarks).trim().toLowerCase() !== 'added to sprint' && String(task.remarks).trim().toLowerCase() !== 'approved by reviewer upon moving to completed.' ? (
                                          <span>{task.remarks}</span>
                                        ) : (
                                          <span className="text-slate-400 font-mono text-xs">-</span>
                                        )}
                                      </td>
                                    </>
                                  )}
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {showCloseColsForGroup && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const el = tableScrollRefs.current[sprintKey];
                        if (el) {
                          el.scrollBy({ left: -300, behavior: 'smooth' });
                        }
                      }}
                      title="Scroll left"
                      aria-label="Scroll table left"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(100, scrollMetrics[sprintKey]?.max || 400)}
                      value={Math.min(
                        scrollMetrics[sprintKey]?.left || 0,
                        Math.max(100, scrollMetrics[sprintKey]?.max || 400)
                      )}
                      onChange={(e) => {
                        const el = tableScrollRefs.current[sprintKey];
                        if (el) {
                          const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
                          const val = Number(e.target.value);
                          el.scrollLeft = maxScroll > 0 ? Math.min(val, maxScroll) : val;
                          syncScrollMetrics(sprintKey);
                        }
                      }}
                      aria-label="Horizontal table scroll"
                      className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const el = tableScrollRefs.current[sprintKey];
                        if (el) {
                          el.scrollBy({ left: 300, behavior: 'smooth' });
                        }
                      }}
                      title="Scroll right"
                      aria-label="Scroll table right"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit / Sprint Close Task Modal */}
      <SprintTaskModal
        isOpen={isModalOpen}
        tasks={allTasks}
        onClose={() => {
          setIsModalOpen(false);
          setPresetSprintInfo(null);
          setOpenCarryForwardDirectly(false);
        }}
        onSubmit={handleSaveTask}
        initialData={editingTask}
        defaultEmployee={targetEmployeeForAdd}
        defaultSprint={presetSprintInfo?.sprint || selectedSprint}
        presetSprintInfo={presetSprintInfo}
        openCarryForwardDirectly={openCarryForwardDirectly}
        showCompletionFields={Boolean(editingTask) && (showSprintCloseColumns || isClosingTask)}
        isClosing={isClosingTask}
      />

      {/* Export Specific Sprint Plan Modal */}
      <Modal
        isOpen={exportExcelModalOpen}
        onClose={() => setExportExcelModalOpen(false)}
        title="Export Sprint Plan (Excel)"
        subtitle="Select which sprint plan you want to download"
        size="md"
      >
        <div className="space-y-3">
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {displayedSprintGroups.map((sg) => (
              <div
                key={`export-${sg.sprintKey}`}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {sg.sprintName}
                    </span>
                    {sg.month && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {sg.month}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {sg.sprintStartDate && sg.sprintClosingDate
                      ? `${formatDateAndDay(sg.sprintStartDate)} → ${formatDateAndDay(sg.sprintClosingDate)}`
                      : ''}{' '}
                    • {Object.keys(sg.employeesMap || {}).length} employee(s)
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={Download}
                  onClick={() => {
                    exportGroupsToExcel([sg]);
                    setExportExcelModalOpen(false);
                  }}
                >
                  Download
                </Button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                exportGroupsToExcel(displayedSprintGroups);
                setExportExcelModalOpen(false);
              }}
              className="text-xs font-semibold text-primary-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Download All ({displayedSprintGroups.length})
            </button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setExportExcelModalOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* Dynamic ConfirmDialog */}
      <ConfirmDialog
        isOpen={!!confirmDialog}
        onClose={() => setConfirmDialog(null)}
        onConfirm={confirmDialog?.onConfirm}
        title={confirmDialog?.title}
        message={confirmDialog?.message}
        confirmText={confirmDialog?.confirmText}
        cancelText={confirmDialog?.cancelText}
        variant={confirmDialog?.variant || 'danger'}
        isLoading={confirmDialog?.isLoading || false}
      />

      {/* View Employee Sprint Plan Modal */}
      <Modal
        isOpen={Boolean(viewEmployeeModalData)}
        onClose={() => setViewEmployeeModalData(null)}
        title={viewEmployeeModalData ? `${viewEmployeeModalData.employeeName} — Sprint Plan` : 'Employee Sprint Plan'}
        subtitle={
          viewEmployeeModalData?.sprintGroup
            ? `${viewEmployeeModalData.sprintGroup.sprintName} • ${formatDateAndDay(viewEmployeeModalData.sprintGroup.sprintStartDate)} → ${formatDateAndDay(viewEmployeeModalData.sprintGroup.sprintClosingDate)}`
            : ''
        }
        size="lg"
      >
        {viewEmployeeModalData && (() => {
          const { employeeName, empTasks, sprintGroup: sg } = viewEmployeeModalData;
          const firstT = empTasks[0] || {};
          const dur = firstT.sprint || firstT.sprint_duration || sg?.sprintName || '2 Weeks';
          const sStart = firstT.sprintStartDate || firstT.sprint_start_date || sg?.sprintStartDate;
          const sEnd = firstT.sprintClosingDate || firstT.sprint_closing_date || sg?.sprintClosingDate || calculateClosingFriday(sStart, dur);
          const cap = Number(firstT.totalHours) || getSprintCapacityHours(dur, sStart, sEnd);
          const leaveHrs = Number(firstT.leaveHours) || (Array.isArray(firstT.leaveDates) ? firstT.leaveDates.length * 8 : 0);
          const planHrs = Math.max(0, cap - leaveHrs);
          const estHrs = empTasks.reduce((sum, t) => sum + (Number(t.estimatedHours || t.estimated_hours) || 0), 0);

          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Capacity</span>
                  <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{cap} hrs</span>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-center">
                  <span className="text-[10px] font-bold uppercase text-rose-500 block">Leaves</span>
                  <span className="text-sm font-extrabold text-rose-700 dark:text-rose-300">{leaveHrs} hrs</span>
                </div>
                <div className="p-2.5 rounded-xl bg-primary-50/70 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-900 text-center">
                  <span className="text-[10px] font-bold uppercase text-primary-600 dark:text-cyan-400 block">Plan Hrs</span>
                  <span className="text-sm font-extrabold text-primary-700 dark:text-cyan-300">{planHrs} hrs</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Est. Hrs</span>
                  <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{estHrs} hrs</span>
                </div>
              </div>

              {Array.isArray(firstT.leaveDates) && firstT.leaveDates.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-500">Leave Dates:</span>
                  {firstT.leaveDates.map((d) => (
                    <span key={d} className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold border border-rose-200 dark:border-rose-800">
                      {formatLeaveDateShort(d)}
                    </span>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="py-2 px-3">Task Type</th>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3 text-center">Priority</th>
                      <th className="py-2 px-3 text-center">Est. Hrs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {empTasks.map((t, idx) => (
                      <tr key={t.id || idx}>
                        <td className="py-2 px-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {sanitizeTaskType(t.taskType || t.task_type, t.description || t.title || t.task_description)}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-900 dark:text-slate-100">
                          {t.description || t.title || t.task_description}
                        </td>
                        <td className="py-2 px-3 text-center">{normalizePriority(t.priority) || '-'}</td>
                        <td className="py-2 px-3 text-center font-mono font-bold">
                          {Number(t.estimatedHours || t.estimated_hours) || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                {canEditDeleteSprint && sg && (!isSprintClosedGroup(sg.tasks?.[0] || sg) || isWithinOneDayAfterClosing(sg)) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={Edit2}
                    onClick={() => {
                      setViewEmployeeModalData(null);
                      handleOpenEditPerson(employeeName, empTasks, sg);
                    }}
                  >
                    Edit Tasks
                  </Button>
                )}
                <Button type="button" variant="primary" size="sm" onClick={() => setViewEmployeeModalData(null)}>
                  Close
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* View Common Sprint Plan Modal */}
      <Modal
        isOpen={Boolean(viewSprintModalGroup)}
        onClose={() => setViewSprintModalGroup(null)}
        title={viewSprintModalGroup ? `${viewSprintModalGroup.sprintName} — Sprint Overview` : 'Sprint Overview'}
        subtitle={
          viewSprintModalGroup
            ? `${viewSprintModalGroup.month ? `${viewSprintModalGroup.month} • ` : ''}${formatDateAndDay(viewSprintModalGroup.sprintStartDate)} → ${formatDateAndDay(viewSprintModalGroup.sprintClosingDate)}`
            : ''
        }
        size="lg"
      >
        {viewSprintModalGroup && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Employees</span>
                <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  {Object.keys(viewSprintModalGroup.employeesMap || {}).length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Tasks</span>
                <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  {(viewSprintModalGroup.tasks || []).length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-primary-50/70 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-900 text-center">
                <span className="text-[10px] font-bold uppercase text-primary-600 dark:text-cyan-400 block">Total Est. Hrs</span>
                <span className="text-sm font-extrabold text-primary-700 dark:text-cyan-300">
                  {(viewSprintModalGroup.tasks || []).reduce((s, t) => s + (Number(t.estimatedHours || t.estimated_hours) || 0), 0)} hrs
                </span>
              </div>
            </div>

            <div className="overflow-x-auto max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase text-[10px] font-bold sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Employee</th>
                    <th className="py-2 px-3">Tasks</th>
                    <th className="py-2 px-3 text-center">Leaves</th>
                    <th className="py-2 px-3 text-center">Est. Hrs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {Object.entries(viewSprintModalGroup.employeesMap || {}).map(([empName, eTasks]) => {
                    const fT = eTasks[0] || {};
                    const lHrs = Number(fT.leaveHours) || (Array.isArray(fT.leaveDates) ? fT.leaveDates.length * 8 : 0);
                    const eHrs = eTasks.reduce((s, t) => s + (Number(t.estimatedHours || t.estimated_hours) || 0), 0);
                    return (
                      <tr key={empName}>
                        <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">{empName}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                          {eTasks.map((t) => t.description || t.title || t.task_description).filter(Boolean).join(', ')}
                        </td>
                        <td className="py-2 px-3 text-center font-mono">{lHrs}h</td>
                        <td className="py-2 px-3 text-center font-mono font-bold">{eHrs}h</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {canEditDeleteSprint && (!isSprintClosedGroup(viewSprintModalGroup.tasks?.[0] || viewSprintModalGroup) || isWithinOneDayAfterClosing(viewSprintModalGroup)) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Edit2}
                  onClick={() => {
                    const sg = viewSprintModalGroup;
                    setViewSprintModalGroup(null);
                    handleOpenEditSprint(sg);
                  }}
                >
                  Edit Sprint
                </Button>
              )}
              <Button type="button" variant="primary" size="sm" onClick={() => setViewSprintModalGroup(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Common Leave Modal for All Employees in Sprint */}
      <Modal
        isOpen={Boolean(commonLeaveModalGroup)}
        onClose={() => {
          if (!isApplyingCommonLeave) {
            setCommonLeaveModalGroup(null);
            setCommonLeaveSelectedDates([]);
          }
        }}
        title="Common Leave (All Employees)"
        subtitle={
          commonLeaveModalGroup
            ? `${commonLeaveModalGroup.sprintName} • ${Object.keys(commonLeaveModalGroup.employeesMap || {}).length} employee(s)`
            : ''
        }
        size="lg"
      >
        {commonLeaveModalGroup && (() => {
          const sStart = commonLeaveModalGroup.sprintStartDate;
          const sEnd = commonLeaveModalGroup.sprintClosingDate || calculateClosingFriday(sStart, commonLeaveModalGroup.sprintName);
          const workdays = sStart && sEnd ? getSprintWorkdaysList(sStart, sEnd) : [];
          const weeks = [];
          for (let i = 0; i < workdays.length; i += 5) {
            weeks.push(workdays.slice(i, i + 5));
          }

          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Selected date(s) will be applied as leave for all employees in this sprint and their planning hours will adjust automatically.
                </p>
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-800 shrink-0 self-start sm:self-auto">
                  {commonLeaveSelectedDates.length} day(s) ({commonLeaveSelectedDates.length * 8} hrs)
                </span>
              </div>

              {weeks.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  No sprint workdays found for this sprint.
                </p>
              ) : (
                <div className="space-y-3">
                  {weeks.map((weekDays, wIdx) => (
                    <div key={`modal-common-week-${wIdx}`} className="space-y-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Week {wIdx + 1} (Monday - Friday)
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {weekDays.map((dateStr) => {
                          const isSelected = commonLeaveSelectedDates.includes(dateStr);
                          const dObj = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
                          const dayName = !isNaN(dObj.getTime())
                            ? dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short' })
                            : 'DAY';
                          const monthDay = !isNaN(dObj.getTime())
                            ? `${String(dObj.getDate()).padStart(2, '0')} ${dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short' })}`
                            : dateStr;

                          return (
                            <button
                              key={`modal-common-${dateStr}`}
                              type="button"
                              disabled={isApplyingCommonLeave}
                              onClick={() => handleToggleCommonLeaveDateModal(dateStr)}
                              className={`px-2.5 py-2 rounded-lg border text-center transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm font-bold'
                                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                              }`}
                            >
                              <span className="text-[10px] uppercase tracking-wider block opacity-80 font-bold">
                                {dayName}
                              </span>
                              <span className="text-xs font-extrabold block mt-0.5">{monthDay}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {(() => {
                const initialCommon = commonLeaveModalGroup._initialCommonDates || [];
                const addedDates = commonLeaveSelectedDates.filter((d) => !initialCommon.includes(d));
                const removedDates = initialCommon.filter((d) => !commonLeaveSelectedDates.includes(d));

                const overAllocatedEmployees = Object.entries(commonLeaveModalGroup.employeesMap || {})
                  .map(([empName, empTasks]) => {
                    const firstT = empTasks[0] || {};
                    const dur = firstT.sprint || firstT.sprint_duration || commonLeaveModalGroup.sprintName || '2 Weeks';
                    const cap = Number(firstT.totalHours) || getSprintCapacityHours(dur, sStart, sEnd);
                    const existingLeaves = Array.isArray(firstT.leaveDates) ? firstT.leaveDates : [];
                    const nextLeaves = Array.from(
                      new Set([...existingLeaves.filter((d) => !removedDates.includes(d)), ...addedDates])
                    );
                    const newPlanHrs = Math.max(0, cap - nextLeaves.length * 8);
                    const currentEstHrs = empTasks.reduce((sum, t) => {
                      const k = String(t.rawId || t.id);
                      return sum + (Number(commonLeaveTaskHours[k] ?? t.estimatedHours ?? t.estimated_hours) || 0);
                    }, 0);
                    return { empName, empTasks, newPlanHrs, currentEstHrs };
                  })
                  .filter((item) => item.currentEstHrs > item.newPlanHrs);

                if (overAllocatedEmployees.length === 0) return null;

                return (
                  <div className="space-y-2.5 p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300">
                          Adjust Estimated Hours (Exceeds New Plan Hours)
                        </h4>
                        <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80">
                          Some employees have tasks planned for more than their available planning hours after leave. Update hours below or click Auto-Adjust.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                      {overAllocatedEmployees.map(({ empName, empTasks, newPlanHrs, currentEstHrs }) => (
                        <div
                          key={`adjust-${empName}`}
                          className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900/50 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                {empName}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                                Est: {currentEstHrs}h / Plan: {newPlanHrs}h
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAutoAdjustEmployeeHours(empTasks, newPlanHrs)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary-600 hover:bg-primary-700 text-white transition-colors cursor-pointer"
                            >
                              Auto-Adjust to {newPlanHrs}h
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {empTasks.map((t) => {
                              const k = String(t.rawId || t.id);
                              const val = commonLeaveTaskHours[k] ?? t.estimatedHours ?? t.estimated_hours ?? 0;
                              return (
                                <div key={`adjust-task-${k}`} className="flex items-center justify-between gap-3 text-xs">
                                  <span className="truncate text-slate-700 dark:text-slate-300 font-medium flex-1">
                                    {t.description || t.title || t.task_description || 'Task'}
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <input
                                      type="number"
                                      min="0"
                                      step="any"
                                      value={val}
                                      onWheel={(e) => e.currentTarget.blur()}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        setCommonLeaveTaskHours((prev) => ({ ...prev, [k]: v }));
                                      }}
                                      className="w-16 px-2 py-1 text-right font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
                                    />
                                    <span className="text-[11px] text-slate-400">hrs</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isApplyingCommonLeave}
                  onClick={() => {
                    setCommonLeaveModalGroup(null);
                    setCommonLeaveSelectedDates([]);
                    setCommonLeaveTaskHours({});
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={isApplyingCommonLeave}
                  onClick={handleApplyCommonLeaveToSprint}
                >
                  Apply to All Employees
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

export default SprintMatrix;

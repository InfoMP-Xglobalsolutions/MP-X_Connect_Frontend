import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Trash2,
  Check,
  X,
  Edit2,
  RotateCcw,
  User,
  Users,
  Calendar,
  Clock,
  CheckSquare,
  Square,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  Info,
  CheckCircle2,
  Search,
  Building2,
  ArrowLeft,
} from '@/icons/pageIcons';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import Modal from '../common/Modal';
import ConfirmDialog from '../common/ConfirmDialog';
import { setEmployees } from '../../store/slices/employeeSlice';
import { addTask, updateTask, deleteTask, setTasks } from '../../store/slices/taskSlice';
import { addSprintTask, updateSprintTask } from '../../store/slices/sprintSlice';
import { employeeService } from '../../services/employeeService';
import { taskService } from '../../services/taskService';
import {
  getSprintStartDate,
  snapToMonday,
  calculateClosingFriday,
  getSprintWorkdaysList,
  formatDateAndDay,
  getSprintCapacityHours,
  sanitizeTaskType,
  canUserManageSprint,
} from '../../utils/helpers';
import { getDynamicObservances } from '../../services/calendarservice';
import { useAuth } from '../../hooks/useAuth';

const TASK_TYPE_OPTIONS = [
  { label: 'Project', value: 'Project' },
  { label: 'Training', value: 'Training' },
  { label: 'General Meeting', value: 'General Meeting' },
  { label: 'Training Support', value: 'Training Support' },
  { label: 'Project Support', value: 'Project Support' },
  { label: 'Client Support', value: 'Client Support' },
  { label: 'Review & Testing', value: 'Review & Testing' },
];

const PRIORITY_OPTIONS = [
  { label: 'High', value: 'High' },
  { label: 'Medium', value: 'Medium' },
  { label: 'Low', value: 'Low' },
];

const SPRINT_DURATION_OPTIONS = [
  { label: '1 Week', value: '1 Week' },
  { label: '2 Weeks', value: '2 Weeks' },
  { label: '1 Month', value: '1 Month' },
];

const deriveWeekAndMonth = (startStr, closingStr, sprintDuration) => {
  if (!startStr) return { week: '', month: '' };
  const start = new Date(`${startStr.slice(0, 10)}T00:00:00`);
  if (isNaN(start.getTime())) return { week: '', month: '' };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const month = monthNames[start.getMonth()];
  const weekNum = Math.floor((start.getDate() - 1) / 7) + 1;

  let week = `Week ${weekNum}`;
  if (closingStr) {
    const end = new Date(`${closingStr.slice(0, 10)}T00:00:00`);
    if (!isNaN(end.getTime())) {
      const sShort = start.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: '2-digit' });
      const eShort = end.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: '2-digit' });
      const durStr = String(sprintDuration || '').toLowerCase();
      if (durStr.includes('2 week') || durStr.includes('2') || durStr.includes('month')) {
        const endWeekNum =
          end.getMonth() === start.getMonth()
            ? Math.floor((end.getDate() - 1) / 7) + 1
            : weekNum + 1;
        week = `Week ${weekNum} - ${endWeekNum} (${sShort} - ${eShort})`;
      } else {
        week = `Week ${weekNum} (${sShort} - ${eShort})`;
      }
    }
  }
  return { week, month };
};

const formatDateDMY = (dateStr) => {
  if (!dateStr) return '';
  const clean = String(dateStr).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return clean;
};

export const AddSprintPlanView = ({ onBack, onSuccess, existingTasks = [], initialDepartment = '' }) => {
  const dispatch = useDispatch();
  const reduxEmployees = useSelector((state) => state.employees?.employees || []);
  const reduxTasks = useSelector((state) => state.tasks?.tasks || []);
  const reduxSprintTasks = useSelector((state) => state.tasks?.sprintTasks || []);
  const [backendActiveEmpDepts, setBackendActiveEmpDepts] = useState({});
  const { user: authUser } = useAuth();
  const reduxUser = useSelector((state) => state.auth?.user);
  const user = authUser || reduxUser;

  const [selectedDepartment, setSelectedDepartment] = useState(initialDepartment || '');
  const [departmentSearch, setDepartmentSearch] = useState('');
  const [manualDepartment, setManualDepartment] = useState('');

  useEffect(() => {
    let active = true;
    taskService.getSprintBoardSummary?.('active').then((summary) => {
      if (active && summary?.active_employee_departments) {
        setBackendActiveEmpDepts(summary.active_employee_departments);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [selectedDepartment]);

  // 1. Shared Sprint Parameters
  const todayStr = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);
  const snappedToday = snapToMonday(todayStr);
  const initialMonday = snappedToday < todayStr ? todayStr : snappedToday;
  const [sprintDuration, setSprintDuration] = useState('2 Weeks');
  const [sprintStartDate, setSprintStartDate] = useState(initialMonday);
  const [startDateError, setStartDateError] = useState('');

  const sprintClosingDate = useMemo(() => {
    return calculateClosingFriday(sprintStartDate, sprintDuration);
  }, [sprintStartDate, sprintDuration]);

  const baseCapacityHours = useMemo(() => {
    return getSprintCapacityHours(sprintDuration, sprintStartDate, sprintClosingDate);
  }, [sprintDuration, sprintStartDate, sprintClosingDate]);

  const { week: sprintWeek, month: sprintMonth } = useMemo(() => {
    return deriveWeekAndMonth(sprintStartDate, sprintClosingDate, sprintDuration);
  }, [sprintStartDate, sprintClosingDate, sprintDuration]);

  // Workdays & Holidays in Sprint
  const workdaysInSprint = useMemo(() => {
    if (!sprintStartDate || !sprintClosingDate) return [];
    return getSprintWorkdaysList(sprintStartDate, sprintClosingDate);
  }, [sprintStartDate, sprintClosingDate]);

  const workdaysByWeek = useMemo(() => {
    const weeks = [];
    for (let i = 0; i < workdaysInSprint.length; i += 5) {
      weeks.push(workdaysInSprint.slice(i, i + 5));
    }
    return weeks;
  }, [workdaysInSprint]);

  const holidaysInSprint = useMemo(() => {
    if (!sprintStartDate || !sprintClosingDate) return [];
    const year = parseInt(sprintStartDate.slice(0, 4), 10) || new Date().getFullYear();
    const observances = getDynamicObservances(year);
    return observances.filter(
      (h) => h.date >= sprintStartDate && h.date <= sprintClosingDate
    );
  }, [sprintStartDate, sprintClosingDate]);

  // Official Employees List
  const [officialEmployees, setOfficialEmployees] = useState([]);
  useEffect(() => {
    let isMounted = true;
    employeeService
      .getEmployees()
      .then((list) => {
        if (isMounted && Array.isArray(list) && list.length > 0) {
          setOfficialEmployees(list);
          dispatch(setEmployees(list));
        }
      })
      .catch((err) => console.warn('Failed loading official employees:', err));
    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  const employeeNameList = useMemo(() => {
    const list = officialEmployees.length > 0 ? officialEmployees : reduxEmployees;
    return list
      .map((e) => (e.name || e.full_name || '').trim())
      .filter(Boolean)
      .filter((val, idx, self) => self.indexOf(val) === idx)
      .sort((a, b) => a.localeCompare(b));
  }, [officialEmployees, reduxEmployees]);

  // Helper to match raw strings to official employee names
  const normalizeToOfficialEmployee = useMemo(() => {
    return (raw) => {
      if (!raw) return '';
      const trimmed = String(raw).trim();
      if (employeeNameList.length === 0) return trimmed;
      const exact = employeeNameList.find((n) => n === trimmed);
      if (exact) return exact;
      const lowerMatch = employeeNameList.find((n) => n.toLowerCase() === trimmed.toLowerCase());
      if (lowerMatch) return lowerMatch;
      const partial = employeeNameList.find(
        (n) => n.toLowerCase().includes(trimmed.toLowerCase()) || trimmed.toLowerCase().includes(n.toLowerCase())
      );
      return partial || trimmed;
    };
  }, [employeeNameList]);

  // Custom task types support
  const [customTaskTypes, setCustomTaskTypes] = useState(() => {
    try {
      const saved = localStorage.getItem('mpx_custom_task_types');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Saved Employees (persisted to backend & shown below on the same page)
  const [savedEmployees, setSavedEmployees] = useState([]);
  const [forwardedTasksTemplate, setForwardedTasksTemplate] = useState([]);
  const [isSavingPerson, setIsSavingPerson] = useState(false);
  const [commonLeaveDates, setCommonLeaveDates] = useState([]);
  const [isApplyingCommonLeave, setIsApplyingCommonLeave] = useState(false);
  const [adjustedTaskHours, setAdjustedTaskHours] = useState({});
  const [isSavingAdjustedHours, setIsSavingAdjustedHours] = useState(false);
  const [dialogConfig, setDialogConfig] = useState(null);

  const showNotice = (message, title = 'Notice', variant = 'warning') => {
    setDialogConfig({
      title,
      message,
      confirmText: 'OK',
      showCancel: false,
      variant,
      onConfirm: () => setDialogConfig(null),
    });
  };

  // Active Employee being configured
  const [activeEmployeeData, setActiveEmployeeData] = useState({
    id: 'emp-1',
    employee: '',
    leaveDates: [],
    tasks: [],
  });

  // Edit Task Popup Modal State
  const [editingModalTask, setEditingModalTask] = useState(null);
  const [isUpdatingModalTask, setIsUpdatingModalTask] = useState(false);

  // Current Task / Topic Entry for Active Employee
  const [currentTopic, setCurrentTopic] = useState({
    taskType: '',
    priority: '',
    estimatedHours: '',
    description: '',
    forwardToAll: false,
    editingTaskId: null,
  });

  const [isTaskTypeDropdownOpen, setIsTaskTypeDropdownOpen] = useState(false);
  const [taskTypeSearch, setTaskTypeSearch] = useState('');
  const [taskTypeHighlightedIndex, setTaskTypeHighlightedIndex] = useState(0);
  const taskTypeDropdownRef = useRef(null);

  // Close task type dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (taskTypeDropdownRef.current && !taskTypeDropdownRef.current.contains(e.target)) {
        setIsTaskTypeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered Task Types
  const allTaskTypes = useMemo(() => {
    const builtIn = TASK_TYPE_OPTIONS.map((t) => t.value);
    const combined = [...builtIn, ...customTaskTypes];
    return combined.filter((v, idx, arr) => arr.indexOf(v) === idx);
  }, [customTaskTypes]);

  const filteredTaskTypes = useMemo(() => {
    if (!taskTypeSearch.trim()) return allTaskTypes;
    return allTaskTypes.filter((t) =>
      t.toLowerCase().includes(taskTypeSearch.toLowerCase())
    );
  }, [allTaskTypes, taskTypeSearch]);

  const departmentCardsList = useMemo(() => {
    const baseDepts = ['Web Development', 'AI & ML', 'Electrical Sector', 'server & Devops'];
    let savedCustom = [];
    try {
      const raw = localStorage.getItem('mpx_sprint_departments');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) savedCustom = parsed;
      }
    } catch {}

    const taskDepts = ((existingTasks && existingTasks.length > 0 ? existingTasks : reduxTasks) || [])
      .map((t) => String(t?.department || t?.sprint_department || '').trim())
      .filter((d) => d && !['general', 'unassigned'].includes(d.toLowerCase()));

    const seen = new Set();
    const allDepts = [];
    [...baseDepts, ...savedCustom, ...taskDepts].forEach((dept) => {
      const clean = String(dept || '').trim();
      const key = clean.toLowerCase();
      if (!clean || ['general', 'unassigned'].includes(key) || seen.has(key)) return;
      seen.add(key);
      allDepts.push(clean);
    });

    return allDepts
      .map((dept) => ({ name: dept }))
      .filter((item) =>
        !departmentSearch.trim() ||
        item.name.toLowerCase().includes(departmentSearch.trim().toLowerCase())
      );
  }, [existingTasks, reduxTasks, departmentSearch]);

  const handleSelectManualDepartment = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const trimmed = manualDepartment.trim();
    if (!trimmed) return;
    try {
      const raw = localStorage.getItem('mpx_sprint_departments');
      const existing = raw ? JSON.parse(raw) : [];
      const next = Array.from(new Set([...(Array.isArray(existing) ? existing : []), trimmed]));
      localStorage.setItem('mpx_sprint_departments', JSON.stringify(next));
    } catch {}
    setSelectedDepartment(trimmed);
    setManualDepartment('');
  };

  // Available Employees for Current Active Employee (excluding already saved employees & employees active in other departments)
  const availableEmployeeOptions = useMemo(() => {
    const savedNames = new Set(
      savedEmployees.map((e) => String(e.employee || '').toLowerCase().trim()).filter(Boolean)
    );

    const selectedDeptNorm = String(selectedDepartment || '').trim().toLowerCase();
    let closedKeys = [];
    try {
      const raw = localStorage.getItem('mpx_closed_sprints');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) closedKeys = parsed;
      }
    } catch {}
    const closedSet = new Set(closedKeys);
    const assignedToOtherDept = new Set();

    if (selectedDeptNorm) {
      Object.entries(backendActiveEmpDepts || {}).forEach(([empName, deptName]) => {
        const dNorm = String(deptName || '').trim().toLowerCase();
        if (dNorm && dNorm !== 'general' && dNorm !== selectedDeptNorm) {
          const cleanEmp = String(empName || '').trim();
          if (cleanEmp) {
            assignedToOtherDept.add(cleanEmp.toLowerCase());
            const norm = normalizeToOfficialEmployee(cleanEmp).trim().toLowerCase();
            if (norm) assignedToOtherDept.add(norm);
          }
        }
      });

      const taskSource = [...(existingTasks || []), ...(reduxTasks || []), ...(reduxSprintTasks || [])];
      taskSource.forEach((t) => {
        if (!t) return;
        const dur = String(t.sprint || t.sprint_duration || '').trim();
        const startDate = String(t.sprintStartDate || t.sprint_start_date || '').slice(0, 10);
        if (!dur) return;
        const sKey = `${dur}__${startDate}`;
        const st = String(t.status || t.task_status || '').toLowerCase().trim();
        const isClosedTask =
          closedSet.has(sKey) ||
          st === 'delivered' ||
          st === 'completed' ||
          st === 'needs improvement' ||
          st === 'closed' ||
          st === 'done';
        if (isClosedTask) return;

        let tDept = String(t.department || t.sprint_department || '').trim().toLowerCase();
        if (!tDept) {
          try {
            const tid = String(t.rawId || t.id || t.task_id || '').trim();
            const stripped = tid.replace(/^sprint-/i, '').trim();
            const cached = localStorage.getItem(`mpx_task_dept_${tid}`) || (stripped ? localStorage.getItem(`mpx_task_dept_${stripped}`) : '');
            if (cached) tDept = cached.trim().toLowerCase();
          } catch {}
        }
        if (tDept && tDept !== 'general' && tDept !== selectedDeptNorm) {
          const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
          if (rawEmp) {
            assignedToOtherDept.add(rawEmp.toLowerCase());
            const norm = normalizeToOfficialEmployee(rawEmp).trim().toLowerCase();
            if (norm) assignedToOtherDept.add(norm);
          }
        }
      });
    }

    return employeeNameList
      .filter((name) => {
        const lower = name.toLowerCase().trim();
        return !savedNames.has(lower) && !assignedToOtherDept.has(lower);
      })
      .map((name) => ({ label: name, value: name }));
  }, [employeeNameList, savedEmployees, selectedDepartment, existingTasks, reduxTasks, reduxSprintTasks, backendActiveEmpDepts, normalizeToOfficialEmployee]);

  // Calculations for Active Employee
  const activeLeaveHours = (activeEmployeeData?.leaveDates?.length || 0) * 8;
  const activePlanningHours = Math.max(0, baseCapacityHours - activeLeaveHours);
  const activeStagedHours = (activeEmployeeData?.tasks || []).reduce(
    (sum, t) => sum + (Number(t.estimatedHours) || 0),
    0
  );
  const activeCurrentInputHours = Number(currentTopic.estimatedHours) || 0;
  const activeTotalEstimated = activeStagedHours + (currentTopic.editingTaskId ? 0 : activeCurrentInputHours);
  const activeRemainingPlanning = activePlanningHours - activeTotalEstimated;
  const availablePlanningHoursForNew = Math.max(0, activePlanningHours - activeStagedHours);
  const isPlanningHoursReached = !currentTopic.editingTaskId && baseCapacityHours > 0 && availablePlanningHoursForNew <= 0;

  // Carry Forward State & Selection
  const [selectedCarryForwardIds, setSelectedCarryForwardIds] = useState([]);

  // Clear carry forward selection when active employee changes
  useEffect(() => {
    setSelectedCarryForwardIds([]);
  }, [activeEmployeeData?.employee]);

  // Discover all closed sprints and previous sprint groups
  const closedSprintsInfo = useMemo(() => {
    let savedClosedNames = [];
    try {
      const raw = localStorage.getItem('mpx_closed_sprints');
      if (raw) savedClosedNames = JSON.parse(raw);
    } catch {}
    if (!Array.isArray(savedClosedNames)) savedClosedNames = [];
    const cleanSaved = savedClosedNames.filter(
      (s) =>
        typeof s === 'string' &&
        s.trim() !== '' &&
        s !== 'ALL' &&
        !['1 Week', '2 Weeks', '1 Month', 'Sprint'].includes(s.trim()) &&
        s.includes('__')
    );

    const sprintGroupsMap = {};
    const allTaskSource = (existingTasks && existingTasks.length > 0 ? existingTasks : reduxTasks) || [];

    allTaskSource.forEach((t) => {
      const isSprint = t.is_sprint_task || t.isSprintTask || t.sprint || t.sprint_duration;
      if (!isSprint) return;
      const dur = String(t.sprint || t.sprint_duration || '').trim();
      if (!dur) return;

      const rawStart = t.sprintStartDate || t.sprint_start_date || '';
      const startDate = String(rawStart).slice(0, 10);
      const rawClosing = t.sprintClosingDate || t.sprint_closing_date || '';
      const closingDate = (rawClosing && String(rawClosing).slice(0, 10) > startDate)
        ? String(rawClosing).slice(0, 10)
        : calculateClosingFriday(startDate, dur);
      const sprintKey = `${dur}__${startDate}`;

      if (!sprintGroupsMap[sprintKey]) {
        sprintGroupsMap[sprintKey] = {
          sprintKey,
          sprintName: dur,
          sprintStartDate: startDate,
          sprintClosingDate: closingDate,
          tasks: [],
          uniqueEmployees: new Set(),
        };
      }

      sprintGroupsMap[sprintKey].tasks.push(t);
      const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
      if (rawEmp) sprintGroupsMap[sprintKey].uniqueEmployees.add(rawEmp);
    });

    const closedList = Object.values(sprintGroupsMap).filter((grp) => {
      if (!grp.tasks || grp.tasks.length === 0) return false;

      const isKeySaved = cleanSaved.includes(grp.sprintKey) || cleanSaved.some(
        (s) => s === grp.sprintKey || s.startsWith(grp.sprintKey) || grp.sprintKey.startsWith(s)
      );
      if (isKeySaved) return true;

      const hasActiveTasks = grp.tasks.some((stk) => {
        const st = String(stk.status || stk.task_status || '').toLowerCase().trim();
        const act = Number(
          stk.actualHours !== undefined && stk.actualHours !== null
            ? stk.actualHours
            : stk.actual_hours || 0
        );
        return (
          st.includes('todo') ||
          st.includes('backlog') ||
          st.includes('progress') ||
          st.includes('pending') ||
          st.includes('open') ||
          (st !== 'delivered' &&
            st !== 'completed' &&
            st !== 'needs improvement' &&
            st !== 'closed' &&
            st !== 'done') ||
          act === 0
        );
      });

      if (hasActiveTasks) return false;

      const allTasksFinalized = grp.tasks.every((t) => {
        const st = String(t.status || t.task_status || '').toLowerCase().trim();
        const act = Number(
          t.actualHours !== undefined && t.actualHours !== null
            ? t.actualHours
            : t.actual_hours || 0
        );
        return (
          (st === 'delivered' || st === 'completed' || st === 'needs improvement' || st === 'closed' || st === 'done') &&
          act > 0
        );
      });

      return allTasksFinalized;
    });

    closedList.sort((a, b) => {
      const dateA = new Date(a.sprintClosingDate || a.sprintStartDate || 0).getTime();
      const dateB = new Date(b.sprintClosingDate || b.sprintStartDate || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return String(b.sprintKey).localeCompare(String(a.sprintKey));
    });

    return {
      allSprintGroupsMap: sprintGroupsMap,
      allClosedSprints: closedList,
      mostRecentClosedSprint: closedList[0] || null,
    };
  }, [existingTasks, reduxTasks]);

  // Eligible previous closed sprints (excluding current sprint being configured)
  const eligiblePreviousSprints = useMemo(() => {
    const currentSprintKey = `${sprintDuration}__${sprintStartDate}`;
    let list = (closedSprintsInfo.allClosedSprints || []).filter(
      (s) => s.sprintKey !== currentSprintKey && (s.tasks?.length || 0) > 0
    );

    const curStartStr = sprintStartDate ? String(sprintStartDate).slice(0, 10) : '';
    const allGroups = Object.values(closedSprintsInfo.allSprintGroupsMap || {});
    allGroups.forEach((grp) => {
      if (grp.sprintKey === currentSprintKey || !grp.tasks?.length) return;
      if (list.some((s) => s.sprintKey === grp.sprintKey)) return;
      const grpStartStr = grp.sprintStartDate ? String(grp.sprintStartDate).slice(0, 10) : '';
      if (!curStartStr || !grpStartStr || grpStartStr < curStartStr) {
        list.push(grp);
      }
    });

    list.sort((a, b) => {
      const dateA = new Date(a.sprintClosingDate || a.sprintStartDate || 0).getTime();
      const dateB = new Date(b.sprintClosingDate || b.sprintStartDate || 0).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return String(b.sprintKey).localeCompare(String(a.sprintKey));
    });

    return list;
  }, [closedSprintsInfo, sprintDuration, sprintStartDate]);

  // Active sprint group to carry forward from (prioritizing the latest closed sprint with tasks for active employee)
  const activeCarryForwardSprint = useMemo(() => {
    const currentEmp = activeEmployeeData?.employee;
    if (currentEmp && currentEmp.trim()) {
      const formEmpNorm = normalizeToOfficialEmployee(currentEmp).trim().toLowerCase();
      const sprintWithEmp = eligiblePreviousSprints.find((s) =>
        (s.tasks || []).some((t) => {
          const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
          const normEmp = normalizeToOfficialEmployee(rawEmp).trim().toLowerCase();
          return normEmp === formEmpNorm || normEmp.includes(formEmpNorm) || formEmpNorm.includes(normEmp);
        })
      );
      if (sprintWithEmp) return sprintWithEmp;
    }
    return eligiblePreviousSprints[0] || null;
  }, [eligiblePreviousSprints, activeEmployeeData?.employee, normalizeToOfficialEmployee]);

  // Tasks from active carry forward sprint for the currently selected employee
  const availableCarryForwardTasks = useMemo(() => {
    if (!activeCarryForwardSprint || !activeCarryForwardSprint.tasks) return [];
    const currentEmp = activeEmployeeData?.employee;
    if (!currentEmp || !currentEmp.trim()) return [];

    const formEmpNorm = normalizeToOfficialEmployee(currentEmp).trim().toLowerCase();
    let list = activeCarryForwardSprint.tasks.filter((t) => {
      const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
      const normEmp = normalizeToOfficialEmployee(rawEmp).trim().toLowerCase();
      return normEmp === formEmpNorm || normEmp.includes(formEmpNorm) || formEmpNorm.includes(normEmp);
    });

    list.sort((a, b) => {
      const ordA = a.taskOrder ?? a.topicIndex ?? Infinity;
      const ordB = b.taskOrder ?? b.topicIndex ?? Infinity;
      if (ordA !== Infinity && ordB !== Infinity && ordA !== ordB) return ordA - ordB;
      return 0;
    });

    const stagedTasks = activeEmployeeData?.tasks || [];

    return list.map((t, idx) => {
      const taskId = String(t.id || t.rawId || `cf-task-${idx}`);
      const desc = String(t.description || t.title || t.task_description || '').trim();
      const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
      const normEmp = normalizeToOfficialEmployee(rawEmp) || rawEmp;
      const type = sanitizeTaskType(t.taskType || t.task_type, desc);
      const est = Number(t.estimatedHours !== undefined ? t.estimatedHours : t.estimated_hours) || 8;
      const act = t.actualHours !== undefined && t.actualHours !== null ? t.actualHours : t.actual_hours;
      const status =
        t.status ||
        (act !== undefined && act !== null
          ? Number(act) <= est
            ? 'Delivered'
            : 'Needs Improvement'
          : 'Pending');

      const isAlreadyAdded = stagedTasks.some((st) => {
        const sDesc = String(st.description || '').trim().toLowerCase();
        return sDesc !== '' && sDesc === desc.toLowerCase();
      });

      return {
        id: taskId,
        taskType: type,
        description: desc,
        priority: t.priority || 'Medium',
        estimatedHours: est,
        actualHours: act,
        status,
        employee: normEmp || rawEmp || currentEmp,
        isAlreadyAdded: Boolean(isAlreadyAdded),
        rawTask: t,
      };
    });
  }, [activeCarryForwardSprint, activeEmployeeData?.employee, activeEmployeeData?.tasks, normalizeToOfficialEmployee]);

  const selectableCarryForwardTasks = useMemo(() => {
    return availableCarryForwardTasks.filter((t) => !t.isAlreadyAdded);
  }, [availableCarryForwardTasks]);

  const isAllCarryForwardSelected =
    selectableCarryForwardTasks.length > 0 &&
    selectableCarryForwardTasks.every((t) => selectedCarryForwardIds.includes(t.id));

  const handleToggleSelectAllCarryForward = () => {
    if (isAllCarryForwardSelected) {
      const visibleIds = new Set(selectableCarryForwardTasks.map((t) => t.id));
      setSelectedCarryForwardIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const visibleIds = selectableCarryForwardTasks.map((t) => t.id);
      setSelectedCarryForwardIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleToggleCarryForwardTask = (taskId, isAlreadyAdded) => {
    if (isAlreadyAdded) return;
    setSelectedCarryForwardIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleConfirmCarryForward = () => {
    if (selectedCarryForwardIds.length === 0) {
      showNotice('Please select at least one task to carry forward.', 'Carry Forward');
      return;
    }

    const tasksToImport = availableCarryForwardTasks.filter(
      (t) => selectedCarryForwardIds.includes(t.id) && !t.isAlreadyAdded
    );

    if (tasksToImport.length === 0) {
      showNotice('All selected tasks are already added to the sprint.', 'Carry Forward');
      return;
    }

    const totalNewHours = tasksToImport.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0);
    if (totalNewHours > availablePlanningHoursForNew) {
      showNotice(
        `Cannot carry forward: Selected tasks require ${totalNewHours} hrs, but only ${availablePlanningHoursForNew} planning hours are available for ${activeEmployeeData.employee}.`,
        'Capacity Exceeded'
      );
      return;
    }

    const currentStagedDescSet = new Set(
      (activeEmployeeData?.tasks || []).map((t) => (t.description || '').trim().toLowerCase())
    );

    const newStagedList = [];
    tasksToImport.forEach((t) => {
      const lowerDesc = t.description.toLowerCase();
      if (!currentStagedDescSet.has(lowerDesc)) {
        currentStagedDescSet.add(lowerDesc);
        newStagedList.push({
          id: `staged-cf-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          taskType: t.taskType || 'Project',
          priority: t.priority || 'Medium',
          estimatedHours: Number(t.estimatedHours) || 8,
          description: t.description,
          forwardToAll: false,
          isCarryForward: true,
        });
      }
    });

    if (newStagedList.length === 0) {
      showNotice('Selected tasks already exist in the staged task list.', 'Carry Forward');
      return;
    }

    setActiveEmployeeData((prev) => ({
      ...prev,
      tasks: [...(prev.tasks || []), ...newStagedList],
    }));

    setSelectedCarryForwardIds([]);
  };

  // Toggle Common Leave Date for ALL Employees in this Sprint
  const handleAutoAdjustSavedEmployee = (empEntry) => {
    const tasks = empEntry.tasks || [];
    if (tasks.length === 0) return;
    const targetPlanHrs = Math.max(0, Number(empEntry.planningHours) || 0);
    const currentTotal = tasks.reduce((sum, t) => {
      const k = String(t.rawId || t.id);
      return sum + (Number(adjustedTaskHours[k] ?? t.estimatedHours ?? t.estimated_hours) || 0);
    }, 0);

    setAdjustedTaskHours((prev) => {
      const next = { ...prev };
      if (currentTotal <= 0) return next;
      let remaining = targetPlanHrs;
      tasks.forEach((t, idx) => {
        const k = String(t.rawId || t.id);
        const cur = Number(prev[k] ?? t.estimatedHours ?? t.estimated_hours) || 0;
        if (idx === tasks.length - 1) {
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

  const handleSaveAdjustedHoursForEmployee = async (empEntry) => {
    if (!empEntry || isSavingAdjustedHours) return;
    setIsSavingAdjustedHours(true);
    try {
      const taskUpdates = (empEntry.tasks || [])
        .filter((t) => Boolean(t.rawId || t.id))
        .map((t) => {
          const targetId = t.rawId || t.id;
          const k = String(targetId);
          const nextEst =
            adjustedTaskHours[k] !== undefined && adjustedTaskHours[k] !== '' && !isNaN(Number(adjustedTaskHours[k]))
              ? Number(adjustedTaskHours[k])
              : Number(t.estimatedHours ?? t.estimated_hours ?? 0);
          return { taskId: targetId, estimatedHours: nextEst };
        });

      let bulkMap = {};
      if (taskUpdates.length > 0) {
        try {
          const updatedList = await taskService.applyCommonLeaveBulk({ taskUpdates });
          updatedList.forEach((u) => {
            const k = String(u.rawId || u.id).replace(/^sprint-/i, '');
            bulkMap[k] = u;
          });
        } catch {
          // fallback below if bulk endpoint unavailable
        }
      }

      const updatedTasks = await Promise.all(
        (empEntry.tasks || []).map(async (t) => {
          const targetId = t.rawId || t.id;
          const k = String(targetId);
          const nextEst =
            adjustedTaskHours[k] !== undefined && adjustedTaskHours[k] !== '' && !isNaN(Number(adjustedTaskHours[k]))
              ? Number(adjustedTaskHours[k])
              : Number(t.estimatedHours ?? t.estimated_hours ?? 0);

          if (!targetId) {
            return { ...t, estimatedHours: nextEst, estimated_hours: nextEst };
          }
          const cleanKey = String(targetId).replace(/^sprint-/i, '');
          let updated = bulkMap[cleanKey] || null;
          if (!updated) {
            const payload = {
              ...t,
              estimatedHours: nextEst,
              estimated_hours: nextEst,
            };
            updated = taskService.updateSprintPlan && /^(sprint-)?\d+$/i.test(String(targetId || '').trim())
              ? await taskService.updateSprintPlan(targetId, payload)
              : await taskService.updateTask(targetId, payload);
          }
          const merged = {
            ...t,
            ...updated,
            estimatedHours: nextEst,
            estimated_hours: nextEst,
          };
          dispatch(updateSprintTask(merged));
          dispatch(updateTask(merged));
          return merged;
        })
      );

      setSavedEmployees((prev) =>
        prev.map((e) => (e.id === empEntry.id ? { ...e, tasks: updatedTasks } : e))
      );

      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
      } catch {}
    } catch (error) {
      console.error('Failed to save adjusted estimated hours:', error);
      showNotice(error?.message || 'Failed to save adjusted hours.', 'Save Error', 'danger');
    } finally {
      setIsSavingAdjustedHours(false);
    }
  };

  const handleToggleCommonLeaveDate = async (dateStr) => {
    if (isApplyingCommonLeave) return;
    const isRemoving = commonLeaveDates.includes(dateStr);
    const nextCommon = isRemoving
      ? commonLeaveDates.filter((d) => d !== dateStr)
      : [...commonLeaveDates, dateStr];

    setCommonLeaveDates(nextCommon);

    setActiveEmployeeData((prev) => {
      const currentDates = prev.leaveDates || [];
      const nextDates = isRemoving
        ? currentDates.filter((d) => d !== dateStr)
        : currentDates.includes(dateStr)
        ? currentDates
        : [...currentDates, dateStr];
      return { ...prev, leaveDates: nextDates };
    });

    if (savedEmployees.length === 0) return;

    setIsApplyingCommonLeave(true);
    try {
      const bulkTaskUpdates = [];
      savedEmployees.forEach((empEntry) => {
        const prevDates = Array.isArray(empEntry.leaveDates) ? empEntry.leaveDates : [];
        const nextDates = isRemoving
          ? prevDates.filter((d) => d !== dateStr)
          : prevDates.includes(dateStr)
          ? prevDates
          : [...prevDates, dateStr];
        (empEntry.tasks || []).forEach((t) => {
          const targetId = t.rawId || t.id;
          if (targetId) {
            bulkTaskUpdates.push({ taskId: targetId, leaveDates: nextDates });
          }
        });
      });

      let bulkMap = {};
      if (bulkTaskUpdates.length > 0) {
        try {
          const updatedList = await taskService.applyCommonLeaveBulk({ taskUpdates: bulkTaskUpdates });
          updatedList.forEach((u) => {
            const k = String(u.rawId || u.id).replace(/^sprint-/i, '');
            bulkMap[k] = u;
          });
        } catch {
          // fallback below
        }
      }

      const updatedSaved = await Promise.all(
        savedEmployees.map(async (empEntry) => {
          const prevDates = Array.isArray(empEntry.leaveDates) ? empEntry.leaveDates : [];
          const nextDates = isRemoving
            ? prevDates.filter((d) => d !== dateStr)
            : prevDates.includes(dateStr)
            ? prevDates
            : [...prevDates, dateStr];
          const nextLeaveHours = nextDates.length * 8;
          const totalHrs = Number(empEntry.totalHours) || baseCapacityHours;
          const nextPlanningHours = Math.max(0, totalHrs - nextLeaveHours);

          const updatedTasks = await Promise.all(
            (empEntry.tasks || []).map(async (t) => {
              const targetId = t.rawId || t.id;
              if (!targetId) {
                return { ...t, leaveDates: nextDates, leaveHours: nextLeaveHours };
              }
              const cleanKey = String(targetId).replace(/^sprint-/i, '');
              let updated = bulkMap[cleanKey] || null;
              if (!updated) {
                const payload = {
                  ...t,
                  leaveDates: nextDates,
                  leave_dates: nextDates,
                  leaveHours: nextLeaveHours,
                  leave_hours: nextLeaveHours,
                  totalHours: totalHrs,
                  total_hours: totalHrs,
                };
                updated = taskService.updateSprintPlan && /^(sprint-)?\d+$/i.test(String(targetId || '').trim())
                  ? await taskService.updateSprintPlan(targetId, payload)
                  : await taskService.updateTask(targetId, payload);
              }
              const merged = {
                ...t,
                ...updated,
                leaveDates: nextDates,
                leaveHours: nextLeaveHours,
                totalHours: totalHrs,
              };
              dispatch(updateSprintTask(merged));
              dispatch(updateTask(merged));
              return merged;
            })
          );

          return {
            ...empEntry,
            leaveDates: nextDates,
            leaveHours: nextLeaveHours,
            planningHours: nextPlanningHours,
            tasks: updatedTasks,
          };
        })
      );

      setSavedEmployees(updatedSaved);
      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
      } catch {}
    } catch (error) {
      console.error('Failed to apply common leave to saved employees:', error);
      showNotice(error?.message || 'Failed to update common leave for saved employees.', 'Common Leave Error', 'danger');
    } finally {
      setIsApplyingCommonLeave(false);
    }
  };

  // Toggle Leave Date for Active Employee
  const handleToggleLeaveDate = (dateStr) => {
    setActiveEmployeeData((prev) => {
      const exists = prev.leaveDates.includes(dateStr);
      if (exists) {
        return {
          ...prev,
          leaveDates: prev.leaveDates.filter((d) => d !== dateStr),
        };
      }
      // Cannot add holiday when planning hours reaches 0
      if (activePlanningHours <= 0) {
        showNotice('Cannot add holiday / leave day: Planning hours has already reached 0.', 'Leave Limit');
        return prev;
      }
      // Only allow adding leave if planning hours can accommodate
      const newLeaveHours = (prev.leaveDates.length + 1) * 8;
      const newPlanning = Math.max(0, baseCapacityHours - newLeaveHours);
      const curStaged = prev.tasks.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0);
      if (newPlanning < curStaged) {
        showNotice('Cannot add holiday / leave day: The total estimated hours of staged tasks exceeds the resulting planning hours.', 'Leave Limit');
        return prev;
      }
      return {
        ...prev,
        leaveDates: [...prev.leaveDates, dateStr],
      };
    });
  };

  // Change Active Employee Name
  const handleSelectEmployeeName = (empName) => {
    setActiveEmployeeData((prev) => ({
      ...prev,
      employee: empName,
    }));
  };

  // Add Task in Active Employee's list
  const handleAddOrUpdateTopic = () => {
    if (!activeEmployeeData?.employee) {
      showNotice('Please select an assigned employee first.', 'Employee Required');
      return;
    }
    if (!currentTopic.description.trim()) {
      showNotice('Please enter a description / specific topic.', 'Description Required');
      return;
    }
    const est = Number(currentTopic.estimatedHours);
    if (!est || est <= 0) {
      showNotice('Please enter valid estimated hours greater than 0.', 'Invalid Hours');
      return;
    }

    if (isPlanningHoursReached) {
      showNotice('This employee has already reached their planning capacity hours.', 'Capacity Reached');
      return;
    }
    if (est > availablePlanningHoursForNew) {
      showNotice(`Estimated hours (${est} hrs) exceed remaining planning hours (${availablePlanningHoursForNew} hrs).`, 'Capacity Exceeded');
      return;
    }

    const resolvedTaskType = sanitizeTaskType(currentTopic.taskType || 'Project', currentTopic.description);
    const resolvedPriority = currentTopic.priority || 'Medium';

    const newTask = {
      id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      taskType: resolvedTaskType,
      priority: resolvedPriority,
      estimatedHours: est,
      description: currentTopic.description.trim(),
      forwardToAll: savedEmployees.length === 0 ? Boolean(currentTopic.forwardToAll) : false,
    };

    setActiveEmployeeData((prev) => ({
      ...prev,
      tasks: [...(prev.tasks || []), newTask],
    }));

    // Reset current topic form
    setCurrentTopic({
      taskType: '',
      priority: '',
      estimatedHours: '',
      description: '',
      forwardToAll: false,
      editingTaskId: null,
    });
  };

  // Open Edit Popup Modal for a staged (not-yet-saved) task
  const handleEditStagedTask = (task) => {
    const otherStagedHours = activeStagedHours - (Number(task.estimatedHours) || 0);
    setEditingModalTask({
      mode: 'staged',
      employeeName: activeEmployeeData.employee,
      planningHours: activePlanningHours,
      otherTasksHours: otherStagedHours,
      taskId: task.id,
      taskType: task.taskType || 'Project',
      priority: task.priority || 'Medium',
      estimatedHours: String(task.estimatedHours || ''),
      description: task.description || '',
      forwardToAll: Boolean(task.forwardToAll),
      canForwardToAll: savedEmployees.length === 0,
    });
  };

  const handleDeleteStagedTask = (taskId) => {
    setActiveEmployeeData((prev) => ({
      ...prev,
      tasks: (prev.tasks || []).filter((t) => t.id !== taskId),
    }));
  };

  // Save Current Person's Tasks to Backend & Show Below on Same Page
  const handleSaveCurrentPerson = async () => {
    if (!activeEmployeeData?.employee) {
      showNotice('Please select an assigned employee first.', 'Employee Required');
      return;
    }
    if (!activeEmployeeData?.tasks || activeEmployeeData.tasks.length === 0) {
      showNotice(`Please add at least one task for ${activeEmployeeData.employee} before saving.`, 'Tasks Required');
      return;
    }

    setIsSavingPerson(true);
    try {
      const creatorRole = user?.role || 'SUPER_ADMIN';
      const creatorName = user?.name || (creatorRole === 'EMPLOYEE' ? 'Employee' : 'Admin');
      const assignedEmployee = activeEmployeeData.employee;
      const leaveDates = activeEmployeeData.leaveDates || [];
      const leaveHours = leaveDates.length * 8;
      const totalHours = baseCapacityHours;
      const planningHours = Math.max(0, totalHours - leaveHours);

      const payloads = activeEmployeeData.tasks.map((t, taskIdx) => ({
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
        due_date: sprintClosingDate,
        dueDate: sprintClosingDate,
        leaveDates: leaveDates,
        leave_dates: leaveDates,
        leaveHours: leaveHours,
        leave_hours: leaveHours,
        totalHours: totalHours,
        total_hours: totalHours,
        title: t.description.trim(),
        task_title: t.description.trim(),
        description: t.description.trim(),
        task_description: t.description.trim(),
        taskType: sanitizeTaskType(t.taskType, t.description),
        task_type: sanitizeTaskType(t.taskType, t.description),
        priority: t.priority || 'Medium',
        estimatedHours: Number(t.estimatedHours) || 0,
        estimated_hours: Number(t.estimatedHours) || 0,
        taskOrder: taskIdx + 1,
        topicIndex: taskIdx + 1,
        is_sprint_task: true,
        isSprintTask: true,
        status: 'todo',
        task_status: 'To Do / Backlog',
        creator_role: creatorRole,
        creator_name: creatorName,
        department: selectedDepartment || null,
        week: sprintWeek,
        month: sprintMonth,
      }));

      const createdResults = await taskService.bulkCreateSprintPlans(payloads);
      const createdTasksList = createdResults.map((created, taskIdx) => {
        const t = activeEmployeeData.tasks[taskIdx] || {};
        const finalCreated = {
          ...created,
          taskOrder: taskIdx + 1,
          topicIndex: taskIdx + 1,
          description: (t.description || created?.description || '').trim(),
          taskType: sanitizeTaskType(t.taskType || created?.taskType, t.description || created?.description),
          priority: t.priority || created?.priority || 'Medium',
          estimatedHours: Number(t.estimatedHours ?? created?.estimatedHours) || 0,
          leaveDates,
          leaveHours,
          totalHours,
          department: selectedDepartment || created?.department || '',
          employee: assignedEmployee,
        };
        dispatch(addTask(finalCreated));
        dispatch(addSprintTask(finalCreated));
        return finalCreated;
      });

      // Capture forwarded tasks template if this is the first saved employee
      let nextForwardedTemplate = forwardedTasksTemplate;
      if (savedEmployees.length === 0) {
        nextForwardedTemplate = activeEmployeeData.tasks
          .filter((t) => t.forwardToAll)
          .map((t) => ({
            taskType: t.taskType,
            priority: t.priority,
            estimatedHours: t.estimatedHours,
            description: t.description,
          }));
        setForwardedTasksTemplate(nextForwardedTemplate);
      }

      // Add saved employee to the bottom table on the same page
      setSavedEmployees((prev) => [
        ...prev,
        {
          id: `saved-emp-${Date.now()}`,
          employee: assignedEmployee,
          leaveDates,
          leaveHours,
          totalHours,
          planningHours,
          tasks: createdTasksList,
        },
      ]);

      // Ensure this sprint key is not marked closed in localStorage from a previous run
      try {
        const currentKey = `${sprintDuration}__${String(sprintStartDate || '').slice(0, 10)}`;
        const rawClosed = localStorage.getItem('mpx_closed_sprints');
        if (rawClosed) {
          const parsedClosed = JSON.parse(rawClosed);
          if (Array.isArray(parsedClosed)) {
            const filteredClosed = parsedClosed.filter(
              (k) => k !== currentKey && k !== sprintDuration
            );
            localStorage.setItem('mpx_closed_sprints', JSON.stringify(filteredClosed));
          }
        }
      } catch {}

      // Notify other views
      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
      } catch {}

      // Reset Active Employee Form for the next person (pre-filling forwarded tasks if any)
      const prefilledForwarded = nextForwardedTemplate.map((t) => ({
        id: `forwarded-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        taskType: t.taskType,
        priority: t.priority,
        estimatedHours: t.estimatedHours,
        description: t.description,
        forwardToAll: false,
        isForwardedFromTeam: true,
      }));

      setActiveEmployeeData({
        id: `emp-${Date.now()}`,
        employee: '',
        leaveDates: [...commonLeaveDates],
        tasks: prefilledForwarded,
      });
      setCurrentTopic({
        taskType: '',
        priority: '',
        estimatedHours: '',
        description: '',
        forwardToAll: false,
        editingTaskId: null,
      });
    } catch (error) {
      console.error('Failed to save sprint tasks for employee:', error);
      showNotice(error.message || 'Failed to save sprint tasks. Please try again.', 'Save Error', 'danger');
    } finally {
      setIsSavingPerson(false);
    }
  };

  // Open Edit Popup Modal for a saved task in the bottom table
  const handleOpenEditSavedTask = (empEntry, task) => {
    const empTotalHours = (empEntry.tasks || []).reduce(
      (sum, t) => sum + (Number(t.estimatedHours) || 0),
      0
    );
    const otherTasksHours = empTotalHours - (Number(task.estimatedHours) || 0);
    const taskId = task.rawId || task.id;
    setEditingModalTask({
      mode: 'saved',
      empEntryId: empEntry.id,
      employeeName: empEntry.employee,
      planningHours: empEntry.planningHours,
      otherTasksHours,
      taskId,
      rawTask: task,
      taskType: task.taskType || task.task_type || 'Project',
      priority: task.priority || 'Medium',
      estimatedHours: String(task.estimatedHours ?? task.estimated_hours ?? ''),
      description: task.description || task.title || task.task_description || '',
      forwardToAll: false,
      canForwardToAll: false,
    });
  };

  // Save changes from the Edit Popup Modal
  const handleSaveModalTask = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingModalTask) return;

    const desc = String(editingModalTask.description || '').trim();
    if (!desc) {
      showNotice('Please enter a description / specific topic.', 'Description Required');
      return;
    }
    const est = Number(editingModalTask.estimatedHours);
    if (!est || est <= 0) {
      showNotice('Please enter valid estimated hours greater than 0.', 'Invalid Hours');
      return;
    }

    const maxAllowed = Math.max(0, editingModalTask.planningHours - editingModalTask.otherTasksHours);
    if (est > maxAllowed) {
      showNotice(`Estimated hours (${est} hrs) exceed available planning hours (${maxAllowed} hrs).`, 'Capacity Exceeded');
      return;
    }

    const resolvedTaskType = sanitizeTaskType(editingModalTask.taskType || 'Project', desc);
    const resolvedPriority = editingModalTask.priority || 'Medium';

    if (editingModalTask.mode === 'staged') {
      setActiveEmployeeData((prev) => ({
        ...prev,
        tasks: (prev.tasks || []).map((t) =>
          t.id === editingModalTask.taskId
            ? {
                ...t,
                taskType: resolvedTaskType,
                priority: resolvedPriority,
                estimatedHours: est,
                description: desc,
                forwardToAll: editingModalTask.canForwardToAll
                  ? Boolean(editingModalTask.forwardToAll)
                  : t.forwardToAll,
              }
            : t
        ),
      }));
      setEditingModalTask(null);
      return;
    }

    // Mode: 'saved' -> update backend & Redux & savedEmployees state
    setIsUpdatingModalTask(true);
    try {
      const targetId = editingModalTask.taskId;
      const updatePayload = {
        title: desc,
        task_title: desc,
        description: desc,
        task_description: desc,
        taskType: resolvedTaskType,
        task_type: resolvedTaskType,
        priority: resolvedPriority,
        estimatedHours: est,
        estimated_hours: est,
      };
      const updatedRes = await taskService.updateTask(targetId, updatePayload);
      const mergedTask = {
        ...editingModalTask.rawTask,
        ...(updatedRes || {}),
        id: editingModalTask.rawTask?.id || targetId,
        rawId: editingModalTask.rawTask?.rawId || targetId,
        title: desc,
        description: desc,
        taskType: resolvedTaskType,
        priority: resolvedPriority,
        estimatedHours: est,
      };

      dispatch(updateTask(mergedTask));

      setSavedEmployees((prev) =>
        prev.map((emp) => {
          if (emp.id !== editingModalTask.empEntryId) return emp;
          return {
            ...emp,
            tasks: emp.tasks.map((t) =>
              (t.rawId || t.id) === targetId ? mergedTask : t
            ),
          };
        })
      );

      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
      } catch {}

      setEditingModalTask(null);
    } catch (error) {
      console.error('Failed to update sprint task:', error);
      showNotice(error.message || 'Failed to update task. Please try again.', 'Update Error', 'danger');
    } finally {
      setIsUpdatingModalTask(false);
    }
  };

  // Delete a saved task from the bottom table
  const handleDeleteSavedTask = (empEntryId, task) => {
    const targetId = task.rawId || task.id;
    setDialogConfig({
      title: 'Delete Task',
      message: `Are you sure you want to delete task "${task.description || task.title}"?`,
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
      showCancel: true,
      variant: 'danger',
      onConfirm: async () => {
        setDialogConfig(null); 
        try {
          await taskService.deleteTask(targetId, task);
          dispatch(deleteTask(targetId));

          setSavedEmployees((prev) =>
            prev
              .map((emp) => {
                if (emp.id !== empEntryId) return emp;
                return {
                  ...emp,
                  tasks: emp.tasks.filter((t) => (t.rawId || t.id) !== targetId),
                };
              })
              .filter((emp) => emp.tasks.length > 0)
          );

          try {
            window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
            localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
          } catch {}
        } catch (error) {
          console.error('Failed to delete saved sprint task:', error);
          showNotice(error.message || 'Failed to delete task. Please try again.', 'Delete Error', 'danger');
        }
      },
    });
  };

  // Finish and return to Sprint Matrix
  const proceedFinishAndBack = async () => {
    try {
      const freshTasks = await taskService.getTasks({}, { forceRefresh: true });
      if (Array.isArray(freshTasks) && freshTasks.length > 0) {
        dispatch(setTasks(freshTasks));
      }
    } catch (err) {
      console.warn('Failed refreshing fresh tasks from backend:', err);
    }

    if (onSuccess) {
      onSuccess();
    }
  };

  const handleFinishAndBack = async () => {
    if (activeEmployeeData?.employee && activeEmployeeData?.tasks?.length > 0) {
      setDialogConfig({
        title: 'Unsaved Tasks',
        message: `${activeEmployeeData.employee} has ${activeEmployeeData.tasks.length} unsaved task(s). Leave without saving them?`,
        confirmText: 'Leave Without Saving',
        cancelText: 'Stay',
        showCancel: true,
        variant: 'warning',
        onConfirm: async () => {
          setDialogConfig(null);
          await proceedFinishAndBack();
        },
      });
      return;
    }

    await proceedFinishAndBack();
  };

  // Grand totals across all saved employees
  const grandTotalEmployees = savedEmployees.length;
  const grandTotalTasks = savedEmployees.reduce((sum, e) => sum + e.tasks.length, 0);
  const grandTotalHours = savedEmployees.reduce(
    (sum, e) => sum + e.tasks.reduce((s, t) => s + (Number(t.estimatedHours) || 0), 0),
    0
  );

  // Step 1: Select Department / Role Gate before opening Add Sprint Plan
  if (!selectedDepartment) {
    return (
      <div className="w-full space-y-5 pb-10 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                title="Back"
                className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Select Department for Sprint Plan
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={departmentSearch}
                onChange={(e) => setDepartmentSearch(e.target.value)}
                placeholder="Search department..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-primary-500"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {departmentCardsList.map((dept) => (
            <button
              key={dept.name}
              type="button"
              onClick={() => setSelectedDepartment(dept.name)}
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
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary-600 dark:group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSelectManualDepartment}
          className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1">
            <Input
              label="Or Enter Manual Department"
              value={manualDepartment}
              onChange={(e) => setManualDepartment(e.target.value)}
              placeholder="e.g. Mobile App Development, DevOps, Testing"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!manualDepartment.trim()}
            icon={ArrowRight}
          >
            Continue
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-10 animate-fade-in">
      {/* 1. Page Title + Selected Department */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Add Sprint Plan
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-cyan-300 border border-primary-200 dark:border-primary-800 text-xs font-bold">
            <Building2 className="w-3.5 h-3.5" />
            {selectedDepartment}
          </span>
        </div>
        {savedEmployees.length === 0 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={() => setSelectedDepartment('')}
          >
            Change Department
          </Button>
        )}
      </div>

      {/* 2. Global Sprint Parameters Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 space-y-4">
        <div className="pb-1">
          <h2 className="text-sm font-medium uppercase tracking-wider text-slate-900 dark:text-slate-100">
            1. Sprint Duration & Start Date
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Sprint Duration"
            value={sprintDuration}
            disabled={savedEmployees.length > 0}
            onChange={(e) => setSprintDuration(e.target.value)}
            options={SPRINT_DURATION_OPTIONS}
            required
          />

          <Input
            label="Sprint Starting Date (Monday)"
            type="date"
            min={todayStr}
            value={sprintStartDate}
            disabled={savedEmployees.length > 0}
            error={startDateError}
            onChange={(e) => {
              const val = e.target.value;
              if (!val) {
                setSprintStartDate('');
                setStartDateError('');
                return;
              }
              if (val < todayStr) {
                setStartDateError('Past dates are not allowed. Please select today or a future date.');
                return;
              }
              setStartDateError('');
              const snapped = snapToMonday(val);
              setSprintStartDate(snapped < todayStr ? val : snapped);
            }}
            required
          />

          <div className="flex flex-col justify-end">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                Capacity Per Employee
              </span>
              <span className="text-sm font-black text-slate-800 dark:text-slate-200">
                {baseCapacityHours} hrs
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Active Employee Configuration Box */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 space-y-6">
        {/* Header of Active Employee */}
        <div className="pb-2 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="w-full sm:max-w-xs">
            <Select
              label="Assigned Employee"
              value={activeEmployeeData.employee}
              onChange={(e) => handleSelectEmployeeName(e.target.value)}
              placeholder="Select an employee..."
              options={availableEmployeeOptions}
              required
            />
          </div>

          <div className="self-start sm:self-end flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <Users className="w-3.5 h-3.5" />
              Person #{savedEmployees.length + 1}
            </span>
          </div>
        </div>

        {/* CARRY FORWARD TASKS FROM LATEST CLOSED SPRINT */}
        {activeEmployeeData.employee && availableCarryForwardTasks.length > 0 && (
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-indigo-950 dark:text-indigo-200 font-extrabold text-xs uppercase tracking-wider">
                  <RotateCcw className="w-4 h-4 text-indigo-600 dark:text-indigo-400 stroke-[2.5]" />
                  <span>Carry Forward Tasks</span>
                </div>
                {activeCarryForwardSprint && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    Latest Closed Sprint: {activeCarryForwardSprint.sprintName} ({formatDateDMY(activeCarryForwardSprint.sprintStartDate)} - {formatDateDMY(activeCarryForwardSprint.sprintClosingDate)})
                  </span>
                )}
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  ({availableCarryForwardTasks.length} task{availableCarryForwardTasks.length === 1 ? '' : 's'} available)
                </span>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleToggleSelectAllCarryForward}
                  disabled={selectableCarryForwardTasks.length === 0}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isAllCarryForwardSelected ? 'Deselect All' : `Select All (${selectableCarryForwardTasks.length})`}
                </button>
                <Button
                  type="button"
                  variant="primary"
                  size="xs"
                  icon={RotateCcw}
                  disabled={selectedCarryForwardIds.length === 0 || isPlanningHoursReached}
                  onClick={handleConfirmCarryForward}
                  className="bg-indigo-600 hover:bg-indigo-500 font-bold"
                >
                  Carry Forward Selected ({selectedCarryForwardIds.length})
                </Button>
              </div>
            </div>

            {/* Carry Forward Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 max-h-56 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-100/90 dark:bg-slate-800/90 text-[10px] uppercase tracking-wider font-extrabold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2 px-2.5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isAllCarryForwardSelected}
                        onChange={handleToggleSelectAllCarryForward}
                        disabled={selectableCarryForwardTasks.length === 0}
                        aria-label="Select all carry forward tasks"
                        className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
                      />
                    </th>
                    <th className="py-2 px-3 min-w-[120px]">Task Type</th>
                    <th className="py-2 px-3 min-w-[200px]">Description [Specific Topic]</th>
                    <th className="py-2 px-2 w-20 text-center">Priority</th>
                    <th className="py-2 px-2 w-20 text-center">Est. Hrs</th>
                    <th className="py-2 px-3 w-28 text-center">Prev. Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                  {availableCarryForwardTasks.map((t) => {
                    const isSelected = selectedCarryForwardIds.includes(t.id);
                    const isAlready = t.isAlreadyAdded;

                    return (
                      <tr
                        key={t.id}
                        onClick={() => !isAlready && handleToggleCarryForwardTask(t.id, isAlready)}
                        className={`transition-colors ${
                          isAlready
                            ? 'bg-slate-50/60 dark:bg-slate-800/30 text-slate-400 cursor-not-allowed opacity-75'
                            : isSelected
                            ? 'bg-indigo-50/80 dark:bg-indigo-950/40 cursor-pointer font-medium'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer'
                        }`}
                      >
                        <td className="py-2 px-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={isAlready}
                            onChange={() => handleToggleCarryForwardTask(t.id, isAlready)}
                            aria-label={`Select task ${t.description}`}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
                          />
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-700 dark:text-slate-300">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                            {t.taskType}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-800 dark:text-slate-100 font-medium">
                          <div className="line-clamp-2" title={t.description}>
                            {t.description}
                          </div>
                          {isAlready && (
                            <span className="inline-block mt-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                              Already added to sprint
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              t.priority === 'High'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                                : t.priority === 'Low'
                                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                            }`}
                          >
                            {t.priority}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-slate-700 dark:text-slate-300">
                          {t.estimatedHours}h
                        </td>
                        <td className="py-2 px-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              String(t.status).toLowerCase().includes('completed') || String(t.status).toLowerCase().includes('delivered')
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                : String(t.status).toLowerCase().includes('progress')
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Common Leave (Applies to All Employees in Sprint) */}
        <div className="py-2 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Common Leave / Holiday (Applies to All Employees)
              </label>
            </div>
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-800 shrink-0 self-start sm:self-auto">
              {isApplyingCommonLeave
                ? 'Applying...'
                : `Common Leave: ${commonLeaveDates.length} day(s) (${commonLeaveDates.length * 8} hrs)`}
            </span>
          </div>

          <div className="space-y-2.5">
            {workdaysByWeek.map((weekDays, weekIdx) => (
              <div key={`common-week-${weekIdx}`} className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Week {weekIdx + 1} (Monday - Friday)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {weekDays.map((dateStr) => {
                    const isCommonSelected = commonLeaveDates.includes(dateStr);
                    const holidayInfo = holidaysInSprint.find((h) => h.date === dateStr);
                    const dObj = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
                    const dayName = !isNaN(dObj.getTime())
                      ? dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short' })
                      : 'DAY';
                    const monthDay = !isNaN(dObj.getTime())
                      ? `${String(dObj.getDate()).padStart(2, '0')} ${dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short' })}`
                      : dateStr;

                    return (
                      <button
                        key={`common-${dateStr}`}
                        type="button"
                        disabled={isApplyingCommonLeave}
                        onClick={() => handleToggleCommonLeaveDate(dateStr)}
                        className={`px-2 py-2 rounded-lg border text-center transition-all relative cursor-pointer ${
                          isCommonSelected
                            ? 'bg-amber-600 text-white border-amber-600 shadow-sm font-bold'
                            : holidayInfo
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 hover:border-amber-500'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-[10px] uppercase tracking-wider block opacity-80 font-bold">
                          {dayName}
                        </span>
                        <span className="text-xs font-extrabold block mt-0.5">{monthDay}</span>
                        {holidayInfo && (
                          <span
                            className={`text-[9px] font-black truncate block mt-0.5 max-w-[80px] mx-auto ${
                              isCommonSelected ? 'text-amber-100' : 'text-amber-700 dark:text-amber-400'
                            }`}
                            title={holidayInfo.name}
                          >
                            {holidayInfo.name}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Leave Days & Holidays Picker */}
        <div className="py-2 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Select Leave Days & Holidays (Monday to Friday)
              </label>
            </div>
            <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 shrink-0 self-start sm:self-auto">
              Leave / Holiday: {activeEmployeeData.leaveDates.length} day(s) ({activeLeaveHours} hrs)
            </span>
          </div>

          <div className="space-y-2.5">
            {workdaysByWeek.map((weekDays, weekIdx) => (
              <div key={weekIdx} className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Week {weekIdx + 1} (Monday - Friday)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {weekDays.map((dateStr) => {
                    const isSelected = activeEmployeeData.leaveDates.includes(dateStr);
                    const holidayInfo = holidaysInSprint.find((h) => h.date === dateStr);
                    const dObj = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
                    const dayName = !isNaN(dObj.getTime())
                      ? dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short' })
                      : 'DAY';
                    const monthDay = !isNaN(dObj.getTime())
                      ? `${String(dObj.getDate()).padStart(2, '0')} ${dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short' })}`
                      : dateStr;

                    const canAddMoreLeave = activePlanningHours >= 8 && (activePlanningHours - 8 >= activeStagedHours);
                    const isLeaveDisabled = !isSelected && !canAddMoreLeave;

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        disabled={isLeaveDisabled}
                        onClick={() => handleToggleLeaveDate(dateStr)}
                        title={
                          isLeaveDisabled
                            ? activePlanningHours <= 0
                              ? 'Cannot add holiday: Planning hours has reached 0.'
                              : 'Cannot add holiday: Staged tasks exceed resulting planning hours.'
                            : undefined
                        }
                        className={`px-2 py-2 rounded-lg border text-center transition-all relative ${
                          isSelected
                            ? 'bg-rose-600 text-white border-rose-600 shadow-sm font-bold cursor-pointer'
                            : isLeaveDisabled
                            ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed'
                            : holidayInfo
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 hover:border-rose-300 cursor-pointer'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-300 cursor-pointer'
                        }`}
                      >
                        <span className="text-[10px] uppercase tracking-wider block opacity-80 font-bold">
                          {dayName}
                        </span>
                        <span className="text-xs font-extrabold block mt-0.5">{monthDay}</span>
                        {holidayInfo && (
                          <span
                            className={`text-[9px] font-black truncate block mt-0.5 max-w-[80px] mx-auto ${
                              isSelected ? 'text-rose-100' : 'text-amber-700 dark:text-amber-400'
                            }`}
                            title={holidayInfo.name}
                          >
                            {holidayInfo.name}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Capacity & Planning Metrics for Active Employee */}
        {Boolean(activeEmployeeData?.employee) && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-1 py-1">
            <div className="py-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-black dark:text-white block mb-1">
                Remaining Planning
              </span>
              <span className="text-base font-black text-black dark:text-white">
                {activeRemainingPlanning} hrs
              </span>
            </div>

            <div className="py-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-black dark:text-white block mb-1">
                Planning Hours
              </span>
              <span className="text-base font-black text-black dark:text-white">
                {activePlanningHours} hrs
              </span>
            </div>

            <div className="py-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-black dark:text-white block mb-1">
                Leave Hours
              </span>
              <span className="text-base font-black text-black dark:text-white">
                {activeLeaveHours} hrs{' '}
                <span className="text-xs font-semibold text-black dark:text-white">
                  ({activeEmployeeData.leaveDates?.length || 0} {(activeEmployeeData.leaveDates?.length || 0) === 1 ? 'day' : 'days'})
                </span>
              </span>
            </div>

            <div className="py-1">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-black dark:text-white block mb-1">
                Total Hours
              </span>
              <span className="text-base font-black text-black dark:text-white">
                {baseCapacityHours} hrs
              </span>
            </div>
          </div>
        )}

        {/* TASK / TOPIC ENTRY FORM */}
        <div className="py-2 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Task / Topic Entry
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Task Type with searchable dropdown */}
            <div className="space-y-1 relative" ref={taskTypeDropdownRef}>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Task Type <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={currentTopic.taskType}
                  disabled={isPlanningHoursReached}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCurrentTopic((prev) => ({ ...prev, taskType: val }));
                    setTaskTypeSearch(val);
                    setIsTaskTypeDropdownOpen(true);
                  }}
                  onFocus={() => {
                    if (!isPlanningHoursReached) {
                      setTaskTypeSearch('');
                      setIsTaskTypeDropdownOpen(true);
                    }
                  }}
                  placeholder={isPlanningHoursReached ? 'Capacity reached' : 'e.g. Review & Testing'}
                  className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  disabled={isPlanningHoursReached}
                  onClick={() => {
                    if (!isPlanningHoursReached) {
                      setIsTaskTypeDropdownOpen((prev) => !prev);
                    }
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${isTaskTypeDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {!isPlanningHoursReached && isTaskTypeDropdownOpen && filteredTaskTypes.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl py-1 z-50 text-xs">
                  {filteredTaskTypes.map((type, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setCurrentTopic((prev) => ({ ...prev, taskType: type }));
                        setIsTaskTypeDropdownOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-between cursor-pointer"
                    >
                      <span>{type}</span>
                      {currentTopic.taskType === type && <Check className="w-3.5 h-3.5 text-primary-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Select
              label="Priority"
              placeholder="Select Priority"
              value={currentTopic.priority}
              disabled={isPlanningHoursReached}
              onChange={(e) => setCurrentTopic((prev) => ({ ...prev, priority: e.target.value }))}
              options={PRIORITY_OPTIONS}
            />

            <Input
              label="Estimated Hours"
              type="number"
              value={currentTopic.estimatedHours}
              disabled={isPlanningHoursReached}
              onChange={(e) => setCurrentTopic((prev) => ({ ...prev, estimatedHours: e.target.value }))}
              placeholder={
                isPlanningHoursReached
                  ? '0 hrs'
                  : availablePlanningHoursForNew > 0
                  ? `${availablePlanningHoursForNew} hrs max`
                  : 'e.g. 80 hrs'
              }
              min="1"
              required
            />
          </div>

          <Input
            label="Description [Specific Topic]"
            value={currentTopic.description}
            disabled={isPlanningHoursReached}
            onChange={(e) => setCurrentTopic((prev) => ({ ...prev, description: e.target.value }))}
            placeholder={
              isPlanningHoursReached
                ? 'Planning hours limit reached for this employee'
                : 'Enter specific topic or task description'
            }
            required
          />

          {/* FORWARD TO ALL EMPLOYEES: SHOWN ONLY FOR FIRST EMPLOYEE AFTER SELECTING EMPLOYEE NAME */}
          {savedEmployees.length === 0 && Boolean(activeEmployeeData?.employee) && (
            <div className={`p-3 rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/60 dark:bg-indigo-950/30 ${isPlanningHoursReached ? 'opacity-50 pointer-events-none' : ''}`}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentTopic.forwardToAll}
                  disabled={isPlanningHoursReached}
                  onChange={(e) =>
                    setCurrentTopic((prev) => ({ ...prev, forwardToAll: e.target.checked }))
                  }
                  className="w-4 h-4 text-indigo-600 rounded border-indigo-300 dark:border-indigo-700 focus:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
                />
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  Forward to All Employees
                </span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-end pt-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Plus}
              disabled={isPlanningHoursReached}
              onClick={handleAddOrUpdateTopic}
              title={isPlanningHoursReached ? 'Planning hours limit reached for this employee' : undefined}
            >
              Add Task / Topic
            </Button>
          </div>
        </div>

        {/* STAGED TASKS TABLE FOR ACTIVE EMPLOYEE */}
        {Boolean(activeEmployeeData?.employee) && activeEmployeeData.tasks.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Tasks for {activeEmployeeData.employee} ({activeEmployeeData.tasks.length})
              </h4>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Staged: {activeStagedHours} hrs
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3">Task Type</th>
                    <th className="py-2.5 px-3">Priority</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3 text-center">Hours</th>
                    <th className="py-2.5 px-3 text-center w-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeEmployeeData.tasks.map((task, idx) => (
                    <tr key={task.id || idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-200">
                        {task.taskType}
                      </td>
                      <td className="py-2 px-3">
                        <span
                          className={`text-[10px] font-extrabold ${
                            task.priority === 'High'
                              ? 'text-rose-700 dark:text-rose-300'
                              : task.priority === 'Low'
                              ? 'text-slate-600 dark:text-slate-400'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {task.priority || 'Medium'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-900 dark:text-slate-100 font-medium max-w-xs truncate">
                        {task.description}
                      </td>
                      <td className="py-2 px-3 text-center font-black text-slate-800 dark:text-slate-200">
                        {task.estimatedHours}h
                      </td>
                      <td className="py-2 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditStagedTask(task)}
                            className="p-1 rounded text-slate-400 hover:text-primary-600 transition-colors"
                            title="Edit task"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStagedTask(task.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors"
                            title="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Per-Person Save Button */}
            <div className="flex items-center justify-end pt-3">
              <Button
                type="button"
                variant="primary"
                size="md"
                icon={Check}
                onClick={handleSaveCurrentPerson}
                loading={isSavingPerson}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5"
              >
                Save {activeEmployeeData.employee}'s Tasks
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 5. ALL SAVED EMPLOYEES & TASKS TABLE ON THE SAME PAGE */}
      {savedEmployees.length > 0 && (
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Saved Sprint Plan Tasks ({grandTotalEmployees} {grandTotalEmployees === 1 ? 'Person' : 'People'})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {sprintDuration} &bull; {formatDateDMY(sprintStartDate)} to {formatDateDMY(sprintClosingDate)}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {grandTotalTasks} Tasks
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {grandTotalHours} Planned Hrs
              </span>
            </div>
          </div>

          {(() => {
            const overAllocatedSaved = savedEmployees
              .map((empEntry) => {
                const estTotal = (empEntry.tasks || []).reduce((s, t) => {
                  const k = String(t.rawId || t.id);
                  return s + (Number(adjustedTaskHours[k] ?? t.estimatedHours ?? t.estimated_hours) || 0);
                }, 0);
                return { empEntry, estTotal };
              })
              .filter(({ empEntry, estTotal }) => estTotal > empEntry.planningHours);

            const hasPendingEdits = savedEmployees.some((empEntry) =>
              (empEntry.tasks || []).some((t) => {
                const k = String(t.rawId || t.id);
                return (
                  adjustedTaskHours[k] !== undefined &&
                  Number(adjustedTaskHours[k]) !== Number(t.estimatedHours ?? t.estimated_hours ?? 0)
                );
              })
            );

            if (overAllocatedSaved.length === 0 && !hasPendingEdits) return null;

            const listToShow = overAllocatedSaved.length > 0
              ? overAllocatedSaved
              : savedEmployees
                  .map((empEntry) => ({
                    empEntry,
                    estTotal: (empEntry.tasks || []).reduce((s, t) => {
                      const k = String(t.rawId || t.id);
                      return s + (Number(adjustedTaskHours[k] ?? t.estimatedHours ?? t.estimated_hours) || 0);
                    }, 0),
                  }))
                  .filter(({ empEntry }) =>
                    (empEntry.tasks || []).some((t) => {
                      const k = String(t.rawId || t.id);
                      return (
                        adjustedTaskHours[k] !== undefined &&
                        Number(adjustedTaskHours[k]) !== Number(t.estimatedHours ?? t.estimated_hours ?? 0)
                      );
                    })
                  );

            return (
              <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    Adjust Estimated Hours (Exceeds Plan Hours After Common Leave)
                  </h4>
                  <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80">
                    Update task hours below or click Auto-Adjust, then click Save Hours.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {listToShow.map(({ empEntry, estTotal }) => (
                    <div
                      key={`saved-adjust-${empEntry.id}`}
                      className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900/50 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            {empEntry.employee}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              estTotal > empEntry.planningHours
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            }`}
                          >
                            Est: {estTotal}h / Plan: {empEntry.planningHours}h
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {estTotal > empEntry.planningHours && (
                            <button
                              type="button"
                              onClick={() => handleAutoAdjustSavedEmployee(empEntry)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-primary-600 hover:bg-primary-700 text-white transition-colors cursor-pointer"
                            >
                              Auto-Adjust to {empEntry.planningHours}h
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSavingAdjustedHours}
                            onClick={() => handleSaveAdjustedHoursForEmployee(empEntry)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isSavingAdjustedHours ? 'Saving...' : 'Save Hours'}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {(empEntry.tasks || []).map((t) => {
                          const k = String(t.rawId || t.id);
                          const val = adjustedTaskHours[k] ?? t.estimatedHours ?? t.estimated_hours ?? 0;
                          return (
                            <div key={`saved-adjust-task-${k}`} className="flex items-center justify-between gap-3 text-xs">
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
                                    setAdjustedTaskHours((prev) => ({ ...prev, [k]: v }));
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

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full border-collapse text-left text-xs min-w-[700px]">
              <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="border border-slate-200 dark:border-slate-700 py-2.5 px-3">Employee</th>
                  <th className="border border-slate-200 dark:border-slate-700 py-2.5 px-3">Task Type</th>
                  <th className="border border-slate-200 dark:border-slate-700 py-2.5 px-3">Description [Specific Topic]</th>
                  <th className="border border-slate-200 dark:border-slate-700 py-2.5 px-2.5 text-center">Priority</th>
                  <th className="border border-slate-200 dark:border-slate-700 py-2.5 px-2.5 text-center">Plan / Leave Hrs</th>
                  <th className="border border-slate-200 dark:border-slate-700 py-2.5 px-2.5 text-center">Est. Hrs</th>
                  <th className="border border-slate-200 dark:border-slate-700 py-2.5 px-2.5 text-center w-20">Actions</th>
                </tr>
              </thead>
              <tbody>
                {savedEmployees.map((empEntry) => {
                  const empEstTotal = (empEntry.tasks || []).reduce(
                    (s, t) => s + (Number(t.estimatedHours) || 0),
                    0
                  );
                  return (
                    <React.Fragment key={empEntry.id}>
                      {empEntry.tasks.map((task, tIdx) => (
                        <tr
                          key={task.rawId || task.id || `${empEntry.id}-${tIdx}`}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          {tIdx === 0 && (
                            <td
                              rowSpan={empEntry.tasks.length}
                              className="border border-slate-200 dark:border-slate-700 py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100 bg-slate-50/40 dark:bg-slate-800/30 align-middle whitespace-nowrap"
                            >
                              {empEntry.employee}
                            </td>
                          )}
                          <td className="border border-slate-200 dark:border-slate-700 py-2 px-3 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {task.taskType}
                          </td>
                          <td className="border border-slate-200 dark:border-slate-700 py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                            {task.description}
                          </td>
                          <td className="border border-slate-200 dark:border-slate-700 py-2 px-2.5 text-center">
                            <span
                              className={`text-[10px] font-extrabold ${
                                task.priority === 'High'
                                  ? 'text-rose-700 dark:text-rose-300'
                                  : task.priority === 'Low'
                                  ? 'text-slate-600 dark:text-slate-400'
                                  : 'text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {task.priority || 'Medium'}
                            </span>
                          </td>
                          {tIdx === 0 && (
                            <td
                              rowSpan={empEntry.tasks.length}
                              className="border border-slate-200 dark:border-slate-700 py-2 px-2.5 text-center font-mono align-middle bg-slate-50/30 dark:bg-slate-800/20"
                            >
                              <div className="font-bold text-primary-600 dark:text-cyan-400">
                                {empEntry.planningHours} hrs
                              </div>
                              <div className={`text-[10px] mt-0.5 ${empEstTotal > empEntry.planningHours ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-500'}`}>
                                Est: {empEstTotal}h &bull; Leave: {empEntry.leaveHours}h
                              </div>
                            </td>
                          )}
                          <td className="border border-slate-200 dark:border-slate-700 py-2 px-2.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                            {task.estimatedHours}h
                          </td>
                          <td className="border border-slate-200 dark:border-slate-700 py-2 px-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditSavedTask(empEntry, task)}
                                className="p-1 rounded text-slate-400 hover:text-primary-600 transition-colors cursor-pointer"
                                title="Edit task in popup"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSavedTask(empEntry.id, task)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                title="Delete task"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Action Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold">Saved Employees:</span>
              <span className="font-extrabold text-slate-700 dark:text-slate-200">
                {grandTotalEmployees}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold">Total Saved Tasks:</span>
              <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
                {grandTotalTasks}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold">Total Planned Hours:</span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                {grandTotalHours} hrs
              </span>
            </div>
          </div>

          {savedEmployees.length > 0 && (
            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                size="md"
                onClick={handleFinishAndBack}
                disabled={isSavingPerson}
                className="bg-primary-600 hover:bg-primary-700 text-white font-extrabold px-6"
              >
                Done
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 7. Edit Task Popup Modal */}
      <Modal
        isOpen={Boolean(editingModalTask)}
        onClose={() => {
          if (!isUpdatingModalTask) setEditingModalTask(null);
        }}
        title="Edit Sprint Task"
        subtitle={
          editingModalTask
            ? `${editingModalTask.employeeName} • Available: ${Math.max(
                0,
                editingModalTask.planningHours - editingModalTask.otherTasksHours
              )} hrs`
            : ''
        }
        maxWidth="max-w-lg"
      >
        {editingModalTask && (
          <form onSubmit={handleSaveModalTask} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Task Type"
                value={editingModalTask.taskType}
                onChange={(e) =>
                  setEditingModalTask((prev) => ({ ...prev, taskType: e.target.value }))
                }
                options={allTaskTypes.map((t) => ({ label: t, value: t }))}
                required
              />

              <Select
                label="Priority"
                value={editingModalTask.priority}
                onChange={(e) =>
                  setEditingModalTask((prev) => ({ ...prev, priority: e.target.value }))
                }
                options={PRIORITY_OPTIONS}
                required
              />
            </div>

            <Input
              label="Estimated Hours"
              type="number"
              min="1"
              value={editingModalTask.estimatedHours}
              onChange={(e) =>
                setEditingModalTask((prev) => ({ ...prev, estimatedHours: e.target.value }))
              }
              required
            />

            <Input
              label="Description [Specific Topic]"
              value={editingModalTask.description}
              onChange={(e) =>
                setEditingModalTask((prev) => ({ ...prev, description: e.target.value }))
              }
              required
            />

            {editingModalTask.mode === 'staged' && editingModalTask.canForwardToAll && (
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/60 dark:bg-indigo-950/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingModalTask.forwardToAll)}
                  onChange={(e) =>
                    setEditingModalTask((prev) => ({
                      ...prev,
                      forwardToAll: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-indigo-600 rounded border-indigo-300 dark:border-indigo-700 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  Forward to All Employees
                </span>
              </label>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setEditingModalTask(null)}
                disabled={isUpdatingModalTask}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                icon={Check}
                loading={isUpdatingModalTask}
              >
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(dialogConfig)}
        onClose={() => setDialogConfig(null)}
        onConfirm={dialogConfig?.onConfirm || (() => setDialogConfig(null))}
        title={dialogConfig?.title || 'Notice'}
        message={dialogConfig?.message || ''}
        confirmText={dialogConfig?.confirmText || 'OK'}
        cancelText={dialogConfig?.cancelText || 'Cancel'}
        showCancel={dialogConfig?.showCancel ?? false}
        variant={dialogConfig?.variant || 'warning'}
        isLoading={dialogConfig?.isLoading || false}
      />
    </div>
  );
};

export default AddSprintPlanView;

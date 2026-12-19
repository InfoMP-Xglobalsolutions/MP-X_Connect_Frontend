import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Modal from '../common/Modal';
import ConfirmDialog from '../common/ConfirmDialog';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { useDispatch, useSelector } from 'react-redux';
import { setEmployees } from '../../store/slices/employeeSlice';
import { employeeService } from '../../services/employeeService';
import {
  Plus,
  Trash2,
  Check,
  X,
  Edit2,
  AlertCircle,
  RotateCcw,
  Search,
  CheckSquare,
  Square,
  CheckCircle2,
  User,
  Filter,
  ArrowRightLeft,
  Layers,
  ChevronDown,
} from '@/icons/pageIcons';
import {
  getSprintStartDate,
  snapToMonday,
  calculateClosingFriday,
  getSprintWorkdaysList,
  formatDateAndDay,
  getSprintCapacityHours,
  canUserManageSprint,
  sanitizeTaskType,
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

const SPRINT_CLOSE_STATUS_OPTIONS = [
  { label: 'Completed', value: 'Completed' },
  { label: 'In Progress', value: 'In Progress' },
];

const STATUS_OPTIONS = [
  { label: 'Completed', value: 'Completed' },
  { label: 'In Progress', value: 'In Progress' },
];

const SPRINT_DURATION_OPTIONS = [
  { label: '1 Week', value: '1 Week' },
  { label: '2 Weeks', value: '2 Weeks' },
  { label: '1 Month', value: '1 Month' },
];

const EMPTY_FORM = {
  sprint: '',
  sprintStartDate: '',
  sprintClosingDate: '',
  dueDate: '',
  leaveDates: [],
  week: '',
  month: '',
  employee: '',
  reviewerName: '',
  totalHours: '',
  leaveHours: '0',
  status: '',
  actualHours: '',
  bugs: '',
  remarks: '',
  holidayRemarks: '',
};

const formatDateDMY = (dateStr) => {
  if (!dateStr) return '';
  const clean = String(dateStr).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  const d = new Date(clean);
  if (!isNaN(d.getTime())) {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }
  return clean;
};

const deriveWeekAndMonth = (startStr, closingStr, sprintDuration) => {
  if (!startStr) return { week: '', month: '' };
  const start = new Date(`${startStr.slice(0, 10)}T00:00:00`);
  if (isNaN(start.getTime())) return { week: '', month: '' };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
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
        const endWeekNum = end.getMonth() === start.getMonth()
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

const cleanRemarksValue = (val) => {
  if (!val) return '';
  const s = String(val).trim();
  if (s.toLowerCase() === 'added to sprint' || s === '-' || s.toLowerCase() === 'approved by reviewer upon moving to completed.') {
    return '';
  }
  return s;
};

const DEFAULT_CURRENT_TOPIC = {
  taskType: '',
  description: '',
  priority: '',
  estimatedHours: '',
};

export const SprintTaskModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  defaultEmployee = '',
  defaultSprint = '',
  presetSprintInfo = null,
  openCarryForwardDirectly = false,
  showCompletionFields = false,
  isClosing = false,
  tasks: propTasks = null,
}) => {
  const dispatch = useDispatch();
  const reduxEmployees = useSelector((state) => state.employees.employees);
  const reduxTasks = useSelector((state) => state.tasks.tasks);
  const sprintSliceTasks = useSelector((state) => state.sprints?.tasks);
  const { user: authHookUser } = useAuth();


  const tasks = useMemo(() => {
    if (Array.isArray(propTasks) && propTasks.length > 0) return propTasks;
    const list = [...(reduxTasks || [])];
    if (Array.isArray(sprintSliceTasks)) {
      sprintSliceTasks.forEach((st) => {
        if (!list.some((t) => (t.id && t.id === st.id) || (t._id && t._id === st._id))) {
          list.push(st);
        }
      });
    }
    return list;
  }, [propTasks, reduxTasks, sprintSliceTasks]);
  const reduxUser = useSelector((state) => state.auth?.user);
  const currentUser = authHookUser || reduxUser;
  const user = currentUser;

  const matchedEmp = useMemo(() => {
    if (!reduxEmployees || !currentUser) return null;
    const cEmail = String(currentUser.email || currentUser.username || '').toLowerCase().trim();
    const cId = String(currentUser.id || currentUser.empId || currentUser.employee_id || '').toLowerCase().trim();
    return reduxEmployees.find((e) => {
      const eEmail = String(e.email || '').toLowerCase().trim();
      const eId = String(e.id || e.empId || e.employee_id || '').toLowerCase().trim();
      return (cEmail && eEmail === cEmail) || (cId && eId === cId);
    });
  }, [reduxEmployees, currentUser]);

  const effectiveUser = useMemo(() => {
    const authRole = String(currentUser?.role || currentUser?.role_name || '').toUpperCase().trim();
    const isAuthPrivileged = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'HR', 'HR MANAGER', 'MANAGER', 'PROJECT MANAGER', 'TL', 'TEAM LEAD', 'LEAD'].some(r => authRole === r || authRole.includes(r));
    if (matchedEmp) {
      const empRole = String(matchedEmp.role || matchedEmp.designation || matchedEmp.job_role || '').trim();
      return {
        ...matchedEmp,
        ...currentUser,
        job_role: empRole,
        role: isAuthPrivileged ? authRole : (empRole || authRole),
      };
    }
    return currentUser;
  }, [matchedEmp, currentUser]);

  const canManageSprint = Boolean(
    currentUser?.is_admin ||
    currentUser?.is_manager ||
    currentUser?.is_lead ||
    currentUser?.is_hr ||
    canUserManageSprint(effectiveUser) ||
    canUserManageSprint(currentUser)
  );

  // Directly fetch & maintain official registered employees from All Employees page
  const [officialEmployeeList, setOfficialEmployeeList] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    employeeService
      .getEmployees()
      .then((list) => {
        if (isMounted && Array.isArray(list) && list.length > 0) {
          setOfficialEmployeeList(list);
          dispatch(setEmployees(list));
        }
      })
      .catch((err) => console.warn('Failed loading official employees:', err));
    return () => {
      isMounted = false;
    };
  }, [isOpen, dispatch]);

  // Derives official employee names strictly from the registered employees list
  const officialEmployees = useMemo(() => {
    const sourceList = (officialEmployeeList.length > 0 ? officialEmployeeList : reduxEmployees) || [];
    const names = sourceList
      .map((e) => (e.name || e.full_name || '').trim())
      .filter(Boolean);
    return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b));
  }, [officialEmployeeList, reduxEmployees]);

  // Helper to match raw/legacy strings (e.g. "vigneshwaran") to official employee names ("VIGNESHWARAN BALAN")
  const normalizeToOfficialEmployee = useMemo(() => {
    return (raw) => {
      if (!raw) return '';
      const trimmed = String(raw).trim();
      if (officialEmployees.length === 0) return trimmed;
      const exact = officialEmployees.find((n) => n === trimmed);
      if (exact) return exact;
      const lowerMatch = officialEmployees.find((n) => n.toLowerCase() === trimmed.toLowerCase());
      if (lowerMatch) return lowerMatch;
      const partial = officialEmployees.find(
        (n) => n.toLowerCase().includes(trimmed.toLowerCase()) || trimmed.toLowerCase().includes(n.toLowerCase())
      );
      return partial || trimmed;
    };
  }, [officialEmployees]);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [currentTopic, setCurrentTopic] = useState(DEFAULT_CURRENT_TOPIC);
  const [temporaryTasks, setTemporaryTasks] = useState([]);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const showAlert = (message, title = 'Notice Required', variant = 'warning') => {
    setConfirmDialog({
      title,
      subtitle: 'Notice required',
      message,
      confirmText: 'OK',
      showCancel: false,
      showWarning: true,
      warningText: 'Please review and proceed.',
      variant,
      onConfirm: () => setConfirmDialog(null),
    });
  };
  const [originalEmployeeTasks, setOriginalEmployeeTasks] = useState([]);

  // Custom task types management
  const [customTaskTypes, setCustomTaskTypes] = useState(() => {
    try {
      const saved = localStorage.getItem('mpx_sprint_custom_task_types');
      const parsed = saved ? JSON.parse(saved) : [];
      const clean = Array.isArray(parsed)
        ? parsed.filter((t) => String(t || '').trim().toLowerCase() !== 'thanu')
        : [];
      if (saved && clean.length !== parsed.length) {
        try {
          localStorage.setItem('mpx_sprint_custom_task_types', JSON.stringify(clean));
        } catch {}
      }
      return clean;
    } catch {
      return [];
    }
  });

  // Carry Forward from Previous Sprint state
  const [isCarryForwardOpen, setIsCarryForwardOpen] = useState(false);

  useEffect(() => {
    if (openCarryForwardDirectly && isOpen) {
      setIsCarryForwardOpen(true);
    }
  }, [openCarryForwardDirectly, isOpen]);
  const [selectedCarryForwardIds, setSelectedCarryForwardIds] = useState([]);
  const [carryForwardSearch, setCarryForwardSearch] = useState('');
    const [selectedClosedSprintKey, setSelectedClosedSprintKey] = useState('');

  // Discover all closed sprints and determine the most recently closed sprint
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
    (tasks || []).forEach((t) => {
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

      // Check if saved as closed in localStorage
      const isKeySaved = cleanSaved.includes(grp.sprintKey) || cleanSaved.some(
        (s) => s === grp.sprintKey || s.startsWith(grp.sprintKey) || grp.sprintKey.startsWith(s)
      );
      if (isKeySaved) return true;

      // SPRINT CANNOT BE CLOSED IF ANY TASK IS ACTIVE / IN PROGRESS / TO DO OR HAS 0 ACTUAL HOURS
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

    // Sort descending: latest closing date / start date first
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
  }, [tasks]);

  // Eligible previous closed sprints (excluding the sprint currently being added/edited in modal)
  const eligiblePreviousSprints = useMemo(() => {
    const currentSprintKey = `${formData.sprint}__${formData.sprintStartDate}`;
    // 1. Closed sprints first
    let list = (closedSprintsInfo.allClosedSprints || []).filter(
      (s) => s.sprintKey !== currentSprintKey && (s.tasks?.length || 0) > 0
    );

    // 2. Also consider earlier sprint groups (e.g. by start date) if not already included
    const curStartStr = formData.sprintStartDate ? String(formData.sprintStartDate).slice(0, 10) : '';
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
  }, [closedSprintsInfo, formData.sprint, formData.sprintStartDate]);

  const hasPreviousSprint = eligiblePreviousSprints.length > 0;

  // Strictly use the latest closed sprint plan
  const latestClosedSprint = useMemo(() => {
    return eligiblePreviousSprints[0] || null;
  }, [eligiblePreviousSprints]);

  // Active sprint group to carry forward from: strictly the latest closed sprint or one with employee tasks
  const activeCarryForwardSprint = useMemo(() => {
    if (selectedClosedSprintKey) {
      const found = eligiblePreviousSprints.find((s) => s.sprintKey === selectedClosedSprintKey);
      if (found) return found;
    }
    // If an employee is selected, find the most recent previous sprint containing tasks for this employee
    if (formData.employee && formData.employee.trim()) {
      const formEmpNorm = normalizeToOfficialEmployee(formData.employee).trim().toLowerCase();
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
  }, [selectedClosedSprintKey, eligiblePreviousSprints, formData.employee, normalizeToOfficialEmployee]);

  // Check if the currently selected employee has tasks in the active previous sprint
  const employeeHasPreviousClosedTasks = useMemo(() => {
    if (!formData.employee || !formData.employee.trim()) return false;
    if (!activeCarryForwardSprint || !Array.isArray(activeCarryForwardSprint.tasks)) return false;

    const targetEmpNorm = normalizeToOfficialEmployee(formData.employee).trim().toLowerCase();

    return activeCarryForwardSprint.tasks.some((t) => {
      const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
      const empNorm = normalizeToOfficialEmployee(rawEmp).trim().toLowerCase();
      return (
        empNorm === targetEmpNorm ||
        empNorm.includes(targetEmpNorm) ||
        targetEmpNorm.includes(empNorm)
      );
    });
  }, [formData.employee, activeCarryForwardSprint, normalizeToOfficialEmployee]);

  // Show carry forward task in add sprint when previous sprint plan is available
  const canShowCarryForward = Boolean(
    canManageSprint &&
    activeCarryForwardSprint &&
    (activeCarryForwardSprint.tasks?.length || 0) > 0 &&
    (!formData.employee ? true : employeeHasPreviousClosedTasks)
  );

  // Tasks from active carry forward sprint, normalized with duplicate detection
  const availableCarryForwardTasks = useMemo(() => {
    if (!activeCarryForwardSprint || !activeCarryForwardSprint.tasks) return [];

    let list = [...activeCarryForwardSprint.tasks];

    // Strictly scope to the selected employee
    if (formData.employee) {
      const formEmpNorm = normalizeToOfficialEmployee(formData.employee).trim().toLowerCase();
      list = list.filter((t) => {
        const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
        const normEmp = normalizeToOfficialEmployee(rawEmp).trim().toLowerCase();
        return normEmp === formEmpNorm || normEmp.includes(formEmpNorm) || formEmpNorm.includes(normEmp);
      });
    }
    list.sort((a, b) => {
      const ordA = a.taskOrder ?? a.topicIndex ?? Infinity;
      const ordB = b.taskOrder ?? b.topicIndex ?? Infinity;
      if (ordA !== Infinity && ordB !== Infinity && ordA !== ordB) return ordA - ordB;
      const numA = Number(a.rawId || String(a.id || '').replace(/\D/g, '')) || 0;
      const numB = Number(b.rawId || String(b.id || '').replace(/\D/g, '')) || 0;
      if (numA !== 0 && numB !== 0 && numA !== numB) return numA - numB;
      return 0;
    });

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

      // Check if duplicate of staged tasks or current entry
      const isAlreadyAdded =
        temporaryTasks.some((st) => {
          const sDesc = String(st.description || '').trim().toLowerCase();
          return sDesc !== '' && sDesc === desc.toLowerCase();
        }) ||
        (currentTopic.description &&
          currentTopic.description.trim().toLowerCase() === desc.toLowerCase());

      return {
        id: taskId,
        taskType: type,
        description: desc,
        priority: t.priority || '',
        estimatedHours: est,
        actualHours: act,
        status,
        employee: normEmp || rawEmp || 'Unassigned',
        isAlreadyAdded: Boolean(isAlreadyAdded),
        rawTask: t,
      };
    });
  }, [
    activeCarryForwardSprint,
    temporaryTasks,
    currentTopic.description,
    formData.employee,
    normalizeToOfficialEmployee,
  ]);

  // Filter tasks based on search term
  const filteredCarryForwardTasks = useMemo(() => {
    return availableCarryForwardTasks.filter((item) => {
      if (carryForwardSearch.trim()) {
        const q = carryForwardSearch.toLowerCase();
        const matchesDesc = item.description.toLowerCase().includes(q);
        const matchesType = item.taskType.toLowerCase().includes(q);
        const matchesEmp = item.employee.toLowerCase().includes(q);
        if (!matchesDesc && !matchesType && !matchesEmp) return false;
      }
      return true;
    });
  }, [
    availableCarryForwardTasks,
    carryForwardSearch,
  ]);

  // Selectable tasks (excluding duplicate tasks already in staged list)
  const selectableCarryForwardTasks = useMemo(() => {
    return filteredCarryForwardTasks.filter((t) => !t.isAlreadyAdded);
  }, [filteredCarryForwardTasks]);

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

  const handleToggleTaskSelection = (taskId, isAlreadyAdded) => {
    if (isAlreadyAdded) return;
    setSelectedCarryForwardIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleOpenCarryForwardModal = () => {
    setSelectedCarryForwardIds([]);
    setCarryForwardSearch('');

    if (formData.employee && formData.employee.trim()) {
      const targetEmpNorm = normalizeToOfficialEmployee(formData.employee).trim().toLowerCase();
      const sprintWithEmp = eligiblePreviousSprints.find((s) =>
        (s.tasks || []).some((t) => {
          const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
          const empNorm = normalizeToOfficialEmployee(rawEmp).trim().toLowerCase();
          return empNorm === targetEmpNorm || empNorm.includes(targetEmpNorm) || targetEmpNorm.includes(empNorm);
        })
      ) || eligiblePreviousSprints[0];

      if (sprintWithEmp) {
        setSelectedClosedSprintKey(sprintWithEmp.sprintKey);
      }
    } else if (eligiblePreviousSprints[0]) {
      setSelectedClosedSprintKey(eligiblePreviousSprints[0].sprintKey);
    }
    setIsCarryForwardOpen(true);
  };

  const handleConfirmCarryForward = () => {
    if (selectedCarryForwardIds.length === 0) {
      showAlert('Please select at least one task to carry forward.', 'Selection Required');
      return;
    }

    const tasksToImport = availableCarryForwardTasks.filter(
      (t) => selectedCarryForwardIds.includes(t.id) && !t.isAlreadyAdded
    );

    if (tasksToImport.length === 0) {
      showAlert('All selected tasks are already added to the sprint.', 'Already Added');
      setIsCarryForwardOpen(false);
      return;
    }

    // Deduplicate against existing temporaryTasks and within the new batch
    const existingDescSet = new Set(
      temporaryTasks.map((t) => (t.description || '').trim().toLowerCase())
    );
    const finalNewTasks = [];

    tasksToImport.forEach((t) => {
      const lowerDesc = t.description.toLowerCase();
      if (!existingDescSet.has(lowerDesc)) {
        existingDescSet.add(lowerDesc);
        finalNewTasks.push({
          id: `staged-cf-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          rawId: null, // New independent task record
          taskType: t.taskType || 'Project',
          description: t.description,
          priority: t.priority || '',
          estimatedHours: Number(t.estimatedHours) || 8,
          employee: t.employee || formData.employee,
          assignee: t.employee || formData.employee,
          assigned_employee: t.employee || formData.employee,
        });
      }
    });

    if (finalNewTasks.length === 0) {
      showAlert('No new tasks added: Selected tasks already exist in the sprint task list.', 'Notice');
      setIsCarryForwardOpen(false);
      return;
    }

    setTemporaryTasks((prev) => [...prev, ...finalNewTasks]);

    // If assigned employee is not yet selected and all imported tasks belong to one employee, auto-fill it
    if (!formData.employee || !formData.employee.trim()) {
      const empSet = new Set(tasksToImport.map((t) => t.employee).filter(Boolean));
      if (empSet.size === 1) {
        const singleEmp = Array.from(empSet)[0];
        if (singleEmp && singleEmp !== 'Unassigned') {
          handleSwitchEmployee(singleEmp);
        }
      }
    }

    setIsCarryForwardOpen(false);
    setSelectedCarryForwardIds([]);
  };

  const sprintEmployeesMap = useMemo(() => {
    const rawMap = {};
    if (initialData?.employeesMap && Object.keys(initialData.employeesMap).length > 0) {
      Object.assign(rawMap, initialData.employeesMap);
    } else if (initialData) {
      const dur = initialData.sprint || initialData.sprint_duration || '';
      const start = String(initialData.sprintStartDate || initialData.sprint_start_date || '').slice(0, 10);
      if (Array.isArray(initialData.tasks) && initialData.tasks.length > 0) {
        const emp = initialData.employee || initialData.assignee || initialData.assigned_employee;
        if (emp) rawMap[emp] = initialData.tasks;
      }
      tasks.forEach((t) => {
        const tDur = t.sprint || t.sprint_duration || '';
        const tStart = String(t.sprintStartDate || t.sprint_start_date || '').slice(0, 10);
        if (tDur === dur && (!start || tStart === start)) {
          const emp = t.employee || t.assignee || t.assigned_employee || 'Unassigned';
          if (!rawMap[emp]) rawMap[emp] = [];
          const existingIds = new Set(rawMap[emp].map((item) => String(item.rawId || item.id)));
          if (!existingIds.has(String(t.rawId || t.id))) {
            rawMap[emp].push(t);
          }
        }
      });
    }

    const normalizedMap = {};
    Object.entries(rawMap).forEach(([rawEmp, taskList]) => {
      const normEmp = normalizeToOfficialEmployee(rawEmp) || rawEmp;
      if (!normalizedMap[normEmp]) normalizedMap[normEmp] = [];
      const existingIds = new Set(normalizedMap[normEmp].map((item) => String(item.rawId || item.id)));
      (taskList || []).forEach((item) => {
        if (!existingIds.has(String(item.rawId || item.id))) {
          normalizedMap[normEmp].push(item);
        }
      });
    });
    return normalizedMap;
  }, [initialData, tasks, normalizeToOfficialEmployee]);

  // Dropdown options ONLY display official registered employees from All Employees page
  const employeeOptions = useMemo(() => {
    const presetDeptNorm = String(presetSprintInfo?.department || '').trim().toLowerCase();
    const assignedToOtherDept = new Set();

    if (presetDeptNorm && !initialData) {
      const taskSource = [...(propTasks || []), ...(reduxTasks || [])];
      taskSource.forEach((t) => {
        if (!t) return;
        const st = String(t.status || t.task_status || '').toLowerCase().trim();
        const isClosedTask =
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
        if (tDept && tDept !== 'general' && tDept !== presetDeptNorm) {
          const rawEmp = String(t.employee || t.assignee || t.assigned_employee || '').trim();
          if (rawEmp) {
            assignedToOtherDept.add(rawEmp.toLowerCase());
            const norm = normalizeToOfficialEmployee(rawEmp).trim().toLowerCase();
            if (norm) assignedToOtherDept.add(norm);
          }
        }
      });
    }

    const baseList = officialEmployees.filter((emp) => {
      const lower = String(emp || '').trim().toLowerCase();
      return !assignedToOtherDept.has(lower);
    });
    // If formData has an employee not yet in list (e.g. before initial fetch completes), include it gracefully
    if (formData.employee && !baseList.includes(formData.employee)) {
      baseList.push(formData.employee);
    }
    return baseList.map((emp) => ({
      label: emp,
      value: emp,
    }));
  }, [officialEmployees, formData.employee, presetSprintInfo, initialData, propTasks, reduxTasks, normalizeToOfficialEmployee]);

  const [isTaskTypeDropdownOpen, setIsTaskTypeDropdownOpen] = useState(false);
  const [taskTypeHighlightedIndex, setTaskTypeHighlightedIndex] = useState(-1);
  const taskTypeContainerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (taskTypeContainerRef.current && !taskTypeContainerRef.current.contains(event.target)) {
        setIsTaskTypeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const allTaskTypeOptions = useMemo(() => {
    const options = [...TASK_TYPE_OPTIONS];
    const known = new Set(TASK_TYPE_OPTIONS.map((o) => o.value.toLowerCase()));

    customTaskTypes.forEach((ct) => {
      const trimmed = String(ct || '').trim();
      if (trimmed && trimmed.toLowerCase() !== 'thanu' && !known.has(trimmed.toLowerCase())) {
        known.add(trimmed.toLowerCase());
        options.push({ label: trimmed, value: trimmed });
      }
    });

    return options;
  }, [customTaskTypes]);

  const handleDeleteCustomType = (e, typeToDelete) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = customTaskTypes.filter(
      (ct) => String(ct || '').trim().toLowerCase() !== String(typeToDelete || '').trim().toLowerCase()
    );
    setCustomTaskTypes(updated);
    try {
      localStorage.setItem('mpx_sprint_custom_task_types', JSON.stringify(updated));
    } catch (err) {
      console.warn('Could not update custom task types in localStorage', err);
    }
    if (String(currentTopic.taskType || '').trim().toLowerCase() === String(typeToDelete || '').trim().toLowerCase()) {
      handleCurrentTopicChange('taskType', '');
    }
  };

  const filteredTaskTypes = useMemo(() => {
    const query = String(currentTopic.taskType || '').trim().toLowerCase();
    if (!query) {
      return allTaskTypeOptions;
    }
    return allTaskTypeOptions.filter((opt) => {
      const label = typeof opt === 'object' ? opt.label : opt;
      return String(label).toLowerCase().includes(query);
    });
  }, [allTaskTypeOptions, currentTopic.taskType]);

  const handleSelectTaskTypeOption = (val) => {
    handleCurrentTopicChange('taskType', val);
    setIsTaskTypeDropdownOpen(false);
  };

  const getRemainingCapacity = (employeeName, sprintName, startDate = '', closingDate = '') => {
    return getSprintCapacityHours(sprintName || '2 Weeks', startDate, closingDate);
  };

  const handleSwitchEmployee = (empName) => {
    setSelectedCarryForwardIds([]);
    if (!empName) {
      setFormData((prev) => ({
        ...prev,
        employee: '',
      }));
      return;
    }
    const targetEmp = normalizeToOfficialEmployee(empName) || empName;
    let empTasks = (sprintEmployeesMap && sprintEmployeesMap[targetEmp]) || (initialData?.employeesMap && initialData.employeesMap[targetEmp]) || [];

    if (empTasks.length === 0 && sprintEmployeesMap) {
      for (const [key, list] of Object.entries(sprintEmployeesMap)) {
        if (normalizeToOfficialEmployee(key) === targetEmp) {
          empTasks = list;
          break;
        }
      }
    }
    if (empTasks.length === 0 && initialData?.employeesMap) {
      for (const [key, list] of Object.entries(initialData.employeesMap)) {
        if (normalizeToOfficialEmployee(key) === targetEmp) {
          empTasks = list;
          break;
        }
      }
    }
    if (empTasks.length === 0 && initialData) {
      const initEmp = normalizeToOfficialEmployee(initialData.employee || initialData.assignee || initialData.assigned_employee);
      if (initEmp === targetEmp) {
        empTasks = Array.isArray(initialData.tasks) && initialData.tasks.length > 0 ? initialData.tasks : [initialData];
      }
    }

    const firstTask = empTasks[0] || {};

    const parsedLeaveDates = Array.isArray(firstTask.leaveDates)
      ? firstTask.leaveDates
      : (() => {
          try {
            return JSON.parse(firstTask.leave_dates || '[]');
          } catch {
            return [];
          }
        })();

    setFormData((prev) => ({
      ...prev,
      employee: targetEmp,
      leaveDates: parsedLeaveDates,
      leaveHours: String(parsedLeaveDates.length * 8 || firstTask.leaveHours || 0),
      holidayRemarks: firstTask.holidayRemarks || firstTask.holiday_remarks || '',
    }));

    if (initialData) {
      setOriginalEmployeeTasks(empTasks);
      setTemporaryTasks(
        empTasks.map((t, idx) => ({
          id: t.rawId || t.id || `staged-${Date.now()}-${idx}`,
          rawId: t.rawId || t.id,
          taskType: t.taskType || t.task_type || 'Project',
          description: t.description || t.title || t.task_description || t.task_title || '',
          priority: (() => {
            const raw = t.priority || (t.id ? localStorage.getItem(`mpx_task_priority_${t.id}`) : null) || (t.rawId ? localStorage.getItem(`mpx_task_priority_${t.rawId}`) : null) || '';
            const s = String(raw).trim().toLowerCase();
            return s === 'high' || s === 'urgent' ? 'High' : s === 'low' ? 'Low' : s === 'medium' ? 'Medium' : (raw || '');
          })(),
          estimatedHours: Number(t.estimatedHours !== undefined ? t.estimatedHours : t.estimated_hours) || 0,
          actualHours: (t.actualHours !== undefined && t.actualHours !== null)
            ? t.actualHours
            : (t.actual_hours !== undefined && t.actual_hours !== null ? t.actual_hours : ''),
          taskOrder: t.taskOrder || t.topicIndex || (idx + 1),
          status: t.status || '',
          bugs: t.bugs || '',
          remarks: cleanRemarksValue(t.remarks),
          holidayRemarks: t.holidayRemarks || t.holiday_remarks || '',
        }))
      );
      setCurrentTopic(DEFAULT_CURRENT_TOPIC);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      const sprintVal = initialData.sprint || initialData.sprint_duration || '2 Weeks';
      const rawStart = initialData.sprintStartDate || initialData.sprint_start_date || '';
      const startVal = getSprintStartDate(rawStart, sprintVal) || getSprintStartDate(new Date().toISOString().slice(0, 10), sprintVal);
      const closingVal = calculateClosingFriday(startVal, sprintVal);

      const parsedLeaveDates = Array.isArray(initialData.leaveDates)
        ? initialData.leaveDates
        : (() => {
            try {
              return JSON.parse(initialData.leave_dates || '[]');
            } catch {
              return [];
            }
          })();

      const defaultCap = String(getSprintCapacityHours(sprintVal, startVal, closingVal));
      const closingDateResolved = initialData.sprintClosingDate || initialData.sprint_closing_date || closingVal;
      const initialDerived = deriveWeekAndMonth(startVal, closingDateResolved, sprintVal);
      setFormData({
        ...EMPTY_FORM,
        ...initialData,
        sprint: sprintVal,
        sprintStartDate: startVal,
        sprintClosingDate: closingDateResolved,
        dueDate: initialData.dueDate || initialData.due_date || closingVal,
        employee: normalizeToOfficialEmployee(initialData.employee || initialData.assignee || initialData.assigned_employee || defaultEmployee || ''),
        leaveDates: parsedLeaveDates,
        leaveHours: String(parsedLeaveDates.length * 8 || initialData.leaveHours || 0),
        week: initialData.week || initialData.sprint_week || initialDerived.week || '',
        month: initialData.month || initialData.sprint_month || initialDerived.month || '',
        totalHours: initialData.totalHours !== undefined ? String(initialData.totalHours) : defaultCap,
        actualHours: initialData.actualHours !== undefined ? String(initialData.actualHours) : (initialData.actual_hours !== undefined ? String(initialData.actual_hours) : ''),
        bugs: initialData.bugs || '',
        remarks: cleanRemarksValue(initialData.remarks),
        holidayRemarks: initialData.holidayRemarks || initialData.holiday_remarks || (initialData.tasks?.[0]?.holidayRemarks) || (initialData.tasks?.[0]?.holiday_remarks) || '',
      });

      const initialTaskList = Array.isArray(initialData.tasks) && initialData.tasks.length > 0
        ? initialData.tasks
        : [];
      setOriginalEmployeeTasks(initialTaskList);

      if (initialTaskList.length > 0) {
        setTemporaryTasks(
          initialTaskList.map((t, idx) => ({
            id: t.rawId || t.id || `staged-${Date.now()}-${idx}`,
            rawId: t.rawId || t.id,
            taskType: t.taskType || t.task_type || 'Project',
            description: t.description || t.title || t.task_description || t.task_title || '',
            priority: t.priority || '',
            estimatedHours: Number(t.estimatedHours !== undefined ? t.estimatedHours : t.estimated_hours) || 0,
            actualHours: (t.actualHours !== undefined && t.actualHours !== null)
              ? t.actualHours
              : (t.actual_hours !== undefined && t.actual_hours !== null ? t.actual_hours : ''),
            taskOrder: t.taskOrder || t.topicIndex || (idx + 1),
            status: t.status || '',
            bugs: t.bugs || '',
            remarks: cleanRemarksValue(t.remarks),
            holidayRemarks: t.holidayRemarks || t.holiday_remarks || initialData.holidayRemarks || initialData.holiday_remarks || '',
          }))
        );
        setCurrentTopic(DEFAULT_CURRENT_TOPIC);
      } else {
        const singleTask = {
          id: initialData.rawId || initialData.id || `staged-${Date.now()}`,
          rawId: initialData.rawId || initialData.id,
          taskType: sanitizeTaskType(
            initialData.taskType || initialData.task_type,
            initialData.description || initialData.title || initialData.task_description || initialData.task_title
          ),
          description: initialData.description || initialData.title || initialData.task_description || initialData.task_title || '',
          priority: initialData.priority || '',
          estimatedHours: Number(initialData.estimatedHours !== undefined ? initialData.estimatedHours : initialData.estimated_hours) || 0,
          actualHours: (initialData.actualHours !== undefined && initialData.actualHours !== null)
            ? initialData.actualHours
            : (initialData.actual_hours !== undefined && initialData.actual_hours !== null ? initialData.actual_hours : ''),
          bugs: initialData.bugs || '',
          remarks: cleanRemarksValue(initialData.remarks),
          holidayRemarks: initialData.holidayRemarks || initialData.holiday_remarks || '',
          status: initialData.status || '',
        };

        setCurrentTopic({
          taskType: singleTask.taskType,
          description: singleTask.description,
          priority: singleTask.priority,
          estimatedHours: singleTask.estimatedHours ? String(singleTask.estimatedHours) : '',
          rawId: singleTask.rawId,
          editingStagedId: singleTask.id,
        });

        if (isClosing && (singleTask.description || singleTask.taskType)) {
          setTemporaryTasks([singleTask]);
        } else {
          setTemporaryTasks([]);
        }
      }
    } else {
      const todayStr = new Date().toISOString().slice(0, 10);
      const chosenSprint = presetSprintInfo?.sprint || defaultSprint || '2 Weeks';
      const startVal = presetSprintInfo?.startDate || getSprintStartDate(todayStr, chosenSprint);
      const defaultClosing = presetSprintInfo?.closingDate || calculateClosingFriday(startVal, chosenSprint);
      const defaultCap = String(getSprintCapacityHours(chosenSprint, startVal, defaultClosing));
      const defaultDerived = deriveWeekAndMonth(startVal, defaultClosing, chosenSprint);
      const presetLeaves = Array.isArray(presetSprintInfo?.leaveDates) ? presetSprintInfo.leaveDates : [];
      setFormData({
        ...EMPTY_FORM,
        sprint: chosenSprint,
        sprintStartDate: startVal,
        sprintClosingDate: defaultClosing,
        dueDate: defaultClosing,
        employee: normalizeToOfficialEmployee(defaultEmployee || ''),
        week: presetSprintInfo?.week || defaultDerived.week || '',
        month: presetSprintInfo?.month || defaultDerived.month || '',
        totalHours: defaultCap,
        leaveDates: presetLeaves,
        leaveHours: String(presetLeaves.length * 8),
      });

      setCurrentTopic(DEFAULT_CURRENT_TOPIC);
      setTemporaryTasks([]);
    }
  }, [initialData, isOpen, defaultEmployee, defaultSprint, presetSprintInfo, normalizeToOfficialEmployee]);

  useEffect(() => {
    if (!isOpen || !formData.employee || officialEmployees.length === 0) return;
    const normalized = normalizeToOfficialEmployee(formData.employee);
    if (normalized && normalized !== formData.employee) {
      setFormData((prev) => ({ ...prev, employee: normalized }));
    }
  }, [isOpen, officialEmployees, normalizeToOfficialEmployee, formData.employee]);

  useEffect(() => {
    if (!isOpen || initialData) return;

    const remainingCapacity = getRemainingCapacity(
      formData.employee,
      formData.sprint,
      formData.sprintStartDate,
      formData.sprintClosingDate
    );
    setFormData((previous) => ({
      ...previous,
      totalHours: String(remainingCapacity),
    }));
  }, [formData.employee, formData.sprint, formData.sprintStartDate, formData.sprintClosingDate, initialData, isOpen, tasks]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'employee') {
      handleSwitchEmployee(value);
      return;
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'actualHours') {
        const trimmed = String(value || '').trim();
        if (trimmed === '') {
          updated.status = '';
        } else {
          const enteredVal = Number(trimmed);
          const est = totalEstimatedHoursNum || Number(initialData?.estimatedHours || initialData?.estimated_hours) || 0;
          updated.status = (enteredVal <= est && enteredVal > 0) ? 'Completed' : 'In Progress';
        }
      }

      const sprintVal = name === 'sprint' ? value : updated.sprint;
      let rawStartDate = name === 'sprintStartDate' ? value : updated.sprintStartDate;

      if (!rawStartDate) {
        rawStartDate = new Date().toISOString().slice(0, 10);
      }

      const startDateVal = getSprintStartDate(rawStartDate, sprintVal);
      updated.sprintStartDate = startDateVal;

      if (sprintVal && startDateVal) {
        const calculatedClosing = calculateClosingFriday(startDateVal, sprintVal);
        updated.sprintClosingDate = calculatedClosing;
        updated.dueDate = calculatedClosing;

        const dynamicCap = String(getSprintCapacityHours(sprintVal, startDateVal, calculatedClosing));
        updated.totalHours = dynamicCap;

        const validWorkdays = getSprintWorkdaysList(startDateVal, calculatedClosing);
        const validLeaveDates = (updated.leaveDates || []).filter((d) => validWorkdays.includes(d));
        updated.leaveDates = validLeaveDates;
        updated.leaveHours = String(validLeaveDates.length * 8);

        const derivedWM = deriveWeekAndMonth(startDateVal, calculatedClosing, sprintVal);
        if (!updated.week || updated.week.startsWith('Week ')) {
          updated.week = derivedWM.week;
        }
        if (!updated.month) {
          updated.month = derivedWM.month;
        }
      }

      return updated;
    });
  };

  const handleCurrentTopicChange = (field, value) => {
    setCurrentTopic((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Summary Hours calculations
  const totalCapacityHours =
    Number(formData.totalHours) ||
    getSprintCapacityHours(formData.sprint, formData.sprintStartDate, formData.sprintClosingDate);
  const leaveHoursNum = Number(formData.leaveHours) || formData.leaveDates.length * 8;
  const planningHoursNum = Math.max(0, totalCapacityHours - leaveHoursNum);

  const stagedHoursSum = temporaryTasks.reduce((acc, t) => acc + (Number(t.estimatedHours) || 0), 0);
  const activeHoursNum = Number(currentTopic.estimatedHours) || 0;
  const totalEstimatedHoursNum = isClosing ? stagedHoursSum : stagedHoursSum + activeHoursNum;
  const remainingPlanningHoursNum = planningHoursNum - totalEstimatedHoursNum;
  const availablePlanningHoursForNew = Math.max(0, planningHoursNum - stagedHoursSum);

  const closingTotalActualHours = temporaryTasks.reduce(
    (acc, t) => acc + (Number(t.actualHours) || 0),
    0
  );

  const handleAddTopicToList = () => {
    const effectiveTaskType = (currentTopic.taskType || '').trim();

    // Auto-save new task type to custom list if not already in known types
    if (effectiveTaskType && effectiveTaskType.toLowerCase() !== 'thanu') {
      const isKnown = allTaskTypeOptions.some(
        (opt) => (typeof opt === 'object' ? opt.value : opt).toLowerCase() === effectiveTaskType.toLowerCase()
      );
      if (!isKnown) {
        const updated = [...customTaskTypes, effectiveTaskType];
        setCustomTaskTypes(updated);
        try {
          localStorage.setItem('mpx_sprint_custom_task_types', JSON.stringify(updated));
        } catch {}
      }
    }

    const availableForCurrent = currentTopic.editingStagedId
      ? planningHoursNum - stagedHoursSum
      : availablePlanningHoursForNew;

    if (availableForCurrent <= 0 && !currentTopic.editingStagedId) {
      showAlert(`Cannot add task: The employee has reached the planning hours limit (${planningHoursNum} hrs). Remaining planning hours is 0 hrs.`, 'Planning Limit Reached');
      return;
    }

    if (!effectiveTaskType || !effectiveTaskType.trim()) {
      showAlert('Please select or add a Task Type before adding.', 'Task Type Required');
      return;
    }

    if (!currentTopic.description || !currentTopic.description.trim()) {
      showAlert('Please enter a description for the task / topic before adding.', 'Description Required');
      return;
    }

    if (!currentTopic.priority || !currentTopic.priority.trim()) {
      showAlert('Please select a Priority for the task / topic before adding.', 'Priority Required');
      return;
    }

    const enteredHours = Number(currentTopic.estimatedHours);
    if (!currentTopic.estimatedHours || isNaN(enteredHours) || enteredHours <= 0) {
      showAlert('Please enter valid estimated work hours greater than 0.', 'Invalid Estimated Hours');
      return;
    }

    if (enteredHours > availableForCurrent) {
      showAlert(`Cannot add task: Estimated hours (${enteredHours} hrs) exceeds the remaining planning hours (${availableForCurrent} hrs).`, 'Hours Exceeded');
      return;
    }

    const commitTask = () => {
      const newTask = {
        id: currentTopic.editingStagedId || `staged-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        rawId: currentTopic.rawId,
        taskType: effectiveTaskType.trim(),
        priority: currentTopic.priority || '',
        estimatedHours: enteredHours,
        description: currentTopic.description.trim(),
      };

      setTemporaryTasks((prev) => [...prev, newTask]);

      // Clear active fields for next task entry
      setCurrentTopic(DEFAULT_CURRENT_TOPIC);
      setIsTaskTypeDropdownOpen(false);
    };

    if (currentTopic.editingStagedId) {
      setConfirmDialog({
        title: 'Update Task in List',
        message: `Are you sure you want to update "${currentTopic.description.trim()}" with these changes?`,
        confirmText: 'Yes, Update',
        variant: 'primary',
        onConfirm: () => {
          setConfirmDialog(null);
          commitTask();
        },
      });
      return;
    }

    commitTask();
  };

  const handleEditTemporaryTask = (indexToEdit) => {
    const task = temporaryTasks[indexToEdit];
    if (!task) return;
    const taskDesc = task.description || task.taskType || `Task #${indexToEdit + 1}`;
    setConfirmDialog({
      title: 'Edit Task',
      message: `Are you sure you want to edit "${taskDesc}"? Its details will be loaded into the form above.`,
      confirmText: 'Yes, Edit',
      variant: 'primary',
      onConfirm: () => {
        setConfirmDialog(null);
        setCurrentTopic({
          taskType: task.taskType || '',
          description: task.description || '',
          priority: task.priority || '',
          estimatedHours: task.estimatedHours !== undefined ? String(task.estimatedHours) : '',
          editingStagedId: task.id || task.rawId,
          rawId: task.rawId || task.id,
        });
        setTemporaryTasks((prev) => prev.filter((_, idx) => idx !== indexToEdit));
      },
    });
  };

  const handleRemoveTemporaryTask = (indexToRemove) => {
    const task = temporaryTasks[indexToRemove];
    if (!task) return;
    const taskDesc = task.description || task.taskType || `Task #${indexToRemove + 1}`;
    setConfirmDialog({
      title: 'Delete Task',
      subtitle: 'Confirmation required',
      message: `Are you sure you want to delete "${taskDesc}" from this sprint plan? All associated estimates will be updated.`,
      confirmText: 'Yes, Delete',
      cancelText: 'No, Cancel',
      warningText: 'This action cannot be revert back.',
      showCancel: true,
      showWarning: true,
      variant: 'danger',
      onConfirm: () => {
        setConfirmDialog(null);
        setTemporaryTasks((prev) => prev.filter((_, idx) => idx !== indexToRemove));
      },
    });
  };

  const handleClosingTaskChange = (index, field, value) => {
    setTemporaryTasks((prev) => {
      const copy = [...prev];
      const target = { ...copy[index], [field]: value };

      if (field === 'actualHours') {
        const valStr = String(value || '').trim();
        if (valStr === '') {
          target.status = '';
        } else {
          const act = Number(valStr);
          const est = Number(target.estimatedHours) || 0;
          target.status = (act <= est && act > 0) ? 'Completed' : 'In Progress';
        }
      }

      copy[index] = target;
      return copy;
    });
  };

  // Workdays (Monday to Friday) between starting date and closing date
  const sprintWorkdays = getSprintWorkdaysList(formData.sprintStartDate, formData.sprintClosingDate);

  // Group workdays by week (5 days per week)
  const workdaysByWeek = [];
  for (let i = 0; i < sprintWorkdays.length; i += 5) {
    workdaysByWeek.push(sprintWorkdays.slice(i, i + 5));
  }

  // Detect official government/company holidays falling within sprint workdays
  const holidaysInSprint = useMemo(() => {
    if (!sprintWorkdays || sprintWorkdays.length === 0) return [];
    const yr = formData.sprintStartDate ? new Date(formData.sprintStartDate).getFullYear() : new Date().getFullYear();
    const observances = [
      ...getDynamicObservances(yr - 1),
      ...getDynamicObservances(yr),
      ...getDynamicObservances(yr + 1),
    ];

    const matched = [];
    const seen = new Set();
    sprintWorkdays.forEach((dateStr) => {
      const found = observances.find((o) => o.holiday_date === dateStr);
      if (found && !seen.has(dateStr)) {
        seen.add(dateStr);
        matched.push({
          date: dateStr,
          name: found.holiday_name,
        });
      }
    });
    return matched;
  }, [sprintWorkdays, formData.sprintStartDate]);

  const toggleLeaveDate = (dateStr) => {
    const isAlreadyLeave = formData.leaveDates.includes(dateStr);
    if (!isAlreadyLeave) {
      if (availablePlanningHoursForNew < 8) {
        showAlert(
          `Cannot add leave day: Remaining planning hours is ${availablePlanningHoursForNew} hrs (less than the 8 hrs deducted for a leave day). All planning hours are already allocated to sprint tasks (${stagedHoursSum} hrs allocated of ${planningHoursNum} hrs). Please remove or adjust task hours first before adding leave days.`,
          'Cannot Add Leave Day'
        );
        return;
      }
    }

    setFormData((prev) => {
      const nextLeaveDates = isAlreadyLeave
        ? prev.leaveDates.filter((item) => item !== dateStr)
        : [...prev.leaveDates, dateStr];

      const leaveHours = String(nextLeaveDates.length * 8);

      let nextHolidayRemarks = prev.holidayRemarks;
      if (!isAlreadyLeave && (!nextHolidayRemarks || !nextHolidayRemarks.trim())) {
        const hMatch = holidaysInSprint.find((h) => h.date === dateStr);
        if (hMatch) {
          nextHolidayRemarks = `${hMatch.name} (${formatDateAndDay(hMatch.date)})`;
        }
      }

      return {
        ...prev,
        leaveDates: nextLeaveDates,
        leaveHours,
        holidayRemarks: nextHolidayRemarks,
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!canManageSprint) {
      showAlert('Access Restricted: Only Team Leads, Managers, Admins, and HR have permission to save or modify sprint plans.', 'Access Restricted', 'danger');
      return;
    }

    if (isClosing) {
      if (temporaryTasks.length === 0) {
        showAlert('No assigned tasks found to close for this sprint.', 'No Tasks Found');
        return;
      }

      for (let i = 0; i < temporaryTasks.length; i++) {
        const item = temporaryTasks[i];
        const actVal = item.actualHours !== undefined && item.actualHours !== null ? String(item.actualHours).trim() : '';
        if (actVal === '' || isNaN(Number(actVal))) {
          showAlert(`Please enter Actual Hours for: "${item.description || item.taskType || `Task #${i + 1}`}"`, 'Actual Hours Required');
          return;
        }
      }

      const totalActualHrs = closingTotalActualHours;
      const overallStatus = (totalActualHrs <= totalEstimatedHoursNum && totalActualHrs > 0) ? 'Completed' : 'In Progress';

      setConfirmDialog({
        title: 'Close Sprint Plan',
        message: `Are you sure you want to close this sprint plan for ${formData.employee || 'this employee'}?`,
        confirmText: 'Yes, Close Plan',
        variant: 'primary',
        onConfirm: () => {
          setConfirmDialog(null);
          onSubmit({
            ...formData,
            employee: formData.employee,
            assignee: formData.employee,
            assigned_employee: formData.employee,
            sprint: formData.sprint,
            sprint_duration: formData.sprint,
            tasks: temporaryTasks,
            actualHours: totalActualHrs,
            actual_hours: totalActualHrs,
            status: overallStatus,
            holidayRemarks: formData.holidayRemarks || '',
            holiday_remarks: formData.holidayRemarks || '',
            is_sprint_task: true,
            isSprintTask: true,
            totalHours: totalCapacityHours,
            leaveHours: leaveHoursNum,
            planningHours: planningHoursNum,
            sprintStartDate: formData.sprintStartDate,
            sprint_start_date: formData.sprintStartDate,
            sprintClosingDate: formData.sprintClosingDate,
            sprint_closing_date: formData.sprintClosingDate,
            due_date: formData.sprintClosingDate,
            leaveDates: formData.leaveDates,
            department: presetSprintInfo?.department || initialData?.department || '',
          });
          onClose();
        },
      });
      return;
    }

    if (!formData.employee || !String(formData.employee).trim()) {
      showAlert('Please select an assigned employee for the sprint plan.', 'Employee Required');
      return;
    }

    // Auto-save new custom task type if user entered one directly
    const currentTaskType = (currentTopic.taskType || '').trim();
    if (currentTaskType && currentTaskType.toLowerCase() !== 'thanu') {
      const isKnown = allTaskTypeOptions.some(
        (opt) => (typeof opt === 'object' ? opt.value : opt).toLowerCase() === currentTaskType.toLowerCase()
      );
      if (!isKnown) {
        const updated = [...customTaskTypes, currentTaskType];
        setCustomTaskTypes(updated);
        try {
          localStorage.setItem('mpx_sprint_custom_task_types', JSON.stringify(updated));
        } catch (err) {
          console.warn('Could not update custom task types in localStorage', err);
        }
      }
    }

    // Include temporary staged tasks + current input if filled
    const allTasksToSubmit = [...temporaryTasks];
    if (currentTopic.description && currentTopic.description.trim()) {
      if (availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId) {
        showAlert('Cannot add task: The employee has reached the planning hours limit (0 hrs remaining).', 'Planning Limit Reached');
        return;
      }
      if (!currentTaskType || !currentTaskType.trim()) {
        showAlert('Please select or add a Task Type for the entered description.', 'Task Type Required');
        return;
      }
      if (!currentTopic.priority || !currentTopic.priority.trim()) {
        showAlert('Please select a Priority for the entered task / topic.', 'Priority Required');
        return;
      }
      const enteredHours = Number(currentTopic.estimatedHours) || 0;
      if (enteredHours <= 0) {
        showAlert('Please enter valid estimated work hours greater than 0.', 'Invalid Estimated Hours');
        return;
      }
      allTasksToSubmit.push({
        id: currentTopic.editingStagedId || `staged-${Date.now()}`,
        rawId: currentTopic.rawId,
        taskType: currentTaskType.trim(),
        priority: currentTopic.priority || '',
        estimatedHours: enteredHours,
        description: currentTopic.description.trim(),
      });
    }

    if (allTasksToSubmit.length === 0) {
      showAlert('Please enter at least one task / topic and click "+ Add Another Task / Topic" or "Save Changes".', 'No Tasks Entered');
      return;
    }

    const totalEstimated = allTasksToSubmit.reduce((acc, t) => acc + (Number(t.estimatedHours) || 0), 0);
    if (totalEstimated > planningHoursNum) {
      showAlert(`Cannot save sprint tasks: Total estimated hours (${totalEstimated} hrs) exceeds the sprint planning hours (${planningHoursNum} hrs).`, 'Planning Hours Exceeded');
      return;
    }

    const executeFinalSubmit = () => {
      onSubmit({
        ...formData,
        employee: formData.employee,
        assignee: formData.employee,
        assigned_employee: formData.employee,
        sprint: formData.sprint,
        sprint_duration: formData.sprint,
        topics: allTasksToSubmit,
        originalTasks: (originalEmployeeTasks && originalEmployeeTasks.length > 0)
          ? originalEmployeeTasks
          : (initialData?.tasks || (initialData ? [initialData] : [])),
        isPersonEdit: Boolean(initialData?.isPersonEdit || (initialData?.tasks && initialData.tasks.length > 0)),
        description: allTasksToSubmit[0].description,
        taskType: allTasksToSubmit[0].taskType,
        priority: allTasksToSubmit[0].priority || '',
        estimatedHours: Number(allTasksToSubmit[0].estimatedHours) || 0,
        holidayRemarks: formData.holidayRemarks || '',
        holiday_remarks: formData.holidayRemarks || '',
        is_sprint_task: true,
        isSprintTask: true,
        totalHours: totalCapacityHours,
        leaveHours: leaveHoursNum,
        planningHours: planningHoursNum,
        sprintStartDate: formData.sprintStartDate,
        sprint_start_date: formData.sprintStartDate,
        sprintClosingDate: formData.sprintClosingDate,
        sprint_closing_date: formData.sprintClosingDate,
        due_date: formData.sprintClosingDate,
        leaveDates: formData.leaveDates,
        department: presetSprintInfo?.department || initialData?.department || '',
      });
      onClose();
    };

    if (initialData) {
      setConfirmDialog({
        title: 'Update Sprint Plan',
        message: `Are you sure you want to update and save changes to this sprint plan for ${formData.employee || 'this employee'}?`,
        confirmText: 'Yes, Update Plan',
        variant: 'primary',
        onConfirm: () => {
          setConfirmDialog(null);
          executeFinalSubmit();
        },
      });
      return;
    }

    executeFinalSubmit();
  };

  const isAddMode = !initialData;
  const shouldShowClosingDetails = false;

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isClosing
          ? `Sprint Close Details - ${formData.employee || 'Person'}`
          : initialData
          ? `Edit Sprint Tasks - ${formData.employee || 'Person'}`
          : presetSprintInfo
          ? `Add Tasks for Member (${presetSprintInfo.sprint || 'Sprint'})`
          : 'Add Sprint Plan'
      }
      subtitle={isClosing ? 'Complete sprint tasks by entering actual hours, leaves, bugs and remarks.' : undefined}
      maxWidth={isClosing ? 'max-w-5xl' : 'max-w-3xl'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* TOP ROW: DURATION, START DATE, EMPLOYEE - READ-ONLY ONCE SPRINT IS ADDED */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Sprint Duration"
            name="sprint"
            value={formData.sprint}
            onChange={handleChange}
            placeholder="Select sprint duration"
            options={
              formData.sprint && !['1 Week', '2 Weeks', '1 Month'].includes(formData.sprint)
                ? [{ label: formData.sprint, value: formData.sprint }, ...SPRINT_DURATION_OPTIONS]
                : SPRINT_DURATION_OPTIONS
            }
            required
            disabled={!isAddMode || Boolean(presetSprintInfo)}
          />

          <Input
            label="Sprint Starting Date"
            name="sprintStartDate"
            type="date"
            min={isAddMode && !presetSprintInfo ? (() => {
              const now = new Date();
              return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            })() : undefined}
            value={formData.sprintStartDate}
            onChange={handleChange}
            required
            disabled={!isAddMode || Boolean(presetSprintInfo)}
          />

          <Select
            label="Assigned Employee"
            name="employee"
            value={formData.employee}
            onChange={handleChange}
            placeholder={initialData ? undefined : "Select an employee"}
            options={
              initialData?.isSingleEmployeeEdit && formData.employee
                ? [{ label: formData.employee, value: formData.employee }]
                : employeeOptions
            }
            required
            disabled={isClosing || Boolean(initialData?.isSingleEmployeeEdit)}
          />
        </div>

        {shouldShowClosingDetails && (
          <div className="p-4 rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50/40 dark:bg-primary-950/20 space-y-3">
            <h4 className="text-xs font-medium uppercase tracking-wider text-primary-700 dark:text-cyan-400">
              Sprint Close Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                label="Actual Hours"
                name="actualHours"
                type="number"
                disabled={!canManageSprint}
                value={formData.actualHours}
                onChange={canManageSprint ? handleChange : undefined}
                placeholder="Actual worked hrs"
                required={isClosing}
              />
              <Input
                label="Bugs"
                name="bugs"
                disabled={!canManageSprint}
                value={formData.bugs}
                onChange={canManageSprint ? handleChange : undefined}
                placeholder="e.g. 0 bugs or BUG-101"
              />
              <Input
                label="Remarks"
                name="remarks"
                disabled={!canManageSprint}
                value={formData.remarks}
                onChange={canManageSprint ? handleChange : undefined}
                placeholder="Closing feedback..."
              />
              <Select
                label="Sprint Task Status"
                name="status"
                disabled={!canManageSprint}
                value={formData.status}
                onChange={canManageSprint ? handleChange : undefined}
                placeholder="Select status"
                options={isClosing || showCompletionFields ? SPRINT_CLOSE_STATUS_OPTIONS : STATUS_OPTIONS}
              />
            </div>
          </div>
        )}

        {/* REAL-TIME HOURS SUMMARY BADGES */}
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Total Capacity:</span>
            <span className="font-extrabold text-slate-800 dark:text-slate-200">{totalCapacityHours} hrs</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Leave Hours:</span>
            <span className="font-extrabold text-slate-800 dark:text-slate-200">
              {leaveHoursNum} hrs ({formData.leaveDates.length} days)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Planning Hours:</span>
            <span className="font-extrabold text-slate-800 dark:text-slate-200">{planningHoursNum} hrs</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Total Estimated:</span>
            <span className="font-extrabold text-slate-800 dark:text-slate-200">{totalEstimatedHoursNum} hrs</span>
          </div>
          {isClosing && (
            <div className="flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400">Total Actual:</span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200">
                {closingTotalActualHours} hrs
              </span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Remaining Planning:</span>
            <span className={`font-extrabold ${remainingPlanningHoursNum <= 0 ? 'text-rose-600 dark:text-rose-400 font-black' : 'text-slate-800 dark:text-slate-200'}`}>
              {remainingPlanningHoursNum} hrs
            </span>
          </div>
        </div>

        {/* CLOSING MODE: ASSIGNED TASKS WITH ACTUAL HOURS, BUGS, REMARKS COLUMNS */}
        {isClosing ? (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h4 className="text-xs font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Closing Task Details
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Assigned sprint tasks for {formData.employee || 'Employee'}. Enter actual hours, bugs, and remarks to close.
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-cyan-300 border border-primary-200 dark:border-primary-800">
                {temporaryTasks.length} {temporaryTasks.length === 1 ? 'Assigned Task' : 'Assigned Tasks'}
              </span>
            </div>

            {temporaryTasks.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 italic">
                No assigned tasks found for this sprint plan.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase tracking-wider font-extrabold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-2.5 px-2.5 w-10 text-center">#</th>
                      <th className="py-2.5 px-3 min-w-[120px]">Task Type</th>
                      <th className="py-2.5 px-3 min-w-[200px]">Description [Specific Topic]</th>
                      <th className="py-2.5 px-2 w-20 text-center">Priority</th>
                      <th className="py-2.5 px-2 w-20 text-center font-mono">Est. Hrs</th>
                      <th className="py-2.5 px-2 min-w-[105px] text-center font-mono">Actual Hours *</th>
                      <th className="py-2.5 px-2 min-w-[115px]">Bugs</th>
                      <th className="py-2.5 px-2 min-w-[150px]">Remarks</th>
                      <th className="py-2.5 px-3 w-28 text-center whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {temporaryTasks.map((t, idx) => {
                      const est = Number(t.estimatedHours) || 0;
                      const actRaw = t.actualHours !== undefined && t.actualHours !== null ? String(t.actualHours) : '';
                      const hasAct = actRaw.trim() !== '' && !isNaN(Number(actRaw));
                      const act = hasAct ? Number(actRaw) : null;
                      const isDelivered = act !== null && act <= est;

                      return (
                        <tr key={t.id || idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-2.5 px-2.5 text-center font-bold text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                              {t.taskType || 'Project'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-800 dark:text-slate-100 font-semibold text-xs">
                            <div className="line-clamp-2" title={t.description}>
                              {t.description || <span className="text-slate-400 italic">No description</span>}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            {t.priority ? (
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
                            ) : (
                              <span className="text-[10px] text-slate-400 font-medium">-</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                            {est}
                          </td>
                          <td className="py-2.5 px-2">
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              disabled={!canManageSprint}
                              required
                              value={actRaw}
                              onChange={canManageSprint ? (e) => handleClosingTaskChange(idx, 'actualHours', e.target.value) : undefined}
                              placeholder="Act hrs"
                              className={`w-full text-center font-mono font-bold rounded-lg border py-1 px-2 text-xs ${
                                canManageSprint
                                  ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/40'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 cursor-not-allowed opacity-90'
                              }`}
                            />
                          </td>
                          <td className="py-2.5 px-2">
                            <input
                              type="text"
                              disabled={!canManageSprint}
                              value={t.bugs || ''}
                              onChange={canManageSprint ? (e) => handleClosingTaskChange(idx, 'bugs', e.target.value) : undefined}
                              placeholder="e.g. 0 or BUG-1"
                              className={`w-full rounded-lg border py-1 px-2 text-xs ${
                                canManageSprint
                                  ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/40'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 cursor-not-allowed opacity-90'
                              }`}
                            />
                          </td>
                          <td className="py-2.5 px-2">
                            <input
                              type="text"
                              disabled={!canManageSprint}
                              value={cleanRemarksValue(t.remarks)}
                              onChange={canManageSprint ? (e) => handleClosingTaskChange(idx, 'remarks', e.target.value) : undefined}
                              placeholder="-"
                              className={`w-full rounded-lg border py-1 px-2 text-xs ${
                                canManageSprint
                                  ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/40'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 cursor-not-allowed opacity-90'
                              }`}
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {act === null ? (
                              <span className="text-slate-300 dark:text-slate-600 font-mono text-xs">-</span>
                            ) : isDelivered ? (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                Completed
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                                In Progress
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* REGULAR ADD / EDIT TASK TOPIC FORM */
          <>
            {/* INLINE PREVIOUS SPRINT TASKS PANEL FOR SELECTED EMPLOYEE */}
            {formData.employee && availableCarryForwardTasks.length > 0 && !isClosing && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 text-black dark:text-white font-black text-xs uppercase tracking-wider">
                      <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                      <span>Previous Sprint Tasks</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-black dark:bg-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 shadow-2xs">
                      For: {formData.employee}
                    </span>
                    {activeCarryForwardSprint && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
                        From: {activeCarryForwardSprint.sprintName} ({formatDateDMY(activeCarryForwardSprint.sprintStartDate)} - {formatDateDMY(activeCarryForwardSprint.sprintClosingDate)})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleToggleSelectAllCarryForward}
                      disabled={selectableCarryForwardTasks.length === 0}
                      className="text-xs font-bold text-black dark:text-white hover:underline cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isAllCarryForwardSelected ? 'Deselect All' : 'Select All'}
                    </button>
                    <button
                      type="button"
                      disabled={selectedCarryForwardIds.length === 0}
                      onClick={handleConfirmCarryForward}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg text-white transition-all shadow-xs ${
                        selectedCarryForwardIds.length === 0
                          ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                          : 'bg-black hover:bg-slate-800 active:scale-95 cursor-pointer'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Carry Forward Selected ({selectedCarryForwardIds.length})</span>
                    </button>
                  </div>
                </div>

                {/* Previous Tasks Table */}
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 max-h-60 overflow-y-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/90 text-[10px] uppercase tracking-wider font-extrabold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2.5 px-2.5 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={isAllCarryForwardSelected}
                            onChange={handleToggleSelectAllCarryForward}
                            disabled={selectableCarryForwardTasks.length === 0}
                            aria-label="Select all previous sprint tasks"
                            className="w-3.5 h-3.5 rounded border-slate-300 text-black focus:ring-black accent-black cursor-pointer disabled:cursor-not-allowed"
                          />
                        </th>
                        <th className="py-2.5 px-3 min-w-[120px]">Task Type</th>
                        <th className="py-2.5 px-3 min-w-[200px]">Description</th>
                        <th className="py-2.5 px-2 w-20 text-center">Priority</th>
                        <th className="py-2.5 px-2 w-20 text-center font-mono">Est. Hrs</th>
                        <th className="py-2.5 px-3 w-28 text-center">Prev. Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                      {availableCarryForwardTasks.map((t) => {
                        const isSelected = selectedCarryForwardIds.includes(t.id);
                        const isAlready = t.isAlreadyAdded;

                        return (
                          <tr
                            key={t.id}
                            onClick={() => handleToggleTaskSelection(t.id, isAlready)}
                            className={`transition-colors ${
                              isAlready
                                ? 'bg-slate-50/60 dark:bg-slate-800/30 text-slate-400 cursor-not-allowed opacity-75'
                                : isSelected
                                ? 'bg-slate-100 dark:bg-slate-800/60 cursor-pointer font-medium'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer'
                            }`}
                          >
                            <td className="py-2.5 px-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={isAlready}
                                onChange={() => handleToggleTaskSelection(t.id, isAlready)}
                                aria-label={`Select task ${t.description}`}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-black focus:ring-black accent-black cursor-pointer disabled:cursor-not-allowed"
                              />
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-700 dark:text-slate-300">
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                                {t.taskType || 'Project'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-800 dark:text-slate-100 font-medium">
                              <div className="line-clamp-2" title={t.description}>
                                {t.description}
                              </div>
                              {isAlready && (
                                <span className="inline-block mt-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                  Already in current sprint
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              {t.priority ? (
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
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                              {t.estimatedHours || 0}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                  String(t.status).toLowerCase().includes('completed') || String(t.status).toLowerCase().includes('delivered')
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                    : String(t.status).toLowerCase().includes('progress')
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                              >
                                {t.status || 'Pending'}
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

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {initialData ? 'Add / Edit Sprint Tasks' : 'Task / Topic Entry'}
                </h4>
                {initialData && !initialData.isPersonEdit && !initialData.tasks && (
                  <span className="text-[11px] text-slate-400">
                    Single task edit mode
                  </span>
                )}
              </div>



              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div ref={taskTypeContainerRef} className="relative w-full space-y-1 z-30">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Task Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={currentTopic.taskType || ''}
                      disabled={availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId}
                      onChange={(e) => {
                        handleCurrentTopicChange('taskType', e.target.value);
                        setIsTaskTypeDropdownOpen(true);
                      }}
                      onFocus={() => {
                        if (availablePlanningHoursForNew > 0 || currentTopic.editingStagedId) {
                          setIsTaskTypeDropdownOpen(true);
                        }
                      }}
                      onClick={() => {
                        if (availablePlanningHoursForNew > 0 || currentTopic.editingStagedId) {
                          setIsTaskTypeDropdownOpen(true);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (filteredTaskTypes.length > 0 && taskTypeHighlightedIndex >= 0 && filteredTaskTypes[taskTypeHighlightedIndex]) {
                            const opt = filteredTaskTypes[taskTypeHighlightedIndex];
                            handleSelectTaskTypeOption(typeof opt === 'object' ? opt.value : opt);
                          }
                          setIsTaskTypeDropdownOpen(false);
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setIsTaskTypeDropdownOpen(false);
                        } else if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          setIsTaskTypeDropdownOpen(true);
                          setTaskTypeHighlightedIndex((prev) =>
                            prev < filteredTaskTypes.length - 1 ? prev + 1 : 0
                          );
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          setIsTaskTypeDropdownOpen(true);
                          setTaskTypeHighlightedIndex((prev) =>
                            prev > 0 ? prev - 1 : filteredTaskTypes.length - 1
                          );
                        }
                      }}
                      placeholder="e.g. Review & Testing"
                      className="w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-primary-500 dark:focus:border-cyan-500 px-3 py-1.5 pr-8 text-xs text-slate-900 dark:text-slate-100 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsTaskTypeDropdownOpen((prev) => !prev);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isTaskTypeDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {/* Floating searchable dropdown */}
                  {isTaskTypeDropdownOpen && filteredTaskTypes.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl py-1 z-50 text-xs">
                      {filteredTaskTypes.map((opt, idx) => {
                        const val = typeof opt === 'object' ? opt.value : opt;
                        const lbl = typeof opt === 'object' ? opt.label : opt;
                        const isSelected = String(currentTopic.taskType || '').trim().toLowerCase() === String(val).toLowerCase();
                        const isHighlighted = idx === taskTypeHighlightedIndex;
                        const isCustom = customTaskTypes.some(
                          (ct) => String(ct || '').trim().toLowerCase() === String(val).toLowerCase()
                        );

                        return (
                          <button
                            key={idx}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectTaskTypeOption(val);
                            }}
                            onMouseEnter={() => setTaskTypeHighlightedIndex(idx)}
                            className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between transition-colors cursor-pointer group/item ${
                              isSelected
                                ? 'bg-primary-50 text-primary-600 font-bold'
                                : isHighlighted
                                ? 'bg-slate-100 text-slate-900'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>{lbl}</span>
                            <div className="flex items-center gap-1.5">
                              {isCustom && (
                                <span
                                  role="button"
                                  tabIndex={0}
                                  onMouseDown={(e) => handleDeleteCustomType(e, val)}
                                  title="Delete custom task type"
                                  className="p-0.5 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover/item:opacity-100"
                                >
                                  <X className="w-3 h-3" />
                                </span>
                              )}
                              {isSelected && <Check className="w-3.5 h-3.5 text-primary-600 stroke-[2.5]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <Select
                  label="Priority"
                  placeholder="Select Priority"
                  value={currentTopic.priority}
                  onChange={(e) => handleCurrentTopicChange('priority', e.target.value)}
                  options={PRIORITY_OPTIONS}
                  disabled={availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId}
                />

                <Input
                  label="Estimated Hours"
                  type="number"
                  value={currentTopic.estimatedHours}
                  onChange={(e) => handleCurrentTopicChange('estimatedHours', e.target.value)}
                  placeholder={
                    availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId
                      ? '0 hrs'
                      : `${availablePlanningHoursForNew} hrs`
                  }
                  min="1"
                  max={availablePlanningHoursForNew > 0 ? availablePlanningHoursForNew : undefined}
                  disabled={availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId}
                  required={temporaryTasks.length === 0}
                />
              </div>

              <div>
                <Input
                  label="Description [Specific Topic]"
                  value={currentTopic.description}
                  onChange={(e) => handleCurrentTopicChange('description', e.target.value)}
                  placeholder="Enter specific topic or task description"
                  disabled={availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId}
                  required={temporaryTasks.length === 0}
                />
              </div>

              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  onClick={handleAddTopicToList}
                  disabled={availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-all ${
                    availablePlanningHoursForNew <= 0 && !currentTopic.editingStagedId
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-60'
                      : 'text-primary-600 dark:text-cyan-400 hover:text-primary-700 dark:hover:text-cyan-300 bg-primary-50 dark:bg-primary-950/60 hover:bg-primary-100 border-primary-200 dark:border-primary-800 shadow-2xs cursor-pointer'
                  }`}
                  title=""
                >
                  <Plus className="w-4 h-4" />
                  {currentTopic.editingStagedId ? 'Update Task in List' : 'Add Another Task / Topic'}
                </button>
              </div>
            </div>

            {/* TEMPORARY STAGED TASKS SECTION (DISPLAYED BELOW THE FORM) */}
            {temporaryTasks.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      {initialData ? `Tasks for ${formData.employee || 'Employee'}` : 'Tasks Added for this Sprint'}
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-cyan-400 border border-primary-200 dark:border-primary-800">
                      {temporaryTasks.length} {temporaryTasks.length === 1 ? 'task' : 'tasks'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Total Staged: {stagedHoursSum} hrs
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-2xs max-h-56 overflow-y-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 sticky top-0 backdrop-blur-xs">
                      <tr>
                        <th className="py-2 px-3 w-10 text-center">#</th>
                        <th className="py-2 px-3 w-28 whitespace-nowrap">Task Type</th>
                        <th className="py-2 px-3 min-w-[200px]">Description [Specific Topic]</th>
                        <th className="py-2 px-2.5 text-center w-20">Priority</th>
                        <th className="py-2 px-2.5 text-center w-20">Est. Hrs</th>
                        <th className="py-2 px-2.5 text-center w-20">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                      {temporaryTasks.map((task, idx) => (
                        <tr
                          key={task.id || idx}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="py-2 px-3 text-center font-bold text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {task.taskType}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-900 dark:text-slate-100">
                            {task.description}
                          </td>
                          <td className="py-2 px-2.5 text-center">
                            {task.priority ? (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                  String(task.priority).toLowerCase() === 'high' || String(task.priority).toLowerCase() === 'urgent'
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                    : String(task.priority).toLowerCase() === 'low'
                                    ? 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {['high', 'medium', 'low', 'urgent'].includes(String(task.priority).toLowerCase())
                                  ? String(task.priority).charAt(0).toUpperCase() + String(task.priority).slice(1).toLowerCase()
                                  : task.priority}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-medium">-</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                            {task.estimatedHours} hrs
                          </td>
                          <td className="py-2 px-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditTemporaryTask(idx)}
                                className="p-1 rounded text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/40 transition-colors cursor-pointer"
                                title="Edit this task"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveTemporaryTask(idx)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                title="Remove task"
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
              </div>
            )}
          </>
        )}

        {/* LEAVE DAYS & HOLIDAYS SELECTION BY DATE AND DAY (Monday to Friday) */}
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Select Leave Days & Holidays (Monday to Friday)
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Toggle dates to apply leave days / holidays (8 hours deducted per day).
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900">
                Leave / Holiday: {formData.leaveDates.length} day(s) ({leaveHoursNum} hrs)
              </span>
            </div>
          </div>

          {workdaysByWeek.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Select valid sprint start date to view workdays.</p>
          ) : (
            <div className="space-y-2.5">
              {workdaysByWeek.map((weekDays, weekIdx) => (
                <div key={weekIdx} className="space-y-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Week {weekIdx + 1} (Monday - Friday)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {weekDays.map((dateStr) => {
                      const isSelected = formData.leaveDates.includes(dateStr);
                      const holidayInfo = holidaysInSprint.find((h) => h.date === dateStr);
                      const dObj = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
                      const dayName = !isNaN(dObj.getTime())
                        ? dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short' })
                        : 'DAY';
                      const monthDay = !isNaN(dObj.getTime())
                        ? `${String(dObj.getDate()).padStart(2, '0')} ${dObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short' })}`
                        : dateStr;

                      const isLeaveBlocked = !isAddMode || (!isSelected && availablePlanningHoursForNew < 8);
                      return (
                        <button
                          key={dateStr}
                          type="button"
                          disabled={isLeaveBlocked}
                          onClick={() => isAddMode && toggleLeaveDate(dateStr)}
                          title={
                            !isSelected && availablePlanningHoursForNew < 8
                              ? 'Cannot add leave day: Remaining planning hours is 0 hrs (all hours allocated to sprint tasks)'
                              : holidayInfo
                              ? `Official Holiday: ${holidayInfo.name}`
                              : undefined
                          }
                          className={`px-2 py-1.5 rounded-lg border text-center transition-all relative ${
                            isSelected
                              ? 'bg-rose-600 text-white border-rose-600 shadow-sm font-bold cursor-pointer'
                              : isLeaveBlocked
                              ? 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 dark:text-slate-600 border-slate-200 dark:border-slate-800 cursor-not-allowed opacity-50'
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
                              🎉 {holidayInfo.name}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* REMARKS OF HOLIDAYS FIELD */}
          <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                Remarks of Holidays & Leaves
              </label>
              {holidaysInSprint.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const autoText = holidaysInSprint.map((h) => `${h.name} (${formatDateAndDay(h.date)})`).join(', ');
                    setFormData((prev) => ({
                      ...prev,
                      holidayRemarks: prev.holidayRemarks ? `${prev.holidayRemarks}, ${autoText}` : autoText,
                    }));
                  }}
                  className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  + Auto-fill holiday remarks
                </button>
              )}
            </div>
            <Input
              name="holidayRemarks"
              value={formData.holidayRemarks || ''}
              onChange={handleChange}
              disabled={!isAddMode}
              placeholder={
                holidaysInSprint.length > 0
                  ? `e.g. ${holidaysInSprint.map((h) => `${h.name} holiday`).join(', ')}`
                  : 'Enter remarks of holidays or leaves during this sprint...'
              }
            />
          </div>
        </div>

        {/* MODAL ACTION BUTTONS */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" size="md" onClick={onClose} type="button">
            Cancel
          </Button>
          {canManageSprint ? (
            <Button variant="primary" size="md" type="submit">
              {isClosing ? 'Submit Sprint Close' : initialData ? 'Save Changes' : 'Add to Sprint'}
            </Button>
          ) : (
            <span className="text-xs text-rose-500 font-semibold px-2">
              View-only mode: Unauthorized to modify sprint plans
            </span>
          )}
        </div>
      </form>
    </Modal>

      {/* CARRY FORWARD TASKS FROM PREVIOUS SPRINT POPUP MODAL */}
      {isCarryForwardOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm transition-opacity"
              onClick={() => setIsCarryForwardOpen(false)}
            />

            {/* Modal Dialog Box */}
            <div
              className="relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl overflow-hidden z-10 flex flex-col my-auto max-h-[92vh] border border-slate-200 dark:border-slate-800 shadow-2xl transition-all duration-300 animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-indigo-50/80 via-sky-50/40 to-transparent dark:from-indigo-950/40 dark:via-sky-950/20 dark:to-transparent shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm shrink-0">
                    <RotateCcw className="w-5 h-5 stroke-[2.5]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-medium text-slate-900 dark:text-white">
                        Carry Forward Tasks from Previous Sprint
                      </h3>
                      {activeCarryForwardSprint ? (
                        <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          {activeCarryForwardSprint.sprintName} ({formatDateDMY(activeCarryForwardSprint.sprintClosingDate || activeCarryForwardSprint.sprintStartDate)})
                        </span>
                      ) : null}

                      {/* Employee Selector: when clicked and add employee then show task of that employee */}
                      <div className="flex items-center gap-1.5 ml-1">
                        <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <select
                          value={formData.employee || ''}
                          onChange={(e) => {
                            const emp = e.target.value;
                            setFormData((prev) => ({ ...prev, employee: emp }));
                            setSelectedCarryForwardIds([]);
                          }}
                          className="text-xs font-bold py-1 px-2.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 text-indigo-900 dark:text-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                        >
                          <option value="">Select Employee...</option>
                          {employeeOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {formData.employee && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Showing latest closed sprint tasks for <strong className="text-slate-800 dark:text-slate-200">{formData.employee}</strong>. Select tasks to carry forward.
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCarryForwardOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Close"
                >
                  <X className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>

              {/* Toolbar: Search, Employee Badge/Filter, Select All Toggle */}
              {activeCarryForwardSprint && availableCarryForwardTasks.length > 0 && (
                <div className="p-3 sm:px-5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                  <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={carryForwardSearch}
                        onChange={(e) => setCarryForwardSearch(e.target.value)}
                        placeholder="Search description, task type..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                      />
                    </div>


                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleSelectAllCarryForward}
                      disabled={selectableCarryForwardTasks.length === 0}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isAllCarryForwardSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                      } ${
                        selectableCarryForwardTasks.length === 0
                          ? 'opacity-50 cursor-not-allowed'
                          : ''
                      }`}
                    >
                      {isAllCarryForwardSelected ? (
                        <CheckSquare className="w-3.5 h-3.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                      {isAllCarryForwardSelected
                        ? 'Deselect All'
                        : `Select All (${selectableCarryForwardTasks.length})`}
                    </button>
                  </div>
                </div>
              )}

              {/* Modal Body / Table */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                {!activeCarryForwardSprint || closedSprintsInfo.allClosedSprints.length === 0 ? (
                  <div className="text-center py-12 space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      No Closed Sprints Found
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                      No closed sprint records were found to carry forward from. Once you close a sprint plan, its tasks will automatically appear here.
                    </p>
                  </div>
                ) : !formData.employee ? (
                  <div className="text-center py-12 space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-cyan-400 flex items-center justify-center">
                      <User className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      Select an Employee
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                      Please select an employee from the dropdown above to view and carry forward their tasks from the previous closed sprint.
                    </p>
                  </div>
                ) : filteredCarryForwardTasks.length === 0 ? (
                  <div className="text-center py-10 space-y-2 text-xs text-slate-400">
                    <p className="font-semibold text-slate-600 dark:text-slate-300">
                      {formData.employee
                        ? `No previous sprint tasks found for ${formData.employee} in the latest closed sprint.`
                        : 'No tasks matched your search or employee filter.'}
                    </p>
                    {carryForwardSearch && (
                      <button
                        type="button"
                        onClick={() => setCarryForwardSearch('')}
                        className="text-indigo-600 hover:underline font-bold"
                      >
                        Clear search filter
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-slate-100/90 dark:bg-slate-800/90 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 sticky top-0 backdrop-blur-xs">
                        <tr>
                          <th className="py-2.5 px-3 w-12 text-center">
                            <input
                              type="checkbox"
                              checked={isAllCarryForwardSelected}
                              onChange={handleToggleSelectAllCarryForward}
                              disabled={selectableCarryForwardTasks.length === 0}
                              title="Select / Deselect all visible tasks"
                              aria-label="Select / Deselect all visible tasks"
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
                            />
                          </th>
                          <th className="py-2.5 px-2 w-10 text-center">#</th>
                          <th className="py-2.5 px-3 w-36 whitespace-nowrap">Employee</th>
                          <th className="py-2.5 px-3 w-28 whitespace-nowrap">Task Type</th>
                          <th className="py-2.5 px-3 min-w-[220px]">Description [Specific Topic]</th>
                          <th className="py-2.5 px-2.5 text-center w-20">Priority</th>
                          <th className="py-2.5 px-2.5 text-center w-20">Est. Hrs</th>
                          <th className="py-2.5 px-3 text-center w-28">Prev Status</th>
                          <th className="py-2.5 px-3 text-center w-28">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                        {filteredCarryForwardTasks.map((task, idx) => {
                          const isSelected = selectedCarryForwardIds.includes(task.id);
                          const isAlready = task.isAlreadyAdded;

                          return (
                            <tr
                              key={task.id}
                              onClick={() =>
                                !isAlready && handleToggleTaskSelection(task.id, isAlready)
                              }
                              className={`transition-colors ${
                                isAlready
                                  ? 'bg-slate-50/60 dark:bg-slate-800/30 opacity-60 cursor-not-allowed'
                                  : isSelected
                                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/60 cursor-pointer'
                                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50 cursor-pointer'
                              }`}
                            >
                              <td
                                className="py-2.5 px-3 text-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={isAlready}
                                  onChange={() => handleToggleTaskSelection(task.id, isAlready)}
                                  aria-label={`Select task ${task.description}`}
                                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
                                />
                              </td>
                              <td className="py-2.5 px-2 text-center font-bold text-slate-400">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                {task.employee}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                  {task.taskType}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                                <div className="line-clamp-2" title={task.description}>
                                  {task.description}
                                </div>
                              </td>
                              <td className="py-2.5 px-2.5 text-center">
                                {task.priority ? (
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                      String(task.priority).toLowerCase() === 'high' || String(task.priority).toLowerCase() === 'urgent'
                                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                        : String(task.priority).toLowerCase() === 'low'
                                        ? 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    {['high', 'medium', 'low', 'urgent'].includes(String(task.priority).toLowerCase())
                                      ? String(task.priority).charAt(0).toUpperCase() + String(task.priority).slice(1).toLowerCase()
                                      : task.priority}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400 font-medium">-</span>
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                                {task.estimatedHours} hrs
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                    task.status === 'Completed' || task.status === 'Delivered'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                  }`}
                                >
                                  {task.status === 'Completed' || task.status === 'Delivered' ? 'Completed' : 'In Progress'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                {isAlready ? (
                                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                    Already in Sprint
                                  </span>
                                ) : isSelected ? (
                                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-black bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                    Selected
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    Click to select
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span>
                    Selected:{' '}
                    <strong className="text-indigo-600 dark:text-indigo-400 font-extrabold">
                      {selectedCarryForwardIds.length}
                    </strong>{' '}
                    task{selectedCarryForwardIds.length === 1 ? '' : 's'}
                    {formData.employee ? (
                      <span className="text-slate-700 dark:text-slate-200 font-semibold">
                        {' '}for {formData.employee}
                      </span>
                    ) : ''}
                  </span>
                  {availableCarryForwardTasks.some((t) => t.isAlreadyAdded) && (
                    <span className="text-slate-400 ml-2">
                      (
                      {availableCarryForwardTasks.filter((t) => t.isAlreadyAdded).length} duplicate task
                      {availableCarryForwardTasks.filter((t) => t.isAlreadyAdded).length > 1
                        ? 's'
                        : ''}{' '}
                      skipped to prevent duplicate records)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsCarryForwardOpen(false)}
                    className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedCarryForwardIds.length === 0}
                    onClick={handleConfirmCarryForward}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl text-white transition-all shadow-sm ${
                      selectedCarryForwardIds.length === 0
                        ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 cursor-pointer'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                    Carry Forward Selected ({selectedCarryForwardIds.length})
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Confirmation Dialog for Delete, Update & Notices */}
      <ConfirmDialog
        isOpen={Boolean(confirmDialog)}
        onClose={() => setConfirmDialog(null)}
        onConfirm={confirmDialog?.onConfirm}
        title={confirmDialog?.title}
        subtitle={confirmDialog?.subtitle || 'Confirmation required'}
        message={confirmDialog?.message}
        confirmText={confirmDialog?.confirmText || 'Yes, Delete'}
        cancelText={confirmDialog?.cancelText || 'No, Cancel'}
        warningText={confirmDialog?.warningText || 'This action cannot be revert back.'}
        showCancel={confirmDialog?.showCancel !== undefined ? confirmDialog.showCancel : true}
        showWarning={confirmDialog?.showWarning !== undefined ? confirmDialog.showWarning : true}
        variant={confirmDialog?.variant || 'danger'}
        isLoading={confirmDialog?.isLoading || false}
      />
    </>
  );
};

export default SprintTaskModal;

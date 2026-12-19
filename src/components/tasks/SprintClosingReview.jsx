import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { updateTask, addTask } from '../../store/slices/taskSlice';
import { updateSprintTask, addSprintTask } from '../../store/slices/sprintSlice';
import { taskService } from '../../services/taskService';
import Button from '../common/Button';
import {
  Calendar,
  ArrowLeft,
  Lock,
  Check,
  RotateCcw,
  ChevronDown,
  X,
  Plus,
  Trash2,
} from '@/icons/pageIcons';
import {
  calculateClosingFriday,
  getSprintCapacityHours,
  formatDateAndDay,
  formatLeaveDateShort,
  sanitizeTaskType,
  canUserManageSprint,
  getSprintWorkdaysList,
  snapToMonday,
} from '../../utils/helpers';
import { useAuth } from '../../hooks/useAuth';

const STATUS_OPTIONS = [
  { label: 'Completed', value: 'Completed' },
  { label: 'In Progress', value: 'In Progress' },
];

const EXTRA_TASK_TYPE_OPTIONS = [
  'Review & Testing',
  'Project Support',
  'General Meeting',
  'Development',
  'Bug Fixing',
  'Client Meeting',
  'Documentation',
  'Deployment',
];

export const SprintClosingReview = ({
  sprintGroup = null,
  sprintKey: propSprintKey = '',
  onBack = null,
  onClosed = null,
  showNavTabs = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { sprintKey: routeSprintKey, sprintName: routeSprintName } = useParams();

  const { user } = useAuth();
  const reduxUser = useSelector((state) => state.auth?.user);
  const currentUser = user || reduxUser;
  const reduxEmployees = useSelector((state) => state.employees?.employees || []);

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

  const reduxTasks = useSelector((state) => state.tasks.tasks);

  const rawKey =
    propSprintKey ||
    sprintGroup?.sprintKey ||
    routeSprintKey ||
    location.state?.sprintKey ||
    routeSprintName ||
    '';
  const decodedKey = decodeURIComponent(rawKey);

  // Extract sprintName and startDate from decodedKey (format: "2 Weeks__2026-11-16" or similar)
  const [sprintDurationFromKey, startDateFromKey] = decodedKey.includes('__')
    ? decodedKey.split('__')
    : [decodedKey, ''];

  const sprintName =
    sprintGroup?.sprintName ||
    location.state?.sprintName ||
    sprintDurationFromKey ||
    '2 Weeks';
  const sprintStartDate =
    sprintGroup?.sprintStartDate ||
    location.state?.sprintStartDate ||
    startDateFromKey ||
    '';
  const cleanStartDate = String(
    sprintStartDate ||
    sprintGroup?.sprintStartDate ||
    location.state?.sprintStartDate ||
    startDateFromKey ||
    ''
  ).slice(0, 10);
  const sprintClosingDate =
    sprintGroup?.sprintClosingDate ||
    location.state?.sprintClosingDate ||
    (sprintStartDate ? calculateClosingFriday(sprintStartDate, sprintName) : '');
  const monthName =
    sprintGroup?.month ||
    location.state?.month ||
    (sprintStartDate
      ? new Date(`${String(sprintStartDate).slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', {
 timeZone: 'Asia/Kolkata',          month: 'long',
        })
      : 'Sprint');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Initial candidate tasks from sprintGroup, state, or redux
  const initialSprintTasks = useMemo(() => {
    if (sprintGroup?.tasks && Array.isArray(sprintGroup.tasks) && sprintGroup.tasks.length > 0) {
      return sprintGroup.tasks;
    }
    if (location.state?.tasks && Array.isArray(location.state.tasks) && location.state.tasks.length > 0) {
      return location.state.tasks;
    }
    return (reduxTasks || []).filter((t) => {
      const dur = String(t.sprint || t.sprint_duration || '').trim();
      const rawStart = String(t.sprintStartDate || t.sprint_start_date || '').slice(0, 10);
      if (sprintStartDate) {
        return dur === sprintName && rawStart === sprintStartDate;
      }
      return dur === sprintName;
    });
  }, [sprintGroup?.tasks, location.state?.tasks, reduxTasks, sprintName, sprintStartDate]);

  const isSprintAlreadyClosed = useMemo(() => {
    try {
      const closedList = JSON.parse(localStorage.getItem('mpx_closed_sprints') || '[]');
      if (Array.isArray(closedList)) {
        const testKeys = [
          sprintGroup?.sprintKey,
          cleanStartDate ? `${sprintName}__${cleanStartDate}` : null,
          sprintName,
        ].filter(Boolean);
        if (testKeys.some((k) => closedList.includes(k))) return true;
      }
    } catch {}
    return Boolean(
      sprintGroup?.isClosed ||
      sprintGroup?.isSprintClosed ||
      initialSprintTasks?.some((t) => t.isClosed || t.status === 'closed')
    );
  }, [sprintGroup, sprintName, cleanStartDate, initialSprintTasks]);

  // Editable state for tasks
  const [closingTasks, setClosingTasks] = useState([]);
  const [openLeaveDropdownEmp, setOpenLeaveDropdownEmp] = useState(null);
  const [leaveDropdownPos, setLeaveDropdownPos] = useState(null);
  const leaveCloseTimeoutRef = useRef(null);
  const activeLeaveTriggerElRef = useRef(null);

  const updateLeaveDropdownPosition = (el) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dropdownWidth = 270;
    const dropdownHeight = 290;

    let left = rect.left + rect.width / 2 - dropdownWidth / 2;
    if (left < 10) left = 10;
    if (left + dropdownWidth > window.innerWidth - 10) {
      left = Math.max(10, window.innerWidth - dropdownWidth - 10);
    }

    let top = rect.bottom + 6;
    if (top + dropdownHeight > window.innerHeight - 10 && rect.top - dropdownHeight - 6 >= 10) {
      top = rect.top - dropdownHeight - 6;
    }

    setLeaveDropdownPos({ top, left });
  };

  const handleOpenLeaveDropdown = (empName, el) => {
    if (leaveCloseTimeoutRef.current) {
      clearTimeout(leaveCloseTimeoutRef.current);
      leaveCloseTimeoutRef.current = null;
    }
    activeLeaveTriggerElRef.current = el;
    updateLeaveDropdownPosition(el);
    setOpenLeaveDropdownEmp(empName);
  };

  const handleScheduleCloseLeaveDropdown = () => {
    if (leaveCloseTimeoutRef.current) clearTimeout(leaveCloseTimeoutRef.current);
    leaveCloseTimeoutRef.current = setTimeout(() => {
      setOpenLeaveDropdownEmp(null);
    }, 250);
  };

  const handleCancelCloseLeaveDropdown = () => {
    if (leaveCloseTimeoutRef.current) {
      clearTimeout(leaveCloseTimeoutRef.current);
      leaveCloseTimeoutRef.current = null;
    }
  };

  // Extra completed task modal state
  const [isAddExtraModalOpen, setIsAddExtraModalOpen] = useState(false);
  const [isExtraTaskTypeOpen, setIsExtraTaskTypeOpen] = useState(false);
  const extraTaskTypeRef = useRef(null);
  const [extraTaskForm, setExtraTaskForm] = useState({
    employee: '',
    taskType: '',
    description: '',
    priority: 'Medium',
    estimatedHours: '0',
    actualHours: '',
    status: 'Completed',
    bugs: '',
    remarks: 'Extra task completed during sprint',
  });

  const handleOpenAddExtraTask = (empName = '') => {
    if (!canManageSprint) return;
    const defaultEmp = empName || groupedEmployees[0]?.employeeName || (reduxEmployees[0]?.name || reduxEmployees[0]?.full_name) || 'Unassigned';
    setExtraTaskForm({
      employee: defaultEmp,
      taskType: '',
      description: '',
      priority: 'Medium',
      estimatedHours: '0',
      actualHours: '',
      status: 'Completed',
      bugs: '',
      remarks: 'Extra task completed during sprint',
    });
    setIsExtraTaskTypeOpen(false);
    setIsAddExtraModalOpen(true);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (extraTaskTypeRef.current && !extraTaskTypeRef.current.contains(e.target)) {
        setIsExtraTaskTypeOpen(false);
      }
    };
    if (isExtraTaskTypeOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExtraTaskTypeOpen]);

  const handleSaveExtraTask = (e) => {
    e?.preventDefault();
    if (!extraTaskForm.taskType || !extraTaskForm.taskType.trim()) {
      alert('Please select or enter a Task Type.');
      return;
    }
    const actStr = String(extraTaskForm.actualHours || '').trim();
    if (!extraTaskForm.description.trim()) {
      alert('Please enter a task description.');
      return;
    }
    if (actStr === '' || isNaN(Number(actStr)) || Number(actStr) < 0) {
      alert('Please enter a valid Actual Hours value (0 or greater).');
      return;
    }

    const empName = extraTaskForm.employee.trim() || 'Unassigned';
    const estNum = Number(extraTaskForm.estimatedHours) || 0;
    const actNum = Number(actStr);

    const existingEmpTask = closingTasks.find((t) => (t.employee || 'Unassigned') === empName);

    const newTask = {
      id: `extra-task-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      rawId: null,
      employee: empName,
      taskType: sanitizeTaskType(extraTaskForm.taskType, extraTaskForm.description),
      description: extraTaskForm.description.trim(),
      priority: extraTaskForm.priority || 'Medium',
      estimatedHours: estNum,
      actualHours: String(actNum),
      status: extraTaskForm.status || 'Completed',
      bugs: extraTaskForm.bugs && String(extraTaskForm.bugs).trim() !== '0' ? String(extraTaskForm.bugs).trim() : '',
      remarks: extraTaskForm.remarks ? extraTaskForm.remarks.trim() : 'Extra task completed during sprint',
      leaveDates: existingEmpTask?.leaveDates || [],
      leaveHours: existingEmpTask?.leaveHours || 0,
      initialLeaveHrs: existingEmpTask?.initialLeaveHrs || 0,
      plannedHours: existingEmpTask?.plannedHours !== undefined ? existingEmpTask.plannedHours : 0,
      planningHours: existingEmpTask?.planningHours !== undefined ? existingEmpTask.planningHours : 0,
      initialPlanHrs: existingEmpTask?.initialPlanHrs !== undefined ? existingEmpTask.initialPlanHrs : 0,
      sprintStartDate: existingEmpTask?.sprintStartDate || cleanStartDate,
      sprintClosingDate: existingEmpTask?.sprintClosingDate || sprintClosingDate,
      manualStatus: true,
      isExtraTask: true,
    };

    setClosingTasks((prev) => [...prev, newTask]);
    setIsAddExtraModalOpen(false);
  };

  const handleDeleteExtraTask = (taskId) => {
    setClosingTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  // Close leave dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('[data-leave-dropdown]')) {
        setOpenLeaveDropdownEmp(null);
      }
    };
    if (openLeaveDropdownEmp) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openLeaveDropdownEmp]);

  // Update leave dropdown position on scroll or window resize
  useEffect(() => {
    if (!openLeaveDropdownEmp) return;
    const handleScrollOrResize = () => {
      if (activeLeaveTriggerElRef.current) {
        updateLeaveDropdownPosition(activeLeaveTriggerElRef.current);
      }
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [openLeaveDropdownEmp]);

  useEffect(() => {
    if (initialSprintTasks.length > 0) {
      setClosingTasks(
        initialSprintTasks.map((t, idx) => {
          const est =
            Number(t.estimatedHours !== undefined ? t.estimatedHours : t.estimated_hours) || 0;
          const rawAct =
            t.actualHours !== undefined && t.actualHours !== null
              ? String(t.actualHours)
              : t.actual_hours !== undefined && t.actual_hours !== null
              ? String(t.actual_hours)
              : '';
          const initialAct = rawAct !== '' ? rawAct : est > 0 ? String(est) : '0';
          const numAct = Number(initialAct);

          let initialStatus = t.status || t.task_status || '';
          const sLower = String(initialStatus).toLowerCase().trim();
          if (sLower === 'completed' || sLower === 'delivered' || sLower === 'done') {
            initialStatus = 'Completed';
          } else if (sLower === 'in progress' || sLower === 'in_progress' || sLower === 'needs improvement') {
            initialStatus = 'In Progress';
          } else {
            initialStatus = (numAct <= est && numAct > 0) ? 'Completed' : 'In Progress';
          }

          const rawRemarks = String(t.remarks || '').trim();
          const cleanRemarks =
            rawRemarks.toLowerCase() === 'added to sprint' || rawRemarks === '-' ? '' : rawRemarks;

          const initialLeaveDates = Array.isArray(t.leaveDates)
            ? t.leaveDates
            : Array.isArray(t.leave_dates)
            ? t.leave_dates
            : [];
          const initialLeaveHours =
            t.leaveHours !== undefined && t.leaveHours !== null
              ? Number(t.leaveHours)
              : t.leave_hours !== undefined && t.leave_hours !== null
              ? Number(t.leave_hours)
              : initialLeaveDates.length * 8;

          const capacity = getSprintCapacityHours(sprintName, sprintStartDate, sprintClosingDate);
          const rawPlan = t.planningHours !== undefined ? t.planningHours : t.planning_hours;
          const initialPlannedHours =
            rawPlan !== undefined && rawPlan !== null && !isNaN(Number(rawPlan)) && Number(rawPlan) >= 0
              ? Number(rawPlan)
              : Math.max(0, capacity - initialLeaveHours);

          return {
            id: t.rawId || t.id || `close-task-${idx}`,
            rawId: t.rawId || t.id,
            employee: t.employee || t.assignee || t.assigned_employee || 'Unassigned',
            taskType: sanitizeTaskType(t.taskType || t.task_type, t.description || t.title),
            description: t.description || t.task_description || t.title || 'Sprint Task',
            priority: t.priority || '',
            estimatedHours: est,
            actualHours: initialAct,
            status: initialStatus,
            bugs: t.bugs && String(t.bugs).trim() !== '0' && String(t.bugs).trim() !== '-' ? String(t.bugs).trim() : '',
            remarks: cleanRemarks,
            leaveDates: initialLeaveDates,
            leaveHours: initialLeaveHours,
            initialLeaveHrs: initialLeaveHours,
            plannedHours: initialPlannedHours,
            planningHours: initialPlannedHours,
            initialPlanHrs: initialPlannedHours,
            manualStatus: false,
            rawTask: t,
          };
        })
      );
    }
  }, [initialSprintTasks, sprintName, sprintStartDate, sprintClosingDate]);

  // Group editable tasks by employee for matrix layout
  const groupedEmployees = useMemo(() => {
    const map = new Map();
    closingTasks.forEach((task) => {
      const emp = task.employee || 'Unassigned';
      if (!map.has(emp)) {
        map.set(emp, []);
      }
      map.get(emp).push(task);
    });

    const result = [];
    map.forEach((tasks, employeeName) => {
      const firstTask = tasks[0] || {};
      const capacity = getSprintCapacityHours(sprintName, sprintStartDate, sprintClosingDate);
      const currentLeaveDates = Array.isArray(firstTask.leaveDates) ? firstTask.leaveDates : [];
      const leaveHrs =
        firstTask.leaveHours !== undefined && firstTask.leaveHours !== null
          ? Number(firstTask.leaveHours)
          : currentLeaveDates.length * 8;

      // Crucial: Planning hours and estimated hours remain FIXED to initial planned hours.
      // Entering or toggling leaves in Close Sprint does NOT change planHrs or estimatedHours!
      const planHrs =
        firstTask.plannedHours !== undefined && firstTask.plannedHours !== null
          ? Number(firstTask.plannedHours)
          : firstTask.initialPlanHrs !== undefined && firstTask.initialPlanHrs !== null
          ? Number(firstTask.initialPlanHrs)
          : firstTask.planningHours !== undefined && firstTask.planningHours !== null && !isNaN(Number(firstTask.planningHours))
          ? Number(firstTask.planningHours)
          : Math.max(0, capacity - (firstTask.initialLeaveHrs !== undefined ? Number(firstTask.initialLeaveHrs) : 0));

      const totalEst = tasks.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0);
      const totalAct = tasks.reduce((sum, t) => sum + (Number(t.actualHours) || 0), 0);

      const empStart = String(
        firstTask.sprintStartDate ||
        firstTask.sprint_start_date ||
        cleanStartDate ||
        sprintStartDate ||
        initialSprintTasks[0]?.sprintStartDate ||
        initialSprintTasks[0]?.sprint_start_date ||
        ''
      ).slice(0, 10);
      const empClose = String(
        firstTask.sprintClosingDate ||
        firstTask.sprint_closing_date ||
        sprintClosingDate ||
        (empStart ? calculateClosingFriday(empStart, sprintName) : '')
      ).slice(0, 10);

      let sprintWorkdays = getSprintWorkdaysList(empStart, empClose);
      if (sprintWorkdays.length === 0 && empStart) {
        const fallbackClose = calculateClosingFriday(empStart, sprintName);
        sprintWorkdays = getSprintWorkdaysList(empStart, fallbackClose);
      }
      if (sprintWorkdays.length === 0) {
        const todayIso = new Date().toISOString().slice(0, 10);
        const monday = snapToMonday ? snapToMonday(todayIso) : todayIso;
        const fallbackClose = calculateClosingFriday(monday, sprintName);
        sprintWorkdays = getSprintWorkdaysList(monday, fallbackClose);
      }

      result.push({
        employeeName,
        tasks,
        capacity,
        leaveHrs,
        leaveDates: currentLeaveDates,
        planHrs,
        totalEst,
        totalAct,
        sprintWorkdays,
      });
    });
    return result;
  }, [closingTasks, sprintName, sprintStartDate, sprintClosingDate, cleanStartDate, initialSprintTasks]);

  // Handlers for leave dates in close sprint
  const handleToggleLeaveDate = (employeeName, dateStr) => {
    if (!canManageSprint) return;
    setClosingTasks((prev) => {
      const empTask = prev.find((t) => (t.employee || 'Unassigned') === employeeName);
      const currentDates = empTask?.leaveDates ? [...empTask.leaveDates] : [];
      let nextDates;
      if (currentDates.includes(dateStr)) {
        nextDates = currentDates.filter((d) => d !== dateStr);
      } else {
        nextDates = [...currentDates, dateStr].sort();
      }
      const nextLeaveHours = nextDates.length * 8;

      return prev.map((t) => {
        if ((t.employee || 'Unassigned') !== employeeName) return t;
        return {
          ...t,
          leaveDates: nextDates,
          leaveHours: nextLeaveHours,
          // Note: estimatedHours and plannedHours/planningHours remain strictly untouched!
        };
      });
    });
  };

  const handleClearLeaveDates = (employeeName) => {
    if (!canManageSprint) return;
    setClosingTasks((prev) =>
      prev.map((t) => {
        if ((t.employee || 'Unassigned') !== employeeName) return t;
        return {
          ...t,
          leaveDates: [],
          leaveHours: 0,
        };
      })
    );
  };

  // Live KPI Calculations
  const totalTasksCount = closingTasks.length;
  const totalEstimatedHours = closingTasks.reduce(
    (sum, t) => sum + (Number(t.estimatedHours) || 0),
    0
  );
  const totalActualHours = closingTasks.reduce(
    (sum, t) => sum + (Number(t.actualHours) || 0),
    0
  );

  const efficiencyPercent =
    totalActualHours > 0
      ? Math.round((totalEstimatedHours / totalActualHours) * 100)
      : 100;

  // Handlers for inputs
  const handleActualHoursChange = (id, value) => {
    if (!canManageSprint) return;
    setClosingTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const updated = { ...t, actualHours: value };
        if (!t.manualStatus) {
          const valNum = Number(value);
          const estNum = Number(t.estimatedHours) || 0;
          if (value.trim() !== '' && !isNaN(valNum)) {
            updated.status = (valNum <= estNum && valNum > 0) ? 'Completed' : 'In Progress';
          }
        }
        return updated;
      })
    );
  };

  const handleStatusChange = (id, value) => {
    if (!canManageSprint) return;
    setClosingTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: value, manualStatus: true } : t))
    );
  };

  const handleBugsChange = (id, value) => {
    if (!canManageSprint) return;
    setClosingTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, bugs: value } : t))
    );
  };

  const handleRemarksChange = (id, value) => {
    if (!canManageSprint) return;
    setClosingTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, remarks: value } : t))
    );
  };

  const handleAutoFillAll = () => {
    if (!canManageSprint) return;
    setClosingTasks((prev) =>
      prev.map((t) => {
        const est = Number(t.estimatedHours) || 0;
        return {
          ...t,
          actualHours: String(est),
          status: 'Completed',
          manualStatus: false,
        };
      })
    );
  };

  // Submit and archive sprint
  const handleSubmitSprintClose = async () => {
    if (!canManageSprint) {
      setErrorMessage('Access Restricted: Only Team Leads, Managers, HR, and Admins have permission to close sprints.');
      return;
    }

    if (closingTasks.length === 0) {
      alert('No tasks found to close in this sprint.');
      return;
    }

    // Validate actual hours
    for (let i = 0; i < closingTasks.length; i++) {
      const t = closingTasks[i];
      const actStr = String(t.actualHours || '').trim();
      if (actStr === '' || isNaN(Number(actStr)) || Number(actStr) < 0) {
        alert(
          `Please enter a valid Actual Hours value for "${
            t.description || `Task #${i + 1}`
          }".`
        );
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const derivedStartDate = String(
        cleanStartDate ||
        sprintStartDate ||
        sprintGroup?.sprintStartDate ||
        location.state?.sprintStartDate ||
        startDateFromKey ||
        initialSprintTasks[0]?.sprintStartDate ||
        initialSprintTasks[0]?.sprint_start_date ||
        ''
      ).slice(0, 10);

      const cleanSprintName = String(
        sprintName ||
        sprintGroup?.sprintName ||
        location.state?.sprintName ||
        sprintDurationFromKey ||
        '2 Weeks'
      ).trim();

      const effectiveSprintKey =
        sprintGroup?.sprintKey ||
        (derivedStartDate ? `${cleanSprintName}__${derivedStartDate}` : cleanSprintName);

      const extraPayloads = [];
      const existingPayloads = [];

      for (let i = 0; i < closingTasks.length; i++) {
        const t = closingTasks[i];
        const tId = t.rawId || t.id;
        const actHoursNum = Number(t.actualHours);
        const estHoursNum = Number(t.estimatedHours) || 0;
        let finalStatus = t.status;
        if (!['Delivered', 'Completed', 'Needs Improvement'].includes(finalStatus)) {
          finalStatus = actHoursNum <= estHoursNum ? 'Delivered' : 'Needs Improvement';
        }

        const taskStart = String(
          t.sprintStartDate ||
          t.sprint_start_date ||
          derivedStartDate ||
          sprintStartDate ||
          ''
        ).slice(0, 10);

        const taskClosing =
          t.sprintClosingDate ||
          t.sprint_closing_date ||
          sprintClosingDate ||
          (taskStart ? calculateClosingFriday(taskStart, cleanSprintName) : '');

        const payload = {
          ...(t.rawTask || {}),
          id: tId,
          title: t.description || t.title || 'Sprint Task',
          task_title: t.taskType || 'Project',
          description: t.description || '',
          task_description: t.description || '',
          taskType: t.taskType || 'Project',
          task_type: t.taskType || 'Project',
          priority: t.priority || '',
          estimatedHours: estHoursNum,
          estimated_hours: estHoursNum,
          actualHours: actHoursNum,
          actual_hours: actHoursNum,
          status: finalStatus,
          task_status: finalStatus,
          efficiencyStatus: (finalStatus === 'Completed' || finalStatus === 'Delivered' || finalStatus === 'done') ? '100%' : '0%',
          efficiency_status: (finalStatus === 'Completed' || finalStatus === 'Delivered' || finalStatus === 'done') ? '100%' : '0%',
          bugs: t.bugs && String(t.bugs).trim() !== '0' && String(t.bugs).trim() !== '-' ? String(t.bugs).trim() : '',
          bug_issue_tracker: t.bugs && String(t.bugs).trim() !== '0' && String(t.bugs).trim() !== '-' ? String(t.bugs).trim() : '',
          remarks: t.remarks || '',
          sprint: cleanSprintName,
          sprint_duration: cleanSprintName,
          sprintStartDate: taskStart,
          sprint_start_date: taskStart,
          sprintClosingDate: taskClosing,
          sprint_closing_date: taskClosing,
          dueDate: taskClosing,
          due_date: taskClosing,
          isSprintTask: true,
          is_sprint_task: true,
          department: t.department || t.rawTask?.department || t.sprint_department || sprintGroup?.department || '',
          employee: t.employee,
          assignee: t.employee,
          assigned_employee: t.employee,
          leaveDates: t.leaveDates || [],
          leave_dates: t.leaveDates || [],
          leaveHours: Number(t.leaveHours) || (Array.isArray(t.leaveDates) ? t.leaveDates.length * 8 : 0),
          leave_hours: Number(t.leaveHours) || (Array.isArray(t.leaveDates) ? t.leaveDates.length * 8 : 0),
          planningHours: t.plannedHours !== undefined ? t.plannedHours : (t.planningHours !== undefined ? t.planningHours : t.planHrs),
          planning_hours: t.plannedHours !== undefined ? t.plannedHours : (t.planningHours !== undefined ? t.planningHours : t.planHrs),
        };

        if (t.isExtraTask && !t.rawId) {
          extraPayloads.push(payload);
        } else {
          existingPayloads.push(payload);
        }
      }

      if (extraPayloads.length > 0) {
        try {
          const createdExtras = await taskService.bulkCreateSprintPlans(extraPayloads);
          createdExtras.forEach((created, idx) => {
            const finalCreated = created ? { ...extraPayloads[idx], ...created } : extraPayloads[idx];
            dispatch(addTask(finalCreated));
            try { dispatch(addSprintTask(finalCreated)); } catch {}
          });
        } catch {
          extraPayloads.forEach((p) => {
            dispatch(addTask(p));
            try { dispatch(addSprintTask(p)); } catch {}
          });
        }
      }

      let bulkCloseHandledNotifications = false;
      if (existingPayloads.length > 0) {
        existingPayloads.forEach((p) => {
          dispatch(updateTask(p));
          try { dispatch(updateSprintTask(p)); } catch {}
        });
        try {
          const bulkRes = await taskService.bulkCloseSprint({
            taskIds: existingPayloads.map((p) => p.id),
            sprintDuration: cleanSprintName,
            sprintStartDate: derivedStartDate || null,
            sprintClosingDate: sprintClosingDate || null,
            closingStatus: 'Delivered',
            closerRole: currentUser?.role || authRole || null,
            closerName: currentUser?.name || currentUser?.full_name || null,
            taskUpdates: existingPayloads.map((p) => ({
              taskId: p.id,
              estimatedHours: p.estimated_hours,
              actualHours: p.actual_hours,
              taskStatus: p.task_status,
              bugs: p.bugs,
              remarks: p.remarks,
              leaveDates: p.leave_dates,
              leaveHours: p.leave_hours,
              department: p.department,
            })),
          });
          if (bulkRes?.success) {
            bulkCloseHandledNotifications = true;
          }
        } catch (bulkErr) {
          console.warn('bulkCloseSprint fallback to per-task update:', bulkErr);
          await Promise.all(
            existingPayloads.map(async (p) => {
              try {
                if (taskService.updateSprintPlan) {
                  await taskService.updateSprintPlan(p.id, p);
                } else {
                  await taskService.updateTask(p.id, p);
                }
              } catch (apiErr) {
                console.warn(`Could not sync task ${p.id} to backend:`, apiErr);
              }
            })
          );
        }
      }

      // Add sprintKey to closed sprints storage (including all valid key aliases)
      let closedList = [];
      try {
        const raw = localStorage.getItem('mpx_closed_sprints');
        if (raw) closedList = JSON.parse(raw);
      } catch {}
      if (!Array.isArray(closedList)) closedList = [];

      const deptLower = String(
        sprintGroup?.department ||
        closingTasks[0]?.department ||
        closingTasks[0]?.rawTask?.department ||
        ''
      ).trim().toLowerCase();

      const keysToSave = Array.from(
        new Set([
          deptLower && derivedStartDate ? `${deptLower}__${cleanSprintName}__${derivedStartDate}` : null,
          effectiveSprintKey,
          derivedStartDate ? `${cleanSprintName}__${derivedStartDate}` : null,
          sprintGroup?.sprintKey,
          rawKey && rawKey.includes('__') ? rawKey : null,
        ].filter(Boolean))
      );

      const nextClosedList = Array.from(new Set([...closedList, ...keysToSave]));
      localStorage.setItem('mpx_closed_sprints', JSON.stringify(nextClosedList));

      // Timestamp for closed sprint order and retention
      try {
        const tsRaw = localStorage.getItem('mpx_closed_sprints_timestamps');
        const tsMap = tsRaw ? JSON.parse(tsRaw) : {};
        const nowIso = new Date().toISOString();
        keysToSave.forEach((k) => {
          tsMap[k] = nowIso;
        });
        localStorage.setItem('mpx_closed_sprints_timestamps', JSON.stringify(tsMap));
      } catch {}

      // Notify backend of sprint closure for each affected employee (only if bulkCloseSprint didn't already dispatch)
      if (!bulkCloseHandledNotifications) {
        try {
          const uniqueEmployees = Array.from(new Set(closingTasks.map((t) => t.employee).filter(Boolean)));
          for (const emp of uniqueEmployees) {
            const empTasks = closingTasks.filter((t) => t.employee === emp);
            const taskIds = empTasks.map((t) => t.rawId || t.id).filter(Boolean);
            if (taskService.closeSprint) {
              await taskService.closeSprint({
                sprint_duration: cleanSprintName,
                sprint_start_date: derivedStartDate || undefined,
                sprint_closing_date: sprintClosingDate || undefined,
                assigned_employee: emp,
                task_ids: taskIds,
                closing_status: 'Completed',
                closer_role: currentUser?.role || authRole,
                closer_name: currentUser?.name || currentUser?.full_name,
                project_name: empTasks[0]?.projectName || empTasks[0]?.project_association || undefined,
                project_id: empTasks[0]?.projectId || empTasks[0]?.project_id || undefined,
              });
            }
          }
        } catch (closeNotifErr) {
          console.warn('Failed dispatching sprint close notification:', closeNotifErr);
        }
      }

      // Trigger sync event for other components
      window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
      localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));

      setSaveSuccess(true);

      setTimeout(() => {
        if (onClosed) {
          onClosed();
        } else {
          navigate('/tasks/sprint-close');
        }
      }, 600);
    } catch (err) {
      console.error('Failed finalizing sprint close:', err);
      setErrorMessage('Failed to close sprint. Please try again.');
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('/tasks/sprint');
    }
  };

  const activeLeaveEmpGroup = useMemo(() => {
    if (!openLeaveDropdownEmp) return null;
    return groupedEmployees.find((g) => g.employeeName === openLeaveDropdownEmp) || null;
  }, [openLeaveDropdownEmp, groupedEmployees]);

  return (
    <div className="w-full space-y-6 animate-fade-in pb-16">
      {/* Top Header & Navigation (optional standalone switcher if rendered outside SprintPlan) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleBack}
            title="Back"
            aria-label="Back"
            className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {isSprintAlreadyClosed ? 'Edit Closed Sprint' : 'Sprint Closing'}
          </h1>
        </div>
      </div>

      {/* Sprint Info Banner & KPI Summary */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5">
            {sprintStartDate && sprintClosingDate && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-cyan-300 border border-primary-200 dark:border-primary-800">
                <Calendar className="w-3.5 h-3.5" />
                {formatDateAndDay(sprintStartDate)} → {formatDateAndDay(sprintClosingDate)}
              </span>
            )}
          </div>

          {canManageSprint && (
            <button
              type="button"
              onClick={handleAutoFillAll}
              className="text-xs font-bold text-black dark:text-white hover:underline transition-colors cursor-pointer"
              title="Auto-fill Actual Hours using Estimated Hours for all tasks"
            >
              Auto-fill Actual from Est. Hours
            </button>
          )}
        </div>



        {/* KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
              Total Tasks
            </span>
            <span className="text-xl font-black text-slate-900 dark:text-slate-100">
              {totalTasksCount}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40">
            <span className="text-[11px] font-bold text-blue-700 dark:text-blue-300 block">
              Planned Hours
            </span>
            <span className="text-xl font-black text-blue-900 dark:text-blue-100">
              {totalEstimatedHours} hrs
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/40">
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">
              Total Actual Hours
            </span>
            <span className="text-xl font-black text-emerald-900 dark:text-emerald-100">
              {totalActualHours} hrs
            </span>
          </div>
          <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-900/40">
            <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300 block">
              Team Efficiency
            </span>
            <span className="text-xl font-black text-purple-900 dark:text-purple-100">
              {efficiencyPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Closing Spreadsheet Matrix */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/90 text-[10px] uppercase tracking-wider font-extrabold text-slate-700 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700">
              <tr>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-3 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1.5">
                    <span>EMPLOYEE</span>
                    {canManageSprint && (
                      <button
                        type="button"
                        onClick={() => handleOpenAddExtraTask()}
                        title="Add task completed during sprint"
                        className="inline-flex items-center justify-center p-1 rounded-md bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/80 dark:hover:bg-primary-900 text-primary-600 dark:text-cyan-400 border border-primary-200 dark:border-primary-800 shadow-2xs transition-transform active:scale-95 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    )}
                  </div>
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-3 min-w-[120px]">
                  TASK TYPE
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-3 min-w-[220px]">
                  DESCRIPTION [SPECIFIC TOPIC]
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2 w-20 text-center">
                  PRIORITY
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2 w-20 text-center">
                  CAPACITY
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2 min-w-[130px] text-center">
                  LEAVES
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2 w-20 text-center">
                  PLAN HRS
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2 w-20 text-center font-mono">
                  EST. HRS
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2.5 min-w-[120px] text-center bg-primary-50/50 dark:bg-primary-950/20 font-bold text-primary-700 dark:text-primary-300">
                  ACTUAL HOURS *
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2.5 min-w-[130px] text-center bg-primary-50/50 dark:bg-primary-950/20 font-bold text-primary-700 dark:text-primary-300">
                  STATUS
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-2.5 min-w-[110px] text-center bg-primary-50/50 dark:bg-primary-950/20 font-bold text-primary-700 dark:text-primary-300">
                  BUGS
                </th>
                <th className="border border-slate-300 dark:border-slate-700 py-3 px-3 min-w-[180px] bg-primary-50/50 dark:bg-primary-950/20 font-bold text-primary-700 dark:text-primary-300">
                  REMARKS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
              {groupedEmployees.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center py-12 text-slate-400 italic">
                    No tasks found in this sprint to close.
                  </td>
                </tr>
              ) : (
                groupedEmployees.map((empGroup) => {
                  const {
                    employeeName,
                    tasks: empTasks,
                    capacity,
                    leaveHrs,
                    leaveDates,
                    planHrs,
                    sprintWorkdays,
                  } = empGroup;

                  return (
                    <React.Fragment key={employeeName}>
                      {empTasks.map((task, taskIdx) => {
                        const isFirst = taskIdx === 0;
                        const rowCount = empTasks.length;
                        const est = Number(task.estimatedHours) || 0;

                        return (
                          <tr
                            key={task.id}
                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            {/* Employee Column - Span across all tasks for this employee */}
                            {isFirst && (
                              <td
                                rowSpan={rowCount}
                                className="border border-slate-300 dark:border-slate-700 py-3 px-3 align-top bg-white dark:bg-slate-900"
                              >
                                <span className="font-extrabold text-xs uppercase text-slate-800 dark:text-slate-200 tracking-tight block">
                                  {employeeName}
                                </span>
                              </td>
                            )}

                            {/* Task Type */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2.5 px-3 align-middle text-slate-700 dark:text-slate-300 font-medium text-xs">
                              {task.taskType}
                            </td>

                            {/* Description */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2.5 px-3 align-middle font-bold text-xs uppercase text-slate-800 dark:text-slate-100">
                              {task.description}
                            </td>

                            {/* Priority */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2.5 px-2 text-center align-middle">
                              {task.priority ? (
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    task.priority?.toLowerCase() === 'high'
                                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                                      : task.priority?.toLowerCase() === 'low'
                                      ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                                  }`}
                                >
                                  {task.priority}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400 font-medium">-</span>
                              )}
                            </td>

                            {/* Capacity */}
                            {isFirst && (
                              <td
                                rowSpan={rowCount}
                                className="border border-slate-300 dark:border-slate-700 py-2.5 px-2 text-center align-middle font-mono text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900"
                              >
                                {capacity}
                              </td>
                            )}

                            {/* Leaves */}
                            {isFirst && (
                              <td
                                rowSpan={rowCount}
                                className="border border-slate-300 dark:border-slate-700 py-2.5 px-2 text-center align-middle bg-white dark:bg-slate-900"
                                data-leave-dropdown
                              >
                                {canManageSprint ? (
                                  <div
                                    className="flex flex-col items-center gap-1.5"
                                    onMouseEnter={(e) => handleOpenLeaveDropdown(employeeName, e.currentTarget)}
                                    onMouseLeave={handleScheduleCloseLeaveDropdown}
                                    onTouchStart={(e) => handleOpenLeaveDropdown(employeeName, e.currentTarget)}
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (openLeaveDropdownEmp === employeeName) {
                                          setOpenLeaveDropdownEmp(null);
                                        } else {
                                          handleOpenLeaveDropdown(employeeName, e.currentTarget);
                                        }
                                      }}
                                      className={`inline-flex items-center justify-between gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer shadow-2xs ${
                                        leaveDates.length > 0
                                          ? 'bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-600'
                                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100 hover:border-slate-400 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                      }`}
                                      title="Hover or touch to view and select sprint leave dates"
                                    >
                                      <span className="flex items-center gap-1 font-bold text-slate-900 dark:text-slate-100">
                                        <Calendar className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                                        {leaveDates.length > 0
                                          ? `${leaveHrs} hrs (${leaveDates.length}d)`
                                          : 'Select Date'}
                                      </span>
                                      <ChevronDown
                                        className={`w-3.5 h-3.5 text-slate-600 dark:text-slate-400 transition-transform ${
                                          openLeaveDropdownEmp === employeeName ? 'rotate-180' : ''
                                        }`}
                                      />
                                    </button>

                                    {/* Selected date tags */}
                                    {leaveDates.length > 0 && (
                                      <div className="flex flex-wrap gap-1 justify-center max-w-[150px]">
                                        {leaveDates.map((d) => (
                                          <span
                                            key={d}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 shadow-2xs"
                                          >
                                            {formatDateAndDay(d)}
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleToggleLeaveDate(employeeName, d);
                                              }}
                                              className="ml-0.5 text-slate-500 hover:text-black dark:text-slate-400 dark:hover:text-white cursor-pointer"
                                              title={`Remove ${formatDateAndDay(d)}`}
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  leaveHrs > 0 ? (
                                    <div className="flex flex-col items-center">
                                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                                        {leaveHrs} hrs
                                      </span>
                                      {leaveDates.length > 0 && (
                                        <span className="text-[10px] text-slate-500">
                                          ({leaveDates.map((d) => formatLeaveDateShort(d)).join(', ')})
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 font-mono">-</span>
                                  )
                                )}
                              </td>
                            )}

                            {/* Plan Hours */}
                            {isFirst && (
                              <td
                                rowSpan={rowCount}
                                className="border border-slate-300 dark:border-slate-700 py-2.5 px-2 text-center align-middle font-mono font-black text-primary-600 dark:text-primary-400 bg-white dark:bg-slate-900"
                              >
                                <div className="flex flex-col items-center">
                                  <span>{planHrs} hrs</span>
                                  <span className="text-[10px] text-slate-400 font-normal">
                                    Est: {empGroup.totalEst} hrs
                                  </span>
                                </div>
                              </td>
                            )}

                            {/* Estimated Hours */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2.5 px-2 text-center align-middle font-mono font-bold text-slate-700 dark:text-slate-300">
                              {est}
                            </td>

                            {/* 1. ACTUAL HOURS INPUT */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 align-middle bg-primary-50/20 dark:bg-primary-950/10">
                              {canManageSprint ? (
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  required
                                  value={task.actualHours}
                                  onChange={(e) => handleActualHoursChange(task.id, e.target.value)}
                                  placeholder="Act hrs"
                                  className="w-full text-center font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1.5 px-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-2xs"
                                />
                              ) : (
                                <input
                                  type="text"
                                  disabled
                                  value={task.actualHours ? `${task.actualHours} hrs` : '-'}
                                  className="w-full text-center font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 py-1.5 px-2 text-xs text-slate-600 dark:text-slate-400 cursor-not-allowed opacity-90 select-none"
                                />
                              )}
                            </td>

                            {/* 2. STATUS DROPDOWN */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2 px-2 align-middle bg-primary-50/20 dark:bg-primary-950/10">
                              {canManageSprint ? (
                                <select
                                  value={task.status === 'Completed' || task.status === 'Delivered' || task.status === 'done' ? 'Completed' : 'In Progress'}
                                  onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                  className={`w-full rounded-lg border py-1.5 px-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-2xs ${
                                    task.status === 'Completed' || task.status === 'Delivered' || task.status === 'done'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
                                      : 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800'
                                  }`}
                                >
                                  {STATUS_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <div className="flex justify-center">
                                  <span
                                    className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wide ${
                                      task.status === 'Completed' || task.status === 'Delivered' || task.status === 'done'
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                                    }`}
                                  >
                                    {task.status === 'Completed' || task.status === 'Delivered' || task.status === 'done' ? 'Completed' : 'In Progress'}
                                  </span>
                                </div>
                              )}
                            </td>

                            {/* 3. BUGS INPUT */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2 px-2 align-middle bg-primary-50/20 dark:bg-primary-950/10">
                              {canManageSprint ? (
                                <input
                                  type="text"
                                  value={task.bugs}
                                  onChange={(e) => handleBugsChange(task.id, e.target.value)}
                                  placeholder="e.g. BUG-1 or -"
                                  className="w-full text-center rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1.5 px-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-2xs"
                                />
                              ) : (
                                <input
                                  type="text"
                                  disabled
                                  value={task.bugs || '-'}
                                  className="w-full text-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 py-1.5 px-2 text-xs text-slate-600 dark:text-slate-400 cursor-not-allowed opacity-90 select-none"
                                />
                              )}
                            </td>

                            {/* 4. REMARKS INPUT */}
                            <td className="border border-slate-300 dark:border-slate-700 py-2 px-2.5 align-middle bg-primary-50/20 dark:bg-primary-950/10">
                              <div className="flex items-center gap-1.5">
                                {canManageSprint ? (
                                  <input
                                    type="text"
                                    value={task.remarks}
                                    onChange={(e) => handleRemarksChange(task.id, e.target.value)}
                                    placeholder="Enter closing remarks..."
                                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-1.5 px-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-2xs"
                                  />
                                ) : (
                                  <input
                                    type="text"
                                    disabled
                                    value={task.remarks || '-'}
                                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 py-1.5 px-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-not-allowed opacity-90 select-none"
                                  />
                                )}
                                {task.isExtraTask && canManageSprint && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteExtraTask(task.id)}
                                    title="Delete this extra task"
                                    className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Footer */}
      {canManageSprint && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleSubmitSprintClose}
            disabled={isSubmitting || closingTasks.length === 0}
            className="inline-flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <RotateCcw className="w-4 h-4 animate-spin" />
                {isSprintAlreadyClosed ? 'Updating Sprint...' : 'Finalizing Sprint...'}
              </>
            ) : saveSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                {isSprintAlreadyClosed ? 'Updated Successfully!' : 'Closed Successfully!'}
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                {isSprintAlreadyClosed ? 'Update Sprint' : 'Close Sprint'}
              </>
            )}
          </Button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 text-xs font-semibold">
          {errorMessage}
        </div>
      )}

      {/* Modal: Add Extra Completed Task during Sprint */}
      {isAddExtraModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
              <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Add Extra Completed Task
              </h3>
              <button
                type="button"
                onClick={() => setIsAddExtraModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveExtraTask} className="p-5 space-y-4 text-xs">
              {/* Employee */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Employee <span className="text-rose-500">*</span>
                </label>
                <select
                  value={extraTaskForm.employee}
                  onChange={(e) => setExtraTaskForm({ ...extraTaskForm, employee: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                >
                  {groupedEmployees.map((g) => (
                    <option key={g.employeeName} value={g.employeeName}>
                      {g.employeeName}
                    </option>
                  ))}
                  {reduxEmployees
                    .map((e) => e.name || e.full_name)
                    .filter((n) => n && !groupedEmployees.some((g) => g.employeeName === n))
                    .map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Task Type & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div ref={extraTaskTypeRef} className="relative">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Task Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={extraTaskForm.taskType}
                      onChange={(e) => {
                        setExtraTaskForm({ ...extraTaskForm, taskType: e.target.value });
                        setIsExtraTaskTypeOpen(true);
                      }}
                      onFocus={() => setIsExtraTaskTypeOpen(true)}
                      onClick={() => setIsExtraTaskTypeOpen(true)}
                      placeholder="e.g. Review & Testing"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 pr-8 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
                      required
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setIsExtraTaskTypeOpen((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${isExtraTaskTypeOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {/* Clean small white dropdown menu */}
                  {isExtraTaskTypeOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl py-1 z-50 text-xs">
                      {EXTRA_TASK_TYPE_OPTIONS
                        .filter((t) =>
                          !extraTaskForm.taskType ||
                          t.toLowerCase().includes(extraTaskForm.taskType.toLowerCase())
                        )
                        .map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setExtraTaskForm({ ...extraTaskForm, taskType: opt });
                              setIsExtraTaskTypeOpen(false);
                            }}
                            className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              extraTaskForm.taskType === opt
                                ? 'bg-primary-50 text-primary-600 font-bold'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span>{opt}</span>
                            {extraTaskForm.taskType === opt && (
                              <Check className="w-3.5 h-3.5 text-primary-600 stroke-[2.5]" />
                            )}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={extraTaskForm.priority}
                    onChange={(e) => setExtraTaskForm({ ...extraTaskForm, priority: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description [Specific Topic] <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={extraTaskForm.description}
                  onChange={(e) => setExtraTaskForm({ ...extraTaskForm, description: e.target.value })}
                  placeholder="Enter specific topic or task details..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              {/* Actual Hours */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Actual Hours <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={extraTaskForm.actualHours}
                  onChange={(e) => setExtraTaskForm({ ...extraTaskForm, actualHours: e.target.value })}
                  placeholder="Hours spent"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              {/* Status & Bugs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={extraTaskForm.status}
                    onChange={(e) => setExtraTaskForm({ ...extraTaskForm, status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="Completed">Completed</option>
                    <option value="In Progress">In Progress</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Bugs (Optional)
                  </label>
                  <input
                    type="text"
                    value={extraTaskForm.bugs}
                    onChange={(e) => setExtraTaskForm({ ...extraTaskForm, bugs: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Remarks
                </label>
                <input
                  type="text"
                  value={extraTaskForm.remarks}
                  onChange={(e) => setExtraTaskForm({ ...extraTaskForm, remarks: e.target.value })}
                  placeholder="e.g. Extra task completed during sprint"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsAddExtraModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leave Dates Floating Portal Dropdown (Renders outside table hierarchy to prevent clipping) */}
      {openLeaveDropdownEmp && activeLeaveEmpGroup && leaveDropdownPos && (
        createPortal(
          <div
            data-leave-dropdown
            onMouseEnter={handleCancelCloseLeaveDropdown}
            onMouseLeave={handleScheduleCloseLeaveDropdown}
            style={{
              position: 'fixed',
              top: `${leaveDropdownPos.top}px`,
              left: `${leaveDropdownPos.left}px`,
              width: '270px',
              zIndex: 99999,
            }}
            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col text-left animate-in fade-in zoom-in-95 duration-100"
          >
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-extrabold uppercase text-slate-700 dark:text-slate-200 tracking-tight">
                  Sprint Leave Dates
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {activeLeaveEmpGroup.leaveDates.length} selected &bull; {activeLeaveEmpGroup.leaveHrs} hrs
                </div>
              </div>
              {activeLeaveEmpGroup.leaveDates.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearLeaveDates(activeLeaveEmpGroup.employeeName)}
                  className="text-[10px] font-bold text-slate-600 hover:text-black dark:text-slate-400 dark:hover:text-white hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="p-1.5 overflow-y-auto max-h-56 divide-y divide-slate-100 dark:divide-slate-800">
              {(!activeLeaveEmpGroup.sprintWorkdays || activeLeaveEmpGroup.sprintWorkdays.length === 0) ? (
                <div className="p-3 text-center text-xs text-slate-400 italic">
                  No sprint workdays available.
                </div>
              ) : (
                activeLeaveEmpGroup.sprintWorkdays.map((dateStr) => {
                  const isSelected = activeLeaveEmpGroup.leaveDates.includes(dateStr);
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => handleToggleLeaveDate(activeLeaveEmpGroup.employeeName, dateStr)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition-colors text-xs cursor-pointer ${
                        isSelected
                          ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100 font-bold'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] ${
                            isSelected
                              ? 'bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900 font-black'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span>{formatDateAndDay(dateStr)}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold opacity-60">8 hrs</span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="p-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
              <button
                type="button"
                onClick={() => setOpenLeaveDropdownEmp(null)}
                className="px-3 py-1 rounded-md text-[11px] font-bold bg-primary-600 text-white hover:bg-primary-700 cursor-pointer shadow-xs"
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )
      )}
    </div>
  );
};

export default SprintClosingReview;

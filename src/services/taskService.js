import api from './api';
import { getSprintCapacityHours, sanitizeTaskType, getAllCachedProjectTasks, deduplicateTasks } from '../utils/helpers';

export const toFrontendStatus = (status) => {
  if (!status) return 'todo';
  const raw = String(status).trim().toLowerCase();
  const s = raw.replace(/[\s_\-\/]+/g, '');

  if (
    raw === 'done' ||
    raw === 'completed' ||
    raw === 'complete' ||
    raw === 'closed' ||
    raw === 'delivered' ||
    s.includes('done') ||
    s.includes('complet') ||
    s.includes('closed') ||
    s.includes('deliver')
  ) {
    return 'done';
  }

  // 2. Review / Code Review & QA (Checked BEFORE standalone QA to prevent 'Code Review & QA' ending with 'qa' from mapping to testing)
  if (
    raw === 'review' ||
    raw === 'code_review' ||
    raw === 'code review' ||
    raw === 'code review & qa' ||
    raw === 'code review and qa' ||
    s.includes('review') ||
    s.includes('code')
  ) {
    return 'review';
  }

  // 3. Testing / QA (Standalone QA or Testing)
  if (
    raw === 'testing' ||
    raw === 'test' ||
    raw === 'qa' ||
    raw === 'qa test' ||
    raw === 'qa testing' ||
    raw === 'testing / qa' ||
    raw === 'testing/qa' ||
    s.includes('testing') ||
    s.includes('qatest') ||
    s === 'qa' ||
    s.startsWith('qa') ||
    s.endsWith('qa')
  ) {
    return 'testing';
  }

  if (
    raw === 'in_progress' ||
    raw === 'inprogress' ||
    raw === 'in progress' ||
    raw === 'doing' ||
    raw === 'dev' ||
    raw === 'development' ||
    raw === 'active' ||
    s.includes('progress') ||
    s.includes('doing') ||
    s.includes('dev') ||
    s.includes('active')
  ) {
    return 'in_progress';
  }

  if (
    raw === 'todo' ||
    raw === 'to do' ||
    raw === 'backlog' ||
    raw === 'open' ||
    raw === 'pending' ||
    s.includes('todo') ||
    s.includes('backlog') ||
    s.includes('open') ||
    s.includes('pending')
  ) {
    return 'todo';
  }

  // Check custom columns from localStorage
  try {
    const saved = localStorage.getItem('mpx_kanban_custom_columns');
    if (saved) {
      const cols = JSON.parse(saved);
      if (Array.isArray(cols)) {
        const match = cols.find((c) => {
          const cId = String(c.id).toLowerCase().trim();
          const cTitle = String(c.title).toLowerCase().trim();
          const cNorm = cTitle.replace(/[\s_\-\/]+/g, '');
          return raw === cId || raw === cTitle || s === cNorm || raw.includes(cId) || raw.includes(cTitle);
        });
        if (match) return match.id;
      }
    }
  } catch {}

  return raw;
};

export const toBackendStatus = (status) => {
  if (!status) return 'To Do / Backlog';
  const s = String(status).toLowerCase().trim();
  if (s === 'todo' || s === 'to do') return 'To Do / Backlog';
  if (s === 'in_progress' || s === 'inprogress' || s === 'in progress') return 'In Progress';
  if (s === 'review' || s === 'code_review' || s === 'code review' || s === 'code review & qa' || s === 'code review and qa') return 'Code Review & QA';
  if (s === 'testing' || s === 'qa' || s === 'testing / qa' || s === 'testing/qa') return 'Testing';
  if (s === 'done' || s === 'completed') return 'Completed';

  // Check custom columns from localStorage to restore human-readable title
  try {
    const saved = localStorage.getItem('mpx_kanban_custom_columns');
    if (saved) {
      const cols = JSON.parse(saved);
      if (Array.isArray(cols)) {
        const match = cols.find(
          (c) => String(c.id).toLowerCase().trim() === s || String(c.title).toLowerCase().trim() === s
        );
        if (match) return match.title;
      }
    }
  } catch {}

  return status;
};

const deriveSprintMetadata = (sprintDuration, startDateStr = '', closingDateStr = '') => {
  const match = String(sprintDuration || '').trim().match(/^([A-Za-z]+)\s*\(\s*(\d+)\s*-\s*(\d+)\s*\)$/);
  if (match) {
    const month = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
    return { month, week: `${match[2]}-${match[3]}` };
  }

  if (startDateStr) {
    const start = new Date(`${startDateStr.slice(0, 10)}T00:00:00`);
    if (!isNaN(start.getTime())) {
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const month = monthNames[start.getMonth()];
      const weekNum = Math.floor((start.getDate() - 1) / 7) + 1;

      let week = `Week ${weekNum}`;
      if (closingDateStr) {
        const end = new Date(`${closingDateStr.slice(0, 10)}T00:00:00`);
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
      return { month, week };
    }
  }

  return { month: '', week: '' };
};

const cacheTaskDepartment = (keys, dept) => {
  const cleanDept = String(dept || '').trim();
  if (!cleanDept) return;
  try {
    keys.filter(Boolean).forEach((k) => {
      const s = String(k).trim();
      if (!s) return;
      localStorage.setItem(`mpx_task_dept_${s}`, cleanDept);
      const stripped = s.replace(/^sprint-/i, '').trim();
      if (stripped && stripped !== s) localStorage.setItem(`mpx_task_dept_${stripped}`, cleanDept);
    });
  } catch {}
};

const getCachedTaskDepartment = (t) => {
  const explicit = String(t?.department || t?.sprint_department || '').trim();
  if (explicit) return explicit;
  try {
    const keys = [t?.id, t?.rawId, t?.task_id].filter(Boolean);
    for (const k of keys) {
      const s = String(k).trim();
      const stripped = s.replace(/^sprint-/i, '').trim();
      const cached = localStorage.getItem(`mpx_task_dept_${s}`) || (stripped ? localStorage.getItem(`mpx_task_dept_${stripped}`) : '');
      if (cached && cached.trim()) return cached.trim();
    }
  } catch {}
  return '';
};

export const normalizeTaskFromBackend = (t) => {
  if (!t) return null;
  const tagList = Array.isArray(t.tags)
    ? t.tags
    : typeof t.tags === 'string' && t.tags.trim()
    ? t.tags.split(',').map((s) => s.trim()).filter(Boolean)
    : ['General'];

  const rawId = String(t.id || t.rawId || t.task_id || '').trim();
  const isPrjFormat = /^(?:mpx-)?prj-\d+-tsk-\d+/i.test(rawId);
  const pName = String(t.projectName || t.project_association || t.project || t.project_name || t.project_title || '').trim();
  const pId = String(t.projectId || t.project_id || '').trim();
  const hasProject = isPrjFormat || (
    pName && !['general', 'none', 'n/a', 'null', 'undefined', 'sprint', 'sprint plan', 'all', 'all projects', ''].includes(pName.toLowerCase())
  ) || (
    pId && !['general', 'none', 'n/a', 'null', 'undefined', '0', ''].includes(pId.toLowerCase())
  );

  const sprintDur = String(t.sprint_duration || t.sprint || '').trim();
  const hasSprintDur = sprintDur !== '' && !['null', 'none', 'undefined', ''].includes(sprintDur.toLowerCase());

  const isExplicitSprint = t.isSprintTask === true || t.is_sprint_task === true || String(t.task_id || '').toLowerCase().startsWith('sprint-');
  const isExplicitNonSprint = t.isSprintTask === false || t.is_sprint_task === false;

  const isSprintItem = !isExplicitNonSprint && (
    isExplicitSprint ||
    hasSprintDur ||
    (!hasProject && /^\d+$/.test(rawId) && !t.task_id)
  );

  const totalHrs = isSprintItem
    ? (t.total_hours !== undefined && t.total_hours !== null && t.total_hours !== '' ? Number(t.total_hours) : getSprintCapacityHours(t.sprint_duration || t.sprint))
    : null;
  const leaveHrs = isSprintItem ? (Number(t.leave_hours) || 0) : null;
  const planHrs = isSprintItem && totalHrs !== null ? (totalHrs - leaveHrs) : null;
  const sprintMetadata = deriveSprintMetadata(
    t.sprint_duration || t.sprint,
    t.sprint_start_date || t.sprintStartDate,
    t.sprint_closing_date || t.sprintClosingDate
  );

  const formatTaskIdHelper = (item) => {
    const rawTaskId = String(item?.task_id || '').trim();
    if (/^PRJ-\d+-TSK-\d+/i.test(rawTaskId)) return rawTaskId.toUpperCase();
    if (item?.id && /^PRJ-\d+-TSK-\d+/i.test(String(item.id))) return String(item.id).toUpperCase();
    if (isSprintItem) return rawTaskId || (item?.id ? String(item.id) : 'SPRINT-1');
    return rawTaskId || (item?.id ? String(item.id) : 'PRJ-001-TSK-01');
  };

  const progressVal = (() => {
    const st = String(t.task_status || t.status || '').toLowerCase().trim();
    if (st.includes('done') || st.includes('completed') || st.includes('delivered') || st.includes('closed')) return 100;

    // Show percentage as it is in projects page
    if (t.progress !== undefined && t.progress !== null && t.progress !== '') {
      const num = Number(t.progress);
      if (!isNaN(num)) return Math.min(100, Math.max(0, num));
    }
    if (t.task_progress !== undefined && t.task_progress !== null && t.task_progress !== '') {
      const num = Number(t.task_progress);
      if (!isNaN(num)) return Math.min(100, Math.max(0, num));
    }
    if (t.efficiency_status && String(t.efficiency_status).includes('%')) {
      const p = parseFloat(t.efficiency_status);
      if (!isNaN(p)) return Math.min(100, Math.max(0, p));
    }
    if (t.efficiencyStatus && String(t.efficiencyStatus).includes('%')) {
      const p = parseFloat(t.efficiencyStatus);
      if (!isNaN(p)) return Math.min(100, Math.max(0, p));
    }
    try {
      const keys = [t.task_id, t.id, t.rawId].filter(Boolean);
      for (const k of keys) {
        const localProg = localStorage.getItem(`task_progress_${k}`);
        if (localProg !== null && localProg !== undefined && localProg !== '') {
          const p = Number(localProg);
          if (!isNaN(p)) return Math.min(100, Math.max(0, p));
        }
      }
    } catch {}
    return 0;
  })();

  const derivedProjectId = (() => {
    if (t.projectId || t.project_id) return t.projectId || t.project_id;
    const m = String(t.task_id || t.id || '').match(/^(?:MPX-)?PRJ-(\d+)/i);
    return m ? `MPX-PRJ-${m[1]}` : '';
  })();

  return {
    ...t,
    id: formatTaskIdHelper(t),
    rawId: t.task_id || t.id,
    projectId: isSprintItem ? '' : (t.projectId || t.project_id || derivedProjectId || ''),
    project_id: isSprintItem ? '' : (t.project_id || t.projectId || derivedProjectId || ''),
    isSprintTask: isSprintItem,
    is_sprint_task: isSprintItem,
    title: isSprintItem
      ? (t.task_description || t.description || t.task_title || t.title || 'Sprint Task')
      : (t.task_title || t.title || t.task_description || 'Untitled Task'),
    description: isSprintItem
      ? (t.task_description || t.description || '')
      : (t.task_description || t.description || t.task_title || ''),
    projectName: isSprintItem ? '' : (t.project_association || t.projectName || t.project_id || t.project || ''),
    project_association: isSprintItem ? '' : (t.project_association || t.projectName || t.project_id || t.project || ''),
    sprint: t.sprint_duration || t.sprint || '',
    sprintStartDate: t.sprint_start_date || t.sprintStartDate || '',
    sprintClosingDate: t.sprint_closing_date || t.sprintClosingDate || '',
    leaveDates: Array.isArray(t.leave_dates) ? t.leave_dates : (() => { try { return JSON.parse(t.leave_dates || '[]'); } catch { return []; } })(),
    week: t.sprint_week || t.week || sprintMetadata.week,
    month: t.sprint_month || t.month || sprintMetadata.month,
    assignee: t.assigned_employee || t.assignee || t.employee || 'Unassigned',
    employee: t.assigned_employee || t.employee || t.assignee || 'Unassigned',
    reviewerName: t.reviewer_name || t.reviewerName || t.reviewer || 'Unassigned',
    reviewer: t.reviewer_name || t.reviewerName || t.reviewer || 'Unassigned',
    testerName: t.tester_name || t.testerName || t.tester || t.qa_tester || 'Unassigned',
    tester: t.tester_name || t.testerName || t.tester || t.qa_tester || 'Unassigned',
    roleName: t.role_name || t.roleName || '',
    department: getCachedTaskDepartment(t),
    priority: t.priority || 'medium',
    status: toFrontendStatus(t.task_status || t.status),
    progress: progressVal,
    task_progress: progressVal,
    efficiencyStatus: (String(t.task_status || '').toLowerCase().includes('completed') || String(t.status || '').toLowerCase().includes('done') || String(t.task_status || '').toLowerCase().includes('closed') || String(t.task_status || '').toLowerCase().includes('delivered'))
      ? '100%'
      : ((t.efficiency_status && String(t.efficiency_status).includes('%') && t.efficiency_status !== '100%') ? t.efficiency_status : `${progressVal}%`),
    dueDate: t.due_date || t.dueDate || '',
    tags: tagList,
    taskType: (() => {
      const explicit = t.taskType || t.task_type;
      const desc = t.task_description || t.description || t.task_title || t.title || '';
      const cleanKeys = [t.id, t.rawId, t.task_id].filter(Boolean);
      for (const k of cleanKeys) {
        try {
          const cached = localStorage.getItem(`task_type_${k}`);
          if (cached && cached !== 'Project') return sanitizeTaskType(cached, desc);
        } catch {}
      }

      const rawTags = typeof t.tags === 'string' ? t.tags : (Array.isArray(t.tags) ? t.tags.join(', ') : '');
      if (rawTags) {
        const typeMatch = rawTags.match(/type:\s*([^,;]+)/i);
        if (typeMatch && typeMatch[1]) return sanitizeTaskType(typeMatch[1].trim(), desc);
      }

      return sanitizeTaskType(explicit, desc);
    })(),
    task_type: (() => {
      const explicit = t.task_type || t.taskType;
      const desc = t.task_description || t.description || t.task_title || t.title || '';
      return sanitizeTaskType(explicit, desc);
    })(),
    estimatedHours: Number(t.estimated_hours) || 0,
    actualHours: Number(t.actual_hours) || 0,
    totalHours: totalHrs,
    leaveHours: leaveHrs,
    planningHours: planHrs,
    bugs: (() => {
      if (t.bugs && t.bugs !== '-') return t.bugs;
      if (t.bug_issue_tracker && t.bug_issue_tracker !== '-') return t.bug_issue_tracker;
      const cleanKeys = [t.id, t.rawId, t.task_id].filter(Boolean);
      for (const k of cleanKeys) {
        try {
          const cached = localStorage.getItem(`task_bugs_${k}`);
          if (cached && cached !== '-') return cached;
        } catch {}
      }
      return '';
    })(),
    remarks: (() => {
      const r = t.remarks;
      if (!r) return '';
      const s = String(r).trim();
      if (s.toLowerCase() === 'added to sprint' || s === '-' || s.toLowerCase() === 'approved by reviewer upon moving to completed.') {
        return '';
      }
      return s;
    })(),
    holidayRemarks: t.holidayRemarks || t.holiday_remarks || (() => {
      const cleanKeys = [t.id, t.rawId, t.task_id].filter(Boolean);
      for (const k of cleanKeys) {
        try {
          const cached = localStorage.getItem(`task_holiday_remarks_${k}`);
          if (cached) return cached;
        } catch {}
      }
      const rawTags = typeof t.tags === 'string' ? t.tags : (Array.isArray(t.tags) ? t.tags.join(', ') : '');
      if (rawTags) {
        const match = rawTags.match(/holiday_remarks:\s*([^,;]+)/i);
        if (match && match[1]) return match[1].trim();
      }
      return '';
    })(),
    holiday_remarks: t.holiday_remarks || t.holidayRemarks || '',
    commentsCount: 0,
    attachmentsCount: 0,
    taskOrder: t.taskOrder !== undefined && t.taskOrder !== null ? t.taskOrder : (t.task_order !== undefined ? t.task_order : undefined),
    topicIndex: t.topicIndex !== undefined && t.topicIndex !== null ? t.topicIndex : (t.topic_index !== undefined ? t.topic_index : undefined),
  };
};

let fallbackNextId = 0;

export const normalizeTaskToBackend = (data) => {
  const sprintVal = data.sprint || data.sprint_duration || null;
  const hasSprint = Boolean(sprintVal && String(sprintVal).trim() !== '');

  const stNorm = String(data.status || data.task_status || '').toLowerCase().trim();
  const isDone = stNorm.includes('done') || stNorm.includes('completed') || stNorm.includes('delivered') || stNorm.includes('closed');
  const isTodo = stNorm.includes('todo') || stNorm.includes('backlog') || !stNorm;
  const numProg = isDone ? 100 : (isTodo ? 0 : (data.progress !== undefined ? Number(data.progress) : (data.task_progress !== undefined ? Number(data.task_progress) : 0)));

  const sStart = hasSprint ? (data.sprintStartDate || data.sprint_start_date || null) : null;
  const sClose = hasSprint ? (data.sprintClosingDate || data.sprint_closing_date || null) : null;
  const sMeta = (hasSprint && (!data.week || !data.month))
    ? deriveSprintMetadata(sprintVal, sStart, sClose)
    : { week: '', month: '' };

  return {
    task_title: data.title || data.task_title || data.description || 'Untitled Task',
    task_description: data.description !== undefined ? data.description : data.task_description,
    project_association: data.projectName || data.project_association || null,
    sprint_duration: hasSprint ? sprintVal : null,
    sprint_start_date: sStart,
    sprint_closing_date: sClose,
    leave_dates: hasSprint
      ? (typeof (data.leaveDates || data.leave_dates) === 'string'
          ? (data.leaveDates || data.leave_dates)
          : JSON.stringify(data.leaveDates || data.leave_dates || []))
      : null,
    sprint_week: hasSprint ? (data.week || data.sprint_week || sMeta.week || null) : null,
    sprint_month: hasSprint ? (data.month || data.sprint_month || sMeta.month || null) : null,
    assigned_employee: data.assigned_employee || data.assignedEmployee || data.employee || data.assignee || null,
    creator_role: data.creator_role || data.creatorRole || 'ADMIN',
    creator_name: data.creator_name || data.creatorName || null,
    role_name: data.roleName || data.role_name || null,
    department: data.department || data.sprintDepartment || data.sprint_department || null,
    reviewer_name: data.reviewerName || data.reviewer_name || null,
    tester_name: data.testerName || data.tester_name || data.tester || data.qa_tester || null,
    review_decision: data.reviewDecision || data.review_decision || null,
    task_type: sanitizeTaskType(data.taskType || data.task_type, data.description || data.title || data.task_description),
    priority: data.priority || 'medium',
    task_status: toBackendStatus(data.status || data.task_status),
    efficiency_status: isDone ? '100%' : `${numProg}%`,
    progress: numProg,
    task_progress: numProg,
    due_date: data.dueDate || data.due_date || null,
    tags: hasSprint
      ? undefined
      : (() => {
          const taskTypeVal = data.taskType || data.task_type || 'Project';
          let baseTags = Array.isArray(data.tags) ? data.tags.join(', ') : (data.tags || '');
          if (taskTypeVal && taskTypeVal !== 'Project' && !baseTags.includes('type:')) {
            baseTags = baseTags ? `${baseTags}, type:${taskTypeVal}` : `type:${taskTypeVal}`;
          }
          if ((data.holidayRemarks || data.holiday_remarks) && !baseTags.includes('holiday_remarks:')) {
            const hVal = data.holidayRemarks || data.holiday_remarks;
            baseTags = baseTags ? `${baseTags}, holiday_remarks:${hVal}` : `holiday_remarks:${hVal}`;
          }
          return baseTags || null;
        })(),
    estimated_hours: hasSprint ? (Number(data.estimatedHours !== undefined ? data.estimatedHours : data.estimated_hours) || 0.0) : null,
    actual_hours: hasSprint ? (Number(data.actualHours !== undefined ? data.actualHours : data.actual_hours) || 0.0) : null,
    total_hours: hasSprint ? Number(data.totalHours !== undefined ? data.totalHours : (data.total_hours !== undefined ? data.total_hours : getSprintCapacityHours(sprintVal))) : null,
    leave_hours: hasSprint ? (Number(data.leaveHours !== undefined ? data.leaveHours : data.leave_hours) || 0.0) : null,
    bugs: data.bugs !== undefined && data.bugs !== '-' ? data.bugs : (data.bug_issue_tracker !== '-' ? data.bug_issue_tracker : null),
    bug_issue_tracker: data.bugs !== undefined && data.bugs !== '-' ? data.bugs : (data.bug_issue_tracker !== '-' ? data.bug_issue_tracker : null),
    remarks: (() => {
      const r = data.remarks;
      if (!r) return null;
      const s = String(r).trim();
      if (s.toLowerCase() === 'added to sprint' || s === '-' || s.toLowerCase() === 'approved by reviewer upon moving to completed.') {
        return null;
      }
      return s;
    })(),
  };
};


// Global in-memory cache and in-flight request deduplication for tasks
let tasksCache = null;
let tasksCacheTime = 0;
let tasksInFlight = null;
const taskDetailCache = new Map();
const taskDetailInFlight = new Map();
const TASKS_CACHE_TTL = 20000; // 20 seconds

export const invalidateTaskCache = (taskId = null) => {
  tasksCache = null;
  tasksCacheTime = 0;
  tasksInFlight = null;
  if (taskId) {
    const k = String(taskId).trim().toLowerCase();
    taskDetailCache.delete(k);
    taskDetailInFlight.delete(k);
  } else {
    taskDetailCache.clear();
    taskDetailInFlight.clear();
  }
};

export const taskService = {
  getPaginatedTasks: async ({ page = 1, limit = 15, search = '', priority = '', task_status = '' } = {}) => {
    try {
      const params = { page, limit };
      if (search && search.trim()) params.search = search.trim();
      if (priority && priority !== 'All' && priority !== 'all') params.priority = priority;
      if (task_status && task_status !== 'All' && task_status !== 'all') params.task_status = task_status;
      const res = await api.get('/api/tasks/', { params });
      if (res && res.items) {
        return {
          items: res.items,
          total: res.total,
          page: res.page,
          limit: res.limit,
          totalPages: res.totalPages,
        };
      }
      const list = Array.isArray(res) ? res : (res?.data || []);
      return {
        items: list,
        total: list.length,
        page: 1,
        limit: list.length,
        totalPages: 1,
      };
    } catch (err) {
      console.warn('Backend getPaginatedTasks API unreachable or failed:', err.message);
      return { items: [], total: 0, page: 1, limit, totalPages: 1 };
    }
  },
  getTasks: async (params = {}, options = {}) => {
    const hasParams = params && Object.keys(params).length > 0;
    const { forceRefresh = false } = typeof options === 'boolean' ? { forceRefresh: options } : options;
    const now = Date.now();

    // 1. Check in-memory cache if no custom query params
    if (!hasParams && !forceRefresh && tasksCache && (now - tasksCacheTime < TASKS_CACHE_TTL)) {
      return tasksCache;
    }

    // 2. Return in-flight request promise to deduplicate simultaneous requests
    if (!hasParams && !forceRefresh && tasksInFlight) {
      return tasksInFlight;
    }

    const fetchPromise = (async () => {
      let remoteItems = [];
      try {
        const res = await api.get('/api/tasks/', { params });
        remoteItems = Array.isArray(res) ? res : res?.data || [];
      } catch (err) {
        console.warn('Backend getTasks API unreachable or failed:', err.message);
      }
      const hasSprintInRemote = remoteItems.some(
        (t) => t && (t.sprint_duration || t.sprint || t.isSprintTask || t.is_sprint_task || /^\d+$/.test(String(t.id)))
      );
      if (!hasSprintInRemote && !hasParams) {
        try {
          const sprintRes = await api.get('/api/tasks/sprint/');
          const sprintItems = Array.isArray(sprintRes) ? sprintRes : sprintRes?.data || [];
          if (sprintItems.length > 0) {
            remoteItems = [...remoteItems, ...sprintItems];
          }
        } catch {}
      }
      const localProjectTasks = typeof getAllCachedProjectTasks === 'function' ? getAllCachedProjectTasks() : [];
      const combined = [...remoteItems, ...localProjectTasks];
      const normalized = combined.map(normalizeTaskFromBackend).filter(Boolean);
      const result = typeof deduplicateTasks === 'function' ? deduplicateTasks(normalized) : normalized;

      if (!hasParams) {
        tasksCache = result;
        tasksCacheTime = Date.now();

        // Populate detail cache with all fetched tasks
        result.forEach((t) => {
          if (t.id) taskDetailCache.set(String(t.id).trim().toLowerCase(), t);
          if (t.task_id) taskDetailCache.set(String(t.task_id).trim().toLowerCase(), t);
          if (t.rawId) taskDetailCache.set(String(t.rawId).trim().toLowerCase(), t);
        });
      }

      return result;
    })();

    if (!hasParams) {
      tasksInFlight = fetchPromise.finally(() => {
        tasksInFlight = null;
      });
      return tasksInFlight;
    }

    return fetchPromise;
  },

  getTask: async (id, options = {}) => {
    if (!id) return null;
    const cleanId = String(id).trim();
    const cleanIdLower = cleanId.toLowerCase();
    const { forceRefresh = false } = typeof options === 'boolean' ? { forceRefresh: options } : options;

    // 1. Check task detail cache first
    if (!forceRefresh && taskDetailCache.has(cleanIdLower)) {
      return taskDetailCache.get(cleanIdLower);
    }

    // 2. Check task directory cache if available
    if (!forceRefresh && tasksCache && tasksCache.length > 0) {
      const cached = tasksCache.find(
        (t) =>
          String(t.id || '').toLowerCase() === cleanIdLower ||
          String(t.task_id || '').toLowerCase() === cleanIdLower ||
          String(t.rawId || '').toLowerCase() === cleanIdLower
      );
      if (cached) {
        taskDetailCache.set(cleanIdLower, cached);
        return cached;
      }
    }

    // 3. Return in-flight request if already loading this task
    if (!forceRefresh && taskDetailInFlight.has(cleanIdLower)) {
      return taskDetailInFlight.get(cleanIdLower);
    }

    // 4. Dispatch request with in-flight deduplication
    const fetchPromise = (async () => {
      try {
        const res = await api.get(`/api/tasks/${encodeURIComponent(cleanId)}`);
        if (res && (res.id || res.task_id || res.task_title || res.title || res.task_description)) {
          const norm = normalizeTaskFromBackend(res);
          taskDetailCache.set(cleanIdLower, norm);
          if (norm.id) taskDetailCache.set(String(norm.id).toLowerCase(), norm);
          if (norm.task_id) taskDetailCache.set(String(norm.task_id).toLowerCase(), norm);
          return norm;
        }
      } catch (err) {
        // Fallback: look up in tasks directory
      }

      try {
        const allTasks = await taskService.getTasks({}, { forceRefresh });
        const match = (allTasks || []).find(
          (t) =>
            String(t.id || '').toLowerCase() === cleanIdLower ||
            String(t.task_id || t.rawId || '').toLowerCase() === cleanIdLower
        );
        if (match) {
          taskDetailCache.set(cleanIdLower, match);
          return match;
        }
        return null;
      } catch (err) {
        console.error('Failed to resolve task details:', err);
        return null;
      }
    })();

    taskDetailInFlight.set(cleanIdLower, fetchPromise.finally(() => {
      taskDetailInFlight.delete(cleanIdLower);
    }));

    return fetchPromise;
  },

  createTask: async (data) => {
    invalidateTaskCache();
    const isSprint = Boolean(
      data?.isSprintTask ||
      data?.is_sprint_task ||
      data?.sprint ||
      data?.sprint_duration ||
      (data?.taskType && String(data.taskType).toLowerCase().includes('sprint')) ||
      (data?.task_type && String(data.task_type).toLowerCase().includes('sprint')) ||
      String(data?.id || data?.task_id || '').toLowerCase().startsWith('sprint-')
    );
    const payload = normalizeTaskToBackend(data);
    try {
      const res = await api.post('/api/tasks/', payload);
      const cleanKeys = [res?.task_id, res?.id, data?.task_id, data?.id].filter(Boolean).map((x) => String(x).toLowerCase());
      // Fresh task creation: unblock ID in deletedList if reused
      try {
        const deletedStr = localStorage.getItem('mpx_deleted_task_ids');
        if (deletedStr) {
          const list = JSON.parse(deletedStr);
          const filtered = list.filter((k) => !cleanKeys.includes(String(k).toLowerCase()));
          localStorage.setItem('mpx_deleted_task_ids', JSON.stringify(filtered));
        }
      } catch {}
      const chosenType = data.taskType || data.task_type || payload.task_type;
      for (const k of cleanKeys) {
        try {
          // Fresh task re-creation: purge legacy comments, bug caches, holiday remarks
          localStorage.removeItem(`task_comments_${k}`);
          localStorage.removeItem(`task_bugs_${k}`);
          localStorage.removeItem(`task_holiday_remarks_${k}`);

          const normSt = String(res?.task_status || res?.status || data?.status || '').toLowerCase().trim();
          if (normSt.includes('done') || normSt.includes('completed') || normSt.includes('delivered') || normSt.includes('closed')) {
            localStorage.setItem(`task_progress_${k}`, '100');
          } else {
            localStorage.removeItem(`task_progress_${k}`);
          }
          if (chosenType && chosenType !== 'Project') {
            localStorage.setItem(`task_type_${k}`, chosenType);
          }
        } catch {}
      }
      const chosenDept = data?.department || data?.sprintDepartment || data?.sprint_department || payload?.department;
      cacheTaskDepartment([res?.id, res?.rawId, res?.task_id, data?.id, data?.rawId, data?.task_id], chosenDept);
      const normalized = normalizeTaskFromBackend({
        ...res,
        isSprintTask: isSprint,
        is_sprint_task: isSprint,
        department: res?.department || chosenDept,
        sprint: res?.sprint_duration || data?.sprint || data?.sprint_duration,
        sprint_duration: res?.sprint_duration || data?.sprint || data?.sprint_duration,
        sprintStartDate: res?.sprint_start_date || data?.sprintStartDate || data?.sprint_start_date,
        sprint_start_date: res?.sprint_start_date || data?.sprintStartDate || data?.sprint_start_date,
        sprintClosingDate: res?.sprint_closing_date || data?.sprintClosingDate || data?.sprint_closing_date,
        sprint_closing_date: res?.sprint_closing_date || data?.sprintClosingDate || data?.sprint_closing_date,
        taskOrder: data.taskOrder,
        topicIndex: data.topicIndex,
      });
      const normStatus = String(normalized.status || normalized.task_status || 'todo').toLowerCase().trim();
      const isTodo = ['todo', 'backlog', 'to_do', 'open'].includes(normStatus) || !normStatus;
      const finalProgress = isTodo ? 0 : (normalized.progress ?? 0);
      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated', { detail: normalized }));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
        try {
          const deletedStr = localStorage.getItem('mpx_deleted_task_ids');
          if (deletedStr) {
            const deletedList = JSON.parse(deletedStr);
            const toRemove = cleanKeys.map(String);
            const cleaned = deletedList.filter((d) => !toRemove.includes(String(d)));
            localStorage.setItem('mpx_deleted_task_ids', JSON.stringify(cleaned));
          }
        } catch {}
      } catch {}
      return {
        ...normalized,
        progress: finalProgress,
        task_progress: finalProgress,
        efficiencyStatus: isTodo ? '0%' : (finalProgress === 100 ? '100%' : `${finalProgress}%`),
        efficiency_status: isTodo ? '0%' : (finalProgress === 100 ? '100%' : `${finalProgress}%`),
        taskOrder: data.taskOrder !== undefined ? data.taskOrder : normalized.taskOrder,
        topicIndex: data.topicIndex !== undefined ? data.topicIndex : normalized.topicIndex,
      };
    } catch (err) {
      console.warn('Backend task creation unreachable; fallback local task created:', err.message);
      const digits = String(data.projectId || data.project_id || '').replace(/[^0-9]/g, '') || '001';
      const projPrefix = `PRJ-${String(digits).padStart(3, '0')}`;
      let nextSeq = 1;
      try {
        const cachedTasks = typeof getAllCachedProjectTasks === 'function' ? getAllCachedProjectTasks() : [];
        const existingSeqs = new Set();
        for (const t of cachedTasks) {
          const tid = String(t.task_id || t.id || t.rawId || '');
          const m = tid.match(new RegExp(`^${projPrefix}-TSK-(\\d+)`, 'i'));
          if (m) {
            const v = parseInt(m[1], 10);
            if (v > 0) existingSeqs.add(v);
          }
        }
        while (existingSeqs.has(nextSeq)) {
          nextSeq += 1;
        }
      } catch {}
      const taskId = isSprint ? `SPRINT-TSK-${Date.now()}` : `${projPrefix}-TSK-${String(nextSeq).padStart(2, '0')}`;

      const localTask = {
        id: taskId,
        task_id: taskId,
        ...payload,
        ...data,
        isSprintTask: isSprint,
        is_sprint_task: isSprint,
        taskOrder: data.taskOrder,
        topicIndex: data.topicIndex,
        created_at: new Date().toISOString(),
      };
      cacheTaskDepartment([taskId, data?.id, data?.task_id], data?.department || data?.sprintDepartment || data?.sprint_department || payload?.department);
      const normalized = normalizeTaskFromBackend(localTask);
      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated', { detail: normalized }));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
      } catch {}
      return normalized;
    }
  },

  updateTask: async (id, data) => {
    const rawId = String(id).trim();
    const isSprint = Boolean(
      data.isSprintTask ||
      data.is_sprint_task ||
      /^\d+$/.test(rawId) ||
      /^sprint-/i.test(rawId) ||
      data.sprint ||
      data.sprint_duration
    );
    const payload = normalizeTaskToBackend(data);

    if (data.progress !== undefined && data.progress !== null) {
      try {
        localStorage.setItem(`task_progress_${rawId}`, String(data.progress));
        if (data.id) localStorage.setItem(`task_progress_${data.id}`, String(data.progress));
        if (data.rawId) localStorage.setItem(`task_progress_${data.rawId}`, String(data.progress));
      } catch {}
    }

    const chosenDept = data?.department || data?.sprintDepartment || data?.sprint_department || payload?.department;
    cacheTaskDepartment([rawId, id, data?.id, data?.rawId, data?.task_id], chosenDept);

    if (isSprint) {
      const cleanId = String(id).replace(/^[^\d]*/, '') || id;
      try {
        const res = await api.patch(`/api/tasks/sprint/${encodeURIComponent(cleanId)}`, payload);
        cacheTaskDepartment([res?.id, res?.rawId, res?.task_id, cleanId], res?.department || chosenDept);
        return normalizeTaskFromBackend({ ...res, isSprintTask: true, is_sprint_task: true, department: res?.department || chosenDept });
      } catch (err) {
        console.warn('Backend update sprint plan unreachable; using fallback local task:', err.message);
        return normalizeTaskFromBackend({ id: rawId, ...payload, ...data, isSprintTask: true, is_sprint_task: true });
      }
    }

    let updatedResult = null;
    try {
      const res = await api.patch(`/api/tasks/kanban/${encodeURIComponent(rawId)}`, payload);
      updatedResult = normalizeTaskFromBackend(res);
    } catch (err) {
      try {
        const res = await api.patch(`/api/tasks/${encodeURIComponent(rawId)}`, payload);
        updatedResult = normalizeTaskFromBackend(res);
      } catch (err2) {
        console.warn('Backend update task unreachable; using fallback local task:', err2.message);
        updatedResult = normalizeTaskFromBackend({ id: rawId, ...payload, ...data });
      }
    }

    // Sync progress & status to local project caches
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const lk = localStorage.key(i);
        if (lk && /^mpx_project_tasks_/i.test(lk)) {
          const stored = localStorage.getItem(lk);
          if (stored) {
            const list = JSON.parse(stored);
            if (Array.isArray(list)) {
              let modified = false;
              const updated = list.map((t) => {
                if (String(t.id || t.task_id || t.rawId) === rawId) {
                  modified = true;
                  return {
                    ...t,
                    ...data,
                    progress: data.progress !== undefined ? data.progress : t.progress,
                    task_progress: data.task_progress !== undefined ? data.task_progress : (data.progress !== undefined ? data.progress : t.task_progress),
                    efficiency_status: data.efficiency_status || (data.progress !== undefined ? `${data.progress}%` : t.efficiency_status),
                    status: data.status || t.status,
                    task_status: data.task_status || t.task_status,
                  };
                }
                return t;
              });
              if (modified) {
                localStorage.setItem(lk, JSON.stringify(updated));
              }
            }
          }
        }
      }
    } catch {}

    return updatedResult;
  },

  updateTaskStatus: async (id, status, extraData = {}) => {
    const rawId = String(id).trim();
    const isSprint = Boolean(
      extraData.isSprintTask ||
      extraData.is_sprint_task ||
      /^\d+$/.test(rawId) ||
      /^sprint-/i.test(rawId)
    );
    const backendStatus = toBackendStatus(status);
    const isCompleted = backendStatus === 'Completed' || String(status || '').toLowerCase() === 'done' || String(status || '').toLowerCase() === 'completed';

    const cleanKeys = [id, rawId].filter(Boolean);
    let progressToUse;
    if (isCompleted) {
      progressToUse = 100;
      try {
        for (const k of cleanKeys) {
          localStorage.setItem(`task_progress_${k}`, '100');
        }
      } catch {}
    } else if (extraData.progress !== undefined) {
      progressToUse = Math.min(100, Math.max(0, Number(extraData.progress) || 0));
      try {
        for (const k of cleanKeys) {
          localStorage.setItem(`task_progress_${k}`, String(progressToUse));
        }
      } catch {}
    } else {
      let localFound = null;
      try {
        for (const k of cleanKeys) {
          const loc = localStorage.getItem(`task_progress_${k}`);
          if (loc !== null && loc !== undefined && loc !== '' && loc !== '100') {
            localFound = Number(loc);
            break;
          }
        }
      } catch {}
      progressToUse = (localFound !== null && !isNaN(localFound)) ? localFound : (extraData.task_progress !== undefined ? Number(extraData.task_progress) : undefined);
    }

    const payload = {
      task_status: backendStatus,
      ...(progressToUse !== undefined ? {
        efficiency_status: `${progressToUse}%`,
        progress: progressToUse,
        task_progress: progressToUse,
      } : {}),
      ...extraData,
    };

    let result = null;
    if (isSprint) {
      const cleanId = String(id).replace(/^[^\d]*/, '') || id;
      try {
        const res = await api.patch(`/api/tasks/sprint/${encodeURIComponent(cleanId)}`, payload);
        result = normalizeTaskFromBackend({ ...res, isSprintTask: true, is_sprint_task: true });
      } catch (err) {
        console.warn('Backend update sprint status failed:', err.message);
      }
    }

    // Sync status to local project caches
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const lk = localStorage.key(i);
          if (lk && /^mpx_project_tasks_/i.test(lk)) {
            const stored = localStorage.getItem(lk);
            if (stored) {
              const list = JSON.parse(stored);
              if (Array.isArray(list)) {
                let modified = false;
                const updated = list.map((t) => {
                  if (String(t.id || t.task_id || t.rawId) === rawId) {
                    modified = true;
                    return { ...t, status, task_status: toBackendStatus(status) };
                  }
                  return t;
                });
                if (modified) {
                  localStorage.setItem(lk, JSON.stringify(updated));
                }
              }
            }
          }
        }
      } catch {}

      if (!result) {
        try {
          const res = await api.patch(`/api/tasks/kanban/${encodeURIComponent(rawId)}/status`, payload);
        result = normalizeTaskFromBackend(res);
      } catch (err) {
        const res = await api.patch(`/api/tasks/${encodeURIComponent(rawId)}/status`, payload);
        result = normalizeTaskFromBackend(res);
      }
    }

    try {
      window.dispatchEvent(new Event('mpx_tasks_updated'));
      localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
    } catch {}

    return result;
  },

  deleteTask: async (id, taskObj = null) => {
    const rawId = String(id || '').trim();
    const cleanId = rawId.replace(/^sprint-/i, '');

    // Purge localStorage cache entries for deleted task
    try {
      const toAdd = [
        rawId,
        cleanId,
        taskObj?.id,
        taskObj?.task_id,
        taskObj?.rawId,
      ].filter(Boolean).map(String);

      const keysToPurge = [...toAdd, `sprint-${cleanId}`];
      try {
        const deletedStr = localStorage.getItem('mpx_deleted_task_ids');
        const deletedList = deletedStr ? JSON.parse(deletedStr) : [];
        let changed = false;
        for (const k of toAdd) {
          if (!deletedList.includes(k)) {
            deletedList.push(k);
            changed = true;
          }
        }
        if (changed) {
          localStorage.setItem('mpx_deleted_task_ids', JSON.stringify(deletedList));
        }

        // Also clean deleted task from all mpx_project_tasks_* cached project keys
        for (let i = 0; i < localStorage.length; i++) {
          const lk = localStorage.key(i);
          if (lk && /^mpx_project_tasks_/i.test(lk)) {
            const stored = localStorage.getItem(lk);
            if (stored) {
              const list = JSON.parse(stored);
              if (Array.isArray(list)) {
                const updated = list.filter((t) => {
                  const tIds = [t.id, t.task_id, t.rawId].filter(Boolean).map(String);
                  return !toAdd.some((delId) => tIds.includes(delId));
                });
                localStorage.setItem(lk, JSON.stringify(updated));
              }
            }
          }
        }
      } catch {}
      for (const k of keysToPurge) {
        localStorage.removeItem(`task_comments_${k}`);
        localStorage.removeItem(`task_progress_${k}`);
        localStorage.removeItem(`task_type_${k}`);
        localStorage.removeItem(`task_bugs_${k}`);
        localStorage.removeItem(`task_holiday_remarks_${k}`);
      }
    } catch {}

    try {
      window.dispatchEvent(new CustomEvent('mpx_tasks_updated', { detail: { deletedId: rawId } }));
      localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
    } catch {}

    // 1. Try unified endpoint /api/tasks/{cleanId}
    try {
      return await api.delete(`/api/tasks/${encodeURIComponent(cleanId)}`);
    } catch {
      // 2. Try sprint sub-router endpoint /api/tasks/sprint/{cleanId}
      try {
        return await api.delete(`/api/tasks/sprint/${encodeURIComponent(cleanId)}`);
      } catch {
        // 3. Try /api/tasks/{rawId}
        try {
          return await api.delete(`/api/tasks/${encodeURIComponent(rawId)}`);
        } catch (err) {
          console.warn('Failed deleting task from backend:', err.message);
          return null;
        }
      }
    }
  },

  getKanbanBoard: async (projectAssociation) => {
    const params = projectAssociation && projectAssociation !== 'All' ? { project_association: projectAssociation } : {};
    return await api.get('/api/tasks/kanban/board', { params });
  },

  getKanbanTasks: async (params = {}) => {
    const res = await api.get('/api/tasks/kanban/', { params });
    const items = Array.isArray(res) ? res : res?.data || [];
    return items.map((t) => normalizeTaskFromBackend({ ...t, isSprintTask: false, is_sprint_task: false }));
  },

  getSprintPlans: async (params = {}) => {
    const res = await api.get('/api/tasks/sprint/', { params });
    const items = Array.isArray(res) ? res : res?.data || [];
    return items.map((t) => normalizeTaskFromBackend({ ...t, isSprintTask: true, is_sprint_task: true }));
  },

  createSprintPlan: async (data) => {
    invalidateTaskCache();
    const payload = normalizeTaskToBackend({ ...data, isSprintTask: true, is_sprint_task: true });
    const res = await api.post('/api/tasks/sprint/', payload);
    const chosenDept = res?.department || data?.department || data?.sprintDepartment || data?.sprint_department || payload?.department;
    cacheTaskDepartment([res?.id, res?.rawId, res?.task_id, data?.id, data?.task_id], chosenDept);
    return normalizeTaskFromBackend({ ...res, isSprintTask: true, is_sprint_task: true, department: chosenDept });
  },

  closeSprint: async (data) => {
    invalidateTaskCache();
    try {
      const res = await api.post('/api/tasks/sprint/close', data);
      return res;
    } catch (err) {
      console.warn('closeSprint error:', err);
      return null;
    }
  },

  updateSprintPlan: async (id, data) => {
    invalidateTaskCache();
    const rawId = String(id || '').trim();
    const cleanId = rawId.replace(/^sprint-/i, '').trim();
    const payload = normalizeTaskToBackend({ ...data, isSprintTask: true, is_sprint_task: true });
    const res = await api.patch(`/api/tasks/sprint/${encodeURIComponent(cleanId)}`, payload);
    const chosenDept = res?.department || data?.department || data?.sprintDepartment || data?.sprint_department || payload?.department;
    cacheTaskDepartment([rawId, cleanId, res?.id, res?.rawId, res?.task_id, data?.id, data?.task_id], chosenDept);
    return normalizeTaskFromBackend({ ...res, isSprintTask: true, is_sprint_task: true, department: chosenDept });
  },

  deleteSprintPlan: async (id) => {
    invalidateTaskCache();
    const rawId = String(id || '').trim();
    const cleanId = rawId.replace(/^sprint-/i, '');
    try {
      return await api.delete(`/api/tasks/${encodeURIComponent(cleanId)}`);
    } catch {
      return await api.delete(`/api/tasks/sprint/${encodeURIComponent(cleanId)}`);
    }
  },

  getSprintBoardSummary: async (mode = 'active') => {
    try {
      return await api.get('/api/tasks/sprint/board-summary', { params: { mode } });
    } catch {
      return null;
    }
  },

  bulkCreateSprintPlans: async (tasksList = []) => {
    if (!Array.isArray(tasksList) || tasksList.length === 0) return [];
    invalidateTaskCache();
    const payloads = tasksList.map((d) => normalizeTaskToBackend({ ...d, isSprintTask: true, is_sprint_task: true }));
    try {
      const res = await api.post('/api/tasks/sprint/bulk-create', { tasks: payloads });
      const items = Array.isArray(res) ? res : [];
      return items.map((item, idx) => {
        const orig = tasksList[idx] || {};
        const chosenDept = item?.department || orig?.department || orig?.sprintDepartment || orig?.sprint_department || payloads[idx]?.department;
        cacheTaskDepartment([item?.id, item?.rawId, item?.task_id, orig?.id, orig?.task_id], chosenDept);
        return normalizeTaskFromBackend({ ...item, isSprintTask: true, is_sprint_task: true, department: chosenDept });
      });
    } catch (err) {
      // Fallback to sequential creation only if endpoint is unavailable (404/405)
      if (err?.response?.status && ![404, 405].includes(err.response.status)) {
        throw err;
      }
      const created = [];
      for (const item of tasksList) {
        created.push(await taskService.createTask(item));
      }
      return created;
    }
  },

  applyCommonLeaveBulk: async ({ taskIds = [], addedDates = [], removedDates = [], taskUpdates = [] }) => {
    invalidateTaskCache();
    const numericIds = taskIds
      .map((id) => parseInt(String(id).replace(/^sprint-/i, ''), 10))
      .filter((n) => !isNaN(n) && n > 0);
    const formattedUpdates = (taskUpdates || [])
      .map((u) => ({
        task_id: parseInt(String(u.taskId ?? u.task_id ?? '').replace(/^sprint-/i, ''), 10),
        leave_dates: u.leaveDates ?? u.leave_dates ?? null,
        estimated_hours: u.estimatedHours ?? u.estimated_hours ?? null,
      }))
      .filter((u) => !isNaN(u.task_id) && u.task_id > 0);

    const res = await api.patch('/api/tasks/sprint/common-leave', {
      task_ids: numericIds,
      added_dates: addedDates,
      removed_dates: removedDates,
      task_updates: formattedUpdates,
    });
    const items = Array.isArray(res) ? res : [];
    return items.map((item) => normalizeTaskFromBackend({ ...item, isSprintTask: true, is_sprint_task: true }));
  },

  bulkDeleteSprintPlans: async (taskIds = []) => {
    invalidateTaskCache();
    const numericIds = taskIds
      .map((id) => parseInt(String(id).replace(/^sprint-/i, ''), 10))
      .filter((n) => !isNaN(n) && n > 0);
    if (numericIds.length === 0) return { success: true, deleted_count: 0 };
    return await api.post('/api/tasks/sprint/bulk-delete', { task_ids: numericIds });
  },

  bulkCloseSprint: async ({
    taskIds = [],
    sprintDuration = '2 Weeks',
    sprintStartDate = null,
    sprintClosingDate = null,
    closingStatus = 'Delivered',
    closerRole = null,
    closerName = null,
    taskActualHours = {},
    taskUpdates = [],
  }) => {
    invalidateTaskCache();
    const numericIds = taskIds
      .map((id) => parseInt(String(id).replace(/^sprint-/i, ''), 10))
      .filter((n) => !isNaN(n) && n > 0);
    const formattedUpdates = (taskUpdates || [])
      .map((u) => ({
        task_id: parseInt(String(u.taskId ?? u.task_id ?? '').replace(/^sprint-/i, ''), 10),
        estimated_hours: u.estimatedHours ?? u.estimated_hours ?? null,
        actual_hours: u.actualHours ?? u.actual_hours ?? null,
        task_status: u.taskStatus ?? u.task_status ?? u.status ?? null,
        bugs: u.bugs ?? null,
        remarks: u.remarks ?? null,
        leave_dates: u.leaveDates ?? u.leave_dates ?? null,
        leave_hours: u.leaveHours ?? u.leave_hours ?? null,
        department: u.department ?? null,
      }))
      .filter((u) => !isNaN(u.task_id) && u.task_id > 0);
    const res = await api.post('/api/tasks/sprint/bulk-close', {
      task_ids: numericIds,
      sprint_duration: sprintDuration,
      sprint_start_date: sprintStartDate,
      sprint_closing_date: sprintClosingDate,
      closing_status: closingStatus,
      closer_role: closerRole,
      closer_name: closerName,
      task_actual_hours: taskActualHours,
      task_updates: formattedUpdates,
    });
    const items = Array.isArray(res?.tasks) ? res.tasks : [];
    return {
      ...res,
      tasks: items.map((item) => normalizeTaskFromBackend({ ...item, isSprintTask: true, is_sprint_task: true })),
    };
  },

  getSprintMatrix: async (sprintDuration) => {
    return await api.get(`/api/tasks/sprint-matrix/${encodeURIComponent(sprintDuration)}`);
  },

  getTaskComments: async (taskId) => {
    const rawId = String(taskId || '').trim();
    try {
      const res = await api.get(`/api/tasks/${encodeURIComponent(rawId)}/comments`);
      return Array.isArray(res) ? res : (res?.data || []);
    } catch {
      const stored = localStorage.getItem(`task_comments_${rawId}`);
      return stored ? JSON.parse(stored) : [];
    }
  },

  createTaskComment: async (taskId, commentData) => {
    const rawId = String(taskId || '').trim();
    try {
      const res = await api.post(`/api/tasks/${encodeURIComponent(rawId)}/comments`, commentData);
      return res;
    } catch {
      const stored = localStorage.getItem(`task_comments_${rawId}`);
      const comments = stored ? JSON.parse(stored) : [];
      const newComment = {
        id: Date.now(),
        author_name: commentData.author_name || commentData.author || 'User',
        message: commentData.message,
        comment_type: commentData.comment_type || 'status',
        image_url: commentData.image_url || commentData.image || commentData.imageUrl || null,
        created_at: new Date().toISOString(),
      };
      const updated = [newComment, ...comments];
      localStorage.setItem(`task_comments_${rawId}`, JSON.stringify(updated));
      return newComment;
    }
  },

  updateTaskComment: async (taskId, commentId, updatedData) => {
    const rawId = String(taskId || '').trim();
    const nowIso = new Date().toISOString();
    const payload = typeof updatedData === 'string'
      ? { message: updatedData, is_edited: true, updated_at: nowIso }
      : { ...updatedData, is_edited: true, updated_at: updatedData?.updated_at || nowIso };
    try {
      const stored = localStorage.getItem(`task_comments_${rawId}`);
      if (stored) {
        const comments = JSON.parse(stored);
        const updated = comments.map((c) => {
          if (String(c.id || c.created_at) === String(commentId)) {
            return {
              ...c,
              ...(payload.message !== undefined ? { message: payload.message } : {}),
              ...(payload.image_url !== undefined ? { image_url: payload.image_url } : {}),
              is_edited: true,
              updated_at: payload.updated_at,
            };
          }
          return c;
        });
        localStorage.setItem(`task_comments_${rawId}`, JSON.stringify(updated));
      }
    } catch {}

    try {
      const res = await api.put(`/api/tasks/${encodeURIComponent(rawId)}/comments/${encodeURIComponent(commentId)}`, payload);
      return res?.data || res;
    } catch {
      return payload;
    }
  },

  deleteTaskComment: async (taskId, commentId) => {
    const rawId = String(taskId || '').trim();
    try {
      const stored = localStorage.getItem(`task_comments_${rawId}`);
      if (stored) {
        const comments = JSON.parse(stored);
        const filtered = comments.filter((c) => String(c.id || c.created_at) !== String(commentId));
        localStorage.setItem(`task_comments_${rawId}`, JSON.stringify(filtered));
      }
    } catch {}

    try {
      await api.delete(`/api/tasks/${encodeURIComponent(rawId)}/comments/${encodeURIComponent(commentId)}`);
    } catch {}
    return true;
  },

  submitReview: async (taskId, { approved, targetStatus, reviewerName, remarks, assigneeEmail, leadEmail, taskTitle, projectName }) => {
    const finalStatus = targetStatus || (approved ? 'done' : 'in_progress');
    const actionLabel = approved
      ? (finalStatus === 'review' ? 'Approved & Moved to Review' : 'Approved & Completed')
      : (finalStatus === 'testing' ? 'Changes Requested (Returned to Testing)' : 'Requested Changes (Returned to In Progress)');
    const rawId = String(taskId || '').trim();

    // 1. Post review comment
    try {
      await taskService.createTaskComment(rawId, {
        author_name: reviewerName || 'Reviewer',
        message: `🔍 Review Feedback [${actionLabel}]: ${remarks?.trim() || (approved ? 'Approved' : 'Changes requested')}`,
        comment_type: 'review',
      });
    } catch (e) {}

    // 2. Update task status
    let updatedTask;
    try {
      updatedTask = await taskService.updateTaskStatus(rawId, finalStatus);
    } catch (e) {
      updatedTask = { id: rawId, status: finalStatus };
    }

    return updatedTask;
  },
};

export default taskService;

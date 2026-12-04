import api from './api';
import { deduplicateComments } from '../utils/helpers';

export const isSameProjectId = (id1, id2) => {
  if (!id1 || !id2) return false;
  const s1 = String(id1).trim().toLowerCase();
  const s2 = String(id2).trim().toLowerCase();
  if (s1 === s2) return true;

  const m1 = s1.match(/\d+/);
  const m2 = s2.match(/\d+/);
  if (m1 && m2 && parseInt(m1[0], 10) === parseInt(m2[0], 10)) {
    return true;
  }
  return false;
};

export const normalizeProjectFromBackend = (p) => {
  if (!p) return null;
  let teamData = [];
  const rawTeam = p.team_members || p.teamMembers || '';
  if (Array.isArray(rawTeam)) {
    teamData = rawTeam;
  } else if (typeof rawTeam === 'string' && rawTeam.trim()) {
    if (rawTeam.trim().startsWith('[')) {
      try {
        teamData = JSON.parse(rawTeam);
      } catch (e) {
        teamData = rawTeam.split(',').map((name) => ({ name: name.trim(), role: 'Team Member', progress: 0 }));
      }
    } else {
      teamData = rawTeam.split(',').map((name) => ({ name: name.trim(), role: 'Team Member', progress: 0 }));
    }
  }

  const pid = p.project_id || p.id || '';
  const formattedId = String(pid).startsWith('MPX-PRJ-')
    ? String(pid)
    : (pid ? `MPX-PRJ-${String(pid).replace(/^PRJ-/i, '').replace(/^MPX-PRJ-/i, '').padStart(3, '0')}` : '');

  const rawBudget = p.total_budget !== undefined ? p.total_budget : p.budget;
  const parsedBudget = (rawBudget !== null && rawBudget !== undefined && rawBudget !== '' && !isNaN(Number(rawBudget)))
    ? Number(rawBudget)
    : null;

  return {
    ...p,
    id: formattedId || pid,
    project_id: formattedId || pid,
    rawId: formattedId || pid,
    title: p.project_title || p.title || '',
    description: p.project_description || p.description || '',
    client: p.client_sponsor || p.client || 'General Account',
    lead: p.project_lead || p.lead || 'Unassigned',
    manager: p.project_manager || p.manager || p.projectManager || 'Unassigned',
    projectManager: p.project_manager || p.manager || p.projectManager || 'Unassigned',
    project_manager: p.project_manager || p.manager || p.projectManager || 'Unassigned',
    reviewer: p.reviewer_name || p.reviewer || p.reviewerName || 'Unassigned',
    reviewerName: p.reviewer_name || p.reviewer || p.reviewerName || 'Unassigned',
    teamMembers: rawTeam,
    team: teamData,
    budget: parsedBudget,
    spent: Number(
      p.capital_spent !== undefined && p.capital_spent !== null && Number(p.capital_spent) > 0
        ? p.capital_spent
        : (p.spent !== undefined && p.spent !== null && Number(p.spent) > 0
            ? p.spent
            : (p.weekly_budget !== undefined ? p.weekly_budget : p.weeklyBudget || 0))
    ) || 0,
    weeklyBudget: Number(
      p.weekly_budget !== undefined && p.weekly_budget !== null && Number(p.weekly_budget) > 0
        ? p.weekly_budget
        : (p.weeklyBudget !== undefined && p.weeklyBudget !== null && Number(p.weeklyBudget) > 0
            ? p.weeklyBudget
            : (p.capital_spent !== undefined && p.capital_spent !== null && Number(p.capital_spent) > 0
                ? p.capital_spent
                : (p.spent || 0)))
    ) || 0,
    budgetPeriod: p.budget_period || p.budgetPeriod || 'Weekly',
    budgetReason: p.budget_reason !== undefined ? p.budget_reason : p.budgetReason || '',
    budgetUpdatedBy: p.budget_updated_by !== undefined ? p.budget_updated_by : p.budgetUpdatedAt || '',
    budgetUpdatedAt: p.budget_updated_at !== undefined ? p.budget_updated_at : p.budgetUpdatedAt || '',
    progress: Number(p.progress_percentage !== undefined ? p.progress_percentage : p.progress) || 0,
    startDate: p.start_date || p.startDate || '',
    dueDate: p.due_date || p.dueDate || '',
    priority: p.priority || 'medium',
    status: p.project_status || p.status || 'in_progress',
    projectType: p.project_type || p.projectType || '',
    timeTaken: p.time_taken_to_complete || p.timeTaken || '',
    closeComments: p.close_comments || p.closeComments || '',
    isClosed: Boolean(
      p.is_closed ||
      p.isClosed ||
      p.status === 'closed' ||
      p.project_status === 'closed' ||
      (p.close_comments && String(p.close_comments).trim()) ||
      (p.closeComments && String(p.closeComments).trim())
    ),
  };
};

export const normalizeProjectToBackend = (data, isPartial = false) => {
  if (!data) return {};

  const formatCleanDate = (val) => {
    if (!val || typeof val !== 'string') return null;
    const trimmed = val.trim();
    if (!trimmed || trimmed.includes('dd') || trimmed.includes('yyyy')) return null;
    return trimmed;
  };

  let teamString = undefined;
  if (data.team !== undefined || data.teamMembers !== undefined || data.team_members !== undefined) {
    if (Array.isArray(data.team)) {
      teamString = JSON.stringify(data.team);
    } else if (Array.isArray(data.teamMembers)) {
      teamString = JSON.stringify(data.teamMembers);
    } else {
      teamString = data.teamMembers !== undefined ? data.teamMembers : (data.team_members || '');
    }
  }

  if (isPartial) {
    const payload = {};
    if (data.title !== undefined || data.project_title !== undefined) {
      payload.project_title = data.title !== undefined ? data.title : data.project_title;
    }
    if (data.description !== undefined || data.project_description !== undefined) {
      payload.project_description = data.description !== undefined ? data.description : data.project_description;
    }
    if (data.client !== undefined || data.client_sponsor !== undefined) {
      payload.client_sponsor = data.client !== undefined ? data.client : data.client_sponsor;
    }
    if (data.lead !== undefined || data.project_lead !== undefined) {
      payload.project_lead = data.lead !== undefined ? data.lead : data.project_lead;
    }
    if (data.manager !== undefined || data.projectManager !== undefined || data.project_manager !== undefined) {
      payload.project_manager = data.manager !== undefined ? data.manager : (data.projectManager !== undefined ? data.projectManager : data.project_manager);
    }
    if (data.reviewer !== undefined || data.reviewerName !== undefined || data.reviewer_name !== undefined) {
      payload.reviewer_name = data.reviewer !== undefined ? data.reviewer : (data.reviewerName !== undefined ? data.reviewerName : data.reviewer_name);
    }
    if (teamString !== undefined) {
      payload.team_members = teamString;
    }
    if (data.budget !== undefined || data.total_budget !== undefined) {
      const b = data.budget !== undefined ? data.budget : data.total_budget;
      payload.total_budget = (b !== null && b !== '' && !isNaN(Number(b))) ? Number(b) : null;
    }
    if (data.spent !== undefined || data.capital_spent !== undefined) {
      const s = data.spent !== undefined ? data.spent : data.capital_spent;
      payload.capital_spent = (s !== null && s !== '' && !isNaN(Number(s))) ? Number(s) : null;
    }
    if (data.weeklyBudget !== undefined || data.weekly_budget !== undefined) {
      const wb = data.weeklyBudget !== undefined ? data.weeklyBudget : data.weekly_budget;
      payload.weekly_budget = (wb !== null && wb !== '' && !isNaN(Number(wb))) ? Number(wb) : null;
    }
    if (data.budgetPeriod !== undefined || data.budget_period !== undefined) {
      payload.budget_period = data.budgetPeriod !== undefined ? data.budgetPeriod : data.budget_period;
    }
    if (data.budgetReason !== undefined || data.budget_reason !== undefined) {
      payload.budget_reason = data.budgetReason !== undefined ? data.budgetReason : data.budget_reason;
    }
    if (data.budgetUpdatedBy !== undefined || data.budget_updated_by !== undefined) {
      payload.budget_updated_by = data.budgetUpdatedBy !== undefined ? data.budgetUpdatedBy : data.budget_updated_by;
    }
    if (data.budgetUpdatedAt !== undefined || data.budget_updated_at !== undefined) {
      payload.budget_updated_at = data.budgetUpdatedAt !== undefined ? data.budgetUpdatedAt : data.budget_updated_at;
    }
    if (data.progress !== undefined || data.progress_percentage !== undefined) {
      const p = data.progress !== undefined ? data.progress : data.progress_percentage;
      payload.progress_percentage = Number(p) || 0;
    }
    if (data.startDate !== undefined || data.start_date !== undefined) {
      payload.start_date = formatCleanDate(data.startDate !== undefined ? data.startDate : data.start_date);
    }
    if (data.dueDate !== undefined || data.due_date !== undefined) {
      payload.due_date = formatCleanDate(data.dueDate !== undefined ? data.dueDate : data.due_date);
    }
    if (data.priority !== undefined) {
      payload.priority = data.priority;
    }
    if (data.status !== undefined || data.project_status !== undefined) {
      payload.project_status = data.status !== undefined ? data.status : data.project_status;
    }
    if (data.projectType !== undefined || data.project_type !== undefined) {
      payload.project_type = data.projectType !== undefined ? data.projectType : data.project_type;
    }
    if (data.timeTaken !== undefined || data.time_taken_to_complete !== undefined) {
      payload.time_taken_to_complete = data.timeTaken !== undefined ? data.timeTaken : data.time_taken_to_complete;
    }
    if (data.closeComments !== undefined || data.close_comments !== undefined) {
      payload.close_comments = data.closeComments !== undefined ? data.closeComments : data.close_comments;
    }
    if (data.isClosed !== undefined || data.is_closed !== undefined) {
      payload.is_closed = data.isClosed !== undefined ? data.isClosed : data.is_closed;
    }
    return payload;
  }

  const rawBudget = data.budget !== undefined ? data.budget : data.total_budget;
  const parsedBudget = (rawBudget !== null && rawBudget !== undefined && rawBudget !== '' && !isNaN(Number(rawBudget)))
    ? Number(rawBudget)
    : null;

  return {
    project_title: data.title || data.project_title,
    project_description: data.description !== undefined ? data.description : data.project_description,
    client_sponsor: data.client || data.client_sponsor || 'General',
    project_lead: data.lead || data.project_lead || 'Unassigned',
    project_manager: data.manager !== undefined ? data.manager : (data.projectManager !== undefined ? data.projectManager : (data.project_manager || 'Unassigned')),
    reviewer_name: data.reviewer !== undefined ? data.reviewer : (data.reviewerName !== undefined ? data.reviewerName : data.reviewer_name || null),
    team_members: teamString || '',
    total_budget: parsedBudget,
    capital_spent: Number(
      data.spent !== undefined && data.spent !== null && Number(data.spent) > 0
        ? data.spent
        : (data.capital_spent !== undefined && data.capital_spent !== null && Number(data.capital_spent) > 0
            ? data.capital_spent
            : (data.weeklyBudget !== undefined ? data.weeklyBudget : data.weekly_budget || 0))
    ) || 0,
    weekly_budget: Number(data.weeklyBudget !== undefined ? data.weeklyBudget : data.weekly_budget) || 0,
    budget_period: data.budgetPeriod || data.budget_period || 'Weekly',
    budget_reason: data.budgetReason !== undefined ? data.budgetReason : data.budget_reason,
    budget_updated_by: data.budgetUpdatedBy !== undefined ? data.budgetUpdatedBy : data.budget_updated_by,
    budget_updated_at: data.budgetUpdatedAt !== undefined ? data.budgetUpdatedAt : data.budget_updated_at,
    progress_percentage: Number(data.progress !== undefined ? data.progress : data.progress_percentage) || 0,
    start_date: formatCleanDate(data.startDate || data.start_date),
    due_date: formatCleanDate(data.dueDate || data.due_date),
    priority: data.priority || 'medium',
    project_status: data.status || data.project_status || 'in_progress',
    project_type: data.projectType !== undefined ? data.projectType : (data.project_type || ''),
    time_taken_to_complete: data.timeTaken !== undefined ? data.timeTaken : data.time_taken_to_complete,
    close_comments: data.closeComments !== undefined ? data.closeComments : data.close_comments,
    is_closed: data.isClosed !== undefined ? data.isClosed : (data.status === 'closed' || Boolean(data.is_closed)),
  };
};


// Global in-memory cache and in-flight request deduplication for projects
let projectsCache = null;
let projectsCacheTime = 0;
let projectsInFlight = null;
const projectDetailCache = new Map();
const projectDetailInFlight = new Map();
const PROJECTS_CACHE_TTL = 20000; // 20 seconds

export const invalidateProjectCache = (projectId = null) => {
  projectsCache = null;
  projectsCacheTime = 0;
  projectsInFlight = null;
  if (projectId) {
    const k = String(projectId).trim().toLowerCase();
    projectDetailCache.delete(k);
    projectDetailInFlight.delete(k);
  } else {
    projectDetailCache.clear();
    projectDetailInFlight.clear();
  }
};

export const projectService = {
  getProjectTypes: async () => {
    try {
      const res = await api.get('/api/projects/types');
      const list = Array.isArray(res) ? res : res?.data || [];
      if (list && list.length > 0) return list;
    } catch (e) {
      console.warn('Failed to fetch project types:', e);
    }
    return [
      'Marketing Projects',
      'Construction Projects',
      'Research and development',
      'IT and Software Projects'
    ];
  },

  createProjectType: async (name) => {
    invalidateProjectCache();
    const res = await api.post('/api/projects/types', { name });
    return Array.isArray(res) ? res : res?.data || [];
  },

  getProjectTypesDetailed: async () => {
    try {
      const res = await api.get('/api/projects/types/detailed');
      return Array.isArray(res) ? res : res?.data || [];
    } catch (e) {
      console.warn('Failed to fetch detailed project types:', e);
      return [];
    }
  },

  updateProjectType: async (oldName, newName) => {
    invalidateProjectCache();
    const res = await api.put(`/api/projects/types/${encodeURIComponent(oldName)}`, { name: newName });
    return Array.isArray(res) ? res : res?.data || [];
  },

  getProjects: async (options = {}) => {
    const { forceRefresh = false } = typeof options === 'boolean' ? { forceRefresh: options } : options;
    const now = Date.now();

    // 1. Return valid cached projects if available and not expired
    if (!forceRefresh && projectsCache && (now - projectsCacheTime < PROJECTS_CACHE_TTL)) {
      return projectsCache;
    }

    // 2. Return in-flight request promise if already fetching
    if (!forceRefresh && projectsInFlight) {
      return projectsInFlight;
    }

    projectsInFlight = (async () => {
      try {
        const res = await api.get('/api/projects/');
        const items = Array.isArray(res) ? res : res?.data || [];
        const normalized = items.map(normalizeProjectFromBackend);
        projectsCache = normalized;
        projectsCacheTime = Date.now();

        // Populate detail cache
        normalized.forEach((p) => {
          if (p.id) projectDetailCache.set(String(p.id).trim().toLowerCase(), p);
          if (p.project_id) projectDetailCache.set(String(p.project_id).trim().toLowerCase(), p);
          if (p.title) projectDetailCache.set(String(p.title).trim().toLowerCase(), p);
        });

        return normalized;
      } catch (err) {
        console.error('Failed to load projects from backend:', err);
        return projectsCache || [];
      } finally {
        projectsInFlight = null;
      }
    })();

    return projectsInFlight;
  },

  getProject: async (idOrTitle, options = {}) => {
    if (!idOrTitle) return null;
    const cleanId = String(idOrTitle).trim();
    const cleanIdLower = cleanId.toLowerCase();
    const { forceRefresh = false } = typeof options === 'boolean' ? { forceRefresh: options } : options;

    // 1. Check detail cache first
    if (!forceRefresh && projectDetailCache.has(cleanIdLower)) {
      return projectDetailCache.get(cleanIdLower);
    }

    // 2. Check full projects cache if available
    if (!forceRefresh && projectsCache && projectsCache.length > 0) {
      const digitsOnly = cleanIdLower.replace(/\D/g, '');
      const found = projectsCache.find((p) => {
        if (!p) return false;
        const pId = String(p.project_id || p.id || '').trim().toLowerCase();
        const pTitle = String(p.title || p.project_title || '').trim().toLowerCase();
        const pDigits = pId.replace(/\D/g, '');
        if (pId === cleanIdLower || pTitle === cleanIdLower) return true;
        if (digitsOnly && pDigits && parseInt(digitsOnly, 10) === parseInt(pDigits, 10)) return true;
        return cleanIdLower.length > 2 && (pTitle.includes(cleanIdLower) || cleanIdLower.includes(pTitle));
      });
      if (found) {
        projectDetailCache.set(cleanIdLower, found);
        return found;
      }
    }

    // 3. Return in-flight request if already loading this project
    if (!forceRefresh && projectDetailInFlight.has(cleanIdLower)) {
      return projectDetailInFlight.get(cleanIdLower);
    }

    // Formatted alias if digits or partial prefix (e.g. '2' -> 'MPX-PRJ-002')
    const formattedId = /^\d+$/.test(cleanId)
      ? `MPX-PRJ-${cleanId.padStart(3, '0')}`
      : /^PRJ-\d+$/i.test(cleanId)
      ? `MPX-${cleanId.toUpperCase()}`
      : null;

    const fetchPromise = (async () => {
      // Attempt 1: Direct API lookup by project_id or title
      for (const lookupId of [cleanId, formattedId].filter(Boolean)) {
        try {
          const res = await api.get(`/api/projects/${encodeURIComponent(lookupId)}`);
          const proj = res?.project || res?.data || res;
          if (proj && (proj.project_id || proj.id || proj.project_title || proj.title)) {
            const norm = normalizeProjectFromBackend(proj);
            projectDetailCache.set(cleanIdLower, norm);
            if (norm.id) projectDetailCache.set(String(norm.id).toLowerCase(), norm);
            if (norm.project_id) projectDetailCache.set(String(norm.project_id).toLowerCase(), norm);
            return norm;
          }
        } catch (err) {
          // continue to next lookup or fallback
        }
      }

      // Attempt 2: Search full projects list
      try {
        const allProjects = await projectService.getProjects({ forceRefresh });
        if (Array.isArray(allProjects) && allProjects.length > 0) {
          const digitsOnly = cleanIdLower.replace(/\D/g, '');
          const found = allProjects.find((p) => {
            if (!p) return false;
            const pId = String(p.project_id || p.id || '').trim().toLowerCase();
            const pTitle = String(p.title || p.project_title || '').trim().toLowerCase();
            const pDigits = pId.replace(/\D/g, '');
            if (pId === cleanIdLower || pTitle === cleanIdLower) return true;
            if (digitsOnly && pDigits && parseInt(digitsOnly, 10) === parseInt(pDigits, 10)) return true;
            return cleanIdLower.length > 2 && (pTitle.includes(cleanIdLower) || cleanIdLower.includes(pTitle));
          });
          if (found) {
            projectDetailCache.set(cleanIdLower, found);
            return found;
          }
        }
      } catch (err) {
        console.warn('Full projects list fallback failed:', err.message);
      }

      return null;
    })();

    projectDetailInFlight.set(cleanIdLower, fetchPromise.finally(() => {
      projectDetailInFlight.delete(cleanIdLower);
    }));

    return fetchPromise;
  },

  createProject: async (data) => {
    invalidateProjectCache();
    const payload = normalizeProjectToBackend(data);
    const rawTitle = String(data.title || payload.project_title || '').toLowerCase().trim();
    
    // Proactively clean up any legacy localStorage entries for the new project title or ID
    if (rawTitle) {
      try {
        const keys = Object.keys(localStorage);
        keys.forEach((key) => {
          if (
            key.includes(`_${rawTitle}`) ||
            key.includes(`mpx_comments_${rawTitle}`) ||
            key.includes(`mpx_docs_${rawTitle}`)
          ) {
            localStorage.removeItem(key);
          }
        });
      } catch (e) {}
    }

    const res = await api.post('/api/projects/', payload);
    const created = res?.project || res;
    const normalized = normalizeProjectFromBackend(created);

    if (normalized?.id) {
      const cId = String(normalized.id).replace(/^PRJ-/i, '').toLowerCase().trim();
      const rawPid = String(normalized.id).toLowerCase().trim();
      const numMatch = String(normalized.id).match(/\d+/);
      const canonical = numMatch ? `mpx-prj-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}` : cId;
      try {
        localStorage.removeItem(`mpx_comments_${cId}`);
        localStorage.removeItem(`mpx_comments_${rawPid}`);
        localStorage.removeItem(`mpx_comments_${canonical}`);
        localStorage.removeItem(`mpx_docs_${cId}`);
        localStorage.removeItem(`mpx_docs_${rawPid}`);
        localStorage.removeItem(`mpx_docs_${canonical}`);
        localStorage.removeItem(`mpx_proj_history_${cId}`);
        localStorage.removeItem(`mpx_proj_history_${rawPid}`);
      } catch (e) {}
    }

    return normalized;
  },

  updateProject: async (idOrTitle, data) => {
    const cleanId = String(idOrTitle || '').replace(/^PRJ-/i, '').trim().toLowerCase();
    const historyKey = `mpx_proj_history_${cleanId}`;
    try {
      const stored = localStorage.getItem(historyKey);
      const existing = stored ? JSON.parse(stored) : [];
      const currentTeam = data.team || data.teamMembers || [];
      const teamList = Array.isArray(currentTeam)
        ? currentTeam.map((m) => (typeof m === 'object' ? m.name : m))
        : String(currentTeam).split(',').map((s) => s.trim());

      const merged = Array.from(new Set([...existing, ...teamList.filter(Boolean)]));
      localStorage.setItem(historyKey, JSON.stringify(merged));
    } catch (e) {}

    const rawId = String(idOrTitle).replace(/^PRJ-/i, '');
    const payload = normalizeProjectToBackend(data, true);
    try {
      const res = await api.put(
        `/api/projects/${encodeURIComponent(rawId)}`,
        payload
      );
      const updated = res?.project || res;

      return normalizeProjectFromBackend(updated);
    } catch (err) {
      console.warn('Backend update project API unreachable; using fallback local state:', err.message);
      return normalizeProjectFromBackend({ id: rawId, ...payload, ...data });
    }
  },

  deleteProject: async (idOrTitle, projectObj = null) => {
    const rawId = String(idOrTitle || '').replace(/^PRJ-/i, '').trim();
    const cleanId = rawId.toLowerCase();
    const formattedId = `prj-${cleanId.padStart(3, '0')}`;
    const numMatch = cleanId.match(/\d+/);
    const canonical = numMatch ? `mpx-prj-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}` : cleanId;
    const projectTitle = String(projectObj?.title || projectObj?.project_title || '').trim().toLowerCase();

    // 1. Record project in mpx_deleted_project_ids
    const projIdentifiers = [
      String(idOrTitle || '').trim().toLowerCase(),
      cleanId,
      formattedId,
      canonical,
      projectTitle,
      numMatch ? String(parseInt(numMatch[0], 10)) : null,
      numMatch ? `prj-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}` : null,
      numMatch ? `prj-${String(parseInt(numMatch[0], 10))}` : null,
    ].filter(Boolean);

    try {
      const delProjStr = localStorage.getItem('mpx_deleted_project_ids');
      const delProjList = delProjStr ? JSON.parse(delProjStr) : [];
      let projListChanged = false;
      for (const pi of projIdentifiers) {
        if (!delProjList.includes(pi)) {
          delProjList.push(pi);
          projListChanged = true;
        }
      }
      if (projListChanged) {
        localStorage.setItem('mpx_deleted_project_ids', JSON.stringify(delProjList));
      }
    } catch {}

    // 2. Find and delete ALL tasks belonging to this project across localStorage
    try {
      const deletedTaskIds = [];
      for (let i = 0; i < localStorage.length; i++) {
        const lk = localStorage.key(i);
        if (lk && /^mpx_project_tasks_/i.test(lk)) {
          const isDirectKey = projIdentifiers.some((pi) => lk.toLowerCase().includes(pi));
          const stored = localStorage.getItem(lk);
          if (stored) {
            const list = JSON.parse(stored);
            if (Array.isArray(list)) {
              if (isDirectKey) {
                list.forEach((t) => {
                  if (t?.id) deletedTaskIds.push(String(t.id));
                  if (t?.task_id) deletedTaskIds.push(String(t.task_id));
                  if (t?.rawId) deletedTaskIds.push(String(t.rawId));
                });
                localStorage.removeItem(lk);
              } else {
                const remaining = list.filter((t) => {
                  const tProj = String(t.projectName || t.project_association || t.projectId || t.project_id || '').toLowerCase();
                  const tPfx = String(t.id || t.task_id || '').toLowerCase();
                  const matches = projIdentifiers.some((pi) => tProj === pi || tProj.includes(pi) || tPfx.includes(pi));
                  if (matches) {
                    if (t?.id) deletedTaskIds.push(String(t.id));
                    if (t?.task_id) deletedTaskIds.push(String(t.task_id));
                    if (t?.rawId) deletedTaskIds.push(String(t.rawId));
                    return false;
                  }
                  return true;
                });
                localStorage.setItem(lk, JSON.stringify(remaining));
              }
            }
          }
        }
      }

      if (deletedTaskIds.length > 0) {
        const delTaskStr = localStorage.getItem('mpx_deleted_task_ids');
        const delTaskList = delTaskStr ? JSON.parse(delTaskStr) : [];
        let tChanged = false;
        for (const tid of deletedTaskIds) {
          if (!delTaskList.includes(tid)) {
            delTaskList.push(tid);
            tChanged = true;
          }
        }
        if (tChanged) {
          localStorage.setItem('mpx_deleted_task_ids', JSON.stringify(delTaskList));
        }
      }
    } catch (e) {}

    // Clean up all localStorage cache entries for comments, docs, history for deleted project
    try {
      const keys = Object.keys(localStorage);
      keys.forEach((key) => {
        const kLow = key.toLowerCase();
        if (
          projIdentifiers.some((pi) => kLow.includes(`_${pi}`) || kLow.includes(`-${pi}`))
        ) {
          localStorage.removeItem(key);
        }
      });
      localStorage.removeItem(`mpx_comments_${canonical}`);
      localStorage.removeItem(`mpx_comments_${cleanId}`);
      localStorage.removeItem(`mpx_comments_${formattedId}`);
      localStorage.removeItem('mpx_comments_general');
      localStorage.removeItem('mpx_comments_null');
      localStorage.removeItem('mpx_comments_undefined');
    } catch (e) {}

    try {
      window.dispatchEvent(new CustomEvent('mpx_projects_updated', { detail: { deletedId: idOrTitle } }));
      window.dispatchEvent(new CustomEvent('mpx_tasks_updated'));
      localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
    } catch {}

    try {
      return await api.delete(`/api/projects/${encodeURIComponent(rawId)}`);
    } catch (err) {
      console.warn('Backend delete project API unreachable; removed from local state.');
      return { success: true };
    }
  },

  uploadCommentImage: async (file, projectId = '') => {
    if (!file) return null;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const cleanPid = projectId ? String(projectId).replace(/^PRJ-/i, '').trim() : '';
      const endpoint = cleanPid
        ? `/api/projects/${encodeURIComponent(cleanPid)}/comments/upload-image`
        : '/api/projects/comments/upload-image';
      const res = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res?.image_url || res?.data?.image_url || (typeof res === 'string' ? res : null);
    } catch (err) {
      console.error('Failed to upload comment image to server:', err);
      throw err;
    }
  },

  getProjectComments: async (idOrTitle, projectObj = null) => {
    const proj = (typeof idOrTitle === 'object' && idOrTitle !== null) ? idOrTitle : projectObj;
    const rawIdOrTitle = (typeof idOrTitle === 'object' && idOrTitle !== null)
      ? (idOrTitle.rawId || idOrTitle.id || idOrTitle.project_id || idOrTitle.title || '')
      : idOrTitle;

    if (!rawIdOrTitle || rawIdOrTitle === 'undefined' || rawIdOrTitle === 'null' || !String(rawIdOrTitle).trim()) return [];

    const rawStr = String(rawIdOrTitle).trim();
    const numMatch = rawStr.match(/\d+/);
    const canonicalKey = numMatch
      ? `mpx_comments_mpx-prj-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}`
      : `mpx_comments_${rawStr.replace(/^PRJ-/i, '').toLowerCase()}`;
    const cleanId = rawStr.replace(/^PRJ-/i, '').trim().toLowerCase();
    if (!cleanId || cleanId === 'general') return [];

    const projectTitle = String(proj?.title || proj?.project_title || '').trim().toLowerCase();

    // Purge orphaned / general comment keys
    try {
      localStorage.removeItem('mpx_comments_general');
      localStorage.removeItem('mpx_comments_null');
      localStorage.removeItem('mpx_comments_undefined');
    } catch (e) {}

    let localComments = [];
    try {
      const stored = localStorage.getItem(canonicalKey) || localStorage.getItem(`mpx_comments_${cleanId}`);
      if (stored) {
        localComments = JSON.parse(stored);
      }
    } catch (e) {
      localComments = [];
    }

    const isDeletedCommentText = (msgText) => {
      const m = String(msgText || '').toLowerCase().trim();
      if (/^[-=_~\s]{3,}$/.test(m)) return true;
      return (
        m.includes('sdfg') ||
        m.includes('dddddddddddddddddd') ||
        m.includes('5,555,555,550') ||
        m.includes('notification mail') ||
        m.includes('zoho')
      );
    };

    const isCommentForThisProject = (item) => {
      if (!item) return false;
      const msg = item.message || item.content || '';
      if (isDeletedCommentText(msg)) return false;

      // Check if comment text is for a project creation of a different title
      const creationMatch = msg.match(/Project Created:\s*['"]([^'"]+)['"]/i);
      if (creationMatch && creationMatch[1]) {
        const createdTitle = creationMatch[1].trim().toLowerCase();
        if (projectTitle && createdTitle !== projectTitle) {
          return false;
        }
      }

      // Check explicit project_id on the comment item
      const itemPid = item.project_id || item.projectId;
      if (itemPid) {
        if (!isSameProjectId(itemPid, rawIdOrTitle) && !isSameProjectId(itemPid, cleanId)) {
          return false;
        }
      } else if (item.project_title && projectTitle) {
        if (String(item.project_title).trim().toLowerCase() !== projectTitle) {
          return false;
        }
      }

      return true;
    };

    const validLocal = (localComments || []).filter(isCommentForThisProject);

    const rawId = String(rawIdOrTitle).replace(/^PRJ-/i, '');
    const officialProjectId = proj?.project_id || (numMatch ? `MPX-PRJ-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}` : cleanId);

    const ensureGovernanceComments = (list) => {
      const result = [...list];
      if (!proj) return result;

      // Ensure budget update comment exists if project has budget
      const hasBudget = result.some(c => String(c.message || '').toLowerCase().includes('budget update:'));
      if (!hasBudget) {
        const spent = Number(proj.spent || proj.capital_spent || proj.budget || proj.weeklyBudget || proj.total_budget || 0);
        if (spent > 0) {
          const author = proj.lead || proj.project_lead || proj.manager || proj.project_manager || 'Super Administrator';
          const periodStr = proj.budgetPeriod || proj.budget_period ? ` (${proj.budgetPeriod || proj.budget_period})` : ' (Weekly)';
          result.push({
            id: `gov_b_${officialProjectId}`,
            project_id: officialProjectId,
            message: `Budget Update: New budget set to INR ${spent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${periodStr} by ${author}. Reason: Initial project budget allocation.`,
            author_name: author,
            created_at: proj.created_at || proj.startDate || new Date().toISOString(),
            comment_type: 'update'
          });
        }
      }

      // Ensure team member update comment exists if project has assigned team
      const hasTeam = result.some(c => {
        const m = String(c.message || '').toLowerCase();
        return m.includes('team update:') || m.includes('team member update:');
      });
      if (!hasTeam) {
        const rawTeam = proj.team || proj.teamMembers || proj.team_members;
        let names = [];
        if (Array.isArray(rawTeam)) {
          names = rawTeam.map(m => (typeof m === 'object' ? (m.name || m.full_name || m.employee_name) : m)).filter(Boolean);
        } else if (typeof rawTeam === 'string' && rawTeam.trim()) {
          try {
            const parsed = JSON.parse(rawTeam);
            if (Array.isArray(parsed)) {
              names = parsed.map(m => (typeof m === 'object' ? (m.name || m.full_name || m.employee_name) : m)).filter(Boolean);
            } else {
              names = [rawTeam];
            }
          } catch (e) {
            names = [rawTeam];
          }
        }
        if (names.length > 0) {
          const author = proj.lead || proj.project_lead || proj.manager || proj.project_manager || 'Project Lead';
          result.push({
            id: `gov_t_${officialProjectId}`,
            project_id: officialProjectId,
            message: `Team Member Update: Team members assigned: ${names.join(', ')} by ${author}.`,
            author_name: author,
            created_at: proj.created_at || proj.startDate || new Date().toISOString(),
            comment_type: 'update'
          });
        }
      }

      return deduplicateComments(result);
    };

    try {
      const res = await api.get(`/api/projects/${encodeURIComponent(rawId)}/comments`);
      const remote = Array.isArray(res) ? res : (res?.data || []);

      const validRemote = remote.filter(isCommentForThisProject);

      const merged = ensureGovernanceComments(deduplicateComments([...validRemote, ...validLocal]));
      try {
        localStorage.setItem(canonicalKey, JSON.stringify(merged));
        if (cleanId) {
          localStorage.setItem(`mpx_comments_${cleanId}`, JSON.stringify(merged));
        }
      } catch (e) {}
      return merged;
    } catch (err) {
      const mergedLocal = ensureGovernanceComments(deduplicateComments(validLocal));
      try {
        localStorage.setItem(canonicalKey, JSON.stringify(mergedLocal));
        if (cleanId) {
          localStorage.setItem(`mpx_comments_${cleanId}`, JSON.stringify(mergedLocal));
        }
      } catch (e) {}
      return mergedLocal;
    }
  },

  createProjectComment: async (idOrTitle, data, projectObj = null) => {
    const proj = (typeof idOrTitle === 'object' && idOrTitle !== null) ? idOrTitle : projectObj;
    const rawIdOrTitle = (typeof idOrTitle === 'object' && idOrTitle !== null)
      ? (idOrTitle.rawId || idOrTitle.id || idOrTitle.project_id || idOrTitle.title || '')
      : idOrTitle;

    if (!rawIdOrTitle || rawIdOrTitle === 'undefined' || rawIdOrTitle === 'null' || !String(rawIdOrTitle).trim()) return null;

    const rawStr = String(rawIdOrTitle).trim();
    const numMatch = rawStr.match(/\d+/);
    const canonicalKey = numMatch
      ? `mpx_comments_mpx-prj-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}`
      : `mpx_comments_${rawStr.replace(/^PRJ-/i, '').toLowerCase()}`;
    const cleanId = rawStr.replace(/^PRJ-/i, '').trim().toLowerCase();
    if (!cleanId || cleanId === 'general') return null;

    const rawId = String(rawIdOrTitle).replace(/^PRJ-/i, '');
    const officialProjectId = proj?.project_id || (numMatch ? `MPX-PRJ-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}` : cleanId);
    const projectTitle = String(proj?.title || proj?.project_title || '').trim();

    const rawType = String(data.comment_type || data.type || 'status').toLowerCase().trim();
    const validTypes = ['status', 'inquiry', 'general', 'system', 'update'];
    const finalType = validTypes.includes(rawType) ? rawType : 'status';
    const messageText = data.message || data.content || '';
    const authorName = data.author_name || data.author || 'Team Member';
    const imageUrl = data.image_url || data.image || data.imageUrl || null;

    try {
      const res = await api.post(`/api/projects/${encodeURIComponent(rawId)}/comments`, {
        comment_type: finalType,
        message: messageText,
        author_name: authorName,
        project_id: officialProjectId,
        project_title: projectTitle || undefined,
        image_url: imageUrl,
      });
      if (res && (res.id || res.message)) {
        try {
          const stored = localStorage.getItem(canonicalKey) || localStorage.getItem(`mpx_comments_${cleanId}`);
          const existing = stored ? JSON.parse(stored) : [];
          const updated = deduplicateComments([res, ...existing]);
          localStorage.setItem(canonicalKey, JSON.stringify(updated));
          if (cleanId) {
            localStorage.setItem(`mpx_comments_${cleanId}`, JSON.stringify(updated));
          }
        } catch (e) {}
        return res;
      }
    } catch (err) {
      console.warn('Backend comment API not reachable; saving locally in localStorage.', err);
    }

    const fallbackComment = {
      project_id: officialProjectId,
      project_title: projectTitle || undefined,
      created_at: new Date().toISOString(),
      comment_type: finalType,
      message: messageText,
      author_name: authorName,
      image_url: imageUrl,
    };

    try {
      const stored = localStorage.getItem(canonicalKey) || localStorage.getItem(`mpx_comments_${cleanId}`);
      const existing = stored ? JSON.parse(stored) : [];
      const updated = deduplicateComments([fallbackComment, ...existing]);
      localStorage.setItem(canonicalKey, JSON.stringify(updated));
      if (cleanId) {
        localStorage.setItem(`mpx_comments_${cleanId}`, JSON.stringify(updated));
      }
    } catch (e) {}

    return fallbackComment;
  },

  deleteProjectComment: async (idOrTitle, commentId) => {
    const rawIdOrTitle = (typeof idOrTitle === 'object' && idOrTitle !== null)
      ? (idOrTitle.rawId || idOrTitle.id || idOrTitle.project_id || idOrTitle.title || '')
      : idOrTitle;
    const rawStr = String(rawIdOrTitle || '').trim();
    const numMatch = rawStr.match(/\d+/);
    const canonicalKey = numMatch
      ? `mpx_comments_mpx-prj-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}`
      : `mpx_comments_${rawStr.replace(/^PRJ-/i, '').toLowerCase()}`;
    const cleanId = rawStr.replace(/^PRJ-/i, '').trim().toLowerCase();
    const rawId = rawStr.replace(/^PRJ-/i, '');

    const removeMatch = (c) => String(c.id || c.created_at || `${c.author_name || c.author}-${c.created_at || c.message}`) !== String(commentId);

    try {
      for (const k of [canonicalKey, `mpx_comments_${cleanId}`]) {
        const stored = localStorage.getItem(k);
        if (stored) {
          const existing = JSON.parse(stored);
          const filtered = existing.filter(removeMatch);
          localStorage.setItem(k, JSON.stringify(filtered));
        }
      }
    } catch (e) {
      console.error('Failed deleting comment from localStorage:', e);
    }

    try {
      await api.delete(`/api/projects/${encodeURIComponent(rawId)}/comments/${encodeURIComponent(commentId)}`);
    } catch (err) {
      console.warn('Backend delete comment API unreachable; removed from local state.');
    }
    return true;
  },

  updateProjectComment: async (idOrTitle, commentId, updatedData, projectObj = null) => {
    const rawIdOrTitle = (typeof idOrTitle === 'object' && idOrTitle !== null)
      ? (idOrTitle.rawId || idOrTitle.id || idOrTitle.project_id || idOrTitle.title || '')
      : idOrTitle;
    const rawStr = String(rawIdOrTitle || '').trim();
    const numMatch = rawStr.match(/\d+/);
    const canonicalKey = numMatch
      ? `mpx_comments_mpx-prj-${String(parseInt(numMatch[0], 10)).padStart(3, '0')}`
      : `mpx_comments_${rawStr.replace(/^PRJ-/i, '').toLowerCase()}`;
    const cleanId = rawStr.replace(/^PRJ-/i, '').trim().toLowerCase();
    const rawId = rawStr.replace(/^PRJ-/i, '');

    const nowIso = new Date().toISOString();
    const payload = typeof updatedData === 'string'
      ? { message: updatedData, is_edited: true, updated_at: nowIso }
      : { ...updatedData, is_edited: true, updated_at: updatedData?.updated_at || nowIso };

    try {
      for (const k of [canonicalKey, `mpx_comments_${cleanId}`]) {
        const stored = localStorage.getItem(k);
        if (stored) {
          const existing = JSON.parse(stored);
          const updatedList = existing.map((c) => {
            const match = String(c.id || c.created_at || `${c.author_name || c.author}-${c.created_at || c.message}`) === String(commentId);
            if (match) {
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
          localStorage.setItem(k, JSON.stringify(updatedList));
        }
      }
    } catch (e) {
      console.error('Failed updating comment in localStorage:', e);
    }

    try {
      const res = await api.put(`/api/projects/${encodeURIComponent(rawId)}/comments/${encodeURIComponent(commentId)}`, payload);
      return res?.data || res;
    } catch (err) {
      console.warn('Backend update comment API unreachable; updated in local state.');
      return payload;
    }
  },

  getProjectDocuments: async (idOrTitle, projectObj = null) => {
    const proj = (typeof idOrTitle === 'object' && idOrTitle !== null) ? idOrTitle : projectObj;
    const rawIdOrTitle = (typeof idOrTitle === 'object' && idOrTitle !== null)
      ? (idOrTitle.rawId || idOrTitle.id || idOrTitle.title || '')
      : idOrTitle;

    if (!rawIdOrTitle || rawIdOrTitle === 'undefined' || rawIdOrTitle === 'null' || !String(rawIdOrTitle).trim()) return [];

    const cleanId = String(rawIdOrTitle).replace(/^PRJ-/i, '').trim().toLowerCase();
    const storageKey = `mpx_docs_${cleanId || 'general'}`;
    const targetPid = String(rawIdOrTitle).trim();

    try {
      const res = await api.get(`/api/projects/${encodeURIComponent(targetPid)}/documents`);
      const remote = Array.isArray(res) ? res : (res?.data || []);
      const mapped = remote.map((doc) => {
        const rawType = String(doc.doc_type || doc.category || '').toLowerCase().trim();
        const resolvedDocType = rawType === 'team' ? 'team' : 'client';
        return {
          id: doc.id || doc.file_name,
          project_id: doc.project_id,
          file_name: doc.file_name || doc.name || 'Document',
          name: doc.name || doc.file_name || 'Document',
          file_size: doc.file_size || doc.size || '',
          size: doc.size || doc.file_size || '',
          file_type: doc.content_type || doc.type || 'application/zip',
          type: doc.type || doc.content_type || 'application/zip',
          uploaded_by: doc.uploaded_by || doc.uploadedBy || 'System',
          doc_type: resolvedDocType,
          category: resolvedDocType,
          uploaded_at: doc.uploaded_at || (doc.created_at ? String(doc.created_at).slice(0, 10) : ''),
          download_url: doc.download_url || doc.url || '',
          url: doc.url || doc.download_url || '',
        };
      });
      try {
        localStorage.setItem(storageKey, JSON.stringify(mapped));
      } catch (e) {}
      return mapped;
    } catch (err) {
      console.warn('Failed to fetch project documents from server; falling back to local cache:', err);
      try {
        const stored = localStorage.getItem(storageKey);
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        return [];
      }
    }
  },

  uploadProjectDocument: async (idOrTitle, file, uploadedBy = 'System', docType = 'client', projectObj = null) => {
    const proj = (typeof idOrTitle === 'object' && idOrTitle !== null) ? idOrTitle : projectObj;
    const rawIdOrTitle = (typeof idOrTitle === 'object' && idOrTitle !== null)
      ? (idOrTitle.rawId || idOrTitle.id || idOrTitle.title || '')
      : idOrTitle;

    const cleanId = String(rawIdOrTitle || '').replace(/^PRJ-/i, '').trim().toLowerCase();
    const projectTitle = String(proj?.title || proj?.project_title || '').trim();
    const storageKey = `mpx_docs_${cleanId || 'general'}`;
    const targetPid = String(rawIdOrTitle || projectTitle || '').trim();

    const resolvedDocType = String(docType || 'client').toLowerCase().trim() === 'team' ? 'team' : 'client';

    const formData = new FormData();
    formData.append('document', file);
    formData.append('uploaded_by', uploadedBy || 'System');
    formData.append('doc_type', resolvedDocType);

    const res = await api.post(`/api/projects/${encodeURIComponent(targetPid)}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const serverDoc = res?.data || res;

    const mappedDoc = {
      id: serverDoc?.id || serverDoc?.file_name || file.name,
      file_name: serverDoc?.file_name || file.name,
      name: serverDoc?.name || serverDoc?.file_name || file.name,
      file_size: serverDoc?.file_size || `${(file.size / 1024).toFixed(1)} KB`,
      size: serverDoc?.size || serverDoc?.file_size || `${(file.size / 1024).toFixed(1)} KB`,
      file_type: serverDoc?.content_type || file.type || 'application/zip',
      type: serverDoc?.type || serverDoc?.content_type || file.type || 'application/zip',
      uploaded_by: serverDoc?.uploaded_by || uploadedBy,
      doc_type: resolvedDocType,
      category: resolvedDocType,
      uploaded_at: serverDoc?.uploaded_at || new Date().toISOString().split('T')[0],
      download_url: serverDoc?.download_url,
      url: serverDoc?.url || serverDoc?.download_url,
      project_id: serverDoc?.project_id || cleanId,
      project_title: projectTitle || undefined,
    };

    try {
      const stored = localStorage.getItem(storageKey);
      const existing = stored ? JSON.parse(stored) : [];
      const updatedDocs = [mappedDoc, ...existing.filter((d) => String(d.id) !== String(mappedDoc.id))];
      localStorage.setItem(storageKey, JSON.stringify(updatedDocs));
    } catch (e) {}

    return mappedDoc;
  },

  deleteProjectDocument: async (idOrTitle, documentId) => {
    const rawIdOrTitle = (typeof idOrTitle === 'object' && idOrTitle !== null)
      ? (idOrTitle.rawId || idOrTitle.id || idOrTitle.title || '')
      : idOrTitle;
    const cleanId = String(rawIdOrTitle || '').replace(/^PRJ-/i, '').trim().toLowerCase();
    const storageKey = `mpx_docs_${cleanId || 'general'}`;
    const targetPid = String(rawIdOrTitle).trim();

    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const existing = JSON.parse(stored);
        const filtered = existing.filter((d) => String(d.id || d.file_name) !== String(documentId));
        localStorage.setItem(storageKey, JSON.stringify(filtered));
      }
    } catch (e) {}

    try {
      await api.delete(`/api/projects/${encodeURIComponent(targetPid)}/documents/${encodeURIComponent(documentId)}`);
    } catch (err) {
      console.warn('Backend delete document API unreachable or error:', err);
    }
    return true;
  },
  notifyTeamMembers: async (projectId, assignmentsData) => {
    try {
      const res = await api.post('/api/projects/notify-team', {
        project_id: projectId,
        ...assignmentsData,
      });
      return res;
    } catch (err) {
      console.warn('Team member email notification dispatch warning:', err);
      return null;
    }
  },

  notifyTaskReviewDecision: async ({ task, decision, reviewComment, reviewerName, reviewerRole = 'Reviewer', assigneeEmail, leadEmail }) => {
    try {
      const payload = {
        task_id: task.id || task.rawId,
        task_title: task.title,
        project_name: task.projectName || task.project_association || 'Project',
        decision: decision, // e.g. 'Reviewer Approved', 'Tester Approved', 'Reviewer Change Requested', 'Tester Change Requested'
        review_comment: reviewComment || 'No remarks provided',
        reviewer_name: reviewerName || 'Assigned Member',
        reviewer_role: reviewerRole || 'Reviewer',
        assigned_member: task.assignee || task.employee || 'Unassigned',
        assignee_email: assigneeEmail || '',
        lead_email: leadEmail || '',
      };
      const res = await api.post('/api/tasks/notify-review', payload);
      return res;
    } catch (err) {
      console.warn('Task review decision email notification notice:', err.message);
      return null;
    }
  },

  notifyReviewerAssignment: async ({ task, reviewerName, reviewerEmail, testerName, testerEmail, assignerName, assignerEmail }) => {
    try {
      const payload = {
        task_id: task?.id || task?.rawId,
        task_title: task?.title,
        project_name: task?.projectName || task?.project_association || 'Project',
        reviewer_name: reviewerName || 'Unassigned',
        reviewer_email: reviewerEmail || '',
        tester_name: testerName || 'Unassigned',
        tester_email: testerEmail || '',
        assigner_name: assignerName || 'Lead / Manager',
        assigner_email: assignerEmail || '',
      };
      const res = await api.post('/api/tasks/notify-reviewer-assignment', payload);
      return res;
    } catch (err) {
      console.warn('Reviewer assignment email notification notice:', err.message);
      return null;
    }
  },
};

export default projectService;

import api from './api';

const STORAGE_KEY = 'mpx_admin_assignment_changes';

const getLocalLogs = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (err) {
    return [];
  }
};

const saveLocalLogs = (logs) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch (err) {
    console.error('Failed to save assignment changes to localStorage:', err);
  }
};

export const adminService = {
  getAssignmentChanges: async (params = {}) => {
    try {
      const res = await api.get('/api/admin/assignment-changes/', { params });
      const remoteLogs = Array.isArray(res) ? res : (res?.data || []);
      const localLogs = getLocalLogs();

      // Merge remote and local logs without duplicate IDs
      const map = new Map();
      [...remoteLogs, ...localLogs].forEach((log) => {
        const key = log.id || `${log.entity_title}-${log.created_at}`;
        if (!map.has(key)) {
          map.set(key, log);
        }
      });

      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.created_at || b.createdAt) - new Date(a.created_at || a.createdAt)
      );

      return merged;
    } catch (err) {
      console.warn('Backend admin changes API unreachable, using local storage fallback:', err.message);
      return getLocalLogs().sort(
        (a, b) => new Date(b.created_at || b.createdAt) - new Date(a.created_at || a.createdAt)
      );
    }
  },

  recordAssignmentChange: async (logData) => {
    const newLog = {
      id: `chg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      change_type: logData.change_type || logData.changeType || 'EMPLOYEE_CHANGE',
      entity_type: logData.entity_type || logData.entityType || 'PROJECT',
      entity_id: String(logData.entity_id || logData.entityId || ''),
      entity_title: logData.entity_title || logData.entityTitle || 'Untitled Item',
      old_value: logData.old_value || logData.oldValue || 'Unassigned',
      new_value: logData.new_value || logData.newValue || 'Unassigned',
      changed_by: logData.changed_by || logData.changedBy || 'Admin',
      changed_by_role: logData.changed_by_role || logData.changedByRole || 'ADMIN',
      details: logData.details || 'Assignment change recorded.',
      created_at: new Date().toISOString(),
    };

    // Save locally first for instant UX feedback
    const existing = getLocalLogs();
    saveLocalLogs([newLog, ...existing]);

    try {
      const res = await api.post('/api/admin/assignment-changes/', {
        change_type: newLog.change_type,
        entity_type: newLog.entity_type,
        entity_id: newLog.entity_id,
        entity_title: newLog.entity_title,
        old_value: newLog.old_value,
        new_value: newLog.new_value,
        changed_by: newLog.changed_by,
        changed_by_role: newLog.changed_by_role,
        details: newLog.details,
      });

      return res || newLog;
    } catch (err) {
      console.warn('Backend admin changes API unreachable; change stored in local storage:', err.message);
      return newLog;
    }
  },
};

export default adminService;

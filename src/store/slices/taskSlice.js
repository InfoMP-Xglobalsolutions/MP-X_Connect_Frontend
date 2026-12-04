import { createSlice } from '@reduxjs/toolkit';

const taskSlice = createSlice({
  name: 'tasks',
  initialState: {
    tasks: [],
    selectedTask: null,
    searchQuery: '',
    filterPriority: 'All',
    filterStatus: 'All',
    filterAssignee: 'All',
    filterProject: 'All',
    loading: false,
    error: null,
  },
  reducers: {
    setTasks: (state, action) => {
      const rawList = Array.isArray(action.payload) ? action.payload : [];
      const seen = new Set();
      const list = [];
      for (const t of rawList) {
        if (!t) continue;
        const key = String(t.id || t.task_id || t.rawId || `${t.title || t.task_title}-${t.projectName || t.project_association}-${t.assignee || t.assigned_employee}`).toLowerCase().trim();
        if (!seen.has(key)) {
          seen.add(key);
          list.push(t);
        }
      }
      state.tasks = list.map((task) => {
        const norm = String(task.status || task.task_status || '').toLowerCase().trim();
        const isDone = norm === 'done' || norm === 'completed' || norm === 'delivered' || norm === 'closed';
        if (isDone) {
          return {
            ...task,
            progress: 100,
            task_progress: 100,
            efficiency_status: '100%',
            efficiencyStatus: '100%',
          };
        }
        // Otherwise show percentage as it is in projects page
        let currentProgress = 0;
        if (task.progress !== undefined && task.progress !== null && task.progress !== '') {
          currentProgress = Number(task.progress) || 0;
        } else if (task.task_progress !== undefined && task.task_progress !== null && task.task_progress !== '') {
          currentProgress = Number(task.task_progress) || 0;
        } else if (task.efficiency_status && String(task.efficiency_status).includes('%')) {
          currentProgress = parseFloat(task.efficiency_status) || 0;
        } else if (task.efficiencyStatus && String(task.efficiencyStatus).includes('%')) {
          currentProgress = parseFloat(task.efficiencyStatus) || 0;
        } else {
          try {
            const keys = [task.id, task.rawId, task.task_id].filter(Boolean);
            for (const k of keys) {
              const loc = localStorage.getItem(`task_progress_${k}`);
              if (loc !== null && loc !== undefined && loc !== '') {
                currentProgress = Number(loc) || 0;
                break;
              }
            }
          } catch {}
        }
        currentProgress = Math.min(100, Math.max(0, currentProgress));
        return {
          ...task,
          progress: currentProgress,
          task_progress: currentProgress,
          efficiency_status: `${currentProgress}%`,
          efficiencyStatus: `${currentProgress}%`,
        };
      });
      state.loading = false;
      state.error = null;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    addTask: (state, action) => {
      const normStatus = String(action.payload.status || action.payload.task_status || 'todo').toLowerCase().trim();
      const isDone = ['done', 'completed', 'delivered', 'closed'].includes(normStatus);
      const isTodo = ['todo', 'backlog', 'to_do', 'open'].includes(normStatus) || !normStatus;
      const initialProgress = isDone ? 100 : (isTodo ? 0 : (Number(action.payload.progress) || 0));

      const newTask = {
        ...action.payload,
        id: action.payload.id ?? null,
        status: action.payload.status || 'todo',
        task_status: action.payload.task_status || (isDone ? 'Completed' : 'To Do / Backlog'),
        progress: initialProgress,
        task_progress: initialProgress,
        efficiency_status: isDone ? '100%' : `${initialProgress}%`,
        efficiencyStatus: isDone ? '100%' : `${initialProgress}%`,
        priority: action.payload.priority || 'medium',
        tags: action.payload.tags || ['General'],
        commentsCount: 0,
        attachmentsCount: 0,
      };

      try {
        const keys = [newTask.id, newTask.rawId, newTask.task_id].filter(Boolean);
        for (const k of keys) {
          if (isDone) {
            localStorage.setItem(`task_progress_${k}`, '100');
          } else if (isTodo) {
            localStorage.removeItem(`task_progress_${k}`);
          }
        }
      } catch {}

      const tKey = String(newTask.id || newTask.task_id || newTask.rawId || '').toLowerCase().trim();
      const tSig = `${String(newTask.title || '').trim().toLowerCase()}::${String(newTask.projectName || '').trim().toLowerCase()}::${String(newTask.assignee || '').trim().toLowerCase()}`;

      const idx = state.tasks.findIndex((t) => {
        const idA = String(t.id || t.task_id || t.rawId || '').toLowerCase().trim();
        if (tKey && idA && tKey === idA) return true;
        const sigA = `${String(t.title || '').trim().toLowerCase()}::${String(t.projectName || '').trim().toLowerCase()}::${String(t.assignee || '').trim().toLowerCase()}`;
        if (tSig && sigA && tSig === sigA) return true;
        return false;
      });
      if (idx !== -1) {
        state.tasks[idx] = { ...state.tasks[idx], ...newTask };
      } else {
        state.tasks.unshift(newTask);
      }},
    updateTask: (state, action) => {
      if (!action.payload) return;
      const p = action.payload;
      const pId = String(p.id || '').toLowerCase().trim();
      const pRawId = String(p.rawId || '').toLowerCase().trim();
      const pTaskId = String(p.task_id || '').toLowerCase().trim();

      const cleanPId = pId.replace(/^sprint-/i, '');
      const cleanPRawId = pRawId.replace(/^sprint-/i, '');

      const index = state.tasks.findIndex((t) => {
        if (!t) return false;
        const tId = String(t.id || '').toLowerCase().trim();
        const tRawId = String(t.rawId || '').toLowerCase().trim();
        const tTaskId = String(t.task_id || '').toLowerCase().trim();
        const cleanTId = tId.replace(/^sprint-/i, '');
        const cleanTRawId = tRawId.replace(/^sprint-/i, '');

        return (
          (pId && (tId === pId || tRawId === pId || tTaskId === pId)) ||
          (pRawId && (tRawId === pRawId || tId === pRawId || tTaskId === pRawId)) ||
          (pTaskId && (tTaskId === pTaskId || tId === pTaskId || tRawId === pTaskId)) ||
          (cleanPId && (cleanTId === cleanPId || cleanTRawId === cleanPId)) ||
          (cleanPRawId && (cleanTRawId === cleanPRawId || cleanTId === cleanPRawId))
        );
      });

      if (index !== -1) {
        const merged = { ...state.tasks[index], ...p };
        const norm = String(merged.status || merged.task_status || '').toLowerCase().trim();
        const isDone = norm === 'done' || norm === 'completed' || norm === 'delivered' || norm === 'closed';
        const isTodo = norm === 'todo' || norm === 'backlog' || norm === 'to_do' || !norm;

        if (isDone) {
          merged.progress = 100;
          merged.task_progress = 100;
          merged.efficiency_status = '100%';
          merged.efficiencyStatus = '100%';
          try {
            const keys = [merged.id, merged.rawId, merged.task_id].filter(Boolean);
            for (const k of keys) {
              localStorage.setItem(`task_progress_${k}`, '100');
            }
          } catch {}
        } else if (isTodo) {
          merged.progress = 0;
          merged.task_progress = 0;
          merged.efficiency_status = '0%';
          merged.efficiencyStatus = '0%';
          try {
            const keys = [merged.id, merged.rawId, merged.task_id].filter(Boolean);
            for (const k of keys) {
              localStorage.removeItem(`task_progress_${k}`);
            }
          } catch {}
        } else {
          // Strictly non-completed: do NOT default to 50% or arbitrary numbers, preserve actual updated progress
          let updatedProgress = 0;
          if (merged.progress !== undefined && merged.progress !== null && merged.progress !== '') {
            updatedProgress = Number(merged.progress);
          } else if (merged.task_progress !== undefined && merged.task_progress !== null && merged.task_progress !== '') {
            updatedProgress = Number(merged.task_progress);
          } else if (merged.efficiency_status && String(merged.efficiency_status).includes('%')) {
            updatedProgress = parseFloat(merged.efficiency_status);
          } else if (merged.efficiencyStatus && String(merged.efficiencyStatus).includes('%')) {
            updatedProgress = parseFloat(merged.efficiencyStatus);
          } else {
            try {
              const keys = [merged.id, merged.rawId, merged.task_id].filter(Boolean);
              for (const k of keys) {
                const loc = localStorage.getItem(`task_progress_${k}`);
                if (loc !== null && loc !== undefined && loc !== '') {
                  updatedProgress = Number(loc) || 0;
                  break;
                }
              }
            } catch {}
          }

          if (isNaN(updatedProgress) || updatedProgress === null || updatedProgress === undefined) {
            updatedProgress = 0;
          }

          // If coming from 100% (was completed and moved back), check for previous progress or reset to 0
          if (updatedProgress >= 100) {
            let preComp = null;
            try {
              const keys = [merged.id, merged.rawId, merged.task_id].filter(Boolean);
              for (const k of keys) {
                const val = localStorage.getItem(`task_progress_before_completed_${k}`);
                if (val !== null && val !== undefined && val !== '') {
                  preComp = Number(val);
                  break;
                }
              }
            } catch {}
            updatedProgress = (preComp !== null && !isNaN(preComp) && preComp < 100) ? preComp : 0;
          }

          updatedProgress = Math.min(100, Math.max(0, updatedProgress));
          merged.progress = updatedProgress;
          merged.task_progress = updatedProgress;
          merged.efficiency_status = `${updatedProgress}%`;
          merged.efficiencyStatus = `${updatedProgress}%`;
          try {
            const keys = [merged.id, merged.rawId, merged.task_id].filter(Boolean);
            for (const k of keys) {
              if (localStorage.getItem(`task_progress_${k}`) === '100') {
                localStorage.removeItem(`task_progress_${k}`);
              }
            }
          } catch {}
        }
        state.tasks[index] = merged;
      }
    },
    updateTaskStatus: (state, action) => {
      const { id, status } = action.payload;
      const cleanTarget = String(id || '').toLowerCase().trim();
      const task = state.tasks.find(
        (t) =>
          String(t.id || '').toLowerCase().trim() === cleanTarget ||
          String(t.rawId || '').toLowerCase().trim() === cleanTarget ||
          String(t.task_id || '').toLowerCase().trim() === cleanTarget
      );
      if (task) {
        task.status = status;
        task.task_status = status;
        const norm = String(status || '').toLowerCase().trim();
        const isDone = norm === 'done' || norm === 'completed' || norm === 'delivered' || norm === 'closed';
        const keys = [task.id, task.rawId, task.task_id, id].filter(Boolean);

        if (isDone) {
          const prevProg = Number(task.progress) || 0;
          if (prevProg > 0 && prevProg < 100) {
            try {
              for (const k of keys) {
                localStorage.setItem(`task_progress_before_completed_${k}`, String(prevProg));
              }
            } catch {}
          }
          task.progress = 100;
          task.task_progress = 100;
          task.efficiency_status = '100%';
          task.efficiencyStatus = '100%';
          try {
            for (const k of keys) {
              localStorage.setItem(`task_progress_${k}`, '100');
            }
          } catch {}
        } else {
          let currentProgress = Number(task.progress) || 0;
          if (currentProgress >= 100) {
            let preComp = null;
            try {
              for (const k of keys) {
                const val = localStorage.getItem(`task_progress_before_completed_${k}`);
                if (val !== null && val !== undefined && val !== '') {
                  preComp = Number(val);
                  break;
                }
              }
            } catch {}
            currentProgress = (preComp !== null && !isNaN(preComp)) ? preComp : (Number(task.original_progress) || 0);
          }
          currentProgress = Math.min(100, Math.max(0, currentProgress));
          task.progress = currentProgress;
          task.task_progress = currentProgress;
          task.efficiency_status = `${currentProgress}%`;
          task.efficiencyStatus = `${currentProgress}%`;
          try {
            for (const k of keys) {
              localStorage.setItem(`task_progress_${k}`, String(currentProgress));
            }
          } catch {}
        }
      }
    },
    deleteTask: (state, action) => {
      const payload = action.payload;
      const targetStr = typeof payload === 'object' && payload !== null
        ? String(payload.id || payload.task_id || payload.rawId || '').toLowerCase().trim()
        : String(payload || '').toLowerCase().trim();

      const cleanTarget = targetStr.replace(/^tsk-/, '');
      const digits = targetStr.match(/\d+/g);
      const targetSeq = digits && digits.length > 0 ? digits[digits.length - 1] : null;

      state.tasks = state.tasks.filter((t) => {
        if (!t) return false;
        const tid = String(t.id || '').toLowerCase().trim();
        const rawId = String(t.rawId || '').toLowerCase().trim();
        const taskId = String(t.task_id || '').toLowerCase().trim();

        if (tid === targetStr || rawId === targetStr || taskId === targetStr) return false;
        if (cleanTarget && (tid.replace(/^tsk-/, '') === cleanTarget || rawId.replace(/^tsk-/, '') === cleanTarget)) return false;

        if (targetSeq) {
          const tDigits = tid.match(/\d+/g) || rawId.match(/\d+/g) || taskId.match(/\d+/g);
          const tSeq = tDigits && tDigits.length > 0 ? tDigits[tDigits.length - 1] : null;
          if (tSeq && parseInt(tSeq, 10) === parseInt(targetSeq, 10)) {
            const p1 = typeof payload === 'object' ? (payload.projectName || payload.project) : null;
            const p2 = t.projectName || t.project || t.project_association;
            if (!p1 || !p2 || String(p1).toLowerCase().trim() === String(p2).toLowerCase().trim()) {
              return false;
            }
          }
        }
        return true;
      });
    },
    deleteTasksByProject: (state, action) => {
      const payload = action.payload;
      if (!payload) return;
      const target = String(payload).toLowerCase().trim();
      const numMatch = target.match(/\d+/);
      const digits = numMatch ? numMatch[0] : null;

      state.tasks = state.tasks.filter((t) => {
        if (!t) return false;
        const pName = String(t.projectName || t.project_association || t.project || '').toLowerCase().trim();
        const pId = String(t.projectId || t.project_id || '').toLowerCase().trim();
        const tId = String(t.id || t.task_id || '').toLowerCase().trim();

        if (pName && (pName === target || pName.includes(target) || target.includes(pName))) return false;
        if (pId && (pId === target || pId.includes(target))) return false;
        if (digits && (tId.includes(`prj-${digits.padStart(3, '0')}`) || tId.includes(`prj-${digits}`))) return false;
        return true;
      });
    },
    setSelectedTask: (state, action) => {
      state.selectedTask = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setFilterPriority: (state, action) => {
      state.filterPriority = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
    setFilterAssignee: (state, action) => {
      state.filterAssignee = action.payload;
    },
    setFilterProject: (state, action) => {
      state.filterProject = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase('projects/deleteProject', (state, action) => {
      const target = String(action.payload || '').toLowerCase().trim();
      if (!target) return;
      const numMatch = target.match(/\d+/);
      const digits = numMatch ? numMatch[0] : null;

      state.tasks = state.tasks.filter((t) => {
        if (!t) return false;
        const pName = String(t.projectName || t.project_association || t.project || '').toLowerCase().trim();
        const pId = String(t.projectId || t.project_id || '').toLowerCase().trim();
        const tId = String(t.id || t.task_id || '').toLowerCase().trim();

        if (pName && (pName === target || pName.includes(target) || target.includes(pName))) return false;
        if (pId && (pId === target || pId.includes(target))) return false;
        if (digits && (tId.includes(`prj-${digits.padStart(3, '0')}`) || tId.includes(`prj-${digits}`))) return false;
        return true;
      });
    });
  },
});

export const {
  setTasks,
  setLoading,
  setError,
  addTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  deleteTasksByProject,
  setSelectedTask,
  setSearchQuery,
  setFilterPriority,
  setFilterStatus,
  setFilterAssignee,
  setFilterProject,
} = taskSlice.actions;

export default taskSlice.reducer;

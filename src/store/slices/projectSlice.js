import { createSlice } from '@reduxjs/toolkit';

const projectSlice = createSlice({
  name: 'projects',
  initialState: {
    projects: [],
    selectedProject: null,
    searchQuery: '',
    filterStatus: 'All',
    filterPriority: 'All',
    filterProjectType: 'All',
    loading: false,
    error: null,
  },
  reducers: {
    setProjects: (state, action) => {
      state.projects = action.payload || [];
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
    addProject: (state, action) => {
      const newPrj = {
        ...action.payload,
        id: action.payload.project_id || action.payload.id || 'MPX-PRJ-001',
        project_id: action.payload.project_id || action.payload.id || 'MPX-PRJ-001',
        progress: Number(action.payload.progress) || 0,
        spent: Number(action.payload.spent) || 0,
        budget: Number(action.payload.budget) || 0,
        status: action.payload.status || 'in_progress',
        milestones: action.payload.milestones || [],
        team: action.payload.team || [],
      };
      state.projects.unshift(newPrj);
    },
    updateProject: (state, action) => {
      if (!action.payload) return;
      const targetId = action.payload.project_id || action.payload.id || action.payload.rawId;
      const targetTitle = (action.payload.title || action.payload.project_title || '').toLowerCase().trim();
      const index = state.projects.findIndex((p) => {
        if (!p) return false;
        const pId = p.project_id || p.id || p.rawId;
        const pTitle = (p.title || p.project_title || '').toLowerCase().trim();
        return (targetId && (pId === targetId || String(pId).toLowerCase() === String(targetId).toLowerCase())) ||
               (targetTitle && pTitle && (pTitle === targetTitle || pTitle.includes(targetTitle) || targetTitle.includes(pTitle)));
      });
      if (index !== -1) {
        state.projects[index] = { ...state.projects[index], ...action.payload };
      }
    },
    deleteProject: (state, action) => {
      const target = String(action.payload || '').toLowerCase().trim();
      state.projects = state.projects.filter((p) => {
        if (!p) return false;
        const pId = String(p.project_id || p.id || '').toLowerCase().trim();
        const pTitle = String(p.title || p.project_title || '').toLowerCase().trim();
        return pId !== target && pTitle !== target;
      });
    },
    setSelectedProject: (state, action) => {
      state.selectedProject = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
    setFilterPriority: (state, action) => {
      state.filterPriority = action.payload;
    },
    setFilterProjectType: (state, action) => {
      state.filterProjectType = action.payload || 'All';
    },
    resetFilters: (state) => {
      state.searchQuery = '';
      state.filterStatus = 'All';
      state.filterPriority = 'All';
      state.filterProjectType = 'All';
    },
  },
});

export const {
  setProjects,
  setLoading,
  setError,
  addProject,
  updateProject,
  deleteProject,
  setSelectedProject,
  setSearchQuery,
  setFilterStatus,
  setFilterPriority,
  setFilterProjectType,
  resetFilters,
} = projectSlice.actions;

export default projectSlice.reducer;

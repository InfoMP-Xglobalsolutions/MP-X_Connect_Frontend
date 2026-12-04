import { createSlice } from '@reduxjs/toolkit';
import { normalizeCatalogStatus as normalizeServiceStatus } from '../../utils/catalogStatus';

const serviceSlice = createSlice({
  name: 'services',
  initialState: {
    services: [],
    selectedService: null,
    searchQuery: '',
    filterCategory: 'All',
    filterStatus: 'All',
    loading: false,
    error: null,
  },
  reducers: {
    setServices: (state, action) => {
      state.services = (action.payload || []).map((s) => ({
        ...s,
        status: normalizeServiceStatus(s.status),
      }));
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
    addService: (state, action) => {
      const payload = action.payload;
      const rawId = payload.rawId || payload.id;
      const idStr = payload.id
        ? (String(payload.id).startsWith('SVC-') ? payload.id : `SVC-${payload.id}`)
        : `SVC-${rawId || Math.floor(100 + Math.random() * 900)}`;

      const value = Number(payload.value !== undefined ? payload.value : payload.price) || 0;

      const newService = {
        ...payload,
        id: idStr,
        rawId: rawId,
        type: 'Service',
        name: payload.name || '',
        code: payload.code || payload.sku || '',
        sku: payload.code || payload.sku || '',
        client: payload.client || '',
        clientId: payload.clientId || payload.client_id || null,
        category: payload.category || 'Software Development',
        value,
        price: value,
        status: normalizeServiceStatus(payload.status),
        description: payload.description || '',
        createdAt: payload.created_at || payload.createdAt || new Date().toISOString(),
      };

      const exists = state.services.some(
        (s) =>
          s.id === newService.id ||
          (s.rawId && newService.rawId && String(s.rawId) === String(newService.rawId)) ||
          (s.code && newService.code && s.code.toLowerCase() === newService.code.toLowerCase())
      );

      if (!exists) {
        state.services.unshift(newService);
      }
    },
    updateService: (state, action) => {
      const payload = action.payload;
      const targetRaw = payload.rawId || String(payload.id).replace('SVC-', '').replace('PRD-', '');
      const index = state.services.findIndex(
        (s) =>
          s.id === payload.id ||
          (s.rawId && String(s.rawId) === String(targetRaw)) ||
          String(s.id).replace('SVC-', '').replace('PRD-', '') === String(targetRaw)
      );

      if (index !== -1) {
        const value = Number(payload.value !== undefined ? payload.value : payload.price) ?? state.services[index].value;

        state.services[index] = {
          ...state.services[index],
          ...payload,
          value,
          price: value,
          type: 'Service',
          client: payload.client || state.services[index].client,
          category: payload.category || state.services[index].category,
          status: payload.status !== undefined ? normalizeServiceStatus(payload.status) : normalizeServiceStatus(state.services[index].status),
          description: payload.description !== undefined ? payload.description : state.services[index].description,
        };
      }
    },
    deleteService: (state, action) => {
      const targetStr = String(action.payload);
      const targetRaw = targetStr.replace('SVC-', '').replace('PRD-', '');
      state.services = state.services.filter(
        (s) =>
          String(s.id) !== targetStr &&
          String(s.id).replace('SVC-', '').replace('PRD-', '') !== targetRaw &&
          String(s.rawId) !== targetRaw
      );
    },
    setSelectedService: (state, action) => {
      state.selectedService = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setFilterCategory: (state, action) => {
      state.filterCategory = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
  },
});

export const {
  setServices,
  setLoading,
  setError,
  addService,
  updateService,
  deleteService,
  setSelectedService,
  setSearchQuery,
  setFilterCategory,
  setFilterStatus,
} = serviceSlice.actions;

export default serviceSlice.reducer;

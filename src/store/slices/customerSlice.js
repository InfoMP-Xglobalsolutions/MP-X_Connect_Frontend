import { createSlice } from '@reduxjs/toolkit';

const customerSlice = createSlice({
  name: 'customers',
  initialState: {
    customers: [],
    selectedCustomer: null,
    searchQuery: '',
    filterPlan: 'All',
    filterStatus: 'All',
    loading: false,
    error: null,
  },
  reducers: {
    setCustomers: (state, action) => {
      state.customers = action.payload || [];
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
    addCustomer: (state, action) => {
      const payload = action.payload;
      const rawId = payload.rawId || payload.id;
      const idStr = payload.id
        ? (String(payload.id).startsWith('CUST-') ? payload.id : `CUST-${payload.id}`)
        : `CUST-${rawId || Math.floor(800 + Math.random() * 900)}`;

      const newCust = {
        ...payload,
        id: idStr,
        rawId: rawId,
        spent: Number(payload.spent) || 0,
        mrr: Number(payload.mrr) || 0,
        status: payload.status || 'active',
        joinDate: payload.joinDate || new Date().toISOString().split('T')[0],
      };

      const exists = state.customers.some(
        (c) =>
          c.id === newCust.id ||
          (c.rawId && newCust.rawId && String(c.rawId) === String(newCust.rawId))
      );

      if (!exists) {
        state.customers.unshift(newCust);
      }
    },
    updateCustomer: (state, action) => {
      const payload = action.payload;
      const targetRaw = payload.rawId || String(payload.id).replace('CUST-', '');
      const index = state.customers.findIndex(
        (c) =>
          c.id === payload.id ||
          (c.rawId && String(c.rawId) === String(targetRaw)) ||
          String(c.id).replace('CUST-', '') === String(targetRaw)
      );
      if (index !== -1) {
        state.customers[index] = { ...state.customers[index], ...payload };
      }
    },
    deleteCustomer: (state, action) => {
      const targetStr = String(action.payload);
      const targetRaw = targetStr.replace('CUST-', '');
      state.customers = state.customers.filter(
        (c) =>
          String(c.id) !== targetStr &&
          String(c.id).replace('CUST-', '') !== targetRaw &&
          String(c.rawId) !== targetRaw
      );
    },
    setSelectedCustomer: (state, action) => {
      state.selectedCustomer = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setFilterPlan: (state, action) => {
      state.filterPlan = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
  },
});

export const {
  setCustomers,
  setLoading,
  setError,
  addCustomer,
  updateCustomer,
  deleteCustomer,
  setSelectedCustomer,
  setSearchQuery,
  setFilterPlan,
  setFilterStatus,
} = customerSlice.actions;

export default customerSlice.reducer;

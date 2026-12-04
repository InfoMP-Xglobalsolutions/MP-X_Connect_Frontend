import { createSlice } from '@reduxjs/toolkit';

const financeSlice = createSlice({
  name: 'finance',
  initialState: {
    transactions: [],
    expenseCategories: [],
    revenueStreams: [],
    summary: {
      totalRevenue: 0,
      totalExpenses: 0,
      netProfit: 0,
      cashFlow: 0,
      growthRate: 0,
    },
    filterType: 'All',
    filterStatus: 'All',
    searchQuery: '',
    loading: false,
    error: null,
  },
  reducers: {
    setTransactions: (state, action) => {
      const list = Array.isArray(action.payload) ? action.payload : [];
      state.transactions = [...list].sort((a, b) => {
        const timeA = new Date(a.created_at || a.date || 0).getTime();
        const timeB = new Date(b.created_at || b.date || 0).getTime();
        if (timeB !== timeA) return timeB - timeA;
        return String(b.transaction_id || b.id || '').localeCompare(String(a.transaction_id || a.id || ''));
      });
    },
    setSummary: (state, action) => {
      state.summary = { ...state.summary, ...action.payload };
    },
    setExpenseCategories: (state, action) => {
      state.expenseCategories = action.payload;
    },
    setRevenueStreams: (state, action) => {
      state.revenueStreams = action.payload;
    },
    addTransaction: (state, action) => {
      const newTxn = action.payload;
      const targetId = newTxn.transaction_id || newTxn.id;
      const remaining = state.transactions.filter(t => (t.transaction_id || t.id) !== targetId);
      state.transactions = [newTxn, ...remaining];
    },
    deleteTransaction: (state, action) => {
      const targetId = action.payload;
      state.transactions = state.transactions.filter(t => (t.transaction_id || t.id) !== targetId);
    },
    updateTransaction: (state, action) => {
      const targetId = action.payload?.transaction_id || action.payload?.id;
      const index = state.transactions.findIndex(t => (t.transaction_id || t.id) === targetId);
      if (index !== -1) {
        state.transactions[index] = { ...state.transactions[index], ...action.payload };
      }
    },
    setFilterType: (state, action) => {
      state.filterType = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
  },
});

export const {
  setTransactions,
  setSummary,
  setExpenseCategories,
  setRevenueStreams,
  addTransaction,
  deleteTransaction,
  updateTransaction,
  setFilterType,
  setFilterStatus,
  setSearchQuery,
} = financeSlice.actions;

export default financeSlice.reducer;

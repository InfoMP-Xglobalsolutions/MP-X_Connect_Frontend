import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  stats: {
    totalRevenue: 0,
    revenueGrowth: 0,
    totalEmployees: 0,
    employeeGrowth: 0,
    activeProjects: 0,
    projectGrowth: 0,
    customerCount: 0,
    customerGrowth: 0,
    pendingTasks: 0,
    profitMargin: 0,
  },
  revenueSeries: [],
  departmentBreakdown: [],
  recentActivities: [],
  recentTransactions: [],
  topRevenueAccounts: [],
  topPerformers: [],
  activeProjectsList: [],
  dateRange: 'This Year',
  loading: false,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setDateRange: (state, action) => {
      state.dateRange = action.payload;
    },
    updateDashboardStats: (state, action) => {
      state.stats = { ...state.stats, ...action.payload };
    },
    setOverview: (state, action) => {
      if (action.payload.stats) state.stats = { ...state.stats, ...action.payload.stats };
      if (action.payload.revenueSeries) state.revenueSeries = action.payload.revenueSeries;
      if (action.payload.departmentBreakdown) state.departmentBreakdown = action.payload.departmentBreakdown;
      if (action.payload.recentActivities) state.recentActivities = action.payload.recentActivities;
      if (action.payload.recentTransactions) state.recentTransactions = action.payload.recentTransactions;
      if (action.payload.topRevenueAccounts) state.topRevenueAccounts = action.payload.topRevenueAccounts;
      if (action.payload.topPerformers) state.topPerformers = action.payload.topPerformers;
      if (action.payload.activeProjectsList) state.activeProjectsList = action.payload.activeProjectsList;
    },
  },
});

export const { setDateRange, updateDashboardStats, setOverview } = dashboardSlice.actions;
export default dashboardSlice.reducer;

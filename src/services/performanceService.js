import api from './api';

export const performanceService = {
  getAll: async (minScore = null) => {
    try {
      const params = minScore !== null && minScore !== undefined ? { min_score: minScore } : {};
      const data = await api.get('/api/performance/', { params });
      return Array.isArray(data) ? data : (data?.data || []);
    } catch (error) {
      console.warn('Failed to fetch performance KPIs from /api/performance/:', error);
      return [];
    }
  },
  getTopPerformers: async (minScore = 85) => {
    try {
      const data = await api.get('/api/performance/top-performers', { params: { min_score: minScore } });
      return Array.isArray(data) ? data : (data?.data || []);
    } catch (error) {
      console.warn('Failed to fetch top performers from /api/performance/top-performers, falling back to getAll:', error);
      return performanceService.getAll(minScore);
    }
  },
  getAnalytics: async (timeframe = 'Quarterly') => {
    try {
      const data = await api.get('/api/performance/analytics', { params: { timeframe } });
      return data;
    } catch (error) {
      console.warn('Failed to fetch performance analytics from /api/performance/analytics:', error);
      return null;
    }
  },
  getByEmployeeId: async (employeeId) => {
    try {
      return await api.get(`/api/performance/${encodeURIComponent(employeeId)}`);
    } catch (error) {
      console.warn(`Failed to fetch performance KPI for ${employeeId}:`, error);
      return null;
    }
  },
  createOrUpdateKPI: async (kpiData) => {
    try {
      return await api.post('/api/performance/', kpiData);
    } catch (error) {
      console.error('Failed to create/update performance KPI:', error);
      throw error;
    }
  },
};

export default performanceService;

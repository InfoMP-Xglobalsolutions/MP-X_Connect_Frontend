import api from './api';

export const reportService = {
  getReports: async (params) => {
    return await api.get('/api/reports', { params });
  },
  generateReport: async (data) => {
    return await api.post('/api/reports/generate', data);
  },
  deleteReport: async (id) => {
    return await api.delete(`/api/reports/${id}`);
  },
  getFinancialReport: async () => {
    return await api.get('/api/reports/financial');
  },
  getEmployeeReport: async () => {
    return await api.get('/api/reports/employee');
  },
};

export default reportService;

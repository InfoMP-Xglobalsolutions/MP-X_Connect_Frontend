import api from './api';
import downloadFeedbackManager from '../utils/downloadFeedbackManager';

export const dashboardService = {
  getStats: async () => {
    return await api.get('/api/dashboard/stats');
  },
  getOverview: async () => {
    return await api.get('/api/dashboard/overview');
  },
  getTopPerformers: async (minScore = 85) => {
    try {
      const data = await api.get('/api/dashboard/top-performers', { params: { min_score: minScore } });
      return Array.isArray(data) ? data : (data?.data || []);
    } catch (error) {
      console.warn('Failed to fetch top performers from /api/dashboard/top-performers:', error);
      return [];
    }
  },
  downloadKpiExcel: async (dateRange = 'This Year') => {
    const norm = (dateRange || 'This Year').toLowerCase().replace(/[-_]/g, ' ');
    const d = new Date();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedDate = `${String(d.getDate()).padStart(2, '0')}-${monthNames[d.getMonth()]}-${d.getFullYear()}`;
    const year = d.getFullYear();
    const monthStr = monthNames[d.getMonth()].toLowerCase();
    const qNum = Math.floor(d.getMonth() / 3) + 1;

    let filename = `kpi_report_this_year_${year}_${formattedDate}.xlsx`;
    if (norm.includes('month')) {
      filename = `kpi_report_this_month_${monthStr}_${year}_${formattedDate}.xlsx`;
    } else if (norm.includes('quarter')) {
      filename = `kpi_report_this_quarter_q${qNum}_${year}_${formattedDate}.xlsx`;
    } else if (norm.includes('all')) {
      filename = `kpi_report_all_time_${formattedDate}.xlsx`;
    }

    const retryFn = () => dashboardService.downloadKpiExcel(dateRange);
    const downloadId = downloadFeedbackManager.startDownload({ filename, retryFn });

    try {
      const response = await api.get('/api/dashboard/export-kpi-excel', {
        params: { date_range: dateRange },
        responseType: 'blob',
      });

      const blob = response instanceof Blob
        ? response
        : new Blob([response], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      downloadFeedbackManager.completeDownload(downloadId, filename);
      return true;
    } catch (error) {
      console.error('Failed to download KPI Excel report:', error);
      downloadFeedbackManager.failDownload(downloadId, error, filename, retryFn);
      throw error;
    }
  },
  getStaffOverview: async () => {
    try {
      const data = await api.get('/api/dashboard/staff-overview');
      return data;
    } catch (error) {
      console.warn('Failed to fetch staff overview from /api/dashboard/staff-overview:', error);
      return null;
    }
  },
  getActivities: async (limit = 20) => {
    try {
      const data = await api.get('/api/dashboard/activities', { params: { limit } });
      return Array.isArray(data) ? data : (data?.data || []);
    } catch (error) {
      console.warn('Failed to fetch activities from /api/dashboard/activities:', error);
      return [];
    }
  },
};

export default dashboardService;

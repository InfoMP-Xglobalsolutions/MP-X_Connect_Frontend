import api from './api';
import { downloadExcel } from '../utils/helpers';
import downloadFeedbackManager from '../utils/downloadFeedbackManager';

/**
 * Triggers browser file download for a blob directly without appending the anchor
 * to document.body, preventing synthetic click events from bubbling up to document
 * capture listeners which spawn duplicate download feedback toasts.
 */
const triggerBlobDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';

  // Trigger download directly on the unattached anchor element
  link.click();

  // Safely revoke object URL after browser starts downloading
  setTimeout(() => {
    try {
      window.URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }, 1000);
};

export const financeService = {
  getTransactions: async () => {
    return await api.get('/api/finance/transactions');
  },
  getNextTransactionId: async (type = 'income') => {
    try {
      const res = await api.get('/api/finance/next-id', { params: { type } });
      return res?.transaction_id || (type === 'income' ? 'FIN-INC-001' : 'FIN-EXP-001');
    } catch (e) {
      return type === 'income' ? 'FIN-INC-001' : 'FIN-EXP-001';
    }
  },
  createTransaction: async (data) => {
    return await api.post('/api/finance/transactions', data);
  },
  deleteTransaction: async (id) => {
    return await api.delete(`/api/finance/transactions/${id}`);
  },
  updateTransaction: async (id, data) => {
    return await api.put(`/api/finance/transactions/${id}`, data);
  },
  getFinancialSummary: async () => {
    return await api.get('/api/finance/summary');
  },
  getRevenue: async () => {
    return await api.get('/api/finance/revenue');
  },
  getExpenses: async () => {
    return await api.get('/api/finance/expenses');
  },
  getMonthlyRevenueBreakdown: async (year, month) => {
    const params = {};
    if (year) params.year = year;
    if (month && month !== 'ALL') params.month = month;
    return await api.get('/api/finance/revenue/monthly-breakdown', { params });
  },
  downloadRevenueExcel: async (year, month) => {
    const effectiveYear = year || new Date().getFullYear();
    let filename = `revenue_streams_${effectiveYear}_all.xlsx`;
    if (month && month !== 'ALL') {
      if (String(month).includes(String(effectiveYear))) {
        filename = `revenue_streams_${month}.xlsx`;
      } else {
        filename = `revenue_streams_${effectiveYear}_${String(month).toLowerCase()}.xlsx`;
      }
    }

    const retryFn = () => financeService.downloadRevenueExcel(year, month);
    const downloadId = downloadFeedbackManager.startDownload({ filename, retryFn });

    try {
      const params = {};
      if (year) params.year = year;
      if (month && month !== 'ALL') params.month = month;

      const response = await api.get('/api/finance/revenue/export-excel', {
        params,
        responseType: 'blob',
      });

      const blob = response instanceof Blob
        ? response
        : new Blob([response], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });

      triggerBlobDownload(blob, filename);
      downloadFeedbackManager.completeDownload(downloadId, filename);
      return true;
    } catch (err) {
      console.error('Failed to export revenue Excel from server, falling back to local export:', err);
      try {
        const params = {};
        if (year) params.year = year;
        if (month && month !== 'ALL') params.month = month;
        const res = await api.get('/api/finance/revenue/monthly-breakdown', { params });
        const items = res?.data || res || [];
        const exportData = items.map(item => ({
          'Year': item.year || effectiveYear,
          'Month': item.monthFull || item.month || '',
          'Month Code': item.monthKey || '',
          'Revenue Stream / Category': item.stream || item.category || 'General Revenue',
          'Gross Inflow Amount (₹)': Number(item.amount || 0),
          'Monthly Share (%)': `${item.percentage !== undefined ? item.percentage : 0}%`,
          'Transaction Count': item.transactionCount || 1,
          'Settlement Status': 'Paid',
        }));
        downloadExcel(exportData, filename, 'Revenue Streams');
        downloadFeedbackManager.completeDownload(downloadId, filename);
        return true;
      } catch (fallbackErr) {
        console.error('Fallback revenue export also failed:', fallbackErr);
        downloadFeedbackManager.failDownload(downloadId, fallbackErr, filename, retryFn);
        throw fallbackErr;
      }
    }
  },
  downloadRevenueCsv: async (year, month) => {
    return await financeService.downloadRevenueExcel(year, month);
  },
  downloadFinanceKpiExcel: async (dateRange = 'This Year') => {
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

    const retryFn = () => financeService.downloadFinanceKpiExcel(dateRange);
    const downloadId = downloadFeedbackManager.startDownload({ filename, retryFn });

    try {
      const response = await api.get('/api/finance/export-kpi-excel', {
        params: { date_range: dateRange },
        responseType: 'blob',
      });

      const blob = response instanceof Blob
        ? response
        : new Blob([response], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });

      triggerBlobDownload(blob, filename);
      downloadFeedbackManager.completeDownload(downloadId, filename);
      return true;
    } catch (err) {
      console.error('Failed to export Finance KPI report:', err);
      downloadFeedbackManager.failDownload(downloadId, err, filename, retryFn);
      throw err;
    }
  },
  downloadLedgerAuditExcel: async (type = null, status = null) => {
    const d = new Date();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedDate = `${String(d.getDate()).padStart(2, '0')}-${monthNames[d.getMonth()]}-${d.getFullYear()}`;
    const filename = `financial_transactions_audit_${formattedDate}.xlsx`;

    const retryFn = () => financeService.downloadLedgerAuditExcel(type, status);
    const downloadId = downloadFeedbackManager.startDownload({ filename, retryFn });

    try {
      const params = {};
      if (type && type !== 'All') params.type = type;
      if (status && status !== 'All') params.status = status;

      const response = await api.get('/api/finance/export-audit-excel', {
        params,
        responseType: 'blob',
      });

      const blob = response instanceof Blob
        ? response
        : new Blob([response], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });

      triggerBlobDownload(blob, filename);
      downloadFeedbackManager.completeDownload(downloadId, filename);
      return true;
    } catch (err) {
      console.error('Failed to export Ledger Audit report:', err);
      downloadFeedbackManager.failDownload(downloadId, err, filename, retryFn);
      throw err;
    }
  },
};

export default financeService;

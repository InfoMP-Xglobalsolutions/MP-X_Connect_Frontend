import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReportCard from '../../components/reports/ReportCard';
import ReportFilters from '../../components/reports/ReportFilters';
import ExportButtons from '../../components/reports/ExportButtons';
import { FileText, Download } from '@/icons/pageIcons';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { reportService } from '../../services/reportService';
import { downloadExcel } from '../../utils/helpers';

export const Reports = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [dateRange, setDateRange] = useState('This Month');
  const [allReports, setAllReports] = useState([]);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await reportService.getReports();
        if (res) setAllReports(res);
      } catch (err) {
        console.error('Failed to fetch reports:', err);
      }
    };
    fetchReports();
  }, []);

  const handleExportExcel = () => {
    const exportData = (allReports || []).map((r) => ({
      'Report Title': r.title || '',
      'Category': r.category || '',
      'Generated Date': r.generatedDate || '',
      'Format': r.format || 'XLSX',
      'File Size': r.size || '1.4 MB',
      'Status': 'Certified Active',
    }));
    downloadExcel(exportData, 'enterprise_reports_index.xlsx', 'Reports Catalog');
  };

  const handleDownloadReport = (report) => {
    const reportData = [
      {
        'Report Title': report.title,
        'Category': report.category,
        'Generated Date': report.generatedDate,
        'Format': report.format || 'XLSX',
        'File Size': report.size || '1.4 MB',
        'Status': 'Certified Active',
      },
    ];
    const safeTitle = (report.title || 'report').toLowerCase().replace(/[^a-z0-9]/g, '_');
    downloadExcel(reportData, `${safeTitle}.xlsx`, 'Report Data');
  };

  const handleViewReport = (report) => {
    const cat = (report.category || '').toLowerCase();
    const title = (report.title || '').toLowerCase();

    if (cat.includes('financial') || cat.includes('audit') || title.includes('financial') || title.includes('tax') || title.includes('ledger')) {
      navigate('/reports/financial');
    } else if (cat.includes('hr') || cat.includes('payroll') || cat.includes('employee') || cat.includes('workforce') || title.includes('workforce') || title.includes('headcount')) {
      navigate('/reports/employees');
    } else if (cat.includes('project') || cat.includes('operations') || title.includes('project') || title.includes('infrastructure')) {
      navigate('/reports/projects');
    } else if (cat.includes('customer') || title.includes('customer')) {
      navigate('/reports/customers');
    } else {
      navigate('/reports');
    }
  };

  const filteredReports = allReports.filter((r) => {
    const matchesCat = category === 'All Categories' || r.category === category;
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Enterprise Reports Hub
          </h1>
        </div>
        <ExportButtons
          onExportExcel={handleExportExcel}
          onExportPDF={() => window.print()}
          onPrint={() => window.print()}
        />
      </div>

      <ReportFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        category={category}
        onCategoryChange={setCategory}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
      />

      {filteredReports.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredReports.map((report) => (
            <ReportCard
              key={report.id}
              title={report.title}
              category={report.category}
              generatedDate={report.generatedDate}
              format={report.format}
              size={report.size}
              onDownload={() => handleDownloadReport(report)}
              onView={() => handleViewReport(report)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-6">
          <EmptyState
            icon={FileText}
            title="No reports generated"
            description="Generated audit reports, financial summaries, and exports will appear here."
            actionLabel="Generate Report"
            onAction={() => alert('Report generation workflow')}
          />
        </div>
      )}
    </div>
  );
};

export default Reports;

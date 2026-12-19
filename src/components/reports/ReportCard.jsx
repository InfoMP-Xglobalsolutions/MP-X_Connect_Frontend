import React from 'react';
import { FileSpreadsheet, Download, ExternalLink } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import Button from '../common/Button';

export const ReportCard = ({ title, category, generatedDate, format = 'PDF / XLSX', size = '2.4 MB', onDownload, onView }) => {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="p-2.5 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <Badge variant="neutral" size="sm">{category}</Badge>
        </div>

        <div>
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
            {title}
          </h4>
          <p className="text-xs text-slate-400 mt-1">Generated: {generatedDate} • {size}</p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <span className="text-[11px] font-mono text-slate-400">{format}</span>
        <div className="flex items-center gap-1.5">
          {onView && (
            <button
              onClick={onView}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Preview Report"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
          )}
          <Button variant="outline" size="sm" icon={Download} onClick={onDownload}>
            Export
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ReportCard;

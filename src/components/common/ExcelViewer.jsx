import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Download,
  Search,
  Table as TableIcon
} from '@/icons/pageIcons';
import Button from './Button';

/**
 * Universal Excel / Spreadsheet Viewer
 * Supports .xlsx, .xls, and .csv files. Renders interactive sheet tabs and formatted table data.
 */
export const ExcelViewer = ({ arrayBuffer, targetUrl, docName = 'Spreadsheet.xlsx', onDownload }) => {
  const [sheets, setSheets] = useState({});
  const [sheetNames, setSheetNames] = useState([]);
  const [activeSheet, setActiveSheet] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);
    setError(null);

    const loadAndParse = async () => {
      try {
        let buffer = arrayBuffer;
        if (!buffer) {
          if (!targetUrl || targetUrl === '#') throw new Error('Document URL unavailable');
          const res = await fetch(targetUrl);
          if (!res.ok) throw new Error(`HTTP error ${res.status}`);
          buffer = await res.arrayBuffer();
        }

        const workbook = XLSX.read(buffer, { type: 'array' });
        const names = workbook.SheetNames || [];
        if (names.length === 0) throw new Error('No sheets found in workbook');

        const parsedSheets = {};
        for (const name of names) {
          const ws = workbook.Sheets[name];
          const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
          parsedSheets[name] = json;
        }

        if (!isCancelled) {
          setSheets(parsedSheets);
          setSheetNames(names);
          setActiveSheet(names[0]);
          setIsLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Excel parse error:', err);
          setError(err.message || 'Failed to read spreadsheet file');
          setIsLoading(false);
        }
      }
    };

    loadAndParse();
    return () => {
      isCancelled = true;
    };
  }, [arrayBuffer, targetUrl]);

  if (isLoading) {
    return (
      <div className="py-16 text-center text-slate-400 space-y-3">
        <FileSpreadsheet className="w-10 h-10 animate-pulse mx-auto text-emerald-500" />
        <p className="text-xs font-semibold">Reading spreadsheet data...</p>
      </div>
    );
  }

  if (error || sheetNames.length === 0) {
    return (
      <div className="p-8 text-center bg-slate-900 text-slate-200 rounded-2xl space-y-4 border border-slate-800">
        <FileSpreadsheet className="w-10 h-10 mx-auto text-amber-400" />
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-sm font-medium text-white">{docName}</h3>
          <p className="text-xs text-slate-400">{error || 'Unable to display spreadsheet data.'}</p>
        </div>
        {onDownload && (
          <div className="pt-2">
            <Button variant="primary" size="sm" icon={Download} onClick={onDownload}>
              Download Spreadsheet File
            </Button>
          </div>
        )}
      </div>
    );
  }

  const currentData = sheets[activeSheet] || [];
  const filteredData = searchFilter.trim()
    ? currentData.filter((row, idx) =>
        idx === 0 ||
        row.some((cell) => String(cell).toLowerCase().includes(searchFilter.toLowerCase()))
      )
    : currentData;

  const headerRow = filteredData[0] || [];
  const bodyRows = filteredData.slice(1);

  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-800/90 border border-slate-700/80 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-200 truncate block text-xs" title={docName}>
              {docName}
            </span>
            <span className="text-[10px] text-slate-400">
              Excel Spreadsheet • {sheetNames.length} sheet{sheetNames.length === 1 ? '' : 's'} • {bodyRows.length} rows
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter spreadsheet..."
              className="pl-7 pr-2.5 py-1 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 w-36 sm:w-48"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
          </div>

          {onDownload && (
            <Button variant="primary" size="sm" icon={Download} onClick={onDownload}>
              Download File
            </Button>
          )}
        </div>
      </div>

      {/* Sheet Tabs */}
      {sheetNames.length > 1 && (
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
          {sheetNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setActiveSheet(name);
                setSearchFilter('');
              }}
              className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                activeSheet === name
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-700'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>{name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Spreadsheet Table Grid */}
      <div className="flex-1 overflow-auto max-h-[560px] rounded-2xl border border-slate-700 bg-slate-950">
        <table className="w-full text-left text-xs border-collapse font-mono">
          <thead className="sticky top-0 bg-slate-900 text-slate-200 border-b border-slate-700 z-10 shadow-xs">
            <tr>
              <th className="p-2 border-r border-slate-800 text-center text-[10px] text-slate-500 font-normal w-12 bg-slate-950/60">
                #
              </th>
              {headerRow.map((col, idx) => (
                <th key={idx} className="p-2.5 border-r border-slate-800 font-bold text-emerald-400 whitespace-nowrap">
                  {col !== '' ? String(col) : `Col ${idx + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bodyRows.length === 0 ? (
              <tr>
                <td colSpan={Math.max(headerRow.length + 1, 1)} className="p-8 text-center text-slate-500 font-sans">
                  {searchFilter ? 'No matching rows found in this sheet.' : 'Empty sheet.'}
                </td>
              </tr>
            ) : (
              bodyRows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="border-b border-slate-900/80 hover:bg-slate-900/60 transition-colors text-slate-300"
                >
                  <td className="p-2 border-r border-slate-800/80 text-center text-[10px] text-slate-500 bg-slate-950/40 select-none">
                    {rIdx + 1}
                  </td>
                  {headerRow.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="p-2.5 border-r border-slate-800/80 last:border-r-0 whitespace-nowrap max-w-xs truncate"
                      title={String(row[cIdx] || '')}
                    >
                      {row[cIdx] !== undefined && row[cIdx] !== null ? String(row[cIdx]) : ''}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ExcelViewer;

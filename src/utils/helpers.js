// Helpers utility functions
import { cn, formatTimeAgo } from './cn';

export { cn, formatTimeAgo };



export function generateId(prefix = 'id') {

  return `${prefix}_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`;

}



export function truncateText(text, maxLength = 40) {

  if (!text) return '';

  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength)}...`;

}



export function sanitizeTaskType(rawType, description = '') {

  const KNOWN_TYPES = [

    'Project',

    'Training',

    'General Meeting',

    'Training Support',

    'Project Support',

    'Client Support',

    'Review & Testing',

    'Bug Fix',

    'Development',

    'Design',

    'QA / Testing',

    'Documentation',

  ];



  const sType = String(rawType || '').trim();

  const sDesc = String(description || '').trim();



  if (sType.toLowerCase() === 'thanu') {

    return 'Project';

  }



  for (const kt of KNOWN_TYPES) {

    if (sType.toLowerCase() === kt.toLowerCase()) {

      return kt;

    }

  }



  const text = `${sType} ${sDesc}`.toLowerCase();

  if (text.includes('meeting') || text.includes('sync') || text.includes('standup') || text.includes('sprint plan') || text.includes('discussion') || text.includes('call')) {

    return 'General Meeting';

  }

  if (text.includes('review') || text.includes('testing') || text.includes('qa') || text.includes('test')) {

    return 'Review & Testing';

  }

  if (text.includes('training support')) {

    return 'Training Support';

  }

  if (text.includes('project support')) {

    return 'Project Support';

  }

  if (text.includes('client support')) {

    return 'Client Support';

  }

  if (text.includes('training')) {

    return 'Training';

  }

  if (text.includes('bug') || text.includes('fix') || text.includes('issue')) {

    return 'Review & Testing';

  }



  return 'Project';

}



export async function downloadExcel(data, filename = 'export.xlsx', sheetName = 'Sheet1') {

  if (!data || !data.length) return;

  const XLSX = await import('xlsx');

  const keys = Object.keys(data[0] || {});

  const nowStr = new Date().toLocaleDateString([], {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric', year: 'numeric' });

  const letterhead = [

    ['MP-X GLOBAL SOLUTIONS PRIVATE LIMITED'],

    ['2nd Floor, Narasima Complex, 1544/10, Kottaiyakam Street, Theni \u2013 625 531, Tamil Nadu, India'],

    ['GSTN: 33FDGPB4794C1ZR'],

    ['Website: www.mp-xglobalsolutions.com | Email: info@mp-xglobalsolutions.com'],

    [],

    [`REPORT: ${sheetName.toUpperCase()}`],

    [`Exported On: ${nowStr} | System Verified`],

    [],

  ];

  const dataRows = data.map((row) => keys.map((k) => (row[k] !== undefined && row[k] !== null ? row[k] : '')));

  const aoa = [...letterhead, keys, ...dataRows];

  const ws = XLSX.utils.aoa_to_sheet(aoa);



  const colWidths = keys.map((k) => {

    let maxLen = k.length;

    data.forEach((row) => {

      const val = row[k] !== undefined && row[k] !== null ? String(row[k]) : '';

      if (val.length > maxLen) maxLen = val.length;

    });

    return { wch: Math.min(Math.max(maxLen + 3, 14), 50) };

  });

  ws['!cols'] = colWidths;



  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(wb, ws, sheetName);



  const safeFilename = filename.endsWith('.xlsx') ? filename : filename.replace(/\.[^/.]+$/, "") + '.xlsx';

  XLSX.writeFile(wb, safeFilename);

}



export async function downloadAoaExcel(aoaData, filename = 'report.xlsx', sheetName = 'Report') {

  if (!aoaData || !aoaData.length) return;

  const XLSX = await import('xlsx');

  const nowStr = new Date().toLocaleDateString([], {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric', year: 'numeric' });

  const letterhead = [

    ['MP-X GLOBAL SOLUTIONS PRIVATE LIMITED'],

    ['2nd Floor, Narasima Complex, 1544/10, Kottaiyakam Street, Theni \u2013 625 531, Tamil Nadu, India'],

    ['GSTN: 33FDGPB4794C1ZR'],

    ['Website: www.mp-xglobalsolutions.com | Email: info@mp-xglobalsolutions.com'],

    [],

    [`REPORT: ${sheetName.toUpperCase()}`],

    [`Exported On: ${nowStr} | System Verified`],

    [],

  ];

  const allRows = [...letterhead, ...aoaData];

  const ws = XLSX.utils.aoa_to_sheet(allRows);

  const colWidths = [];

  aoaData.forEach((row) => {

    if (Array.isArray(row)) {

      row.forEach((cell, idx) => {

        const len = cell !== undefined && cell !== null ? String(cell).length : 0;

        colWidths[idx] = Math.max(colWidths[idx] || 15, Math.min(len + 3, 45));

      });

    }

  });

  ws['!cols'] = colWidths.map((w) => ({ wch: Math.max(w, 15) }));



  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(wb, ws, sheetName);



  const safeFilename = filename.endsWith('.xlsx') ? filename : filename.replace(/\.[^/.]+$/, "") + '.xlsx';

  XLSX.writeFile(wb, safeFilename);

}



export const getLogoPngBase64 = async () => {

  if (typeof document === 'undefined') return null;

  try {

    const canvas = document.createElement('canvas');

    canvas.width = 240;

    canvas.height = 300;

    const ctx = canvas.getContext('2d');

    if (!ctx) return null;



    // 1. Cyan Accent Dot

    ctx.fillStyle = '#00AEEF';

    ctx.beginPath();

    ctx.arc(108, 40, 22, 0, Math.PI * 2);

    ctx.fill();



    // 2. MP-X Modern Arch Emblem (Exact vector curves matching logo.svg)

    ctx.fillStyle = '#0B2562';

    if (typeof Path2D !== 'undefined') {

      const arch = new Path2D(

        'M 68 220 L 68 54 C 68 46, 75 42, 84 46 C 96 52, 126 78, 150 78 C 172 78, 192 56, 198 50 C 204 45, 210 49, 210 56 L 210 178 L 194 178 L 194 68 C 186 75, 168 96, 148 96 C 122 96, 92 68, 84 64 L 84 220 Z'

      );

      ctx.fill(arch);



      // 3. mp-x Typography

      const mPath = new Path2D(

        'M 44 246 L 44 278 L 52 278 L 52 258 C 52 252 56 248 62 248 C 67 248 70 252 70 258 L 70 278 L 78 278 L 78 258 C 78 252 82 248 88 248 C 93 248 96 252 96 258 L 96 278 L 104 278 L 104 256 C 104 247 98 242 90 242 C 84 242 80 245 76 250 C 73 245 68 242 62 242 C 56 242 52 245 49 250 L 49 244 L 44 244 Z'

      );

      ctx.fill(mPath);



      const pPath = new Path2D(

        'M 112 244 L 112 292 L 120 292 L 120 276 C 123 278 127 280 132 280 C 143 280 151 271 151 261 C 151 251 143 242 132 242 C 127 242 123 244 120 246 L 120 244 L 112 244 Z M 131 249 C 138 249 143 254 143 261 C 143 268 138 273 131 273 C 125 273 120 268 120 261 C 120 254 125 249 131 249 Z'

      );

      ctx.fill(pPath);



      ctx.beginPath();

      if (ctx.roundRect) {

        ctx.roundRect(157, 258, 14, 6, [2]);

      } else {

        ctx.rect(157, 258, 14, 6);

      }

      ctx.fill();



      const xPath = new Path2D(

        'M 177 244 L 187 260 L 177 278 L 186 278 L 192 267 L 198 278 L 207 278 L 197 260 L 207 244 L 198 244 L 192 254 L 186 244 Z'

      );

      ctx.fill(xPath);

    } else {

      ctx.beginPath();

      ctx.moveTo(68, 220);

      ctx.lineTo(68, 54);

      ctx.bezierCurveTo(68, 46, 75, 42, 84, 46);

      ctx.bezierCurveTo(96, 52, 126, 78, 150, 78);

      ctx.bezierCurveTo(172, 78, 192, 56, 198, 50);

      ctx.bezierCurveTo(204, 45, 210, 49, 210, 56);

      ctx.lineTo(210, 178);

      ctx.lineTo(194, 178);

      ctx.lineTo(194, 68);

      ctx.bezierCurveTo(186, 75, 168, 96, 148, 96);

      ctx.bezierCurveTo(122, 96, 92, 68, 84, 64);

      ctx.lineTo(84, 220);

      ctx.closePath();

      ctx.fill();



      ctx.font = 'bold 36px "Segoe UI", Arial, sans-serif';

      ctx.fillText('mp-x', 74, 276);

    }



    const dataUrl = canvas.toDataURL('image/png');

    return dataUrl.replace(/^data:image\/png;base64,/, '');

  } catch (err) {

    console.warn('Error generating logo PNG:', err);

    return null;

  }

};



export async function downloadSprintPlanExcel(param1, param2, param3) {

  let sprintGroups = null;

  let kpiMetrics = null;

  let analyticsAoaData = null;

  let filename = 'Sprint Plan Report.xlsx';

  let tasksData = null;



  if (param1 && typeof param1 === 'object' && !Array.isArray(param1) && (param1.sprintGroups || param1.kpiMetrics)) {

    sprintGroups = param1.sprintGroups || [];

    kpiMetrics = param1.kpiMetrics || null;

    analyticsAoaData = param1.analyticsAoa || [];

    filename = param1.filename || filename;

  } else {

    tasksData = param1 || [];

    analyticsAoaData = param2 || [];

    filename = param3 || filename;

  }



  const ExcelJS = (await import('exceljs')).default || (await import('exceljs'));

  const wb = new ExcelJS.Workbook();

  wb.creator = 'MP-X Global Solutions';

  wb.created = new Date();

  const logoBase64 = await getLogoPngBase64().catch(() => null);



  const formatDMY = (dateStr) => {

    if (!dateStr) return '';

    const clean = String(dateStr).slice(0, 10);

    const parts = clean.split('-');

    if (parts.length === 3 && parts[0].length === 4) {

      return `${parts[2]}-${parts[1]}-${parts[0]}`;

    }

    const d = new Date(clean);

    if (!isNaN(d.getTime())) {

      const dd = String(d.getDate()).padStart(2, '0');

      const mm = String(d.getMonth() + 1).padStart(2, '0');

      const yyyy = d.getFullYear();

      return `${dd}-${mm}-${yyyy}`;

    }

    return clean;

  };



  if (sprintGroups && sprintGroups.length > 0) {

    const usedTabNames = new Set();



    for (const group of sprintGroups) {

      const firstTask = (group.tasks && group.tasks[0]) || {};

      const startDateStr = group.sprintStartDate || firstTask.sprintStartDate || firstTask.sprint_start_date || '';

      const rawDur = group.sprintName || firstTask.sprint || firstTask.sprint_duration || '2 Weeks';

      const durationStr = String(rawDur).replace(/[\(\)]/g, '').trim() || '2 Weeks';

      let closingDateStr = group.sprintClosingDate || firstTask.sprintClosingDate || firstTask.sprint_closing_date || '';

      if (!closingDateStr || (startDateStr && String(closingDateStr).slice(0, 10) <= String(startDateStr).slice(0, 10))) {

        closingDateStr = calculateClosingFriday(startDateStr, durationStr);

      }



      const formatDMYShort = (dateStr) => {

        if (!dateStr) return '';

        const clean = String(dateStr).slice(0, 10);

        const parts = clean.split('-');

        if (parts.length === 3 && parts[0].length === 4) {

          return `${parts[2]}-${parts[1]}-${parts[0].slice(2)}`;

        }

        const d = new Date(clean);

        if (!isNaN(d.getTime())) {

          const dd = String(d.getDate()).padStart(2, '0');

          const mm = String(d.getMonth() + 1).padStart(2, '0');

          const yy = String(d.getFullYear()).slice(2);

          return `${dd}-${mm}-${yy}`;

        }

        return clean;

      };



      const startShort = formatDMYShort(startDateStr);

      const endShort = formatDMYShort(closingDateStr);



      // Sheet name format: (start date - closing date) duration (within Excel's 31-character limit)

      let rawSheetName = startShort && endShort

        ? `(${startShort} - ${endShort}) ${durationStr}`

        : `${durationStr}`;



      // Sanitize forbidden characters for Excel: \ / ? * : [ ] and truncate to 31 chars

      let cleanSheetName = rawSheetName.replace(/[\\/?*:[\]]/g, '').trim().slice(0, 31);

      if (!cleanSheetName) cleanSheetName = 'Sprint';



      // Ensure unique sheet name within 31 characters across the workbook

      let finalSheetName = cleanSheetName;

      let counter = 2;

      while (usedTabNames.has(finalSheetName)) {

        const suffix = ` (${counter})`;

        finalSheetName = `${cleanSheetName.slice(0, 31 - suffix.length)}${suffix}`;

        counter++;

      }

      usedTabNames.add(finalSheetName);



      const ws = wb.addWorksheet(finalSheetName, {

        views: [{ state: 'normal', showGridLines: true }],

        pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1 },

      });

      ws.views = [{ state: 'normal', showGridLines: true }];



      // 12 Columns width setup

      ws.columns = [

        { width: 28 }, // A: EMPLOYEE

        { width: 20 }, // B: TASK TYPE

        { width: 38 }, // C: DESCRIPTION [SPECIFIC TOPIC]

        { width: 14 }, // D: PRIORITY

        { width: 14 }, // E: CAPACITY

        { width: 16 }, // F: LEAVES

        { width: 18 }, // G: PLAN HRS

        { width: 14 }, // H: EST. HRS

        { width: 20 }, // I: ACTUAL HOURS / KPI: Completed Tasks & Total Actual Hours

        { width: 14 }, // J: STATUS / KPI: Completed Tasks Count & Actual Hours Value

        { width: 20 }, // K: BUGS / KPI: Delayed Tasks & Team Efficiency %

        { width: 26 }, // L: REMARKS / KPI: Delayed Count & Efficiency Value

      ];



      // Embed MP-X Logo Image (Exact official vector emblem matching logo.svg)

      try {

        if (logoBase64) {

          const imageId = wb.addImage({

            base64: logoBase64,

            extension: 'png',

          });

          ws.addImage(imageId, {

            tl: { col: 0.15, row: 0.1 },

            ext: { width: 44, height: 55 },

          });

        }

      } catch {

        // Continue safely

      }



      // Unify logo emblem area (rows 1-2)

      ws.mergeCells('A1:A2');



      // Set row heights for header - logo on left, title in columns B-H, KPI matrix in columns I-L

      ws.getRow(1).height = 26;

      ws.getRow(2).height = 24;

      ws.getRow(3).height = 12; // spacer row separating header from table



      // Office Name & Tagline matching branding in columns B to H

      ws.getCell('B1').value = 'MP-X | Connect';

      ws.getCell('B1').font = { name: 'Segoe UI', size: 15, bold: true, color: { argb: 'FF0B2562' } };

      ws.getCell('B1').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      ws.mergeCells('B1:H1');



      const startDMYFull = formatDMY(startDateStr);

      const endDMYFull = formatDMY(closingDateStr);

      ws.getCell('B2').value = (startDMYFull && endDMYFull)

        ? `${durationStr} (${startDMYFull} - ${endDMYFull})`

        : '';

      ws.getCell('B2').font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FF00AEEF' } };

      ws.getCell('B2').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      ws.mergeCells('B2:H2');



      // KPI Summary Matrix (Completed Tasks, Delayed Tasks, Total Actual Hours, Team Efficiency %) in Columns I-L

      const groupTasks = group.tasks || [];

      const groupCompleted = groupTasks.filter((t) => {

        const st = String(t.status || t.task_status || t.columnId || t.column_id || t.stage || '').toLowerCase().trim();

        return st === 'done' || st === 'completed' || st === 'delivered';

      }).length;

      const groupDelayed = groupTasks.filter((t) => {

        const st = String(t.status || t.task_status || t.columnId || t.column_id || t.stage || '').toLowerCase().trim();

        return st !== 'done' && st !== 'completed' && st !== 'delivered';

      }).length;

      const groupActualHours = groupTasks.reduce((acc, curr) => acc + (Number(curr.actualHours || curr.actual_hours) || 0), 0);

      const groupEfficiency = groupTasks.length > 0 ? Math.round((groupCompleted / groupTasks.length) * 100) : 100;



      const effCompleted = (kpiMetrics && sprintGroups.length === 1 && kpiMetrics.completedTasks !== undefined) ? kpiMetrics.completedTasks : groupCompleted;

      const effDelayed = (kpiMetrics && sprintGroups.length === 1 && kpiMetrics.delayedTasks !== undefined) ? kpiMetrics.delayedTasks : groupDelayed;

      const effActualHours = (kpiMetrics && sprintGroups.length === 1 && kpiMetrics.totalActualHours !== undefined) ? `${kpiMetrics.totalActualHours} hrs` : `${groupActualHours} hrs`;

      const effEfficiency = (kpiMetrics && sprintGroups.length === 1 && kpiMetrics.efficiencyPercent !== undefined) ? `${kpiMetrics.efficiencyPercent}%` : `${groupEfficiency}%`;



      const kpiBorder = {

        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },

        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },

        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },

        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },

      };



      // Row 1: Completed Tasks | Delayed Tasks

      const cellI1 = ws.getCell('I1');

      cellI1.value = 'Completed Tasks';

      cellI1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

      cellI1.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: 'FF334155' } };

      cellI1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      cellI1.border = kpiBorder;



      const cellJ1 = ws.getCell('J1');

      cellJ1.value = effCompleted;

      cellJ1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

      cellJ1.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF0F172A' } };

      cellJ1.alignment = { vertical: 'middle', horizontal: 'center' };

      cellJ1.border = kpiBorder;



      const cellK1 = ws.getCell('K1');

      cellK1.value = 'Delayed Tasks';

      cellK1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

      cellK1.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: 'FF334155' } };

      cellK1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      cellK1.border = kpiBorder;



      const cellL1 = ws.getCell('L1');

      cellL1.value = effDelayed;

      cellL1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

      cellL1.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF0F172A' } };

      cellL1.alignment = { vertical: 'middle', horizontal: 'center' };

      cellL1.border = kpiBorder;



      // Row 2: Total Actual Hours | Team Efficiency %

      const cellI2 = ws.getCell('I2');

      cellI2.value = 'Total Actual Hours';

      cellI2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

      cellI2.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: 'FF334155' } };

      cellI2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      cellI2.border = kpiBorder;



      const cellJ2 = ws.getCell('J2');

      cellJ2.value = effActualHours;

      cellJ2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

      cellJ2.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FF0F172A' } };

      cellJ2.alignment = { vertical: 'middle', horizontal: 'center' };

      cellJ2.border = kpiBorder;



      const cellK2 = ws.getCell('K2');

      cellK2.value = 'Team Efficiency %';

      cellK2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

      cellK2.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: 'FF334155' } };

      cellK2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      cellK2.border = kpiBorder;



      const cellL2 = ws.getCell('L2');

      cellL2.value = effEfficiency;

      cellL2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };

      cellL2.font = { name: 'Segoe UI', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };

      cellL2.alignment = { vertical: 'middle', horizontal: 'center' };

      cellL2.border = {

        top: { style: 'thin', color: { argb: 'FF064E3B' } },

        left: { style: 'thin', color: { argb: 'FF064E3B' } },

        bottom: { style: 'thin', color: { argb: 'FF064E3B' } },

        right: { style: 'thin', color: { argb: 'FF064E3B' } },

      };



      // Standard Excel table border

      const tableBorder = {

        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },

        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },

        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },

        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },

      };



      // Table Column Headers (Row 4)

      let currentRow = 4;

      const headerRow = ws.getRow(currentRow);

      headerRow.height = 24;

      const headers = [

        'EMPLOYEE', 'TASK TYPE', 'DESCRIPTION [SPECIFIC TOPIC]', 'PRIORITY',

        'CAPACITY', 'LEAVES', 'PLAN HRS', 'EST. HRS', 'ACTUAL HOURS',

        'STATUS', 'BUGS', 'REMARKS'

      ];

      headers.forEach((h, idx) => {

        const cell = headerRow.getCell(idx + 1);

        cell.value = h;

        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };

        cell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FF1E293B' } };

        cell.alignment = { vertical: 'middle', horizontal: (idx === 0 || idx === 2) ? 'left' : 'center', indent: (idx === 0 || idx === 2) ? 1 : 0 };

        cell.border = tableBorder;

      });



      currentRow++;



      // Tasks details: Number only on employee name (1. ...), and one employee shown only once

      let empIndex = 0;

      const employeesMap = group.employeesMap || {};

      Object.entries(employeesMap).forEach(([employeeName, empTasks]) => {

        if (!empTasks || empTasks.length === 0) return;

        empIndex++;

        const startRow = currentRow;



        const firstTask = empTasks[0] || {};

        const startDateStr = firstTask.sprintStartDate || firstTask.sprint_start_date || group.sprintStartDate;

        const durationStr = firstTask.sprint || firstTask.sprint_duration || group.sprintName || '2 Weeks';

        const closingDateStr = firstTask.sprintClosingDate || firstTask.sprint_closing_date || group.sprintClosingDate || calculateClosingFriday(startDateStr, durationStr);



        const defaultCap = getSprintCapacityHours(durationStr, startDateStr, closingDateStr);

        const sprintTotalCapacity = Number(firstTask.totalHours) || defaultCap;

        const leaveHrs = Number(firstTask.leaveHours) || (Array.isArray(firstTask.leaveDates) ? firstTask.leaveDates.length * 8 : 0);

        const sprintPlanningHours = Math.max(0, sprintTotalCapacity - leaveHrs);

        const totalGroupEstimatedHours = empTasks.reduce((sum, t) => sum + (Number(t.estimatedHours || t.estimated_hours) || 0), 0);



        const leaveFormatted = (Array.isArray(firstTask.leaveDates) && firstTask.leaveDates.length > 0)

          ? `${leaveHrs} hrs (${firstTask.leaveDates.map(d => formatLeaveDateShort(d).replace(/[()]/g, '')).join(', ')})`

          : `${leaveHrs} hrs`;



        const empCell = employeeName;



        empTasks.forEach((task, tIdx) => {

          const row = ws.getRow(currentRow);

          row.height = 24;



          const order = task.taskOrder !== undefined && task.taskOrder !== null

            ? task.taskOrder

            : (task.topicIndex !== undefined && task.topicIndex !== null ? task.topicIndex : (tIdx + 1));

          const desc = task.description || task.title || task.task_description || '';

          const topicStr = desc;



          const estHrs = Number(task.estimatedHours !== undefined ? task.estimatedHours : (task.estimated_hours || 0));

          const actVal = (task.actualHours !== undefined && task.actualHours !== null && String(task.actualHours).trim() !== '' && !isNaN(Number(task.actualHours)) && Number(task.actualHours) > 0)

            ? Number(task.actualHours)

            : ((task.actual_hours !== undefined && task.actual_hours !== null && String(task.actual_hours).trim() !== '' && !isNaN(Number(task.actual_hours)) && Number(task.actual_hours) > 0)

              ? Number(task.actual_hours)

              : null);

          const actStr = actVal !== null ? `${actVal} hrs` : '-';



          const isCompleted = task.status === 'Completed' || task.status === 'Delivered' || task.status === 'done';

          const statusStr = isCompleted ? 'Completed' : (task.status === 'In Progress' ? 'In Progress' : (task.status || '-'));



          const bugsStr = (task.bugs && String(task.bugs).trim() !== '' && String(task.bugs).trim() !== '-') ? task.bugs : '-';

          const remarksStr = (task.remarks && String(task.remarks).trim() !== '' && String(task.remarks).trim() !== '-' && String(task.remarks).trim().toLowerCase() !== 'added to sprint' && String(task.remarks).trim().toLowerCase() !== 'approved by reviewer upon moving to completed.') ? task.remarks : '-';



          const rowValues = [

            tIdx === 0 ? empCell : '',

            sanitizeTaskType(task.taskType || task.task_type, topicStr),

            topicStr,

            task.priority || 'Medium',

            tIdx === 0 ? sprintTotalCapacity : '',

            tIdx === 0 ? leaveFormatted : '',

            tIdx === 0 ? `${sprintPlanningHours} hrs\n(Est: ${totalGroupEstimatedHours} hrs)` : '',

            estHrs,

            actStr,

            statusStr,

            bugsStr,

            remarksStr,

          ];



          rowValues.forEach((val, idx) => {

            const cell = row.getCell(idx + 1);

            if (val !== '') {

              cell.value = val;

            }

            cell.border = tableBorder;

            cell.font = { name: 'Segoe UI', size: 9.5, color: { argb: 'FF0F172A' } };

            cell.alignment = {

              vertical: 'middle',

              horizontal: (idx === 0 || idx === 1 || idx === 2 || idx === 11) ? 'left' : 'center',

              indent: (idx === 0 || idx === 1 || idx === 2 || idx === 11) ? 1 : 0,

              wrapText: (idx === 0 || idx === 2 || idx === 6 || idx === 11),

            };



            // Status Badge Colors (Green: Completed, Red: In Progress)

            if (idx === 9) { // STATUS

              if (statusStr === 'Completed') {

                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };

                cell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FF166534' } };

              } else {

                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE4E6' } };

                cell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FF9F1239' } };

              }

            }



            // Priority Colors

            if (idx === 3) {

              if (val === 'High' || val === 'Urgent') {

                cell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FFE11D48' } };

              } else if (val === 'Medium') {

                cell.font = { name: 'Segoe UI', size: 9.5, bold: true, color: { argb: 'FFD97706' } };

              }

            }

          });



          currentRow++;

        });



        const endRow = currentRow - 1;

        if (endRow > startRow) {

          ws.mergeCells(`A${startRow}:A${endRow}`);

          ws.mergeCells(`E${startRow}:E${endRow}`);

          ws.mergeCells(`F${startRow}:F${endRow}`);

          ws.mergeCells(`G${startRow}:G${endRow}`);



          ws.getCell(`A${startRow}`).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true, indent: 1 };

          ws.getCell(`E${startRow}`).alignment = { vertical: 'middle', horizontal: 'center' };

          ws.getCell(`F${startRow}`).alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

          ws.getCell(`G${startRow}`).alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

        }

      });

    }



  } else if (tasksData && tasksData.length > 0) {

    const ws1 = wb.addWorksheet('Sprint Tasks Data');

    const keys = Object.keys(tasksData[0] || {});

    ws1.columns = keys.map((k) => ({ header: k, key: k, width: Math.max(k.length + 3, 14) }));

    tasksData.forEach((row) => ws1.addRow(row));

  }



  const safeFilename = filename.endsWith('.xlsx') ? filename : filename.replace(/\.[^/.]+$/, "") + '.xlsx';



  if (typeof window !== 'undefined') {

    const buffer = await wb.xlsx.writeBuffer();

    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    const url = window.URL.createObjectURL(blob);

    const anchor = document.createElement('a');

    anchor.href = url;

    anchor.download = safeFilename;

    document.body.appendChild(anchor);

    anchor.click();

    document.body.removeChild(anchor);

    window.URL.revokeObjectURL(url);

  }

}



export async function exportSprintLetterheadPDF({ sprintGroups, kpiMetrics, filename = 'Sprint Plan Report.pdf' }) {

  const { default: jsPDF } = await import('jspdf');

  const { default: autoTable } = await import('jspdf-autotable');

  const { applyMPXLetterhead, getLogoDataUrl } = await import('./exportProjectPDF');



  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' });

  let logoBase64 = null;

  try {

    logoBase64 = await getLogoPngBase64();

  } catch { }



  // Draw Header: Logo & Office Name + Tagline

  if (logoBase64) {

    try {

      doc.addImage(`data:image/png;base64,${logoBase64}`, 'PNG', 14, 8, 14, 17.5);

    } catch { }

  }

  doc.setFont('helvetica', 'bold');

  doc.setFontSize(14);

  doc.setTextColor(11, 37, 98); // #0B2562

  doc.text('MP-X | Connect', 32, 16);



  // 1. KPI Summary Matrix Table (matching Image 3)

  autoTable(doc, {

    startY: 28,

    margin: { left: 14, right: 14 },

    theme: 'plain',

    styles: { fontSize: 8.5, cellPadding: 2.5, font: 'helvetica' },

    body: [

      [

        { content: 'Completed Tasks', styles: { fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [30, 41, 59], lineWidth: 0.2, lineColor: [203, 213, 225] } },

        { content: String(kpiMetrics?.completedTasks ?? 0), styles: { fontStyle: 'bold', halign: 'center', fillColor: [255, 255, 255], textColor: [15, 23, 42], lineWidth: 0.2, lineColor: [203, 213, 225] } },

        { content: 'Delayed Tasks', styles: { fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [30, 41, 59], lineWidth: 0.2, lineColor: [203, 213, 225] } },

        { content: String(kpiMetrics?.delayedTasks ?? 0), styles: { fontStyle: 'bold', halign: 'center', fillColor: [255, 255, 255], textColor: [15, 23, 42], lineWidth: 0.2, lineColor: [203, 213, 225] } },

      ],

      [

        { content: 'Total Actual Hours', styles: { fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [30, 41, 59], lineWidth: 0.2, lineColor: [203, 213, 225] } },

        { content: `${kpiMetrics?.totalActualHours ?? 0} hrs`, styles: { fontStyle: 'bold', halign: 'center', fillColor: [255, 255, 255], textColor: [15, 23, 42], lineWidth: 0.2, lineColor: [203, 213, 225] } },

        { content: 'Team Efficiency %', styles: { fontStyle: 'bold', fillColor: [248, 250, 252], textColor: [30, 41, 59], lineWidth: 0.2, lineColor: [203, 213, 225] } },

        { content: `${kpiMetrics?.efficiencyPercent ?? 0}%`, styles: { fontStyle: 'bold', halign: 'center', fillColor: [9, 62, 56], textColor: [255, 255, 255], lineWidth: 0.2, lineColor: [9, 62, 56] } },

      ],

    ],

  });



  let currentY = doc.lastAutoTable.finalY + 6;



  // 2. Sprint Task Table starts directly as 1st line (no sprint banner row)

  let empIndex = 0;

  sprintGroups.forEach((group) => {



    const rows = [];

    const employeesMap = group.employeesMap || {};

    Object.entries(employeesMap).forEach(([employeeName, empTasks]) => {

      if (!empTasks || empTasks.length === 0) return;

      empIndex++;

      const numTasks = empTasks.length;

      const firstTask = empTasks[0] || {};

      const startDateStr = firstTask.sprintStartDate || firstTask.sprint_start_date || group.sprintStartDate;

      const durationStr = firstTask.sprint || firstTask.sprint_duration || group.sprintName || '2 Weeks';

      const closingDateStr = firstTask.sprintClosingDate || firstTask.sprint_closing_date || group.sprintClosingDate || calculateClosingFriday(startDateStr, durationStr);



      const defaultCap = getSprintCapacityHours(durationStr, startDateStr, closingDateStr);

      const sprintTotalCapacity = Number(firstTask.totalHours) || defaultCap;

      const leaveHrs = Number(firstTask.leaveHours) || (Array.isArray(firstTask.leaveDates) ? firstTask.leaveDates.length * 8 : 0);

      const sprintPlanningHours = Math.max(0, sprintTotalCapacity - leaveHrs);

      const totalGroupEstimatedHours = empTasks.reduce((sum, t) => sum + (Number(t.estimatedHours || t.estimated_hours) || 0), 0);



      const leaveFormatted = (Array.isArray(firstTask.leaveDates) && firstTask.leaveDates.length > 0)

        ? `${leaveHrs} hrs (${firstTask.leaveDates.map(formatDateAndDay).join(', ')})`

        : `${leaveHrs} hrs`;



      const roleStr = firstTask.roleName || firstTask.role_name || 'Staff Member';



      empTasks.forEach((task, tIdx) => {

        const isFirst = tIdx === 0;

        const order = task.taskOrder !== undefined && task.taskOrder !== null

          ? task.taskOrder

          : (task.topicIndex !== undefined && task.topicIndex !== null ? task.topicIndex : (tIdx + 1));

        const desc = task.description || task.title || task.task_description || '';

        const topicStr = `Task ${order}: ${desc}`;



        const estHrs = Number(task.estimatedHours !== undefined ? task.estimatedHours : (task.estimated_hours || 0));

        const actVal = (task.actualHours !== undefined && task.actualHours !== null && String(task.actualHours).trim() !== '' && !isNaN(Number(task.actualHours)) && Number(task.actualHours) > 0)

          ? Number(task.actualHours)

          : ((task.actual_hours !== undefined && task.actual_hours !== null && String(task.actual_hours).trim() !== '' && !isNaN(Number(task.actual_hours)) && Number(task.actual_hours) > 0)

            ? Number(task.actual_hours)

            : null);

        const actStr = actVal !== null ? `${actVal} hrs` : '-';



        const isCompleted = task.status === 'Completed' || task.status === 'Delivered' || task.status === 'done';

        const statusStr = isCompleted ? 'Completed' : (task.status === 'In Progress' ? 'In Progress' : (task.status || '-'));



        const bugsStr = (task.bugs && String(task.bugs).trim() !== '' && String(task.bugs).trim() !== '-') ? task.bugs : '-';

        const remarksStr = (task.remarks && String(task.remarks).trim() !== '' && String(task.remarks).trim() !== '-' && String(task.remarks).trim().toLowerCase() !== 'added to sprint' && String(task.remarks).trim().toLowerCase() !== 'approved by reviewer upon moving to completed.') ? task.remarks : '-';



        const rowData = [];

        if (isFirst) {

          rowData.push({

            content: employeeName,

            rowSpan: numTasks,

            styles: { valign: 'middle' },

          });

        }

        rowData.push(sanitizeTaskType(task.taskType || task.task_type, topicStr));

        rowData.push(topicStr);

        rowData.push(task.priority || 'Medium');

        if (isFirst) {

          rowData.push({

            content: String(sprintTotalCapacity),

            rowSpan: numTasks,

            styles: { valign: 'middle', halign: 'center' },

          });

          rowData.push({

            content: leaveFormatted,

            rowSpan: numTasks,

            styles: { valign: 'middle', halign: 'center' },

          });

          rowData.push({

            content: `${sprintPlanningHours} hrs\n(Est: ${totalGroupEstimatedHours} hrs)`,

            rowSpan: numTasks,

            styles: { valign: 'middle', halign: 'center' },

          });

        }

        rowData.push(String(estHrs));

        rowData.push(actStr);

        rowData.push(statusStr);

        rowData.push(bugsStr);

        rowData.push(remarksStr);



        rows.push(rowData);

      });

    });



    autoTable(doc, {

      startY: currentY,

      margin: { left: 14, right: 14 },

      head: [['EMPLOYEE', 'TASK TYPE', 'DESCRIPTION [TOPIC]', 'PRIORITY', 'CAPACITY', 'LEAVES', 'PLAN HRS', 'EST.', 'ACTUAL', 'STATUS', 'BUGS', 'REMARKS']],

      body: rows,

      theme: 'grid',

      styles: { fontSize: 7, cellPadding: 1.8, font: 'helvetica', lineColor: [226, 232, 240], lineWidth: 0.1 },

      headStyles: { fillColor: [226, 232, 240], textColor: [30, 41, 59], fontStyle: 'bold' },

      didParseCell: (data) => {

        if (data.section === 'body' && data.column.index === 9) {

          if (data.cell.raw === 'Completed') {

            data.cell.styles.fillColor = [220, 252, 231];

            data.cell.styles.textColor = [22, 101, 52];

            data.cell.styles.fontStyle = 'bold';

          } else {

            data.cell.styles.fillColor = [255, 228, 230];

            data.cell.styles.textColor = [159, 18, 57];

            data.cell.styles.fontStyle = 'bold';

          }

        }

      },

    });



    currentY = doc.lastAutoTable.finalY + 8;

  });



  const safeFilename = filename.endsWith('.pdf') ? filename : filename.replace(/\.[^/.]+$/, "") + '.pdf';

  doc.save(safeFilename);

}



export function downloadCSV(data, filename = 'export.xlsx') {

  // Gracefully generate native Excel .xlsx file

  downloadExcel(data, filename);

}



export async function downloadLetterpadExcel({

  title = 'EMPLOYEE DIRECTORY & WORKFORCE ROSTER',

  data = [],

  filename = 'mpx-workforce-directory.xlsx',

  sheetName = 'Workforce Directory',

}) {

  if (!data || !data.length) return;

  const XLSX = await import('xlsx');



  const headers = Object.keys(data[0]);

  const numCols = Math.max(headers.length, 6);



  // Array of arrays format matching MP-X official letterhead

  const aoa = [

    // Row 1: Company Header (left) & Website (right)

    ['MP-X GLOBAL SOLUTIONS PRIVATE LIMITED,', '', '', '', '', 'www.mp-xglobalsolutions.com'],

    // Row 2: Address line 1 (left) & Email (right)

    ['2nd floor, Narasima complex, 1544/10,', '', '', '', '', 'Info@mp-xglobalsolutions.com'],

    // Row 3: Address line 2 (left)

    ['Kottaikalam street, Theni-625 531, Tamil Nadu-India', '', '', '', '', ''],

    // Row 4: GSTN Number (left)

    ['GSTN number: 33FDGPB4794C1ZR', '', '', '', '', ''],

    // Row 5: Empty space

    [],

    // Row 6: Report Title

    [title],

    // Row 7: Report Metadata

    [`Generated Date: ${new Date().toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',year: 'numeric', month: 'short', day: 'numeric' })}  |  Total Workforce: ${data.length} Employees`],

    // Row 8: Empty space

    [],

    // Row 9: Table Header Row

    headers,

  ];



  // Data rows

  data.forEach((row) => {

    aoa.push(headers.map((h) => (row[h] !== undefined && row[h] !== null ? row[h] : '')));

  });



  // Footer rows

  aoa.push([]);

  aoa.push([

    'www.mp-xglobalsolutions.com',

    '',

    '',

    'Confidential - MP-X Global Solutions Pvt Ltd',

    '',

    'Info@mp-xglobalsolutions.com',

  ]);



  const ws = XLSX.utils.aoa_to_sheet(aoa);



  // Merge cells for letter pad header and footer

  ws['!merges'] = [

    // Company Name A1:E1

    { s: { r: 0, c: 0 }, e: { r: 0, c: Math.min(4, numCols - 2) } },

    // Website F1:end

    { s: { r: 0, c: Math.max(5, numCols - 1) }, e: { r: 0, c: numCols - 1 } },

    // Address 1 A2:E2

    { s: { r: 1, c: 0 }, e: { r: 1, c: Math.min(4, numCols - 2) } },

    // Email F2:end

    { s: { r: 1, c: Math.max(5, numCols - 1) }, e: { r: 1, c: numCols - 1 } },

    // Address 2 A3:E3

    { s: { r: 2, c: 0 }, e: { r: 2, c: Math.min(4, numCols - 2) } },

    // GSTN A4:E4

    { s: { r: 3, c: 0 }, e: { r: 3, c: Math.min(4, numCols - 2) } },

    // Report Title A6:end

    { s: { r: 5, c: 0 }, e: { r: 5, c: numCols - 1 } },

    // Metadata A7:end

    { s: { r: 6, c: 0 }, e: { r: 6, c: numCols - 1 } },

    // Footer Left A(last):C(last)

    { s: { r: aoa.length - 1, c: 0 }, e: { r: aoa.length - 1, c: 2 } },

    // Footer Center D(last):E(last)

    { s: { r: aoa.length - 1, c: 3 }, e: { r: aoa.length - 1, c: 4 } },

    // Footer Right F(last):end

    { s: { r: aoa.length - 1, c: 5 }, e: { r: aoa.length - 1, c: numCols - 1 } },

  ];



  // Auto column widths

  ws['!cols'] = headers.map((k) => {

    let maxLen = k.length;

    data.forEach((row) => {

      const val = row[k] !== undefined && row[k] !== null ? String(row[k]) : '';

      if (val.length > maxLen) maxLen = val.length;

    });

    return { wch: Math.min(Math.max(maxLen + 4, 16), 40) };

  });



  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(wb, ws, sheetName);



  const safeFilename = filename.endsWith('.xlsx') ? filename : filename.replace(/\.[^/.]+$/, '') + '.xlsx';

  XLSX.writeFile(wb, safeFilename);

}



export function isDesignatedProjectLead(project, user) {

  if (!project || !user) return false;



  const userRole = (user.role || '').toUpperCase();

  if (['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole)) return false;



  const leadName = String(project.lead || project.project_lead || '').toLowerCase().trim();

  const managerName = String(project.manager || project.project_manager || project.projectManager || '').toLowerCase().trim();



  const checkSingleTarget = (targetName) => {

    if (!targetName || targetName === 'unassigned' || targetName === 'none') return false;



    const uName = String(user.name || user.full_name || user.fullName || '').toLowerCase().trim();

    const uEmail = String(user.email || user.corporate_email || user.loginEmail || '').toLowerCase().trim();

    const uLogin = String(user.username || user.loginEmail || '').toLowerCase().trim();

    const uId = String(user.id || user.empId || user.employee_id || '').toLowerCase().trim();



    if (uName && (targetName === uName || targetName.includes(uName) || uName.includes(targetName))) return true;



    if (uEmail) {

      const emailPrefix = uEmail.split('@')[0];

      if (targetName === uEmail || targetName.includes(uEmail) || uEmail.includes(targetName) || targetName.includes(emailPrefix) || emailPrefix.includes(targetName)) {

        return true;

      }

    }



    if (uLogin) {

      const loginPrefix = uLogin.split('@')[0];

      if (targetName === uLogin || targetName.includes(uLogin) || uLogin.includes(targetName) || targetName.includes(loginPrefix) || loginPrefix.includes(targetName)) {

        return true;

      }

    }



    if (uId && (targetName === uId || targetName.includes(uId) || uId.includes(targetName))) return true;



    const rawStrings = [uName, uEmail, uLogin].filter(Boolean);

    const userTokens = rawStrings

      .flatMap((s) => s.split(/[^a-z0-9]+/))

      .filter((t) => t.length >= 3 && !['com', 'org', 'net', 'admin', 'user', 'emp', 'mp-xglobal', 'xglobalsolutions', 'solutions'].includes(t));



    const targetTokens = targetName.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);



    for (const uTok of userTokens) {

      for (const tTok of targetTokens) {

        if (uTok === tTok || uTok.includes(tTok) || tTok.includes(uTok)) return true;

      }

    }



    return false;

  };



  return checkSingleTarget(leadName) || checkSingleTarget(managerName);

}



export function isProjectTeamMember(project, user) {

  if (!project || !user) return false;

  if (isDesignatedProjectLead(project, user)) return true;



  const uName = String(user.name || '').toLowerCase().trim();

  const uEmail = String(user.email || '').toLowerCase().trim();

  const uLogin = String(user.loginEmail || '').toLowerCase().trim();



  const matchStr = (str) => {

    if (!str) return false;

    const s = String(str).toLowerCase().trim();

    if (uName && (s.includes(uName) || uName.includes(s))) return true;

    if (uEmail && s.includes(uEmail)) return true;

    if (uLogin && s.includes(uLogin)) return true;

    return false;

  };



  const assignedTeam = Array.isArray(project.team)

    ? project.team

    : String(project.teamMembers || project.team_members || '').split(',').map((n) => ({ name: n.trim() }));



  return assignedTeam.some((m) =>

    typeof m === 'string' ? matchStr(m) : matchStr(m?.name) || matchStr(m?.email)

  );

}



export function canUserCommentOnProject(project, user) {

  if (!user) return false;

  const userRole = String(user.role || user.job_role || '').toUpperCase().trim();



  // 1. Admin & Super Admin always have full access

  if (['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole)) {

    return true;

  }



  // 2. Manager roles (Manager, Project Manager, Operations, Executive)

  if (['MANAGER', 'PROJECT_MANAGER', 'HR', 'LEADERSHIP', 'EXECUTIVE'].includes(userRole)) {

    return true;

  }



  // Check if user is the assigned Project Manager

  const managerName = String(project?.manager || project?.project_manager || project?.projectManager || '').toLowerCase().trim();

  const leadName = String(project?.lead || project?.project_lead || '').toLowerCase().trim();



  const uName = String(user.name || user.full_name || user.fullName || '').toLowerCase().trim();

  const uEmail = String(user.email || user.corporate_email || user.loginEmail || '').toLowerCase().trim();

  const uLogin = String(user.username || '').toLowerCase().trim();

  const uId = String(user.id || user.empId || user.employee_id || '').toLowerCase().trim();



  const isMatchingPerson = (target) => {

    if (!target || target === 'unassigned' || target === 'none') return false;

    const t = String(target).toLowerCase().trim();

    if (uName && (t === uName || t.includes(uName) || uName.includes(t))) return true;

    if (uEmail && (t === uEmail || t.includes(uEmail) || uEmail.includes(t))) return true;

    if (uLogin && (t === uLogin || t.includes(uLogin) || uLogin.includes(t))) return true;

    if (uId && (t === uId || t.includes(uId) || uId.includes(t))) return true;

    return false;

  };



  if (managerName && isMatchingPerson(managerName)) {

    return true;

  }



  // 3. Lead roles (TL, Team Lead, Lead) or designated Project Lead

  if (isDesignatedProjectLead(project, user)) {

    return true;

  }

  if (leadName && isMatchingPerson(leadName)) {

    return true;

  }

  if (['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD'].includes(userRole)) {

    return true;

  }

  // 4. Team members and assigned employees can comment
  if (isProjectTeamMember(project, user) || isUserAssignedToProject(project, user)) {
    return true;
  }

  return false;

}



export function canUserCommentOnKanbanTask(task, project, user) {

  if (!user) return false;

  const userRole = String(user.role || user.job_role || '').toUpperCase().trim();



  // Admin, Manager, Lead all have access

  if (['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'MANAGER', 'PROJECT_MANAGER', 'HR', 'LEADERSHIP', 'EXECUTIVE', 'TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD'].includes(userRole)) {

    return true;

  }



  // Assigned Project Lead or Manager

  if (project && (isDesignatedProjectLead(project, user) || canUserCommentOnProject(project, user))) {

    return true;

  }



  // All team members of the project have access to comment on Kanban board

  if (project && isProjectTeamMember(project, user)) {

    return true;

  }



  // Task assignee or reviewer

  const taskAssignee = String(task?.assignee || task?.employee || '').toLowerCase().trim();

  const taskReviewer = String(task?.reviewerName || task?.reviewer || '').toLowerCase().trim();

  const uName = String(user.name || user.full_name || '').toLowerCase().trim();

  const uEmail = String(user.email || '').toLowerCase().trim();

  if (taskAssignee && (taskAssignee.includes(uName) || uName.includes(taskAssignee) || (uEmail && taskAssignee.includes(uEmail)))) {

    return true;

  }

  if (taskReviewer && (taskReviewer.includes(uName) || uName.includes(taskReviewer) || (uEmail && taskReviewer.includes(uEmail)))) {

    return true;

  }



  return true;

}



export function isUserAssignedToProject(proj, user, userTasks = []) {

  if (!proj || !user) return false;



  const userRole = String(user.role || user.job_role || '').toUpperCase();

  if (['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'HR', 'HR_MANAGER', 'HR MANAGER', 'HR_EXECUTIVE', 'HR EXECUTIVE'].includes(userRole)) {

    return true;

  }



  const rawUserStrings = [

    user.name,

    user.full_name,

    user.fullName,

    user.username,

    user.email,

    user.corporate_email,

    user.loginEmail,

    user.id,

    user.empId,

    user.employee_id,

  ]

    .filter(Boolean)

    .map((s) => String(s).toLowerCase().trim());



  if (rawUserStrings.length === 0) return false;



  const ignoredWords = new Set([

    'unassigned',

    'none',

    'general',

    'n/a',

    'na',

    'system',

    'mpx',

    'com',

    'org',

    'net',

    'admin',

    'user',

    'emp',

    'mp-xglobal',

    'mp-xglo',

    'su',

  ]);



  const userWordTokens = new Set();

  rawUserStrings.forEach((str) => {

    const mainPart = str.split('@')[0];

    mainPart.split(/[^a-z0-9]+/).forEach((word) => {

      if (word.length >= 3 && !ignoredWords.has(word)) {

        userWordTokens.add(word);

      }

    });

  });



  const matchTarget = (target) => {

    if (!target) return false;



    let targetStr = '';

    if (typeof target === 'string') {

      targetStr = target.toLowerCase().trim();

    } else if (typeof target === 'object' && target !== null) {

      targetStr = String(

        target.name ||

        target.full_name ||

        target.fullName ||

        target.email ||

        target.corporate_email ||

        target.loginEmail ||

        target.id ||

        target.empId ||

        target.employee_id ||

        ''

      ).toLowerCase().trim();

    }



    if (!targetStr || ignoredWords.has(targetStr)) return false;



    // A. Direct string equality or clean substring inclusion

    for (const uStr of rawUserStrings) {

      if (ignoredWords.has(uStr)) continue;

      if (targetStr === uStr) return true;

      if (uStr.length >= 4 && targetStr.length >= 4) {

        if (targetStr.includes(uStr) || uStr.includes(targetStr)) return true;

      }

    }



    // B. Word-level token matching

    const targetWords = targetStr.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !ignoredWords.has(w));

    for (const tWord of targetWords) {

      for (const uTok of userWordTokens) {

        if (tWord === uTok) return true;

        if (tWord.length >= 4 && uTok.length >= 4) {

          if (tWord.includes(uTok) || uTok.includes(tWord)) return true;

        }

      }

    }



    return false;

  };



  // 1. Check Project Lead & Manager

  if (matchTarget(proj.lead || proj.project_lead)) return true;

  if (matchTarget(proj.manager || proj.project_manager || proj.projectManager)) return true;



  // 2. Check Project Reviewer

  if (matchTarget(proj.reviewerName || proj.reviewer || proj.reviewer_name)) return true;



  // 3. Check Team Array

  if (Array.isArray(proj.team)) {

    if (proj.team.some((member) => matchTarget(member))) return true;

  }



  // 4. Check Team Members (String, JSON array, or Array)

  const rawTeamMembers = proj.teamMembers || proj.team_members;

  if (rawTeamMembers) {

    if (typeof rawTeamMembers === 'string') {

      const trimmed = rawTeamMembers.trim();

      if (trimmed.startsWith('[')) {

        try {

          const parsed = JSON.parse(trimmed);

          if (Array.isArray(parsed) && parsed.some((member) => matchTarget(member))) {

            return true;

          }

        } catch (e) { }

      }

      const memberNames = trimmed.split(',');

      if (memberNames.some((mName) => matchTarget(mName.trim()))) {

        return true;

      }

    } else if (Array.isArray(rawTeamMembers)) {

      if (rawTeamMembers.some((member) => matchTarget(member))) {

        return true;

      }

    }

  }



  // 5. Check Assigned Tasks for this Specific Project

  if (userTasks && userTasks.length > 0) {

    const hasAssignedTask = userTasks.some((tsk) => {

      if (!tsk) return false;

      const isThisTaskForProj = isTaskForProject(tsk, proj, proj.id || proj.project_id || proj.rawId);

      if (!isThisTaskForProj) return false;



      return (

        matchTarget(

          tsk.assignee || tsk.employee || tsk.assigned_employee || tsk.assigned_to || tsk.user || tsk.assigneeName

        ) ||

        matchTarget(

          tsk.reviewerName || tsk.reviewer || tsk.reviewer_name || tsk.assigned_reviewer

        ) ||

        matchTarget(

          tsk.testerName || tsk.tester || tsk.tester_name || tsk.assigned_tester

        ) ||

        matchTarget(

          tsk.lead || tsk.projectLead || tsk.project_lead || tsk.manager || tsk.projectManager

        )

      );

    });



    if (hasAssignedTask) return true;

  }



  // 6. Check Historical Project Assignments (If project lead changed team members later, former team members still retain access to see their projects)

  try {

    const pIdClean = String(proj.rawId || proj.id || '').replace(/^prj-/i, '').trim().toLowerCase();

    const historyKey = `mpx_proj_history_${pIdClean}`;

    const savedHistory = localStorage.getItem(historyKey);

    if (savedHistory) {

      const historyList = JSON.parse(savedHistory);

      if (Array.isArray(historyList) && historyList.some((hMember) => matchTarget(hMember))) {

        return true;

      }

    }

  } catch (e) { }



  return false;

}



export function isProjectDeleted(projIdOrTitle) {
  if (!projIdOrTitle) return false;
  const target = String(projIdOrTitle).trim().toLowerCase();
  if (!target || target === 'null' || target === 'undefined' || target === '[object object]') return false;
  if (target === 'ttttt') return true;
  try {
    const deletedStr = localStorage.getItem('mpx_deleted_project_ids');
    if (!deletedStr) return false;
    const list = JSON.parse(deletedStr);
    if (!Array.isArray(list)) return false;
    const targetDigits = target.match(/\d+/)?.[0];
    return list.some((d) => {
      const cd = String(d).trim().toLowerCase();
      if (!cd || cd === 'null' || cd === 'undefined') return false;
      if (cd === target) return true;
      if (cd.length >= 3 && target.length >= 3 && (target === cd || target.includes(cd) || cd.includes(target))) return true;
      const cDigits = cd.match(/\d+/)?.[0];
      if (cDigits && targetDigits && cDigits === targetDigits && (cd.includes('prj') || target.includes('prj'))) {
        return true;
      }
      return false;
    });
  } catch {
    return false;
  }
}

export function getAllCachedProjectTasks() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  const allTasks = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && /^mpx_project_tasks_/i.test(key)) {
        const projKeyPart = key.replace(/^mpx_project_tasks_/i, '');
        if (isProjectDeleted(projKeyPart)) {
          localStorage.removeItem(key);
          continue;
        }
        const data = localStorage.getItem(key);
        if (data) {
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter((t) => !isTaskDeleted(t?.id, t) && !isProjectDeleted(t?.projectName) && !isProjectDeleted(t?.projectId) && !isProjectDeleted(t?.project_id));
            if (valid.length !== parsed.length) {
              localStorage.setItem(key, JSON.stringify(valid));
            }
            allTasks.push(...valid);
          }
        }
      }
    }
  } catch (e) { }
  return allTasks;
}

export function isTaskDeleted(taskId, taskObj = null) {
  if (!taskId && !taskObj) return false;
  const sId = taskId ? String(taskId).trim().toLowerCase() : '';
  const oId = taskObj?.id ? String(taskObj.id).trim().toLowerCase() : '';
  const oTaskId = taskObj?.task_id ? String(taskObj.task_id).trim().toLowerCase() : '';
  const oRawId = taskObj?.rawId ? String(taskObj.rawId).trim().toLowerCase() : '';

  try {
    const deletedStr = localStorage.getItem('mpx_deleted_task_ids');
    if (!deletedStr) return false;
    const deletedList = JSON.parse(deletedStr);
    if (!Array.isArray(deletedList)) return false;

    const idsToCheck = [sId, oId, oTaskId, oRawId].filter(Boolean);
    return deletedList.some((d) => {
      const cd = String(d).trim().toLowerCase();
      if (!cd || cd === 'null' || cd === 'undefined') return false;
      return idsToCheck.includes(cd);
    });
  } catch {
    return false;
  }
}

export function deduplicateTasks(tasksList) {
  if (!Array.isArray(tasksList)) return [];
  const seenIds = new Set();
  const seenSignatures = new Set();
  const result = [];

  for (const task of tasksList) {
    if (!task) continue;
    const id = task.id !== undefined && task.id !== null ? String(task.id).trim() : '';
    const taskId = task.task_id ? String(task.task_id).trim() : '';
    const rawId = task.rawId ? String(task.rawId).trim() : '';
    const isSprint = isSprintTask(task);

    // Ignore if explicitly deleted or belongs to a deleted project (sprint tasks never belong to projects)
    if (
      (id && isTaskDeleted(id)) ||
      (taskId && isTaskDeleted(taskId)) ||
      (rawId && isTaskDeleted(rawId)) ||
      isTaskDeleted(null, task) ||
      (!isSprint && (
        isProjectDeleted(task.projectName) ||
        isProjectDeleted(task.project_association) ||
        isProjectDeleted(task.projectId) ||
        isProjectDeleted(task.project_id)
      ))
    ) {
      continue;
    }

    // Check if ID was already seen
    const idMatch = (id && seenIds.has(id.toLowerCase())) ||
      (taskId && seenIds.has(taskId.toLowerCase())) ||
      (rawId && seenIds.has(rawId.toLowerCase()));

    // Signature based on content: title, project, sprint duration, assignee
    const title = String(task.title || task.task_title || '').trim().toLowerCase();
    const proj = String(task.projectName || task.project_association || task.projectId || task.project_id || '').trim().toLowerCase();
    const sprintDur = String(task.sprint_duration || task.sprint || '').trim().toLowerCase();
    const assignee = String(task.assignee || task.assigned_employee || task.employee || '').trim().toLowerCase();
    const signature = title ? `${title}::${proj}::${sprintDur}::${assignee}` : null;

    if (idMatch || (!isSprint && signature && seenSignatures.has(signature))) {
      continue;
    }

    if (id) seenIds.add(id.toLowerCase());
    if (taskId) seenIds.add(taskId.toLowerCase());
    if (rawId) seenIds.add(rawId.toLowerCase());
    if (signature) seenSignatures.add(signature);

    result.push(task);
  }

  return result;
}

export function isTaskForProject(task, activeProj, rawId) {
  if (!task || !activeProj) return false;
  const tId = task.id || task.task_id || task.rawId;
  if (tId && isTaskDeleted(tId, task)) return false;

  const validTitles = [
    activeProj?.title,
    activeProj?.project_title,
    activeProj?.name,
  ].filter(Boolean).map((s) => String(s).toLowerCase().trim());

  const validIds = [
    activeProj?.id,
    activeProj?.project_id,
    activeProj?.rawId,
    rawId,
  ].filter(Boolean).map((s) => String(s).toLowerCase().trim());

  // 1. Check task's explicit project name
  const tProjectName = String(
    task.projectName ||
    task.project_association ||
    task.project_name ||
    task.project_title ||
    task.project ||
    ''
  ).toLowerCase().trim();

  const isGenericProjectName = !tProjectName || ['general', 'none', 'n/a', 'null', 'undefined', 'sprint', 'sprint plan', 'all', 'all projects', ''].includes(tProjectName);

  if (!isGenericProjectName) {
    if (isProjectDeleted(tProjectName)) return false;

    // Check if the project title matches
    for (const pt of validTitles) {
      if (tProjectName === pt) return true;
      const tClean = tProjectName.replace(/[^a-z0-9]/g, '');
      const ptClean = pt.replace(/[^a-z0-9]/g, '');
      if (tClean && ptClean) {
        if (tClean === ptClean) return true;
        if (ptClean.length >= 4 && (tClean.includes(ptClean) || ptClean.includes(tClean))) return true;
      }
    }

    // Check if tProjectName is actually an ID format like PRJ-001
    const isIdLike = /^(?:mpx-)?(?:prj-)?\d+$/i.test(tProjectName);
    if (isIdLike) {
      const tDigits = tProjectName.replace(/[^0-9]/g, '').replace(/^0+/, '');
      for (const pid of validIds) {
        const pidDigits = pid.replace(/[^0-9]/g, '').replace(/^0+/, '');
        if (pidDigits && tDigits && pidDigits === tDigits) return true;
      }
    }

    // Explicit non-generic project name was provided but did NOT match this project
    return false;
  }

  // 2. Check task's explicit project ID
  const tProjectId = String(task.projectId || task.project_id || '').toLowerCase().trim();
  const isGenericProjectId = !tProjectId || ['general', 'none', 'n/a', 'null', 'undefined', '0', ''].includes(tProjectId);

  if (!isGenericProjectId) {
    if (isProjectDeleted(tProjectId)) return false;

    for (const pid of validIds) {
      if (tProjectId === pid) return true;
      const pidDigits = pid.replace(/[^0-9]/g, '').replace(/^0+/, '');
      const tDigits = tProjectId.replace(/[^0-9]/g, '').replace(/^0+/, '');
      if (pidDigits && tDigits && pidDigits === tDigits) return true;
    }
    return false;
  }

  // 3. Fallback only if project name and ID are generic: check task_id prefix (e.g. PRJ-002-TSK-01)
  const rawTaskId = String(task.task_id || task.id || '').toLowerCase().trim();
  const idPrefixMatch = rawTaskId.match(/^(?:mpx-)?prj-(\d+)/i);
  if (idPrefixMatch) {
    const taskProjDigits = idPrefixMatch[1].replace(/^0+/, '');
    for (const pid of validIds) {
      const pidDigits = pid.replace(/[^0-9]/g, '').replace(/^0+/, '');
      if (pidDigits && taskProjDigits && pidDigits === taskProjDigits) return true;
    }
  }

  return false;
}

export function getUserAssignedProjectContext(user, userProjects = [], allTasks = []) {
  if (!user) return null;

  const userRole = String(user.role || user.job_role || '').toUpperCase();
  const isAdminOrHR = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'HR', 'HR_MANAGER', 'HR MANAGER', 'HR_EXECUTIVE', 'HR EXECUTIVE'].includes(userRole);
  const isManagementOrLead = ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD', 'PROJECT_LEAD', 'MANAGER', 'PROJECT_MANAGER'].includes(userRole);

  if (isAdminOrHR || isManagementOrLead) {
    return {
      isAdminOrHR: true,
      userRole,
      isManagementOrLead,
      assignedProjectIds: null,
      assignedProjectNames: null,
      matchTarget: () => true,
    };
  }

  const rawUserStrings = [
    user.name,
    user.full_name,
    user.fullName,
    user.username,
    user.email,
    user.corporate_email,
    user.loginEmail,
    user.id,
    user.empId,
    user.employee_id,
  ]
    .filter(Boolean)
    .map((s) => String(s).toLowerCase().trim());

  const ignoredWords = new Set(['com', 'org', 'net', 'admin', 'user', 'emp', 'mp-xglobal', 'mp-xglo', 'solutions', 'null', 'undefined']);

  const matchTarget = (target) => {
    if (!target) return false;
    const tStr = String(target).toLowerCase().trim();
    if (!tStr || tStr === 'null' || tStr === 'undefined' || tStr === 'unassigned') return false;
    if (rawUserStrings.includes(tStr)) return true;

    const tClean = tStr.replace(/[^a-z0-9]/g, '');
    if (!tClean) return false;

    for (const uStr of rawUserStrings) {
      const uClean = uStr.replace(/[^a-z0-9]/g, '');
      if (tClean === uClean) return true;
      if (tClean.length >= 4 && uClean.length >= 4) {
        if (tClean.includes(uClean) || uClean.includes(tClean)) return true;
      }
    }
    return false;
  };

  const assignedProjectIds = new Set();
  const assignedProjectNames = new Set();

  for (const p of userProjects) {
    if (!p) continue;
    const isMember = isProjectTeamMember(p, user);
    const pLead = String(p.lead || p.project_lead || '').toLowerCase().trim();
    const pMgr = String(p.manager || p.project_manager || '').toLowerCase().trim();
    const isLeadOrManager = matchTarget(pLead) || matchTarget(pMgr);

    if (isMember || isLeadOrManager) {
      if (p.id) assignedProjectIds.add(String(p.id).toLowerCase().trim());
      if (p.project_id) assignedProjectIds.add(String(p.project_id).toLowerCase().trim());
      if (p.rawId) assignedProjectIds.add(String(p.rawId).toLowerCase().trim());
      const cleanId = String(p.id || p.project_id || p.rawId || '').replace(/^mpx-prj-/i, '').replace(/^prj-/i, '').trim();
      if (cleanId) assignedProjectIds.add(cleanId.toLowerCase());

      const pTitle = String(p.title || p.project_title || p.name || '').trim().toLowerCase();
      if (pTitle) assignedProjectNames.add(pTitle);
    }
  }

  return {
    isAdminOrHR: false,
    userRole,
    isManagementOrLead: false,
    assignedProjectIds,
    assignedProjectNames,
    matchTarget,
  };
}

export function isUserAllowedToViewTask(task, user, userProjects = [], allTasks = [], cachedContext = null) {
  if (!task || !user) return false;

  // Sprint plans and closed sprints are visible to all employees
  if (isSprintTask(task)) return true;

  const userRole = String(user.role || user.job_role || '').toUpperCase();
  const isAdminOrManagement = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'HR', 'HR_MANAGER', 'HR MANAGER', 'HR_EXECUTIVE', 'HR EXECUTIVE', 'TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD', 'PROJECT_LEAD', 'MANAGER', 'PROJECT_MANAGER'].includes(userRole);
  if (isAdminOrManagement) return true;

  const ctx = cachedContext || getUserAssignedProjectContext(user, userProjects, allTasks);
  if (ctx?.isAdminOrHR) return true;

  const matchTarget = ctx?.matchTarget || (() => false);

  // 1. Direct Task Assignment Check (Assignee, Reviewer, Tester)
  if (matchTarget(task.assignee || task.employee || task.assigned_employee || task.assigned_to || task.user || task.assigneeName)) {
    return true;
  }
  if (matchTarget(task.reviewerName || task.reviewer || task.reviewer_name || task.assigned_reviewer)) {
    return true;
  }
  if (matchTarget(task.testerName || task.tester || task.tester_name || task.assigned_tester)) {
    return true;
  }

  // 2. Project Membership Check
  const tProjName = String(task.projectName || task.project_association || task.project || task.project_name || task.project_title || '').trim().toLowerCase();
  const tProjId = String(task.projectId || task.project_id || '').trim().toLowerCase();
  const cleanTId = tProjId.replace(/^mpx-prj-/i, '').replace(/^prj-/i, '');

  if (ctx?.assignedProjectIds?.has(tProjId) || (cleanTId && ctx?.assignedProjectIds?.has(cleanTId))) {
    return true;
  }
  if (tProjName && ctx?.assignedProjectNames) {
    if (ctx.assignedProjectNames.has(tProjName)) return true;
    for (const apn of ctx.assignedProjectNames) {
      if (tProjName.includes(apn) || apn.includes(tProjName)) return true;
    }
  }

  // 3. Fallback: If user has assigned projects in userProjects, match against them
  if (Array.isArray(userProjects) && userProjects.length > 0) {
    for (const p of userProjects) {
      if (isProjectTeamMember(p, user) && isTaskForProject(task, p, p.id || p.project_id || p.rawId)) {
        return true;
      }
    }
  }

  // If userProjects list is empty/loading, allow task view
  if (!userProjects || userProjects.length === 0) {
    return true;
  }

  return false;
}

export function getPriorityBadgeProps(priority) {

  const p = String(priority || 'medium').toLowerCase().trim();

  if (p === 'urgent' || p === 'high') {

    return {

      variant: 'danger',

      label: p === 'urgent' ? 'urgent priority' : 'high priority',

      className: 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 font-bold',

    };

  }

  if (p === 'medium') {

    return {

      variant: 'warning',

      label: 'medium priority',

      className: 'bg-amber-100/90 text-amber-800 dark:bg-yellow-950/70 dark:text-yellow-300 border-yellow-300/80 dark:border-yellow-700 font-bold',

    };

  }

  if (p === 'low') {

    return {

      variant: 'success',

      label: 'low priority',

      className: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 font-bold',

    };

  }

  return {

    variant: 'neutral',

    label: `${p} priority`,

    className: '',

  };

}



export function isSprintTask(task) {
  if (!task) return false;

  const rawId = String(task.id || task.rawId || task.task_id || '').trim();

  // Kanban project tasks (e.g. PRJ-001-TSK-01 or MPX-PRJ-001-TSK-01) are NEVER sprint tasks
  if (/^(?:mpx-)?prj-\d+-tsk-\d+/i.test(rawId)) {
    return false;
  }

  // Explicit false flag
  if (task.isSprintTask === false || task.is_sprint_task === false) {
    return false;
  }

  // Any task assigned to an actual project without an explicit sprint duration is a Project Kanban task, NOT a sprint task
  const pName = String(
    task.projectName ||
    task.project_association ||
    task.project ||
    task.project_name ||
    task.project_title ||
    ''
  ).trim().toLowerCase();
  const pId = String(task.projectId || task.project_id || '').trim().toLowerCase();
  const hasRealProject = (pName && !['general', 'none', 'n/a', 'null', 'undefined', 'sprint', 'sprint plan', 'all', 'all projects', ''].includes(pName)) ||
    (pId && !['general', 'none', 'n/a', 'null', 'undefined', '0', ''].includes(pId));

  const sprintDur = String(task.sprint_duration || task.sprint || '').trim();
  const hasSprintDuration = sprintDur !== '' && !['null', 'none', 'undefined', ''].includes(sprintDur.toLowerCase());

  // If assigned to a project and has no sprint duration, it CANNOT be a sprint task!
  if (hasRealProject && !hasSprintDuration && !/^SPRINT-/i.test(rawId)) {
    return false;
  }

  // 1. Explicit boolean flag
  if (task.isSprintTask === true || task.is_sprint_task === true) return true;

  // 2. Staged topics or sprint-prefixed task id
  if (Array.isArray(task.topics) && task.topics.length > 0) return true;
  if (/^staged-/i.test(rawId) || /^SPRINT-/i.test(rawId)) return true;

  // 3. Category or Type is sprint
  const cat = String(task.category || task.type || task.task_type || '').toLowerCase();
  if (cat === 'sprint' || cat === 'sprint task' || cat === 'sprint plan') return true;

  // 4. Has sprint duration
  if (hasSprintDuration) return true;

  // 5. Sprint dates, week, month
  if (
    (task.sprint_week && String(task.sprint_week).trim() !== '') ||
    (task.sprint_month && String(task.sprint_month).trim() !== '') ||
    (task.sprintStartDate && String(task.sprintStartDate).trim() !== '') ||
    (task.sprintClosingDate && String(task.sprintClosingDate).trim() !== '') ||
    (task.sprint_start_date && String(task.sprint_start_date).trim() !== '') ||
    (task.sprint_closing_date && String(task.sprint_closing_date).trim() !== '')
  ) {
    return true;
  }

  // 6. Sprint plan from sprint_plans table (pure numeric integer ID without project info)
  if (/^\d+$/.test(rawId) && !task.task_id && !hasRealProject) {
    return true;
  }

  return false;
}

export function isTaskForKanbanBoard(task, projectsList = []) {
  if (!task) return false;

  // 1. SPRINT TASKS MUST NEVER SHOW ON KANBAN BOARD
  if (isSprintTask(task)) return false;
  if (task.isSprintTask === true || task.is_sprint_task === true) return false;

  const rawTaskId = String(task.id || task.rawId || task.task_id || '').trim();
  if (/^staged-/i.test(rawTaskId) || /^SPRINT-/i.test(rawTaskId)) return false;

  // Check if explicitly deleted
  if (isTaskDeleted(rawTaskId) || isTaskDeleted(task.id) || isTaskDeleted(task.task_id) || isTaskDeleted(task.rawId) || isTaskDeleted(null, task)) {
    return false;
  }

  // 2. KANBAN BOARD ONLY SHOWS TASKS ASSIGNED IN PROJECTS ALONE
  const pName = String(
    task.projectName ||
    task.project_association ||
    task.project ||
    task.project_name ||
    task.project_title ||
    ''
  ).trim();

  const pId = String(task.projectId || task.project_id || '').trim();
  const pIdLower = pId.toLowerCase();
  const isGenericId = !pId || ['general', 'none', 'n/a', 'null', 'undefined', '0', ''].includes(pIdLower);
  const pNameLower = pName.toLowerCase();
  const isGeneric = !pName || ['general', 'none', 'n/a', 'null', 'undefined', 'sprint', 'sprint plan', 'all', 'all projects', ''].includes(pNameLower);

  // Check if associated project is deleted
  if (isProjectDeleted(pName) || isProjectDeleted(pId) || isProjectDeleted(rawTaskId) || isProjectDeleted(task.projectName) || isProjectDeleted(task.projectId)) {
    return false;
  }

  // Standalone tasks without an actual project association must NOT show on Kanban board
  if (isGeneric && isGenericId) {
    return false;
  }

  // 3. Confirm against projectsList when available: Task MUST belong to an active (non-cancelled) project
  if (Array.isArray(projectsList) && projectsList.length > 0) {
    const isCancelled = (p) => {
      if (!p) return false;
      const st = String(p.status || p.project_status || '').toLowerCase().trim();
      return st === 'cancelled' || st === 'canceled';
    };

    let matchedProject = null;

    // Check with isTaskForProject helper across all projects in the list
    for (const proj of projectsList) {
      if (isTaskForProject(task, proj, proj.id || proj.project_id || proj.rawId)) {
        matchedProject = proj;
        break;
      }
    }

    if (!matchedProject) {
      if (isGeneric && isGenericId) {
        // Only if task has no specific project name or ID, check prefix digits as a loose fallback
        const rawMatch = rawTaskId.match(/^(?:mpx-)?prj-(\d+)/i);
        const taskNum = rawMatch ? rawMatch[1] : null;

        if (taskNum) {
          for (const proj of projectsList) {
            const projId = String(proj.id || proj.project_id || proj.rawId || '').trim().toLowerCase();
            const cleanProjId = projId.replace(/^mpx-prj-/i, '').replace(/^prj-/i, '');
            if (cleanProjId && (cleanProjId === taskNum || cleanProjId.replace(/[^0-9]/g, '') === taskNum.replace(/[^0-9]/g, ''))) {
              matchedProject = proj;
              break;
            }
          }
        }
      }
    }

    if (matchedProject) {
      if (isCancelled(matchedProject)) {
        return false;
      }
      return true;
    }

    // If not found in active projectsList, project was deleted or cancelled.
    return false;
  }

  // Fallback when projectsList is empty or loading: Must have non-generic project association
  if (isProjectDeleted(pName) || isProjectDeleted(pId) || isProjectDeleted(rawTaskId)) {
    return false;
  }
  return (!isGeneric || !isGenericId);
}

export function isProjectTask(task) {

  if (!task) return false;

  const pName = task.projectName || task.project_association || task.project || task.project_name;

  if (pName && String(pName).trim() !== '' && String(pName).toLowerCase() !== 'general') {

    return true;

  }

  if (task.projectId || task.project_id) {

    return true;

  }

  return false;

}



export function getSprintStartDate(dateStr, durationStr) {

  if (!dateStr) return '';

  const dur = (durationStr || '').toLowerCase();

  if (dur.includes('1 month') || dur.includes('one month')) {

    const date = new Date(`${dateStr.slice(0, 10)}T00:00:00`);

    if (isNaN(date.getTime())) return dateStr;



    // First day of the month

    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);

    const dayOfWeek = firstDay.getDay(); // 0 = Sun, 6 = Sat



    // First working day (Monday to Friday)

    if (dayOfWeek === 6) { // Saturday -> move to Monday (3rd)

      firstDay.setDate(3);

    } else if (dayOfWeek === 0) { // Sunday -> move to Monday (2nd)

      firstDay.setDate(2);

    }



    const yyyy = firstDay.getFullYear();

    const mm = String(firstDay.getMonth() + 1).padStart(2, '0');

    const dd = String(firstDay.getDate()).padStart(2, '0');

    return `${yyyy}-${mm}-${dd}`;

  }

  return snapToMonday(dateStr);

}



export function snapToMonday(dateStr) {

  if (!dateStr) return '';

  const date = new Date(`${dateStr.slice(0, 10)}T00:00:00`);

  if (isNaN(date.getTime())) return dateStr;

  const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat

  const diff = day === 0 ? 1 : (day === 6 ? 2 : 1 - day);

  date.setDate(date.getDate() + diff);

  const yyyy = date.getFullYear();

  const mm = String(date.getMonth() + 1).padStart(2, '0');

  const dd = String(date.getDate()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}`;

}



export function calculateClosingFriday(startDateStr, durationStr) {

  if (!startDateStr) return '';

  const dur = (durationStr || '').toLowerCase();



  if (dur.includes('1 month') || dur.includes('one month')) {

    const date = new Date(`${startDateStr.slice(0, 10)}T00:00:00`);

    if (isNaN(date.getTime())) return '';

    const year = date.getFullYear();

    const month = date.getMonth();

    const lastDay = new Date(year, month + 1, 0);

    const dayOfWeek = lastDay.getDay(); // 0 = Sun, 6 = Sat



    // Last working day (Friday if weekend, or last weekday)

    if (dayOfWeek === 6) { // Saturday -> move back to Friday

      lastDay.setDate(lastDay.getDate() - 1);

    } else if (dayOfWeek === 0) { // Sunday -> move back to Friday

      lastDay.setDate(lastDay.getDate() - 2);

    }



    const yyyy = lastDay.getFullYear();

    const mm = String(lastDay.getMonth() + 1).padStart(2, '0');

    const dd = String(lastDay.getDate()).padStart(2, '0');

    return `${yyyy}-${mm}-${dd}`;

  }



  const mondayStr = snapToMonday(startDateStr);

  const date = new Date(`${mondayStr}T00:00:00`);

  if (isNaN(date.getTime())) return '';



  let addDays = 4; // Default 1 week = Friday of week 1 (Mon + 4 days)



  if (dur.includes('2 week') || dur.includes('two week') || dur.includes('2 weeks')) {

    addDays = 11; // 2 weeks = Friday of week 2 (Mon + 11 days)

  } else if (dur.includes('1 week') || dur.includes('one week')) {

    addDays = 4; // 1 week = Friday of week 1

  }



  date.setDate(date.getDate() + addDays);

  const yyyy = date.getFullYear();

  const mm = String(date.getMonth() + 1).padStart(2, '0');

  const dd = String(date.getDate()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}`;

}



export function getSprintWorkdaysList(startDateStr, closingDateStr) {

  if (!startDateStr || !closingDateStr) return [];

  const start = new Date(`${startDateStr.slice(0, 10)}T00:00:00`);

  const end = new Date(`${closingDateStr.slice(0, 10)}T00:00:00`);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];



  const days = [];

  const cursor = new Date(start);

  while (cursor <= end) {

    const day = cursor.getDay();

    if (day !== 0 && day !== 6) { // Monday to Friday only

      const yyyy = cursor.getFullYear();

      const mm = String(cursor.getMonth() + 1).padStart(2, '0');

      const dd = String(cursor.getDate()).padStart(2, '0');

      days.push(`${yyyy}-${mm}-${dd}`);

    }

    cursor.setDate(cursor.getDate() + 1);

  }

  return days;

}



export function formatDateAndDay(dateStr) {

  if (!dateStr) return '';

  const date = new Date(`${dateStr.slice(0, 10)}T00:00:00`);

  if (isNaN(date.getTime())) return dateStr;

  const dayName = date.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short' });

  const monthDay = date.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric' });

  return `${dayName} ${monthDay}`;

}



export function parseLocalDate(dateStr) {

  if (!dateStr) return null;

  const clean = String(dateStr).trim().slice(0, 10);

  const ymd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

  if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));

  const dmy = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

  if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));

  const d = new Date(`${clean}T00:00:00`);

  return isNaN(d.getTime()) ? null : d;

}



export function getDatesInRange(startStr, endStr) {

  if (!startStr) return [];

  const s = parseLocalDate(startStr);

  if (!s) return [];

  const e = parseLocalDate(endStr) || s;

  const list = [];

  const cur = new Date(s);

  let count = 0;

  while (cur <= e && count < 366) {

    const y = cur.getFullYear();

    const m = String(cur.getMonth() + 1).padStart(2, '0');

    const d = String(cur.getDate()).padStart(2, '0');

    list.push(`${y}-${m}-${d}`);

    cur.setDate(cur.getDate() + 1);

    count++;

  }

  return list;

}



export function formatLeaveDateShort(dateStr) {

  if (!dateStr) return '';

  const date = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);

  if (isNaN(date.getTime())) return `(${dateStr})`;

  const monthDay = date.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric' });

  return `(${monthDay})`;

}



export function getSprintCapacityHours(durationStr, startDateStr = '', closingDateStr = '') {

  if (startDateStr && closingDateStr) {

    const workdays = getSprintWorkdaysList(startDateStr, closingDateStr);

    if (workdays.length > 0) {

      return workdays.length * 8;

    }

  }



  const dur = (durationStr || '').toLowerCase();

  const start = getSprintStartDate(new Date().toISOString().slice(0, 10), dur);

  const closing = calculateClosingFriday(start, dur);

  const defaultWorkdays = getSprintWorkdaysList(start, closing);

  if (defaultWorkdays.length > 0) {

    return defaultWorkdays.length * 8;

  }



  if (dur.includes('1 week') || dur.includes('one week')) return 40;

  if (dur.includes('1 month') || dur.includes('one month')) return 160;

  if (dur.includes('2 week') || dur.includes('two week') || dur.includes('2 weeks')) return 80;

  return 80;

}



export function ensureValidDownloadUrl(doc) {

  if (!doc) return '#';

  const rawUrl = doc.download_url || doc.url || doc.file_url || '';

  if (rawUrl && rawUrl !== '#' && rawUrl !== 'null' && rawUrl !== 'undefined') {

    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('blob:') || rawUrl.startsWith('data:')) {

      return rawUrl;

    }

    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

    return `${baseUrl}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;

  }



  const docName = doc.file_name || doc.name || 'Project_Document.zip';

  const dummyContent = `PK\x03\x04\x14\x00\x00\x00\x08\x00MP-X Document Archive: ${docName}\nUploaded By: ${doc.uploaded_by || doc.uploadedBy || 'System'}\nDate: ${doc.uploaded_at || doc.uploadedAt || new Date().toISOString()}`;

  return `data:application/zip;charset=utf-8,${encodeURIComponent(dummyContent)}`;

}



export function resolveCommentImageUrl(rawUrl) {

  if (!rawUrl || typeof rawUrl !== 'string') return null;

  const trimmed = rawUrl.trim();

  if (!trimmed || trimmed === '#' || trimmed === 'null' || trimmed === 'undefined') return null;

  if (

    trimmed.startsWith('http://') ||

    trimmed.startsWith('https://') ||

    trimmed.startsWith('blob:') ||

    trimmed.startsWith('data:')

  ) {

    return trimmed;

  }

  const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  return `${baseUrl}${cleanPath}`;

}



export function parseCommentData(comment) {

  if (!comment) return { cleanText: '', imageUrl: null };

  const rawMsg = String(comment.message || comment.content || comment.text || '');

  let cleanText = rawMsg;

  let rawImageUrl = comment.image_url || comment.image || comment.imageUrl || null;



  // Extract legacy embedded ATTACHED_IMAGE if present

  const imgMatch = rawMsg.match(/\[ATTACHED_IMAGE:([^\]]+)\]/);

  if (imgMatch) {

    if (!rawImageUrl) {

      rawImageUrl = imgMatch[1];

    }

    cleanText = rawMsg.replace(/\[ATTACHED_IMAGE:[^\]]+\]/g, '').trim();

  }



  // Also clean any stray raw base64 data strings if present

  if (cleanText.includes('data:image/')) {

    cleanText = cleanText.replace(/data:image\/[a-zA-Z0-9.+_-]+;base64,[A-Za-z0-9+/=]+/g, '').trim();

  }



  // Collapse multiple consecutive dashed or delimiter lines

  const lines = cleanText.split(/\r?\n/);

  const normalizedLines = [];

  let prevWasDivider = false;



  for (const line of lines) {

    const isDivider = /^[ \t]*[-=_~]{3,}[ \t]*$/.test(line);

    if (isDivider) {

      if (!prevWasDivider) {

        normalizedLines.push('---');

        prevWasDivider = true;

      }

    } else {

      normalizedLines.push(line);

      prevWasDivider = false;

    }

  }



  cleanText = normalizedLines.join('\n').trim();



  // Strip update icons (🔄, 👥, 👤, 👔, 📊, 💰, 🚀, ✅, ☑️) or leading symbols from system comments

  cleanText = cleanText.replace(/(?:^|\n)\s*[🔄👥👤👔📊💰✨🔔📌⚠️🚀✅☑️☑✔✓]+\s*/gu, (m) => m.includes('\n') ? '\n' : '').trim();

  cleanText = cleanText.replace(/[🚀✅☑️☑]/gu, '').trim();



  // If the cleanText is just a divider with no other text, and there's no image, clear it

  if (!rawImageUrl && /^[-=_~\s]+$/.test(cleanText)) {

    cleanText = '';

  }



  return {

    cleanText,

    imageUrl: resolveCommentImageUrl(rawImageUrl),

  };

}



export function parseCommentTimestamp(val) {

  if (!val) return 0;

  if (typeof val === 'number') return val;

  try {

    let s = String(val).trim();

    if ((s.includes('T') || s.includes(' ')) && !s.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(s)) {

      s = s.replace(' ', 'T') + 'Z';

    }

    const t = new Date(s).getTime();

    return isNaN(t) ? 0 : t;

  } catch {

    return 0;

  }

}



export function deduplicateComments(commentsList) {

  if (!Array.isArray(commentsList)) return [];

  const seenIds = new Set();

  const seenKeys = new Set();

  const result = [];



  const isMailDispatchNotice = (text) => {

    const m = String(text || '').toLowerCase();

    return (

      m.includes('dispatched') ||

      m.includes('notification mail via zoho') ||

      m.includes('creation notification mail') ||

      m.includes('assignment notification mail')

    );

  };



  // Sort first by timestamp descending so newest comment is processed first

  const sorted = [...commentsList].sort((a, b) => {

    const timeA = parseCommentTimestamp(a.updated_at || a.created_at);

    const timeB = parseCommentTimestamp(b.updated_at || b.created_at);

    if (timeA && timeB && timeA !== timeB) return timeB - timeA;

    const idA = Number(a.id) || 0;

    const idB = Number(b.id) || 0;

    return idB - idA;

  });



  sorted.forEach((item) => {

    if (!item) return;

    const { cleanText, imageUrl } = parseCommentData(item);

    const hasImage = Boolean(imageUrl);



    // Skip empty items unless there is an attached image

    if ((!cleanText && !hasImage) || isMailDispatchNotice(cleanText)) return;



    // Filter out comments that are purely repeated dashed lines without an image

    if (!hasImage && (!cleanText || /^[-=_~\s]+$/.test(cleanText))) return;



    // Check duplicate by primary ID

    if (item.id !== undefined && item.id !== null && item.id !== '') {

      const idKey = `id_${item.id}`;

      if (seenIds.has(idKey)) return;

      seenIds.add(idKey);

    }



    // Normalize currency symbols ($ -> inr, ₹ -> inr), whitespace, and punctuation

    const normMsg = cleanText

      .replace(/[\$₹]|rs\./gi, 'inr')

      .replace(/\s+/g, ' ')

      .trim()

      .toLowerCase();



    // Create a unique fingerprint key

    const alphaKey = normMsg.replace(/[^a-z0-9]/g, '');

    const imgKey = imageUrl ? String(imageUrl).trim() : '';



    const rawType = String(item.comment_type || item.type || '').toLowerCase().trim();

    const isSystemOrStatus =

      rawType === 'status' ||

      rawType === 'system' ||

      rawType === 'update' ||

      alphaKey.startsWith('budgetupdate') ||

      alphaKey.startsWith('statusupdate') ||

      alphaKey.startsWith('leadupdate') ||

      alphaKey.startsWith('managerupdate') ||

      alphaKey.startsWith('teamupdate') ||

      alphaKey.startsWith('progressupdate') ||

      alphaKey.startsWith('taskprogressupdate') ||

      alphaKey.startsWith('projectcreated') ||

      alphaKey.startsWith('systemnotice');



    let authorKey = String(item.author_name || item.author || item.author_email || '').toLowerCase().trim();

    if (['admin', 'super admin', 'super administrator', 'system admin', 'admin@mp-xglobal.com', 'admin@mpx.com'].includes(authorKey)) {

      authorKey = 'admin';

    }



    // Specific content key

    let contentKey;

    if (isSystemOrStatus) {

      contentKey = `sys_${alphaKey}_${imgKey}`;

    } else {

      const ts = parseCommentTimestamp(item.created_at || item.updated_at);

      const timeBucket = ts ? Math.floor(ts / (10 * 60 * 1000)) : 0;

      contentKey = `usr_${authorKey}_${alphaKey}_${imgKey}_${timeBucket}`;

    }



    if (seenKeys.has(contentKey)) return;

    seenKeys.add(contentKey);



    // Also deduplicate any comment that has substantial text (>= 10 chars) with identical normalized text

    if (alphaKey.length >= 10) {

      const broadKey = `broad_${alphaKey}_${imgKey}`;

      if (seenKeys.has(broadKey)) return;

      seenKeys.add(broadKey);

    }



    result.push(item);

  });



  return result.sort((a, b) => {

    const timeA = parseCommentTimestamp(a.updated_at || a.created_at);

    const timeB = parseCommentTimestamp(b.updated_at || b.created_at);

    if (timeA !== timeB) return timeB - timeA;

    const idA = Number(a.id) || 0;

    const idB = Number(b.id) || 0;

    return idB - idA;

  });

}



export function canUserManageKanbanStatuses(user) {

  if (!user) return false;

  const userRole = String(user?.role || user?.job_role || user?.jobTitle || user?.role_name || user?.designation || '').toUpperCase().trim();

  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole) || userRole.includes('ADMIN') || Boolean(user?.is_admin);

  const isManager = ['MANAGER', 'HR', 'HR_MANAGER', 'HR MANAGER', 'LEADERSHIP', 'EXECUTIVE', 'PROJECT_MANAGER', 'PROJECT MANAGER'].includes(userRole) || userRole.includes('MANAGER') || Boolean(user?.is_manager || user?.is_project_manager);

  const isLeadRole = ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD', 'PROJECT LEAD', 'PROJECT_LEAD'].includes(userRole) || userRole.includes('LEAD') || Boolean(user?.is_lead || user?.is_project_lead);

  return Boolean(isAdmin || isManager || isLeadRole);

}



export function canUserManageSprint(user) {

  if (!user) return false;



  // Check auth roles and high-level role flags first

  const authRole = String(user?.role || user?.role_name || user?.user_role || '').toUpperCase().trim();

  const isAdmin =

    Boolean(user?.is_admin || user?.isAdmin) ||

    ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(authRole) ||

    (authRole.includes('ADMIN') && !authRole.includes('ADMINISTRATIVE ASSISTANT'));



  const isManager =

    Boolean(user?.is_manager || user?.is_project_manager || user?.isManager) ||

    ['MANAGER', 'PROJECT_MANAGER', 'PROJECT MANAGER', 'OPERATIONS_MANAGER', 'LEADERSHIP', 'EXECUTIVE'].includes(authRole) ||

    (authRole.includes('MANAGER') && !authRole.includes('ACCOUNT MANAGER'));



  const isLead =

    Boolean(user?.is_lead || user?.is_project_lead || user?.isLead) ||

    ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD', 'PROJECT_LEAD', 'PROJECT LEAD'].includes(authRole) ||

    (authRole.includes('LEAD') && !authRole.includes('LEAD GENERATION'));



  const isHR =

    Boolean(user?.is_hr || user?.isHr) ||

    ['HR', 'HR_MANAGER', 'HR MANAGER', 'HR_EXECUTIVE', 'HR EXECUTIVE'].includes(authRole) ||

    authRole.includes('HR');



  if (isAdmin || isManager || isLead || isHR) {

    return true;

  }



  const userRole = String(

    user?.job_role || user?.jobTitle || user?.designation || ''

  ).toUpperCase().trim();



  // If job role indicates lead or manager or admin

  if (

    userRole.includes('ADMIN') ||

    userRole.includes('MANAGER') ||

    userRole.includes('LEAD') ||

    userRole.includes('HR')

  ) {

    return true;

  }



  return false;

}



export function canUserChangeTaskStatus(task, targetStatus, user) {

  if (!task || !user) {

    return { allowed: false, message: 'Access Restricted — You do not have permission to change this task status.' };

  }



  const uName = String(user?.name || user?.full_name || user?.username || '').toLowerCase().trim();

  const uEmail = String(user?.email || user?.corporate_email || '').toLowerCase().trim();

  const uLogin = String(user?.loginEmail || '').toLowerCase().trim();

  const uId = user?.id !== undefined && user?.id !== null ? String(user.id).toLowerCase().trim() : '';



  const matchUserIdentity = (targetStr, targetId) => {

    if (!targetStr && !targetId) return false;

    const str = String(targetStr || '').toLowerCase().trim();

    const idStr = targetId !== undefined && targetId !== null ? String(targetId).toLowerCase().trim() : '';



    if (!str && !idStr) return false;



    if (uName && str && (str === uName || str.includes(uName) || uName.includes(str))) return true;

    if (uEmail && str && (str.includes(uEmail) || uEmail.includes(str))) return true;

    if (uLogin && str && (str.includes(uLogin) || uLogin.includes(str))) return true;

    if (uId && idStr && (idStr === uId || idStr.endsWith(uId))) return true;



    if (uName && str) {

      const uTokens = uName.split(/[^a-z0-9]+/);

      const strTokens = str.split(/[^a-z0-9]+/);

      if (uTokens.some((tok) => tok.length >= 3 && strTokens.includes(tok))) return true;

    }

    return false;

  };



  const userRole = String(user?.role || user?.job_role || user?.role_name || user?.designation || '').toLowerCase().trim();

  const isAdmin = Boolean(

    user?.is_admin ||

    user?.is_lead ||

    user?.is_manager ||

    user?.is_project_lead ||

    user?.is_project_manager ||

    userRole.includes('admin') ||

    userRole.includes('lead') ||

    userRole.includes('manager') ||

    userRole.includes('tl') ||

    ['super_admin', 'admin', 'superadmin', 'manager', 'lead', 'team_lead', 'tl', 'leadership', 'executive'].includes(userRole)

  );



  const isAssignedMember = matchUserIdentity(

    task.assignee || task.employee || task.assigned_employee || task.assigneeName,

    task.employeeId || task.assigneeId || task.assigned_employee_id

  );



  const isProjectLeadOrManager = matchUserIdentity(

    task.projectLead || task.lead || task.project_lead || task.projectManager || task.manager || task.project_manager || task.owner,

    task.projectLeadId || task.leadId

  );



  const isAssignedReviewer = matchUserIdentity(

    task.reviewerName || task.reviewer || task.reviewer_name || task.assigned_reviewer,

    task.reviewerId || task.reviewer_id

  );



  const isAssignedTester = matchUserIdentity(

    task.testerName || task.tester || task.tester_name || task.assigned_tester,

    task.testerId || task.tester_id

  );



  // Admin, Assigned Member, Project Lead, or Project Manager are allowed for all general status changes

  const isAuthorizedRole = isAdmin || isAssignedMember || isProjectLeadOrManager;



  const currentStatus = String(task.status || 'todo').toLowerCase().trim();



  // Rule 0: Moving out of Completed status

  if (currentStatus === 'done' || currentStatus === 'completed') {

    if (isAuthorizedRole) {

      return { allowed: true };

    }

    return {

      allowed: false,

      message: 'Access Restricted — Only Admin, Project Lead, Manager, or Assigned Member can change the status of a completed task.',

    };

  }



  // Rule 1: Moving out of Review stage ('review' or 'code_review'):

  if (currentStatus === 'review' || currentStatus === 'code_review') {

    if (isAuthorizedRole || isAssignedReviewer) {

      return { allowed: true };

    }

    return {

      allowed: false,

      message: 'Access Restricted — Only the assigned Reviewer, Lead, Manager, or Admin can change the task status.',

    };

  }



  // Rule 2: Moving out of Testing stage ('testing' or 'qa'):

  if (currentStatus === 'testing' || currentStatus === 'qa') {

    if (isAuthorizedRole || isAssignedTester || isAssignedReviewer) {

      return { allowed: true };

    }

    return {

      allowed: false,

      message: 'Access Restricted — Only the assigned Tester, Reviewer, Lead, Manager, or Admin can change the task status.',

    };

  }



  // Rule 3: Moving task through To Do -> In Progress -> Testing / Review:

  if (isAuthorizedRole) {

    return { allowed: true };

  }



  return {

    allowed: false,

    message: 'Access Restricted — Only the assigned member, Project Lead, Manager, or Admin can change this task status.',

  };

}



export const DEFAULT_KANBAN_COLUMNS = [

  { id: 'todo', title: 'To Do / Backlog', color: 'bg-slate-400' },

  { id: 'in_progress', title: 'In Progress', color: 'bg-primary-500' },

  { id: 'testing', title: 'Testing', color: 'bg-purple-500' },

  { id: 'review', title: 'Review', color: 'bg-amber-500' },

  { id: 'done', title: 'Completed', color: 'bg-emerald-500' },

];



export const getKanbanBoardColumns = () => {

  try {

    const savedAll = localStorage.getItem('mpx_kanban_all_columns');

    if (savedAll) {

      const parsed = JSON.parse(savedAll);

      if (Array.isArray(parsed) && parsed.length > 0) return parsed;

    }

    const savedCustom = localStorage.getItem('mpx_kanban_custom_columns');

    if (savedCustom) {

      const parsed = JSON.parse(savedCustom);

      if (Array.isArray(parsed) && parsed.length > 0) {

        if (parsed.some((c) => c.id === 'todo' || c.id === 'in_progress')) {

          return parsed;

        }

        const beforeDone = parsed.filter((c) => c.placement !== 'end');

        const atEnd = parsed.filter((c) => c.placement === 'end');

        return [

          DEFAULT_KANBAN_COLUMNS[0],

          DEFAULT_KANBAN_COLUMNS[1],

          DEFAULT_KANBAN_COLUMNS[2],

          DEFAULT_KANBAN_COLUMNS[3],

          ...beforeDone,

          DEFAULT_KANBAN_COLUMNS[4],

          ...atEnd,

        ];

      }

    }

  } catch { }

  return DEFAULT_KANBAN_COLUMNS;

};



/**

 * Places or repositions a Kanban status column within an array of columns.

 * Supports:

 * - positionType: 'before' | 'after'

 * - targetColumnId: id of the column to place before or after

 * - placement (legacy fallback): 'before_done' | 'end'

 * - editingColId: id of column currently being edited, to remove old position before re-inserting

 */

export const placeKanbanColumn = (existingColumns = [], columnData = {}, editingColId = null) => {

  if (!columnData) return existingColumns || [];



  const targetColId = columnData.targetColumnId;

  const posType = columnData.positionType || (columnData.placement === 'end' ? 'after' : 'before');

  const targetId = targetColId || (columnData.placement === 'end' ? 'done' : 'done');



  // Strip out the column if it's already in the list (e.g. during edit)

  const idToExclude = editingColId || columnData.id;

  const remaining = (existingColumns || []).filter((c) => c && c.id !== idToExclude);



  const fullColumn = {

    ...columnData,

    id: idToExclude,

    positionType: posType,

    targetColumnId: targetId,

    placement: posType === 'after' && (targetId === 'done' || targetId === remaining[remaining.length - 1]?.id) ? 'end' : 'before_done',

  };



  // Find target index in remaining columns

  let targetIdx = remaining.findIndex((c) => c.id === targetId);

  if (targetIdx === -1 && (targetId === 'done' || !targetId)) {

    targetIdx = remaining.findIndex(

      (c) => c.id === 'done' || c.title?.toLowerCase().includes('complet')

    );

  }



  // Fallback if target column not found

  if (targetIdx === -1) {

    if (posType === 'after' || columnData.placement === 'end') {

      return [...remaining, fullColumn];

    } else {

      // Place before the last column (e.g. before Completed) if there is one

      return remaining.length > 0

        ? [...remaining.slice(0, remaining.length - 1), fullColumn, remaining[remaining.length - 1]]

        : [fullColumn];

    }

  }



  // Insert before or after targetIdx

  if (posType === 'before') {

    return [

      ...remaining.slice(0, targetIdx),

      fullColumn,

      ...remaining.slice(targetIdx),

    ];

  } else {

    return [

      ...remaining.slice(0, targetIdx + 1),

      fullColumn,

      ...remaining.slice(targetIdx + 1),

    ];

  }

};



export const normalizeTaskStatusId = (taskOrStatus, columns = null) => {

  if (!taskOrStatus) return 'todo';

  const statusVal = typeof taskOrStatus === 'object'

    ? (taskOrStatus.status || taskOrStatus.task_status || taskOrStatus.taskStatus || taskOrStatus.status_name || '')

    : String(taskOrStatus);

  const raw = String(statusVal).trim().toLowerCase();

  const s = raw.replace(/[\s_\-\/]+/g, '');

  const cols = columns && columns.length > 0 ? columns : getKanbanBoardColumns();

  // 1. Direct ID or exact Title match
  const exact = cols.find((c) => {

    const cId = String(c.id).toLowerCase().trim();

    const cTitle = String(c.title).toLowerCase().trim();

    const cNorm = cTitle.replace(/[\s_\-\/]+/g, '');

    return raw === cId || raw === cTitle || s === cNorm || s === cId.replace(/[\s_\-\/]+/g, '');

  });

  if (exact) return exact.id;

  // 2. Review / Code Review & QA (Checked BEFORE standalone QA/Testing)
  if (

    raw === 'review' || raw === 'code_review' || raw === 'code review' ||

    raw === 'code review & qa' || raw === 'code review and qa' ||

    s.includes('review') || s.includes('code')

  ) {

    const revCol = cols.find((c) => c.id === 'review' || c.title?.toLowerCase().includes('review') || c.title?.toLowerCase().includes('code'));

    if (revCol) return revCol.id;

  }

  // 3. Testing / QA (Standalone QA or Testing)
  if (

    raw === 'testing' || raw === 'test' || raw === 'qa' || raw === 'qa test' ||

    raw === 'qa testing' || raw === 'testing / qa' || raw === 'testing/qa' ||

    s.includes('testing') || s.includes('qatest') || s === 'qa' || s.startsWith('qa') || s.endsWith('qa')

  ) {

    const testCol = cols.find((c) => c.id === 'testing' || c.title?.toLowerCase().includes('test') || c.title?.toLowerCase().includes('qa'));

    if (testCol) return testCol.id;

  }

  // 4. Completed / Done
  if (

    raw === 'done' || raw === 'completed' || raw === 'complete' || raw === 'closed' || raw === 'delivered' ||

    s.includes('done') || s.includes('complet') || s.includes('closed') || s.includes('deliver')

  ) {

    const doneCol = cols.find((c) => c.id === 'done' || c.id === 'completed' || c.title?.toLowerCase().includes('complet') || c.title?.toLowerCase().includes('done'));

    if (doneCol) return doneCol.id;

  }

  // 5. In Progress
  if (

    raw === 'in_progress' || raw === 'inprogress' || raw === 'in progress' ||

    raw === 'doing' || raw === 'dev' || raw === 'development' || raw === 'active' ||

    s.includes('progress') || s.includes('doing') || s.includes('dev') || s.includes('active')

  ) {

    const inProgCol = cols.find((c) => c.id === 'in_progress' || c.title?.toLowerCase().includes('progress'));

    if (inProgCol) return inProgCol.id;

  }

  // 6. To Do / Backlog
  if (

    raw === 'todo' || raw === 'to do' || raw === 'backlog' || raw === 'open' || raw === 'pending' ||

    s.includes('todo') || s.includes('backlog') || s.includes('open') || s.includes('pending')

  ) {

    const todoCol = cols.find((c) => c.id === 'todo' || c.title?.toLowerCase().includes('todo') || c.title?.toLowerCase().includes('backlog'));

    if (todoCol) return todoCol.id;

  }

  // 7. Partial match for custom columns
  const partial = cols.find((c) => {

    const cId = String(c.id).toLowerCase().trim();

    const cTitle = String(c.title).toLowerCase().trim();

    return (cId.length > 2 && raw.includes(cId)) || (cTitle.length > 2 && raw.includes(cTitle));

  });

  if (partial) return partial.id;

  return cols[0]?.id || 'todo';

};

export const getKanbanColumnCardStyle = (col) => {

  const id = String(col?.id || '').toLowerCase().trim();

  const title = String(col?.title || '').toLowerCase().trim();

  if (id === 'todo' || title.includes('todo') || title.includes('backlog')) {

    return {

      bg: 'bg-slate-100 dark:bg-slate-800/80',

      labelColor: 'text-slate-500 dark:text-slate-400',

      countColor: 'text-slate-900 dark:text-slate-100',

      border: 'border-slate-200 dark:border-slate-700',

      label: 'TO DO',

    };

  }

  if (id === 'in_progress' || title.includes('progress') || title.includes('dev') || title.includes('doing')) {

    return {

      bg: 'bg-blue-50 dark:bg-blue-950/40',

      labelColor: 'text-blue-600 dark:text-blue-400',

      countColor: 'text-blue-700 dark:text-blue-300',

      border: 'border-blue-200 dark:border-blue-900',

      label: 'IN PROGRESS',

    };

  }

  if (id === 'testing' || title.includes('test') || title.includes('qa')) {

    return {

      bg: 'bg-purple-50 dark:bg-purple-950/40',

      labelColor: 'text-purple-600 dark:text-purple-400',

      countColor: 'text-purple-700 dark:text-purple-300',

      border: 'border-purple-200 dark:border-purple-900',

      label: 'TESTING',

    };

  }

  if (id === 'review' || title.includes('review') || title.includes('code')) {

    return {

      bg: 'bg-amber-50 dark:bg-amber-950/40',

      labelColor: 'text-amber-600 dark:text-amber-400',

      countColor: 'text-amber-700 dark:text-amber-300',

      border: 'border-amber-200 dark:border-amber-900',

      label: 'REVIEW',

    };

  }

  if (id === 'done' || id === 'completed' || title.includes('complet') || title.includes('done') || title.includes('closed')) {

    return {

      bg: 'bg-emerald-50 dark:bg-emerald-950/40',

      labelColor: 'text-emerald-600 dark:text-emerald-400',

      countColor: 'text-emerald-700 dark:text-emerald-300',

      border: 'border-emerald-200 dark:border-emerald-900',

      label: 'COMPLETED',

    };

  }

  // Pre-configured custom column styles (e.g. On Hold, Blocked, UAT, Staging, etc.)
  if (title.includes('hold') || title.includes('wait') || title.includes('pause')) {

    return {

      bg: 'bg-amber-50/70 dark:bg-amber-950/30',

      labelColor: 'text-amber-700 dark:text-amber-300',

      countColor: 'text-amber-800 dark:text-amber-200',

      border: 'border-amber-200 dark:border-amber-800',

      label: (col?.title || col?.id || 'ON HOLD').toUpperCase(),

    };

  }

  if (title.includes('block') || title.includes('issue') || title.includes('bug')) {

    return {

      bg: 'bg-rose-50 dark:bg-rose-950/40',

      labelColor: 'text-rose-600 dark:text-rose-400',

      countColor: 'text-rose-700 dark:text-rose-300',

      border: 'border-rose-200 dark:border-rose-900',

      label: (col?.title || col?.id || 'BLOCKED').toUpperCase(),

    };

  }

  if (title.includes('uat') || title.includes('client') || title.includes('stage') || title.includes('staging')) {

    return {

      bg: 'bg-teal-50 dark:bg-teal-950/40',

      labelColor: 'text-teal-600 dark:text-teal-400',

      countColor: 'text-teal-700 dark:text-teal-300',

      border: 'border-teal-200 dark:border-teal-900',

      label: (col?.title || col?.id || 'UAT').toUpperCase(),

    };

  }

  return {

    bg: 'bg-indigo-50 dark:bg-indigo-950/40',

    labelColor: 'text-indigo-600 dark:text-indigo-400',

    countColor: 'text-indigo-700 dark:text-indigo-300',

    border: 'border-indigo-200 dark:border-indigo-900',

    label: (col?.title || col?.id || 'CUSTOM').toUpperCase(),

  };

};



/**

 * Generate formatted project-based Task ID for Kanban Board and Task Views (e.g. PRJ-001-TSK-01)

 */

export function getKanbanTaskId(task, allTasks = [], projectsList = []) {

  if (!task) return '';



  const rawTaskId = String(task.task_id || task.id || task.rawId || '').trim();

  if (rawTaskId && (!Array.isArray(allTasks) || allTasks.length === 0)) {

    const prjMatch = rawTaskId.match(/^PRJ-(\d+)-TSK-(\d+)/i);

    if (prjMatch) {

      const seqVal = parseInt(prjMatch[2], 10);

      const fixedSeq = seqVal > 0 ? seqVal : 1;

      return `PRJ-${prjMatch[1].padStart(3, '0')}-TSK-${String(fixedSeq).padStart(2, '0')}`;

    }

  }



  const pName = String(task.projectName || task.project_association || task.project || task.project_name || '').trim();

  const pId = String(task.projectId || task.project_id || '').trim();



  // Find matching project from projectsList

  const matchingProject = (projectsList || []).find((p) => {

    if (!p) return false;

    const pTitle = String(p.title || p.name || p.project_title || '').toLowerCase().trim();

    const idStr = String(p.project_id || p.id || p.rawId || p.code || '').toLowerCase().trim();

    const taskProjLower = pName.toLowerCase();

    const taskProjIdLower = pId.toLowerCase();



    if (pTitle && taskProjLower && (pTitle === taskProjLower || taskProjLower.includes(pTitle) || pTitle.includes(taskProjLower))) {

      return true;

    }

    if (idStr && (taskProjIdLower || taskProjLower)) {

      const matchId = taskProjIdLower || taskProjLower;

      if (idStr === matchId || idStr.endsWith(matchId) || matchId.endsWith(idStr)) return true;

    }

    return false;

  });



  // Calculate project prefix number (e.g. 002 for MPX-PRJ-002)

  let projNumStr = '';

  const projIdentifier = matchingProject?.project_id || matchingProject?.id || matchingProject?.code || pId || pName;

  const digitsMatch = String(projIdentifier).match(/\d+/);



  if (digitsMatch) {

    projNumStr = String(parseInt(digitsMatch[0], 10)).padStart(3, '0');

  } else if (matchingProject && Array.isArray(projectsList) && projectsList.length > 0) {

    const pIndex = projectsList.findIndex((p) => p === matchingProject);

    projNumStr = String((pIndex >= 0 ? pIndex : 0) + 1).padStart(3, '0');

  } else {

    const fallbackDigits = String(pId || pName).match(/\d+/);

    if (fallbackDigits) {

      projNumStr = String(parseInt(fallbackDigits[0], 10)).padStart(3, '0');

    } else {

      projNumStr = '001';

    }

  }



  // Calculate task sequence number (e.g. 01, 02)

  const getTaskProjKey = (t) => {

    if (!t) return 'default';

    const name = String(t.projectName || t.project_association || t.project || t.project_name || '').toLowerCase().trim();

    const id = String(t.projectId || t.project_id || '').toLowerCase().trim();



    if (matchingProject) {

      const matchTitle = String(matchingProject.title || matchingProject.name || matchingProject.project_title || '').toLowerCase().trim();

      const matchId = String(matchingProject.project_id || matchingProject.id || matchingProject.code || '').toLowerCase().trim();

      if (name && matchTitle && (name === matchTitle || name.includes(matchTitle) || matchTitle.includes(name))) return matchTitle || matchId;

      if (id && matchId && (id === matchId || id.endsWith(matchId) || matchId.endsWith(id))) return matchTitle || matchId;

    }

    return name || id || 'default';

  };



  const currentTaskKey = getTaskProjKey(task);

  const projectTasks = (allTasks || []).filter((t) => t && getTaskProjKey(t) === currentTaskKey);



  let seqNumStr = '01';

  if (projectTasks.length > 0) {

    projectTasks.sort((a, b) => {

      const getSeq = (t) => {
        const m = String(t?.task_id || t?.id || t?.rawId || '').match(/TSK-(\d+)/i);
        if (m) {
          const v = parseInt(m[1], 10);
          if (v > 0) return v;
        }
        return 999999;
      };

      const seqA = getSeq(a);
      const seqB = getSeq(b);
      if (seqA !== seqB) return seqA - seqB;

      const dateA = new Date(a.created_at || a.createdDate || 0).getTime();

      const dateB = new Date(b.created_at || b.createdDate || 0).getTime();

      return dateA - dateB;

    });



    const taskIdStr = String(task.id || task.rawId || task.task_id || '').trim();

    let taskIndex = projectTasks.findIndex((t) => String(t?.id || t?.rawId || t?.task_id || '').trim() === taskIdStr);

    if (taskIndex < 0) {

      taskIndex = projectTasks.findIndex((t) => t === task || t?.title === task.title);

    }

    if (taskIndex < 0) taskIndex = 0;

    seqNumStr = String(taskIndex + 1).padStart(2, '0');

  } else {

    const rawIdStr = String(task.task_id || task.id || task.rawId || '').trim();

    const tskMatch = rawIdStr.match(/TSK-(\d+)/i);

    if (tskMatch) {

      const parsed = parseInt(tskMatch[1], 10);

      seqNumStr = String(parsed > 0 ? parsed : 1).padStart(2, '0');

    } else {

      seqNumStr = task?.task_seq ? String(task.task_seq).padStart(2, '0') : '01';

    }

  }



  return `PRJ-${projNumStr}-TSK-${seqNumStr}`;

}



export const formatTaskId = getKanbanTaskId;



export const getTaskProgressPercentage = (t) => {
  if (!t) return 0;

  // 1. Terminal / Completed Rule:
  // Any task that reaches Completed status automatically goes to 100%
  const st = String(t.status || t.task_status || t.columnId || t.column_id || t.stage || '').toLowerCase().trim();
  if (['done', 'completed', 'delivered', 'closed'].includes(st)) {
    return 100;
  }

  // 2. Numerical progress property as set in projects page
  if (t.progress !== undefined && t.progress !== null && t.progress !== '') {
    const num = Number(t.progress);
    if (!isNaN(num)) return Math.min(100, Math.max(0, num));
  }
  if (t.task_progress !== undefined && t.task_progress !== null && t.task_progress !== '') {
    const num = Number(t.task_progress);
    if (!isNaN(num)) return Math.min(100, Math.max(0, num));
  }

  // 3. Efficiency status string percentage
  if (t.efficiency_status && String(t.efficiency_status).includes('%')) {
    const p = parseFloat(t.efficiency_status);
    if (!isNaN(p)) return Math.min(100, Math.max(0, p));
  }
  if (t.efficiencyStatus && String(t.efficiencyStatus).includes('%')) {
    const p = parseFloat(t.efficiencyStatus);
    if (!isNaN(p)) return Math.min(100, Math.max(0, p));
  }

  // 4. LocalStorage fallback
  try {
    const keys = [t.id, t.rawId, t.task_id].filter(Boolean);
    for (const k of keys) {
      const local = localStorage.getItem(`task_progress_${k}`);
      if (local !== null && local !== undefined && local !== '') {
        const p = Number(local);
        if (!isNaN(p)) return Math.min(100, Math.max(0, p));
      }
    }
  } catch { }

  return 0;
};



export const isUserMatchingMember = (memberName, user) => {

  if (!memberName || !user) return false;



  const mStr = String(memberName).toLowerCase().trim();

  const mClean = mStr.replace(/[^a-z0-9]/g, '');

  if (!mClean) return false;



  const userStrings = [

    user.name,

    user.full_name,

    user.fullName,

    user.email,

    user.corporate_email,

    user.loginEmail,

    user.username,

    user.id,

    user.empId,

    user.employee_id,

  ]

    .filter(Boolean)

    .map((s) => String(s).toLowerCase().trim());



  if (userStrings.length === 0) return false;



  for (const uStr of userStrings) {

    const uClean = uStr.replace(/[^a-z0-9]/g, '');

    const emailPrefix = uStr.split('@')[0].replace(/[^a-z0-9]/g, '');



    if (mClean === uClean || mClean === emailPrefix) return true;

    if (mClean.length >= 4 && uClean.length >= 4) {

      if (mClean.includes(uClean) || uClean.includes(mClean)) return true;

    }

    if (emailPrefix.length >= 4 && mClean.length >= 4) {

      if (mClean.includes(emailPrefix) || emailPrefix.includes(mClean)) return true;

    }

  }



  const ignored = new Set(['com', 'org', 'net', 'admin', 'user', 'emp', 'mp-xglobal', 'mp-xglo', 'solutions']);

  const getTokens = (str) => {

    const main = str.split('@')[0];

    return main.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !ignored.has(w));

  };



  const mTokens = getTokens(mStr);

  const uTokens = userStrings.flatMap(getTokens);



  for (const mTok of mTokens) {

    for (const uTok of uTokens) {

      if (mTok === uTok) return true;

      if (mTok.length >= 5 && uTok.length >= 5) {

        if (mTok.includes(uTok) || uTok.includes(mTok)) return true;

        if (mTok.slice(0, 6) === uTok.slice(0, 6)) return true;

      }

    }

  }



  return false;

};



export const resolveMemberEmails = (nameStr, list = []) => {

  if (!nameStr || nameStr === 'Unassigned') return '';

  const names = String(nameStr).split(',').map((n) => n.trim().toLowerCase()).filter(Boolean);

  const emails = [];

  names.forEach((name) => {

    const match = list.find((emp) => {

      const empName = String(emp.name || emp.full_name || '').trim().toLowerCase();

      return empName && (empName === name || empName.includes(name) || name.includes(empName));

    });

    const email = match?.email || match?.corporate_email || match?.loginEmail;

    if (email) emails.push(email);

  });

  return Array.from(new Set(emails)).join(', ');

};



export function parseAssignedTeam(teamRaw, teamMembersRaw) {

  let list = [];

  if (Array.isArray(teamRaw) && teamRaw.length > 0) {

    list = teamRaw;

  } else {

    const candidate = typeof teamRaw === 'string' && teamRaw.trim() ? teamRaw : teamMembersRaw;

    if (typeof candidate === 'string' && candidate.trim()) {

      const rawStr = candidate.trim();

      if (rawStr.startsWith('[') && rawStr.endsWith(']')) {

        try {

          const parsed = JSON.parse(rawStr);

          if (Array.isArray(parsed)) list = parsed;

        } catch {

          list = rawStr.slice(1, -1).split(',').map((s) => s.trim());

        }

      } else {

        list = rawStr.split(',').map((s) => s.trim());

      }

    } else if (Array.isArray(teamMembersRaw)) {

      list = teamMembersRaw;

    }

  }



  return list

    .map((member) => {

      if (!member) return null;

      if (typeof member === 'string') {

        const cleanName = member.trim();

        if (!cleanName || ['[]', '""', 'null', 'none', 'unassigned'].includes(cleanName.toLowerCase())) return null;

        return { name: cleanName, role: 'Team Member', progress: 0 };

      }

      if (typeof member === 'object' && member.name) {

        const cleanName = String(member.name).trim();

        if (!cleanName || ['[]', '""', 'null', 'none', 'unassigned'].includes(cleanName.toLowerCase())) return null;

        return {

          ...member,

          name: cleanName,

          role: member.role || 'Team Member',

          progress: Number(member.progress) || 0,

        };

      }

      return null;

    })

    .filter(Boolean);

}



export const isTaskMatchingMember = (task, memberName) => {

  if (!task || !memberName) return false;

  const taskAssignee = task.assignee || task.employee || task.assigned_employee || '';

  if (!taskAssignee) return false;



  const tStr = String(taskAssignee).toLowerCase().trim();

  const mStr = String(memberName).toLowerCase().trim();

  if (tStr === mStr) return true;



  const tClean = tStr.replace(/[^a-z0-9]/g, '');

  const mClean = mStr.replace(/[^a-z0-9]/g, '');

  if (!tClean || !mClean) return false;



  if (tClean === mClean) return true;

  if (tClean.includes(mClean) || mClean.includes(tClean)) return true;



  const tEmailPrefix = tStr.split('@')[0].replace(/[^a-z0-9]/g, '');

  const mEmailPrefix = mStr.split('@')[0].replace(/[^a-z0-9]/g, '');

  if (tEmailPrefix === mClean || mEmailPrefix === tClean || tEmailPrefix === mEmailPrefix) return true;

  if (tEmailPrefix.length >= 4 && mClean.length >= 4) {

    if (tEmailPrefix.includes(mClean) || mClean.includes(tEmailPrefix)) return true;

  }



  const ignored = new Set(['com', 'org', 'net', 'admin', 'user', 'emp', 'mp-xglobal', 'mp-xglo', 'solutions']);

  const getTokens = (str) => str.split('@')[0].split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !ignored.has(w));



  const tTokens = getTokens(tStr);

  const mTokens = getTokens(mStr);



  for (const tTok of tTokens) {

    for (const mTok of mTokens) {

      if (tTok === mTok) return true;

      if (tTok.length >= 4 && mTok.length >= 4) {

        if (tTok.includes(mTok) || mTok.includes(tTok)) return true;

        if (tTok.slice(0, 5) === mTok.slice(0, 5)) return true;

      }

    }

  }



  return false;

};



export const calculateProjectOverallProgress = (project, projectTasks = []) => {

  if (!project) return 0;

  if (project.status === 'completed' || project.status === 'closed' || Boolean(project.isClosed)) {

    return 100;

  }



  const validTasks = (projectTasks || []).filter(Boolean);



  // If tasks are not added or all tasks are deleted, progress must be 0

  if (!validTasks.length) {

    return 0;

  }



  const teamList = parseAssignedTeam(project.team, project.teamMembers || project.team_members);



  if (teamList && teamList.length > 0) {

    const memberProgresses = teamList.map((m) => {

      const mName = typeof m === 'string' ? m : m?.name || '';

      const rawMemberTasks = validTasks.filter((tsk) => isTaskMatchingMember(tsk, mName));

      if (rawMemberTasks.length > 0) {

        const sum = rawMemberTasks.reduce((acc, t) => acc + getTaskProgressPercentage(t), 0);

        return Math.round(sum / rawMemberTasks.length);

      }

      // If no tasks are added or tasks were deleted for this member, progress is 0

      return 0;

    });



    const totalSum = memberProgresses.reduce((acc, p) => acc + p, 0);

    return Math.round(totalSum / memberProgresses.length);

  }



  const sum = validTasks.reduce((acc, t) => acc + getTaskProgressPercentage(t), 0);

  return Math.round(sum / validTasks.length);

};



/**

 * Access Control for Moving Tasks into Testing (Assign Tester) and Review (Assign Reviewer).

 * Permitted Roles:

 * 1. Admin (Super Admin / Admin)

 * 2. Manager of the project

 * 3. Lead of the project

 * 4. Assigned Team Member of the task

 */

export function canUserMoveToTestingOrReview(task, projectOrList, user) {

  if (!user || !task) return false;



  const userRole = String(user?.role || user?.job_role || user?.role_name || user?.designation || '').toUpperCase().trim();

  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'SUPERADMIN'].includes(userRole) || Boolean(user?.is_admin);

  if (isAdmin) return true;



  // Resolve project object

  let project = projectOrList;

  if (Array.isArray(projectOrList)) {

    const pName = String(task.projectName || task.project_association || task.project || task.project_name || '').toLowerCase().trim();

    const tPId = String(task.projectId || task.project_id || '').trim();

    project = projectOrList.find((p) => {

      const pId = String(p.id || p.project_id || p.rawId || '').trim();

      if (pId && tPId && pId === tPId) return true;

      const pTitle = String(p.title || p.project_title || p.name || '').toLowerCase().trim();

      return pName && pTitle && pTitle === pName;

    });

  }



  const uName = String(user?.name || user?.full_name || user?.username || '').toLowerCase().trim();

  const uEmail = String(user?.email || user?.corporate_email || user?.loginEmail || '').toLowerCase().trim();

  const uId = user?.id !== undefined && user?.id !== null ? String(user.id).toLowerCase().trim() : '';



  const matches = (val, idVal) => {

    if (!val && !idVal) return false;

    const s = String(val || '').toLowerCase().trim();

    const idS = idVal !== undefined && idVal !== null ? String(idVal).toLowerCase().trim() : '';

    if (uName && s && (s === uName || s.includes(uName) || uName.includes(s))) return true;

    if (uEmail && s && (s.includes(uEmail) || uEmail.includes(s))) return true;

    if (uId && idS && (idS === uId || idS.endsWith(uId))) return true;

    return false;

  };



  // 1. Manager of the project

  const isManager =

    Boolean(user?.is_manager || user?.is_project_manager) ||

    matches(project?.manager || project?.project_manager || task?.projectManager || task?.manager, project?.managerId) ||

    ['MANAGER', 'PROJECT MANAGER', 'PROJECT_MANAGER'].includes(userRole) ||

    userRole.includes('MANAGER');

  if (isManager) return true;



  // 2. Lead of the project

  const isLead =

    Boolean(user?.is_lead || user?.is_project_lead) ||

    matches(project?.lead || project?.project_lead || task?.projectLead || task?.lead, project?.leadId) ||

    ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD'].includes(userRole) ||

    userRole.includes('LEAD') ||

    userRole.includes('TL');

  if (isLead) return true;



  // 3. Assigned team member of the task

  const isTaskMember =

    (uName && isTaskMatchingMember(task, uName)) ||

    (uEmail && isTaskMatchingMember(task, uEmail)) ||

    matches(task?.assignee || task?.employee || task?.assigned_employee || task?.assigneeName, task?.employeeId || task?.assigneeId) ||

    (project && isProjectTeamMember(project, user));

  if (isTaskMember) return true;



  return false;

}



/**

 * Resolves all 4 stakeholder recipient groups when a task is moved to Completed:

 * 1. Admin

 * 2. Lead of the project

 * 3. Manager of the project

 * 4. Team members of the task

 */

export function resolveCompletedTaskRecipients(task, projectOrList = [], employeesList = [], currentUser = null) {

  if (!task) return { recipientsString: '', recipientsList: [], adminList: [], leadObj: null, managerObj: null, teamMembersList: [] };



  // 1. Resolve Project Object

  let project = projectOrList;

  if (Array.isArray(projectOrList)) {

    const pName = String(task.projectName || task.project_association || task.project || task.project_name || '').toLowerCase().trim();

    const tPId = String(task.projectId || task.project_id || '').toLowerCase().trim();

    project = projectOrList.find((p) => {

      const pId = String(p.id || p.rawId || p.project_id || '').toLowerCase().trim();

      if (pId && tPId && pId === tPId) return true;

      const pTitle = String(p.title || p.project_title || p.name || '').toLowerCase().trim();

      return pName && pTitle && (pTitle === pName || pTitle.includes(pName) || pName.includes(pTitle));

    });

  }



  const findEmployee = (targetStr) => {

    if (!targetStr || targetStr === 'Unassigned' || targetStr === 'None') return null;

    const s = String(targetStr).replace(/\[.*?\]/g, '').trim().toLowerCase();

    if (!s) return null;

    return (employeesList || []).find((e) => {

      const eName = String(e.name || e.full_name || '').toLowerCase().trim();

      const eId = String(e.empId || e.id || e.employee_id || '').toLowerCase().trim();

      const eEmail = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase().trim();

      return eName === s || eName.includes(s) || s.includes(eName) || eId === s || eEmail === s;

    });

  };



  const recipientEntries = [];



  // 1. Team members of the task

  const rawAssignees = String(task.assignee || task.employee || task.assigned_employee || task.assigneeName || task.assigned_to || '')

    .split(',')

    .map((n) => n.trim())

    .filter(Boolean);



  const teamMembersList = [];

  rawAssignees.forEach((assigneeStr) => {

    if (!assigneeStr || assigneeStr === 'Unassigned') return;

    const emp = findEmployee(assigneeStr);

    const email = emp?.email || emp?.corporate_email || emp?.loginEmail || (assigneeStr.includes('@') ? assigneeStr : '');

    const name = emp?.name || emp?.full_name || assigneeStr;

    teamMembersList.push({ name, email });

    if (email) {

      recipientEntries.push({ name, email, role: 'Task Team Member' });

    }

  });



  if (task.assigneeEmail && !recipientEntries.some((r) => r.email === task.assigneeEmail)) {

    recipientEntries.push({ name: rawAssignees[0] || 'Team Member', email: task.assigneeEmail, role: 'Task Team Member' });

  }



  // 2. Lead of the project

  const leadName = project?.lead || project?.project_lead || project?.lead_name || task.leadName || task.lead || '';

  let leadEmail = project?.leadEmail || project?.lead_email || task.leadEmail || '';

  if (!leadEmail && leadName) {

    const leadEmp = findEmployee(leadName);

    leadEmail = leadEmp?.email || leadEmp?.corporate_email || leadEmp?.loginEmail || '';

  }

  const leadObj = leadName || leadEmail ? { name: leadName || 'Project Lead', email: leadEmail } : null;

  if (leadEmail) {

    recipientEntries.push({ name: leadName || 'Project Lead', email: leadEmail, role: 'Project Lead' });

  }



  // 3. Manager of the project

  const managerName = project?.manager || project?.project_manager || project?.projectManager || project?.manager_name || task.managerName || task.manager || '';

  let managerEmail = project?.managerEmail || project?.manager_email || task.managerEmail || '';

  if (!managerEmail && managerName) {

    const mgrEmp = findEmployee(managerName);

    managerEmail = mgrEmp?.email || mgrEmp?.corporate_email || mgrEmp?.loginEmail || '';

  }

  const managerObj = managerName || managerEmail ? { name: managerName || 'Project Manager', email: managerEmail } : null;

  if (managerEmail) {

    recipientEntries.push({ name: managerName || 'Project Manager', email: managerEmail, role: 'Project Manager' });

  }



  // 4. Admin

  const adminList = [];

  const adminEmps = (employeesList || []).filter((e) => {

    const r = String(e.role || e.jobTitle || e.job_role || '').toLowerCase();

    return r.includes('admin') || Boolean(e.is_admin);

  });

  adminEmps.forEach((a) => {

    const aEmail = a.email || a.corporate_email || a.loginEmail;

    if (aEmail) {

      const aName = a.name || a.full_name || 'Administrator';

      adminList.push({ name: aName, email: aEmail });

      recipientEntries.push({ name: aName, email: aEmail, role: 'Admin' });

    }

  });



  if (adminList.length === 0) {

    if (currentUser?.role && String(currentUser.role).toLowerCase().includes('admin') && currentUser.email) {

      recipientEntries.push({ name: currentUser.name || 'Administrator', email: currentUser.email, role: 'Admin' });

      adminList.push({ name: currentUser.name || 'Administrator', email: currentUser.email });

    } else {

      recipientEntries.push({ name: 'Enterprise Administrator', email: 'admin@mp-xglobalsolutions.com', role: 'Admin' });

      adminList.push({ name: 'Enterprise Administrator', email: 'admin@mp-xglobalsolutions.com' });

    }

  }



  // Deduplicate entries by lower-case email

  const seenEmails = new Set();

  const uniqueFormattedRecipients = [];

  const uniqueEntries = [];



  recipientEntries.forEach((entry) => {

    const cleanMail = String(entry.email || '').trim().toLowerCase();

    if (!cleanMail || seenEmails.has(cleanMail)) return;

    seenEmails.add(cleanMail);

    uniqueEntries.push(entry);

    const displayName = entry.name && entry.name !== 'Unassigned' ? entry.name : '';

    uniqueFormattedRecipients.push(displayName ? `${displayName} <${entry.email}>` : entry.email);

  });



  return {

    recipientsString: uniqueFormattedRecipients.join(', '),

    recipientsList: uniqueEntries,

    adminList,

    leadObj,

    managerObj,

    teamMembersList,

  };

}





/**

 * Auto-generates sequential employee ID starting from MPX-EMP-0101

 * based on existing employee list.

 */

export function generateNextEmployeeId(employees = []) {

  const prefix = 'MPX-EMP-';

  let maxNum = 100;



  if (Array.isArray(employees)) {

    employees.forEach((emp) => {

      const id = String(emp?.empId || emp?.employee_id || emp?.id || '').trim().toUpperCase();

      if (id.startsWith(prefix)) {

        const numPart = parseInt(id.replace(prefix, ''), 10);

        if (!isNaN(numPart) && numPart > maxNum) {

          maxNum = numPart;

        }

      }

    });

  }



  const nextNum = maxNum + 1;

  return `${prefix}${String(nextNum).padStart(4, '0')}`;

}


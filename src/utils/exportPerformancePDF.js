import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import downloadFeedbackManager from './downloadFeedbackManager';

/**
 * Universal rounded rectangle fill for Canvas 2D contexts (bulletproof across all browsers)
 */
const fillRoundRect = (ctx, x, y, w, h, radius, fillStyle) => {
  ctx.fillStyle = fillStyle;
  const r = typeof radius === 'number' ? radius : (Array.isArray(radius) ? radius[0] : 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
};

/**
 * Loads the MP-X logo into an image data URL with a safe 400ms timeout
 */
const getLogoDataUrl = () => {
  return new Promise((resolve) => {
    let resolved = false;
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(null);
      }
    }, 400);

    try {
      const img = new Image();
      img.onload = () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 240;
          canvas.height = 280;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 240, 280);
            resolve(canvas.toDataURL('image/png'));
            return;
          }
        } catch {
          // fallback
        }
        resolve(null);
      };
      img.onerror = () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timer);
          resolve(null);
        }
      };
      img.src = '/logo.svg';
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
};

/**
 * Native vector MP-X Logo fallback drawn directly in jsPDF
 */
const drawVectorLogo = (doc, x = 14, y = 8) => {
  const navy = [11, 37, 98];
  const cyan = [0, 174, 239];

  // Cyan dot
  doc.setFillColor(...cyan);
  doc.circle(x + 9.5, y + 4.5, 2.2, 'F');

  // Navy Arch Emblem
  doc.setFillColor(...navy);
  doc.rect(x + 5.5, y + 7, 2.2, 11, 'F');
  doc.rect(x + 11.5, y + 7, 2.2, 11, 'F');
  doc.rect(x + 5.5, y + 7, 8.2, 2.2, 'F');
  doc.triangle(x + 7.7, y + 9.2, x + 9.6, y + 12, x + 11.5, y + 9.2, 'F');

  // "mp-x" Typography
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...navy);
  doc.text('mp-x', x + 5.5, y + 21.5);
};

/**
 * Draws the MP-X letterhead header & footer on a given page
 */
const drawLetterPadDecorations = (doc, logoDataUrl, pageNum, totalPages) => {
  const navy = [11, 37, 98]; // #0B2562
  const textMuted = [71, 85, 105]; // #475569

  // 1-4. Top Header Letterhead - Only drawn on the first page
  if (pageNum === 1) {
    // 1. Top-right angled royal blue accent polygon (matching the letter pad image)
    doc.setFillColor(0, 82, 204);
    doc.triangle(126, 0, 142, 16, 142, 0, 'F');
    doc.rect(142, 0, 68, 16, 'F');

    // Website & Email in white on top-right polygon
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('www.mp-xglobalsolutions.com', 204, 6.2, { align: 'right' });
    doc.text('Info@mp-xglobalsolutions.com', 204, 11.2, { align: 'right' });

    // 2. MP-X Logo on the left
    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, 'PNG', 14, 7.5, 18, 21);
      } catch {
        drawVectorLogo(doc, 14, 7.5);
      }
    } else {
      drawVectorLogo(doc, 14, 7.5);
    }

    // 3. Vertical dividing line
    doc.setDrawColor(0, 82, 204);
    doc.setLineWidth(0.8);
    doc.line(35.5, 8.5, 35.5, 29);

    // 4. Company Address & Official GSTN Details
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...navy);
    doc.text('MP-X GLOBAL SOLUTIONS PRIVATE LIMITED,', 38.5, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...textMuted);
    doc.text('2nd floor, Narasima complex, 1544/10,', 38.5, 16.5);
    doc.text('Kottaikalam street, Theni-625 531, Tamil Nadu-India', 38.5, 20.5);
    doc.text('GSTN number: 33FDGPB4794C1ZR', 38.5, 24.5);
  }

  // 5. Letterhead Footer
  const footerY = 286;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(14, footerY - 4, 196, footerY - 4);

  // Left: Web URL
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text('www.mp-xglobalsolutions.com', 14, footerY);

  // Center: Page numbering
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(`Page ${pageNum} of ${totalPages}`, 105, footerY, { align: 'center' });

  // Right: Email
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...textMuted);
  doc.text('Info@mp-xglobalsolutions.com', 196, footerY, { align: 'right' });
};

/**
 * Generates high-DPI HTML5 canvas image of Workforce Performance Pillars comparison chart
 */
const generatePillarsChartCanvas = (scoreRows) => {
  const canvas = document.createElement('canvas');
  const dpr = 2;
  const width = 800;
  const height = 290;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Border & container
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, width, height);

  // Chart Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Workforce Performance Pillars Comparison', 20, 28);

  ctx.fillStyle = '#64748b';
  ctx.font = '10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Leave & Attendance and Sprint Velocity benchmarks', 20, 44);

  // Legend
  const legendItems = [
    { label: 'Leave & Attendance (%)', color: '#10b981' },
    { label: 'Sprint Velocity (%)', color: '#f59e0b' },
  ];

  let legendX = width - 290;
  legendItems.forEach((item) => {
    fillRoundRect(ctx, legendX, 20, 10, 10, 2, item.color);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(item.label, legendX + 14, 29);
    legendX += 135;
  });

  // Plot Area
  const plotX = 45;
  const plotY = 62;
  const plotW = width - 65;
  const plotH = height - 100;

  // Horizontal Grid Lines & Y-axis labels
  const steps = [0, 25, 50, 75, 100];
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#94a3b8';

  steps.forEach((step) => {
    const y = plotY + plotH - (step / 100) * plotH;
    ctx.beginPath();
    ctx.moveTo(plotX, y);
    ctx.lineTo(plotX + plotW, y);
    ctx.stroke();
    ctx.fillText(`${step}%`, 12, y + 3);
  });

  // Limit items for clear rendering in the chart (up to 7 employees)
  const items = (scoreRows || []).slice(0, 7);
  if (items.length === 0) {
    return canvas.toDataURL('image/png');
  }

  const groupWidth = plotW / items.length;
  const barWidth = Math.min(22, (groupWidth - 24) / 2);

  items.forEach((item, idx) => {
    const groupCenter = plotX + idx * groupWidth + groupWidth / 2;
    const barBaseY = plotY + plotH;

    const scores = [
      { val: Number(item.attendance) || 0, color: '#10b981' },
      { val: Number(item.sprint) || 0, color: '#f59e0b' },
    ];

    scores.forEach((s, barIdx) => {
      const barH = (s.val / 100) * plotH;
      const barX = groupCenter - (2 * barWidth) / 2 + barIdx * barWidth;
      const barY = barBaseY - barH;

      fillRoundRect(ctx, barX, barY, barWidth - 2, barH, 2, s.color);

      // Mini value above bar if high enough
      if (barH > 18) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${s.val}`, barX + (barWidth - 2) / 2, barY + 11);
      }
    });

    // Employee label
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    const name = (item.fullName || item.name || 'Staff').split(' ')[0];
    ctx.fillText(name, groupCenter, barBaseY + 15);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '8px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const dept = (item.department || '').substring(0, 9);
    ctx.fillText(dept, groupCenter, barBaseY + 26);
  });

  ctx.textAlign = 'left';
  return canvas.toDataURL('image/png');
};

/**
 * Generates high-DPI HTML5 canvas image of Department Performance distribution chart
 */
const generateDepartmentChartCanvas = (departmentData) => {
  const canvas = document.createElement('canvas');
  const dpr = 2;
  const width = 800;
  const height = 230;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(dpr, dpr);

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Container stroke
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, width, height);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Department Performance Index', 20, 26);

  ctx.fillStyle = '#64748b';
  ctx.font = '10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Aggregated overall performance score grouped by business division', 20, 42);

  // Target Reference Line Legend
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.5;
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(width - 200, 30);
  ctx.lineTo(width - 170, 30);
  ctx.stroke();
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);

  ctx.fillStyle = '#475569';
  ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Target Baseline (75%)', width - 165, 33);

  const plotX = 45;
  const plotY = 58;
  const plotW = width - 65;
  const plotH = height - 90;

  // Grid
  const steps = [0, 25, 50, 75, 100];
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#94a3b8';

  steps.forEach((step) => {
    const y = plotY + plotH - (step / 100) * plotH;
    ctx.beginPath();
    ctx.moveTo(plotX, y);
    ctx.lineTo(plotX + plotW, y);
    ctx.stroke();
    ctx.fillText(`${step}%`, 14, y + 3);
  });

  // Target dashed line at 75%
  const targetY = plotY + plotH - 0.75 * plotH;
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.2;
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(plotX, targetY);
  ctx.lineTo(plotX + plotW, targetY);
  ctx.stroke();
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);

  const data = (departmentData || []).slice(0, 8);
  if (data.length === 0) {
    return canvas.toDataURL('image/png');
  }

  const slotW = plotW / data.length;
  const barW = Math.min(36, slotW * 0.55);

  data.forEach((item, idx) => {
    const score = Number(item.score) || 0;
    const barH = (score / 100) * plotH;
    const centerX = plotX + idx * slotW + slotW / 2;
    const barX = centerX - barW / 2;
    const barY = plotY + plotH - barH;

    const barColor = score >= 80 ? '#4f46e5' : score >= 65 ? '#6366f1' : '#f59e0b';
    fillRoundRect(ctx, barX, barY, barW, barH, 3, barColor);

    // Value badge above bar
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${score}%`, centerX, barY - 5);

    // Department Name
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 9px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const deptName = (item.name || item.department || 'Dept').length > 12
      ? `${(item.name || item.department || '').substring(0, 10)}..`
      : item.name || item.department || 'Dept';
    ctx.fillText(deptName, centerX, plotY + plotH + 15);
  });

  ctx.textAlign = 'left';
  return canvas.toDataURL('image/png');
};

/**
 * Main export function to generate and download the Performance PDF Document
 */
export const exportPerformancePDF = async (options = {}) => {
  const {
    scoreRows = [],
    rankingRows = [],
    departmentData = [],
    metrics = {},
    timeframe = 'Quarterly',
    filterType = 'all',
    selectedCount = 0,
  } = options;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Pre-load MP-X logo
  const logoDataUrl = await getLogoDataUrl();

  // Generate visual chart images safely
  let pillarsChartImg = null;
  try {
    pillarsChartImg = generatePillarsChartCanvas(rankingRows || scoreRows);
  } catch (chartErr) {
    console.warn('Could not generate pillars chart:', chartErr);
  }

  let departmentChartImg = null;
  try {
    departmentChartImg = generateDepartmentChartCanvas(departmentData);
  } catch (deptErr) {
    console.warn('Could not generate department chart:', deptErr);
  }

  const navy = [11, 37, 98];
  const emerald = [16, 185, 129];
  const indigo = [99, 102, 241];
  const amber = [245, 158, 11];

  // Generous breathing space below the MP-X letterhead header before starting content
  let currentY = 48;

  // Title & Metadata Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...navy);
  doc.text('WORKFORCE PERFORMANCE & KPI AUDIT REPORT', 14, currentY);

  currentY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const scopeText =
    filterType === 'selected'
      ? `Scope: Selected Workforce (${selectedCount} staff members)`
      : `Scope: Comprehensive Workforce (${scoreRows.length} staff members)`;
  doc.text(
    `Cadence: ${timeframe}  |  ${scopeText}  |  Generated: ${new Date().toLocaleDateString('en-US', {
 timeZone: 'Asia/Kolkata',      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })}`,
    14,
    currentY
  );

  currentY += 7;

  // Executive KPI Summary Cards (3 Cards across width 182mm)
  const cardW = 58;
  const cardH = 20;
  const cardGap = 4;
  const startX = 14;

  const kpis = [
    {
      title: 'Overall Score',
      value: `${metrics.workforceOverall || 0}/100`,
      color: navy,
      sub: metrics.deltas?.overall?.text || 'Target: >= 75',
    },
    {
      title: 'Leave & Attendance',
      value: `${metrics.workforceAttendance || 0}%`,
      color: emerald,
      sub: metrics.deltas?.attendance?.text || 'Operational KPI',
    },
    {
      title: 'Sprint Velocity',
      value: `${metrics.workforceSprint || 0}%`,
      color: amber,
      sub: metrics.deltas?.sprint?.text || 'Task Completion',
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = startX + idx * (cardW + cardGap);
    // Box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, currentY, cardW, cardH, 2, 2, 'FD');

    // Color top bar
    doc.setFillColor(...kpi.color);
    doc.rect(x, currentY, cardW, 1.2, 'F');

    // Title
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.title, x + 3, currentY + 5.5);

    // Value
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...kpi.color);
    doc.text(kpi.value, x + 3, currentY + 11.5);

    // Subtitle
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(148, 163, 184);
    doc.text(kpi.sub, x + 3, currentY + 16.5);
  });

  currentY += cardH + 7;

  // Visual Chart 1: Workforce Performance Pillars Comparison Chart
  if (pillarsChartImg) {
    try {
      const chartWidth = 182;
      const chartHeight = 65;
      doc.addImage(pillarsChartImg, 'PNG', 14, currentY, chartWidth, chartHeight);
      currentY += chartHeight + 6;
    } catch (err) {
      console.warn('Error adding pillars chart to PDF:', err);
    }
  }

  // Visual Chart 2: Department Performance Index Chart
  if (departmentChartImg && departmentData && departmentData.length > 0) {
    try {
      const chartWidth = 182;
      const chartHeight = 52;
      doc.addImage(departmentChartImg, 'PNG', 14, currentY, chartWidth, chartHeight);
      currentY += chartHeight + 6;
    } catch (err) {
      console.warn('Error adding department chart to PDF:', err);
    }
  }

  // Executive Insights Summary Box (Page 1 bottom)
  if (currentY + 28 < 275) {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(14, currentY, 182, 21, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...navy);
    doc.text('Key Observations & Telemetry Insights:', 18, currentY + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `• Workforce Attendance & Compliance: Currently stabilized at ${metrics.workforceAttendance || 0}%.`,
      18,
      currentY + 11
    );
    doc.text(
      `• Sprint Execution: Sprint task completion velocity is maintaining ${metrics.workforceSprint || 0}%.`,
      18,
      currentY + 16
    );
  }

  // Add Page 2 for Detailed Employee Performance Scorecard
  doc.addPage();
  currentY = 16;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...navy);
  doc.text('EMPLOYEE PERFORMANCE AUDIT & SCORECARD', 14, currentY);

  currentY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Detailed metrics breakdown across Attendance and Sprint Execution.',
    14,
    currentY
  );

  currentY += 6;

  // Build Scorecard Table Data
  const sourceRows = rankingRows && rankingRows.length > 0 ? rankingRows : scoreRows;
  const tableData = sourceRows.map((row, idx) => {
    const rating =
      row.overall >= 90
        ? 'Excellent'
        : row.overall >= 75
        ? 'Good'
        : row.overall >= 60
        ? 'Satisfactory'
        : 'Needs Focus';

    return [
      idx + 1,
      row.fullName || row.name || 'Staff Member',
      row.id || row.employee_id || 'N/A',
      row.department || 'General',
      `${row.attendance || 0}%`,
      `${row.sprint || 0}%`,
      `${row.overall || 0}/100`,
      rating,
    ];
  });

  const tableOptions = {
    startY: currentY,
    head: [
      [
        '#',
        'Employee Name',
        'Staff ID',
        'Department',
        'Attendance',
        'Sprint Velocity',
        'Overall Score',
        'Evaluation',
      ],
    ],
    body: tableData,
    theme: 'striped',
    margin: { top: 16, bottom: 22, left: 14, right: 14 },
    headStyles: {
      fillColor: navy,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 40, fontStyle: 'bold' },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 26 },
      4: { cellWidth: 22, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
      7: { cellWidth: 24, halign: 'center' },
    },
    didParseCell: (data) => {
      // Colorize ratings in column 7
      if (data.section === 'body' && data.column.index === 7) {
        const val = String(data.cell.raw || '');
        if (val === 'Excellent') {
          data.cell.styles.textColor = [16, 185, 129];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Good') {
          data.cell.styles.textColor = [99, 102, 241];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Satisfactory') {
          data.cell.styles.textColor = [245, 158, 11];
        } else {
          data.cell.styles.textColor = [239, 68, 68];
        }
      }
    },
  };

  if (typeof autoTable === 'function') {
    autoTable(doc, tableOptions);
  } else if (typeof doc.autoTable === 'function') {
    doc.autoTable(tableOptions);
  }

  // Apply Letterhead & Footer to ALL pages in the document
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawLetterPadDecorations(doc, logoDataUrl, i, totalPages);
  }

  // Save the PDF with fallback
  const filename = `MP-X_Performance_Report_${filterType}_${timeframe.toLowerCase()}_${
    new Date().toISOString().split('T')[0]
  }.pdf`;
  const retryFn = () => exportPerformancePDF(options);
  const downloadId = downloadFeedbackManager.startDownload({ filename, retryFn });

  try {
    doc.save(filename);
    downloadFeedbackManager.completeDownload(downloadId, filename);
  } catch (saveErr) {
    console.warn('Standard doc.save failed, triggering blob download fallback:', saveErr);
    try {
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = blobUrl;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      setTimeout(() => {
        document.body.removeChild(downloadLink);
        URL.revokeObjectURL(blobUrl);
      }, 1000);
      downloadFeedbackManager.completeDownload(downloadId, filename);
    } catch (fallbackErr) {
      console.error('Failed to export Performance PDF:', fallbackErr);
      downloadFeedbackManager.failDownload(downloadId, fallbackErr, filename, retryFn);
      throw fallbackErr;
    }
  }
};

export default exportPerformancePDF;

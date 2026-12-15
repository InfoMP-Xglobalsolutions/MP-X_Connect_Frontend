import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency } from './formatCurrency';
import { parseCommentData, deduplicateComments, parseAssignedTeam, getKanbanTaskId, calculateProjectOverallProgress, getKanbanBoardColumns, normalizeTaskStatusId, getKanbanColumnCardStyle } from './helpers';
import { toFrontendStatus } from '../services/taskService';

export const formatPdfCurrency = (amount) => {
  if (amount === undefined || amount === null || isNaN(amount)) return 'Rs. 0.00';
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Loads the MP-X logo into an image data URL with a safe timeout
 */
export const getLogoDataUrl = () => {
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
const drawVectorLogo = (doc, x = 14, y = 7.5) => {
  const navy = [11, 37, 98];   // #0B2562
  const cyan = [0, 174, 239];  // #00AEEF

  // Cyan dot
  doc.setFillColor(...cyan);
  doc.circle(x + 9.5, y + 3.5, 2.2, 'F');

  // Navy Arch Emblem
  doc.setFillColor(...navy);
  doc.rect(x + 5.5, y + 6, 2.2, 11, 'F');
  doc.rect(x + 11.5, y + 6, 2.2, 11, 'F');
  doc.rect(x + 5.5, y + 6, 8.2, 2.2, 'F');
  doc.triangle(x + 7.7, y + 8.2, x + 9.6, y + 11, x + 11.5, y + 8.2, 'F');

  // "mp-x" Typography
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...navy);
  doc.text('mp-x', x + 5.5, y + 20.5);
};

/**
 * Applies the official MP-X Global Solutions Letterhead Pad template
 * (Top-Right royal blue angled shape with web/email, Company Logo, Address with GSTN, Vertical divider, and Footer)
 */
export const applyMPXLetterhead = (doc, reportTitle = 'MP-X EXECUTIVE REPORT', logoDataUrl = null) => {
  const totalPages = doc.internal.getNumberOfPages();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    if (i === 1) {
      // 1. Top Right Royal Blue Angled Accent Banner (First Page Only)
      doc.setFillColor(0, 82, 204); // Royal Blue #0052cc
      doc.rect(145, 0, 65, 24, 'F');
      doc.triangle(120, 0, 145, 0, 145, 24, 'F');

      // Text inside Top Right Royal Blue Accent Box (First Page Only)
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text('www.mp-xglobalsolutions.com', 204, 9, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.text('Info@mp-xglobalsolutions.com', 204, 16, { align: 'right' });

      // 2. Top Left Logo Symbol (First Page Only)
      if (logoDataUrl) {
        try {
          doc.addImage(logoDataUrl, 'PNG', 13, 6.5, 17, 20.5);
        } catch {
          drawVectorLogo(doc, 14, 7.5);
        }
      } else {
        drawVectorLogo(doc, 14, 7.5);
      }

      // Vertical Blue Divider Line (First Page Only)
      doc.setDrawColor(0, 82, 204);
      doc.setLineWidth(0.8);
      doc.line(33, 6.5, 33, 27.5);

      // Company Header Text (First Page Only)
      doc.setTextColor(15, 23, 42); // Dark slate
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('MP-X GLOBAL SOLUTIONS PRIVATE LIMITED,', 36, 10.5);

      doc.setTextColor(71, 85, 105); // Slate
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text('2nd floor, Narasima complex, 1544/10,', 36, 14.5);
      doc.text('Kottaikalam street, Theni-625 531, Tamil Nadu-India', 36, 18.5);
      doc.text('GSTN number: 33FDGPB4794C1ZR', 36, 22.5);

      // Header Separator Line (First Page Only)
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(14, 29.5, 196, 29.5);

      // Document Title & Page Badge Bar on First Page
      doc.setFillColor(241, 245, 249);
      doc.rect(14, 31, 182, 6.5, 'F');
      doc.setTextColor(0, 82, 204);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(reportTitle.toUpperCase(), 16, 35.3);

      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(`Page 1 of ${totalPages}`, 194, 35.3, { align: 'right' });
    } else {
      // Subsequent Pages (Page 2, 3, etc.) - Clean running title bar without letterhead logo, address, GSTN, or blue banner
      doc.setFillColor(241, 245, 249);
      doc.rect(14, 10, 182, 6.5, 'F');
      doc.setTextColor(0, 82, 204);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(reportTitle.toUpperCase(), 16, 14.3);

      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(`Page ${i} of ${totalPages}`, 194, 14.3, { align: 'right' });

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(14, 18, 196, 18);
    }

    // Footer Separator Line (on all pages)
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(14, 281, 196, 281);

    // Footer Info (on all pages)
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('www.mp-xglobalsolutions.com', 14, 286);
    doc.text('info@mp-xglobalsolutions.com', 196, 286, { align: 'right' });
  }
};

/**
 * Export Single Project Comprehensive Audit Report (in MP-X Pad Format with Extended Content)
 */
export const exportProjectPDF = async (project, comments = [], documents = [], tasks = [], chartImage = null, logoDataUrl = null) => {
  if (!project) return;

  const doc = new jsPDF();
  const primaryColor = [0, 82, 204]; // MP-X Royal Blue
  const isClosed = project.status === 'completed' || project.status === 'closed' || Boolean(project.isClosed);

  if (!logoDataUrl) {
    try {
      logoDataUrl = await getLogoDataUrl();
    } catch {
      logoDataUrl = null;
    }
  }

  let currentY = 41;

  const addSectionHeader = (stepNum, titleText) => {
    if (currentY > 245) {
      doc.addPage();
      currentY = 22;
    }
    doc.setFillColor(241, 245, 249);
    doc.rect(14, currentY, 182, 7, 'F');
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`SECTION ${stepNum}: ${titleText.toUpperCase()}`, 16, currentY + 5);
    currentY += 10;
  };

  const addNarrativeBox = (titleText, bodyText) => {
    if (currentY > 245) {
      doc.addPage();
      currentY = 22;
    }
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(titleText, 16, currentY);
    currentY += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const splitText = doc.splitTextToSize(bodyText, 180);
    doc.text(splitText, 16, currentY);
    currentY += splitText.length * 3.8 + 4;
  };

  // 1. PROJECT OVERVIEW & STRATEGIC SCOPE
  addSectionHeader(1, 'Project Overview & Strategic Scope');
  
  const overallProgressVal = calculateProjectOverallProgress(project, tasks);

  const overviewNarrative = `This comprehensive executive audit report documents the lifecycle performance, delivery progress, technical velocity, and capital burn for '${project.title || 'Initiative'}'. Managed under MP-X Global Solutions enterprise management standards, this project is executed with rigorous governance across milestones, architecture quality, client expectations, and budget discipline.`;
  addNarrativeBox('Executive Scope & Objective Statement:', overviewNarrative);

  const overviewRows = [
    [
      { content: 'Project Title:', styles: { fontStyle: 'bold' } },
      project.title || 'Untitled Initiative',
      { content: 'Project Code / ID:', styles: { fontStyle: 'bold' } },
      project.project_id || project.code || project.id || 'MPX-PRJ-001',
    ],
    [
      { content: 'Client / Account:', styles: { fontStyle: 'bold' } },
      project.client || 'General Corporate Account',
      { content: 'Project Lead:', styles: { fontStyle: 'bold' } },
      project.lead || 'Unassigned / Lead Team',
    ],
    [
      { content: 'Manager / Reviewer:', styles: { fontStyle: 'bold' } },
      project.manager || project.reviewerName || project.reviewer || 'Executive Oversight',
      { content: 'Execution Status:', styles: { fontStyle: 'bold' } },
      isClosed ? 'COMPLETED & CLOSED' : String(project.status || 'in_progress').replace('_', ' ').toUpperCase(),
    ],
    [
      { content: 'Priority Tier:', styles: { fontStyle: 'bold' } },
      String(project.priority || 'medium').toUpperCase(),
      { content: 'Overall Progress:', styles: { fontStyle: 'bold' } },
      `${overallProgressVal}% Complete`,
    ],
    [
      { content: 'Target Timeline:', styles: { fontStyle: 'bold' } },
      `${project.startDate || '—'} to ${project.deadline || project.dueDate || '—'}`,
      { content: 'Budget Allocation:', styles: { fontStyle: 'bold' } },
      formatPdfCurrency(Number(project.budget) || 0),
    ],
    [
      { content: 'Project Description / Scope:', styles: { fontStyle: 'bold' } },
      { content: project.description || 'Full-stack enterprise solution development including system design, API integration, UI engineering, and quality assurance.', colSpan: 3 },
    ],
  ];

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    body: overviewRows,
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59], overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 38, textColor: [100, 116, 139] },
      1: { cellWidth: 53 },
      2: { cellWidth: 38, textColor: [100, 116, 139] },
      3: { cellWidth: 53 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 2. DELIVERY & CAPITAL BURN ANALYSIS
  addSectionHeader(2, 'Delivery & Financial Capital Burn');
  const budgetVal = Number(project.budget) || 0;
  const spentVal = Number(project.spent) || 0;
  const remainingVal = Math.max(0, budgetVal - spentVal);
  const burnRate = budgetVal > 0 ? ((spentVal / budgetVal) * 100).toFixed(1) : 0;

  const financialNarrative = `Financial governance analysis confirms a total approved baseline budget of ${formatPdfCurrency(budgetVal)}, with cumulative capital expenditures recorded at ${formatPdfCurrency(spentVal)} (${burnRate}% burn rate). ${
    spentVal > budgetVal && budgetVal > 0
      ? 'WARNING: Current expenditure exceeds the approved baseline allocation. Budget optimization and review are recommended.'
      : `The remaining financial buffer of ${formatPdfCurrency(remainingVal)} is sufficient to meet upcoming operational milestones and sprint deliverables.`
  }`;
  addNarrativeBox('Capital Allocation & Financial Commentary:', financialNarrative);

  const burnRows = [
    [
      { content: 'Total Approved Budget:', styles: { fontStyle: 'bold' } },
      formatPdfCurrency(budgetVal),
      { content: 'Capital Spent to Date:', styles: { fontStyle: 'bold' } },
      formatPdfCurrency(spentVal),
    ],
    [
      { content: 'Remaining Capital Balance:', styles: { fontStyle: 'bold' } },
      formatPdfCurrency(remainingVal),
      { content: 'Recorded Time Taken:', styles: { fontStyle: 'bold' } },
      project.timeTaken || 'In Progress',
    ],
  ];

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    body: burnRows,
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59], overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 38, textColor: [100, 116, 139] },
      1: { cellWidth: 53 },
      2: { cellWidth: 38, textColor: [100, 116, 139] },
      3: { cellWidth: 53 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 3. TASK PERFORMANCE & ENGINEERING VELOCITY
  addSectionHeader(3, 'Task Performance & Sprint Engineering Velocity');
  const taskList = Array.isArray(tasks) ? tasks : [];
  const currentKanbanCols = getKanbanBoardColumns();
  const getStatusCat = (t) => normalizeTaskStatusId(t, currentKanbanCols);

  const doneColId = currentKanbanCols.find(c => c.id === 'done' || c.title?.toLowerCase().includes('complet'))?.id || 'done';
  const doneCount = taskList.filter((t) => getStatusCat(t) === doneColId).length;
  const totalTaskCount = taskList.length;
  const taskCompRate = totalTaskCount > 0 ? Math.round((doneCount / totalTaskCount) * 100) : Number(project.progress) || 0;

  const colCounts = currentKanbanCols.map((c) => ({
    title: c.title,
    count: taskList.filter((t) => getStatusCat(t) === c.id).length,
  }));

  const velocityNarrative = `Engineering velocity metrics track task execution across sprint iterations. Out of ${totalTaskCount || 'active'} tracked work units, ${doneCount} tasks have completed full verification (${taskCompRate}% completion rate). ${colCounts.map(c => `${c.title}: ${c.count}`).join(' | ')}`;
  addNarrativeBox('Sprint Throughput & Delivery Pace:', velocityNarrative);

  const taskPerfHeader = ['Total Tasks', ...colCounts.map(c => c.title), 'Completion Rate'];
  const taskPerfValues = [`${totalTaskCount}`, ...colCounts.map(c => `${c.count}`), `${taskCompRate}%`];
  const taskPerfRows = [taskPerfHeader, taskPerfValues];

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    head: [taskPerfRows[0]],
    body: [taskPerfRows[1]],
    theme: 'striped',
    headStyles: { fillStyle: 'F', fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    styles: { fontSize: 8, cellPadding: 2.5, halign: 'center', overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 26 },
      1: { cellWidth: 26 },
      2: { cellWidth: 26 },
      3: { cellWidth: 26 },
      4: { cellWidth: 26 },
      5: { cellWidth: 26 },
      6: { cellWidth: 26 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 4;

  if (taskList.length > 0) {
    const taskBreakdownRows = taskList.map((t, idx) => {
      const formattedTaskId = getKanbanTaskId(t, taskList, [project]) || t.task_id || t.id || `TSK-${String(idx + 1).padStart(2, '0')}`;
      const catId = getStatusCat(t);
      const matchedCol = currentKanbanCols.find(c => c.id === catId);
      const statusLabel = matchedCol?.title || matchedCol?.id || 'To Do';
      return [
        formattedTaskId,
        t.title || t.task_title || 'Untitled Task',
        t.assignee || t.employee || 'Unassigned',
        String(t.priority || 'medium').toUpperCase(),
        statusLabel,
      ];
    });

    autoTable(doc, {
      startY: currentY,
      margin: { top: 22, bottom: 20, left: 14, right: 14 },
      head: [['Task ID', 'Task Title', 'Assigned Engineer', 'Priority', 'Status']],
      body: taskBreakdownRows,
      theme: 'striped',
      headStyles: { fillStyle: 'F', fillColor: [71, 85, 105], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
      styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 65 },
        2: { cellWidth: 42 },
        3: { cellWidth: 22 },
        4: { cellWidth: 28 },
      },
    });
    currentY = doc.lastAutoTable.finalY + 6;
  } else {
    currentY += 2;
  }

  // 4. RESOURCE ALLOCATION & TEAM PERFORMANCE
  addSectionHeader(4, 'Resource Allocation & Team Performance');
  const teamListSection = parseAssignedTeam(project.team, project.teamMembers || project.team_members);

  const resourceNarrative = `Engineering resources and domain specialists are deployed to ensure cross-functional execution. Dedicated personnel oversee system architecture, frontend engineering, backend API pipelines, database management, and client sign-off validation.`;
  addNarrativeBox('Workforce Deployment & Lead Supervision:', resourceNarrative);

  if (teamListSection.length > 0) {
    const teamRows = teamListSection.map((member, index) => [
      index + 1,
      typeof member === 'string' ? member : member.name || 'Team Member',
      typeof member === 'object' ? member.role || 'Software Engineer' : 'Specialist',
      'Active & Fully Assigned',
    ]);

    autoTable(doc, {
      startY: currentY,
      margin: { top: 22, bottom: 20, left: 14, right: 14 },
      head: [['#', 'Employee / Specialist Name', 'Assigned Engineering Role', 'Allocation Status']],
      body: teamRows,
      theme: 'striped',
      headStyles: { fillStyle: 'F', fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 60 },
        2: { cellWidth: 60 },
        3: { cellWidth: 50, halign: 'center' },
      },
    });
    currentY = doc.lastAutoTable.finalY + 6;
  } else {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('General engineering pool assigned. Detailed team roster managed under central workforce pool.', 16, currentY + 3);
    currentY += 8;
  }

  // 5. RISK ASSESSMENT & MITIGATION STRATEGIES
  addSectionHeader(5, 'Risk Assessment & Mitigation Protocols');
  const isBudgetRisk = spentVal > budgetVal && budgetVal > 0;
  const isDelayRisk = !isClosed && (project.deadline || project.dueDate) && new Date(project.deadline || project.dueDate) < new Date();
  const riskStatus = isBudgetRisk || isDelayRisk ? 'HIGH RISK' : 'LOW / NORMAL RISK';

  const riskNarrative = `Comprehensive risk profiling identifies operational factors impacting delivery. ${
    isBudgetRisk ? 'Budget overrun risk is elevated due to capital spending exceeding baseline limits.' : 'Budget compliance is within normal thresholds.'
  } ${
    isDelayRisk ? 'Schedule adherence indicates a potential delay risk past the target deadline date.' : 'Schedule adherence is on track with target milestones.'
  } Proactive mitigation strategies include sprint re-prioritization, quality assurance acceleration, and scope optimization.`;
  addNarrativeBox('Executive Risk Analysis & Governance Notes:', riskNarrative);

  const riskRows = [
    [
      { content: 'Overall Risk Level:', styles: { fontStyle: 'bold' } },
      riskStatus,
      { content: 'Capital Overrun Warning:', styles: { fontStyle: 'bold' } },
      isBudgetRisk ? 'YES — Budget baseline exceeded' : 'NO — Within financial parameters',
    ],
    [
      { content: 'Schedule Adherence:', styles: { fontStyle: 'bold' } },
      isDelayRisk ? 'DELAY RISK — Action required' : 'ON SCHEDULE — Target timeline met',
      { content: 'Pending Testing Bottlenecks:', styles: { fontStyle: 'bold' } },
      `${reviewCount} tasks currently in review & testing`,
    ],
  ];

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    body: riskRows,
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59], overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 40, textColor: [100, 116, 139] },
      1: { cellWidth: 51 },
      2: { cellWidth: 40, textColor: [100, 116, 139] },
      3: { cellWidth: 51 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 6. COMPREHENSIVE DOCUMENTS, ASSETS & ACTIVITY LOGS
  addSectionHeader(6, 'Documents, Assets & Activity Trail');

  const docNarrative = `The project documentation repository stores technical architecture designs, requirement specifications, client sign-off agreements, and archive packages. All uploaded files undergo version control and verification by the project lead.`;
  addNarrativeBox('Project Document Repository & Specifications:', docNarrative);

  // Subsection 6.1: Attached Documents Catalog
  const docRows = (documents || []).map((d, idx) => {
    const fileName = d.file_name || d.name || d.filename || d.title || `Document_Asset_${idx + 1}`;
    const category = d.category || d.type || d.file_type || (String(fileName).endsWith('.zip') ? 'ZIP Archive' : 'Documentation');
    const uploadedBy = d.uploaded_by || d.author || d.uploader || project.lead || 'Project Lead';
    const dateStr = d.created_at || d.uploaded_at || d.date
      ? new Date(d.created_at || d.uploaded_at || d.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })
      : '—';
    const desc = d.description || d.purpose || (String(fileName).endsWith('.zip') ? 'Source code and archive release package' : 'Technical deliverable specification document');
    return [idx + 1, fileName, category, `${uploadedBy} (${dateStr})`, desc];
  });

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    head: [['#', 'Document File Name', 'Category / Type', 'Uploaded By & Date', 'Document Purpose & Scope']],
    body: docRows.length > 0 ? docRows : [['—', 'No attached files uploaded for this project.', '—', '—', 'Repository contains baseline project specifications.']],
    theme: 'striped',
    headStyles: { fillStyle: 'F', fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 50 },
      2: { cellWidth: 30 },
      3: { cellWidth: 42 },
      4: { cellWidth: 50 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // Subsection 6.2: Project Comments, Discussion Notes & Activity Trail
  if (currentY > 235) {
    doc.addPage();
    currentY = 22;
  }

  const commentNarrative = `The activity trail records project updates, milestone reviews, change management logs, and engineering discussions logged by team leads and project contributors.`;
  addNarrativeBox('Engineering Activity Logs & Discussion Notes:', commentNarrative);

  const cleanComments = deduplicateComments(comments || []);
  const commentRows = cleanComments.map((c, idx) => {
    const author = c.author_name || c.author || c.user_name || c.userName || 'Team Member';
    const dateVal = c.updated_at || c.created_at || c.date || c.timestamp;
    const dateStr = dateVal
      ? `${new Date(dateVal).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}${c.is_edited || c.edited ? ' (edited)' : ''}`
      : '—';
    const { cleanText, imageUrl } = parseCommentData(c);
    let msg = cleanText || '—';
    if (imageUrl) {
      msg = cleanText ? `${cleanText} [Attachment: Image]` : '[Attachment: Image]';
    }
    return [idx + 1, author, dateStr, msg];
  });

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    head: [['#', 'Author / Member', 'Timestamp', 'Full Activity Log & Discussion Note']],
    body: commentRows.length > 0 ? commentRows : [['—', 'No activity comments recorded.', '—', 'Project activity logged in automated sprint history.']],
    theme: 'striped',
    headStyles: { fillStyle: 'F', fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 40 },
      2: { cellWidth: 35 },
      3: { cellWidth: 97 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 7. PROJECT CLOSURE & DELIVERABLES RATIONALE
  addSectionHeader(7, 'Project Closure & Deliverables Rationale');
  
  const closureNarrative = `Project closure verification evaluates deliverable completion, client sign-off status, and transition into maintenance/operations. ${
    isClosed
      ? 'This project has formally met all milestone acceptance criteria and is closed and archived in the enterprise directory.'
      : 'This initiative is active and undergoing continuous engineering sprints towards final client sign-off.'
  }`;
  addNarrativeBox('Formal Closure Rationale & Maintenance SLA:', closureNarrative);

  const closureRows = [
    [
      { content: 'Formal Closure Status:', styles: { fontStyle: 'bold' } },
      isClosed ? 'CLOSED & OFFICIALLY COMPLETED' : 'ACTIVE / IN-PROGRESS INITIATIVE',
      { content: 'Recorded Progress:', styles: { fontStyle: 'bold' } },
      `${Number(project.progress) || 0}% Complete`,
    ],
    [
      { content: 'Final Capital Spent:', styles: { fontStyle: 'bold' } },
      formatPdfCurrency(spentVal),
      { content: 'Completion Duration:', styles: { fontStyle: 'bold' } },
      project.timeTaken || 'In Active Development',
    ],
    [
      { content: 'Closing Rationale & Notes:', styles: { fontStyle: 'bold' } },
      { content: project.closeComments || project.description || 'Active initiative progressing according to baseline project plan.', colSpan: 3 },
    ],
  ];

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    body: closureRows,
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59], overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 40, textColor: [100, 116, 139] },
      1: { cellWidth: 51 },
      2: { cellWidth: 40, textColor: [100, 116, 139] },
      3: { cellWidth: 51 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 8. VISUAL PERFORMANCE CHARTS
  if (chartImage) {
    if (currentY > 180) {
      doc.addPage();
      currentY = 22;
    }
    addSectionHeader(8, 'Visual Performance & Budget Graph Charts');
    try {
      doc.addImage(chartImage, 'PNG', 14, currentY, 182, 75);
      currentY += 80;
    } catch (e) {
      console.error('Error adding chart image to PDF:', e);
    }
  }

  // Stamp MP-X Letterhead Pad header and footer on all pages
  applyMPXLetterhead(doc, `STRATEGIC PROJECT AUDIT REPORT — ${project.project_id || project.code || project.id || 'MPX-PRJ-001'}`, logoDataUrl);

  const cleanTitle = (project.title || 'Project').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`${cleanTitle}_Structured_Report.pdf`);
};

/**
 * Export Overall / Portfolio Executive Report (in MP-X Pad Format with All Project Details)
 */
export const exportOverallReportPDF = async (projects = [], categoryTitle = 'All Projects', timePeriod = 'all', chartImage = null, logoDataUrl = null) => {
  const doc = new jsPDF();
  const primaryColor = [0, 82, 204]; // MP-X Royal Blue

  if (!logoDataUrl) {
    try {
      logoDataUrl = await getLogoDataUrl();
    } catch {
      logoDataUrl = null;
    }
  }

  let currentY = 41;

  const addSectionHeader = (stepNum, titleText) => {
    if (currentY > 245) {
      doc.addPage();
      currentY = 22;
    }
    doc.setFillColor(241, 245, 249);
    doc.rect(14, currentY, 182, 7, 'F');
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`SECTION ${stepNum}: ${titleText.toUpperCase()}`, 16, currentY + 5);
    currentY += 10;
  };

  const addNarrativeBox = (titleText, bodyText) => {
    if (currentY > 245) {
      doc.addPage();
      currentY = 22;
    }
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(titleText, 16, currentY);
    currentY += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const splitText = doc.splitTextToSize(bodyText, 180);
    doc.text(splitText, 16, currentY);
    currentY += splitText.length * 3.8 + 4;
  };

  const totalProjects = projects.length;
  const totalBudget = projects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
  const totalSpent = projects.reduce((sum, p) => sum + (Number(p.spent) || 0), 0);
  const remainingBudget = Math.max(0, totalBudget - totalSpent);
  const burnRate = totalBudget > 0 ? ((totalSpent / totalBudget) * 100).toFixed(1) : 0;

  const completedCount = projects.filter((p) => p.status === 'completed' || p.status === 'closed' || p.isClosed).length;
  const inProgressCount = projects.filter((p) => p.status === 'in_progress' && !p.isClosed).length;
  const upcomingCount = projects.filter((p) => (p.status === 'on_hold' || p.status === 'pending') && !p.isClosed).length;
  const avgProgress = totalProjects > 0
    ? Math.round(projects.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) / totalProjects)
    : 0;

  // 1. PORTFOLIO EXECUTIVE SUMMARY
  addSectionHeader(1, 'Portfolio Executive Summary');

  const portfolioNarrative = `This enterprise portfolio report summarizes strategic project performance, resource allocation, and financial burn across ${totalProjects} project initiatives under '${categoryTitle}'. MP-X Global Solutions maintains strict governance over project delivery schedules, capital expenditure limits, and technical milestone achievement.`;
  addNarrativeBox('Portfolio Executive Overview:', portfolioNarrative);

  const summaryRows = [
    [
      { content: 'Scope Category:', styles: { fontStyle: 'bold' } },
      categoryTitle,
      { content: 'Time Period Filter:', styles: { fontStyle: 'bold' } },
      timePeriod.toUpperCase(),
    ],
    [
      { content: 'Total Projects:', styles: { fontStyle: 'bold' } },
      `${totalProjects} Initiatives`,
      { content: 'Delivery Breakdown:', styles: { fontStyle: 'bold' } },
      `${completedCount} Completed | ${inProgressCount} In Progress | ${upcomingCount} Upcoming`,
    ],
    [
      { content: 'Total Approved Budget:', styles: { fontStyle: 'bold' } },
      formatPdfCurrency(totalBudget),
      { content: 'Total Capital Spent:', styles: { fontStyle: 'bold' } },
      formatPdfCurrency(totalSpent),
    ],
    [
      { content: 'Capital Burn Rate:', styles: { fontStyle: 'bold' } },
      `${burnRate}%`,
      { content: 'Remaining Balance & Progress:', styles: { fontStyle: 'bold' } },
      `${formatPdfCurrency(remainingBudget)} (${avgProgress}% Avg Progress)`,
    ],
  ];

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    body: summaryRows,
    theme: 'plain',
    styles: {
      fontSize: 8,
      cellPadding: { top: 2, bottom: 2, left: 1, right: 1 },
      textColor: [30, 41, 59],
      overflow: 'linebreak',
    },
    columnStyles: {
      0: { cellWidth: 42, textColor: [100, 116, 139] },
      1: { cellWidth: 46 },
      2: { cellWidth: 44, textColor: [100, 116, 139] },
      3: { cellWidth: 50 },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 2. MASTER PROJECTS SUMMARY DIRECTORY TABLE
  if (currentY > 235) {
    doc.addPage();
    currentY = 22;
  }
  addSectionHeader(2, 'Master Projects Directory Summary');
  const projectDirectoryRows = projects.map((p, idx) => {
    const b = Number(p.budget) || 0;
    const s = Number(p.spent) || 0;
    const pBurn = b > 0 ? ((s / b) * 100).toFixed(1) : '0.0';
    const isClosed = p.status === 'completed' || p.status === 'closed' || p.isClosed;
    const dates = `${p.startDate || '—'} to ${p.deadline || p.dueDate || '—'}`;
    const pTeam = parseAssignedTeam(p.team, p.teamMembers || p.team_members);
    const pProgress = pTeam.length > 0
      ? Math.round(pTeam.reduce((acc, m) => acc + (Number(m.progress) || 0), 0) / pTeam.length)
      : (Number(p.progress) || 0);
    return [
      p.code || p.id || `PRJ-${idx + 1}`,
      p.title || 'Untitled',
      p.client || 'General Account',
      p.lead || 'Unassigned',
      dates,
      formatPdfCurrency(b),
      formatPdfCurrency(s),
      `${pBurn}%`,
      `${pProgress}%`,
      isClosed ? 'COMPLETED' : String(p.status || 'IN_PROGRESS').replace('_', ' ').toUpperCase(),
    ];
  });

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    head: [['Code', 'Project Title', 'Client Account', 'Project Lead', 'Timeline', 'Budget', 'Spent', 'Burn %', 'Progress', 'Status']],
    body: projectDirectoryRows.length > 0 ? projectDirectoryRows : [['—', 'No projects found', '—', '—', '—', 'Rs. 0.00', 'Rs. 0.00', '0%', '0%', '—']],
    theme: 'striped',
    headStyles: {
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      cellPadding: 2,
      halign: 'center',
    },
    styles: {
      fontSize: 7,
      cellPadding: 2,
      overflow: 'linebreak',
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 18, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 34 },
      2: { cellWidth: 22 },
      3: { cellWidth: 20 },
      4: { cellWidth: 22, fontSize: 6.5, halign: 'center' },
      5: { cellWidth: 18, halign: 'right' },
      6: { cellWidth: 16, halign: 'right' },
      7: { cellWidth: 10, halign: 'center' },
      8: { cellWidth: 10, halign: 'center' },
      9: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 3. ALL PROJECT DETAILS (COMPREHENSIVE INDIVIDUAL AUDIT BREAKDOWN)
  if (currentY > 235) {
    doc.addPage();
    currentY = 22;
  }
  addSectionHeader(3, 'All Projects Comprehensive Audit Details');
  
  if (projects.length === 0) {
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No projects available in the current report filter.', 16, currentY + 3);
    currentY += 8;
  } else {
    projects.forEach((proj, pIdx) => {
      if (currentY > 235) {
        doc.addPage();
        currentY = 22;
      }

      const bVal = Number(proj.budget) || 0;
      const sVal = Number(proj.spent) || 0;
      const rVal = Math.max(0, bVal - sVal);
      const bRate = bVal > 0 ? ((sVal / bVal) * 100).toFixed(1) : '0.0';
      const isClosed = proj.status === 'completed' || proj.status === 'closed' || Boolean(proj.isClosed);
      
      const pTeam = parseAssignedTeam(proj.team, proj.teamMembers || proj.team_members);
      const pProgress = pTeam.length > 0
        ? Math.round(pTeam.reduce((acc, m) => acc + (Number(m.progress) || 0), 0) / pTeam.length)
        : (Number(proj.progress) || 0);
      const teamList = pTeam.length > 0
        ? pTeam.map((m) => `${m.name}${m.progress !== undefined ? ` (${m.progress}%)` : ''}`).join(', ')
        : 'General Workforce Pool';

      const projDetailRows = [
        [
          { content: `Project #${pIdx + 1}: ${proj.title || 'Untitled Initiative'}`, colSpan: 4, styles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: primaryColor } }
        ],
        [
          { content: 'Project Code / ID:', styles: { fontStyle: 'bold' } },
          proj.code || proj.id || 'PRJ-N/A',
          { content: 'Client Account:', styles: { fontStyle: 'bold' } },
          proj.client || 'General',
        ],
        [
          { content: 'Project Lead:', styles: { fontStyle: 'bold' } },
          proj.lead || 'Unassigned',
          { content: 'Manager / Reviewer:', styles: { fontStyle: 'bold' } },
          proj.manager || proj.reviewerName || proj.reviewer || 'N/A',
        ],
        [
          { content: 'Start Date:', styles: { fontStyle: 'bold' } },
          proj.startDate || '—',
          { content: 'Deadline / Due Date:', styles: { fontStyle: 'bold' } },
          proj.deadline || proj.dueDate || '—',
        ],
        [
          { content: 'Total Approved Budget:', styles: { fontStyle: 'bold' } },
          formatPdfCurrency(bVal),
          { content: 'Capital Spent:', styles: { fontStyle: 'bold' } },
          formatPdfCurrency(sVal),
        ],
        [
          { content: 'Remaining Balance:', styles: { fontStyle: 'bold' } },
          formatPdfCurrency(rVal),
          { content: 'Capital Burn Rate:', styles: { fontStyle: 'bold' } },
          `${bRate}% of budget`,
        ],
        [
          { content: 'Status & Priority:', styles: { fontStyle: 'bold' } },
          `${isClosed ? 'COMPLETED' : String(proj.status || 'in_progress').replace('_', ' ').toUpperCase()} (${String(proj.priority || 'medium').toUpperCase()} Priority)`,
          { content: 'Overall Progress:', styles: { fontStyle: 'bold' } },
          `${pProgress}% Complete`,
        ],
        [
          { content: 'Allocated Team:', styles: { fontStyle: 'bold' } },
          { content: teamList, colSpan: 3 },
        ],
        [
          { content: 'Scope Description:', styles: { fontStyle: 'bold' } },
          { content: proj.description || proj.closeComments || 'Enterprise engineering initiative encompassing architecture development, testing, and deployment.', colSpan: 3 },
        ],
      ];

      autoTable(doc, {
        startY: currentY,
        margin: { top: 22, bottom: 20, left: 14, right: 14 },
        body: projDetailRows,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59], overflow: 'linebreak' },
        columnStyles: {
          0: { cellWidth: 38, textColor: [100, 116, 139] },
          1: { cellWidth: 53 },
          2: { cellWidth: 38, textColor: [100, 116, 139] },
          3: { cellWidth: 53 },
        },
      });

      currentY = doc.lastAutoTable.finalY + 6;
    });
  }

  // 4. RESOURCE & TEAM MEMBER ALLOCATION SUMMARY
  if (currentY > 235) {
    doc.addPage();
    currentY = 22;
  }
  addSectionHeader(4, 'Resource & Team Allocation Summary');

  const teamNarrative = `Workforce allocation tracks team deployment across active projects. Engineering leads, developers, and QA specialists are distributed based on milestone priority and project velocity requirements.`;
  addNarrativeBox('Resource Pool Overview:', teamNarrative);

  const teamMemberMap = new Map();
  projects.forEach((p) => {
    const team = Array.isArray(p.team) && p.team.length > 0
      ? p.team
      : String(p.teamMembers || '').split(',').map((n) => ({ name: n.trim(), role: 'Team Member', progress: 0 }));

    team.forEach((m) => {
      const name = typeof m === 'string' ? m.trim() : (m?.name || '').trim();
      const role = typeof m === 'object' ? m.role || 'Team Member' : 'Team Member';
      if (!name) return;
      if (!teamMemberMap.has(name)) {
        teamMemberMap.set(name, { name, role, projectsCount: 1 });
      } else {
        const existing = teamMemberMap.get(name);
        existing.projectsCount += 1;
      }
    });
  });

  const teamSummaryRows = Array.from(teamMemberMap.values()).map((m, idx) => [
    idx + 1,
    m.name,
    m.role,
    `${m.projectsCount} Project Initiative(s)`,
    'Active & Fully Assigned',
  ]);

  autoTable(doc, {
    startY: currentY,
    margin: { top: 22, bottom: 20, left: 14, right: 14 },
    head: [['#', 'Resource Name', 'Assigned Engineering Role', 'Allocated Initiatives', 'Allocation Status']],
    body: teamSummaryRows.length > 0 ? teamSummaryRows : [['1', 'General Workforce Pool', 'Team Members', `${projects.length} Projects`, 'Active']],
    theme: 'striped',
    headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5, cellPadding: 2 },
    styles: { fontSize: 7.5, cellPadding: 2, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 42, fontStyle: 'bold' },
      2: { cellWidth: 48 },
      3: { cellWidth: 45 },
      4: { cellWidth: 35, halign: 'center' },
    },
  });
  currentY = doc.lastAutoTable.finalY + 6;

  // 5. VISUAL PERFORMANCE CHARTS
  if (chartImage) {
    if (currentY > 180) {
      doc.addPage();
      currentY = 22;
    }
    addSectionHeader(5, 'Visual Performance & Capital Burn Graph');
    try {
      doc.addImage(chartImage, 'PNG', 14, currentY, 182, 75);
      currentY += 80;
    } catch (e) {
      console.error('Error adding overall chart image to PDF:', e);
    }
  }

  // Stamp MP-X Letterhead Pad header and footer on all pages
  applyMPXLetterhead(doc, 'STRATEGIC PROJECTS DIRECTORY & AUDIT REPORT', logoDataUrl);

  doc.save(`MP_X_Projects_Comprehensive_Report.pdf`);
};

export default exportProjectPDF;


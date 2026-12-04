/**
 * MP-X Global Solutions - Project HTML Email Templates & Utility Module
 * Location: src/utils/projectMailTemplates.js
 */

export const getPortalUrl = () => {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/login`;
  }
  return 'https://mp-x-dashboard.local/login';
};

/**
 * Base HTML Email Wrapper matching MP-X Global Solutions Letterhead Pad styling
 */
export const wrapInMPXEmailTemplate = (titleBar, contentHtml) => {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MP-X Global Solutions Notification</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #f8fafc; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #0f172a;">
  <div style="max-width: 640px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
    
    <!-- Top Royal Blue Accent Line -->
    <div style="background-color: #0052cc; height: 10px; width: 100%;"></div>

    <!-- Header Block -->
    <div style="padding: 20px 24px; border-bottom: 1px solid #e2e8f0; background-color: #ffffff;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td width="60" valign="top">
            <div style="font-size: 22px; font-weight: 900; color: #0052cc; font-family: monospace; line-height: 1;">MP-X</div>
            <div style="font-size: 9px; font-weight: 700; color: #00aeef; margin-top: 2px;">GLOBAL</div>
          </td>
          <td style="border-left: 2px solid #0052cc; padding-left: 14px;" valign="top">
            <div style="font-size: 13px; font-weight: 800; color: #002060; text-transform: uppercase; letter-spacing: 0.5px;">
              MP-X GLOBAL SOLUTIONS PRIVATE LIMITED,
            </div>
            <div style="font-size: 11px; color: #475569; margin-top: 2px;">
              2nd floor, Narasima complex, 1544/10, Kottaikalam street,
            </div>
            <div style="font-size: 11px; color: #475569;">
              Theni-625 531, Tamil Nadu-India | Ph: +91 9597404952
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Document Sub-bar -->
    <div style="background-color: #f1f5f9; padding: 10px 24px; border-bottom: 1px solid #e2e8f0;">
      <div style="font-size: 12px; font-weight: 800; color: #0052cc; text-transform: uppercase; letter-spacing: 0.5px;">
        ${titleBar}
      </div>
    </div>

    <!-- Content Body -->
    <div style="padding: 24px; font-size: 13px; line-height: 1.6; color: #334155;">
      ${contentHtml}
    </div>

    <!-- Footer -->
    <div style="background-color: #f8fafc; padding: 16px 24px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td align="left"><a href="https://www.mp-xglobalsolutions.com" style="color: #0052cc; text-decoration: none; font-weight: 600;">www.mp-xglobalsolutions.com</a></td>
          <td align="right"><a href="mailto:info@mp-xglobalsolutions.com" style="color: #0052cc; text-decoration: none; font-weight: 600;">info@mp-xglobalsolutions.com</a></td>
        </tr>
      </table>
    </div>
  </div>
</body>
</html>`;
};

/**
 * 1. Project Launch / Creation Notification HTML Email Template
 */
export const buildProjectLaunchMailHTML = (project) => {
  const projectCode = project?.project_id || project?.id || 'MPX-PRJ-001';
  const title = project?.title || project?.project_title || 'New Project';
  const lead = project?.lead || project?.project_lead || 'Unassigned';
  const manager = project?.manager || project?.project_manager || project?.projectManager || 'Unassigned';
  const client = project?.client || project?.client_sponsor || 'General Account';
  const budget = project?.budget || project?.total_budget || 0;
  const budgetStr = `₹${Number(budget).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const description = project?.description || project?.project_description || 'No description provided.';
  const priority = (project?.priority || 'High').toUpperCase();
  const startDate = project?.startDate || project?.start_date || 'Not Specified';
  const dueDate = project?.dueDate || project?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  const titleBar = `NEW PROJECT LAUNCH: ${title} [${projectCode}]`;

  const contentHtml = `
    <p style="margin-top: 0;">Dear <strong>${lead} / ${manager}</strong>,</p>
    <p>You have received a new project assignment notification on the <strong>MP-X Enterprise Portal</strong>.</p>
    
    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <h4 style="margin: 0 0 12px 0; color: #0052cc; font-size: 13px; text-transform: uppercase; border-b: 1px solid #cbd5e1; padding-bottom: 6px;">
        Project Specifications
      </h4>
      <table width="100%" cellpadding="4" cellspacing="0" style="font-size: 12px; color: #1e293b;">
        <tr><td width="35%" style="color: #64748b; font-weight: 600;">Project Code:</td><td style="font-weight: 700; font-family: monospace; color: #0052cc;">${projectCode}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Project Title:</td><td style="font-weight: 700;">${title}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Client Account:</td><td>${client}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Assigned Lead:</td><td style="font-weight: 700;">${lead}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Assigned Manager:</td><td style="font-weight: 700;">${manager}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Total Budget:</td><td style="font-weight: 700; color: #16a34a;">${budgetStr}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Priority:</td><td><span style="background-color: #dbeafe; color: #1e40af; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px;">${priority}</span></td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Timeline:</td><td>${startDate} to ${dueDate}</td></tr>
      </table>
    </div>

    <h4 style="margin: 16px 0 8px 0; color: #0f172a; font-size: 13px;">Description & Target Deliverables:</h4>
    <p style="background-color: #ffffff; border-left: 4px solid #0052cc; padding: 10px 14px; margin: 0 0 20px 0; font-style: italic; color: #475569;">
      ${description}
    </p>

    <div style="text-align: center; margin: 24px 0 16px 0;">
      <a href="${portalUrl}" target="_blank" style="background-color: #0052cc; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 13px; display: inline-block;">
        Access MP-X Project Dashboard &rarr;
      </a>
    </div>

    <p style="font-size: 11px; color: #64748b; margin-bottom: 0;">
      Please log into the MP-X Enterprise Portal to manage team task allocations, review sprint roadmaps, and log milestone progress updates.
    </p>
  `;

  return wrapInMPXEmailTemplate(titleBar, contentHtml);
};

/**
 * 2. Team & Task Assignment Notification HTML Email Template
 */
export const buildTeamAssignmentMailHTML = (project, assignments = [], assignedBy = 'Project Lead') => {
  const projectCode = project?.project_id || project?.id || 'MPX-PRJ-001';
  const title = project?.title || project?.project_title || 'Project';
  const lead = project?.lead || project?.project_lead || 'Unassigned';
  const manager = project?.manager || project?.project_manager || project?.projectManager || 'Unassigned';
  const startDate = project?.startDate || project?.start_date || 'Not Specified';
  const dueDate = project?.dueDate || project?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  const titleBar = `TEAM & TASK ASSIGNMENT: ${title} [${projectCode}]`;

  const tasksRows = (assignments || []).map((a, i) => {
    const empName = a.employee_name || a.name || 'Team Member';
    const taskTitle = a.task_title && a.task_title !== 'General Project Assignment' ? a.task_title : 'General Team Assignment';
    const priority = (a.priority || 'medium').toUpperCase();
    const taskDue = a.due_date || dueDate;
    const desc = a.task_description ? `<div style="font-size: 11px; color: #64748b; margin-top: 3px;">Instructions: ${a.task_description}</div>` : '';

    return `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 10px; font-weight: 700; color: #0f172a;">${i + 1}. ${empName}</td>
        <td style="padding: 10px;">
          <div style="font-weight: 600; color: #0052cc;">${taskTitle}</div>
          ${desc}
        </td>
        <td style="padding: 10px; text-align: center;">
          <span style="background-color: #fef3c7; color: #92400e; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700;">${priority}</span>
        </td>
        <td style="padding: 10px; text-align: right; font-family: monospace;">${taskDue}</td>
      </tr>
    `;
  }).join('');

  const contentHtml = `
    <p style="margin-top: 0;">Dear Team Member,</p>
    <p>You have received new project and milestone task assignments on the <strong>MP-X Enterprise Portal</strong> from <strong>${assignedBy}</strong>.</p>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin: 16px 0;">
      <table width="100%" cellpadding="3" cellspacing="0" style="font-size: 12px; color: #1e293b;">
        <tr><td width="35%" style="color: #64748b; font-weight: 600;">Project Title:</td><td style="font-weight: 700;">${title} (${projectCode})</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Project Lead:</td><td>${lead}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Project Manager:</td><td>${manager}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Target Due Date:</td><td style="font-weight: 700; color: #0052cc;">${dueDate}</td></tr>
      </table>
    </div>

    <h4 style="margin: 20px 0 10px 0; color: #0052cc; font-size: 13px; text-transform: uppercase;">Assigned Team Tasks & Deliverables</h4>
    <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 8px; font-size: 12px; overflow: hidden;">
      <thead>
        <tr style="background-color: #f1f5f9; color: #475569; font-size: 11px; text-transform: uppercase; text-align: left;">
          <th style="padding: 8px 10px;">Member</th>
          <th style="padding: 8px 10px;">Task Title</th>
          <th style="padding: 8px 10px; text-align: center;">Priority</th>
          <th style="padding: 8px 10px; text-align: right;">Due</th>
        </tr>
      </thead>
      <tbody>
        ${tasksRows || '<tr><td colspan="4" style="padding: 12px; text-align: center; color: #94a3b8;">General Project Allocation</td></tr>'}
      </tbody>
    </table>

    <div style="text-align: center; margin: 24px 0 16px 0;">
      <a href="${portalUrl}" target="_blank" style="background-color: #0052cc; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 13px; display: inline-block;">
        Log In to MP-X Task Board &rarr;
      </a>
    </div>

    <p style="font-size: 11px; color: #64748b; margin-bottom: 0;">
      Please access your MP-X Task Board to update daily task progress percentages, attach documents, and collaborate with your team.
    </p>
  `;

  return wrapInMPXEmailTemplate(titleBar, contentHtml);
};

/**
 * 3. Plain Text Mail Fallback Generators (for Mailto / URI schemes)
 */
export const buildProjectLaunchMailText = (project) => {
  const projectCode = project?.project_id || project?.id || 'MPX-PRJ-001';
  const title = project?.title || project?.project_title || 'New Project';
  const lead = project?.lead || project?.project_lead || 'Unassigned';
  const manager = project?.manager || project?.project_manager || project?.projectManager || 'Unassigned';
  const client = project?.client || project?.client_sponsor || 'General Account';
  const budget = project?.budget || project?.total_budget || 0;
  const budgetStr = `₹${Number(budget).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const description = project?.description || project?.project_description || 'No description provided.';
  const priority = project?.priority || 'High';
  const startDate = project?.startDate || project?.start_date || 'Not Specified';
  const dueDate = project?.dueDate || project?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  return `Dear ${lead || manager || 'Team Lead / Manager'},

You have received a new project assignment notification on the MP-X Enterprise Portal!

==================================================
NEW PROJECT ASSIGNMENT DETAILS
==================================================
• Project Code        : ${projectCode}
• Project Title       : ${title}
• Client / Sponsor    : ${client}
• Assigned Lead       : ${lead}
• Assigned Manager    : ${manager}
• Total Budget        : ${budgetStr}
• Priority            : ${priority}
• Start Date          : ${startDate}
• Target Due Date     : ${dueDate}

==================================================
👉 DESCRIPTION / DELIVERABLES:
==================================================
${description}

==================================================
👉 ACCESS MP-X DASHBOARD:
==================================================
Click the link below to access your project dashboard and task board:

${portalUrl}

Please log into MP-X Dashboard to manage deliverables, team assignments, and track milestone progress.

Best regards,
MP-X Global Solutions Administration`;
};

export const buildTeamAssignmentMailText = (project, assignments = [], assignedBy = 'Project Lead') => {
  const projectCode = project?.project_id || project?.id || 'MPX-PRJ-001';
  const title = project?.title || project?.project_title || 'Project';
  const lead = project?.lead || project?.project_lead || 'Unassigned';
  const manager = project?.manager || project?.project_manager || project?.projectManager || 'Unassigned';
  const startDate = project?.startDate || project?.start_date || 'Not Specified';
  const dueDate = project?.dueDate || project?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  const formattedAssignmentsText = (assignments || [])
    .map((a, i) => {
      const empName = a.employee_name || a.name || 'Team Member';
      const taskTitle = a.task_title && a.task_title !== 'General Project Assignment' ? a.task_title : 'General Team Assignment';
      const priority = (a.priority || 'medium').toUpperCase();
      const taskDue = a.due_date || dueDate;
      const desc = a.task_description ? `\n   Instructions : ${a.task_description}` : '';
      return `${i + 1}. Member       : ${empName}\n   Task Title   : ${taskTitle}\n   Priority     : ${priority}\n   Due Date     : ${taskDue}${desc}`;
    })
    .join('\n\n');

  return `Dear Team Member,

You have received new project & task assignments on the MP-X Enterprise Portal from ${assignedBy}!

==================================================
PROJECT & TASK ASSIGNMENT DETAILS
==================================================
• Project Code        : ${projectCode}
• Project Title       : ${title}
• Project Lead        : ${lead}
• Project Manager     : ${manager}
• Start Date          : ${startDate}
• Target Due Date     : ${dueDate}
• Assigned By         : ${assignedBy}

==================================================
👉 ASSIGNED TEAM TASKS:
==================================================
${formattedAssignmentsText || 'General project team allocation.'}

==================================================
👉 ACCESS MP-X DASHBOARD:
==================================================
Click the link below to access your task board and record daily progress:

${portalUrl}

Please log into MP-X Dashboard to access your task board, update progress, and collaborate.

Best regards,
MP-X Global Solutions Administration`;
};

/**
 * 4. Kanban Board Reviewer & Tester Assignment Notification Email Templates
 */
export const buildReviewerTesterAssignmentMailHTML = ({
  task,
  reviewerName = 'Unassigned',
  reviewerEmail = '',
  testerName = 'Unassigned',
  testerEmail = '',
  assignerName = 'Admin / Project Lead',
  assignerEmail = '',
}) => {
  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';
  const priority = (task?.priority || 'medium').toUpperCase();
  const dueDate = task?.dueDate || task?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  const titleBar = `TASK REVIEW & TESTING ASSIGNMENT: ${taskTitle} [${taskId}]`;

  const contentHtml = `
    <p style="margin-top: 0;">Dear <strong>Reviewer (${reviewerName}) & Tester (${testerName})</strong>,</p>
    <p>You have been assigned to review and test task <strong>${taskId}</strong> on the <strong>MP-X Enterprise Portal</strong> by <strong>${assignerName}</strong> (${assignerEmail || 'Corporate Lead'}).</p>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <h4 style="margin: 0 0 12px 0; color: #0052cc; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px;">
        Task & Reviewer/Tester Specifications
      </h4>
      <table width="100%" cellpadding="4" cellspacing="0" style="font-size: 12px; color: #1e293b;">
        <tr><td width="35%" style="color: #64748b; font-weight: 600;">Task ID / Title:</td><td style="font-weight: 700; color: #0052cc;">${taskId} - ${taskTitle}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Project Name:</td><td style="font-weight: 700;">${projectName}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Assigned Reviewer:</td><td style="font-weight: 700;">${reviewerName} ${reviewerEmail ? `(${reviewerEmail})` : ''}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Assigned Tester:</td><td style="font-weight: 700;">${testerName} ${testerEmail ? `(${testerEmail})` : ''}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Assigned By:</td><td style="font-weight: 700; color: #0f172a;">${assignerName} (${assignerEmail || 'Lead / Manager'})</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Task Priority:</td><td><span style="background-color: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px;">${priority}</span></td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Target Due Date:</td><td>${dueDate}</td></tr>
      </table>
    </div>

    <div style="text-align: center; margin: 24px 0 16px 0;">
      <a href="${portalUrl}" target="_blank" style="background-color: #0052cc; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 13px; display: inline-block;">
        Access MP-X Kanban Board &rarr;
      </a>
    </div>

    <p style="font-size: 11px; color: #64748b; margin-bottom: 0;">
      Please log into the MP-X Enterprise Portal to perform testing, review code & deliverables, and record approval or change requests.
    </p>
  `;

  return wrapInMPXEmailTemplate(titleBar, contentHtml);
};

export const buildReviewerTesterAssignmentMailText = ({
  task,
  reviewerName = 'Unassigned',
  reviewerEmail = '',
  testerName = 'Unassigned',
  testerEmail = '',
  assignerName = 'Admin / Project Lead',
  assignerEmail = '',
  notes = '',
}) => {
  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';
  const priority = (task?.priority || 'medium').toUpperCase();
  const dueDate = task?.dueDate || task?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  const notesBlock = notes && String(notes).trim()
    ? `\n==================================================\n👉 ASSIGNMENT REMARKS / DESCRIPTION:\n==================================================\n"${notes.trim()}"\n`
    : '';

  return `Dear Reviewer (${reviewerName}) & Tester (${testerName}),

You have received a new Review & Testing assignment on the MP-X Enterprise Portal from ${assignerName} (${assignerEmail || 'Lead / Manager Email'})!

==================================================
TASK ASSIGNMENT SPECIFICATIONS
==================================================
• Task ID / Title     : ${taskId} - ${taskTitle}
• Project Name        : ${projectName}
• Assigned Reviewer   : ${reviewerName} ${reviewerEmail ? `(${reviewerEmail})` : ''}
• Assigned Tester     : ${testerName} ${testerEmail ? `(${testerEmail})` : ''}
• Assigned By         : ${assignerName} (${assignerEmail || 'Lead / Manager Email'})
• Priority            : ${priority}
• Target Due Date     : ${dueDate}
${notesBlock}
==================================================
👉 ACCESS MP-X DASHBOARD:
==================================================
Click the link below to access your task board:

${portalUrl}

Please log into MP-X Dashboard to perform review/testing and submit your approval decision.

Best regards,
MP-X Global Solutions Administration`;
};

/**
 * 4a. Standalone Tester Notification (Task Moved to Testing Stage)
 */
export const buildTesterAloneAssignmentMailText = ({
  task,
  testerName = 'Tester',
  testerEmail = '',
  assignerName = 'Team Member / Lead',
  assignerEmail = '',
  notes = '',
}) => {
  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';
  const priority = (task?.priority || 'medium').toUpperCase();
  const dueDate = task?.dueDate || task?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  return `Dear Tester (${testerName}),

Task #${taskId} has completed development and has been moved to the TESTING stage on the MP-X Enterprise Portal. You have been assigned as the Tester for this task by ${assignerName} (${assignerEmail || 'Team Member / Lead'}).

==================================================
TASK TESTING ASSIGNMENT SPECIFICATIONS
==================================================
• Task ID / Title     : ${taskId} - ${taskTitle}
• Project Name        : ${projectName}
• Assigned Tester     : ${testerName} ${testerEmail ? `(${testerEmail})` : ''}
• Assigned By         : ${assignerName} (${assignerEmail || 'Team Member / Lead'})
• Priority            : ${priority}
• Target Due Date     : ${dueDate}
${notes ? `• Testing Remarks   : ${notes}\n` : ''}
==================================================
👉 ACCESS MP-X DASHBOARD:
==================================================
Click the link below to access the task and begin testing:

${portalUrl}

Please log into the MP-X Dashboard to verify the deliverables and submit your testing decision.

Best regards,
MP-X Global Solutions Administration`;
};

/**
 * 4b. Standalone Reviewer Notification (Task Moved to Review Stage)
 */
export const buildReviewerAloneAssignmentMailText = ({
  task,
  reviewerName = 'Reviewer',
  reviewerEmail = '',
  assignerName = 'Tester / Lead',
  assignerEmail = '',
  notes = '',
}) => {
  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';
  const priority = (task?.priority || 'medium').toUpperCase();
  const dueDate = task?.dueDate || task?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  return `Dear Reviewer (${reviewerName}),

Task #${taskId} has passed QA testing and has been approved to move to the REVIEW stage on the MP-X Enterprise Portal. You have been assigned as the Reviewer for this task by ${assignerName} (${assignerEmail || 'Tester / Lead'}).

==================================================
TASK REVIEW ASSIGNMENT SPECIFICATIONS
==================================================
• Task ID / Title     : ${taskId} - ${taskTitle}
• Project Name        : ${projectName}
• Assigned Reviewer   : ${reviewerName} ${reviewerEmail ? `(${reviewerEmail})` : ''}
• Assigned By         : ${assignerName} (${assignerEmail || 'Tester / Lead'})
• Priority            : ${priority}
• Target Due Date     : ${dueDate}
${notes ? `• Review Remarks    : ${notes}\n` : ''}
==================================================
👉 ACCESS MP-X DASHBOARD:
==================================================
Click the link below to access the task and review the deliverables:

${portalUrl}

Please log into the MP-X Dashboard to review the deliverables and grant final approval.

Best regards,
MP-X Global Solutions Administration`;
};

/**
 * 5. Kanban Board Reviewer & Tester Decision (Approval / Change Request) Email Templates
 */

/**
 * 4c. Completed Task Notification (Sent to Admin, Project Lead, Project Manager & Task Team Members)
 */
export const buildTaskCompletedNotificationMailText = ({
  task,
  completedByName = 'Reviewer / Team Lead',
  completedByRole = 'Reviewer',
  remarks = '',
  adminList = [],
  leadObj = null,
  managerObj = null,
  teamMembersList = [],
}) => {
  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';
  const priority = (task?.priority || 'medium').toUpperCase();
  const dueDate = task?.dueDate || task?.due_date || 'Not Specified';
  const portalUrl = getPortalUrl();

  const adminNames = (adminList || []).map((a) => a.name ? `${a.name} (${a.email})` : a.email).join(', ') || 'Enterprise Administrator';
  const leadStr = leadObj?.name ? `${leadObj.name} (${leadObj.email || 'Lead'})` : 'Project Lead';
  const managerStr = managerObj?.name ? `${managerObj.name} (${managerObj.email || 'Manager'})` : 'Project Manager';
  const teamStr = (teamMembersList || []).map((m) => m.name ? `${m.name} ${m.email ? `(${m.email})` : ''}` : m.email).filter(Boolean).join(', ') || 'Task Assigned Member';

  return `Dear Stakeholders (Administrator, Project Lead, Project Manager & Task Team Members),

Task #${taskId} has been successfully completed and approved on the MP-X Enterprise Portal.

==================================================
TASK COMPLETION SPECIFICATIONS
==================================================
• Task ID / Title     : ${taskId} - ${taskTitle}
• Project Name        : ${projectName}
• Final Status        : COMPLETED (100% Progress)
• Priority            : ${priority}
• Target Due Date     : ${dueDate}
• Approved / Moved By : ${completedByName} (${completedByRole})
• Completion Remarks  : "${remarks || 'Task verified and marked completed successfully.'}"

==================================================
NOTIFIED STAKEHOLDERS (ALL 4 RECIPIENT GROUPS):
==================================================
1. Administrator      : ${adminNames}
2. Project Lead       : ${leadStr}
3. Project Manager    : ${managerStr}
4. Task Team Member(s): ${teamStr}

==================================================
👉 ACCESS MP-X ENTERPRISE DASHBOARD:
==================================================
Click the link below to access the completed task and sprint reports:

${portalUrl}

Best regards,
MP-X Global Solutions Administration`;
};

export const buildReviewDecisionMailHTML = ({
  task,
  decisionType = 'Reviewer Approved',
  remarks = '',
  reviewerOrTesterName = 'Reviewer / Tester',
  reviewerOrTesterRole = 'Reviewer',
  assigneeName = 'Team Member',
  assigneeEmail = '',
}) => {
  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';
  const updatedStatus = decisionType.includes('Approved')
    ? (decisionType.includes('Tester') ? 'Moved to Review' : 'Completed & Verified')
    : 'Returned to In Progress (Changes Requested)';
  const badgeBg = decisionType.includes('Approved') ? '#dcfce7' : '#fee2e2';
  const badgeColor = decisionType.includes('Approved') ? '#15803d' : '#b91c1c';
  const portalUrl = getPortalUrl();

  const titleBar = `KANBAN TASK UPDATE: ${decisionType.toUpperCase()} [${taskId}]`;

  const contentHtml = `
    <p style="margin-top: 0;">Dear <strong>${assigneeName}</strong>,</p>
    <p>Your task <strong>${taskId} (${taskTitle})</strong> has been updated on the <strong>MP-X Enterprise Portal</strong> by <strong>${reviewerOrTesterName} (${reviewerOrTesterRole})</strong>.</p>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
      <h4 style="margin: 0 0 12px 0; color: #0052cc; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px;">
        Review & Decision Details
      </h4>
      <table width="100%" cellpadding="4" cellspacing="0" style="font-size: 12px; color: #1e293b;">
        <tr><td width="35%" style="color: #64748b; font-weight: 600;">Task ID / Title:</td><td style="font-weight: 700; color: #0052cc;">${taskId} - ${taskTitle}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Project Name:</td><td style="font-weight: 700;">${projectName}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Decision Action:</td><td><span style="background-color: ${badgeBg}; color: ${badgeColor}; padding: 3px 10px; border-radius: 4px; font-weight: 800; font-size: 11px;">${decisionType}</span></td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Updated Status:</td><td style="font-weight: 700;">${updatedStatus}</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Updated By:</td><td style="font-weight: 700;">${reviewerOrTesterName} (${reviewerOrTesterRole})</td></tr>
        <tr><td style="color: #64748b; font-weight: 600;">Assigned Member:</td><td>${assigneeName} ${assigneeEmail ? `(${assigneeEmail})` : ''}</td></tr>
      </table>
    </div>

    <h4 style="margin: 16px 0 8px 0; color: #0f172a; font-size: 13px;">${reviewerOrTesterRole} Comments / Change Request Details:</h4>
    <p style="background-color: #ffffff; border-left: 4px solid ${decisionType.includes('Approved') ? '#16a34a' : '#dc2626'}; padding: 12px 14px; margin: 0 0 20px 0; font-style: italic; color: #334155; font-weight: 600;">
      "${remarks || 'No detailed remarks provided.'}"
    </p>

    <div style="text-align: center; margin: 24px 0 16px 0;">
      <a href="${portalUrl}" target="_blank" style="background-color: #0052cc; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 700; font-size: 13px; display: inline-block;">
        View Task on MP-X Kanban Board &rarr;
      </a>
    </div>

    <p style="font-size: 11px; color: #64748b; margin-bottom: 0;">
      Please log into the MP-X Enterprise Portal to review the comments, update code deliverables if required, and progress your tasks.
    </p>
  `;

  return wrapInMPXEmailTemplate(titleBar, contentHtml);
};

export const buildReviewDecisionMailText = ({
  task,
  decisionType = 'Reviewer Approved',
  remarks = '',
  reviewerOrTesterName = 'Reviewer / Tester',
  reviewerOrTesterRole = 'Reviewer',
  assigneeName = 'Team Member',
  assigneeEmail = '',
}) => {
  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';
  const updatedStatus = decisionType.startsWith('Moved to ')
    ? decisionType.replace('Moved to ', '')
    : decisionType.includes('Approved')
    ? (decisionType.includes('Tester') ? 'Moved to Review' : 'Completed & Verified')
    : (decisionType.includes('Request') ? 'Returned to In Progress (Changes Requested)' : decisionType);
  const portalUrl = getPortalUrl();

  return `Dear ${assigneeName},

Your task '${taskTitle}' [${taskId}] has been updated on the MP-X Enterprise Portal by ${reviewerOrTesterName} (${reviewerOrTesterRole}).

==================================================
REVIEW / DECISION DETAILS
==================================================
• Task ID / Title     : ${taskId} - ${taskTitle}
• Project Name        : ${projectName}
• Action Taken        : ${decisionType}
• Updated Status      : ${updatedStatus}
• Reviewed By         : ${reviewerOrTesterName} (${reviewerOrTesterRole})
• Assigned Member     : ${assigneeName} ${assigneeEmail ? `(${assigneeEmail})` : ''}

==================================================
👉 ${reviewerOrTesterRole.toUpperCase()} COMMENTS / REASON DETAILS:
==================================================
"${remarks || 'No detailed remarks provided.'}"

==================================================
👉 ACCESS MP-X DASHBOARD:
==================================================
${portalUrl}

Please log into MP-X Dashboard to access your task board and review feedback.

Best regards,
MP-X Global Solutions Administration`;
};

/**
 * Format recipient display name and email address into RFC 5322 format
 * e.g., "Suresh Kumar <suresh@mp-xglobalsolutions.com>"
 */
export const formatRecipientWithName = (name, email) => {
  const cleanEmail = String(email || '').trim();
  const cleanName = String(name || '').trim();

  if (!cleanEmail) {
    return cleanName && cleanName.toLowerCase() !== 'unassigned' ? cleanName : '';
  }

  // Already formatted with angle brackets
  if (cleanEmail.includes('<') && cleanEmail.includes('>')) {
    return cleanEmail;
  }

  // If no name or generic name, return clean email
  if (!cleanName || cleanName.toLowerCase() === 'unassigned' || cleanName.toLowerCase() === 'team member') {
    return cleanEmail;
  }

  return `${cleanName} <${cleanEmail}>`;
};

/**
 * 6. Helper to trigger Provider Mail Compose (Zoho Desktop App, Zoho Web Mail & System Mail)
 */
export const openProviderMailCompose = ({
  provider = 'zoho',
  recipients = '',
  subject = '',
  bodyText = '',
}) => {
  // Normalize provider: 'zoho' and 'zoho_desktop' route to the Zoho Desktop App via OS protocol
  const isWebZoho = provider === 'zoho_web';

  // Copy full mail body text to clipboard silently so the sender can also Ctrl+V rich content anytime
  try {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(bodyText).catch(() => {});
    }
  } catch {}

  // Parse and clean recipient list, supporting both "Name <email@domain.com>" and bare emails
  const parsedRecipients = String(recipients || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  const formattedRecipients = parsedRecipients.join(', ');

  // Keep URL parameters within safe limits (< 1850 chars) for instant browser/OS navigation without URI length overflows
  const safeBodyForUrl =
    bodyText.length > 1800
      ? `${bodyText.slice(0, 1750)}\n\n[... Full notification details copied to your clipboard]`
      : bodyText;

  const encodedSubject = encodeURIComponent(subject || '');
  const encodedBody = encodeURIComponent(safeBodyForUrl || '');

  // For mailto (Zoho Desktop App / Default Mail Client):
  // encodeURI preserves commas and '@' while safely encoding '<', '>', and spaces for RFC 6068
  const mailtoRecipients = encodeURI(formattedRecipients);
  const mailtoUrl = `mailto:${mailtoRecipients}?subject=${encodedSubject}&body=${encodedBody}`;

  // For Zoho Web Mail (mail.zoho.com):
  // Official compose.do endpoint with extsrc=mailto parameter ensures prefilled To, Subject, and Body
  const encodedToForWeb = encodeURIComponent(formattedRecipients);
  const zohoWebMailUrl = `https://mail.zoho.com/mail/compose.do?extsrc=mailto&mode=compose&to=${encodedToForWeb}&subject=${encodedSubject}&body=${encodedBody}`;

  const safeOpenMailto = (url) => {
    try {
      let iframe = document.getElementById('mpx-fast-mailto-invoker');
      if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.id = 'mpx-fast-mailto-invoker';
        iframe.style.position = 'fixed';
        iframe.style.top = '-9999px';
        iframe.style.left = '-9999px';
        iframe.style.width = '1px';
        iframe.style.height = '1px';
        iframe.style.border = 'none';
        iframe.style.opacity = '0';
        document.body.appendChild(iframe);
      }
      iframe.src = url;
    } catch (err) {
      try {
        window.location.href = url;
      } catch (locErr) {
        console.error('Failed to trigger mailto protocol:', locErr);
      }
    }
  };

  if (isWebZoho) {
    // Open verified Zoho Web Mail compose in a browser tab
    const win = window.open(zohoWebMailUrl, '_blank');
    if (!win || win.closed || typeof win.closed === 'undefined') {
      safeOpenMailto(mailtoUrl);
    }
  } else {
    // Default & Zoho Desktop: Invokes Zoho Desktop App (or system mail client) on Windows
    safeOpenMailto(mailtoUrl);
  }
};

export default {
  wrapInMPXEmailTemplate,
  buildProjectLaunchMailHTML,
  buildTeamAssignmentMailHTML,
  buildProjectLaunchMailText,
  buildTeamAssignmentMailText,
  buildReviewerTesterAssignmentMailHTML,
  buildReviewerTesterAssignmentMailText,
  buildTesterAloneAssignmentMailText,
  buildReviewerAloneAssignmentMailText,
  buildReviewDecisionMailHTML,
  buildReviewDecisionMailText,
  formatRecipientWithName,
  openProviderMailCompose,
};

import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import SendMailButton from '../common/SendMailButton';
import { ArrowLeft } from '@/icons/pageIcons';
import { useSelector } from 'react-redux';
import {
  openProviderMailCompose,
  buildReviewerTesterAssignmentMailText,
  buildTesterAloneAssignmentMailText,
  buildReviewerAloneAssignmentMailText,
  buildReviewDecisionMailText,
  buildTaskCompletedNotificationMailText,
  formatRecipientWithName,
} from '../../utils/projectMailTemplates';
import { CheckCircle2 } from '@/icons/pageIcons';

export const SendKanbanMailModal = ({
  isOpen,
  onClose,
  task,
  type = 'assignment', // 'assignment' | 'decision'
  reviewerName = 'Unassigned',
  reviewerEmail = '',
  testerName = 'Unassigned',
  testerEmail = '',
  assigneeName = 'Team Member',
  assigneeEmail = '',
  decisionType = 'Reviewer Approved', // 'Reviewer Approved' | 'Tester Approved' | 'Reviewer Change Requested' | 'Tester Change Requested'
  reviewComment = '',
  reviewerOrTesterName = '',
  reviewerOrTesterRole = 'Reviewer',
  adminList = [],
  leadObj = null,
  managerObj = null,
  teamMembersList = [],
  onComplete,
}) => {
  const user = useSelector((state) => state.auth?.user);
  const reduxEmployees = useSelector((state) => state.employees?.employees || []);
  const assignerName = user?.name || user?.full_name || user?.username || 'Admin / Project Lead';
  const assignerEmail = user?.email || user?.corporate_email || '';

  const [description, setDescription] = useState(reviewComment || '');

  useEffect(() => {
    setDescription(reviewComment || '');
  }, [reviewComment, isOpen]);

  // Helper to find employee email in database by member name or ID
  const resolveEmailForName = (nameStr, fallbackEmail = '') => {
    if (fallbackEmail && fallbackEmail.trim() && fallbackEmail.includes('@')) {
      return fallbackEmail.trim();
    }
    if (!nameStr || nameStr === 'Unassigned' || nameStr === 'Team Member') return '';
    const clean = String(nameStr).replace(/\[.*?\]/g, '').trim().toLowerCase();
    if (!clean) return '';

    const emp = (reduxEmployees || []).find((e) => {
      const eName = String(e.name || e.full_name || '').toLowerCase().trim();
      const eId = String(e.empId || e.id || e.employee_id || '').toLowerCase().trim();
      return eName && (eName === clean || eName.includes(clean) || clean.includes(eName) || eId === clean);
    });

    if (emp?.email || emp?.corporate_email || emp?.loginEmail) {
      return emp.email || emp.corporate_email || emp.loginEmail;
    }

    const fallbackCorporate = clean.replace(/\s+/g, '.');
    return fallbackCorporate ? `${fallbackCorporate}@mp-xglobalsolutions.com` : '';
  };

  // Build clean recipient list with full RFC "Name <email@domain.com>" formatting for Zoho
  const buildInitialRecipients = () => {
    const list = [];

    if (type === 'tester_assignment') {
      // 1. Tester Alone
      if (testerName && testerName !== 'Unassigned') {
        const testEmail = resolveEmailForName(testerName, testerEmail);
        list.push(formatRecipientWithName(testerName, testEmail));
      } else if (testerEmail) {
        list.push(testerEmail.trim());
      }
    } else if (type === 'reviewer_assignment') {
      // 2. Reviewer Alone
      if (reviewerName && reviewerName !== 'Unassigned') {
        const revEmail = resolveEmailForName(reviewerName, reviewerEmail);
        list.push(formatRecipientWithName(reviewerName, revEmail));
      } else if (reviewerEmail) {
        list.push(reviewerEmail.trim());
      }
    } else if (type === 'assignment') {
      // 3. Both Reviewer & Tester
      if (reviewerName && reviewerName !== 'Unassigned') {
        const revEmail = resolveEmailForName(reviewerName, reviewerEmail);
        list.push(formatRecipientWithName(reviewerName, revEmail));
      } else if (reviewerEmail) {
        list.push(reviewerEmail.trim());
      }

      if (testerName && testerName !== 'Unassigned') {
        const testEmail = resolveEmailForName(testerName, testerEmail);
        list.push(formatRecipientWithName(testerName, testEmail));
      } else if (testerEmail) {
        list.push(testerEmail.trim());
      }
    } else {
      // Decision / Completion type
      if (assigneeEmail) {
        const parts = String(assigneeEmail).split(',').map((p) => p.trim()).filter(Boolean);
        parts.forEach((part) => {
          if (part.includes('<') && part.includes('>')) {
            list.push(part);
          } else if (part.includes('@')) {
            const matchedEmp = (reduxEmployees || []).find((e) => {
              const eMail = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase().trim();
              return eMail === part.toLowerCase();
            });
            const nameToUse = matchedEmp?.name || matchedEmp?.full_name || (parts.length === 1 ? assigneeName : '');
            list.push(formatRecipientWithName(nameToUse, part));
          } else {
            list.push(part);
          }
        });
      } else if (assigneeName && assigneeName !== 'Team Member' && assigneeName !== 'Unassigned') {
        const aEmail = resolveEmailForName(assigneeName, '');
        list.push(formatRecipientWithName(assigneeName, aEmail));
      }
    }

    // Deduplicate by lower-case email
    const seen = new Set();
    const unique = [];
    list.forEach((entry) => {
      if (!entry) return;
      const match = entry.match(/<([^>]+)>/) || [null, entry];
      const key = (match[1] || entry).trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        unique.push(entry);
      }
    });

    return unique.join(', ');
  };

  if (!isOpen || !task) return null;

  const taskId = task?.id || task?.rawId || 'TASK-N/A';
  const taskTitle = task?.title || 'Untitled Task';
  const projectName = task?.projectName || task?.project_association || 'General Project';

  const handleSendMail = (provider = 'zoho') => {
    const recipients = buildInitialRecipients().trim();
    const finalRemarks = description !== undefined && description !== null ? description : (reviewComment || '');

    let subject = '';
    let bodyText = '';

    if (type === 'tester_assignment') {
      subject = `MP-X Enterprise Portal - Task Testing Assignment: ${taskTitle} [${taskId}]`;
      bodyText = buildTesterAloneAssignmentMailText({
        task,
        testerName,
        testerEmail: resolveEmailForName(testerName, testerEmail),
        assignerName,
        assignerEmail,
        notes: finalRemarks,
      });
    } else if (type === 'reviewer_assignment') {
      subject = `MP-X Enterprise Portal - Task Review Assignment: ${taskTitle} [${taskId}]`;
      bodyText = buildReviewerAloneAssignmentMailText({
        task,
        reviewerName,
        reviewerEmail: resolveEmailForName(reviewerName, reviewerEmail),
        assignerName,
        assignerEmail,
        notes: finalRemarks,
      });
    } else if (type === 'completion') {
      subject = `MP-X Enterprise Portal - Task Completed: ${taskTitle} [${taskId}]`;
      bodyText = buildTaskCompletedNotificationMailText({
        task,
        completedByName: reviewerOrTesterName || assignerName,
        completedByRole: reviewerOrTesterRole,
        remarks: finalRemarks,
        adminList,
        leadObj,
        managerObj,
        teamMembersList,
      });
    } else if (type === 'assignment') {
      subject = `MP-X Enterprise Portal - Task Review & Testing Assignment: ${taskTitle} [${taskId}]`;
      bodyText = buildReviewerTesterAssignmentMailText({
        task,
        reviewerName,
        reviewerEmail: resolveEmailForName(reviewerName, reviewerEmail),
        testerName,
        testerEmail: resolveEmailForName(testerName, testerEmail),
        assignerName,
        assignerEmail,
        notes: finalRemarks,
      });
    } else {
      subject = `MP-X Enterprise Portal - Task Notification [${decisionType}]: ${taskTitle} [${taskId}]`;
      bodyText = buildReviewDecisionMailText({
        task,
        decisionType,
        remarks: finalRemarks,
        reviewerOrTesterName: reviewerOrTesterName || assignerName,
        reviewerOrTesterRole,
        assigneeName: assigneeName || task?.assignee || task?.employee || 'Assigned Member',
        assigneeEmail: recipients,
      });
    }

    if (onComplete) onComplete();
    onClose();

    openProviderMailCompose({
      provider,
      recipients,
      subject,
      bodyText,
    });
  };

  const isAssignment = type === 'assignment';

  const modalTitle =
    type === 'tester_assignment'
      ? 'Tester Assigned — Send Notification Mail'
      : type === 'reviewer_assignment'
      ? 'Reviewer Assigned — Send Notification Mail'
      : isAssignment
      ? 'Reviewer & Tester Assigned — Send Notification Mail'
      : (type === 'completion' ? 'Task Completed — Notification to Admin, Lead, Manager & Team Members' : `Task Notification Mail (${decisionType})`);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Task Details Overview Card */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
          <div className="font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-1.5 flex justify-between">
            <span>Task: {taskTitle}</span>
            <span className="text-primary-600 dark:text-cyan-400 font-mono">{taskId}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
            <div><strong className="text-slate-700 dark:text-slate-300">Project:</strong> {projectName}</div>
            <div><strong className="text-slate-700 dark:text-slate-300">Assigned By:</strong> {assignerName} ({assignerEmail || 'Corporate Lead'})</div>
            {type === 'completion' ? (
              <div className="col-span-2 space-y-1.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200">
                <div className="font-bold flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Notified Recipients (All 4 Stakeholder Groups):</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] pt-1">
                  <div><strong>1. Admin:</strong> {(adminList || []).map(a => a.name).join(', ') || 'Administrator'}</div>
                  <div><strong>2. Project Lead:</strong> {leadObj?.name || 'Project Lead'}</div>
                  <div><strong>3. Project Manager:</strong> {managerObj?.name || 'Project Manager'}</div>
                  <div><strong>4. Team Members:</strong> {(teamMembersList || []).map(m => m.name).join(', ') || assigneeName}</div>
                </div>
              </div>
            ) : type === 'tester_assignment' ? (
              <div className="col-span-2 text-black dark:text-white font-medium py-1">
                <span>Assigned Tester: <strong>{testerName}</strong> {testerEmail ? `(${testerEmail})` : ''}</span>
              </div>
            ) : type === 'reviewer_assignment' ? (
              <div className="col-span-2 text-black dark:text-white font-medium py-1">
                <span>Assigned Reviewer: <strong>{reviewerName}</strong> {reviewerEmail ? `(${reviewerEmail})` : ''}</span>
              </div>
            ) : isAssignment ? (
              <>
                <div>
                  <strong className="text-slate-700 dark:text-slate-300">Reviewer:</strong> {reviewerName} {reviewerEmail ? `(${reviewerEmail})` : ''}
                </div>
                <div>
                  <strong className="text-slate-700 dark:text-slate-300">Tester:</strong> {testerName} {testerEmail ? `(${testerEmail})` : ''}
                </div>
              </>
            ) : (
              <>
                <div><strong className="text-slate-700 dark:text-slate-300">Decision:</strong> {decisionType}</div>
                <div><strong className="text-slate-700 dark:text-slate-300">Updated By:</strong> {reviewerOrTesterName || assignerName} ({reviewerOrTesterRole})</div>
              </>
            )}
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
            <label
              htmlFor="kanban-mail-description"
              className="block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Remarks / Description:
            </label>
            <textarea
              id="kanban-mail-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter remarks, instructions, or description here..."
              className="w-full p-2.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 leading-relaxed shadow-xs transition-all"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button
            variant="outline"
            size="md"
            icon={ArrowLeft}
            onClick={onClose}
            className="w-full sm:w-auto text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
          >
            Close
          </Button>

          <SendMailButton
            onSend={(provider) => handleSendMail(provider)}
            label="Send Mail"
          />
        </div>
      </div>
    </Modal>
  );
};

export default SendKanbanMailModal;

import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import SendMailButton from '../common/SendMailButton';
import { ArrowLeft } from '@/icons/pageIcons';
import { employeeService } from '../../services/employeeService';
import { useSelector } from 'react-redux';
import {
  buildTeamAssignmentMailText,
  openProviderMailCompose,
  formatRecipientWithName,
} from '../../utils/projectMailTemplates';

const resolveTeamEmailsInitial = (assignments = []) => {
  if (!Array.isArray(assignments) || assignments.length === 0) return '';
  const recipients = assignments
    .map((item) => {
      const name = item.employee_name || item.name || '';
      let email = item.email || item.corporate_email || '';
      if (!email && name) {
        if (name.includes('@')) {
          email = name.trim();
        } else {
          const clean = name.replace(/\[.*?\]/g, '').trim().toLowerCase().replace(/\s+/g, '.');
          email = clean ? (clean.includes('.') ? `${clean}@mp-xglobalsolutions.com` : `${clean}.a@mp-xglobalsolutions.com`) : '';
        }
      }
      return formatRecipientWithName(name, email);
    })
    .filter(Boolean);

  return Array.from(new Set(recipients)).join(', ');
};

export const SendTeamMailModal = ({ isOpen, onClose, project, assignments = [], onComplete, onBack }) => {
  const user = useSelector((state) => state.auth?.user);
  const [recipientEmailsInput, setRecipientEmailsInput] = useState(() => resolveTeamEmailsInitial(assignments));
  const [isLoadingEmails, setIsLoadingEmails] = useState(false);

  const projectCode = project?.id || `PRJ-${project?.rawId || ''}`;
  const title = project?.title || project?.project_title || 'Project Initiative';
  const lead = project?.lead || project?.project_lead || 'Unassigned';
  const manager = project?.manager || project?.project_manager || project?.projectManager || 'Unassigned';
  const dueDate = project?.dueDate || project?.due_date || 'Not Specified';
  const assignedBy = user?.name || user?.full_name || user?.username || lead || 'Admin / Project Lead';

  useEffect(() => {
    if (!isOpen || !assignments || assignments.length === 0) return;
    setRecipientEmailsInput(resolveTeamEmailsInitial(assignments));
    let isMounted = true;

    const resolveEmails = async () => {
      setIsLoadingEmails(true);
      try {
        const employeesList = await employeeService.getEmployees();

        const findEmail = (item) => {
          if (item?.email && item.email.includes('@')) return item.email.trim();
          if (item?.corporate_email && item.corporate_email.includes('@')) return item.corporate_email.trim();
          const nameStr = item?.employee_name || item?.name || '';
          if (!nameStr) return '';
          if (nameStr.includes('@')) return nameStr.trim();
          const cleanName = nameStr.replace(/\[.*?\]/g, '').trim().toLowerCase();
          if (!cleanName) return '';

          const emp = (employeesList || []).find((e) => {
            const eName = (e.name || e.full_name || '').toLowerCase();
            const eId = String(e.empId || e.id || e.employee_id || '').toLowerCase();
            const eEmail = (e.email || e.corporate_email || '').toLowerCase();
            return (
              (eName && (eName === cleanName || eName.includes(cleanName) || cleanName.includes(eName))) ||
              (eId && eId === cleanName) ||
              (eEmail && eEmail.includes(cleanName))
            );
          });

          if (emp && (emp.email || emp.corporate_email || emp.loginEmail)) {
            return emp.email || emp.corporate_email || emp.loginEmail;
          }

          const fallbackClean = cleanName.replace(/\s+/g, '.');
          return fallbackClean ? `${fallbackClean}@mp-xglobalsolutions.com` : '';
        };

        const resolvedRecipients = assignments
          .map((item) => {
            const name = item.employee_name || item.name || '';
            const email = findEmail(item);
            return formatRecipientWithName(name, email);
          })
          .filter(Boolean);

        const unique = Array.from(new Set(resolvedRecipients));
        if (isMounted && unique.length > 0) {
          setRecipientEmailsInput(unique.join(', '));
        }
      } catch (err) {
        console.warn('Failed to resolve team member corporate emails:', err);
      } finally {
        if (isMounted) setIsLoadingEmails(false);
      }
    };

    resolveEmails();
    return () => {
      isMounted = false;
    };
  }, [isOpen, assignments]);

  if (!isOpen || !project) return null;

  const handleSendMail = (provider = 'zoho') => {
    const cleanRecipients = (recipientEmailsInput || resolveTeamEmailsInitial(assignments)).trim();
    const subject = `MP-X Enterprise Portal - Project & Task Assignment: ${title} [${projectCode}]`;
    const bodyText = buildTeamAssignmentMailText(project, assignments, assignedBy);

    openProviderMailCompose({
      provider,
      recipients: cleanRecipients,
      subject,
      bodyText,
    });

    if (onComplete) onComplete();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Team Members Assigned — Send Notification Mail"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Project & Team Details Card */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
          <div className="font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-1.5 flex justify-between">
            <span>Project: {title}</span>
            <span className="text-primary-600 dark:text-cyan-400 font-mono">{projectCode}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
            <div><strong className="text-slate-700 dark:text-slate-300">Project Lead:</strong> {lead}</div>
            <div><strong className="text-slate-700 dark:text-slate-300">Project Manager:</strong> {manager}</div>
            <div><strong className="text-slate-700 dark:text-slate-300">Team Members:</strong> {assignments.length} Assigned</div>
            <div><strong className="text-slate-700 dark:text-slate-300">Target Due Date:</strong> {dueDate}</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button
            variant="outline"
            size="md"
            icon={ArrowLeft}
            onClick={() => {
              if (onBack) {
                onBack(project);
              } else {
                onClose();
              }
            }}
            className="w-full sm:w-auto text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
          >
            Back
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

export default SendTeamMailModal;

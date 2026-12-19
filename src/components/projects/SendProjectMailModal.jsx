import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import SendMailButton from '../common/SendMailButton';
import { ArrowLeft } from '@/icons/pageIcons';
import { employeeService } from '../../services/employeeService';
import {
  buildProjectLaunchMailText,
  openProviderMailCompose,
  formatRecipientWithName,
} from '../../utils/projectMailTemplates';

const getInitialEmails = (project) => {
  if (!project) return '';
  const lead = project.lead || project.project_lead || '';
  const manager = project.manager || project.project_manager || project.projectManager || '';

  const emails = [lead, manager]
    .filter(Boolean)
    .filter((n) => n.toLowerCase() !== 'unassigned')
    .map((name) => {
      if (name.includes('<') && name.includes('>')) return name.trim();
      if (name.includes('@')) return name.trim();
      const clean = name.replace(/\[.*?\]/g, '').trim().toLowerCase().replace(/\s+/g, '.');
      if (!clean) return '';
      const email = clean.includes('.') ? `${clean}@mp-xglobalsolutions.com` : `${clean}.a@mp-xglobalsolutions.com`;
      return `${name} <${email}>`;
    })
    .filter(Boolean);

  return Array.from(new Set(emails)).join(', ');
};

export const SendProjectMailModal = ({ isOpen, onClose, project, onComplete, onBack }) => {
  const [recipientEmailsInput, setRecipientEmailsInput] = useState(() => getInitialEmails(project));
  const [isLoadingEmails, setIsLoadingEmails] = useState(false);

  const projectCode = project?.id || `PRJ-${project?.rawId || ''}`;
  const title = project?.title || project?.project_title || 'New Project';
  const lead = project?.lead || project?.project_lead || 'Unassigned';
  const manager = project?.manager || project?.project_manager || project?.projectManager || 'Unassigned';
  const budget = project?.budget || project?.total_budget || 0;
  const budgetStr = `₹${Number(budget).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const priority = project?.priority || 'High';

  useEffect(() => {
    let isMounted = true;
    const resolveEmails = async () => {
      if (!project) return;
      setIsLoadingEmails(true);
      try {
        const employees = await employeeService.getAllEmployees();
        if (!isMounted) return;

        const findEmail = (identifier) => {
          if (!identifier || identifier.toLowerCase() === 'unassigned') return '';
          if (identifier.includes('@')) return identifier.trim();

          const cleanId = identifier.replace(/\[.*?\]/g, '').trim().toLowerCase();
          if (!cleanId) return '';

          const emp = employees.find((e) => {
            const eName = (e.name || e.full_name || '').toLowerCase();
            const eId = String(e.empId || e.id || e.numericId || '').toLowerCase();
            const eEmail = (e.email || e.corporate_email || '').toLowerCase();

            return (
              (eName && (eName === cleanId || eName.includes(cleanId) || cleanId.includes(eName))) ||
              (eId && eId === cleanId) ||
              (eEmail && eEmail.includes(cleanId))
            );
          });

          if (emp && (emp.email || emp.corporate_email || emp.loginEmail)) {
            return emp.email || emp.corporate_email || emp.loginEmail;
          }

          const cleanName = cleanId.replace(/\s+/g, '.');
          return cleanName ? `${cleanName}@mp-xglobalsolutions.com` : '';
        };

        const leadEmail = findEmail(lead);
        const managerEmail = findEmail(manager);

        const emailList = [];
        if (lead && lead.toLowerCase() !== 'unassigned') {
          emailList.push(formatRecipientWithName(lead, leadEmail));
        }
        if (manager && manager.toLowerCase() !== 'unassigned') {
          emailList.push(formatRecipientWithName(manager, managerEmail));
        }

        const uniqueEmails = Array.from(new Set(emailList.filter(Boolean)));
        if (isMounted && uniqueEmails.length > 0) {
          setRecipientEmailsInput(uniqueEmails.join(', '));
        }
      } catch (err) {
        console.warn('Failed to resolve recipient emails:', err);
      } finally {
        if (isMounted) setIsLoadingEmails(false);
      }
    };

    resolveEmails();
    return () => {
      isMounted = false;
    };
  }, [project, lead, manager]);

  if (!project) return null;

  const handleSendMail = (provider = 'zoho') => {
    const cleanRecipients = (recipientEmailsInput || getInitialEmails(project)).trim();
    const subject = `MP-X Enterprise Portal - New Project Assignment: ${title} [${projectCode}]`;
    const bodyText = buildProjectLaunchMailText(project);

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
      title="Send new project update for Manager and Lead"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Project Details Overview Card */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 border border-slate-200 dark:border-slate-700/80 space-y-2 text-xs">
          <div className="font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 pb-1.5 flex justify-between">
            <span>Project: {title}</span>
            <span className="text-primary-600 dark:text-cyan-400 font-mono">{projectCode}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
            <div><strong className="text-slate-700 dark:text-slate-300">Project Lead:</strong> {lead}</div>
            <div><strong className="text-slate-700 dark:text-slate-300">Project Manager:</strong> {manager}</div>
            <div><strong className="text-slate-700 dark:text-slate-300">Budget:</strong> {budgetStr}</div>
            <div><strong className="text-slate-700 dark:text-slate-300">Priority:</strong> {priority}</div>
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

export default SendProjectMailModal;

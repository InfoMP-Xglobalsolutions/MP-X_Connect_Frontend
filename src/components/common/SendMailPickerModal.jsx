import React from 'react';
import Modal from './Modal';
import { Mail, ExternalLink, Globe, Smartphone, Check } from '@/icons/pageIcons';

export const SendMailPickerModal = ({ isOpen, onClose, onSelectProvider, recipientCount = 1 }) => {
  if (!isOpen) return null;

  const mailOptions = [
    {
      id: 'zoho',
      name: 'Zoho Mail',
      description: 'Open in Zoho Webmail Compose (Recommended)',
      badge: 'Zoho Web',
      badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      iconColor: 'text-blue-600 dark:text-blue-400',
      bgColor: 'hover:border-blue-500/50 hover:bg-blue-50/50 dark:hover:bg-blue-950/20',
    },
    {
      id: 'mailto',
      name: 'Default Mail App (System)',
      description: 'Launch desktop mail client (Outlook Desktop, Windows Mail, Apple Mail)',
      badge: 'System App',
      badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'hover:border-emerald-500/50 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20',
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Select Mail Application"
      subtitle="Choose your preferred email service to dispatch this notification."
      maxWidth="max-w-md"
    >
      <div className="space-y-3">
        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between font-semibold pb-1 border-b border-slate-100 dark:border-slate-800">
          <span>Available Email Clients</span>
          <span>{recipientCount} Recipient(s)</span>
        </div>

        <div className="space-y-2">
          {mailOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                onSelectProvider(opt.id);
                onClose();
              }}
              className={`w-full text-left p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all flex items-center justify-between group ${opt.bgColor}`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 ${opt.iconColor}`}>
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-cyan-400">
                      {opt.name}
                    </span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md border uppercase ${opt.badgeClass}`}>
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {opt.description}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-primary-600 dark:group-hover:text-cyan-400 shrink-0 ml-2" />
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
};

export default SendMailPickerModal;

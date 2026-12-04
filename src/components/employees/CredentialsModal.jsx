import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { Copy, Check, Eye, EyeOff, RefreshCw, Mail, Send } from 'lucide-react';
import api from '../../services/api';

// Generate secure password locally
const generateSecurePassword = () => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return password;
};

export const CredentialsModal = ({ isOpen, onClose, employee, onResetPassword }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [newGeneratedPass, setNewGeneratedPass] = useState(null);
  const [regenerating, setRegenerating] = useState(false);
  const [emailDispatched, setEmailDispatched] = useState(false);
  
  const empIdentifier = employee?.employee_id || employee?.empId || employee?.id || 'EMP-1001';
  const loginIdentifier = employee?.loginEmail || employee?.email || employee?.corporate_email || '';
  const corpEmail = employee?.corporate_email || employee?.email || employee?.loginEmail || '';
  const persEmail = employee?.personal_email || employee?.personalEmail || '';

  // Only target the MP-X corporate email (personal email is not needed for dispatch)
  const mpxCorporateEmail = corpEmail || (loginIdentifier && loginIdentifier.includes('@') ? loginIdentifier : '');
  const recipientEmails = [mpxCorporateEmail || persEmail]
    .filter(Boolean)
    .map(e => e.trim())
    .filter((val, idx, arr) => arr.indexOf(val) === idx && val.includes('@'));

  const recipientsDisplay = recipientEmails.length > 0 ? recipientEmails.join(', ') : loginIdentifier;

  useEffect(() => {
    setNewGeneratedPass(null);
    setEmailDispatched(false);
    if (isOpen && employee && (!employee.password || employee.password === '') && empIdentifier) {
      api.get(`/api/employees/${empIdentifier}/credentials`)
        .then(res => {
          if (res?.temporary_password) {
            setNewGeneratedPass(res.temporary_password);
          }
        })
        .catch(err => console.warn('Could not fetch credentials:', err));
    }
  }, [isOpen, employee?.id, employee?.empId, employee?.password]);

  if (!employee) return null;

  const currentPassword = newGeneratedPass || employee.password || '';

  const handleRegeneratePassword = async () => {
    setRegenerating(true);
    const newPassword = generateSecurePassword();
    try {
      const res = await api.post(`/api/employees/${empIdentifier}/reset-password`, { new_password: newPassword });
      const finalPass = res.temporary_password || newPassword;
      setNewGeneratedPass(finalPass);
      if (onResetPassword) {
        onResetPassword(empIdentifier, finalPass);
      }
    } catch (e) {
      console.error('Failed to regenerate password in backend:', e);
      alert(e.message || 'Failed to regenerate password on server. Please try again.');
    } finally {
      setRegenerating(false);
    }
  };

  const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/login` : 'https://mp-x-dashboard.local/login';

  const fullCredentialText = `MP-X | Connect - Employee Account Access
==================================================
Portal URL: ${portalUrl}
Employee Name: ${employee.name}
Employee ID: ${empIdentifier}
User Login ID: ${loginIdentifier}
Access Password: ${currentPassword}
Job Title: ${employee.role || employee.job_role || 'Staff Member'}
Department: ${employee.department || 'Engineering'}
Allowed Modules: ${(employee.allowedModules || []).join(', ')}
==================================================
Please keep your credentials confidential.`;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullCredentialText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const buildEmailContent = () => {
    const subject = `Welcome to MP-X | Connect - Portal Credentials (${empIdentifier})`;
    const body = `Dear ${employee.name || 'Team Member'},

Welcome to MP-X | Connect! 🎉

We are delighted to have you join our team and look forward to your valuable contributions. We hope you have a great journey with us and wish you continued growth and success in your role.

Your employee account has been successfully created on the MP-X Enterprise Portal.

==================================================
YOUR PORTAL LOGIN CREDENTIALS
==================================================
• Portal Login URL: ${portalUrl}
• Employee ID: ${empIdentifier}
• User Login ID / Email: ${loginIdentifier}
• Temporary Password: ${currentPassword}
• Role: ${employee.role || employee.job_role || 'Staff Member'}
• Department: ${employee.department || 'General'}

==================================================
FIRST LOGIN

Please log in to the portal using the credentials provided above.
For security purposes, you will be required to change your temporary password when you sign in for the first time.
Once logged in, please review your profile and ensure that your employee information is correct.

If you have any queries, please contact deepan.b@mp-xglobalsolutions.com, parkavi.a@mp-xglobalsolutions.com.

Once again, welcome to MP-X | Connect!
We are happy to have you as part of our team and wish you a successful and rewarding journey with us.

Business address: 1554/14B & 14C,Narasima complex, kottaikalam street, Theni -625531`;

    return { subject, body };
  };

  const handleSendMail = (target = 'default') => {
    const { subject, body } = buildEmailContent();
    const mailRecipients = recipientEmails.length > 0 ? recipientEmails.join(',') : loginIdentifier;

    if (target === 'gmail') {
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(mailRecipients)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.open(gmailUrl, '_blank');
    } else {
      const mailtoUrl = `mailto:${mailRecipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailtoUrl;
    }
    setEmailDispatched(true);
  };

  const handleDoneAndSend = () => {
    handleSendMail('default');
    if (onClose) {
      setTimeout(() => {
        onClose();
      }, 700);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Staff Portal Login Credentials"
      subtitle="Super Admin Master Provisioning & Login Key"
    >
      <div className="space-y-4">

        {/* Credentials Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3.5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
            <div>
              <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">{employee.name}</h4>
              <span className="text-xs text-slate-500 dark:text-slate-400">{employee.role || employee.job_role || 'Staff Member'} • {employee.department || 'Engineering'}</span>
            </div>
            <Badge variant="primary" size="md">
              ID: {empIdentifier}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Employee ID */}
            <div>
              <label className="text-slate-500 dark:text-slate-400 block mb-1 font-semibold">Employee ID</label>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-800 dark:text-slate-200 uppercase">
                {empIdentifier}
              </div>
            </div>

            {/* Login Email / Username */}
            <div>
              <label className="text-slate-500 dark:text-slate-400 block mb-1 font-semibold">User Login ID / Email</label>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-800 dark:text-slate-200 truncate">
                {loginIdentifier}
              </div>
            </div>

            {/* Mentioned Personal Email if different */}
            {persEmail && persEmail !== corpEmail && (
              <div className="sm:col-span-2">
                <label className="text-slate-500 dark:text-slate-400 block mb-1 font-semibold">Mentioned Personal Email</label>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-slate-800 dark:text-slate-200 truncate">
                  {persEmail}
                </div>
              </div>
            )}

            {/* Password Field */}
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-500 dark:text-slate-400 font-semibold">Temporary Password</label>
                <button
                  type="button"
                  onClick={handleRegeneratePassword}
                  disabled={regenerating}
                  className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                  {regenerating ? 'Generating...' : 'Regenerate Password'}
                </button>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                <span>{showPassword ? currentPassword : '••••••••••••••••'}</span>
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>



            {/* Permitted Modules */}
            <div className="sm:col-span-2">
              <label className="text-slate-500 dark:text-slate-400 block mb-1.5 font-semibold">Permitted Staff Modules</label>
              <div className="flex flex-wrap gap-1.5">
                {(employee.allowedModules || []).map((mod) => (
                  <span
                    key={mod}
                    className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-primary-500/10 text-primary-700 dark:text-primary-300 border border-primary-500/20 uppercase"
                  >
                    ✓ {mod}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>


        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" size="md" onClick={onClose}>
            Close
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant={copied ? 'success' : 'outline'}
              size="md"
              icon={copied ? Check : Copy}
              onClick={handleCopy}
            >
              {copied ? 'Credentials Copied!' : 'Copy Info'}
            </Button>
            <Button
              variant="primary"
              size="md"
              icon={Send}
              onClick={handleDoneAndSend}
            >
              Done & Send Email
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default CredentialsModal;

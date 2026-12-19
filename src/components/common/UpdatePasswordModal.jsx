import React, { useState, useMemo } from 'react';
import Modal from './Modal';
import Button from './Button';
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Key, ShieldCheck, Clock, Calendar, Check } from '@/icons/pageIcons';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

export const UpdatePasswordModal = ({ isOpen, onClose, userEmail = '' }) => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);

  // Dynamic 90-day validity calculation
  const dynamicDates = useMemo(() => {
    const now = new Date();
    const expiry = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    const warning = new Date(now.getTime() + 85 * 24 * 60 * 60 * 1000);

    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return {
      expiryDate: expiry.toLocaleDateString('en-US', options, { timeZone: 'Asia/Kolkata' }),
      warningDate: warning.toLocaleDateString('en-US', options, { timeZone: 'Asia/Kolkata' }),
      today: now.toLocaleDateString('en-US', options, { timeZone: 'Asia/Kolkata' })
    };
  }, [isOpen]);

  // Password rules validation logic
  const hasMinLength = newPassword.length >= 6;
  const hasMaxLength = newPassword.length <= 20;
  const hasValidLength = hasMinLength && hasMaxLength;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(newPassword);
  const isMatching = newPassword.length > 0 && confirmPassword.length > 0 && newPassword === confirmPassword;
  const isFormValid = hasValidLength && hasUppercase && hasLowercase && hasSpecialChar && isMatching;

  const handleClose = () => {
    setNewPassword('');
    setConfirmPassword('');
    setErrorMsg('');
    setSuccess(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!newPassword || newPassword.length < 6 || newPassword.length > 20) {
      setErrorMsg('Password must be between 6 and 20 characters long.');
      return;
    }

    if (!hasUppercase || !hasLowercase) {
      setErrorMsg('Password must contain both uppercase and lowercase letters.');
      return;
    }

    if (!hasSpecialChar) {
      setErrorMsg('Password must contain at least one special character (!@#$%^&*).');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/auth/update-password', {
        new_password: newPassword,
      });

      setSuccess(true);
      setTimeout(() => {
        handleClose();
      }, 2500);
    } catch (err) {
      console.error('Password update failed:', err);
      const msg = err.message || '';
      if (msg.toLowerCase().includes('already used') || msg.toLowerCase().includes('previous')) {
        setErrorMsg('Already used and invalid. You cannot reuse your previous password.');
      } else {
        setErrorMsg(msg || 'Failed to update password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Update Password"
      subtitle={
        isSuperAdmin
          ? "Update Super Admin master credentials (configured in .env)"
          : "Set a new secure password (dynamically valid for 90 days)"
      }
      maxWidth="max-w-md"
    >
      {success ? (
        <div className="py-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-medium text-slate-900 dark:text-slate-100">
              Password Updated Successfully!
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xs mx-auto leading-relaxed">
              Your new password is now active and dynamically valid for the next <strong>90 days</strong> until{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">{dynamicDates.expiryDate}</strong>.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            Expiration warning email will be sent after 85 days on <strong>{dynamicDates.warningDate}</strong>.
          </div>
          <Button variant="primary" size="sm" onClick={handleClose} className="mt-2">
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Dynamic 90-Day Policy Card */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-primary-500/10 border border-emerald-500/20 text-xs space-y-1.5 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                <Clock className="w-4 h-4" />
                <span>Dynamic 90-Day Validity Cycle</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                90 Days Active
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Once updated, this password is valid dynamically for <strong>90 days</strong> until{' '}
              <span className="font-semibold text-slate-900 dark:text-white underline decoration-emerald-500">
                {dynamicDates.expiryDate}
              </span>
              . An automated reminder email is dispatched on{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{dynamicDates.warningDate}</span> (at 85 days).
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* New Password */}
          <div className="space-y-1.5 text-left">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              New Password
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400">
                <Key className="w-4 h-4" />
              </div>
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter 6-20 characters"
                required
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 pl-10 pr-10 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                tabIndex={-1}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5 text-left">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Confirm New Password
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 pl-10 pr-10 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                tabIndex={-1}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Real-time Password Requirements checklist */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 space-y-2 text-left">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block">
              Password Requirements:
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className={`flex items-center gap-1.5 ${hasValidLength ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                <span className={`w-2 h-2 rounded-full ${hasValidLength ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                6 to 20 characters
              </div>
              <div className={`flex items-center gap-1.5 ${hasUppercase && hasLowercase ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                <span className={`w-2 h-2 rounded-full ${hasUppercase && hasLowercase ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                Uppercase & lowercase
              </div>
              <div className={`flex items-center gap-1.5 ${hasSpecialChar ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                <span className={`w-2 h-2 rounded-full ${hasSpecialChar ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                Special char (!@#$%^&*)
              </div>
              <div className={`flex items-center gap-1.5 ${isMatching ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}`}>
                <span className={`w-2 h-2 rounded-full ${isMatching ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                Passwords match
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" type="button" onClick={handleClose}>
              Cancel
            </Button>
            <button
              type="submit"
              disabled={!isFormValid || loading}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all duration-200 flex items-center gap-2 ${
                isFormValid && !loading
                  ? 'bg-primary-600 hover:bg-primary-700 text-white cursor-pointer active:scale-95 shadow-primary-500/25 ring-2 ring-primary-500/30'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
              }`}
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default UpdatePasswordModal;

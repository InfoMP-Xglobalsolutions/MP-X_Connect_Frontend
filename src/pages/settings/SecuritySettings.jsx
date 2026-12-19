import React, { useState } from 'react';
import { ShieldCheck, Key, Lock, Smartphone } from '@/icons/pageIcons';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

export const SecuritySettings = () => {
  const [twoFactor, setTwoFactor] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState('60');
  const [saved, setSaved] = useState(false);

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          Security & Authentication Policy
        </h3>
      </div>

      {/* 2FA Toggle */}
      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Two-Factor Authentication (2FA)</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Require an authenticator code on unrecognized sign-ins</p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={twoFactor}
          onChange={(e) => setTwoFactor(e.target.checked)}
          className="w-5 h-5 rounded border-slate-300 text-primary-600 cursor-pointer"
        />
      </div>

      {/* Change Password Form */}
      <form onSubmit={handlePasswordSubmit} className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Change Executive Password</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <Input label="Current Password" type="password" placeholder="Enter current password" required />
          <Input label="New Password" type="password" placeholder="Min. 8 characters" required />
          <Input label="Confirm New Password" type="password" placeholder="Re-enter new password" required />
        </div>
        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              ✓ Password successfully updated!
            </span>
          ) : <span />}
          <Button variant="primary" size="md" type="submit">
            Update Password
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SecuritySettings;

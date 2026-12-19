import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Lock, Mail, ArrowLeft, CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck, Check } from '@/icons/pageIcons';
import Logo from '../../components/common/Logo';
import api from '../../services/api';

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || '';
  const initialId = searchParams.get('id') || '';
  const resetToken = searchParams.get('token') || '';

  const [identifier, setIdentifier] = useState(initialEmail || initialId || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  // Password rules validation logic
  const hasMinLength = password.length >= 6;
  const hasMaxLength = password.length <= 20;
  const hasValidLength = hasMinLength && hasMaxLength;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password);
  const isMatching = password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 6 || password.length > 20) {
      setErrorMsg('Password must have 6 to 20 letters/characters.');
      return;
    }

    if (!hasUppercase) {
      setErrorMsg('Password must contain at least one uppercase letter (A-Z).');
      return;
    }

    if (!hasLowercase) {
      setErrorMsg('Password must contain at least one lowercase letter (a-z).');
      return;
    }

    if (!hasSpecialChar) {
      setErrorMsg('Password must contain at least one special character (!@#$%^&*).');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please ensure both fields are identical.');
      return;
    }

    setLoading(true);
    try {
      const targetId = identifier.trim();
      if (resetToken) {
        await api.post('/api/auth/reset-password', {
          email: targetId,
          reset_token: resetToken,
          new_password: password
        });
      } else {
        await api.post(`/api/employees/${encodeURIComponent(targetId)}/reset-password`, {
          new_password: password
        });
      }
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      console.error('Password reset failed:', err);
      const msg = err.message || '';
      if (msg.toLowerCase().includes('already used') || msg.toLowerCase().includes('previous')) {
        setErrorMsg('Already used and invalid. You cannot reuse your previous or temporary password.');
      } else {
        setErrorMsg(msg || 'Failed to update password. Please verify your User ID or Email.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-4">
        <div className="flex justify-center">
          <Logo size="lg" showText={false} />
        </div>
        <div>
          <h2 className="text-2xl font-medium text-white">Set Your New Password</h2>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-900 border border-slate-800 py-8 px-6 shadow-2xl rounded-3xl sm:px-10">
          {success ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-medium text-white">Password Updated Successfully</h3>
              <p className="text-xs text-slate-400">
                Your new password has been verified and saved. Redirecting to sign in...
              </p>
              <Link to="/login">
                <Button variant="primary" size="sm" className="w-full mt-4">
                  Go to Login Now
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {identifier && (initialEmail || initialId) && (
                <div className="p-3 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs flex items-center justify-between">
                  <span className="truncate">Setting password for: <strong className="font-mono text-white ml-1">{identifier}</strong></span>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-primary-500/20 px-2 py-0.5 rounded text-primary-300 shrink-0 ml-2">Active</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="font-semibold block text-rose-200 mb-0.5">Error:</span>
                    {errorMsg}
                  </div>
                </div>
              )}

              <Input
                label="User ID or Email"
                type="text"
                icon={Mail}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                placeholder="e.g. employee@mp-xglobalsolutions.com"
              />

              {/* New Password with Show/Hide Toggle */}
              <div className="relative">
                <Input
                  label="New Password"
                  type={showPassword ? "text" : "password"}
                  icon={Lock}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter new password (6-20 chars)"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3.5 top-[29px] text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Live Password Instructions Checklist */}
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-300 font-semibold pb-1.5 border-b border-slate-700/60">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary-400" />
                    <span>Password Instructions:</span>
                  </div>
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                    password.length > 20 ? 'bg-rose-500/20 text-rose-400' :
                    password.length >= 6 ? 'bg-emerald-500/20 text-emerald-400' :
                    'bg-slate-700 text-slate-400'
                  }`}>
                    {password.length}/20 chars
                  </span>
                </div>

                <div className="space-y-1.5 pt-0.5 text-[11px]">
                  {/* Rule 1: 6 to 20 characters */}
                  <div className={`flex items-center gap-2 transition-colors ${
                    password.length > 20 ? 'text-rose-400 font-semibold' :
                    hasValidLength ? 'text-emerald-400 font-medium' : 
                    'text-slate-400'
                  }`}>
                    {password.length > 20 ? (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                    ) : hasValidLength ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400 stroke-[3]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mx-1" />
                    )}
                    <span>
                      {password.length > 20 
                        ? 'Invalid: Exceeds 20 characters (Must be 6 to 20 characters)' 
                        : 'Must have 6 to 20 letters / characters (20 or below)'}
                    </span>
                  </div>

                  {/* Rule 2: Upper and lowercase */}
                  <div className={`flex items-center gap-2 transition-colors ${
                    hasUppercase && hasLowercase ? 'text-emerald-400 font-medium' : 'text-slate-400'
                  }`}>
                    {hasUppercase && hasLowercase ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400 stroke-[3]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mx-1" />
                    )}
                    <span>Mixed with uppercase & lowercase letters (A-Z and a-z)</span>
                  </div>

                  {/* Rule 3: Special character */}
                  <div className={`flex items-center gap-2 transition-colors ${
                    hasSpecialChar ? 'text-emerald-400 font-medium' : 'text-slate-400'
                  }`}>
                    {hasSpecialChar ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400 stroke-[3]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mx-1" />
                    )}
                    <span>At least one special character (!@#$%^&*...)</span>
                  </div>

                  {/* Rule 4: Not previous password */}
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mx-1" />
                    <span>Cannot use same previous password (already used is invalid)</span>
                  </div>
                </div>
              </div>

              {/* Confirm Password with Show/Hide Toggle */}
              <div className="relative">
                <Input
                  label="Confirm New Password"
                  type={showConfirmPassword ? "text" : "password"}
                  icon={Lock}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Confirm new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(p => !p)}
                  className="absolute right-3.5 top-[29px] text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <div className={`text-[11px] flex items-center gap-1.5 ${isMatching ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isMatching ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Passwords match</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Passwords do not match</span>
                    </>
                  )}
                </div>
              )}

              <Button type="submit" variant="primary" size="md" className="w-full" isLoading={loading}>
                Update Password & Sign In
              </Button>

              <div className="text-center pt-2">
                <Link to="/login" className="text-xs font-semibold text-slate-400 hover:text-white flex items-center justify-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;

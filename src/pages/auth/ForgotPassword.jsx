import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import {
  Mail,
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Check,
  RotateCcw,
  Clock
} from '@/icons/pageIcons';
import Logo from '../../components/common/Logo';
import api from '../../services/api';

export const ForgotPassword = () => {
  const navigate = useNavigate();

  // Wizard Steps: 'EMAIL' | 'OTP' | 'PASSWORD' | 'SUCCESS'
  const [step, setStep] = useState('EMAIL');

  // Step 1: Email
  const [email, setEmail] = useState('');

  // Step 2: OTP
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const otpInputRefs = useRef([]);

  // Step 3: New & Confirm Password
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // General States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  // Timer for Resend OTP countdown
  useEffect(() => {
    let interval = null;
    if (step === 'OTP' && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, resendTimer]);

  // Timer for redirect after success
  useEffect(() => {
    let redirectTimer = null;
    if (step === 'SUCCESS') {
      redirectTimer = setInterval(() => {
        setRedirectCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(redirectTimer);
            navigate('/login');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (redirectTimer) clearInterval(redirectTimer);
    };
  }, [step, navigate]);

  // Focus first OTP box when entering Step 2
  useEffect(() => {
    if (step === 'OTP') {
      setTimeout(() => {
        if (otpInputRefs.current[0]) {
          otpInputRefs.current[0].focus();
        }
      }, 100);
    }
  }, [step]);

  // -----------------------------------------------------------
  // STEP 1: SEND OTP TO EMAIL
  // -----------------------------------------------------------
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/auth/send-otp', { email: cleanEmail });
      setStep('OTP');
      setResendTimer(60);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
      setInfoMsg(`A 6-digit OTP verification code has been dispatched to ${cleanEmail}.`);
    } catch (err) {
      console.error('Send OTP error:', err);
      setErrorMsg(err.message || 'Failed to send OTP code. Please check your email and try again.');
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------------
  // RESEND OTP
  // -----------------------------------------------------------
  const handleResendOtp = async () => {
    if (!canResend || loading) return;
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      await api.post('/api/auth/send-otp', { email: cleanEmail });
      setResendTimer(60);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
      setInfoMsg('A fresh verification OTP code has been dispatched to your email.');
      if (otpInputRefs.current[0]) {
        otpInputRefs.current[0].focus();
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      setErrorMsg(err.message || 'Failed to resend code. Please try again in a few moments.');
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------------
  // OTP INPUT HANDLERS (6 Digit Pin Boxes)
  // -----------------------------------------------------------
  const handleOtpChange = (index, value) => {
    // Only accept numeric input
    const cleanVal = value.replace(/\D/g, '');

    if (!cleanVal) {
      const newDigits = [...otpDigits];
      newDigits[index] = '';
      setOtpDigits(newDigits);
      return;
    }

    const char = cleanVal.slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = char;
    setOtpDigits(newDigits);

    // Auto-advance to next box
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pastedData) return;

    const newDigits = [...otpDigits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pastedData[i] || '';
    }
    setOtpDigits(newDigits);

    const nextIndex = Math.min(pastedData.length, 5);
    otpInputRefs.current[nextIndex]?.focus();
  };

  // -----------------------------------------------------------
  // STEP 2: VERIFY OTP
  // -----------------------------------------------------------
  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const fullOtp = otpDigits.join('');
    if (fullOtp.length !== 6) {
      setErrorMsg('Please enter the complete 6-digit OTP verification code.');
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const response = await api.post('/api/auth/verify-otp', {
        email: cleanEmail,
        otp: fullOtp
      });

      setResetToken(response.reset_token);
      setStep('PASSWORD');
      setInfoMsg('Email verified successfully! You may now set your new password.');
    } catch (err) {
      console.error('Verify OTP error:', err);
      setErrorMsg(err.message || 'Invalid or expired OTP code. Please verify the code and try again.');
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------------------------
  // PASSWORD VALIDATION RULES
  // -----------------------------------------------------------
  const hasMinLength = newPassword.length >= 6;
  const hasMaxLength = newPassword.length <= 20;
  const hasValidLength = hasMinLength && hasMaxLength;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(newPassword);
  const isMatching = newPassword.length > 0 && confirmPassword.length > 0 && newPassword === confirmPassword;

  // -----------------------------------------------------------
  // STEP 3: RESET PASSWORD (NEW & CONFIRM PASSWORD)
  // -----------------------------------------------------------
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (newPassword.length < 6 || newPassword.length > 20) {
      setErrorMsg('Password must be between 6 and 20 characters long.');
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

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please ensure both fields are identical.');
      return;
    }

    if (!resetToken) {
      setErrorMsg('Verification session expired. Please start over from email verification.');
      setStep('EMAIL');
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      await api.post('/api/auth/reset-password', {
        email: cleanEmail,
        reset_token: resetToken,
        new_password: newPassword
      });

      setStep('SUCCESS');
    } catch (err) {
      console.error('Reset password error:', err);
      const msg = err.message || '';
      if (msg.toLowerCase().includes('already used') || msg.toLowerCase().includes('previous')) {
        setErrorMsg('Already used and invalid. You cannot reuse your previous or temporary password.');
      } else {
        setErrorMsg(msg || 'Failed to update password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative selection:bg-primary-500 selection:text-white">
      {/* Background Accent Gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Logo & Title */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10 space-y-3">
        <div className="flex justify-center">
          <Logo size="lg" showText={false} />
        </div>
        <div>
          <h2 className="text-2xl font-medium text-white tracking-tight">
            {step === 'EMAIL' && 'Reset Password'}
            {step === 'OTP' && 'Verify OTP Code'}
            {step === 'PASSWORD' && 'Create New Password'}
            {step === 'SUCCESS' && 'Password Reset Complete'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {step === 'EMAIL' && 'Enter your registered email to receive a 6-digit OTP verification code'}
            {step === 'OTP' && 'Enter the 6-digit verification code sent to your email'}
            {step === 'PASSWORD' && 'Set a secure new password for your MP-X account'}
            {step === 'SUCCESS' && 'Your credentials have been securely updated'}
          </p>
        </div>
      </div>

      {/* Form Card Container */}
      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4 sm:px-0">
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800/80 py-8 px-6 shadow-2xl rounded-3xl sm:px-10">

          {/* Wizard Step Progress Tracker (Shown for steps 1-3) */}
          {step !== 'SUCCESS' && (
            <div className="mb-6 pb-5 border-b border-slate-800">
              <div className="flex items-center justify-between text-xs">
                {/* Step 1: Email */}
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                      step === 'EMAIL'
                        ? 'bg-primary-600 text-white ring-2 ring-primary-500/40 shadow-lg shadow-primary-600/30'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {step === 'EMAIL' ? '1' : <Check className="w-4 h-4 stroke-[3]" />}
                  </div>
                  <span
                    className={`font-medium hidden sm:inline ${
                      step === 'EMAIL' ? 'text-white' : 'text-slate-400'
                    }`}
                  >
                    Email
                  </span>
                </div>

                <div
                  className={`h-0.5 flex-1 mx-2 transition-colors ${
                    step !== 'EMAIL' ? 'bg-emerald-500/50' : 'bg-slate-800'
                  }`}
                />

                {/* Step 2: OTP */}
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                      step === 'OTP'
                        ? 'bg-primary-600 text-white ring-2 ring-primary-500/40 shadow-lg shadow-primary-600/30'
                        : step === 'PASSWORD'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-500 border border-slate-700'
                    }`}
                  >
                    {step === 'PASSWORD' ? <Check className="w-4 h-4 stroke-[3]" /> : '2'}
                  </div>
                  <span
                    className={`font-medium hidden sm:inline ${
                      step === 'OTP'
                        ? 'text-white'
                        : step === 'PASSWORD'
                        ? 'text-slate-400'
                        : 'text-slate-500'
                    }`}
                  >
                    Verify OTP
                  </span>
                </div>

                <div
                  className={`h-0.5 flex-1 mx-2 transition-colors ${
                    step === 'PASSWORD' ? 'bg-emerald-500/50' : 'bg-slate-800'
                  }`}
                />

                {/* Step 3: Password */}
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                      step === 'PASSWORD'
                        ? 'bg-primary-600 text-white ring-2 ring-primary-500/40 shadow-lg shadow-primary-600/30'
                        : 'bg-slate-800 text-slate-500 border border-slate-700'
                    }`}
                  >
                    3
                  </div>
                  <span
                    className={`font-medium hidden sm:inline ${
                      step === 'PASSWORD' ? 'text-white' : 'text-slate-500'
                    }`}
                  >
                    New Password
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Feedback Alerts */}
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-semibold block text-rose-200 mb-0.5">Error:</span>
                {errorMsg}
              </div>
            </div>
          )}

          {infoMsg && !errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-primary-500/15 border border-primary-500/30 text-primary-200 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-primary-400 mt-0.5" />
              <span className="leading-relaxed">{infoMsg}</span>
            </div>
          )}

          {/* ========================================================
              STEP 1: ENTER EMAIL TO SEND OTP
          ======================================================== */}
          {step === 'EMAIL' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <Input
                label="Registered Email"
                type="email"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                placeholder="name@company.com"
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full font-semibold shadow-lg shadow-primary-600/25"
                isLoading={loading}
              >
                Send OTP Code
              </Button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="text-xs font-semibold text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}

          {/* ========================================================
              STEP 2: ENTER & VERIFY 6-DIGIT OTP
          ======================================================== */}
          {step === 'OTP' && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              {/* Recipient summary badge */}
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs flex items-center justify-between">
                <span className="text-slate-300 truncate">
                  Sent to: <strong className="font-mono text-white ml-1">{email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('EMAIL');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="text-primary-400 hover:text-primary-300 font-semibold text-[11px] underline shrink-0 ml-2"
                >
                  Change Email
                </button>
              </div>

              {/* 6 Digit Input Boxes */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300 text-center">
                  Enter 6-Digit OTP Code
                </label>
                <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (otpInputRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className={`w-11 h-13 text-center text-xl font-bold font-mono rounded-xl border bg-slate-800/90 text-white transition-all outline-none ${
                        digit
                          ? 'border-primary-500 ring-2 ring-primary-500/20 bg-slate-800'
                          : 'border-slate-700 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Resend OTP Timer & Trigger */}
              <div className="flex items-center justify-center text-xs text-slate-400 gap-1.5 pt-1">
                {canResend ? (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={loading}
                    className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Resend OTP Code
                  </button>
                ) : (
                  <span className="flex items-center gap-1.5 text-slate-400 font-mono">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    Resend code in <strong className="text-white">{resendTimer}s</strong>
                  </span>
                )}
              </div>

              <div className="space-y-2.5 pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="w-full font-semibold shadow-lg shadow-primary-600/25"
                  isLoading={loading}
                >
                  Verify OTP Code
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
                  onClick={() => {
                    setStep('EMAIL');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                >
                  Use a Different Email
                </Button>
              </div>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="text-xs font-semibold text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}

          {/* ========================================================
              STEP 3: NEW PASSWORD & CONFIRM PASSWORD
          ======================================================== */}
          {step === 'PASSWORD' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {/* Verified account badge */}
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center justify-between">
                <span className="truncate">
                  Account: <strong className="font-mono text-white ml-1">{email}</strong>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-300 shrink-0 ml-2">
                  OTP Verified ✓
                </span>
              </div>

              {/* New Password with Eye Toggle */}
              <div className="relative">
                <Input
                  label="New Password"
                  type={showPassword ? 'text' : 'password'}
                  icon={Lock}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoFocus
                  placeholder="Enter new password (6-20 chars)"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3.5 top-[29px] text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Live Password Instructions Checklist */}
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-300 font-semibold pb-1.5 border-b border-slate-700/60">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary-400" />
                    <span>Password Requirements:</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-semibold ${
                      newPassword.length > 20
                        ? 'bg-rose-500/20 text-rose-400'
                        : newPassword.length >= 6
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {newPassword.length}/20 chars
                  </span>
                </div>

                <div className="space-y-1.5 pt-0.5 text-[11px]">
                  {/* Rule 1: 6 to 20 characters */}
                  <div
                    className={`flex items-center gap-2 transition-colors ${
                      newPassword.length > 20
                        ? 'text-rose-400 font-semibold'
                        : hasValidLength
                        ? 'text-emerald-400 font-medium'
                        : 'text-slate-400'
                    }`}
                  >
                    {newPassword.length > 20 ? (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                    ) : hasValidLength ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400 stroke-[3]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mx-1" />
                    )}
                    <span>
                      {newPassword.length > 20
                        ? 'Exceeds 20 characters (Must be 6 to 20 characters)'
                        : 'Must have 6 to 20 letters / characters'}
                    </span>
                  </div>

                  {/* Rule 2: Upper and lowercase */}
                  <div
                    className={`flex items-center gap-2 transition-colors ${
                      hasUppercase && hasLowercase ? 'text-emerald-400 font-medium' : 'text-slate-400'
                    }`}
                  >
                    {hasUppercase && hasLowercase ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400 stroke-[3]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 mx-1" />
                    )}
                    <span>Mixed uppercase & lowercase letters (A-Z and a-z)</span>
                  </div>

                  {/* Rule 3: Special character */}
                  <div
                    className={`flex items-center gap-2 transition-colors ${
                      hasSpecialChar ? 'text-emerald-400 font-medium' : 'text-slate-400'
                    }`}
                  >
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
                    <span>Cannot reuse previous or temporary password</span>
                  </div>
                </div>
              </div>

              {/* Confirm Password with Eye Toggle */}
              <div className="relative">
                <Input
                  label="Confirm New Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  icon={Lock}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Confirm new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((p) => !p)}
                  className="absolute right-3.5 top-[29px] text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <div
                  className={`text-[11px] flex items-center gap-1.5 ${
                    isMatching ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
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

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full font-semibold shadow-lg shadow-primary-600/25"
                isLoading={loading}
              >
                Reset Password & Sign In
              </Button>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="text-xs font-semibold text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}

          {/* ========================================================
              STEP 4: SUCCESS CONFIRMATION
          ======================================================== */}
          {step === 'SUCCESS' && (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-medium text-white">Password Updated Successfully</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Your new password has been securely registered. Redirecting to login in{' '}
                  <strong className="text-white font-mono">{redirectCountdown}s</strong>...
                </p>
              </div>
              <Link to="/login">
                <Button variant="primary" size="md" className="w-full mt-4 font-semibold">
                  Sign In Now
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;

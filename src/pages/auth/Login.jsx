import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';

import { login } from '../../store/slices/authSlice';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle
} from 'lucide-react';

import Logo from '../../components/common/Logo';
import { clsx as cn } from 'clsx';
import loginVideo from '../../assets/login_video.mp4';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [videoActive, setVideoActive] = useState(false);
  const videoRef = useRef(null);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  // Sync browser-autofilled credentials once after mount & on CSS autofill animation without continuous polling
  useEffect(() => {
    const syncAutofill = () => {
      if (emailInputRef.current?.value) {
        setEmail((prev) => prev || emailInputRef.current.value);
      }
      if (passwordInputRef.current?.value) {
        setPassword((prev) => prev || passwordInputRef.current.value);
      }
    };

    const t1 = setTimeout(syncAutofill, 150);
    const t2 = setTimeout(syncAutofill, 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // Defer 6MB background ambient video download until first user interaction (eliminates LCP & network payload bottleneck)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (navigator.connection?.saveData) return;

    const activateVideo = () => {
      setVideoActive(true);
      window.removeEventListener('pointerdown', activateVideo);
      window.removeEventListener('keydown', activateVideo);
      window.removeEventListener('mousemove', activateVideo);
    };

    window.addEventListener('pointerdown', activateVideo, { once: true, passive: true });
    window.addEventListener('keydown', activateVideo, { once: true, passive: true });
    window.addEventListener('mousemove', activateVideo, { once: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', activateVideo);
      window.removeEventListener('keydown', activateVideo);
      window.removeEventListener('mousemove', activateVideo);
    };
  }, []);

  const handleVideoEnd = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const navigate = useNavigate();
  const dispatch = useDispatch();

  // =====================================================
  // LOGIN SUBMIT HANDLER
  // =====================================================
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPassword = password.trim();

      // Call FastAPI backend (loaded on submit so login screen never blocks on axios parse)
      const { default: api } = await import('../../services/api');
      const response = await api.post('/api/auth/login', {
        username: cleanEmail,
        password: cleanPassword
      });

      const rawAvatar = response.user?.avatar || response.user?.profile_picture || '';
      const resolvedAvatar = rawAvatar
        ? (typeof rawAvatar === 'string' && rawAvatar.startsWith('data:') && response.user?.employee_id
            ? `/api/employees/${response.user.employee_id}/avatar`
            : rawAvatar)
        : '';

      dispatch(
        login({
          token: response.access_token,
          id: response.user?.id || 'admin_01',
          employee_id: response.user?.employee_id || 'EMP-001',
          username: response.user?.username || cleanEmail,
          name: response.user?.full_name || response.user?.name || response.user?.username || cleanEmail,
          email: response.user?.username || cleanEmail,
          avatar: resolvedAvatar,
          profile_picture: resolvedAvatar,
          role: response.user?.role || 'SUPER_ADMIN',
          job_role: response.user?.job_role || response.user?.role || 'SUPER_ADMIN',
          must_change_password: Boolean(response.user?.must_change_password)
        })
      );

      navigate('/dashboard');
    } catch (error) {
      console.error('Login error:', error);
      const msg = error.response?.data?.detail || error.message || 'Invalid username or password';
      setErrorMessage(typeof msg === 'string' ? msg : 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-[#072b27] to-slate-900 font-sans overflow-hidden">
      {/* Deferred Ambient Background Video - Never blocks LCP or initial network payload */}
      <video
        ref={videoRef}
        src={videoActive ? loginVideo : undefined}
        autoPlay={videoActive}
        muted
        loop
        playsInline
        preload="none"
        onEnded={handleVideoEnd}
        className={cn(
          'absolute inset-0 w-full h-full object-cover pointer-events-none scale-105 origin-top-left transition-opacity duration-700',
          videoActive ? 'opacity-100' : 'opacity-0'
        )}
      />

      {/* Ambient Overlay */}
      <div className="absolute inset-0 bg-slate-950/35 dark:bg-slate-950/55 backdrop-blur-[1px] pointer-events-none" />

      {/* Login Card - Immediately visible at first paint for instant LCP */}
      <div className="relative z-10 w-full max-w-[360px] px-6 sm:px-7 py-10 sm:py-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-[20px] shadow-2xl border border-white/60 dark:border-slate-800">
        {/* Company Name & Brand Logo */}
        <div className="flex items-center justify-center mb-9">
          <Logo
            size="md"
            markClassName="w-[52px] h-[43px]"
            titleClassName="text-[17px] font-semibold tracking-tight"
            subClassName="text-[15px] font-medium text-slate-600 dark:text-slate-300"
          />
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-8 pt-3">
          {errorMessage && (
            <div className="p-3 rounded-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2.5 text-left">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="font-semibold">{errorMessage}</p>
            </div>
          )}

          {/* User ID - Floating Label */}
          <div className="relative text-left">
            <div className="relative flex items-center">
              <input
                ref={emailInputRef}
                id="login-user-id"
                type="text"
                value={email}
                placeholder=" "
                onChange={(e) => setEmail(e.target.value)}
                onInput={(e) => setEmail(e.target.value)}
                required
                className="floating-input w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white transition-colors duration-200 focus:outline-none focus:ring-0 focus:border-[#093e38] dark:focus:border-emerald-400"
              />

              <label
                htmlFor="login-user-id"
                className="floating-label absolute left-10 pointer-events-none select-none z-10 text-sm font-medium whitespace-nowrap"
              >
                User ID
              </label>

              <div className="floating-icon absolute left-3.5 pointer-events-none">
                <Mail className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Password - Floating Label */}
          <div className="relative text-left">
            <div className="relative flex items-center">
              <input
                ref={passwordInputRef}
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                placeholder=" "
                onChange={(e) => setPassword(e.target.value)}
                onInput={(e) => setPassword(e.target.value)}
                required
                className="floating-input w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 pl-10 pr-11 py-3 text-sm text-slate-900 dark:text-white transition-colors duration-200 focus:outline-none focus:ring-0 focus:border-[#093e38] dark:focus:border-emerald-400"
              />

              <label
                htmlFor="login-password"
                className="floating-label absolute left-10 pointer-events-none select-none z-10 text-sm font-medium whitespace-nowrap"
              >
                Password
              </label>

              <div className="floating-icon absolute left-3.5 pointer-events-none">
                <Lock className="w-4 h-4" />
              </div>

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 z-10 cursor-pointer"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Sign In Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-[12px] bg-[#093e38] hover:bg-[#062c28] dark:bg-[#0d5951] dark:hover:bg-[#0a4640] text-white font-semibold text-sm shadow-md transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

export default Login;

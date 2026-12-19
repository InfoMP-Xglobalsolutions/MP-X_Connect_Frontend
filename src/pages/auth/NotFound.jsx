import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowLeft, Compass, Sparkles } from '@/icons/pageIcons';
import Logo from '../../components/common/Logo';

export const NotFound = () => {
  const navigate = useNavigate();
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  const handleGoBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(isAuthenticated ? '/dashboard' : '/login');
    }
  };

  const handleLogoClick = () => {
    navigate(isAuthenticated ? '/dashboard' : '/login');
  };

  return (
    <div className="min-h-screen bg-surface-light dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-8 relative overflow-hidden select-none transition-colors duration-300">
      {/* Dynamic Keyframe Animations */}
      <style>{`
        @keyframes floatHero {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-10px) rotate(0.8deg);
          }
        }
        @keyframes pulseAmbient {
          0%, 100% {
            opacity: 0.3;
            transform: scale(0.95);
          }
          50% {
            opacity: 0.75;
            transform: scale(1.18);
          }
        }
        @keyframes rotateOrbitClockwise {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes rotateOrbitCounter {
          0% {
            transform: rotate(360deg);
          }
          100% {
            transform: rotate(0deg);
          }
        }
        @keyframes gradientShift {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }
        @keyframes lineBreathe {
          0%, 100% {
            width: 36px;
            opacity: 0.6;
          }
          50% {
            width: 72px;
            opacity: 1;
          }
        }
        @keyframes floatParticle {
          0%, 100% {
            transform: translateY(0px) translateX(0px);
            opacity: 0.3;
          }
          50% {
            transform: translateY(-24px) translateX(12px);
            opacity: 0.9;
          }
        }
        .animate-float-hero {
          animation: floatHero 4.5s ease-in-out infinite;
        }
        .animate-pulse-ambient {
          animation: pulseAmbient 7s ease-in-out infinite;
        }
        .animate-orbit-cw {
          animation: rotateOrbitClockwise 20s linear infinite;
        }
        .animate-orbit-ccw {
          animation: rotateOrbitCounter 14s linear infinite;
        }
        .animate-gradient-text {
          background-size: 200% auto;
          animation: gradientShift 4s ease infinite;
        }
        .animate-line-breathe {
          animation: lineBreathe 3.5s ease-in-out infinite;
        }
        .animate-particle-1 {
          animation: floatParticle 5s ease-in-out infinite;
        }
        .animate-particle-2 {
          animation: floatParticle 7s ease-in-out infinite 1.5s;
        }
        .animate-particle-3 {
          animation: floatParticle 6s ease-in-out infinite 3s;
        }
      `}</style>

      {/* Floating Animated Ambient Glow Spheres */}
      <div className="absolute top-1/4 left-1/4 w-[30rem] h-[30rem] bg-primary-500/15 dark:bg-primary-600/20 rounded-full blur-3xl pointer-events-none animate-pulse-ambient" />
      <div className="absolute bottom-1/4 right-1/4 w-[28rem] h-[28rem] bg-cyan-500/15 dark:bg-cyan-600/20 rounded-full blur-3xl pointer-events-none animate-pulse-ambient [animation-delay:3.5s]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] bg-indigo-500/10 dark:bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Floating Ambient Sparkle Particles */}
      <div className="absolute top-1/3 left-1/5 pointer-events-none animate-particle-1">
        <Sparkles className="w-5 h-5 text-indigo-400/60" />
      </div>
      <div className="absolute bottom-1/3 right-1/5 pointer-events-none animate-particle-2">
        <Sparkles className="w-6 h-6 text-cyan-400/60" />
      </div>
      <div className="absolute top-2/3 left-2/3 pointer-events-none animate-particle-3">
        <Sparkles className="w-4 h-4 text-purple-400/60" />
      </div>

      {/* Brand Logo */}
      <div className="relative z-10 transition-transform duration-300 hover:scale-105 cursor-pointer" onClick={handleLogoClick}>
        <Logo size="md" showText={true} showSubtitle={true} />
      </div>

      {/* Main Content Showcase */}
      <div className="relative z-10 max-w-lg w-full space-y-6">
        
        {/* Animated 404 Structure with Concentric Orbital Rings */}
        <div className="relative inline-flex flex-col items-center justify-center animate-float-hero">
          
          {/* Outer Rotating Orbital Ring */}
          <div className="absolute -inset-6 border border-dashed border-primary-500/20 dark:border-primary-400/20 rounded-full animate-orbit-cw pointer-events-none" />
          
          {/* Inner Counter-Rotating Orbital Ring */}
          <div className="absolute -inset-3 border border-dashed border-cyan-500/25 dark:border-cyan-400/25 rounded-full animate-orbit-ccw pointer-events-none" />

          {/* 404 Gradient Text with Scaled Down Font Size */}
          <span className="text-5xl sm:text-6xl font-black tracking-tighter bg-gradient-to-r from-primary-600 via-cyan-400 via-indigo-500 to-primary-600 animate-gradient-text bg-clip-text text-transparent drop-shadow-md select-none">
            404
          </span>
          
          {/* Shimmering Breathing Underline */}
          <div className="h-1 rounded-full bg-gradient-to-r from-primary-500 via-cyan-400 to-indigo-500 animate-line-breathe shadow-md shadow-primary-500/40 mt-1" />
        </div>

        {/* Text Details */}
        <div className="space-y-2 pt-2">
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            The page you are looking for does not exist, has been relocated, or is temporarily unavailable.
          </p>
        </div>

        {/* Action Button: Only "Go Back" */}
        <div className="flex items-center justify-center pt-3">
          <button
            onClick={handleGoBack}
            className="group relative inline-flex items-center gap-2.5 px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-primary-600 via-indigo-600 to-cyan-600 shadow-md shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/50 hover:-translate-y-1 active:translate-y-0 transition-all duration-200 cursor-pointer overflow-hidden"
          >
            {/* Shimmer reflection sweep on button */}
            <div className="absolute inset-0 w-1/2 h-full bg-white/20 skew-x-12 -translate-x-full group-hover:translate-x-[300%] transition-transform duration-700 pointer-events-none" />
            
            <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
            <span>Go Back</span>
          </button>
        </div>
      </div>

      {/* Footer Note */}
      <div className="relative z-10 pt-4 flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
        <Compass className="w-3.5 h-3.5 text-primary-500/80 animate-spin [animation-duration:12s]" />
        <span>MP-X | Connect • Enterprise Workspace</span>
      </div>
    </div>
  );
};

export default NotFound;

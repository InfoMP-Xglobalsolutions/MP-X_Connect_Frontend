import React from 'react';
import { Heart } from '@/icons/pageIcons';

export const Footer = () => {
  return (
    <footer className="h-14 border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 px-6 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
      <div className="flex items-center gap-2">
        <span>© {new Date().getFullYear()} MP-X | Connect.</span>
        <span className="hidden sm:inline text-slate-400">• All systems operational</span>
      </div>
      <div className="flex items-center gap-4">
        <a href="#privacy" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Privacy</a>
        <a href="#terms" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Terms</a>
        <a href="#support" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Support</a>
      </div>
    </footer>
  );
};

export default Footer;

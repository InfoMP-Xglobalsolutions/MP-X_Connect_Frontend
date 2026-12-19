import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from '@/icons/pageIcons';
import Button from '../../components/common/Button';

export const Unauthorized = () => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center space-y-4">
      <div className="w-16 h-16 rounded-3xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500">
        <ShieldAlert className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-medium text-white">403 - Access Restricted</h2>
      <p className="text-xs text-slate-400 max-w-sm">
        Your current role credentials do not possess authorized privileges for this module.
      </p>
      <Link to="/dashboard">
        <Button variant="primary" size="md" icon={ArrowLeft}>
          Return to Dashboard
        </Button>
      </Link>
    </div>
  );
};

export default Unauthorized;

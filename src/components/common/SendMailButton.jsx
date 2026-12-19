import React from 'react';
import { Mail } from '@/icons/pageIcons';

export const SendMailButton = ({ onSend, className = '', label = 'Send Mail' }) => {
  const handleClick = () => {
    if (onSend) onSend('zoho');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors focus:outline-none shadow-sm ${className}`}
      title="Send mail via Zoho Desktop App"
    >
      <Mail className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );
};

export default SendMailButton;

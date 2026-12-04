import React from 'react';

export const TypingIndicator = ({ typers = [], isGroup = false }) => {
  if (!typers || typers.length === 0) return null;

  const names = typers.map((t) => t.userName || 'Someone');
  const label =
    names.length === 1
      ? `${names[0]} is typing...`
      : names.length === 2
      ? `${names[0]} and ${names[1]} are typing...`
      : `${names[0]} and ${names.length - 1} others are typing...`;

  return (
    <div className="flex flex-col items-start gap-1 my-1 px-1 select-none animate-fade-in transition-all">
      {/* Group typing label if in group/community chat */}
      {isGroup && (
        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 pl-2">
          {label}
        </span>
      )}

      {/* WhatsApp-style Incoming Typing Bubble */}
      <div
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 rounded-2xl rounded-bl-xs border border-slate-200/80 dark:border-slate-700/80 shadow-2xs"
        aria-label={label}
        title={label}
      >
        <span
          className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-400 inline-block"
          style={{
            animation: 'typingPulseBounce 1.4s infinite ease-in-out',
            animationDelay: '0s',
          }}
        />
        <span
          className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-400 inline-block"
          style={{
            animation: 'typingPulseBounce 1.4s infinite ease-in-out',
            animationDelay: '0.2s',
          }}
        />
        <span
          className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-400 inline-block"
          style={{
            animation: 'typingPulseBounce 1.4s infinite ease-in-out',
            animationDelay: '0.4s',
          }}
        />
      </div>

      <style>{`
        @keyframes typingPulseBounce {
          0%, 80%, 100% {
            transform: translateY(0);
            opacity: 0.35;
          }
          40% {
            transform: translateY(-3.5px);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};

export default TypingIndicator;

import React, { useEffect, useRef, useMemo } from 'react';
import Avatar from '../common/Avatar';
import { AtSign, Shield, Users } from '@/icons/pageIcons';

/**
 * WhatsApp-style @mention dropdown for group chats.
 * Displays floating above composer, lists members with avatars and names,
 * and features the "@All" option at the top.
 */
export const MentionDropdown = ({
  isOpen,
  onClose,
  onSelect,
  members = [],
  currentUserId = null,
  query = '',
  selectedIndex = 0,
  setSelectedIndex,
  className = '',
}) => {
  const containerRef = useRef(null);
  const listRef = useRef(null);

  // Filter members based on query
  const { allOption, filteredMembers, totalItems } = useMemo(() => {
    const cleanQuery = (query || '').toLowerCase().trim();

    // Determine if "All" option matches
    const showAll = !cleanQuery || 'all'.includes(cleanQuery) || 'all'.startsWith(cleanQuery);
    const allOpt = showAll
      ? {
          id: '__all__',
          isAll: true,
          name: 'All',
          description: 'Mention all members in this chat',
        }
      : null;

    // Filter members (excluding current user where applicable)
    const filtered = (members || []).filter((m) => {
      const mId = String(m.id || m.employee_id || m.user_id || '').toLowerCase();
      const curId = String(currentUserId || '').toLowerCase();
      if (curId && mId && mId === curId) {
        return false;
      }

      if (!cleanQuery) return true;

      const name = String(m.name || m.employee_name || m.user_name || '').toLowerCase();
      const email = String(m.email || m.corporate_email || '').toLowerCase();
      const role = String(m.job_role || m.role || '').toLowerCase();

      return name.includes(cleanQuery) || email.includes(cleanQuery) || role.includes(cleanQuery);
    });

    const items = allOpt ? [allOpt, ...filtered] : filtered;
    return {
      allOption: allOpt,
      filteredMembers: filtered,
      totalItems: items,
    };
  }, [members, currentUserId, query]);

  // Keep selected index within valid bounds
  useEffect(() => {
    if (totalItems.length > 0 && selectedIndex >= totalItems.length) {
      setSelectedIndex?.(Math.max(0, totalItems.length - 1));
    }
  }, [totalItems.length, selectedIndex, setSelectedIndex]);

  // Scroll active item into view during keyboard navigation
  useEffect(() => {
    if (!listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-index="${selectedIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  // Click outside to close
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onClose?.();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      className={`absolute bottom-full mb-2 left-2 right-2 sm:left-4 sm:right-auto sm:w-80 max-w-[calc(100vw-2rem)] sm:max-w-sm z-40 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden flex flex-col animate-fade-in select-none ${className}`}
      role="listbox"
      aria-label="Mention members"
    >
      {/* Header bar */}
      <div className="px-3.5 py-2 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
          <span>Members in chat ({members.length})</span>
        </div>
        <span className="text-[10px] text-slate-400 font-normal">esc to dismiss</span>
      </div>

      {/* Scrollable list */}
      <div
        ref={listRef}
        className="max-h-60 sm:max-h-72 overflow-y-auto overscroll-contain divide-y divide-slate-100/60 dark:divide-slate-800/60"
      >
        {totalItems.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-400 dark:text-slate-500 select-none">
            No matching members found
          </div>
        ) : (
          totalItems.map((item, index) => {
            const isSelected = index === selectedIndex;

            // Render "@All" option at top
            if (item.isAll) {
              return (
                <button
                  key="__all__"
                  type="button"
                  data-index={index}
                  onClick={() => onSelect(item)}
                  onMouseEnter={() => setSelectedIndex?.(index)}
                  className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/90 dark:bg-slate-800/90 text-primary-950 dark:text-white'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-200'
                  }`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="w-9 h-9 rounded-full bg-blue-100/80 dark:bg-blue-950/70 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/50 dark:border-blue-800/50 shadow-2xs">
                    <AtSign className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                        All
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full font-semibold bg-blue-100 dark:bg-blue-950/80 text-[#3155D9] dark:text-blue-300">
                        Everyone
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      Mention all members in this chat
                    </p>
                  </div>
                </button>
              );
            }

            const memberName = item.name || item.employee_name || item.user_name || 'Member';
            const subInfo = item.job_role || item.role || item.department || item.email || '';
            const isAdmin = item.role === 'admin' || item.is_admin;

            return (
              <button
                key={item.id || item.employee_id || item.user_id || index}
                type="button"
                data-index={index}
                onClick={() => onSelect(item)}
                onMouseEnter={() => setSelectedIndex?.(index)}
                className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/90 dark:bg-slate-800/90 text-primary-950 dark:text-white'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-200'
                }`}
                role="option"
                aria-selected={isSelected}
              >
                <Avatar
                  src={item.avatar}
                  name={memberName}
                  size="sm"
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {memberName}
                    </span>
                    {isAdmin && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/50 shrink-0">
                        Admin
                      </span>
                    )}
                  </div>
                  {subInfo && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                      {subInfo}
                    </p>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default MentionDropdown;

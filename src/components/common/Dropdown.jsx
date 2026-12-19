import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from '@/icons/pageIcons';

import { cn } from '../../utils/cn';

export const Dropdown = ({
  trigger,
  items = [],
  align = 'right', // left | right
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedSubmenuIndex, setExpandedSubmenuIndex] = useState(null);
  const [submenuPos, setSubmenuPos] = useState({ top: 0, left: 0, side: 'left' });
  const [activeSubmenuItem, setActiveSubmenuItem] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });

  const dropdownRef = useRef(null);
  const menuPortalRef = useRef(null);
  const submenuPortalRef = useRef(null);
  const activeTriggerElRef = useRef(null);
  const closeTimeoutRef = useRef(null);

  const calculateMenuPosition = useCallback(() => {
    if (!dropdownRef.current) return;
    const rect = dropdownRef.current.getBoundingClientRect();
    const menuEl = menuPortalRef.current;
    const menuWidth = menuEl ? menuEl.offsetWidth : 200;
    const menuHeight = menuEl ? menuEl.offsetHeight : Math.min(items.length * 40 + 16, 320);

    // Calculate vertical position (prefer opening downwards, flip upwards if insufficient room below)
    let top = rect.bottom + 6;
    if (top + menuHeight > window.innerHeight - 10) {
      if (rect.top - menuHeight - 6 >= 10) {
        top = rect.top - menuHeight - 6;
      } else {
        top = Math.max(10, window.innerHeight - menuHeight - 10);
      }
    }

    // Calculate horizontal position
    let left;
    if (align === 'right') {
      left = rect.right - menuWidth;
    } else {
      left = rect.left;
    }

    // Ensure within viewport boundaries
    if (left + menuWidth > window.innerWidth - 10) {
      left = Math.max(10, window.innerWidth - menuWidth - 10);
    }
    if (left < 10) {
      left = 10;
    }

    setMenuPos({ top, left });
  }, [align, items.length]);

  const calculateSubmenuPosition = useCallback((el) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const submenuWidth = 200;
    const submenuHeight = 240;

    // Show status submenu on right side when clicking move to
    let side = 'right';
    let left = rect.right + 4;

    // Check if right side exceeds window boundary
    if (left + submenuWidth > window.innerWidth - 10) {
      if (rect.left - submenuWidth - 4 >= 10) {
        side = 'left';
        left = rect.left - submenuWidth - 4;
      } else {
        left = Math.max(10, window.innerWidth - submenuWidth - 10);
      }
    }

    let top = rect.top - 4;
    if (top + submenuHeight > window.innerHeight - 10) {
      top = Math.max(10, window.innerHeight - submenuHeight - 10);
    }

    setSubmenuPos({ top, left, side });
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      const clickedInsideDropdown = dropdownRef.current && dropdownRef.current.contains(e.target);
      const clickedInsideMenu = menuPortalRef.current && menuPortalRef.current.contains(e.target);
      const clickedInsideSubmenu = submenuPortalRef.current && submenuPortalRef.current.contains(e.target);

      if (!clickedInsideDropdown && !clickedInsideMenu && !clickedInsideSubmenu) {
        setIsOpen(false);
        setExpandedSubmenuIndex(null);
        setActiveSubmenuItem(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setExpandedSubmenuIndex(null);
      setActiveSubmenuItem(null);
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
      return;
    }
    const rafId = requestAnimationFrame(() => calculateMenuPosition());
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, calculateMenuPosition]);

  useEffect(() => {
    if (!isOpen) return;

    let rafId = null;
    const handleScrollOrResize = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (!dropdownRef.current) return;
        const rect = dropdownRef.current.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          setIsOpen(false);
          return;
        }
        calculateMenuPosition();
        if (activeTriggerElRef.current) {
          calculateSubmenuPosition(activeTriggerElRef.current);
        }
      });
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setExpandedSubmenuIndex(null);
        setActiveSubmenuItem(null);
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, { capture: true, passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScrollOrResize, { capture: true });
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, calculateMenuPosition, calculateSubmenuPosition]);

  const handleToggle = (e) => {
    e?.stopPropagation?.();
    if (!isOpen) {
      calculateMenuPosition();
    }
    setIsOpen((prev) => !prev);
  };

  const handleOpenSubmenu = (idx, item, el) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setExpandedSubmenuIndex(idx);
    setActiveSubmenuItem(item);
    activeTriggerElRef.current = el;
    calculateSubmenuPosition(el);
  };

  const handleScheduleCloseSubmenu = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      setExpandedSubmenuIndex(null);
      setActiveSubmenuItem(null);
    }, 250);
  };

  const handleCancelCloseSubmenu = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <div onClick={handleToggle} className="cursor-pointer inline-flex">
        {trigger}
      </div>

      {/* Main Dropdown Menu rendered via Portal to render outside card/column overflow box */}
      {isOpen &&
        createPortal(
          <div
            ref={menuPortalRef}
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
              zIndex: 9999,
            }}
            className={cn(
              'min-w-[190px] max-h-[min(380px,calc(100vh-20px))] overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 focus:outline-none animate-in fade-in zoom-in-95 duration-100',
              className
            )}
          >
            {items.map((item, idx) => {
              if (item.divider) {
                return <div key={idx} className="my-1 border-t border-slate-100 dark:border-slate-800" />;
              }

              const Icon = item.icon;
              const hasSubItems = item.subItems && Array.isArray(item.subItems) && item.subItems.length > 0;
              const isSubmenuExpanded = expandedSubmenuIndex === idx;

              if (hasSubItems) {
                return (
                  <div
                    key={idx}
                    className="w-full relative"
                    onMouseEnter={(e) => handleOpenSubmenu(idx, item, e.currentTarget)}
                    onMouseLeave={handleScheduleCloseSubmenu}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isSubmenuExpanded) {
                          setExpandedSubmenuIndex(null);
                          setActiveSubmenuItem(null);
                        } else {
                          handleOpenSubmenu(idx, item, e.currentTarget);
                        }
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-2.5 px-3.5 py-2 text-xs font-medium text-left transition-colors cursor-pointer',
                        item.danger
                          ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80',
                        isSubmenuExpanded && 'bg-primary-50 dark:bg-primary-950/40 font-bold text-primary-600 dark:text-primary-400'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {Icon && <Icon className="w-4 h-4 shrink-0" />}
                        <span className="truncate">{item.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                    </button>
                  </div>
                );
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onMouseEnter={() => {
                    setExpandedSubmenuIndex(null);
                    setActiveSubmenuItem(null);
                    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (item.disabled) return;
                    if (item.onClick) item.onClick();
                    setIsOpen(false);
                    setExpandedSubmenuIndex(null);
                    setActiveSubmenuItem(null);
                  }}
                  disabled={item.disabled}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-left transition-colors cursor-pointer',
                    item.danger
                      ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80',
                    item.disabled && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  {Icon && <Icon className="w-4 h-4 shrink-0" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )}

      {/* Side Flyout Submenu rendered via Portal to prevent any parent overflow clipping */}
      {isOpen && expandedSubmenuIndex !== null && activeSubmenuItem?.subItems && (
        createPortal(
          <div
            ref={submenuPortalRef}
            onMouseEnter={handleCancelCloseSubmenu}
            onMouseLeave={handleScheduleCloseSubmenu}
            style={{
              position: 'fixed',
              top: `${submenuPos.top}px`,
              left: `${submenuPos.left}px`,
              zIndex: 10000,
            }}
            className="min-w-[190px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-1.5 focus:outline-none animate-in fade-in zoom-in-95 duration-100"
          >
            <div className="max-h-64 overflow-y-auto space-y-0.5">
              {activeSubmenuItem.subItems.map((sub, sIdx) => {
                const SubIcon = sub.icon;
                return (
                  <button
                    key={sIdx}
                    type="button"
                    disabled={sub.disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (sub.disabled) return;
                      if (sub.onClick) sub.onClick();
                      setIsOpen(false);
                      setExpandedSubmenuIndex(null);
                      setActiveSubmenuItem(null);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 px-3.5 py-1.5 text-xs text-left transition-colors cursor-pointer',
                      sub.disabled
                        ? 'opacity-40 cursor-not-allowed text-slate-400'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-950/40 dark:hover:text-primary-400 font-medium'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {SubIcon && <SubIcon className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{sub.label}</span>
                    </div>
                    {sub.badge && (
                      <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 shrink-0">
                        {sub.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )
      )}
    </div>
  );
};

export default Dropdown;

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Search, X, Smile } from '@/icons/pageIcons';
import CATEGORIZED_EMOJIS, { EMOJI_CATEGORIES, searchEmojis } from '../../utils/emojiData';

/**
 * EmojiPickerModal
 * Full Unicode/system emoji reaction picker matching MP-X design system.
 * 
 * Features:
 * - Full Unicode emojis grouped into 9 standard categories
 * - Native system emoji font rendering
 * - High-speed name/keyword search
 * - Category jump navigation tabs
 * - Hover preview bar with enlarged emoji and formal name
 * - Viewport-bounded positioning (never overflows edges)
 * - Mobile bottom-sheet / modal responsiveness
 * - Multiple reaction toggle indication
 */
export const EmojiPickerModal = ({
  isOpen,
  onClose,
  onSelectEmoji,
  selectedEmojis = [], // Emojis the current user has already added to this message
  anchorPosition = null, // { x, y } screen coordinates from right-click or button click
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState(EMOJI_CATEGORIES[0]?.id || 'smileys');
  const [hoveredEmoji, setHoveredEmoji] = useState(null);
  const [pickerPos, setPickerPos] = useState({ top: 100, left: 100 });

  const modalRef = useRef(null);
  const searchInputRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const categoryRefs = useRef({});

  const userEmojiSet = useMemo(() => {
    return new Set(Array.isArray(selectedEmojis) ? selectedEmojis : []);
  }, [selectedEmojis]);

  // Calculate viewport-safe coordinates whenever anchorPosition or isOpen changes
  useEffect(() => {
    if (!isOpen) return;

    const calculatePosition = () => {
      const pickerWidth = Math.min(360, window.innerWidth - 24);
      const pickerHeight = Math.min(440, window.innerHeight - 24);
      const margin = 12;

      let top = 80;
      let left = window.innerWidth / 2 - pickerWidth / 2;

      if (anchorPosition && typeof anchorPosition.x === 'number' && typeof anchorPosition.y === 'number') {
        // Position near the anchor point
        left = anchorPosition.x;
        top = anchorPosition.y;

        // If it overflows right, shift to left of anchor
        if (left + pickerWidth > window.innerWidth - margin) {
          left = window.innerWidth - pickerWidth - margin;
        }

        // If it overflows bottom, shift upwards
        if (top + pickerHeight > window.innerHeight - margin) {
          top = window.innerHeight - pickerHeight - margin;
        }

        // Clamp to minimum margins
        left = Math.max(margin, left);
        top = Math.max(margin, top);
      } else {
        // Center on screen
        left = Math.max(margin, (window.innerWidth - pickerWidth) / 2);
        top = Math.max(margin, (window.innerHeight - pickerHeight) / 2);
      }

      setPickerPos({ top, left });
    };

    calculatePosition();
    window.addEventListener('resize', calculatePosition);
    return () => window.removeEventListener('resize', calculatePosition);
  }, [isOpen, anchorPosition]);

  // Auto-focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
    } else {
      setSearchQuery('');
      setHoveredEmoji(null);
    }
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        onClose();
      }
    };
    if (isOpen) {
      // Delay slightly to prevent the click that opened it from immediately closing it
      const timer = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 50);
      return () => {
        clearTimeout(timer);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen, onClose]);

  // Filtered search results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return searchEmojis(searchQuery);
  }, [searchQuery]);

  // Smooth scroll to category
  const scrollToCategory = useCallback((categoryId) => {
    setActiveCategory(categoryId);
    setSearchQuery('');
    const targetEl = categoryRefs.current[categoryId];
    if (targetEl && scrollContainerRef.current) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Update active tab on scroll
  const handleScroll = () => {
    if (searchQuery.trim()) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const scrollTop = container.scrollTop;
    for (const cat of EMOJI_CATEGORIES) {
      const el = categoryRefs.current[cat.id];
      if (el) {
        const top = el.offsetTop - container.offsetTop;
        if (scrollTop >= top - 40) {
          setActiveCategory(cat.id);
        }
      }
    }
  };

  const handleSelect = (emojiChar) => {
    if (onSelectEmoji) {
      onSelectEmoji(emojiChar);
    }
    onClose();
  };

  if (!isOpen) return null;

  const isMobile = window.innerWidth < 640;

  return (
    <div
      className={`fixed inset-0 z-[100] ${
        isMobile
          ? 'bg-slate-900/40 backdrop-blur-xs flex items-end justify-center'
          : 'bg-transparent pointer-events-auto'
      }`}
      onClick={isMobile ? onClose : undefined}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Emoji Reaction Picker"
        onClick={(e) => e.stopPropagation()}
        style={
          isMobile
            ? {}
            : {
                position: 'fixed',
                top: `${pickerPos.top}px`,
                left: `${pickerPos.left}px`,
              }
        }
        className={`w-full sm:w-[360px] h-[480px] max-h-[85vh] sm:max-h-[460px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden animate-slide-up select-none text-slate-800 dark:text-slate-100 font-sans`}
      >
        {/* Header: Title, Search bar, and Close button */}
        <div className="p-3 pb-2.5 border-b border-slate-100 dark:border-slate-800 shrink-0 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400 flex items-center justify-center">
                <Smile className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-medium text-slate-900 dark:text-slate-100 tracking-tight">
                Add Reaction
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search Bar */}
          <div
            onClick={() => searchInputRef.current?.focus()}
            className="flex items-center w-full h-9 px-3 gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 focus-within:ring-2 focus-within:ring-[#3155D9]/20 focus-within:border-[#3155D9] transition-all cursor-text shadow-2xs"
          >
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search emojis by name..."
              className="w-full flex-1 min-w-0 bg-transparent border-none outline-none p-0 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-0 leading-normal"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="p-0.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors shrink-0 cursor-pointer flex items-center justify-center"
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Navigation Bar (when not searching) */}
        {!searchQuery.trim() && (
          <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-850/50 overflow-x-auto no-scrollbar">
            {EMOJI_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => scrollToCategory(cat.id)}
                  className={`p-1.5 rounded-lg text-sm transition-all duration-150 flex items-center justify-center shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-slate-800 shadow-2xs scale-110'
                      : 'opacity-60 hover:opacity-100 hover:bg-white/60 dark:hover:bg-slate-800/60'
                  }`}
                  title={cat.name}
                  aria-label={cat.name}
                >
                  <span className="leading-none">{cat.icon}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Emoji Scroll Area */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-3 space-y-4"
        >
          {/* SEARCH RESULTS VIEW */}
          {searchResults !== null ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Search Results
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {searchResults.length} {searchResults.length === 1 ? 'emoji' : 'emojis'}
                </span>
              </div>
              {searchResults.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <span className="text-3xl block">🔍</span>
                  <p className="text-xs font-semibold">No emojis found</p>
                  <p className="text-[11px] text-slate-400">Try searching for face, heart, cat, fire...</p>
                </div>
              ) : (
                <div className="grid grid-cols-7 sm:grid-cols-8 gap-1">
                  {searchResults.map((item, idx) => {
                    const isSelected = userEmojiSet.has(item.emoji);
                    return (
                      <button
                        key={`${item.emoji}-${idx}`}
                        type="button"
                        onClick={() => handleSelect(item.emoji)}
                        onMouseEnter={() => setHoveredEmoji(item)}
                        className={`w-9 h-9 sm:w-8.5 sm:h-8.5 rounded-xl flex items-center justify-center text-xl sm:text-lg transition-transform duration-100 hover:scale-130 active:scale-110 cursor-pointer ${
                          isSelected
                            ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] ring-2 ring-[#3155D9] scale-105'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        style={{
                          fontFamily:
                            '"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", sans-serif',
                        }}
                        title={item.name}
                      >
                        <span className="leading-none select-none">{item.emoji}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* CATEGORIZED VIEW */
            CATEGORIZED_EMOJIS.map((category) => (
              <div
                key={category.id}
                ref={(el) => (categoryRefs.current[category.id] = el)}
                className="space-y-1.5"
              >
                <div className="sticky top-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs py-1 z-10">
                  <h4 className="text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{category.icon}</span>
                    <span>{category.name}</span>
                  </h4>
                </div>
                <div className="grid grid-cols-7 sm:grid-cols-8 gap-1">
                  {category.emojis.map((item) => {
                    const isSelected = userEmojiSet.has(item.emoji);
                    return (
                      <button
                        key={item.emoji}
                        type="button"
                        onClick={() => handleSelect(item.emoji)}
                        onMouseEnter={() => setHoveredEmoji(item)}
                        className={`w-9 h-9 sm:w-8.5 sm:h-8.5 rounded-xl flex items-center justify-center text-xl sm:text-lg transition-transform duration-100 hover:scale-130 active:scale-110 cursor-pointer ${
                          isSelected
                            ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] ring-2 ring-[#3155D9] scale-105'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        style={{
                          fontFamily:
                            '"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", sans-serif',
                        }}
                        title={item.name}
                      >
                        <span className="leading-none select-none">{item.emoji}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Hover Preview Footer */}
        <div className="h-10 px-3.5 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/70 dark:bg-slate-850/70 flex items-center justify-between text-xs">
          {hoveredEmoji ? (
            <div className="flex items-center gap-2 truncate">
              <span
                className="text-xl leading-none"
                style={{
                  fontFamily:
                    '"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", sans-serif',
                }}
              >
                {hoveredEmoji.emoji}
              </span>
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 capitalize truncate">
                {hoveredEmoji.name}
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400 italic">
              Hover over an emoji to preview
            </span>
          )}
          <span className="text-[10px] text-slate-400 font-mono shrink-0">
            System Unicode
          </span>
        </div>
      </div>
    </div>
  );
};

export default EmojiPickerModal;

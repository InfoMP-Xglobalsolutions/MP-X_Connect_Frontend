import React, { useState, useMemo, useRef, useEffect, lazy, Suspense } from 'react';
import { Building2, ChevronDown, Play, Pause } from '@/icons/pageIcons';
import { formatCurrency } from '../../utils/formatCurrency';

const TransactionDetailModal = lazy(() => import('../finance/TransactionDetailModal'));

const TIERS = [
  {
    id: 'all',
    label: 'All Tiers',
    badgeText: 'All',
    color: 'neutral',
    dotClass: 'bg-slate-400',
    textClass: 'text-slate-700 dark:text-slate-200',
    hoverClass: 'hover:bg-slate-100 dark:hover:bg-slate-700/60',
    activeClass: 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white',
  },
  {
    id: 'Enterprise Tier',
    label: 'Enterprise Tier',
    badgeText: 'Enterprise',
    color: 'purple',
    dotClass: 'bg-purple-500',
    textClass: 'text-purple-600 dark:text-purple-400',
    hoverClass: 'hover:bg-purple-50 dark:hover:bg-purple-950/40',
    activeClass:
      'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-semibold',
  },
  {
    id: 'Premier Tier',
    label: 'Premier Tier',
    badgeText: 'Premier',
    color: 'green',
    dotClass: 'bg-emerald-500',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    hoverClass: 'hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
    activeClass:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold',
  },
  {
    id: 'Growth Tier',
    label: 'Growth Tier',
    badgeText: 'Growth',
    color: 'blue',
    dotClass: 'bg-blue-500',
    textClass: 'text-blue-600 dark:text-blue-400',
    hoverClass: 'hover:bg-blue-50 dark:hover:bg-blue-950/40',
    activeClass:
      'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold',
  },
];

export const TopCustomers = ({ customers = [] }) => {
  // Filters state
  const [amountFilter, setAmountFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [isTierDropdownOpen, setIsTierDropdownOpen] = useState(false);
  const tierDropdownRef = useRef(null);

  // Animation pause controls
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Selected account for transaction details popup
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (tierDropdownRef.current && !tierDropdownRef.current.contains(event.target)) {
        setIsTierDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter accounts dynamically based on amount and tier
  const filteredAccounts = useMemo(() => {
    return (customers || []).filter((cust) => {
      const amt = Number(cust.spent || 0);

      // 1. Amount Filter
      let matchesAmount = true;
      if (amountFilter === '30k-50k') {
        matchesAmount = amt >= 30000 && amt <= 50000;
      } else if (amountFilter === '50k-100k') {
        matchesAmount = amt > 50000 && amt <= 100000;
      } else if (amountFilter === '100k+') {
        matchesAmount = amt > 100000;
      }

      // 2. Tier Filter
      let matchesTier = true;
      if (tierFilter !== 'all') {
        const planStr = (cust.plan || '').toLowerCase();
        const targetStr = tierFilter.toLowerCase();
        if (targetStr.includes('enterprise')) {
          matchesTier = planStr.includes('enterprise');
        } else if (targetStr.includes('premier') || targetStr.includes('premium')) {
          matchesTier = planStr.includes('premier') || planStr.includes('premium');
        } else if (targetStr.includes('growth')) {
          matchesTier = planStr.includes('growth');
        } else {
          matchesTier = planStr === targetStr;
        }
      }

      return matchesAmount && matchesTier;
    });
  }, [customers, amountFilter, tierFilter]);

  // Proportional scroll duration for a constant, smooth gliding velocity when sliding
  const scrollDuration = useMemo(() => {
    const count = filteredAccounts.length;
    return Math.max(25, count * 4.5);
  }, [filteredAccounts.length]);

  const hasActiveFilters = amountFilter !== 'all' || tierFilter !== 'all';

  const resetFilters = () => {
    setAmountFilter('all');
    setTierFilter('all');
  };

  const renderCard = (cust, isSlider = true) => {
    const tierName =
      cust.plan ||
      (cust.spent >= 50000 ? 'Enterprise Tier' : cust.spent >= 30000 ? 'Premier Tier' : 'Growth Tier');
    const isEnterprise = tierName.toLowerCase().includes('enterprise');
    const isPremier =
      tierName.toLowerCase().includes('premier') || tierName.toLowerCase().includes('premium');

    const badgeStyle = isEnterprise
      ? 'bg-purple-100/90 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/80'
      : isPremier
      ? 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80'
      : 'bg-blue-100/90 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/80';

    const iconStyle = isEnterprise
      ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-200/60 dark:border-purple-800/60'
      : isPremier
      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/60'
      : 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200/60 dark:border-blue-800/60';

    return (
      <div
        onClick={() => setSelectedTransaction(cust)}
        className={`${
          isSlider ? 'w-[290px] sm:w-[320px]' : 'w-full'
        } p-4 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between hover:border-primary-400 dark:hover:border-primary-500 hover:bg-white dark:hover:bg-slate-800 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none group min-h-[125px]`}
      >
        <div className="min-w-0 mb-3">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${iconStyle} transition-transform group-hover:scale-105`}
              >
                <Building2 className="w-4 h-4" />
              </div>
              <p
                className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors"
                title={cust.name}
              >
                {cust.name}
              </p>
            </div>
            <span
              className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border shrink-0 ${badgeStyle}`}
            >
              {tierName}
            </span>
          </div>
          <p
            className="text-[11px] text-slate-500 dark:text-slate-400 truncate pl-10"
            title={cust.industry}
          >
            {cust.industry || 'Technology Client'}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Total Billed</span>
          </div>
          <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100 tracking-tight">
            {formatCurrency(cust.spent || 0)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm overflow-hidden">
      {/* Header with Title, Tier Indicators and Interactive Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div className="flex items-start sm:items-center gap-3">
          <div className="flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0 mt-0.5 sm:mt-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">
                Key Enterprise Accounts
              </h2>
              <span className="text-xs text-slate-600 dark:text-slate-400 font-normal">
                ({filteredAccounts.length}{' '}
                {filteredAccounts.length === 1 ? 'account' : 'accounts'})
              </span>
            </div>
          </div>
        </div>

        {/* Filter & Control Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Amount Filter */}
          <div className="relative">
            <select
              value={amountFilter}
              onChange={(e) => setAmountFilter(e.target.value)}
              aria-label="Filter by Amount"
              className="text-xs font-medium bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 pr-7 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-1 focus:ring-primary-500 cursor-pointer appearance-none transition-colors"
            >
              <option value="all">All Amounts</option>
              <option value="30k-50k">₹30,000–₹50,000</option>
              <option value="50k-100k">₹50,000–₹1,00,000</option>
              <option value="100k+">₹1,00,000+</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
              <ChevronDown className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Tier Filter Custom Dropdown with Enterprise (Purple), Premier (Green), Growth (Blue) */}
          <div className="relative" ref={tierDropdownRef}>
            <button
              type="button"
              onClick={() => setIsTierDropdownOpen((prev) => !prev)}
              aria-label="Filter by Tier"
              className={`flex items-center justify-between gap-2 text-xs font-medium border rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer min-w-[120px] ${
                tierFilter === 'Enterprise Tier'
                  ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700'
                  : tierFilter === 'Premier Tier'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : tierFilter === 'Growth Tier'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span>{tierFilter === 'all' ? 'All Tiers' : tierFilter}</span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  isTierDropdownOpen ? 'rotate-180 text-primary-500' : 'text-slate-400'
                }`}
              />
            </button>

            {isTierDropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 duration-100">
                {TIERS.map((tier) => {
                  const isSelected = tierFilter === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        setTierFilter(tier.id);
                        setIsTierDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors text-left cursor-pointer ${
                        isSelected ? tier.activeClass : `${tier.textClass} ${tier.hoverClass}`
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{tier.label}</span>
                      </div>
                      {isSelected && <span className="text-[11px] font-bold">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Play/Pause Animation Toggle - shown only when continuous slider is active */}
          {filteredAccounts.length > 4 && (
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              title={isPaused ? 'Resume sliding' : 'Pause sliding'}
              aria-label={isPaused ? 'Resume sliding' : 'Pause sliding'}
              className="p-1.5 min-w-[28px] min-h-[28px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              {isPaused ? (
                <Play className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Pause className="w-3.5 h-3.5 fill-current" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Account Cards Display */}
      {filteredAccounts.length === 0 ? (
        /* Empty State */
        <div className="text-center py-10 bg-slate-50/50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
          <Building2 className="w-8 h-8 text-slate-500 mx-auto mb-2 opacity-80" />
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            No enterprise accounts match the selected filters
          </p>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
            Try adjusting the Amount or Tier filters to display matching portfolios.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 px-3 py-1.5 text-xs font-semibold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 rounded-lg hover:bg-primary-100 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : filteredAccounts.length <= 4 ? (
        /* 1 to 4 accounts: display each account only once without any duplicate cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-1">
          {filteredAccounts.map((cust) => (
            <div key={cust.id} className="min-w-0">
              {renderCard(cust, false)}
            </div>
          ))}
        </div>
      ) : (
        /* More than 4 accounts: Continuous infinite horizontal slider */
        <div
          className="relative w-full overflow-hidden py-1"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Subtle Left and Right fade masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-14 bg-gradient-to-r from-white dark:from-slate-900 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-14 bg-gradient-to-l from-white dark:from-slate-900 to-transparent z-10" />

          {/* Continuous scrolling track */}
          <div
            key={`${amountFilter}-${tierFilter}`}
            className="mpx-continuous-track flex w-max"
            style={{
              animationDuration: `${scrollDuration}s`,
              animationPlayState: isPaused || isHovered ? 'paused' : 'running',
            }}
          >
            {/* Set 1: each matching account appears exactly once */}
            <div className="flex shrink-0">
              {filteredAccounts.map((cust, idx) => (
                <div key={`s1-${cust.id}-${idx}`} className="pr-4 shrink-0">
                  {renderCard(cust, true)}
                </div>
              ))}
            </div>

            {/* Set 2: Duplicate Set for Seamless Continuous Loop */}
            <div className="flex shrink-0" aria-hidden="true">
              {filteredAccounts.map((cust, idx) => (
                <div key={`s2-${cust.id}-${idx}`} className="pr-4 shrink-0">
                  {renderCard(cust, true)}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Transaction Details Popup Modal */}
      {selectedTransaction && (
        <Suspense fallback={null}>
          <TransactionDetailModal
            isOpen={!!selectedTransaction}
            onClose={() => setSelectedTransaction(null)}
            transaction={selectedTransaction}
          />
        </Suspense>
      )}
    </div>
  );
};

export default TopCustomers;

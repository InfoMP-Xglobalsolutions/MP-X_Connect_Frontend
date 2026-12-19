import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Trophy,
  Sparkles,
  Play,
  Pause,
  ArrowRight,
} from '@/icons/pageIcons';
import { cn } from '../../utils/cn';
import Modal from '../common/Modal';
import { employeeService } from '../../services/employeeService';
import { performanceService } from '../../services/performanceService';

const EmployeeProfile = lazy(() => import('../employees/EmployeeProfile'));

export const TopEmployees = ({ employees = [] }) => {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const cardsRef = useRef([]);

  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [activeCenterIndex, setActiveCenterIndex] = useState(0);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [livePerformance, setLivePerformance] = useState([]);

  // References for uninterrupted requestAnimationFrame continuous loop
  const scrollPosRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isPausedRef = useRef(false);
  const isModalOpenRef = useRef(false);
  const lastTimeRef = useRef(0);
  const rafIdRef = useRef(null);
  const cardConfigRef = useRef({ cardWidth: 340, gap: 20, itemWidth: 360, centerX: 600 });

  // Sync state with refs for zero-latency frame access
  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    isPausedRef.current = !isAutoPlaying;
  }, [isAutoPlaying]);

  useEffect(() => {
    isModalOpenRef.current = !!selectedEmployee;
  }, [selectedEmployee]);

  // Dynamically fetch top performers (score >= 85) from Employee Performance module
  useEffect(() => {
    let isMounted = true;
    const fetchLatestPerformance = async () => {
      try {
        const data = await performanceService.getTopPerformers(85);
        if (isMounted && Array.isArray(data)) {
          setLivePerformance(data);
        }
      } catch (err) {
        console.warn('Could not fetch top performers in TopEmployees:', err);
      }
    };

    fetchLatestPerformance();

    // Listen to real-time events to update dynamically whenever performance scores change
    const handlePerformanceUpdate = () => {
      fetchLatestPerformance();
    };

    window.addEventListener('mpx_performance_updated', handlePerformanceUpdate);
    window.addEventListener('mpx_tasks_updated', handlePerformanceUpdate);
    window.addEventListener('focus', handlePerformanceUpdate);

    return () => {
      isMounted = false;
      window.removeEventListener('mpx_performance_updated', handlePerformanceUpdate);
      window.removeEventListener('mpx_tasks_updated', handlePerformanceUpdate);
      window.removeEventListener('focus', handlePerformanceUpdate);
    };
  }, []);

  const handleOpenProfile = async (emp) => {
    const found =
      (employees || []).find(
        (e) =>
          (e.id && e.id === emp.id) ||
          (e.empId && e.empId === emp.empId) ||
          (e.name && e.name.trim().toLowerCase() === (emp.name || '').trim().toLowerCase())
      ) || emp;

    setSelectedEmployee(found);

    const empId = found.id || found.empId || found.employee_id;
    if (empId) {
      try {
        const fresh = await employeeService.getEmployeeById(empId);
        if (fresh && fresh.id) {
          setSelectedEmployee((prev) =>
            prev && (prev.id === empId || prev.name === found.name)
              ? {
                  ...prev,
                  ...fresh,
                  kpiScore: emp.kpiScore ?? fresh.kpiScore,
                  performanceScore: emp.performanceScore ?? fresh.performanceScore,
                  performanceRating: emp.performanceRating || fresh.performanceRating,
                }
              : prev
          );
        }
      } catch (err) {
        console.warn('Could not fetch fresh employee profile:', err);
      }
    }
  };

  // Helper to get clean 2-letter initials
  const getInitials = (text) => {
    if (!text) return 'MP';
    const parts = text.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return text.slice(0, 2).toUpperCase();
  };

  // Synchronize employee records with top performers (score >= 85) from Employee Performance module
  const synchronizedEmployees = useMemo(() => {
    const empMap = new Map();
    (Array.isArray(employees) ? employees : []).forEach((e) => {
      const eid = String(e.id || e.empId || e.employee_id || '').toLowerCase().trim();
      const ename = String(e.name || e.full_name || '').toLowerCase().trim();
      if (eid) empMap.set(eid, e);
      if (ename) empMap.set(ename, e);
    });

    if (Array.isArray(livePerformance) && livePerformance.length > 0) {
      return livePerformance
        .map((p) => {
          const empId = String(p.employee_id || p.id || '').toLowerCase().trim();
          const empName = String(p.employee_name || p.name || '').toLowerCase().trim();
          const matched = empMap.get(empId) || empMap.get(empName) || {};
          const score = Number(p.overall_score ?? p.overall ?? 0);

          return {
            ...matched,
            ...p,
            id: matched.id || p.id || p.employee_id,
            employee_id: p.employee_id || matched.employee_id || matched.empId,
            name: p.employee_name || matched.name || matched.full_name,
            full_name: p.employee_name || matched.full_name || matched.name,
            avatar: matched.avatar || p.avatar,
            role: matched.role || matched.jobTitle || p.job_role || 'Team Member',
            job_role: p.job_role || matched.job_role || matched.role,
            department: p.department || matched.department || 'Operations Delivery',
            performanceScore: score,
            overall_score: score,
            kpiScore: score,
            performanceRating: p.performance_rating || matched.performanceRating,
            attendanceRate: p.attendance_rate !== undefined ? p.attendance_rate : matched.attendanceRate,
            projectRate: p.project_completion_rate,
            sprintRate: p.sprint_completion_rate,
          };
        })
        .filter((emp) => Number(emp.performanceScore) >= 85);
    }

    const baseList = Array.isArray(employees) ? employees : [];
    return baseList
      .map((emp) => {
        const score = Number(emp.performanceScore ?? emp.kpiScore ?? 0);
        return {
          ...emp,
          performanceScore: score,
          overall_score: score,
        };
      })
      .filter((emp) => Number(emp.performanceScore) >= 85);
  }, [employees, livePerformance]);

  // Deduplicate and rank eligible employees strictly based on overall performance score >= 85
  // STRICT RULE: Only employees whose Overall Performance Score is >= 85/100 appear.
  // Employees scoring below 85 are completely excluded.
  const rankedEmployees = useMemo(() => {
    if (!synchronizedEmployees || synchronizedEmployees.length === 0) return [];

    const seen = new Set();
    const unique = [];

    for (const emp of synchronizedEmployees) {
      const cleanName = (emp.name || emp.full_name || '').trim().toLowerCase();
      const empId = String(emp.id || emp.empId || emp.employee_id || '').trim().toLowerCase();
      const key = cleanName || empId;

      if (key && !seen.has(key)) {
        seen.add(key);
        unique.push(emp);
      } else if (!key) {
        unique.push(emp);
      }
    }

    // Filter: Overall Performance Score must be >= 85
    const qualified = unique.filter((emp) => {
      const rawScore =
        emp.overall_score !== undefined && emp.overall_score !== null
          ? emp.overall_score
          : emp.performanceScore !== undefined && emp.performanceScore !== null
          ? emp.performanceScore
          : emp.kpiScore !== undefined && emp.kpiScore !== null
          ? emp.kpiScore
          : null;

      if (rawScore === null || rawScore === undefined || rawScore === '') {
        return false;
      }
      const score = Number(rawScore);
      return !isNaN(score) && score >= 85;
    });

    // Dynamic Ranking: Highest score ranked first (#1, #2, #3, ...)
    return qualified.sort((a, b) => {
      const scoreA = Number(a.overall_score ?? a.performanceScore ?? a.kpiScore ?? 0);
      const scoreB = Number(b.overall_score ?? b.performanceScore ?? b.kpiScore ?? 0);
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      const attA = Number(a.attendanceRate ?? a.attendance_rate ?? 0);
      const attB = Number(b.attendanceRate ?? b.attendance_rate ?? 0);
      if (attB !== attA) {
        return attB - attA;
      }
      return (a.name || a.full_name || '').localeCompare(b.name || b.full_name || '');
    });
  }, [synchronizedEmployees]);

  // Ensure base list has at least 3 unique items for continuous circular symmetry
  const basePerformers = useMemo(() => {
    if (rankedEmployees.length === 0) return [];
    if (rankedEmployees.length === 1) return rankedEmployees;
    if (rankedEmployees.length === 2) return [...rankedEmployees, ...rankedEmployees];
    return rankedEmployees;
  }, [rankedEmployees]);

  const N = basePerformers.length;

  // Build repeating sets so the infinite track spans far beyond any viewport
  const REPEATS = 5;
  const CENTER_SET = 2; // Middle set index (0, 1, [2], 3, 4)

  const multiTrack = useMemo(() => {
    if (N === 0) return [];
    return Array.from({ length: REPEATS }, () => basePerformers).flat();
  }, [basePerformers, N]);

  // Update layout geometry via ResizeObserver (avoids synchronous offsetWidth forced reflows)
  const applyWidthGeometry = useCallback((width) => {
    const resolvedWidth = width || window.innerWidth;
    const isMobile = resolvedWidth < 640;
    const isTablet = resolvedWidth >= 640 && resolvedWidth < 1024;

    const cardWidth = isMobile ? 285 : isTablet ? 320 : 350;
    const gap = isMobile ? 14 : 20;
    const itemWidth = cardWidth + gap;
    const centerX = resolvedWidth / 2;

    cardConfigRef.current = { cardWidth, gap, itemWidth, centerX };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          applyWidthGeometry(entry.contentRect.width);
        }
      });
      ro.observe(el);
      return () => ro.disconnect();
    }

    const rafId = requestAnimationFrame(() => {
      if (containerRef.current) applyWidthGeometry(containerRef.current.offsetWidth);
    });
    const onResize = () => applyWidthGeometry(containerRef.current?.offsetWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [applyWidthGeometry]);

  // Continuous Hardware-Accelerated Animation Loop
  useEffect(() => {
    if (N <= 1) return;

    // Movement speed: ~58 pixels/second
    const SPEED = 58;

    const tick = (now) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const deltaTime = Math.min(now - lastTimeRef.current, 100);
      lastTimeRef.current = now;

      const { cardWidth, itemWidth, centerX } = cardConfigRef.current;
      const cycleWidth = N * itemWidth;

      // Increment continuous horizontal translation when not paused or hovered or modal open
      if (!isHoveredRef.current && !isPausedRef.current && !isModalOpenRef.current) {
        scrollPosRef.current = (scrollPosRef.current + SPEED * (deltaTime / 1000)) % cycleWidth;
      }

      // Initial offset so Card 0 of CENTER_SET starts centered at scrollPos = 0
      const initialOffset = CENTER_SET * cycleWidth - centerX;
      const currentScroll = scrollPosRef.current;

      // Track which unique performer is currently closest to the center
      const currentEmpIdx = Math.round(currentScroll / itemWidth) % rankedEmployees.length;
      setActiveCenterIndex((prev) => (prev !== currentEmpIdx ? currentEmpIdx : prev));

      // Update every card in the multi-track via direct DOM transform
      const maxDistance = itemWidth * 1.35;

      for (let i = 0; i < multiTrack.length; i++) {
        const cardEl = cardsRef.current[i];
        if (!cardEl) continue;

        const cardCenterX = i * itemWidth - currentScroll - initialOffset;
        const distanceFromCenter = cardCenterX - centerX;
        const absDist = Math.abs(distanceFromCenter);

        // Prominence factor: 1.0 exactly at center, smoothly dropping to 0 as it moves away
        const factor = Math.max(0, 1 - absDist / maxDistance);

        // Scale: center card is 1.0 for pixel-perfect clarity; side cards are 0.88
        const scale = 0.88 + 0.12 * factor;

        // Blur calculation:
        // Main card in center (factor >= 0.82) has ZERO blur (crystal sharp, filter: none)
        // Side cards have smooth soft blur (up to 4.2px)
        const blurPx = factor >= 0.82 ? 0 : Math.max(0, (1 - factor) * 4.2);

        // Fade cards out towards the container edges
        const opacity = Math.max(0, Math.min(1, 0.4 + 0.6 * factor));
        const zIndex = Math.round(10 + factor * 25);

        // Pixel-aligned integer translation to prevent sub-pixel font anti-aliasing fuzziness
        const pixelX = Math.round(cardCenterX - cardWidth / 2);

        cardEl.style.transform = `translate3d(${pixelX}px, -50%, 0) scale(${scale.toFixed(3)})`;
        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.filter = factor >= 0.82 ? 'none' : `blur(${blurPx.toFixed(1)}px)`;
        cardEl.style.zIndex = zIndex;
        cardEl.style.pointerEvents = 'auto';

        // Tag center prominent card only when state flips to prevent per-frame style recalculation
        const nextProminent = factor > 0.7 ? 'true' : 'false';
        if (cardEl.dataset.prominent !== nextProminent) {
          cardEl.dataset.prominent = nextProminent;
        }
      }

      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, [multiTrack, N, rankedEmployees.length]);

  // Jump to specific performer smoothly
  const handleJumpToPerformer = useCallback(
    (targetRankIndex) => {
      const { itemWidth } = cardConfigRef.current;
      scrollPosRef.current = targetRankIndex * itemWidth;
      setActiveCenterIndex(targetRankIndex);
    },
    []
  );

  // Single performer center positioning
  useEffect(() => {
    if (N === 1 && cardsRef.current[CENTER_SET]) {
      const { cardWidth, centerX } = cardConfigRef.current;
      const cardEl = cardsRef.current[CENTER_SET];
      cardEl.style.transform = `translate3d(${Math.round(centerX - cardWidth / 2)}px, -50%, 0) scale(1)`;
      cardEl.style.opacity = '1';
      cardEl.style.filter = 'none';
      cardEl.style.zIndex = '30';
      cardEl.dataset.prominent = 'true';

      // Hide extra duplicates
      for (let i = 0; i < multiTrack.length; i++) {
        if (i !== CENTER_SET && cardsRef.current[i]) {
          cardsRef.current[i].style.display = 'none';
        }
      }
    }
  }, [N, multiTrack.length]);

  if (!rankedEmployees || rankedEmployees.length === 0) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm h-full flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500/20 via-orange-500/10 to-primary-500/20 border border-amber-500/30 flex items-center justify-center text-amber-600 shrink-0 shadow-sm">
              <Trophy className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-medium text-slate-900 dark:text-slate-100">Top Performance</h2>
            </div>
          </div>
          <NavLink
            to="/employees/performance"
            className="text-xs font-semibold text-primary-700 dark:text-primary-400 hover:underline flex items-center gap-1 py-1"
          >
            Performance Module <ArrowRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>
        <div className="text-center py-6 flex-1 flex flex-col justify-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            No employees currently meet the top performance threshold (&ge; 85/100).
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Only employees whose overall performance score evaluated by the Employee Performance module is 85 or higher will be featured here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm overflow-hidden space-y-4 h-full flex flex-col justify-between">
      {/* Borderless cards: Main is crystal sharp, sides are softly blurred */}
      <style>{`
        .mpx-performer-card {
          position: absolute;
          top: 50%;
          left: 0;
          height: 310px;
          border-radius: 1.5rem;
          padding: 1.25rem 1.35rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border: none !important;
          outline: none !important;
          transition: box-shadow 0.3s ease, background 0.3s ease;
          will-change: transform, opacity, filter;
          user-select: none;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        .mpx-performer-card[data-prominent="true"] {
          border: none !important;
          outline: none !important;
          box-shadow: 0 20px 45px -12px rgba(0, 0, 0, 0.12), 0 8px 18px -4px rgba(0, 0, 0, 0.06);
          background: #ffffff;
        }
        .dark .mpx-performer-card[data-prominent="true"] {
          border: none !important;
          outline: none !important;
          background: #1e293b;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.55);
        }
        .mpx-performer-card[data-prominent="false"] {
          border: none !important;
          outline: none !important;
          background: rgba(248, 250, 252, 0.92);
          box-shadow: 0 4px 15px -2px rgba(0, 0, 0, 0.04);
        }
        .dark .mpx-performer-card[data-prominent="false"] {
          border: none !important;
          outline: none !important;
          background: rgba(30, 41, 59, 0.75);
          box-shadow: 0 4px 15px -2px rgba(0, 0, 0, 0.2);
        }
      `}</style>

      {/* 1. Header Bar matching Project Overview styling */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center text-amber-500 shrink-0">
            <Trophy className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100">
                Top Performance
              </h2>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" /> Continuous Center Spotlight
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls & View All */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          {N > 1 && (
            <button
              type="button"
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              title={isAutoPlaying ? 'Pause continuous rotation' : 'Resume continuous rotation'}
              aria-label={isAutoPlaying ? 'Pause continuous rotation' : 'Resume continuous rotation'}
              className="p-1.5 min-h-[28px] rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors shadow-xs active:scale-95 flex items-center gap-1.5 text-xs font-semibold px-2.5 cursor-pointer"
            >
              {isAutoPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                  <span className="text-[11px] hidden md:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-700 fill-emerald-700 dark:text-emerald-400 dark:fill-emerald-400" />
                  <span className="text-[11px] hidden md:inline text-emerald-700 dark:text-emerald-400">Play</span>
                </>
              )}
            </button>
          )}

          <NavLink
            to="/employees/performance"
            className="text-xs font-semibold text-primary-700 dark:text-primary-400 hover:underline flex items-center gap-1 ml-1 py-1"
          >
            Performance Module <ArrowRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>
      </div>

      {/* 2. Full-Width Continuous Horizontal Stage with Center Spotlight */}
      <div
        ref={containerRef}
        className="w-full relative h-[340px] sm:h-[360px] overflow-hidden select-none cursor-grab active:cursor-grabbing"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={() => setIsHovered(true)}
        onTouchEnd={() => setIsHovered(false)}
      >
        {/* Subtle left & right edge gradient fade masks */}
        <div className="absolute left-0 top-0 bottom-0 w-10 sm:w-20 bg-gradient-to-r from-white dark:from-slate-900 to-transparent z-40 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-10 sm:w-20 bg-gradient-to-l from-white dark:from-slate-900 to-transparent z-40 pointer-events-none" />

        {/* Continuous Multi-Track Cards */}
        {multiTrack.map((emp, idx) => {
          const score = Number(
            emp.performanceScore ?? emp.kpiScore ?? emp.performance_score ?? emp.overall ?? 0
          );

          // Find this employee's rank in rankedEmployees (1-indexed)
          const rankIdx = rankedEmployees.findIndex(
            (r) =>
              (r.id && (r.id === emp.id || r.id === emp.empId || r.id === emp.employee_id)) ||
              (r.employee_id && (r.employee_id === emp.employee_id || r.employee_id === emp.id)) ||
              (r.name && emp.name && r.name.trim().toLowerCase() === emp.name.trim().toLowerCase())
          );
          const rankNumber = rankIdx >= 0 ? rankIdx + 1 : (idx % N) + 1;

          // Progress bar gradient & text color
          let scoreGradient = 'from-emerald-500 via-teal-400 to-emerald-300';
          let scoreColor = 'text-emerald-700 dark:text-emerald-400';
          if (score < 60) {
            scoreGradient = 'from-slate-400 to-slate-500';
            scoreColor = 'text-slate-700 dark:text-slate-300';
          } else if (score < 75) {
            scoreGradient = 'from-amber-500 to-orange-400';
            scoreColor = 'text-amber-700 dark:text-amber-400';
          } else if (score < 90) {
            scoreGradient = 'from-primary-600 to-cyan-500';
            scoreColor = 'text-primary-700 dark:text-primary-400';
          }

          // Rank badge styling
          let rankBadge = (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700/60">
              #{rankNumber} Rank
            </span>
          );
          if (rankNumber === 1) {
            rankBadge = (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-700 to-amber-800 text-white shadow-xs">
                ★ #1 Top Performer
              </span>
            );
          } else if (rankNumber === 2) {
            rankBadge = (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100 border border-slate-300/60 dark:border-slate-600/60">
                #2 Rank
              </span>
            );
          } else if (rankNumber === 3) {
            rankBadge = (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-200/60 dark:border-amber-800/60">
                #3 Rank
              </span>
            );
          } else {
            rankBadge = (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                #{rankNumber} Rank
              </span>
            );
          }

          return (
            <div
              key={`${emp.id || emp.empId || emp.name}-${idx}`}
              ref={(el) => {
                cardsRef.current[idx] = el;
              }}
              onClick={() => handleOpenProfile(emp)}
              className="mpx-performer-card cursor-pointer group"
              style={{
                width: cardConfigRef.current.cardWidth,
              }}
            >
              {/* Top Rank Badge & Rating */}
              <div className="flex items-center justify-between relative z-10 w-full mb-1">
                {rankBadge}
                {emp.performanceRating ? (
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                    {emp.performanceRating}
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    Evaluated
                  </span>
                )}
              </div>

              {/* Center Identity Section (Single clean circular profile with zero double circles) */}
              <div className="flex flex-col items-center text-center my-auto py-1 relative z-10">
                <div className="relative mb-3 shrink-0 flex items-center justify-center">
                  {emp.avatar ? (
                    <img
                      src={emp.avatar}
                      alt={emp.name || emp.full_name}
                      width={72}
                      height={72}
                      loading="lazy"
                      decoding="async"
                      className="w-16 h-16 sm:w-18 sm:h-18 rounded-full object-cover shadow-sm ring-2 ring-primary-500/20"
                    />
                  ) : (
                    <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-tr from-primary-600 to-cyan-500 text-white font-bold text-lg sm:text-xl flex items-center justify-center shadow-sm select-none">
                      {getInitials(emp.name || emp.full_name)}
                    </div>
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 tracking-tight group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                  {emp.name || emp.full_name}
                </h3>
                <p className="text-xs font-semibold text-primary-700 dark:text-primary-400 mt-0.5">
                  {emp.role || emp.jobTitle || emp.job_role || 'Team Member'}
                </p>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  {emp.department || 'Operations Delivery'}
                </span>
              </div>

              {/* Bottom Section: Performance Score & Progress Bar */}
              <div className="mt-auto pt-2.5 border-t border-slate-100 dark:border-slate-800/80 relative z-10 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Performance Score
                  </span>
                  <span className={cn('text-sm font-extrabold', scoreColor)}>
                    {score % 1 === 0 ? score.toFixed(0) : score.toFixed(1)}/100
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shadow-inner">
                  <div
                    className={cn('h-full rounded-full bg-gradient-to-r transition-[width] duration-700', scoreGradient)}
                    style={{
                      width: `${Math.min(100, Math.max(10, score))}%`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <span className="text-[10px] text-slate-600 dark:text-slate-400">
                    ID: {emp.employee_id || emp.empId || emp.id}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenProfile(emp);
                    }}
                    className="font-semibold text-primary-700 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 group-hover:translate-x-0.5 transition-transform flex items-center gap-1 text-[11px] py-1 px-1 cursor-pointer"
                  >
                    Profile <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Bottom Carousel Status Indicator & Performer Jump Dots */}
      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/60">
        <span className="flex items-center gap-2">
          <span
            className={cn(
              'w-2 h-2 rounded-full transition-colors',
              isAutoPlaying && !isHovered ? 'bg-emerald-600' : 'bg-amber-500'
            )}
          />
          {isHovered ? (
            <span className="text-amber-700 dark:text-amber-400 font-medium">
              Paused on cursor hover (move away to resume continuous slide)
            </span>
          ) : isAutoPlaying ? (
            <span>Continuous infinite stream • Center spotlight active • Hover to pause</span>
          ) : (
            <span>Continuous animation paused</span>
          )}
        </span>

        {/* Performer Jump Dots */}
        <div className="flex items-center gap-0.5">
          {rankedEmployees.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleJumpToPerformer(i)}
              className="min-w-[24px] min-h-[24px] p-1 flex items-center justify-center cursor-pointer"
              title={`Rank #${i + 1} Performer`}
              aria-label={`Jump to Rank #${i + 1} Performer`}
            >
              <span
                className={cn(
                  'block h-1.5 rounded-full transition-[width,background-color] duration-300',
                  activeCenterIndex === i
                    ? 'w-5 bg-primary-600 dark:bg-primary-400 shadow-xs'
                    : 'w-1.5 bg-slate-400 dark:bg-slate-600 hover:bg-slate-500'
                )}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Employee Profile Modal */}
      {selectedEmployee && (
        <Modal
          isOpen={!!selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
          title="Employee Profile"
          maxWidth="max-w-2xl"
        >
          <Suspense fallback={<div className="p-6 text-center text-xs text-slate-600 dark:text-slate-300">Loading profile...</div>}>
            <EmployeeProfile
              employee={selectedEmployee}
              onEdit={(emp) => {
                const target = emp || selectedEmployee;
                const targetId = target?.id || target?.empId || target?.employee_id || target?.name;
                setSelectedEmployee(null);
                navigate(`/employees?edit=${encodeURIComponent(targetId)}`, {
                  state: { editEmployeeId: targetId, employee: target },
                });
              }}
              onClose={() => setSelectedEmployee(null)}
            />
          </Suspense>
        </Modal>
      )}
    </div>
  );
};

export default TopEmployees;

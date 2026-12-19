const formatDateKey = (d) => {
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  const clean = String(dateStr).trim().slice(0, 10);
  const ymd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
  const dmy = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  const d = new Date(`${clean}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
};
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Search,
  Grid,
  List,
  Clock,
  MapPin,
  Users,
  CheckSquare,
  Sparkles,
  Palmtree,
  UserCheck
} from '@/icons/pageIcons';
import Button from '../common/Button';
import { getDynamicObservances } from '../../services/calendarservice';

export const CalendarView = ({
  events = [],
  holidays = [],
  selectedDate,
  onAddEvent,
  onEventClick,
  onYearChange,
  isAdmin: propIsAdmin,
}) => {
  const authState = useMemo(() => {
    try {
      const saved = sessionStorage.getItem('mpx_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, []);
  const userRole = (authState?.role || '').toUpperCase();
  const isAdmin = propIsAdmin !== undefined ? Boolean(propIsAdmin) : (userRole === 'SUPER_ADMIN' || userRole === 'ADMIN');
  const [currentDate, setCurrentDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  });

  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'day'

  useEffect(() => {
    if (selectedDate && selectedDate instanceof Date && !isNaN(selectedDate.getTime())) {
      setCurrentDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()));
    }
  }, [selectedDate]);
  const dayGridRef = useRef(null);
  const [currentMinutesNow, setCurrentMinutesNow] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentMinutesNow(now.getHours() * 60 + now.getMinutes());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll day view to daytime / current time
  useEffect(() => {
    if (viewMode === 'day' && dayGridRef.current) {
      const isDayToday = selectedDayStr === todayStr;
      const targetMin = isDayToday ? Math.max(0, currentMinutesNow - 60) : 7 * 60;
      dayGridRef.current.scrollTop = targetMin;
    }
  }, [viewMode, currentDate]);
  const [searchFilter, setSearchFilter] = useState('');
  const [showEventsFilter, setShowEventsFilter] = useState(true);
  const [showObservancesFilter, setShowObservancesFilter] = useState(true);
  const [showApprovedLeavesFilter, setShowApprovedLeavesFilter] = useState(true);
  const [showSprintTasksFilter, setShowSprintTasksFilter] = useState(true);

  const daysOfWeek = [
    { name: 'Sun', fullName: 'Sunday', isWeekend: true },
    { name: 'Mon', fullName: 'Monday', isWeekend: false },
    { name: 'Tue', fullName: 'Tuesday', isWeekend: false },
    { name: 'Wed', fullName: 'Wednesday', isWeekend: false },
    { name: 'Thu', fullName: 'Thursday', isWeekend: false },
    { name: 'Fri', fullName: 'Friday', isWeekend: false },
    { name: 'Sat', fullName: 'Saturday', isWeekend: true },
  ];

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const lastYearRef = useRef(year);
  useEffect(() => {
    if (lastYearRef.current !== year) {
      lastYearRef.current = year;
      if (onYearChange) {
        onYearChange(year);
      }
    }
  }, [year, onYearChange]);

  const normalizeDateKey = (val) => {
    if (!val) return '';
    const str = String(val).trim().split('T')[0].split(' ')[0];
    const parts = str.split(/[-/.]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      } else if (parts[2].length === 4) {
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    return str;
  };

  const dynamicObservances = getDynamicObservances(year);
  const allObservances = (Array.isArray(holidays) && holidays.length > 0 ? holidays : dynamicObservances);

  const observanceByDate = useMemo(() => {
    const map = new Map();
    if (showObservancesFilter) {
      (allObservances || []).forEach((h) => {
        if (!h) return;
        const rawDate = h.holiday_date || h.date || h.start_date || '';
        const dStr = normalizeDateKey(rawDate);
        const name = String(h.holiday_name || h.name || h.title || '').trim();
        if (dStr && name) {
          if (map.has(dStr)) {
            const existing = map.get(dStr);
            if (!existing.includes(name)) {
              map.set(dStr, `${existing} / ${name}`);
            }
          } else {
            map.set(dStr, name);
          }
        }
      });
    }
    return map;
  }, [allObservances, showObservancesFilter]);

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  };

  const prevPeriod = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month - 1, 1));
    } else if (viewMode === 'week') {
      const d = new Date(currentDate);
      d.setDate(d.getDate() - 7);
      setCurrentDate(d);
    } else if (viewMode === 'day') {
      const d = new Date(currentDate);
      d.setDate(d.getDate() - 1);
      setCurrentDate(d);
    } else {
      setCurrentDate(new Date(year, month - 1, 1));
    }
  };

  const nextPeriod = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month + 1, 1));
    } else if (viewMode === 'week') {
      const d = new Date(currentDate);
      d.setDate(d.getDate() + 7);
      setCurrentDate(d);
    } else if (viewMode === 'day') {
      const d = new Date(currentDate);
      d.setDate(d.getDate() + 1);
      setCurrentDate(d);
    } else {
      setCurrentDate(new Date(year, month + 1, 1));
    }
  };

  const todayDate = new Date();
  const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;

  // Optimized: Memoized filtered events
  const filteredEvents = useMemo(() => {
    return (events || []).filter((e) => {
      if (e.isTaskEntry) {
        return false;
      } else if (e.isLeaveEntry) {
        const lType = String(e.type || '').toLowerCase();
        const lId = String(e.id || e.leaveId || '').toLowerCase();
        if (lType.includes('sprint') || lId.includes('sprint')) return false;
        return true;
      } else {
        if (!showEventsFilter) return false;
      }
      if (!searchFilter.trim()) return true;
      const q = searchFilter.toLowerCase().trim();
      return (
        (e.title && e.title.toLowerCase().includes(q)) ||
        (e.employeeName && e.employeeName.toLowerCase().includes(q)) ||
        (e.assignee && e.assignee.toLowerCase().includes(q)) ||
        (e.location && e.location.toLowerCase().includes(q)) ||
        (e.type && e.type.toLowerCase().includes(q)) ||
        (e.sprint && e.sprint.toLowerCase().includes(q))
      );
    });
  }, [events, showEventsFilter, searchFilter]);

  // High-performance Date Index Map (O(1) lookup per date)
  const eventsByDateMap = useMemo(() => {
    const map = new Map();
    (filteredEvents || []).forEach((e) => {
      if (!e) return;
      if (e.isLeaveEntry) {
        const s = normalizeDateKey(e.startDate || e.date);
        const end = normalizeDateKey(e.endDate || e.startDate || e.date);
        if (s && end) {
          const startD = parseLocalDate(s);
          const endD = parseLocalDate(end) || startD;
          if (startD && endD) {
            const cur = new Date(startD);
            let cnt = 0;
            while (cur <= endD && cnt < 366) {
              const k = formatDateKey(cur);
              if (!map.has(k)) map.set(k, []);
              map.get(k).push(e);
              cur.setDate(cur.getDate() + 1);
              cnt++;
            }
          }
        }
      } else {
        const k = normalizeDateKey(e.date);
        if (k) {
          if (!map.has(k)) map.set(k, []);
          map.get(k).push(e);
        }
      }
    });
    return map;
  }, [filteredEvents]);

  // Extract unique active approved leave entries for quick-access ribbon
  const uniqueLeavesByEmployee = useMemo(() => {
    const approvedLeavesList = (events || []).filter((e) => e && e.isLeaveEntry);
    return Array.from(
      new Map(approvedLeavesList.map((item) => [item.leaveId || item.title, item])).values()
    );
  }, [events]);

  const handleLeaveCardClick = (l) => {
    const rawDate = l.startDate || l.date;
    const targetDate = parseLocalDate(rawDate);
    if (targetDate) {
      setCurrentDate(targetDate);
      if (onYearChange && targetDate.getFullYear() !== year) {
        onYearChange(targetDate.getFullYear());
      }
    }
    if (onEventClick) {
      onEventClick(l);
    }
  };

  // Memoized Month Days Calculation (Instant Rendering)
  const calendarDays = useMemo(() => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = new Date(year, month, 1).getDay();

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = eventsByDateMap.get(dateStr) || [];

      const uniqueDayEvents = [];
      const seenKeys = new Set();
      dayEvents.forEach((evt) => {
        const key = evt.isLeaveEntry
          ? `leave-${evt.leaveId || evt.employeeName}-${dateStr}`
          : (evt.id || evt.title);
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          uniqueDayEvents.push(evt);
        }
      });

      days.push({
        day: d,
        dateStr,
        dayEvents: uniqueDayEvents,
        observance: observanceByDate.get(dateStr),
        isToday: dateStr === todayStr,
      });
    }
    return days;
  }, [year, month, eventsByDateMap, observanceByDate, todayStr]);

  // Memoized Week View Days Calculation
  const weekDays = useMemo(() => {
    const curr = new Date(currentDate);
    const first = curr.getDate() - curr.getDay();
    const days = [];
    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(curr.getFullYear(), curr.getMonth(), first + i);
      const dateStr = `${nextDay.getFullYear()}-${String(nextDay.getMonth() + 1).padStart(2, '0')}-${String(nextDay.getDate()).padStart(2, '0')}`;
      const wEvents = eventsByDateMap.get(dateStr) || [];

      const uniqueWEvents = [];
      const seenWKeys = new Set();
      wEvents.forEach((evt) => {
        const key = evt.isLeaveEntry ? `leave-${evt.leaveId || evt.employeeName}-${dateStr}` : (evt.id || evt.title);
        if (!seenWKeys.has(key)) {
          seenWKeys.add(key);
          uniqueWEvents.push(evt);
        }
      });

      days.push({
        dateObj: nextDay,
        dateStr,
        dayNumber: nextDay.getDate(),
        dayName: daysOfWeek[i].name,
        isToday: dateStr === todayStr,
        dayEvents: uniqueWEvents,
        observance: observanceByDate.get(dateStr),
      });
    }
    return days;
  }, [currentDate, eventsByDateMap, observanceByDate, todayStr, daysOfWeek]);

  // Selected Day View (Instant O(1) Lookup)
  const selectedDayStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
  const dayEventsList = useMemo(() => {
    const evts = eventsByDateMap.get(selectedDayStr) || [];
    const unique = [];
    const seen = new Set();
    evts.forEach((e) => {
      const key = e.isLeaveEntry ? `leave-${e.leaveId || e.employeeName}-${selectedDayStr}` : (e.id || e.title);
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(e);
      }
    });
    return unique;
  }, [eventsByDateMap, selectedDayStr]);
  const dayObservance = observanceByDate.get(selectedDayStr);

  // Agenda Items (Next 30 days)
  const agendaItems = [];
  const startAgendaDate = new Date(year, month, 1);
  const endAgendaDate = new Date(year, month + 2, 0);
  for (let d = new Date(startAgendaDate); d <= endAgendaDate; d.setDate(d.getDate() + 1)) {
    const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayEvts = filteredEvents.filter((e) => e && e.date === dStr);
    const obs = observanceByDate.get(dStr);
    if (dayEvts.length > 0 || obs) {
      agendaItems.push({
        dateObj: new Date(d),
        dateStr: dStr,
        events: dayEvts,
        observance: obs,
      });
    }
  }

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3 sm:p-4 shadow-sm space-y-3">
      {/* 1. GOOGLE CALENDAR HEADER CONTROL BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        {/* Left Side: Brand, Navigation & Today Pill */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 pr-2.5 border-r border-slate-200 dark:border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black shadow-sm">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 tracking-tight hidden sm:inline">
              Calendar
            </span>
          </div>

          <button
            onClick={handleToday}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all shadow-2xs"
          >
            Today
          </button>

          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-lg">
            <button
              onClick={prevPeriod}
              className="p-1 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              title="Previous"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={nextPeriod}
              className="p-1 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              title="Next"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight pl-1">
            {viewMode === 'day'
              ? currentDate.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'long', day: 'numeric', year: 'numeric' })
              : `${monthNames[month]} ${year}`}
          </h2>
        </div>

        {/* Right Side: Search, View Switcher & Create Button */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search schedule or employee..."
              className="pl-7 pr-2.5 py-1 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-36 sm:w-44"
            />
          </div>

          {/* View Mode Segmented Pill Selector (Month | Week | Day | Agenda) */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-xs font-bold border border-slate-200/80 dark:border-slate-700/80">
            {['month', 'week', 'day'].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-0.5 rounded-md capitalize transition-all ${
                  viewMode === mode
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-cyan-400 shadow-sm font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>


        </div>
      </div>

      {/* 2. MAIN CALENDAR BODY (FULL WIDTH) */}
      <div className="w-full">
        {/* A. MONTH VIEW */}
          {viewMode === 'month' && (
            <div className="space-y-1.5">
              {/* Day Name Header */}
              <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {daysOfWeek.map((day) => (
                  <div
                    key={day.name}
                    className={`py-1 rounded-lg ${
                      day.isWeekend
                        ? 'bg-slate-100/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                        : ''
                    }`}
                  >
                    {day.name}
                  </div>
                ))}
              </div>

              {/* Month Grid Cells */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((item, idx) => {
                  const dayOfWeekIndex = idx % 7;
                  const isWeekend = dayOfWeekIndex === 0 || dayOfWeekIndex === 6;

                  if (!item.day) {
                    return (
                      <div
                        key={idx}
                        className={`min-h-[58px] sm:min-h-[66px] rounded-lg border border-transparent opacity-30 ${
                          isWeekend
                            ? 'bg-slate-100/50 dark:bg-slate-800/30'
                            : 'bg-slate-50/40 dark:bg-slate-800/10'
                        }`}
                      />
                    );
                  }

                  const hasLeave = item.dayEvents.some((e) => e.isLeaveEntry);
                  const hasTask = item.dayEvents.some((e) => e.isTaskEntry);

                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        setCurrentDate(new Date(year, month, item.day));
                        setViewMode('day');
                      }}
                      className={`min-h-[60px] sm:min-h-[68px] rounded-lg p-1 sm:p-1.5 border transition-all duration-150 flex flex-col justify-between cursor-pointer group ${
                        item.isToday
                          ? 'bg-blue-50/40 dark:bg-blue-950/20 border-blue-400/60 dark:border-blue-700/50 shadow-xs'
                          : hasLeave
                          ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-800/60 hover:border-amber-400'
                          : hasTask
                          ? 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-300/80 dark:border-purple-800/60 hover:border-purple-400'
                          : item.observance
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200/70 dark:border-emerald-900/40 hover:border-emerald-300'
                          : isWeekend
                          ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-600'
                          : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      {/* Cell Header: Day Number */}
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[11px] font-bold w-5 h-5 flex items-center justify-center rounded-full transition-transform ${
                            item.isToday
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 group-hover:scale-110'
                          }`}
                        >
                          {item.day}
                        </span>

                        {(item.dayEvents.length > 0 || item.observance) && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              hasLeave
                                ? 'bg-amber-500'
                                : hasTask
                                ? 'bg-purple-500'
                                : item.observance
                                ? 'bg-emerald-500'
                                : 'bg-blue-500'
                            }`}
                          />
                        )}
                      </div>

                      {/* Cell Content: Observance pill or Event/Leave/Task pills */}
                      <div className="space-y-0.5 flex-1 mt-0.5">
                        {item.observance && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onEventClick) {
                                onEventClick({
                                  id: `OBS-${item.dateStr}`,
                                  isObservanceEntry: true,
                                  title: item.observance,
                                  date: item.dateStr,
                                  category: 'Government Holiday / National Observance',
                                  description: `Official regional or national observance predicted for ${item.dateStr}.`,
                                });
                              }
                            }}
                            className="px-1 py-0.5 rounded text-[9px] font-bold bg-emerald-100/90 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-200 truncate border border-emerald-200 dark:border-emerald-900/50 cursor-pointer hover:bg-emerald-200 dark:hover:bg-emerald-900 transition-colors"
                            title={item.observance}
                          >
                            {item.observance}
                          </div>
                        )}

                        {item.dayEvents.map((evt) => (
                          <div
                            key={evt.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onEventClick) onEventClick(evt);
                            }}
                            className={`px-1 py-0.5 rounded text-[9px] font-bold truncate transition-colors cursor-pointer ${
                              evt.isLeaveEntry
                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700/80 shadow-2xs hover:bg-amber-200'
                                : evt.isTaskEntry
                                ? 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200 border border-purple-300 dark:border-purple-700/80 shadow-2xs hover:bg-purple-200'
                                : 'bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 shadow-2xs'
                            }`}
                            title={
                              evt.isLeaveEntry
                                ? (isAdmin && evt.employeeName
                                    ? `Approved Leave: ${evt.employeeName} (${evt.type || 'Full Day'})`
                                    : `Approved Leave (${evt.type || 'Full Day'})`)
                                : evt.isTaskEntry
                                ? `Sprint Task: ${evt.taskTitle || evt.title} (${evt.assignee})`
                                : `${evt.time ? evt.time + ' • ' : ''}${evt.title}`
                            }
                          >
                            <div className="flex items-center gap-1 truncate">
                              {!evt.isLeaveEntry && !evt.isTaskEntry && (
                                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                              )}
                              <span className="truncate">
                                {evt.isLeaveEntry
                                  ? (isAdmin && evt.employeeName
                                      ? `${evt.type || 'Full Day Leave'} ${evt.employeeName}`
                                      : (evt.type || 'Approved Leave'))
                                  : evt.time
                                  ? `${evt.time.split('-')[0].trim()} ${evt.title}`
                                  : evt.title}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* B. WEEK VIEW */}
          {viewMode === 'week' && (
            <div className="space-y-2">
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {weekDays.map((d, i) => (
                  <div
                    key={i}
                    onClick={() => setCurrentDate(d.dateObj)}
                    className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                      d.isToday
                        ? 'bg-blue-600 text-white border-blue-600 font-extrabold shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                    }`}
                  >
                    <span className="text-[9px] uppercase font-bold tracking-wider block opacity-80">
                      {d.dayName}
                    </span>
                    <span className="text-sm font-bold block mt-0.5">{d.dayNumber}</span>
                  </div>
                ))}
              </div>

              {/* Day Schedules Column List */}
              <div className="grid grid-cols-7 gap-1.5 min-h-[220px]">
                {weekDays.map((d, i) => (
                  <div
                    key={i}
                    onClick={() => onAddEvent && onAddEvent(d.dateStr)}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5 cursor-pointer hover:border-blue-300"
                  >
                    {d.observance && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onEventClick) {
                            onEventClick({
                              id: `OBS-${d.dateStr}`,
                              isObservanceEntry: true,
                              title: d.observance,
                              date: d.dateStr,
                              category: 'Government Holiday / National Observance',
                              description: `Official regional or national observance predicted for ${d.dateStr}.`,
                            });
                          }
                        }}
                        className="p-1 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 text-[10px] font-bold truncate cursor-pointer hover:bg-emerald-200 transition-colors"
                      >
                        {d.observance}
                      </div>
                    )}

                    {d.dayEvents.length === 0 && !d.observance ? (
                      <span className="text-[10px] text-slate-300 italic block text-center pt-4">Empty</span>
                    ) : (
                      d.dayEvents.map((evt) => (
                        <div
                          key={evt.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onEventClick) onEventClick(evt);
                          }}
                          className={`p-1.5 rounded-lg border text-[11px] font-bold space-y-0.5 transition-colors cursor-pointer ${
                            evt.isLeaveEntry
                              ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-200'
                              : evt.isTaskEntry
                              ? 'bg-purple-100 dark:bg-purple-950/60 border-purple-300 dark:border-purple-700 text-purple-900 dark:text-purple-200 hover:bg-purple-200'
                              : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900 text-blue-700 dark:text-cyan-300 hover:bg-blue-100'
                          }`}
                        >
                          <span className="block truncate">
                            {evt.isLeaveEntry
                              ? (isAdmin && evt.employeeName
                                  ? `${evt.type || 'Full Day Leave'} - ${evt.employeeName}`
                                  : (evt.type || 'Approved Leave'))
                              : evt.title}
                          </span>
                          <span className="text-[9px] text-slate-500 block font-semibold">
                            {evt.isLeaveEntry ? 'Approved Leave' : evt.isTaskEntry ? `Task • ${evt.assignee}` : evt.time}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* C. DAY VIEW (Google Calendar Style matching Image 2) */}
          {viewMode === 'day' && (() => {
            const isViewingToday = selectedDayStr === todayStr;
            const dayOfWeekStr = currentDate.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short' }).toUpperCase();
            const dayNum = currentDate.getDate();

            // Separate full-day items (leaves & observances) from timed events
            const allDayLeaves = dayEventsList.filter((e) => e.isLeaveEntry);
            const timedEvents = dayEventsList.filter((e) => !e.isLeaveEntry);

            const parseTimeToMin = (val, defaultMin = 540) => {
              if (!val) return defaultMin;
              const s = String(val).trim();
              const match = s.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
              if (match) {
                let h = parseInt(match[1], 10);
                const m = parseInt(match[2], 10);
                const ampm = (match[3] || '').toUpperCase();
                if (ampm === 'PM' && h < 12) h += 12;
                if (ampm === 'AM' && h === 12) h = 0;
                return h * 60 + m;
              }
              return defaultMin;
            };

            const formatHourLabel = (hour24) => {
              if (hour24 === 0) return '12 AM';
              if (hour24 === 12) return '12 PM';
              if (hour24 < 12) return `${hour24} AM`;
              return `${hour24 - 12} PM`;
            };

            const HOUR_HEIGHT = 60; // 60px per hour
            const redLineTop = (currentMinutesNow / 60) * HOUR_HEIGHT;

            return (
              <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs flex flex-col">
                {/* 1. Day Column Header (Day of week & Day Number Circle matching Image 2) */}
                <div className="flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-30">
                  {/* Left Spacer Column */}
                  <div className="w-16 sm:w-20 border-r border-slate-200 dark:border-slate-800" />

                  {/* Day Date Column Header */}
                  <div className="flex-1 py-3 px-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-center">
                        <span className={`text-[11px] font-extrabold uppercase tracking-wider ${
                          isViewingToday ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
                        }`}>
                          {dayOfWeekStr}
                        </span>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xl mt-0.5 transition-all ${
                          isViewingToday
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}>
                          {dayNum}
                        </div>
                      </div>

                      <div className="block pl-2">
                        <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {currentDate.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                        </h3>
                        <p className="text-xs text-slate-400">
                          {timedEvents.length} scheduled event(s) {allDayLeaves.length > 0 ? `• ${allDayLeaves.length} approved leave(s)` : ''}
                        </p>
                      </div>
                    </div>


                  </div>
                </div>

                {/* 2. All-Day Section (Government Holidays / Approved Employee Leaves) */}
                {(dayObservance || allDayLeaves.length > 0) && (
                  <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                    <div className="w-16 sm:w-20 border-r border-slate-200 dark:border-slate-800 flex items-center justify-center py-2 px-1">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider text-center">
                        All-day
                      </span>
                    </div>

                    <div className="flex-1 p-2 flex flex-wrap gap-2 items-center">
                      {dayObservance && (
                        <div
                          onClick={() => {
                            if (onEventClick) {
                              onEventClick({
                                id: `OBS-${selectedDayStr}`,
                                isObservanceEntry: true,
                                title: dayObservance,
                                date: selectedDayStr,
                                category: 'Government Holiday / National Observance',
                                description: `Official regional or national observance predicted for ${selectedDayStr}.`,
                              });
                            }
                          }}
                          className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800 cursor-pointer hover:bg-emerald-200 transition-colors flex items-center gap-1.5"
                          title={dayObservance}
                        >
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span>{dayObservance}</span>
                        </div>
                      )}

                      {allDayLeaves.map((leaveEvt) => (
                        <div
                          key={leaveEvt.id}
                          onClick={() => onEventClick && onEventClick(leaveEvt)}
                          className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700 cursor-pointer hover:bg-amber-200 transition-colors flex items-center gap-1.5 shadow-2xs"
                          title={isAdmin && leaveEvt.employeeName ? `Approved Leave: ${leaveEvt.employeeName} (${leaveEvt.type})` : `Approved Leave (${leaveEvt.type})`}
                        >
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span>
                            {isAdmin && leaveEvt.employeeName
                              ? `Approved Leave: ${leaveEvt.employeeName} (${leaveEvt.type})`
                              : `Approved Leave (${leaveEvt.type})`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2.5 Approved Employee Leaves for this Day */}
                {allDayLeaves.length > 0 && (
                  <div className="border-b border-amber-200/90 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 sm:p-4">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-2xs" />
                        <h4 className="text-xs font-medium uppercase tracking-wider text-amber-900 dark:text-amber-200">
                          {isAdmin ? `Employee(s) On Approved Leave (${allDayLeaves.length})` : 'Approved Leave'}
                        </h4>
                      </div>
                      <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        Official Time-Off
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {allDayLeaves.map((leaveEvt) => (
                        <div
                          key={leaveEvt.id}
                          onClick={() => onEventClick && onEventClick(leaveEvt)}
                          className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-800/80 hover:border-amber-500 shadow-xs hover:shadow-sm transition-all cursor-pointer group flex flex-col justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                Approved Leave
                              </span>
                              <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1 font-mono">
                                <Clock className="w-3.5 h-3.5 text-amber-600" /> {leaveEvt.days} day(s) duration
                              </span>
                            </div>

                            {isAdmin && leaveEvt.employeeName ? (
                              <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 flex items-center justify-center font-black text-sm">
                                  {leaveEvt.employeeName.charAt(0)}
                                </div>
                                <div>
                                  <h5 className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                                    {leaveEvt.employeeName}
                                  </h5>
                                  <p className="text-[11px] text-slate-400 font-mono">
                                    ID: {leaveEvt.employeeId || 'MPX-EMP'} {leaveEvt.employeeEmail ? `• ${leaveEvt.employeeEmail}` : ''}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 flex items-center justify-center font-black text-sm">
                                  <CheckSquare className="w-4 h-4 text-amber-700 dark:text-amber-300" />
                                </div>
                                <div>
                                  <h5 className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                                    {leaveEvt.type || 'Approved Leave'}
                                  </h5>
                                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                                    Approved Official Time-Off
                                  </p>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                              <div className="p-2 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
                                <span className="text-[10px] text-slate-400 uppercase font-bold block">Leave Type</span>
                                <span className="font-extrabold text-amber-900 dark:text-amber-200 text-xs">
                                  {leaveEvt.type}
                                </span>
                              </div>
                              <div className="p-2 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
                                <span className="text-[10px] text-slate-400 uppercase font-bold block">Date Range</span>
                                <span className="font-extrabold text-slate-800 dark:text-slate-200 text-xs">
                                  {leaveEvt.startDate} &rarr; {leaveEvt.endDate}
                                </span>
                              </div>
                            </div>

                            {leaveEvt.reason && (
                              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs">
                                <span className="text-[10px] text-slate-400 uppercase font-bold block">Reason</span>
                                <p className="text-slate-700 dark:text-slate-300 font-medium italic mt-0.5">
                                  "{leaveEvt.reason}"
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Time-Off Approved
                            </span>
                            <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-0.5 text-xs">
                              View Full Details &rarr;
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Day Meetings & Scheduled Events Section */}
                <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 sm:p-4">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shadow-2xs" />
                      <h4 className="text-xs font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Meetings & Scheduled Events for {currentDate.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric' })} ({timedEvents.length})
                      </h4>
                    </div>
                    {onAddEvent && (
                      <button
                        onClick={() => onAddEvent(selectedDayStr)}
                        className="text-xs font-bold text-blue-600 dark:text-cyan-400 hover:text-blue-700 flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Schedule meeting
                      </button>
                    )}
                  </div>

                  {timedEvents.length === 0 ? (
                    <div className="py-3 px-4 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center">
                      <p className="text-xs text-slate-400 font-medium">No meetings scheduled for this day.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {timedEvents.map((evt) => (
                        <div
                          key={evt.id}
                          onClick={() => onEventClick && onEventClick(evt)}
                          className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 shadow-2xs hover:shadow-xs transition-all cursor-pointer group flex flex-col justify-between"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                {evt.type ? String(evt.type).replace('_', ' ') : 'Meeting'}
                              </span>
                              <span className="text-xs font-mono font-bold text-blue-600 dark:text-cyan-400">
                                {evt.time || 'Scheduled'}
                              </span>
                            </div>
                            <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
                              {evt.title}
                            </h4>
                            {evt.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                                {evt.description}
                              </p>
                            )}
                            {evt.attendees && evt.attendees.length > 0 && (
                              <div className="flex items-center gap-1 text-[11px] text-slate-400 truncate pt-0.5">
                                <Users className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{Array.isArray(evt.attendees) ? evt.attendees.join(', ') : evt.attendees}</span>
                              </div>
                            )}
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
                            <span className="flex items-center gap-1 truncate max-w-[170px]">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{evt.location || 'Virtual / Online'}</span>
                            </span>
                            <span className="font-bold text-blue-600 dark:text-blue-400 flex items-center gap-0.5 text-xs">
                              Details &rarr;
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Google Calendar Hourly Grid (Matching Image 2) */}
                <div
                  ref={dayGridRef}
                  className="relative overflow-y-auto max-h-[620px] custom-scrollbar bg-white dark:bg-slate-900"
                >
                  <div className="flex relative" style={{ height: `${24 * HOUR_HEIGHT}px` }}>
                    {/* Left Hours Axis (1 AM, 2 AM, ..., 11 PM matching Image 2) */}
                    <div className="w-16 sm:w-20 border-r border-slate-200 dark:border-slate-800 relative select-none">
                      {Array.from({ length: 23 }, (_, i) => i + 1).map((hour) => (
                        <div
                          key={hour}
                          className="absolute right-0 pr-3 text-[11px] font-medium text-slate-400 dark:text-slate-500 -translate-y-1/2"
                          style={{ top: `${hour * HOUR_HEIGHT}px` }}
                        >
                          {formatHourLabel(hour)}
                        </div>
                      ))}
                    </div>

                    {/* Right Day Hourly Slots & Timeline Grid */}
                    <div
                      className="flex-1 relative cursor-pointer"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const clickY = e.clientY - rect.top;
                        const clickedHour = Math.floor(clickY / HOUR_HEIGHT);
                        const formattedH = String(clickedHour).padStart(2, '0') + ':00';
                        if (onAddEvent) onAddEvent(selectedDayStr, formattedH);
                      }}
                    >
                      {/* Horizontal Grid Lines at each hour */}
                      {Array.from({ length: 24 }, (_, i) => i).map((hour) => (
                        <div
                          key={hour}
                          className="absolute left-0 right-0 border-b border-slate-100 dark:border-slate-800/80"
                          style={{ top: `${hour * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
                        />
                      ))}

                      {/* Current Time Indicator (Red Dot + Red Line from Image 2) */}
                      {isViewingToday && (
                        <div
                          className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                          style={{ top: `${redLineTop}px` }}
                        >
                          {/* Red circle dot on left axis edge */}
                          <div className="w-2.5 h-2.5 rounded-full bg-red-500 -ml-[5px] ring-2 ring-white dark:ring-slate-900 shadow-sm" />
                          {/* Red horizontal line across the entire width */}
                          <div className="flex-1 h-[2px] bg-red-500" />
                        </div>
                      )}

                      {/* Timed Event Blocks */}
                      {timedEvents.map((evt) => {
                        const startMin = parseTimeToMin(evt.start_time || evt.time?.split('-')[0], 540);
                        const rawEnd = evt.end_time || (evt.time?.includes('-') ? evt.time.split('-')[1] : null);
                        const endMin = parseTimeToMin(rawEnd, startMin + 60);
                        const durationMin = Math.max(endMin - startMin, 30);

                        const topPx = (startMin / 60) * HOUR_HEIGHT;
                        const heightPx = Math.max((durationMin / 60) * HOUR_HEIGHT, 32);

                        return (
                          <div
                            key={evt.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onEventClick) onEventClick(evt);
                            }}
                            style={{
                              top: `${topPx}px`,
                              height: `${heightPx}px`,
                            }}
                            className="absolute left-3 right-6 rounded-lg p-2.5 text-xs text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 border-l-4 border-blue-800 shadow-sm transition-all cursor-pointer z-10 overflow-hidden flex flex-col justify-between"
                          >
                            <div className="space-y-0.5">
                              <span className="font-bold truncate block">{evt.title}</span>
                              <span className="text-[10px] opacity-90 block font-mono">{evt.time}</span>
                            </div>

                            {evt.location && (
                              <span className="text-[10px] opacity-80 flex items-center gap-1 mt-1 truncate">
                                <MapPin className="w-3 h-3" /> {evt.location}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* D. AGENDA VIEW */}

          {viewMode === 'agenda' && (
            <div className="space-y-3">
              <h3 className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Agenda Timeline ({agendaItems.length} days with items)
              </h3>

              {agendaItems.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                  <CalendarIcon className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-medium text-slate-500">No scheduled events or observances in range.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {agendaItems.map((item, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                          {item.dateObj.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        {item.observance && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onEventClick) {
                                onEventClick({
                                  id: `OBS-${item.dateStr}`,
                                  isObservanceEntry: true,
                                  title: item.observance,
                                  date: item.dateStr,
                                  category: 'Government Holiday / National Observance',
                                  description: `Official regional or national observance predicted for ${item.dateStr}.`,
                                });
                              }
                            }}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 cursor-pointer hover:bg-emerald-200 transition-colors"
                          >
                            {item.observance}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5 pl-1">
                        {item.events.map((evt) => (
                          <div
                            key={evt.id}
                            onClick={() => onEventClick && onEventClick(evt)}
                            className={`flex items-center justify-between p-2 rounded-xl transition-colors cursor-pointer text-xs ${
                              evt.isLeaveEntry
                                ? 'bg-amber-100/80 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 hover:bg-amber-200 font-extrabold'
                                : evt.isTaskEntry
                                ? 'bg-purple-100/80 text-purple-900 dark:bg-purple-950/70 dark:text-purple-200 hover:bg-purple-200 font-extrabold'
                                : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 font-bold'
                            }`}
                          >
                            <span>
                              {evt.isLeaveEntry
                                ? (isAdmin && evt.employeeName
                                    ? `${evt.type || 'Full Day Leave'} ${evt.employeeName}`
                                    : (evt.type || 'Approved Leave'))
                                : evt.title}
                            </span>
                            <span className="font-mono text-slate-500 text-[11px]">{evt.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  );
};

export default React.memo(CalendarView);

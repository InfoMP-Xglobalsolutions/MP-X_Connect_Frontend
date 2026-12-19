import React, { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  ArrowRight,
  ChevronRight,
  CalendarDays,
} from '@/icons/pageIcons';

const getLocalDateString = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const cleaned = timeStr.trim().toLowerCase();
  const match = cleaned.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?/);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3];
  if (ampm === 'pm' && hours < 12) hours += 12;
  if (ampm === 'am' && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const formatTimeDisplay = (timeStr, startTimeStr, endTimeStr) => {
  if (timeStr && typeof timeStr === 'string' && (timeStr.includes('AM') || timeStr.includes('PM'))) {
    return timeStr;
  }
  const formatSingle = (t) => {
    if (!t) return '';
    const m = String(t).match(/(\d{1,2}):(\d{2})/);
    if (!m) return t;
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${min} ${ampm}`;
  };

  if (startTimeStr && endTimeStr) {
    return `${formatSingle(startTimeStr)} - ${formatSingle(endTimeStr)}`;
  }
  if (startTimeStr) {
    return formatSingle(startTimeStr);
  }
  if (timeStr) {
    if (timeStr.includes('-')) {
      const parts = timeStr.split('-').map((s) => s.trim());
      return `${formatSingle(parts[0])} - ${formatSingle(parts[1])}`;
    }
    return formatSingle(timeStr);
  }
  return '09:00 AM';
};

export const StaffUpcomingEvents = ({
  user,
  userRole,
  events = [],
  projects = [],
}) => {
  const now = new Date();
  const todayStr = getLocalDateString(now);
  const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();

  const formatEventDate = (dateStr) => {
    if (!dateStr) return 'TBD';
    if (dateStr === todayStr) return 'Today';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = getLocalDateString(tomorrow);
    if (dateStr === tomorrowStr) return 'Tomorrow';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        return d.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',weekday: 'short', month: 'short', day: 'numeric' });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const getTypeBadgeStyle = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('sprint') || t.includes('planning')) {
      return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200/60 dark:border-indigo-800/60';
    }
    if (t.includes('review') || t.includes('retro')) {
      return 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200/60 dark:border-purple-800/60';
    }
    if (t.includes('client')) {
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/60';
    }
    if (t.includes('training') || t.includes('workshop')) {
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/60';
    }
    return 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200/60 dark:border-sky-800/60';
  };

  const upcomingEvents = useMemo(() => {
    const list = Array.isArray(events) ? events : [];
    const userName = (user?.name || user?.full_name || user?.username || '').toLowerCase().trim();
    const userEmail = (user?.email || '').toLowerCase().trim();
    const userEmpId = String(user?.employee_id || user?.empId || user?.id || '').toLowerCase().trim();
    const userRoleStr = (user?.role || userRole || '').toUpperCase().trim();
    const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRoleStr);

    const valid = [];

    for (const e of list) {
      if (!e) continue;
      const rawDate = e.date || e.event_date || '';
      const dateStr = rawDate ? String(rawDate).split('T')[0].split(' ')[0] : '';
      if (!dateStr) continue;

      // Exclude past dates
      if (dateStr < todayStr) continue;

      // Exclude cancelled meetings
      const rawStatus = String(e.status || e.event_status || '').toLowerCase().trim();
      const rawType = String(e.type || e.event_type || 'meeting').trim();
      const rawTitle = String(e.title || e.event_title || 'Meeting').trim();

      const isCancelled =
        rawStatus === 'cancelled' ||
        rawStatus === 'canceled' ||
        rawType.toLowerCase() === 'cancelled' ||
        rawType.toLowerCase() === 'canceled' ||
        rawTitle.toLowerCase().includes('[cancelled]') ||
        rawTitle.toLowerCase().includes('(cancelled)');

      if (isCancelled) continue;

      // Parse start and end times in minutes
      const rawStart = e.start_time || e.startTime || '';
      const rawEnd = e.end_time || e.endTime || '';
      const rawTime = e.time || '';

      const startMinutes = parseTimeToMinutes(rawStart || (rawTime.includes('-') ? rawTime.split('-')[0] : rawTime));
      let endMinutes = parseTimeToMinutes(rawEnd || (rawTime.includes('-') ? rawTime.split('-')[1] : ''));
      if (endMinutes === 0 && startMinutes > 0) {
        endMinutes = startMinutes + 60;
      }

      // If today, exclude if meeting has already concluded
      if (dateStr === todayStr && endMinutes > 0 && currentTotalMinutes > endMinutes) {
        continue;
      }

      // Check role-based & participant relevance
      let isRelevant = false;

      if (isAdmin) {
        isRelevant = true;
      } else {
        const typeLower = rawType.toLowerCase();
        const titleLower = rawTitle.toLowerCase();

        // 1. Company-wide / public events
        if (
          typeLower.includes('holiday') ||
          typeLower.includes('observance') ||
          typeLower.includes('all-hands') ||
          typeLower.includes('all hands') ||
          typeLower.includes('company') ||
          titleLower.includes('all-hands') ||
          titleLower.includes('all hands') ||
          titleLower.includes('holiday')
        ) {
          isRelevant = true;
        }

        // 2. User is Creator / Organizer / Host
        if (!isRelevant) {
          const creatorName = String(e.creator_name || e.creatorName || '').toLowerCase().trim();
          const hostEmail = String(e.host_email || e.hostEmail || '').toLowerCase().trim();
          if (
            (userName && creatorName && (creatorName.includes(userName) || userName.includes(creatorName))) ||
            (userEmail && hostEmail && hostEmail.includes(userEmail))
          ) {
            isRelevant = true;
          }
        }

        // 3. User is an Attendee
        if (!isRelevant) {
          const attendees = Array.isArray(e.attendees)
            ? e.attendees.map((a) => String(a).toLowerCase().trim())
            : typeof e.attendees === 'string'
            ? e.attendees.toLowerCase().split(',').map((s) => s.trim())
            : [];

          if (
            attendees.length === 0 ||
            attendees.includes('all') ||
            attendees.includes('everyone') ||
            attendees.includes('team') ||
            attendees.includes('company')
          ) {
            isRelevant = true;
          } else {
            for (const a of attendees) {
              if (!a) continue;
              if (userEmail && a.includes(userEmail)) {
                isRelevant = true;
                break;
              }
              if (userName && (a.includes(userName) || userName.includes(a))) {
                isRelevant = true;
                break;
              }
              if (userEmpId && a === userEmpId) {
                isRelevant = true;
                break;
              }
            }
          }
        }

        // 4. If PM, PL, or TL: check if project-related
        if (!isRelevant) {
          const isLeadOrManager = ['MANAGER', 'PROJECT_MANAGER', 'PROJECT MANAGER', 'OPERATIONS_MANAGER', 'TL', 'TEAM_LEAD', 'TEAM LEAD', 'PROJECT_LEAD', 'PROJECT LEAD', 'LEAD'].includes(userRoleStr);
          if (isLeadOrManager && Array.isArray(projects) && projects.length > 0) {
            const titleOrLoc = `${titleLower} ${String(e.location || e.location_room || '').toLowerCase()}`;
            const matchesProject = projects.some((p) => {
              const pTitle = (p.title || p.project_title || '').toLowerCase().trim();
              const pId = String(p.id || p.project_id || '').toLowerCase().trim();
              return (pTitle && titleOrLoc.includes(pTitle)) || (pId && titleOrLoc.includes(pId));
            });
            if (matchesProject) {
              isRelevant = true;
            }
          }
        }
      }

      if (isRelevant) {
        valid.push({
          ...e,
          id: e.id || `${dateStr}-${startMinutes}`,
          title: rawTitle,
          dateStr,
          isToday: dateStr === todayStr,
          type: rawType,
          startMinutes,
          timeDisplay: formatTimeDisplay(rawTime, rawStart, rawEnd),
        });
      }
    }

    // Sort ascending: nearest date first, then nearest time
    valid.sort((a, b) => {
      if (a.dateStr !== b.dateStr) {
        return a.dateStr.localeCompare(b.dateStr);
      }
      return a.startMinutes - b.startMinutes;
    });

    return valid;
  }, [events, todayStr, currentTotalMinutes, user, userRole, projects]);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
            Upcoming Events & Schedule
          </h3>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 border border-primary-200/60 dark:border-primary-800/60">
            {upcomingEvents.length}
          </span>
        </div>
        <NavLink
          to="/calendar"
          className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
        >
          Calendar <ArrowRight className="w-3.5 h-3.5" />
        </NavLink>
      </div>

      {/* Events List */}
      {upcomingEvents.length > 0 ? (
        <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
          {upcomingEvents.map((evt) => (
            <NavLink
              key={evt.id}
              to={`/calendar?eventId=${evt.id}`}
              className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 transition-all group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${getTypeBadgeStyle(
                        evt.type
                      )}`}
                    >
                      {evt.type}
                    </span>
                    {evt.isToday && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500 text-white animate-pulse">
                        TODAY
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors truncate">
                    {evt.title}
                  </p>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                    <span className="flex items-center gap-1 font-medium">
                      <CalendarDays className="w-3 h-3 text-slate-400" />
                      {formatEventDate(evt.dateStr)}
                    </span>
                    <span className="flex items-center gap-1 font-medium">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {evt.timeDisplay}
                    </span>
                    {(evt.location || evt.location_room) && (
                      <span className="flex items-center gap-1 truncate max-w-[120px]">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {evt.location || evt.location_room}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-primary-500 transition-colors mt-2 shrink-0" />
              </div>
            </NavLink>
          ))}
        </div>
      ) : (
        <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
          <Calendar className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="font-semibold text-slate-600 dark:text-slate-300">No upcoming events scheduled</p>
          <NavLink to="/calendar">
            <button className="mt-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 hover:bg-primary-500/20 transition-colors">
              Open Calendar
            </button>
          </NavLink>
        </div>
      )}
    </div>
  );
};

export default StaffUpcomingEvents;

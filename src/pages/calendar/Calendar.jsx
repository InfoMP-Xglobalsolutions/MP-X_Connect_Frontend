import { useSearchParams } from "react-router-dom";
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import CalendarView from '../../components/calendar/CalendarView';
import EventCard from '../../components/calendar/EventCard';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EventForm from '../../components/calendar/EventForm';
import PageSkeleton from '../../components/common/PageSkeleton';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { calendarService, DEFAULT_HOLIDAYS } from '../../services/calendarservice';
import { employeeService } from '../../services/employeeService';
import { notificationService } from '../../services/notificationService';
import { setNotifications } from '../../store/slices/notificationSlice';
import { setLeaves } from '../../store/slices/employeeSlice';
import { useAuth } from '../../hooks/useAuth';
import {
  CalendarDays,
  Users,
  MapPin,
  Clock,
  Plus,
  Landmark,
  UserCheck,
  Calendar as CalIcon,
  FileText,
  CheckCircle,
  Palmtree,
  CheckSquare,
  Sparkles,
  Briefcase,
  Video,
  Mail,
  Send,
  Check,
} from 'lucide-react';
import { openProviderMailCompose } from '../../utils/projectMailTemplates';

const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  if (dateStr instanceof Date) {
    return isNaN(dateStr.getTime()) ? null : new Date(dateStr.getFullYear(), dateStr.getMonth(), dateStr.getDate());
  }
  const s = String(dateStr).trim();
  if (!s) return null;

  // Split on T or space if present
  const base = s.split('T')[0].split(' ')[0];

  // YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  const ymd = base.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymd) {
    return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
  }

  // DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
  const dmy = base.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  }

  const fallback = new Date(s);
  if (!isNaN(fallback.getTime())) {
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }
  return null;
};

const formatDateKey = (d) => {
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getDatesInRange = (startStr, endStr) => {
  if (!startStr) return [];
  const s = parseLocalDate(startStr);
  if (!s) return [];
  const e = parseLocalDate(endStr) || s;
  const list = [];
  const cur = new Date(s.getFullYear(), s.getMonth(), s.getDate());
  const end = new Date(e.getFullYear(), e.getMonth(), e.getDate());
  let count = 0;
  while (cur <= end && count < 366) {
    list.push(formatDateKey(cur));
    cur.setDate(cur.getDate() + 1);
    count++;
  }
  if (list.length === 0) {
    list.push(formatDateKey(s));
  }
  return list;
};

export const Calendar = () => {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const eventIdParam = searchParams.get('eventId');
  const [events, setEvents] = useState(() => {
    try {
      const raw = localStorage.getItem('mpx_calendar_scheduled_events');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  });
  const [holidays, setHolidays] = useState([]);
  const [isLoading, setIsLoading] = useState(() => {
    try {
      const raw = localStorage.getItem('mpx_calendar_scheduled_events');
      return !(raw && JSON.parse(raw).length > 0);
    } catch (e) {
      return true;
    }
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [eventModalData, setEventModalData] = useState({ date: '', time: '' });
  const [calendarSelectedDate, setCalendarSelectedDate] = useState(null);
  const [isSendingZohoMail, setIsSendingZohoMail] = useState(false);
  const [zohoMailStatus, setZohoMailStatus] = useState(null);

  const reduxLeaves = useSelector((state) => state.employees?.leaves || []);
  const [fetchedLeaves, setFetchedLeaves] = useState([]);

  const isMountedRef = useRef(true);
  const inFlightRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Deep-link to event details modal from URL query param (?eventId=...)
  useEffect(() => {
    if (eventIdParam && events && events.length > 0) {
      const match = events.find((e) => String(e.id) === String(eventIdParam));
      if (match) {
        setSelectedEvent(match);
      }
    }
  }, [eventIdParam, events]);

  const loadEvents = useCallback(async (selectedYear = new Date().getFullYear(), forceRefresh = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const [eventData, holidayData, leaveData] = await Promise.all([
        calendarService.getCalendarEvents(forceRefresh).catch((err) => { console.error('Failed events load:', err); return []; }),
        calendarService.getGovernmentHolidays(selectedYear).catch((err) => { console.error('Failed holiday load:', err); return []; }),
        employeeService.getLeaves().catch((err) => { console.warn('Failed leave sync for calendar:', err); return []; }),
      ]);

      if (!isMountedRef.current) return;

      setEvents(eventData || []);
      setHolidays(holidayData || []);

      if (Array.isArray(leaveData) && leaveData.length > 0) {
        setFetchedLeaves(leaveData);
        if (!reduxLeaves || reduxLeaves.length === 0) {
          dispatch(setLeaves(leaveData));
        }
      }
    } catch (error) {
      if (isMountedRef.current) {
        console.error('Failed to load calendar data:', error);
      }
    } finally {
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [dispatch, reduxLeaves]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    const handleUpdate = () => {
      if (isMountedRef.current) {
        loadEvents(new Date().getFullYear(), true);
      }
    };
    window.addEventListener('mpx_leaves_updated', handleUpdate);
    return () => {
      window.removeEventListener('mpx_leaves_updated', handleUpdate);
    };
  }, [loadEvents]);

  const handleYearChange = useCallback((selectedYear) => {
    loadEvents(selectedYear);
  }, [loadEvents]);

  // Pure memoized conversion of approved employee leave requests to calendar entries (no extra re-render cycle)
  const approvedLeaveEvents = useMemo(() => {
    const leavesMap = new Map();

    // 1. Directly fetched leaves from backend
    (fetchedLeaves || []).forEach((l) => {
      const key = String(l.id || l.leave_id || `${l.employeeName}_${l.startDate}`);
      leavesMap.set(key, l);
    });

    // 2. Redux leaves
    (reduxLeaves || []).forEach((l) => {
      const key = String(l.id || l.leave_id || `${l.employeeName}_${l.startDate}`);
      const existing = leavesMap.get(key);
      if (!existing) {
        leavesMap.set(key, l);
      } else {
        const isReduxApproved = String(l.status || '').toLowerCase() === 'approved';
        leavesMap.set(key, { ...existing, ...l, status: isReduxApproved ? 'approved' : (existing.status || l.status) });
      }
    });

    // 2. Local storage leaves (merge with priority to approved status)
    try {
      const savedLocal = localStorage.getItem('mpx_employee_leaves');
      if (savedLocal) {
        const localLeaves = JSON.parse(savedLocal);
        if (Array.isArray(localLeaves)) {
          localLeaves.forEach((l) => {
            const key = String(l.id || l.leave_id || `${l.employeeName}_${l.startDate}`);
            const existing = leavesMap.get(key);
            if (!existing) {
              leavesMap.set(key, l);
            } else {
              const isLocApproved = String(l.status || '').toLowerCase() === 'approved';
              const isApiApproved = String(existing.status || '').toLowerCase() === 'approved';
              leavesMap.set(key, {
                ...existing,
                ...l,
                status: (isLocApproved || isApiApproved) ? 'approved' : (l.status || existing.status),
              });
            }
          });
        }
      }
    } catch (e) {}

    const allLeaves = Array.from(leavesMap.values());

    // Only approved status leaves from employee leave request page ("only leave request approved status leave show here")
    // Strictly exclude any sprint leaves ("in calendar no sprint leave show here")
    const approvedLeaves = allLeaves.filter((l) => {
      if (!l) return false;
      const status = String(l.status || '').trim().toLowerCase();
      if (status !== 'approved') return false;

      // Exclude sprint leave if any legacy record has it
      const lType = String(l.type || l.leave_type || '').toLowerCase();
      const lId = String(l.id || l.leave_id || l.leaveId || '').toLowerCase();
      if (lType.includes('sprint') || lId.includes('sprint')) return false;

      return true;
    });

    const userRole = (user?.role || '').toUpperCase();
    const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';

    const currentUserId = String(user?.id || user?.employeeId || user?.employee_id || user?.empId || '').toLowerCase().trim();
    const currentUserName = String(user?.name || '').toLowerCase().trim();
    const currentUserEmail = String(user?.email || '').toLowerCase().trim();

    const isMyLeave = (l) => {
      const leaveEmpId = String(l.employeeId || l.employee_id || '').toLowerCase().trim();
      const leaveEmpName = String(l.employeeName || l.employee_name || l.name || '').toLowerCase().trim();
      const leaveEmpEmail = String(l.employeeEmail || l.employee_email || '').toLowerCase().trim();

      return Boolean(
        (currentUserId && leaveEmpId && (leaveEmpId === currentUserId || leaveEmpId.includes(currentUserId) || currentUserId.includes(leaveEmpId))) ||
        (currentUserEmail && leaveEmpEmail && (leaveEmpEmail === currentUserEmail || leaveEmpEmail.includes(currentUserEmail) || currentUserEmail.includes(leaveEmpEmail))) ||
        (currentUserName && leaveEmpName && (leaveEmpName === currentUserName || leaveEmpName.includes(currentUserName) || currentUserName.includes(leaveEmpName))) ||
        (currentUserEmail && leaveEmpName && currentUserEmail.includes(leaveEmpName))
      );
    };

    // Rule:
    // On Admin page: show all the members' approved leaves with name
    // On TL, Manager, and Employee page: show ONLY their own approved leaves without name
    const visibleLeaves = isAdmin ? approvedLeaves : approvedLeaves.filter((l) => isMyLeave(l));

    const generatedEvents = [];
    const seenMap = new Set();

    visibleLeaves.forEach((l) => {
      const startDateVal = l.startDate || l.start_date || l.date || '';
      const endDateVal = l.endDate || l.end_date || startDateVal;
      const dateList = getDatesInRange(startDateVal, endDateVal);

      // Support specific leaveDates array if provided
      const rawDates = l.leaveDates || l.leave_dates;
      let extraDates = [];
      if (Array.isArray(rawDates)) {
        extraDates = rawDates;
      } else if (typeof rawDates === 'string') {
        try { extraDates = JSON.parse(rawDates); } catch {}
      }
      if (Array.isArray(extraDates)) {
        extraDates.forEach((d) => {
          const parsedD = parseLocalDate(d);
          if (parsedD) {
            const normD = formatDateKey(parsedD);
            if (normD && !dateList.includes(normD)) dateList.push(normD);
          }
        });
      }

      const empName = l.employeeName || l.employee_name || l.name || 'Staff Member';
      const lType = l.type || l.leave_type || 'Leave';
      const displayType = lType ? (lType.toLowerCase().includes('leave') ? lType : `${lType} Leave`) : 'Approved Leave';

      dateList.forEach((dStr) => {
        const key = `${empName.toLowerCase()}_${dStr}`;
        if (!seenMap.has(key)) {
          seenMap.add(key);
          generatedEvents.push({
            id: `LEAVE-${l.id || l.leave_id || Math.random()}-${dStr}`,
            leaveId: l.id || l.leave_id,
            isLeaveEntry: true,
            title: isAdmin ? `${displayType} ${empName}` : displayType,
            employeeName: isAdmin ? empName : '',
            employeeId: isAdmin ? (l.employeeId || l.employee_id || 'MPX-EMP') : '',
            employeeEmail: isAdmin ? (l.employeeEmail || l.employee_email || '') : '',
            type: displayType,
            startDate: startDateVal,
            endDate: endDateVal,
            days: l.days || l.duration || dateList.length || 1,
            reason: l.reason || 'Leave request',
            status: 'approved',
            approvalStatus: 'APPROVED',
            date: dStr,
            time: 'Full Day',
            location: 'On Leave',
          });
        }
      });
    });

    return generatedEvents;
  }, [reduxLeaves, fetchedLeaves, user]);

  const allCalendarEvents = useMemo(() => {
    return [...events, ...approvedLeaveEvents];
  }, [events, approvedLeaveEvents]);

  const displayHolidays = Array.isArray(holidays) && holidays.length > 0 ? holidays : DEFAULT_HOLIDAYS;

  const handleStartMeeting = (event) => {
    // Button alone - does not open any external meet
  };

  const isMeetingScheduler = useMemo(() => {
    if (!selectedEvent) return false;
    if (selectedEvent.isObservanceEntry || selectedEvent.isLeaveEntry || selectedEvent.isTaskEntry) return false;

    const uRole = (user?.role || '').toUpperCase().trim();
    if (uRole === 'SUPER_ADMIN' || uRole === 'ADMIN') return true;

    const cName = String(user?.name || '').toLowerCase().trim();
    const cEmail = String(user?.corporate_email || user?.email || '').toLowerCase().trim();

    const creatorName = String(selectedEvent.creator_name || selectedEvent.created_by || '').toLowerCase().trim();
    if (creatorName && cName && (creatorName === cName || creatorName.includes(cName) || cName.includes(creatorName))) {
      return true;
    }

    const hostEmail = String(selectedEvent.host_email || '').toLowerCase().trim();
    if (hostEmail && cEmail && (hostEmail === cEmail || hostEmail.includes(cEmail))) {
      return true;
    }

    const desc = String(selectedEvent.description || '').toLowerCase();
    if (desc && cEmail && desc.includes(cEmail)) return true;
    if (desc && cName && desc.includes(cName)) return true;

    return false;
  }, [selectedEvent, user]);

  const handleCreate = async (data) => {
    setIsCreating(true);
    try {
      const payload = {
        ...data,
        creator_role: user?.role || 'SUPER_ADMIN',
        creator_name: user?.name || (user?.role === 'EMPLOYEE' ? 'Staff Member' : 'Admin'),
      };
      const created = await calendarService.createCalendarEvent(payload);
      setEvents((prev) => {
        const exists = prev.some((e) => String(e.id) === String(created.id));
        return exists ? prev.map((e) => String(e.id) === String(created.id) ? created : e) : [...prev, created];
      });
      setIsModalOpen(false);

      if (created.date) {
        const targetDate = parseLocalDate(created.date);
        if (targetDate) {
          setCalendarSelectedDate(targetDate);
        }
      }

      // If user selected Associate with Zoho Mail ToDo, dispatch the meeting invite
      if (data.associate_zoho || data.send_zoho_mail) {
        const attendeesArr = Array.isArray(data.attendees)
          ? data.attendees
          : (data.attendees ? String(data.attendees).split(',').map((s) => s.trim()).filter(Boolean) : []);

        if (attendeesArr.length > 0) {
          const formattedRecipients = attendeesArr.join(', ');
          const formattedTime = data.time || `${data.start_time || '10:30'} - ${data.end_time || '11:00'}`;
          const subject = `Meeting Invitation: ${data.title || created.title} - ${data.date || created.date} [${formattedTime}]`;
          const plainBody = `
Dear Team,

You are cordially invited to the following meeting:

==================================================
MEETING INVITATION
==================================================
• Title: ${data.title || created.title}
• Date: ${data.date || created.date}
• Time: ${formattedTime} (Asia/Kolkata)
• Location / Room: ${data.location || 'Virtual / Online (MP-X Bridge)'}
• Host / Organizer: ${data.host_email || user?.email || 'admin@mpx.com'}

• Invited Participants:
${attendeesArr.map((em) => `  - ${em}`).join('\n')}

• Agenda & Description:
${data.description || 'Scheduled via MP-X Corporate Calendar'}

Please accept and mark your calendar.

Best regards,
${user?.name || 'MP-X Team'}
MP-X | Connect
==================================================
          `.trim();

          try {
            openProviderMailCompose({
              recipients: formattedRecipients,
              subject,
              bodyText: plainBody,
              provider: 'zoho',
            });
          } catch (mailErr) {
            console.warn('Failed to launch Zoho Mail:', mailErr);
          }
        }
      }

      try {
        const userKey = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'ADMIN' : (user?.name || user?.role || 'EMPLOYEE');
        const notifs = await notificationService.getNotifications(user?.role || '', user?.name || '');
        if (notifs) dispatch(setNotifications({ notifications: notifs, userKey }));
      } catch (e) {
        console.error('Failed to refresh notifications:', e);
      }
    } catch (error) {
      console.error('Failed to create calendar event:', error);
      alert(error.message || 'Failed to create event');
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendZohoInvite = async (evt) => {
    if (!evt) return;
    const attendeesArr = Array.isArray(evt.attendees)
      ? evt.attendees
      : (evt.attendees ? String(evt.attendees).split(',').map((s) => s.trim()).filter(Boolean) : []);

    if (attendeesArr.length === 0) {
      alert('No participants found for this meeting to send invites.');
      return;
    }

    setIsSendingZohoMail(true);
    setZohoMailStatus(null);
    try {
      // 1. Dispatch through Backend API (direct SMTP/Zoho dispatch)
      await calendarService.sendZohoInvite(evt.id, {
        attendees: attendeesArr.join(', '),
        host_email: evt.host_email || user?.email,
        description: evt.description,
      });

      // 2. Also trigger local Zoho Mail composer via mailto
      const formattedTime = evt.time || `${evt.start_time || ''} - ${evt.end_time || ''}`;
      const subject = `Meeting Invitation: ${evt.title} - ${evt.date} [${formattedTime}]`;
      const plainBody = `
Dear Team,

You are cordially invited to the following meeting:

==================================================
MEETING INVITATION
==================================================
• Title: ${evt.title}
• Date: ${evt.date}
• Time: ${formattedTime} (Asia/Kolkata)
• Location / Room: ${evt.location || 'Virtual / Online'}
• Host / Organizer: ${evt.host_email || user?.email || 'admin@mpx.com'}

• Invited Participants:
${attendeesArr.map((em) => `  - ${em}`).join('\n')}

• Agenda & Description:
${evt.description || 'Scheduled via MP-X Corporate Calendar'}

Please accept and mark your calendar.

Best regards,
${user?.name || 'MP-X Team'}
MP-X | Connect
==================================================
      `.trim();

      try {
        openProviderMailCompose({
          recipients: attendeesArr.join(', '),
          subject,
          bodyText: plainBody,
          provider: 'zoho',
        });
      } catch (err) {}

      setZohoMailStatus({
        type: 'success',
        text: `Invitation dispatched to ${attendeesArr.length} participant(s) via Zoho Mail!`,
      });
      setTimeout(() => setZohoMailStatus(null), 6000);
    } catch (err) {
      console.error('Failed to send Zoho Mail invite:', err);
      setZohoMailStatus({
        type: 'error',
        text: 'Failed to send invite via Zoho Mail.',
      });
    } finally {
      setIsSendingZohoMail(false);
    }
  };

  const handleDelete = (id) => {
    setDeletingEventId(id);
  };

  const handleConfirmDeleteEvent = async () => {
    if (!deletingEventId) return;
    try {
      await calendarService.deleteCalendarEvent(deletingEventId);
      setEvents((prev) => prev.filter((e) => e.id !== deletingEventId));
      if (selectedEvent?.id === deletingEventId) {
        setSelectedEvent(null);
      }
    } catch (error) {
      console.error('Failed to delete calendar event:', error);
      alert(error.message || 'Failed to delete event');
    } finally {
      setDeletingEventId(null);
    }
  };

  if (isLoading && events.length === 0) {
    return <PageSkeleton type="generic" />;
  }

  return (
    <div className="space-y-3 sm:space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Calendar & Schedule
          </h1>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => {
            setEventModalData({ date: formatDateKey(new Date()), time: '' });
            setIsModalOpen(true);
          }}
        >
          Schedule Event
        </Button>
      </div>

      <div>
        <CalendarView
          events={allCalendarEvents}
          holidays={displayHolidays}
          selectedDate={calendarSelectedDate}
          isAdmin={user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN'}
          onAddEvent={(date, time) => {
            setEventModalData({
              date: date || formatDateKey(new Date()),
              time: time || '',
            });
            setIsModalOpen(true);
          }}
          onEventClick={(evt) => setSelectedEvent(evt)}
          onYearChange={handleYearChange}
        />
      </div>

      {/* Schedule Event Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Schedule Event"
        subtitle="Create a new event or out-of-office schedule"
        maxWidth="max-w-2xl"
      >
        <EventForm
          initialData={eventModalData}
          onSubmit={handleCreate}
          onCancel={() => setIsModalOpen(false)}
          isLoading={isCreating}
        />
      </Modal>

      {/* Dynamic Event Details Modal (Government Holiday / Employee Leave / Meeting / Sprint Task) */}
      <Modal
        isOpen={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        title={
          selectedEvent?.isObservanceEntry
            ? `🏛️ Holiday Details: ${selectedEvent?.title}`
            : selectedEvent?.isLeaveEntry
            ? `Leave Details: ${selectedEvent?.employeeName}`
            : selectedEvent?.isTaskEntry
            ? `⚡ Task Details: ${selectedEvent?.taskTitle || selectedEvent?.title}`
            : selectedEvent?.title
        }
        subtitle={
          selectedEvent?.isObservanceEntry
            ? `Government Holiday / Observance (${selectedEvent?.date})`
            : selectedEvent?.isLeaveEntry
            ? `Approved Time Off (${selectedEvent?.days} day(s))`
            : selectedEvent?.isTaskEntry
            ? `Assigned to ${selectedEvent?.assignee} • ${selectedEvent?.sprint}`
            : `${selectedEvent?.time} • ${selectedEvent?.date}`
        }
        maxWidth="max-w-lg"
      >
        {selectedEvent && (
          selectedEvent.isObservanceEntry ? (
            /* 1. GOVERNMENT HOLIDAY / OBSERVANCE POP-UP */
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Landmark className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-emerald-900 dark:text-emerald-200 text-sm block">
                      Government Holiday / Observance
                    </span>
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Official regional & national observance prediction
                    </span>
                  </div>
                </div>
                <Badge variant="success" size="md" className="uppercase font-bold tracking-wider">
                  HOLIDAY
                </Badge>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2">
                <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                  <CalIcon className="w-3.5 h-3.5 text-emerald-500" /> Holiday Details
                </span>
                <div className="space-y-1">
                  <p className="text-base font-black text-slate-900 dark:text-slate-100">{selectedEvent.title}</p>
                  <p className="font-mono font-bold text-emerald-700 dark:text-emerald-400 text-xs">{selectedEvent.date}</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-slate-500" /> Holiday Information
                </span>
                <p className="text-slate-700 dark:text-slate-300 font-medium">
                  {selectedEvent.description || 'Official regional observance / public holiday. Non-working day or special observance day as per government calendar.'}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button variant="secondary" size="sm" onClick={() => setSelectedEvent(null)}>
                  Close
                </Button>
              </div>
            </div>
          ) : selectedEvent.isLeaveEntry ? (
            /* 2. EMPLOYEE LEAVE POP-UP */
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-emerald-900 dark:text-emerald-200 text-sm block">
                      {(user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') ? 'Approved Employee Leave' : 'Approved Leave'}
                    </span>
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Official time off approved by management
                    </span>
                  </div>
                </div>
                <Badge variant="success" size="md" className="uppercase font-bold tracking-wider">
                  APPROVED
                </Badge>
              </div>

              {(user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') && selectedEvent.employeeName && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <UserCheck className="w-3.5 h-3.5 text-blue-500" /> Employee Information
                  </span>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Employee Name</span>
                      <p className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">{selectedEvent.employeeName}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Employee ID</span>
                      <p className="font-mono font-bold text-slate-700 dark:text-slate-300">{selectedEvent.employeeId}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-900/40 space-y-1">
                  <span className="font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <CalIcon className="w-3.5 h-3.5" /> Leave Type
                  </span>
                  <p className="font-extrabold text-purple-900 dark:text-purple-200 text-xs">{selectedEvent.type}</p>
                </div>

                <div className="p-3 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 space-y-1">
                  <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <Clock className="w-3.5 h-3.5" /> Total Days
                  </span>
                  <p className="font-extrabold text-amber-900 dark:text-amber-200 text-xs">{selectedEvent.days} day(s)</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                  <CalIcon className="w-3.5 h-3.5 text-blue-500" /> Leave Date Range
                </span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedEvent.startDate} <span className="text-slate-400 font-normal">to</span> {selectedEvent.endDate}
                </p>
                <span className="text-[10px] text-slate-400 block pt-0.5">Date Selected on Grid: {selectedEvent.date}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-slate-500" /> Reason for Leave
                </span>
                <p className="text-slate-700 dark:text-slate-300 font-medium italic">
                  "{selectedEvent.reason || 'No specific reason provided.'}"
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button variant="secondary" size="sm" onClick={() => setSelectedEvent(null)}>
                  Close
                </Button>
              </div>
            </div>
          ) : selectedEvent.isTaskEntry ? (
            /* 3. SPRINT / TASK POP-UP */
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CheckSquare className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-purple-900 dark:text-purple-200 text-sm block">
                      Sprint Task Item
                    </span>
                    <span className="text-[11px] text-purple-700 dark:text-purple-400">
                      Sprint execution milestone & task deliverable
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                    selectedEvent.status === 'done'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : selectedEvent.status === 'in_progress'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                      : selectedEvent.status === 'review'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                  }`}>
                    {selectedEvent.status ? String(selectedEvent.status).replace('_', ' ') : 'TO DO'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2">
                <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-purple-500" /> Task Title & Project
                </span>
                <div>
                  <p className="text-base font-black text-slate-900 dark:text-slate-100">{selectedEvent.taskTitle || selectedEvent.title}</p>
                  {selectedEvent.projectName && (
                    <p className="text-xs text-slate-500 font-semibold mt-0.5 flex items-center gap-1">
                      <Briefcase className="w-3 h-3 text-slate-400" /> Project: {selectedEvent.projectName}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <UserCheck className="w-3.5 h-3.5 text-blue-500" /> Assigned Employee
                  </span>
                  <p className="font-extrabold text-slate-800 dark:text-slate-200 text-xs">{selectedEvent.assignee}</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <CalIcon className="w-3.5 h-3.5 text-purple-500" /> Sprint / Milestone
                  </span>
                  <p className="font-extrabold text-purple-900 dark:text-purple-200 text-xs truncate">{selectedEvent.sprint || 'Current Sprint'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <CalIcon className="w-3.5 h-3.5 text-slate-400" /> Due Date / Date
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 text-xs">{selectedEvent.date}</p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <Clock className="w-3.5 h-3.5 text-amber-500" /> Estimated Time
                  </span>
                  <p className="font-extrabold text-amber-900 dark:text-amber-200 text-xs">{selectedEvent.estimatedHours ? `${selectedEvent.estimatedHours} hrs` : 'N/A'}</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-1">
                <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-slate-500" /> Task Description & Details
                </span>
                <p className="text-slate-700 dark:text-slate-300 font-medium">
                  {selectedEvent.description || 'No detailed description provided.'}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button variant="secondary" size="sm" onClick={() => setSelectedEvent(null)}>
                  Close
                </Button>
              </div>
            </div>
          ) : (
            /* 4. SCHEDULED MEETING POP-UP */
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <Clock className="w-3 h-3" /> Scheduled Time
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {selectedEvent.time}
                  </p>
                  <span className="text-[10px] text-slate-400 block">{selectedEvent.date}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <MapPin className="w-3 h-3" /> Location / Room
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {selectedEvent.location || 'Not specified'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <Users className="w-3 h-3" /> Invited Stakeholders & Team
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {selectedEvent.attendees ? selectedEvent.attendees.length : 0} members
                  </span>
                </div>

                {selectedEvent.attendees && selectedEvent.attendees.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedEvent.attendees.map((person, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                        <span>{person}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No specific attendees listed.</p>
                )}
              </div>

              {selectedEvent.description && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <FileText className="w-3.5 h-3.5 text-slate-500" /> Meeting Details
                  </span>
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    {selectedEvent.description}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  {isMeetingScheduler && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStartMeeting(selectedEvent)}
                      className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Start Meeting</span>
                    </Button>
                  )}
                  {isMeetingScheduler && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        handleDelete(selectedEvent.id);
                      }}
                    >
                      Delete Event
                    </Button>
                  )}
                </div>
                <Button variant="secondary" size="sm" onClick={() => setSelectedEvent(null)}>
                  Close
                </Button>
              </div>
            </div>
          )
        )}
      </Modal>

      {/* Confirm Delete Event */}
      <ConfirmDialog
        isOpen={!!deletingEventId}
        onClose={() => setDeletingEventId(null)}
        onConfirm={handleConfirmDeleteEvent}
        title="Delete Calendar Event"
        message="Are you sure you want to delete this scheduled event? This action cannot be reverted."
        confirmText="Yes, Delete"
        variant="danger"
      />
    </div>
  );
};

export default Calendar;

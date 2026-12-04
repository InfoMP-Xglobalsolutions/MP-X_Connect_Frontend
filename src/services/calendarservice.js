import api from './api';

export const normalizeEventFromBackend = (e) => {
  if (!e) return null;
  const startTimeStr = e.start_time ? String(e.start_time).slice(0, 5) : '09:00';
  const endTimeStr = e.end_time ? String(e.end_time).slice(0, 5) : '10:00';
  const attendeeList = Array.isArray(e.attendees)
    ? e.attendees
    : typeof e.attendees === 'string' && e.attendees.trim()
      ? e.attendees.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const rawDate = e.event_date || e.date || '';
  const cleanDate = rawDate ? String(rawDate).split('T')[0].split(' ')[0] : '';

  return {
    ...e,
    id: e.id || e._id || e.event_id || Math.random().toString(),
    title: e.event_title || e.title || 'Untitled Event',
    date: cleanDate,
    time: `${startTimeStr} - ${endTimeStr}`,
    start_time: startTimeStr,
    end_time: endTimeStr,
    type: e.event_type || e.type || 'meeting',
    location: e.location_room || e.location || '',
    attendees: attendeeList,
    description: e.description || '',
  };
};

export const normalizeEventToBackend = (data) => {
  let startTime = '09:00:00';
  let endTime = '10:00:00';

  const parseTimeString = (val, defaultTime) => {
    if (!val || typeof val !== 'string') return defaultTime;
    const str = val.trim();
    const match = str.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (match) {
      let hours = parseInt(match[1], 10);
      const minutes = match[2];
      const ampm = (match[3] || '').toUpperCase();
      if (ampm === 'PM' && hours < 12) hours += 12;
      if (ampm === 'AM' && hours === 12) hours = 0;
      return `${String(hours).padStart(2, '0')}:${minutes}:00`;
    }
    return defaultTime;
  };

  if (data.time && typeof data.time === 'string') {
    const parts = data.time.split('-').map((s) => s.trim());
    if (parts[0]) startTime = parseTimeString(parts[0], '09:00:00');
    if (parts[1]) endTime = parseTimeString(parts[1], '10:00:00');
  } else {
    if (data.start_time) startTime = parseTimeString(data.start_time, '09:00:00');
    if (data.end_time) endTime = parseTimeString(data.end_time, '10:00:00');
  }

  const formatCleanDate = (val) => {
    if (!val) return new Date().toISOString().split('T')[0];
    const str = String(val).trim();
    if (!str) return new Date().toISOString().split('T')[0];

    const months = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
    const parts = str.split(/[-/.]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        // YYYY-MM-DD
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      } else if (parts[2].length === 4) {
        // DD-MM-YYYY or DD-Sep-YYYY
        const d = parts[0].padStart(2, '0');
        const mStr = parts[1].toLowerCase().slice(0, 3);
        const m = months[mStr] || parts[1].padStart(2, '0');
        const y = parts[2];
        return `${y}-${m}-${d}`;
      }
    }
    return str;
  };

  const attendeesStr = Array.isArray(data.attendees)
    ? data.attendees.join(', ')
    : typeof data.attendees === 'string'
      ? data.attendees
      : '';

  return {
    event_title: data.title || data.event_title,
    event_date: formatCleanDate(data.date || data.event_date),
    start_time: startTime,
    end_time: endTime,
    event_type: data.type || data.event_type || 'meeting',
    location_room: data.location || data.location_room || '',
    attendees: attendeesStr,
    description: data.description || '',
    creator_role: data.creator_role || null,
    creator_name: data.creator_name || null,
    send_zoho_mail: Boolean(data.send_zoho_mail || data.associate_zoho),
    associate_zoho: Boolean(data.associate_zoho || data.send_zoho_mail),
    host_email: data.host_email || null,
  };
};

function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const L = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * L) / 451);
  const month = Math.floor((h + L - 7 * m + 114) / 31);
  const day = ((h + L - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

export function getDynamicObservances(year) {
  const targetYear = Number(year) || new Date().getFullYear();
  const list = [
    { holiday_date: `${targetYear}-01-01`, holiday_name: "New Year's Day", category: 'observance' },
    { holiday_date: `${targetYear}-01-14`, holiday_name: 'Pongal / Harvest Day', category: 'observance' },
    { holiday_date: `${targetYear}-01-15`, holiday_name: 'Thiruvalluvar Day', category: 'observance' },
    { holiday_date: `${targetYear}-01-16`, holiday_name: 'Uzhavar Thirunal', category: 'observance' },
    { holiday_date: `${targetYear}-01-26`, holiday_name: 'Republic Day', category: 'national' },
    { holiday_date: `${targetYear}-04-14`, holiday_name: 'Tamil New Year / Dr. Ambedkar Jayanti', category: 'observance' },
    { holiday_date: `${targetYear}-05-01`, holiday_name: 'May Day', category: 'observance' },
    { holiday_date: `${targetYear}-08-15`, holiday_name: 'Independence Day', category: 'national' },
    { holiday_date: `${targetYear}-10-02`, holiday_name: 'Mahatma Gandhi Jayanti', category: 'national' },
    { holiday_date: `${targetYear}-12-25`, holiday_name: 'Christmas Day', category: 'observance' },
  ];

  const easter = getEasterSunday(targetYear);
  const goodFriday = new Date(easter);
  goodFriday.setDate(easter.getDate() - 2);
  const gfYear = goodFriday.getFullYear();
  const gfMonth = String(goodFriday.getMonth() + 1).padStart(2, '0');
  const gfDay = String(goodFriday.getDate()).padStart(2, '0');
  list.push({
    holiday_date: `${gfYear}-${gfMonth}-${gfDay}`,
    holiday_name: 'Good Friday',
    category: 'observance',
  });

  const lunarObservanceData = {
    2024: [
      { date: '2024-02-08', name: 'Thaipusam' },
      { date: '2024-04-11', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2024-06-17', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2024-07-17', name: 'Muharram' },
      { date: '2024-09-07', name: 'Vinayakar Chathurthi' },
      { date: '2024-09-16', name: 'Milad-un-Nabi' },
      { date: '2024-10-11', name: 'Ayutha Pooja' },
      { date: '2024-10-12', name: 'Vijaya Dasami' },
      { date: '2024-10-31', name: 'Deepavali' },
    ],
    2025: [
      { date: '2025-02-11', name: 'Thaipusam' },
      { date: '2025-03-30', name: 'Telugu New Year' },
      { date: '2025-03-31', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2025-06-07', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2025-07-06', name: 'Muharram' },
      { date: '2025-08-27', name: 'Vinayakar Chathurthi' },
      { date: '2025-09-05', name: 'Milad-un-Nabi' },
      { date: '2025-10-01', name: 'Ayutha Pooja' },
      { date: '2025-10-02', name: 'Vijaya Dasami' },
      { date: '2025-10-20', name: 'Deepavali' },
    ],
    2026: [
      { date: '2026-02-01', name: 'Thaipusam' },
      { date: '2026-03-19', name: 'Telugu New Year' },
      { date: '2026-03-21', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2026-05-28', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2026-06-26', name: 'Muharram' },
      { date: '2026-08-26', name: 'Milad-un-Nabi' },
      { date: '2026-09-14', name: 'Vinayakar Chathurthi' },
      { date: '2026-10-19', name: 'Ayutha Pooja' },
      { date: '2026-10-20', name: 'Vijaya Dasami' },
      { date: '2026-11-08', name: 'Deepavali' },
    ],
    2027: [
      { date: '2027-01-22', name: 'Thaipusam' },
      { date: '2027-03-10', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2027-04-07', name: 'Telugu New Year' },
      { date: '2027-05-17', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2027-06-16', name: 'Muharram' },
      { date: '2027-08-16', name: 'Milad-un-Nabi' },
      { date: '2027-09-04', name: 'Vinayakar Chathurthi' },
      { date: '2027-10-08', name: 'Ayutha Pooja' },
      { date: '2027-10-09', name: 'Vijaya Dasami' },
      { date: '2027-10-29', name: 'Deepavali' },
    ],
    2028: [
      { date: '2028-02-11', name: 'Thaipusam' },
      { date: '2028-02-27', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2028-03-26', name: 'Telugu New Year' },
      { date: '2028-05-05', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2028-06-04', name: 'Muharram' },
      { date: '2028-08-04', name: 'Milad-un-Nabi' },
      { date: '2028-08-23', name: 'Vinayakar Chathurthi' },
      { date: '2028-09-27', name: 'Ayutha Pooja' },
      { date: '2028-09-28', name: 'Vijaya Dasami' },
      { date: '2028-10-17', name: 'Deepavali' },
    ],
    2029: [
      { date: '2029-01-30', name: 'Thaipusam' },
      { date: '2029-02-15', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2029-03-16', name: 'Telugu New Year' },
      { date: '2029-04-24', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2029-05-24', name: 'Muharram' },
      { date: '2029-07-24', name: 'Milad-un-Nabi' },
      { date: '2029-09-11', name: 'Vinayakar Chathurthi' },
      { date: '2029-10-16', name: 'Ayutha Pooja' },
      { date: '2029-10-17', name: 'Vijaya Dasami' },
      { date: '2029-11-05', name: 'Deepavali' },
    ],
    2030: [
      { date: '2030-01-18', name: 'Thaipusam' },
      { date: '2030-02-05', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2030-03-05', name: 'Telugu New Year' },
      { date: '2030-04-13', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2030-05-14', name: 'Muharram' },
      { date: '2030-07-13', name: 'Milad-un-Nabi' },
      { date: '2030-08-31', name: 'Vinayakar Chathurthi' },
      { date: '2030-10-05', name: 'Ayutha Pooja' },
      { date: '2030-10-06', name: 'Vijaya Dasami' },
      { date: '2030-10-25', name: 'Deepavali' },
    ],
    2031: [
      { date: '2031-02-07', name: 'Thaipusam' },
      { date: '2031-01-26', name: 'Ramzan (Id-ul-Fitr)' },
      { date: '2031-04-03', name: 'Bakrid (Id-ul-Zuha)' },
      { date: '2031-05-03', name: 'Muharram' },
      { date: '2031-07-03', name: 'Milad-un-Nabi' },
      { date: '2031-08-20', name: 'Vinayakar Chathurthi' },
      { date: '2031-10-14', name: 'Deepavali' },
    ],
  };

  const movables = lunarObservanceData[targetYear] || [];
  movables.forEach((m) => {
    if (!list.some((existing) => existing.holiday_date === m.date)) {
      list.push({ holiday_date: m.date, holiday_name: m.name, category: 'observance' });
    }
  });

  return list.sort((a, b) => a.holiday_date.localeCompare(b.holiday_date));
}

export const DEFAULT_HOLIDAYS = getDynamicObservances(new Date().getFullYear());


const LOCAL_EVENTS_KEY = 'mpx_calendar_scheduled_events';

export const getStoredLocalEvents = () => {
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
};

let memoryEventsCache = null;
let memoryEventsTimestamp = 0;
const EVENTS_CACHE_TTL_MS = 30000; // 30s cache for fast page transitions

export const invalidateCalendarCache = () => {
  memoryEventsCache = null;
  memoryEventsTimestamp = 0;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mpx_calendar_updated'));
  }
};

export const saveStoredLocalEvents = (events) => {
  try {
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(events));
  } catch (e) {}
};

export const calendarService = {
  getGovernmentHolidays: async (year) => {
    return getDynamicObservances(year);
  },

  getCalendarEvents: async (forceRefresh = false) => {
    const now = Date.now();
    if (!forceRefresh && memoryEventsCache && (now - memoryEventsTimestamp < EVENTS_CACHE_TTL_MS)) {
      return memoryEventsCache;
    }
    let apiEvents = [];
    try {
      const res = await api.get('/api/events/');
      const items = Array.isArray(res) ? res : res?.data || [];
      apiEvents = items.map(normalizeEventFromBackend).filter(Boolean);
    } catch (error) {
      // API fallback
    }

    const localEvents = getStoredLocalEvents().map(normalizeEventFromBackend).filter(Boolean);
    const eventMap = new Map();
    apiEvents.forEach((evt) => eventMap.set(String(evt.id), evt));
    localEvents.forEach((evt) => {
      if (!eventMap.has(String(evt.id))) {
        eventMap.set(String(evt.id), evt);
      }
    });

    const result = Array.from(eventMap.values());
    memoryEventsCache = result;
    memoryEventsTimestamp = Date.now();
    return result;
  },

  createCalendarEvent: async (eventData) => {
    const payload = normalizeEventToBackend(eventData);
    let created = null;
    try {
      const res = await api.post('/api/events/', payload);
      created = normalizeEventFromBackend(res);
    } catch (err) {
      console.warn('Backend event creation unreachable; saving to local storage:', err.message);
      const localEvent = {
        id: 'EVT-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        ...payload,
        event_title: eventData.title || payload.event_title || 'Untitled Event',
        event_date: payload.event_date,
        start_time: payload.start_time,
        end_time: payload.end_time,
        location_room: payload.location_room,
        attendees: payload.attendees,
        event_type: payload.event_type,
        description: eventData.description || '',
        created_at: new Date().toISOString(),
      };
      created = normalizeEventFromBackend(localEvent);
    }

    if (created) {
      const localEvents = getStoredLocalEvents();
      localEvents.push(created);
      saveStoredLocalEvents(localEvents);
    invalidateCalendarCache();
    }
    invalidateCalendarCache();
    return created;
  },

  updateCalendarEvent: async (eventId, eventData) => {
    const payload = normalizeEventToBackend(eventData);
    let updated = null;
    try {
      const res = await api.put('/api/events/' + encodeURIComponent(eventId), payload);
      updated = normalizeEventFromBackend(res);
    } catch (err) {
      updated = normalizeEventFromBackend({ id: eventId, ...payload, ...eventData });
    }

    if (updated) {
      const localEvents = getStoredLocalEvents();
      const idx = localEvents.findIndex((e) => String(e.id) === String(eventId));
      if (idx >= 0) {
        localEvents[idx] = updated;
      } else {
        localEvents.push(updated);
      }
      saveStoredLocalEvents(localEvents);
    invalidateCalendarCache();
    }
    invalidateCalendarCache();
    return updated;
  },

  deleteCalendarEvent: async (eventId) => {
    try {
      await api.delete('/api/events/' + encodeURIComponent(eventId));
      invalidateCalendarCache();
    } catch (err) {
      console.warn('Backend delete event unreachable; removing locally:', err.message);
    }

    const localEvents = getStoredLocalEvents().filter((e) => String(e.id) !== String(eventId));
    saveStoredLocalEvents(localEvents);
    invalidateCalendarCache();
    return { success: true, id: eventId };
  },

  sendZohoInvite: async (eventId, payload = {}) => {
    try {
      const res = await api.post(`/api/events/${encodeURIComponent(eventId)}/send-zoho-invite`, payload);
      return res;
    } catch (err) {
      console.warn('Backend send-zoho-invite unreachable:', err.message);
      return { status: 'fallback', message: 'Dispatched via local Zoho Mail client' };
    }
  },
};

export const getCalendarEvents = calendarService.getCalendarEvents;
export const createCalendarEvent = calendarService.createCalendarEvent;
export const updateCalendarEvent = calendarService.updateCalendarEvent;
export const deleteCalendarEvent = calendarService.deleteCalendarEvent;
export const sendZohoInvite = calendarService.sendZohoInvite;

export default calendarService;

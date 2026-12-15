export const APP_TIME_ZONE = 'Asia/Kolkata';

export const parseAppDate = (dateInput) => {
  if (dateInput instanceof Date) return Number.isNaN(dateInput.getTime()) ? null : dateInput;
  if (typeof dateInput !== 'string') {
    const date = new Date(dateInput);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const value = dateInput.trim();
  const normalized = /[T ]\d{2}:\d{2}/.test(value) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(value)
    ? `${value.replace(' ', 'T')}Z`
    : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDate = (dateInput, format = 'medium') => {
  if (!dateInput) return '';
  const date = parseAppDate(dateInput);
  if (!date) return '';

  if (format === 'short') {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: APP_TIME_ZONE,
      month: 'short',
      day: 'numeric',
    }).format(date);
  }

  if (format === 'medium') {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: APP_TIME_ZONE,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  }

  if (format === 'full') {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: APP_TIME_ZONE,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  if (format === 'iso') {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: APP_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
  }

  return date.toLocaleDateString('en-IN', { timeZone: APP_TIME_ZONE });
};

export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return '';
  const date = parseAppDate(dateInput);
  if (!date) return '';
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return formatDate(date, 'medium');
};

/**
 * Safely extracts a Date object from a date string, timestamp number, Date object, or message object.
 */
export const getMessageDate = (messageOrDate) => {
  if (!messageOrDate) return null;
  if (messageOrDate instanceof Date) {
    return isNaN(messageOrDate.getTime()) ? null : messageOrDate;
  }
  if (typeof messageOrDate === 'number') {
    return parseAppDate(messageOrDate);
  }
  if (typeof messageOrDate === 'string') {
    // Avoid parsing time-only strings like "11:34 AM"
    if (/^\d{1,2}:\d{2}(\s?[AP]M)?$/i.test(messageOrDate.trim())) {
      return null;
    }
    const d = new Date(messageOrDate);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof messageOrDate === 'object') {
    const raw =
      messageOrDate.createdAt ||
      messageOrDate.created_at ||
      messageOrDate.timestamp ||
      messageOrDate.time;

    if (raw instanceof Date) {
      return isNaN(raw.getTime()) ? null : raw;
    }
    if (typeof raw === 'number') {
      return parseAppDate(raw);
    }
    if (typeof raw === 'string') {
      if (/^\d{1,2}:\d{2}(\s?[AP]M)?$/i.test(raw.trim())) {
        return null;
      }
      const d = new Date(raw);
      return isNaN(d.getTime()) ? null : d;
    }
  }
  return null;
};

/**
 * Formats a chat date separator string according to WhatsApp rules:
 * - "Today" if sent today
 * - "Yesterday" if sent yesterday
 * - Weekday name ("Monday", "Tuesday", etc.) if older than yesterday but within current calendar week
 * - "DD/MM/YYYY" (e.g. "24/09/2026") for older messages outside the current week
 */
export const formatChatDateSeparator = (timestampOrMessage, referenceNow = new Date()) => {
  const date = getMessageDate(timestampOrMessage);
  if (!date) return 'Today';
  const getParts = (value) => Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'long',
  }).formatToParts(value).map(({ type, value: part }) => [type, part]));
  const nowParts = getParts(referenceNow);
  const messageParts = getParts(date);
  const todayMidnight = Date.UTC(Number(nowParts.year), Number(nowParts.month) - 1, Number(nowParts.day));
  const messageMidnight = Date.UTC(Number(messageParts.year), Number(messageParts.month) - 1, Number(messageParts.day));
  const diffDays = Math.round((todayMidnight - messageMidnight) / 86400000);

  // 1. Today (diffDays <= 0 covers today and future clock-skew)
  if (diffDays <= 0) {
    return 'Today';
  }

  // 2. Yesterday (diffDays === 1)
  if (diffDays === 1) {
    return 'Yesterday';
  }

  // 3. Current calendar week (Monday to Sunday)
  // Day of week: 0 = Sun, 1 = Mon, ..., 6 = Sat
  const dayOfWeek = new Date(todayMidnight).getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const startOfWeekMidnight = todayMidnight - daysSinceMonday * 86400000;

  // If the message date falls on or after Monday of this current week
  if (messageMidnight >= startOfWeekMidnight) {
    const weekdayNames = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    return weekdayNames[new Date(messageMidnight).getUTCDay()];
  }

  // 4. Older messages outside current week: DD/MM/YYYY
  const day = String(messageParts.day).padStart(2, '0');
  const month = String(messageParts.month).padStart(2, '0');
  const year = messageParts.year;
  return `${day}/${month}/${year}`;
};

/**
 * Determines whether currentMessage starts a new date group compared to previousMessage.
 * Compares calendar dates in Asia/Kolkata.
 */
export const shouldShowDateSeparator = (previousMessage, currentMessage) => {
  if (!currentMessage) return false;
  if (!previousMessage) return true; // First message in stream starts the first date group

  const prevDate = getMessageDate(previousMessage);
  const currDate = getMessageDate(currentMessage);

  if (!prevDate || !currDate) {
    return Boolean(!prevDate && currDate);
  }

  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE, dateStyle: 'short' }).format(prevDate) !==
    new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE, dateStyle: 'short' }).format(currDate);
};

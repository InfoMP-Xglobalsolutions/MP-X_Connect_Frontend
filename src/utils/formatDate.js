export const formatDate = (dateInput, format = 'medium') => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return '';

  if (format === 'short') {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(date);
  }

  if (format === 'medium') {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  }

  if (format === 'full') {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  if (format === 'iso') {
    return date.toISOString().split('T')[0];
  }

  return date.toLocaleDateString();
};

export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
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
    const d = new Date(messageOrDate);
    return isNaN(d.getTime()) ? null : d;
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
      const d = new Date(raw);
      return isNaN(d.getTime()) ? null : d;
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

  const now = referenceNow;

  // Normalize both dates to midnight (00:00:00.000) in the local timezone
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const msgMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);

  const diffTime = todayMidnight.getTime() - msgMidnight.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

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
  const dayOfWeek = now.getDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  const startOfWeekMidnight = new Date(todayMidnight);
  startOfWeekMidnight.setDate(startOfWeekMidnight.getDate() - daysSinceMonday);

  // If the message date falls on or after Monday of this current week
  if (msgMidnight.getTime() >= startOfWeekMidnight.getTime()) {
    const weekdayNames = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    return weekdayNames[date.getDay()];
  }

  // 4. Older messages outside current week: DD/MM/YYYY
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

/**
 * Determines whether currentMessage starts a new date group compared to previousMessage.
 * Compares calendar dates in the local timezone.
 */
export const shouldShowDateSeparator = (previousMessage, currentMessage) => {
  if (!currentMessage) return false;
  if (!previousMessage) return true; // First message in stream starts the first date group

  const prevDate = getMessageDate(previousMessage);
  const currDate = getMessageDate(currentMessage);

  if (!prevDate || !currDate) {
    return Boolean(!prevDate && currDate);
  }

  return (
    prevDate.getFullYear() !== currDate.getFullYear() ||
    prevDate.getMonth() !== currDate.getMonth() ||
    prevDate.getDate() !== currDate.getDate()
  );
};

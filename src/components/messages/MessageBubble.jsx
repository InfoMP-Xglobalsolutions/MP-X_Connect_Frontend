import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  FileText,
  Download,
  Check,
  CheckCheck,
  Archive,
  Ban,
  Image as ImageIcon,
  ImageOff,
  X,
  Smile,
  Plus,
  Pencil,
  Pin,
  CornerUpRight,
  MoreVertical,
  // CHANGES
  Loader2,
  // CHANGES
  AlertCircle,
  // CHANGES
  RotateCw,
  // CHANGES
  FileSpreadsheet,
  // CHANGES
  FileArchive,
  // CHANGES
  FileCode,
  // CHANGES
  Video as VideoIcon,
  // CHANGES
  File,
  Phone,
  PhoneOff,
  PhoneMissed,
  Users,
} from '@/icons/pageIcons';
import Avatar from '../common/Avatar';
import { resolveSenderName } from '../../services/messageService';
import { renderMessageTextWithMentions } from '../../utils/mentionHelper';
import { isSameUserId } from '../../pages/messages/Messages';


const EMPTY_ARRAY = [];
const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

// CHANGES
const getAttachmentIcon = (filename, attachmentType) => {
  // CHANGES
  if (attachmentType === 'image') return ImageIcon;
  // CHANGES
  if (attachmentType === 'video') return VideoIcon;
  // CHANGES
  if (attachmentType === 'zip') return Archive;
  // CHANGES
  if (!filename || typeof filename !== 'string') return File;
  // CHANGES
  const lower = filename.toLowerCase();
  // CHANGES
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
    // CHANGES
    return FileSpreadsheet;
  // CHANGES
  }
  // CHANGES
  if (lower.endsWith('.pdf') || lower.endsWith('.doc') || lower.endsWith('.docx') || lower.endsWith('.txt')) {
    // CHANGES
    return FileText;
  // CHANGES
  }
  // CHANGES
  if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) {
    // CHANGES
    return FileText;
  // CHANGES
  }
  // CHANGES
  if (lower.endsWith('.zip') || lower.endsWith('.rar') || lower.endsWith('.7z') || lower.endsWith('.tar') || lower.endsWith('.gz')) {
    // CHANGES
    return FileArchive;
  // CHANGES
  }
  // CHANGES
  if (lower.endsWith('.json') || lower.endsWith('.js') || lower.endsWith('.html') || lower.endsWith('.py')) {
    // CHANGES
    return FileCode;
  // CHANGES
  }
  // CHANGES
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png') || lower.endsWith('.webp') || lower.endsWith('.gif')) {
    // CHANGES
    return ImageIcon;
  // CHANGES
  }
  // CHANGES
  if (lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.mov')) {
    // CHANGES
    return VideoIcon;
  // CHANGES
  }
  // CHANGES
  return File;
// CHANGES
};

export const MessageBubble = ({
  message,
  conversation, // #livekit
  isCurrentUser,
  isGroup = false,
  conversationMembers = [],
  onContextMenu,
  onToggleReaction,
  onOpenEmojiPicker,
  onMessageClick,
  currentUserId,
  currentUserName: _currentUserName,
  isHighlighted = false,
  // CHANGES
  onCancelUpload,
  // CHANGES
  onRetryUpload,
  onStartCall, // #livekit
  onOpenEditHistory,
}) => {
  const employees = useSelector((state) => state.employees?.employees) || EMPTY_ARRAY;
  const activeCall = null;

  const displayName = useMemo(() => {
    if (!message) return 'User';
    return resolveSenderName(message, conversationMembers, employees);
  }, [message, conversationMembers, employees]);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const pickerRef = useRef(null);

  // Close reaction picker on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setIsPickerOpen(false);
      }
    };
    if (isPickerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPickerOpen]);

  // Aggregate reactions by emoji
  const reactions = message?.reactions || [];
  const reactionGroups = useMemo(() => {
    if (!reactions || reactions.length === 0) return [];
    const map = new Map();

    const isUserMatch = (uid) => {
      if (!uid || !currentUserId) return false;
      return isSameUserId(uid, currentUserId);
    };

    for (const r of reactions) {
      const em = r.emoji;
      if (!map.has(em)) {
        map.set(em, {
          emoji: em,
          count: 0,
          hasReacted: false,
          users: [],
        });
      }
      const group = map.get(em);
      group.count += 1;
      const isMe = isUserMatch(r.userId || r.user_id);
      if (isMe) {
        group.hasReacted = true;
      }
      const displayName = isMe ? 'You' : (r.userName || r.user_name || 'Someone');
      group.users.push(displayName);
    }

    return Array.from(map.values());
  }, [reactions, currentUserId]);

  const myReactionEmojis = useMemo(() => {
    if (!reactions || reactions.length === 0) return new Set();
    const reactedSet = new Set();
    reactions.forEach((r) => {
      const isMe = isSameUserId(r.userId || r.user_id, currentUserId);
      if (isMe && r.emoji) {
        reactedSet.add(r.emoji);
      }
    });
    return reactedSet;
  }, [reactions, currentUserId]);

// CHANGES
  const formatFileSize = (bytes) => {
// CHANGES
    if (!bytes && bytes !== 0) return '';
// CHANGES
    const num = Number(bytes);
// CHANGES
    if (isNaN(num) || num < 0) return '';
// CHANGES
    if (num < 1024) return `${Math.round(num)} B`;
// CHANGES
    if (num < 1024 * 1024) {
// CHANGES
      const kb = num / 1024;
// CHANGES
      return `${(kb >= 100 || Number.isInteger(kb)) ? Math.round(kb) : kb.toFixed(1).replace(/\.0$/, '')} KB`;
// CHANGES
    }
// CHANGES
    const mb = num / (1024 * 1024);
// CHANGES
    return `${(mb >= 100) ? Math.round(mb) : mb.toFixed(1).replace(/\.0$/, '')} MB`;
// CHANGES
  };

// CHANGES
  const formatUploadedProgress = (loadedBytes, totalBytes) => {
// CHANGES
    const loaded = Number(loadedBytes) || 0;
// CHANGES
    const total = Number(totalBytes) || 0;
// CHANGES
    const loadedFormatted = formatFileSize(loaded) || '0 B';
// CHANGES
    const totalFormatted = formatFileSize(total) || '0 B';
// CHANGES
    return `${loadedFormatted} / ${totalFormatted}`;
// CHANGES
  };

  const appendAuthToken = (url) => {
    if (!url || typeof url !== 'string') return url;
    if (url.startsWith('blob:') || url.startsWith('data:')) return url;
    if (!url.includes('/api/messages/files') && !url.includes('/api/messages/download')) return url;
    const token = typeof window !== 'undefined' ? sessionStorage.getItem('mpx_auth_token') : null;
    if (!token || url.includes('token=')) return url;
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}token=${encodeURIComponent(token)}`;
  };

  const getFullAttachmentUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('blob:') || url.startsWith('data:')) return url;
    let resolved = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      resolved = url.startsWith('/') ? url : `/${url}`;
    }
    return appendAuthToken(resolved);
  };

  const getDownloadUrl = (url, originalName) => {
    if (!url) return '';
    if (url.startsWith('blob:') || url.startsWith('data:')) return url;
    // Database-backed file endpoint
    if (url.includes('/api/messages/files/')) {
      const cleanUrl = url.split('?')[0];
      return appendAuthToken(`${cleanUrl}?download=true`);
    }
    const baseUrl = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://127.0.0.1:8000');
    const filename = url.split('/').pop()?.split('?')[0];
    const legacyUrl = `${baseUrl.replace(/\/$/, '')}/api/messages/download/${encodeURIComponent(
      filename
    )}?original_name=${encodeURIComponent(originalName || filename)}`;
    return appendAuthToken(legacyUrl);
  };

  const handleDownloadFile = async (e, url, fileName) => {
    if (!url) return;
    if (url.startsWith('blob:') || url.startsWith('data:')) return;

    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
      e.stopPropagation();
    }

    try {
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('mpx_auth_token') : null;
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`Download failed with status: ${response.status}`);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName || 'download';
      link.setAttribute('data-internal-download', 'true');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    } catch (err) {
      console.warn('Direct blob download fallback to authenticated URL navigation:', err);
      window.open(url, '_blank');
    }
  };



  // #livekit - Safe Call Duration Extractor and Formatter
  const extractCallDurationSeconds = (meta, msg) => {
    // 1. Direct numeric properties
    const numericKeys = [
      meta?.duration_seconds,
      meta?.durationSeconds,
      meta?.duration,
      msg?.attachmentSize,
      msg?.attachment_size,
      msg?.duration,
      msg?.duration_seconds,
    ];
    for (const val of numericKeys) {
      if (typeof val === 'number' && !isNaN(val) && val > 0) {
        return Math.floor(val);
      }
      if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
        const num = parseInt(val.trim(), 10);
        if (num > 0) return num;
      }
    }

    // 2. String clock formats ("00:25", "1:05:30", "00:25 mins", "· 00:25")
    const stringKeys = [
      meta?.duration_formatted,
      typeof meta?.duration === 'string' ? meta.duration : null,
      msg?.text,
    ];
    for (const str of stringKeys) {
      if (typeof str === 'string' && str) {
        const match = str.match(/(?:·\s*|^|\s)(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (match) {
          if (match[3] !== undefined) {
            return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
          }
          return Number(match[1]) * 60 + Number(match[2]);
        }
      }
    }
    return 0;
  };

  const formatCallDurationClock = (durSec) => {
    if (!durSec || durSec <= 0) return '';
    const hours = Math.floor(durSec / 3600);
    const minutes = Math.floor((durSec % 3600) / 60);
    const seconds = durSec % 60;
    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  // #livekit - Call Event Card metadata & presentation
  const callMeta = useMemo(() => {
    if (message?.messageType !== 'call' && message?.attachmentType !== 'call' && message?.attachment_type !== 'call') return null;
    let parsed = message?.metadata || null;
    const rawAttachName = message?.attachmentName || message?.attachment_name;
    if (!parsed && rawAttachName && typeof rawAttachName === 'string' && rawAttachName.startsWith('{')) {
      try {
        parsed = JSON.parse(rawAttachName);
      } catch (e) {}
    }
    const isVideo = parsed?.call_type === 'video' || /video/i.test(message.text || '');
    const isConference = parsed?.call_mode === 'conference' || /conference|group/i.test(message.text || '');
    const isMissed = parsed?.status === 'missed' || /missed/i.test(message.text || '');
    const isDeclined = parsed?.status === 'declined' || parsed?.status === 'rejected' || /declined|rejected/i.test(message.text || '');
    const isCancelled = parsed?.status === 'cancelled' || /cancelled/i.test(message.text || '');
    
    const durSec = extractCallDurationSeconds(parsed, message);
    const durationFormatted = parsed?.duration_formatted || (durSec > 0 ? formatCallDurationClock(durSec) : null);

    return {
      isVideo,
      isConference,
      isMissed,
      isDeclined,
      isCancelled,
      duration: durSec,
      duration_seconds: durSec,
      duration_formatted: durationFormatted,
      title: parsed?.title || message.text || (isConference ? 'Group Conference' : isVideo ? 'Video Call' : 'Audio Call'),
      callType: isVideo ? 'video' : 'audio',
      ...parsed,
      ...(durSec > 0 ? { duration: durSec, duration_seconds: durSec, duration_formatted: durationFormatted } : {}),
    };
  }, [message]);

  if (!message || typeof message !== 'object') return null;

  // #livekit - Zoho Cliq style perspective resolver for call timeline entries
  const resolveCallPerspective = () => {
    const isVideo = callMeta?.callType === 'video' || callMeta?.isVideo;
    const isScreenShare = callMeta?.call_type === 'screenshare' || /screen share/i.test(message.text || '');
    const callTypeWord = isScreenShare ? 'screen share' : isVideo ? 'video call' : 'audio call';
    const callTypeTitle = isScreenShare ? 'Screen Share' : isVideo ? 'Video Call' : 'Audio Call';
    const isConf = Boolean(callMeta?.isConference || callMeta?.call_mode === 'conference');

    const initiatorId = callMeta?.initiator_id || message.senderId || message.sender_id;
    const recipientId = callMeta?.recipient_id || message.recipientId || message.recipient_id;

    let isMeInitiator = false;
    if (initiatorId) {
      isMeInitiator = isSameUserId(initiatorId, currentUserId);
    } else if (recipientId) {
      isMeInitiator = !isSameUserId(recipientId, currentUserId);
    } else {
      isMeInitiator = Boolean(isCurrentUser);
    }

    // Other party's name
    let otherName = '';
    if (isMeInitiator) {
      otherName = callMeta?.recipient_name || message.recipientName || message.recipient_name || displayName || 'Someone';
    } else {
      otherName = callMeta?.initiator_name || message.senderName || message.sender_name || displayName || 'Someone';
    }

    const callId = callMeta?.call_id || callMeta?.callId;
    const roomName = callMeta?.room_name;
    const isTrulyLive = Boolean(
      activeCall &&
      ['connected', 'connecting', 'ringing'].includes(activeCall.status) &&
      (
        (callId && (String(activeCall.callId) === String(callId) || String(activeCall.id) === String(callId))) ||
        (roomName && String(activeCall.roomName) === String(roomName))
      )
    );

    let status = String(callMeta?.status || (callMeta?.isMissed ? 'missed' : callMeta?.isCancelled ? 'cancelled' : callMeta?.isDeclined ? 'declined' : 'ended')).toLowerCase();

    // Frontend UI Live Failsafe: If call is not actively connected right now on this screen, NEVER render active!
    if (status === 'active' && !isTrulyLive) {
      status = 'ended';
    }

    let displayText = '';
    let actionLabel = isScreenShare ? 'Screen Share' : (isMeInitiator ? 'Call Again' : 'Call Back');
    const article = callTypeWord.startsWith('a') ? 'an' : 'a';

    const durSec = extractCallDurationSeconds(callMeta, message);
    const durClock = formatCallDurationClock(durSec);

    if (isConf) {
      if (status === 'ended') {
        const dur = callMeta?.duration_formatted || (durSec > 0 ? durClock : null);
        displayText = dur ? `Group Conference ${dur}` : 'Group Conference ended';
      } else {
        displayText = `Group Conference (${status || 'ended'})`;
      }
      actionLabel = 'Rejoin Call';
    } else if (status === 'missed') {
      if (isMeInitiator) {
        displayText = `${otherName} missed ${article} ${callTypeWord}`;
        actionLabel = 'Call Again';
      } else {
        displayText = `You missed ${article} ${callTypeWord}`;
        actionLabel = 'Call Back';
      }
    } else if (status === 'cancelled') {
      if (isMeInitiator) {
        displayText = `You cancelled ${article} ${callTypeWord}`;
        actionLabel = 'Call Again';
      } else {
        displayText = `${otherName} cancelled ${article} ${callTypeWord}`;
        actionLabel = 'Call Back';
      }
    } else if (status === 'declined' || status === 'rejected') {
      if (isMeInitiator) {
        displayText = `${otherName} declined ${article} ${callTypeWord}`;
        actionLabel = 'Call Again';
      } else {
        displayText = `You declined ${article} ${callTypeWord}`;
        actionLabel = 'Call Back';
      }
    } else if (status === 'busy') {
      displayText = isMeInitiator ? `${otherName} was busy` : `You were busy`;
      actionLabel = isMeInitiator ? 'Call Again' : 'Call Back';
    } else if (status === 'failed') {
      displayText = `${callTypeTitle} failed`;
      actionLabel = isMeInitiator ? 'Retry' : 'Call Back';
    } else if (status === 'ended' || status === 'completed') {
      displayText = durSec > 0 ? `${callTypeTitle} · ${durClock}` : `${callTypeTitle} ended`;
      actionLabel = isScreenShare ? 'Screen Share' : (isMeInitiator ? 'Call Again' : 'Call Back');
    } else if (status === 'active') {
      const msgTime = message.createdAt || message.created_at;
      const isStale = msgTime && (Date.now() - new Date(msgTime).getTime()) > 900000;
      if (durSec > 0) {
        displayText = `${callTypeTitle} · ${durClock}`;
      } else if (isStale) {
        displayText = `${callTypeTitle} ended`;
      } else {
        displayText = `${callTypeTitle} (active)`;
      }
      actionLabel = isScreenShare ? 'Screen Share' : (isMeInitiator ? 'Call Again' : 'Call Back');
    } else {
      displayText = `${callTypeTitle} (${status || 'ended'})`;
      actionLabel = isScreenShare ? 'Screen Share' : (isMeInitiator ? 'Call Again' : 'Call Back');
    }

    if (!isTrulyLive && displayText.includes('(active)')) {
      if (durSec > 0) {
        displayText = `${callTypeTitle} · ${durClock}`;
      } else {
        displayText = `${callTypeTitle} ended`;
      }
    }

    return { displayText, actionLabel, isVideo, isScreenShare, isConf };
  };

  // #livekit - Zoho Cliq style System Event Pill (e.g. "Thangavel added Parkavi", "Parkavi joined the call")
  const isSystemMessage =
    message?.messageType === 'system' ||
    message?.attachmentType === 'system' ||
    Boolean(message?.isSystem);

  if (isSystemMessage) {
    return (
      <div className="flex justify-center my-2 w-full select-none" data-message-id={message.id}>
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/60 dark:border-slate-700/60 text-[11px] font-medium text-slate-500 dark:text-slate-400 shadow-2xs">
          <span>{message.text}</span>
          {message.timestamp && <span className="text-[10px] opacity-70">• {message.timestamp}</span>}
        </div>
      </div>
    );
  }

  // #livekit - Zoho Cliq Group Meeting Card (Requirement 5)
  if (callMeta && (callMeta.isConference || callMeta.call_mode === 'conference' || callMeta.is_conference)) {
    const callId = callMeta?.call_id || callMeta?.callId;
    const roomName = callMeta?.room_name;
    const isTrulyLive = Boolean(
      activeCall &&
      ['connected', 'connecting', 'ringing'].includes(activeCall.status) &&
      (
        (callId && (String(activeCall.callId) === String(callId) || String(activeCall.id) === String(callId))) ||
        (roomName && String(activeCall.roomName) === String(roomName))
      )
    );
    const isVideo = callMeta?.callType === 'video' || callMeta?.isVideo;
    const initiatorName = callMeta?.initiator_name || message.senderName || message.sender_name || 'Someone';
    const meetingTitle = callMeta?.title || 'Meeting';
    const participantCount = callMeta?.participant_count || 2;
    const durSec = extractCallDurationSeconds(callMeta, message);
    const durationFormatted = durSec > 0 ? `${formatCallDurationClock(durSec)} mins` : (callMeta?.duration_formatted || '0 mins');
    // #livekit - Determine meeting terminal status vs active/scheduled
    const statusLower = String(callMeta?.status || '').toLowerCase();
    const meetingStatusLower = String(callMeta?.meeting_status || callMeta?.meetingStatus || '').toLowerCase();
    const callStatusLower = String(callMeta?.call_status || callMeta?.callStatus || '').toLowerCase();

    // Check if scheduled end time is in the past
    const rawEnd = callMeta?.scheduled_end || callMeta?.scheduledEnd;
    const rawStart = callMeta?.scheduled_start || callMeta?.scheduledStart;
    let isPastScheduledEnd = false;
    if (rawEnd) {
      try {
        const endD = new Date(rawEnd.endsWith('Z') || rawEnd.includes('+') ? rawEnd : `${rawEnd}Z`);
        if (!isNaN(endD.getTime()) && Date.now() > endD.getTime()) {
          isPastScheduledEnd = true;
        }
      } catch {}
    } else if (rawStart) {
      try {
        const startD = new Date(rawStart.endsWith('Z') || rawStart.includes('+') ? rawStart : `${rawStart}Z`);
        if (!isNaN(startD.getTime()) && Date.now() > startD.getTime() + 3600 * 1000) {
          isPastScheduledEnd = true;
        }
      } catch {}
    }

    const hasEndedText = Boolean(message?.text && (message.text.includes('ended') || message.text.includes('completed') || message.text.includes('cancelled')));
    const effectiveMeetingStatus = (statusLower === 'active' && !isTrulyLive) ? 'ended' : statusLower;

    const isMeetingEnded =
      ['ended', 'completed', 'cancelled', 'declined', 'missed', 'closed'].includes(effectiveMeetingStatus) ||
      ['completed', 'ended', 'cancelled'].includes(meetingStatusLower) ||
      ['completed', 'ended', 'cancelled'].includes(callStatusLower) ||
      isPastScheduledEnd ||
      hasEndedText;

    const isScheduled = !isMeetingEnded && effectiveMeetingStatus === 'scheduled';
    const isMeetingActive = !isMeetingEnded && ['active', 'connecting', 'ringing', 'conference_started'].includes(effectiveMeetingStatus) && isTrulyLive;
    let scheduledTimeFormatted = null;
    if (rawStart) {
      try {
        const d = new Date(rawStart.endsWith('Z') || rawStart.includes('+') ? rawStart : `${rawStart}Z`);
        if (!isNaN(d.getTime())) {
          scheduledTimeFormatted = d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
        }
      } catch {}
    }

    return (
      <div className="flex justify-center my-3 w-full select-none" data-message-id={message.id}>
        <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 p-4 shadow-xs hover:shadow-sm transition-shadow">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#3155D9] dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/40 flex items-center justify-center shrink-0">
              {isVideo ? <VideoIcon className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100 leading-snug">
                {isScheduled
                  ? `${initiatorName} scheduled ${meetingTitle}`
                  : isMeetingEnded
                  ? `${meetingTitle || 'Group Call'}`
                  : `${initiatorName} invited you to join ${meetingTitle}`}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
                {isScheduled
                  ? `${participantCount} participants invited`
                  : `${participantCount} ${participantCount === 1 ? 'user participated' : 'users participated'} in the meeting`}
              </p>
              <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                <span>{isScheduled && scheduledTimeFormatted ? `Scheduled: ${scheduledTimeFormatted}` : `Duration: ${durationFormatted}`}</span>
                {message.timestamp && <span>• {message.timestamp}</span>}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
            <span className={`text-[11px] font-semibold flex items-center gap-1.5 ${
              isMeetingEnded
                ? 'text-slate-400 dark:text-slate-500 italic'
                : isScheduled
                ? 'text-blue-600 dark:text-blue-400'
                : isMeetingActive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 dark:text-slate-500 italic'
            }`}>
              {!isMeetingEnded && isMeetingActive && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
              {isMeetingEnded
                ? (effectiveMeetingStatus === 'cancelled' ? 'Meeting cancelled' : 'Meeting completed')
                : isScheduled
                ? 'Scheduled Conference'
                : isMeetingActive
                ? 'Meeting in progress'
                : 'Meeting completed'}
            </span>

            {/* #livekit - Join meeting when active/scheduled. When meeting has ended, do not show any join/start button */}
            {false ? (
              <button
                type="button"
                onClick={() =>
                  onStartCall(isVideo ? 'video' : 'audio', {
                    id: callMeta.conversation_id || callMeta.room_name,
                    roomName: callMeta.room_name,
                    callId: callMeta.call_id || callMeta.callId || null,
                    title: meetingTitle,
                    callMode: 'conference',
                    isConference: true,
                    hostId: callMeta.initiator_id || callMeta.host_id,
                    initiator_id: callMeta.initiator_id || callMeta.host_id,
                    initiator_name: callMeta.initiator_name || callMeta.host_name,
                  })
                }
                className="px-3.5 py-1.5 rounded-xl bg-[#3155D9] hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                Join Meeting
              </button>
            ) : isMeetingEnded ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700/60 text-slate-500 dark:text-slate-400 text-xs font-medium">
                {effectiveMeetingStatus === 'cancelled' ? 'Cancelled' : 'Ended'}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // #livekit - Zoho Cliq style one-to-one call timeline line: {timestamp} {italic outcome} {blue Call Back/Call Again action}
  if (callMeta) {
    const { displayText, actionLabel, isVideo, isScreenShare } = resolveCallPerspective();

    return (
      <div className="flex items-center justify-center my-2.5 w-full select-none" data-message-id={message.id}>
        <div className="inline-flex items-center flex-wrap justify-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 py-1 px-3">
          {message.timestamp && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500 select-none">
              {message.timestamp}
            </span>
          )}
          <span className="italic text-slate-600 dark:text-slate-300 font-normal">
            {displayText}
          </span>
          {false && (
            <button
              type="button"
              onClick={() => {
                const cleanConv = conversation ? { ...conversation } : {};
                delete cleanConv.callId;
                delete cleanConv.call_id;
                onStartCall(isVideo ? 'video' : 'audio', cleanConv);
              }}
              className="inline-flex items-center gap-1.5 text-[#3155D9] dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors cursor-pointer ml-1"
              title={`${actionLabel} with ${isVideo ? 'video' : 'audio'}`}
            >
              {isScreenShare ? (
                <CornerUpRight className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400" />
              ) : isVideo ? (
                <VideoIcon className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400" />
              ) : (
                <Phone className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400" />
              )}
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const rawAttachmentUrl = message?.file?.url || message?.attachmentUrl;
  const rawAttachmentName = message?.file?.name || message?.attachmentName;
  const rawAttachmentSize = message?.file?.size !== undefined ? message?.file?.size : message?.attachmentSize;
  const rawAttachmentType = message?.messageType || message?.file?.type || message?.attachmentType;

  // CHANGES
  const isUploading = Boolean(message?.isUploading);
  // CHANGES
  const isUploadFailed = Boolean(!isUploading && message?.isOptimistic && message?.status === 'failed' && (message?.file || message?.attachmentName || message?.rawFile));
  // CHANGES
  const showUploadCard = isUploading || isUploadFailed;
  // CHANGES
  const uploadFileName = rawAttachmentName || message?.rawFile?.name || message?.file?.name || 'attachment';
  // CHANGES
  const uploadFileSize = rawAttachmentSize !== undefined ? rawAttachmentSize : (message?.rawFile?.size || message?.file?.size || 0);
  // CHANGES
  const uploadFileType = rawAttachmentType || message?.rawFile?.type || message?.file?.type || '';
  // CHANGES
  const UploadFileIcon = getAttachmentIcon(uploadFileName, uploadFileType);
  // CHANGES
  const uploadPct = Math.min(100, Math.max(0, Number(message?.uploadProgress) || 0));
  // CHANGES
  const uploadLoaded = message?.uploadLoaded !== undefined
    // CHANGES
    ? Number(message.uploadLoaded)
    // CHANGES
    : (uploadFileSize ? Math.round((uploadPct / 100) * uploadFileSize) : 0);

  const hasAttachment = Boolean(rawAttachmentUrl);
  const fullAttachmentUrl = hasAttachment ? getFullAttachmentUrl(rawAttachmentUrl) : null;
  const downloadUrl = hasAttachment
    ? getDownloadUrl(rawAttachmentUrl, rawAttachmentName)
    : null;
  const isImage =
    rawAttachmentType === 'image' ||
    (rawAttachmentType && rawAttachmentType.startsWith('image/')) ||
    /\.(jpg|jpeg|png|webp)$/i.test(rawAttachmentName || '');
  const isVideo =
    rawAttachmentType === 'video' ||
    (rawAttachmentType && rawAttachmentType.startsWith('video/')) ||
    /\.(mp4|webm|mov)$/i.test(rawAttachmentName || '');
  const isZip =
    rawAttachmentType === 'zip' ||
    (rawAttachmentType && (rawAttachmentType.includes('zip') || rawAttachmentType.includes('compressed'))) ||
    (rawAttachmentName && /\.(zip|rar|7z|tar|gz)$/i.test(rawAttachmentName));
  const isDocument = hasAttachment && !isImage && !isVideo && !isZip;

  // CHANGES
  const getDocBadge = (fileName = '', attachmentType = '') => {
    // CHANGES
    const ext = (fileName || '').split('.').pop()?.toLowerCase();
    // CHANGES
    if (ext === 'pdf') {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'PDF', icon: FileText };
    // CHANGES
    }
    // CHANGES
    if (['doc', 'docx'].includes(ext)) {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'DOC', icon: FileText };
    // CHANGES
    }
    // CHANGES
    if (['xls', 'xlsx', 'csv'].includes(ext)) {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'XLS', icon: FileSpreadsheet };
    // CHANGES
    }
    // CHANGES
    if (['ppt', 'pptx'].includes(ext)) {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'PPT', icon: FileText };
    // CHANGES
    }
    // CHANGES
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext) || attachmentType === 'zip') {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'ZIP', icon: Archive };
    // CHANGES
    }
    // CHANGES
    if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext) || attachmentType === 'image') {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'IMG', icon: ImageIcon };
    // CHANGES
    }
    // CHANGES
    if (['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext) || attachmentType === 'video') {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'VID', icon: VideoIcon };
    // CHANGES
    }
    // CHANGES
    if (['json', 'js', 'html', 'css', 'py', 'java', 'cpp', 'ts', 'jsx', 'tsx'].includes(ext)) {
      // CHANGES
      return { bg: 'bg-[#EEF4FF] dark:bg-[#1e2d5a]/60', text: 'text-[#3155D9] dark:text-blue-400', label: (ext || 'CODE').toUpperCase(), icon: FileCode };
    // CHANGES
    }
    // CHANGES
    const label = (ext && ext.length <= 4) ? ext.toUpperCase() : 'TXT';
    // CHANGES
    return { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400', label, icon: FileText };
  // CHANGES
  };

  // CHANGES
  const docBadge = (isDocument || showUploadCard)
    // CHANGES
    ? getDocBadge(rawAttachmentName || uploadFileName, rawAttachmentType || uploadFileType)
    // CHANGES
    : null;
  // CHANGES
  const BadgeIcon = docBadge?.icon || FileText;

// CHANGES
  // Status icon component (Sent: gray tick, Delivered: gray double check, Seen: MP-X Blue #3155D9 check)
// CHANGES
  const renderStatus = () => {
// CHANGES
    if (!isCurrentUser || message.isDeleted) return null;
// CHANGES
    const isSeen = message.status === 'seen' || message.status === 'read';
// CHANGES
    if (isSeen) {
// CHANGES
      return <CheckCheck className="w-3.5 h-3.5 text-[#3155D9] stroke-[2.4]" title="Seen" />;
// CHANGES
    }
// CHANGES
    if (message.status === 'delivered') {
// CHANGES
      return <CheckCheck className="w-3.5 h-3.5 text-[#7A879D] stroke-[2.2]" title="Delivered" />;
// CHANGES
    }
// CHANGES
    return <Check className="w-3.5 h-3.5 text-[#7A879D] stroke-[2.2]" title="Sent" />;
// CHANGES
  };

  // Reaction Trigger Button
  const renderReactionTrigger = () => {
    if (message.isDeleted || !onToggleReaction) return null;

    return (
      <div className="relative self-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsPickerOpen((prev) => !prev);
          }}
          className={`p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-150 shrink-0 ${
            isPickerOpen
              ? 'opacity-100 bg-slate-100 dark:bg-slate-800 text-[#3155D9] dark:text-blue-400'
              : 'opacity-100 sm:opacity-0 sm:group-hover/msg:opacity-100'
          }`}
          title="React"
        >
          <Smile className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  // Message More Options Context Menu Trigger Button
  const renderMoreTrigger = () => {
    if (message.isDeleted || !onContextMenu) return null;

    return (
      <div className="relative self-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            onContextMenu(
              {
                preventDefault: () => {},
                stopPropagation: () => {},
                clientX: rect.left,
                clientY: rect.top,
              },
              message,
              isCurrentUser
            );
          }}
          className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-150 shrink-0 opacity-100 sm:opacity-0 sm:group-hover/msg:opacity-100"
          title="More options"
          aria-label="More options"
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  // WhatsApp-style Floating Reaction Picker Bar
  const renderPickerBar = () => {
    if (!isPickerOpen || message.isDeleted || !onToggleReaction) return null;

    return (
      <div
        ref={pickerRef}
        onClick={(e) => e.stopPropagation()}
        className={`absolute -top-11 z-40 bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 rounded-full shadow-lg px-2 py-1 flex items-center gap-0.5 animate-scale-in select-none ${
          isCurrentUser ? 'right-0' : 'left-0'
        }`}
      >
        {QUICK_REACTIONS.map((em) => {
          const isSelected = myReactionEmojis.has(em);
          return (
            <button
              key={em}
              type="button"
              onClick={() => {
                onToggleReaction(message.id, em);
                setIsPickerOpen(false);
              }}
              className={`text-lg sm:text-xl p-1 sm:p-1.5 rounded-full hover:scale-130 active:scale-110 transition-transform duration-150 leading-none cursor-pointer ${
                isSelected
                  ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] ring-2 ring-[#3155D9] scale-110'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-700/60'
              }`}
              title={isSelected ? `Remove ${em}` : `React with ${em}`}
            >
              {em}
            </button>
          );
        })}

        {/* Plus Button to open full Unicode Emoji Picker */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            setIsPickerOpen(false);
            if (onOpenEmojiPicker) {
              onOpenEmojiPicker(
                message.id,
                { x: rect.left, y: rect.bottom + 6 },
                Array.from(myReactionEmojis)
              );
            }
          }}
          className="p-1.5 rounded-full transition-colors flex items-center justify-center text-slate-500 hover:text-[#3155D9] dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 cursor-pointer"
          title="Add Reaction"
          aria-label="Add Reaction"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>
    );
  };

  // Selected Reaction Badges attached underneath the bubble
  const renderReactionBadges = () => {
    if (reactionGroups.length === 0 || message.isDeleted) return null;

    return (
      <div
        className={`flex flex-wrap items-center gap-1 mt-1 px-1 ${
          isCurrentUser ? 'justify-end' : 'justify-start'
        }`}
      >
        {reactionGroups.map((group) => {
          const tooltip = group.users.join(', ');
          return (
            <button
              key={group.emoji}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleReaction) {
                  onToggleReaction(message.id, group.emoji);
                }
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border shadow-xs transition-all duration-150 select-none cursor-pointer hover:scale-105 ${
                group.hasReacted
                  ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-300 border-[#3155D9]/40 ring-1 ring-[#3155D9]/20 font-semibold'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
              style={{
                fontFamily:
                  '"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", sans-serif',
              }}
              title={tooltip}
            >
              <span className="text-xs sm:text-[13px] leading-none">{group.emoji}</span>
              {group.count > 0 && (
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {group.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <div
        id={`msg-${message.id}`}
        className={`group/msg relative flex items-end gap-1.5 p-1 rounded-2xl transition-all duration-300 ${
          isHighlighted ? 'bg-amber-100/80 dark:bg-amber-950/60 ring-2 ring-amber-400 dark:ring-amber-500 shadow-md animate-pulse' : ''
        } ${reactionGroups.length > 0 ? 'mb-2.5 mt-1' : 'my-1'} ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
      >
        {/* Recipient / Member Avatar in Group/Community chats */}
        {!isCurrentUser && isGroup && (
          <Avatar
            src={message.senderAvatar}
            name={displayName}
            size="xs"
            className="mb-0.5 shrink-0"
          />
        )}

        {/* Bubble + Reactions column */}
        <div
          className={`flex flex-col ${
            isCurrentUser ? 'items-end' : 'items-start'
          } max-w-[85%] sm:max-w-[70%] md:max-w-[62%]`}>

          {/* Message Row: Bubble and Action Buttons */}
          <div className="flex items-center gap-1.5 flex-nowrap w-fit">
            {/* Actions for Outgoing (immediately left of bubble) */}
            {isCurrentUser && (
              <div className="flex items-center gap-0.5 shrink-0">
                {renderReactionTrigger()}
                {renderMoreTrigger()}
              </div>
            )}

            <div className="relative w-fit min-w-0">
              {renderPickerBar()}

            {/* MP-X Professional Subtle Message Bubble */}
            <div
              onClick={() => {
                if (onMessageClick) {
                  onMessageClick(message);
                }
              }}
              onContextMenu={(e) => {
                if (onContextMenu) {
                  e.preventDefault();
                  e.stopPropagation();
                  onContextMenu(e, message, isCurrentUser);
                }
              }}
              className={`relative w-fit rounded-2xl px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs shadow-xs transition-shadow cursor-default select-text ${
                message.isDeleted
                  ? 'bg-[#F8FAFC] dark:bg-slate-800/50 text-[#7A879D] dark:text-slate-400 italic border border-[#E2E8F0] dark:border-slate-700/40 rounded-tl-xs'
                  : isCurrentUser
                  ? 'bg-[#EEF4FF] dark:bg-[#1e293b] text-[#172033] dark:text-slate-100 rounded-tr-xs border border-[#D6E4FF] dark:border-[#2b417c]'
                  : 'bg-white dark:bg-slate-800 text-[#172033] dark:text-slate-100 rounded-tl-xs border border-[#E5E7EB] dark:border-slate-700/80'
              }`}
              style={{ wordBreak: 'break-word' }}
            >
          {/* Forwarded Tag */}
          {message.isForwarded && !message.isDeleted && (
            <div className="flex items-center gap-1 text-[10px] text-[#7A879D] dark:text-slate-400 italic mb-1 font-medium select-none">
              <CornerUpRight className="w-3 h-3 text-[#7A879D] dark:text-slate-400 shrink-0" />
              <span>Forwarded</span>
            </div>
          )}

          {/* Group & Community Sender Name */}
          {!isCurrentUser && isGroup && !message.isDeleted && (
            <div className="font-bold text-[11px] text-[#3155D9] dark:text-blue-400 mb-0.5 truncate">
              {displayName}
            </div>
          )}

          {/* Quoted Reply Preview */}
          {message.replyTo && !message.isDeleted && (
            <div
              className={`p-1.5 px-2 rounded-lg mb-1 text-[11px] border-l-3 transition-colors ${
                isCurrentUser
                  ? 'bg-white/70 dark:bg-white/10 border-[#3155D9] text-[#172033] dark:text-slate-200'
                  : 'bg-[#EEF4FF]/50 dark:bg-slate-700/50 border-[#3155D9] text-[#172033] dark:text-slate-300'
              }`}
            >
              <p className="font-semibold text-[10px] text-[#3155D9] dark:text-blue-400 truncate">
                {message.replyTo.sender?.includes('@')
                  ? resolveSenderName({ senderName: message.replyTo.sender }, conversationMembers, employees)
                  : message.replyTo.sender}
              </p>
              <p className="truncate text-[10px] text-[#7A879D] dark:text-slate-400 mt-0.5">
                {message.replyTo.text ||
                  (message.replyTo.type === 'image'
                    ? '📷 Photo'
                    : message.replyTo.type === 'video'
                    ? '🎥 Video'
                    : message.replyTo.type === 'zip'
                    ? '📦 ZIP / File'
                    : '📄 Document')}
              </p>
            </div>
          )}

          {/* Deleted Message */}
          {message.isDeleted ? (
            <div className="flex items-center gap-1.5 py-0.5 text-[#7A879D] dark:text-slate-400 italic select-none">
              <Ban className="w-3.5 h-3.5 shrink-0 opacity-70" />
              <span>This message was deleted</span>
              <span className="text-[10px] not-italic ml-2 opacity-60">{message.timestamp}</span>
            </div>
          // CHANGES
          ) : showUploadCard ? (
            // CHANGES
            <>
              {/* Compact Attachment Message Bubble (Matching Completed Bubble) */}
              {/* // CHANGES */}
              <div className="flex items-center gap-2 p-1.5 mb-1 rounded-xl bg-white dark:bg-slate-800/80 border border-[#D6E4FF] dark:border-slate-700 min-w-[220px] sm:min-w-[260px] max-w-[280px] sm:max-w-[320px]">
                {/* File Icon & Badge */}
                {/* // CHANGES */}
                <div
                  className={`p-2 rounded-lg shrink-0 font-bold text-[9px] flex flex-col items-center ${docBadge.bg} ${docBadge.text}`} // CHANGES
                >
                  {/* // CHANGES */}
                  <BadgeIcon className="w-4 h-4 mb-0.5 text-[#3155D9]" />
                  {/* // CHANGES */}
                  <span>{docBadge.label}</span>
                {/* // CHANGES */}
                </div>

                {/* Filename & Uploaded Progress / File Size */}
                {/* // CHANGES */}
                <div className="min-w-0 flex-1 pr-1">
                  {/* // CHANGES */}
                  <p
                    className="font-semibold text-xs truncate leading-tight text-[#172033] dark:text-slate-200" // CHANGES
                    title={uploadFileName} // CHANGES
                  >
                    {/* // CHANGES */}
                    {uploadFileName}
                  {/* // CHANGES */}
                  </p>
                  {/* // CHANGES */}
                  {isUploading ? (
                    <p className="text-[10px] text-[#7A879D] dark:text-slate-400 mt-0.5 select-none font-medium">
                      {/* // CHANGES */}
                      {formatUploadedProgress(uploadLoaded, uploadFileSize)}
                    {/* // CHANGES */}
                    </p>
                  ) : (
                    // CHANGES
                    <p className="text-[10px] text-rose-500 dark:text-rose-400 mt-0.5 select-none font-medium truncate">
                      {/* // CHANGES */}
                      {message.uploadError || 'Upload failed • Click retry'}
                    {/* // CHANGES */}
                    </p>
                  )}
                {/* // CHANGES */}
                </div>

                {/* Small Circular Upload Progress Indicator with X Cancel Button (or Retry/Dismiss on Error) */}
                {/* // CHANGES */}
                {isUploading ? (
                  <button
                    type="button" // CHANGES
                    onClick={(e) => { // CHANGES
                      e.stopPropagation(); // CHANGES
                      if (onCancelUpload) { // CHANGES
                        onCancelUpload(message.id || message.clientMessageId); // CHANGES
                      } // CHANGES
                    }} // CHANGES
                    className="relative w-8 h-8 rounded-full flex items-center justify-center shrink-0 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors group/cancel cursor-pointer" // CHANGES
                    title="Cancel upload" // CHANGES
                    aria-label="Cancel upload" // CHANGES
                  >
                    {/* // CHANGES */}
                    <svg className="w-8 h-8 -rotate-90 transform" viewBox="0 0 32 32">
                      {/* // CHANGES */}
                      {/* Background circular track */}
                      {/* // CHANGES */}
                      <circle
                        cx="16" // CHANGES
                        cy="16" // CHANGES
                        r="12.5" // CHANGES
                        className="stroke-slate-200 dark:stroke-slate-700" // CHANGES
                        strokeWidth="2.5" // CHANGES
                        fill="transparent" // CHANGES
                      />
                      {/* // CHANGES */}
                      {/* Dynamic progress arc */}
                      {/* // CHANGES */}
                      <circle
                        cx="16" // CHANGES
                        cy="16" // CHANGES
                        r="12.5" // CHANGES
                        className="stroke-[#3155D9] dark:stroke-blue-400 transition-all duration-150 ease-out" // CHANGES
                        strokeWidth="2.5" // CHANGES
                        strokeDasharray={2 * Math.PI * 12.5} // CHANGES
                        strokeDashoffset={(2 * Math.PI * 12.5) * (1 - uploadPct / 100)} // CHANGES
                        strokeLinecap="round" // CHANGES
                        fill="transparent" // CHANGES
                      />
                    {/* // CHANGES */}
                    </svg>
                    {/* // CHANGES */}
                    <X className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 group-hover/cancel:text-rose-600 dark:group-hover/cancel:text-rose-400 absolute transition-colors" />
                  {/* // CHANGES */}
                  </button>
                ) : (
                  // CHANGES
                  <div className="flex items-center gap-1 shrink-0">
                    {/* // CHANGES */}
                    {onRetryUpload && (
                      <button
                        type="button" // CHANGES
                        onClick={(e) => { // CHANGES
                          e.stopPropagation(); // CHANGES
                          onRetryUpload(message); // CHANGES
                        }} // CHANGES
                        className="p-1.5 rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer" // CHANGES
                        title="Retry upload" // CHANGES
                        aria-label="Retry upload" // CHANGES
                      >
                        {/* // CHANGES */}
                        <RotateCw className="w-3.5 h-3.5" />
                      {/* // CHANGES */}
                      </button>
                    )}
                    {/* // CHANGES */}
                    {onCancelUpload && (
                      <button
                        type="button" // CHANGES
                        onClick={(e) => { // CHANGES
                          e.stopPropagation(); // CHANGES
                          onCancelUpload(message.id || message.clientMessageId); // CHANGES
                        }} // CHANGES
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition-colors cursor-pointer" // CHANGES
                        title="Dismiss" // CHANGES
                        aria-label="Dismiss" // CHANGES
                      >
                        {/* // CHANGES */}
                        <X className="w-3.5 h-3.5" />
                      {/* // CHANGES */}
                      </button>
                    )}
                  {/* // CHANGES */}
                  </div>
                )}
              {/* // CHANGES */}
              </div>

              {/* Optional message text below uploading attachment card */}
              {/* // CHANGES */}
              {message.text && (
                <div className="px-0.5 text-xs sm:text-[13px] text-[#172033] dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed mb-0.5">
                  {renderMessageTextWithMentions(message.text, conversationMembers)}
                </div>
              )}

              {/* Bottom-right timestamp inside the bubble */}
              {/* // CHANGES */}
              <div className="flex items-center justify-end gap-1 text-[10px] select-none text-[#7A879D] dark:text-slate-400 pt-0.5 px-0.5">
                {/* // CHANGES */}
                <span>{message.timestamp}</span>
                {/* // CHANGES */}
                {renderStatus()}
              {/* // CHANGES */}
              </div>
            {/* // CHANGES */}
            </>
          ) : (
            <>
              {/* Photo Attachment */}
              {isImage && fullAttachmentUrl && (
                <div className="overflow-hidden rounded-xl mb-1 max-w-[280px] sm:max-w-[320px]">
                  {!imgFailed ? (
                    <div
                      onClick={() => setIsLightboxOpen(true)}
                      className="relative overflow-hidden rounded-lg bg-black/5 dark:bg-white/5 cursor-pointer group/thumb transition-all"
                      title="Click to view full image"
                    >
                      {!imgLoaded && (
                        <div className="w-56 h-36 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400">
                          <ImageIcon className="w-6 h-6 animate-pulse opacity-60 text-[#3155D9]" />
                        </div>
                      )}
                      <img
                        src={fullAttachmentUrl}
                        alt={rawAttachmentName || 'Photo'}
                        onLoad={() => setImgLoaded(true)}
                        onError={() => setImgFailed(true)}
                        className={`max-h-52 w-auto max-w-full rounded-lg object-cover hover:opacity-95 transition-opacity ${
                          !imgLoaded ? 'hidden' : 'block'
                        }`}
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    /* Clean placeholder for missing or broken image */
                    <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white dark:bg-slate-800/80 border border-[#D6E4FF] dark:border-slate-700">
                      <div className="w-8 h-8 rounded-md bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 text-[#3155D9] flex items-center justify-center shrink-0">
                        <ImageOff className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate text-[#172033] dark:text-slate-300">
                          {rawAttachmentName || 'Photo'}
                        </p>
                        <p className="text-[10px] text-[#7A879D] dark:text-slate-400">Image unavailable</p>
                      </div>
                    </div>
                  )}

                  {/* Filename and size info below thumbnail */}
                  {!imgFailed && rawAttachmentName && (
                    <div className="pt-1 px-0.5 flex items-center justify-between text-[10px] text-[#7A879D] dark:text-slate-400">
                      <span className="truncate max-w-[190px] text-[#172033] dark:text-slate-300 font-medium" title={rawAttachmentName}>
                        {rawAttachmentName}
                      </span>
                      {rawAttachmentSize && (
                        <span className="shrink-0 ml-1.5 opacity-80">
                          {formatFileSize(rawAttachmentSize)}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Status overlay when there is no text */}
                  {!message.text && !imgFailed && (
                    <div className="flex items-center justify-end gap-1 text-[10px] select-none text-[#7A879D] dark:text-slate-400 pt-0.5 px-0.5">
                      {message.isPinned && (
                        <Pin
                          className="w-2.5 h-2.5 text-[#3155D9] dark:text-blue-400 fill-[#3155D9]/20 shrink-0 rotate-45"
                          title="Pinned message"
                          aria-label="Pinned"
                        />
                      )}
                      {message.isEdited && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenEditHistory) onOpenEditHistory(message);
                          }}
                          className="inline-flex items-center hover:opacity-100 transition-opacity cursor-pointer p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
                          title="View edit history"
                          aria-label="View edit history"
                        >
                          <Pencil className="w-2.5 h-2.5 opacity-70 shrink-0" />
                        </button>
                      )}
                      <span>{message.timestamp}</span>
                      {renderStatus()}
                    </div>
                  )}
                </div>
              )}

              {/* Video Attachment */}
              {isVideo && fullAttachmentUrl && (
                <div className="overflow-hidden rounded-xl mb-1 bg-black/10 dark:bg-black/30 max-w-[280px] sm:max-w-[320px]">
                  <video
                    controls
                    preload="metadata"
                    playsInline
                    className="max-h-52 w-full rounded-lg"
                  >
                    <source src={fullAttachmentUrl} />
                    Your browser does not support video playback.
                  </video>
                  {rawAttachmentName && (
                    <div className="px-1.5 py-1 flex items-center justify-between text-[10px] text-[#7A879D] dark:text-slate-400">
                      <span className="truncate max-w-[190px] text-[#172033] dark:text-slate-300 font-medium" title={rawAttachmentName}>
                        {rawAttachmentName}
                      </span>
                      {rawAttachmentSize && (
                        <span>{formatFileSize(rawAttachmentSize)}</span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Document Attachment */}
              {isDocument && fullAttachmentUrl && (
                <div className="flex items-center gap-2 p-1.5 mb-1 rounded-xl bg-white dark:bg-slate-800/80 border border-[#D6E4FF] dark:border-slate-700 max-w-[280px] sm:max-w-[320px]">
                  <div
                    // CHANGES
                    className={`p-2 rounded-lg shrink-0 font-bold text-[9px] flex flex-col items-center ${docBadge.bg} ${docBadge.text}`}
                  >
                    {/* // CHANGES */}
                    <BadgeIcon className="w-4 h-4 mb-0.5 text-[#3155D9]" />
                    {/* // CHANGES */}
                    <span>{docBadge.label}</span>
                  </div>
                  <div className="min-w-0 flex-1 pr-1">
                    <p className="font-semibold text-xs truncate leading-tight text-[#172033] dark:text-slate-200">
                      {rawAttachmentName || 'Document'}
                    </p>
                    <p className="text-[10px] text-[#7A879D] dark:text-slate-400 mt-0.5">
                      {formatFileSize(rawAttachmentSize)}
                    </p>
                  </div>
                  <a
                    href={downloadUrl}
                    download={rawAttachmentName || true}
                    onClick={(e) => handleDownloadFile(e, downloadUrl, rawAttachmentName)}
                    className="p-1.5 rounded-lg text-[#3155D9] hover:text-[#2647C7] hover:bg-[#EEF4FF] dark:hover:bg-[#1e2d5a]/60 transition-colors shrink-0"
                    title="Download"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {/* ZIP Attachment */}
              {isZip && fullAttachmentUrl && (
                <div className="flex items-center gap-2 p-1.5 mb-1 rounded-xl bg-white dark:bg-slate-800/80 border border-[#D6E4FF] dark:border-slate-700 max-w-[280px] sm:max-w-[320px]">
                  <div className="p-2 rounded-lg bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 text-[#3155D9] shrink-0 font-bold text-[9px] flex flex-col items-center">
                    <Archive className="w-4 h-4 mb-0.5 text-[#3155D9]" />
                    <span>ZIP</span>
                  </div>
                  <div className="min-w-0 flex-1 pr-1">
                    <p className="font-semibold text-xs truncate leading-tight text-[#172033] dark:text-slate-200">
                      {rawAttachmentName || 'Archive.zip'}
                    </p>
                    <p className="text-[10px] text-[#7A879D] dark:text-slate-400 mt-0.5">
                      {formatFileSize(rawAttachmentSize)}
                    </p>
                  </div>
                  <a
                    href={downloadUrl}
                    download={rawAttachmentName || true}
                    onClick={(e) => handleDownloadFile(e, downloadUrl, rawAttachmentName)}
                    className="p-1.5 rounded-lg text-[#3155D9] hover:text-[#2647C7] hover:bg-[#EEF4FF] transition-colors shrink-0"
                    title="Download ZIP"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {/* Text + WhatsApp-style Bottom-Right Timestamp */}
              {(message.text || (!isImage && !isVideo && !isDocument && !isZip)) && (
                <div className="relative block min-w-full">
                  <span className="whitespace-pre-wrap break-words leading-relaxed text-xs sm:text-[13px] text-[#172033] dark:text-slate-100">
                    {renderMessageTextWithMentions(message.text, conversationMembers)}
                    {/* Inline spacer to reserve space for the bottom-right timestamp & ticks */}
                    <span
                      className="inline-block h-3.5 select-none pointer-events-none align-baseline"
                      style={{
                        width: isCurrentUser
                          ? message.isEdited
                            ? message.isPinned ? '6.4rem' : '5.4rem'
                            : message.isPinned ? '5.8rem' : '4.8rem'
                          : message.isEdited
                          ? message.isPinned ? '5.2rem' : '4.2rem'
                          : message.isPinned ? '4.6rem' : '3.6rem',
                      }}
                      aria-hidden="true"
                    />
                  </span>
                  {/* Bottom-right timestamp inside the bubble */}
                  <span className="absolute bottom-0 right-0 inline-flex items-center gap-1 text-[10px] select-none text-[#7A879D] dark:text-slate-400 leading-none pb-0.5">
                    {message.isPinned && (
                      <Pin
                        className="w-2.5 h-2.5 text-[#3155D9] dark:text-blue-400 fill-[#3155D9]/20 shrink-0 rotate-45"
                        title="Pinned message"
                        aria-label="Pinned"
                      />
                    )}
                    {message.isEdited && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onOpenEditHistory) onOpenEditHistory(message);
                        }}
                        className="inline-flex items-center hover:opacity-100 transition-opacity cursor-pointer p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
                        title="View edit history"
                        aria-label="View edit history"
                      >
                        <Pencil className="w-2.5 h-2.5 opacity-70 shrink-0" />
                      </button>
                    )}
                    <span>{message.timestamp}</span>
                    {renderStatus()}
                  </span>
                </div>
              )}

              {/* Timestamp for media-only messages if text is empty */}
              {!message.text && (isVideo || isDocument || isZip) && (
                <div className="flex items-center justify-end gap-1 text-[10px] select-none text-[#7A879D] dark:text-slate-400 pt-0.5">
                  {message.isPinned && (
                    <Pin
                      className="w-2.5 h-2.5 text-[#3155D9] dark:text-blue-400 fill-[#3155D9]/20 shrink-0 rotate-45"
                      title="Pinned message"
                      aria-label="Pinned"
                    />
                  )}
                  {message.isEdited && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onOpenEditHistory) onOpenEditHistory(message);
                      }}
                      className="inline-flex items-center hover:opacity-100 transition-opacity cursor-pointer p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
                      title="View edit history"
                      aria-label="View edit history"
                    >
                      <Pencil className="w-2.5 h-2.5 opacity-70 shrink-0" />
                    </button>
                  )}
                  <span>{message.timestamp}</span>
                  {renderStatus()}
                </div>
              )}
            </>
          )}
        </div>
      </div>

            {/* Actions for Incoming (immediately right of bubble) */}
            {!isCurrentUser && (
              <div className="flex items-center gap-0.5 shrink-0">
                {renderReactionTrigger()}
                {renderMoreTrigger()}
              </div>
            )}
          </div>

          {/* Selected reaction badges */}
          {renderReactionBadges()}
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {isLightboxOpen && isImage && fullAttachmentUrl && !imgFailed && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div
            className="w-full max-w-4xl flex items-center justify-between text-white p-3 mb-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-sm font-semibold truncate max-w-xs sm:max-w-md">
                {message.attachmentName || 'Photo Preview'}
              </p>
              <p className="text-xs text-white/60">
                {formatFileSize(message.attachmentSize)} • {displayName} • {message.timestamp}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={downloadUrl}
                download={message.attachmentName || rawAttachmentName || true}
                onClick={(e) => handleDownloadFile(e, downloadUrl, message.attachmentName || rawAttachmentName || 'photo')}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Download photo"
              >
                <Download className="w-4 h-4 text-[#3155D9]" />
              </a>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="max-w-4xl max-h-[80vh] overflow-hidden rounded-2xl flex items-center justify-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={fullAttachmentUrl}
              alt={message.attachmentName || 'Enlarged photo'}
              className="max-h-[80vh] max-w-full object-contain rounded-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
};

// #livekit - High-performance React.memo comparator preventing unnecessary re-renders of all messages on chat stream updates
function areMessageBubblePropsEqual(prevProps, nextProps) {
  if (prevProps.isHighlighted !== nextProps.isHighlighted) return false;
  if (prevProps.isCurrentUser !== nextProps.isCurrentUser) return false;
  if (prevProps.isGroup !== nextProps.isGroup) return false;
  if (prevProps.currentUserId !== nextProps.currentUserId) return false;
  if (prevProps.conversation?.id !== nextProps.conversation?.id) return false;

  const m1 = prevProps.message;
  const m2 = nextProps.message;
  if (m1 === m2) return true;
  if (!m1 || !m2) return false;
  if (m1.id !== m2.id) return false;
  if (m1.text !== m2.text) return false;
  if (m1.status !== m2.status) return false;
  if (m1.isRead !== m2.isRead) return false;
  if (m1.isDeleted !== m2.isDeleted) return false;
  if (m1.isEdited !== m2.isEdited) return false;
  if (m1.attachmentUrl !== m2.attachmentUrl) return false;
  if (m1.attachmentName !== m2.attachmentName) return false;
  if (m1.attachmentSize !== m2.attachmentSize) return false;
  if (m1.attachmentType !== m2.attachmentType) return false;
  if (m1.isPinned !== m2.isPinned) return false;

  // Metadata check for call events
  if (m1.metadata !== m2.metadata) {
    const meta1 = m1.metadata;
    const meta2 = m2.metadata;
    if (!meta1 || !meta2) return false;
    if (meta1.status !== meta2.status || meta1.duration !== meta2.duration || meta1.duration_formatted !== meta2.duration_formatted) {
      return false;
    }
  }

  // Reactions check
  const r1 = m1.reactions;
  const r2 = m2.reactions;
  if (r1 !== r2) {
    if (!Array.isArray(r1) || !Array.isArray(r2)) return false;
    if (r1.length !== r2.length) return false;
    for (let i = 0; i < r1.length; i++) {
      if (r1[i]?.emoji !== r2[i]?.emoji || r1[i]?.userId !== r2[i]?.userId || r1[i]?.user_id !== r2[i]?.user_id) {
        return false;
      }
    }
  }

  return true;
}

export default React.memo(MessageBubble, areMessageBubblePropsEqual);

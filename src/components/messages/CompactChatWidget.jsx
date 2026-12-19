import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  X,
  Search,
  Send,
  Check,
  CheckCheck,
  MessageSquare,
  Loader2,
  Paperclip,
  Pin,
  PinOff,
  Forward,
  CornerUpRight,
  Reply,
  Copy,
  Trash2,
  ExternalLink,
  Plus,
  // CHANGES
  ChevronRight,
  // CHANGES
  Info,
  AtSign,
} from '@/icons/pageIcons';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import Avatar from '../common/Avatar';
import AwayArrowIcon from '../common/AwayArrowIcon';
// CHANGES
import ConfirmDialog from '../common/ConfirmDialog';
import TypingIndicator from './TypingIndicator';
import ForwardMessageModal from './ForwardMessageModal';
import EmojiPickerModal from './EmojiPickerModal';
import ChatDateSeparator from './ChatDateSeparator';
import MentionDropdown from './MentionDropdown';
import { findMentionQuery, insertMention, renderMessageTextWithMentions, detectUserMention, getConversationMentionDetails } from '../../utils/mentionHelper';
import { sortPinnedMessages } from './PinnedMessagesModal';
import { openOrFocusMessages } from '../../utils/navigation';
import {
  messageService,
  normalizeMessageFromBackend,
  formatMessageTime,
  resolveSenderName,
  isEmailAddress,
  cleanEmailToDisplayName,
  appendAuthToken,
} from '../../services/messageService';
import realtimeMessageService from '../../services/realtimeMessageService';
import { fetchUnreadMessageCount } from '../../store/slices/messageSlice';
import { cn } from '../../utils/cn';
import { formatChatDateSeparator, shouldShowDateSeparator, getMessageDate } from '../../utils/formatDate';
// CHANGES
import api from '../../services/api';
// CHANGES
import { getEmployeePresenceStatus, ADMIN_ALIASES } from '../../utils/employeeStatus';

/**
 * CompactChatWidget
 * Lightweight floating chat companion in the Dashboard header.
 * Provides instant access to conversations and quick 1-to-1 messaging
 * without navigating away from the current page.
 */
const EMPTY_ARRAY = [];

export const CompactChatWidget = ({
  isOpen,
  onClose,
  toggleButtonRef,
  currentUserId: propCurrentUserId,
  currentUserName: propCurrentUserName,
  attendanceList: propAttendanceList = [],
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const widgetRef = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimerRef = useRef(null);
  const safetyTimersRef = useRef({});

  // Open / navigate to full /messages Chat page
  const handleOpenFullChat = (e, convId) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    onClose();
    const targetId =
      typeof convId === 'string' || typeof convId === 'number'
        ? convId
        : selectedConversation?.id;

    openOrFocusMessages(navigate, targetId);
  };

  // Resolve current user from Redux if not provided via props
  const authUser = useSelector((state) => state.auth?.user);
  const authRole = (authUser?.role || '').toUpperCase();
  const isAdminRole = ['SUPER_ADMIN', 'ADMIN'].includes(authRole);

  const currentUserId = useMemo(() => {
    if (propCurrentUserId) return String(propCurrentUserId);
    return isAdminRole
      ? 'admin_01'
      : String(authUser?.employee_id || authUser?.empId || authUser?.id || 'admin_01');
  }, [propCurrentUserId, isAdminRole, authUser]);

  const currentUserName = useMemo(() => {
    if (propCurrentUserName) return String(propCurrentUserName);
    return authUser?.name || authUser?.username || (isAdminRole ? 'Administrator' : 'User');
  }, [propCurrentUserName, authUser, isAdminRole]);

  // #self-chat Display name and avatar formatting
  const selfEmployeeName = useMemo(() => {
    return (
      authUser?.name ||
      authUser?.full_name ||
      authUser?.first_name ||
      authUser?.username ||
      currentUserName ||
      'You'
    );
  }, [authUser, currentUserName]);

  const cleanSelfName = useMemo(() => {
    return String(selfEmployeeName).replace(/\s*\(You\)$/i, '').trim() || 'You';
  }, [selfEmployeeName]);

  const selfDisplayName = useMemo(() => {
    return cleanSelfName && cleanSelfName.toLowerCase() !== 'you'
      ? `${cleanSelfName} (You)`
      : 'You';
  }, [cleanSelfName]);

  // CHANGES
  const isCurrentUserAdmin = useMemo(() => {
    // CHANGES
    return Boolean(
      // CHANGES
      isAdminRole ||
        // CHANGES
        ADMIN_ALIASES.includes(String(currentUserId || '').toLowerCase()) ||
        // CHANGES
        String(authUser?.role || '').toLowerCase().includes('admin')
    // CHANGES
    );
  // CHANGES
  }, [isAdminRole, currentUserId, authUser]);

  // Attendance list for real-time work status indicators
// CHANGES
  const [localAttendance, setLocalAttendance] = useState([]);
  const reduxAttendance = useSelector((state) => state.employees?.attendance) || EMPTY_ARRAY;
  const reduxEmployees = useSelector((state) => state.employees?.list || state.employees?.employees) || EMPTY_ARRAY;
// CHANGES
  const attendanceList = useMemo(() => {
    // CHANGES
    if (reduxAttendance && reduxAttendance.length > 0) return reduxAttendance;
    // CHANGES
    if (Array.isArray(propAttendanceList) && propAttendanceList.length > 0) return propAttendanceList;
    // CHANGES
    return localAttendance;
  // CHANGES
  }, [reduxAttendance, propAttendanceList, localAttendance]);

  // Conversations, active chat, and message state
  const [conversations, setConversations] = useState([]);
  const [recipients, setRecipients] = useState([]);

  // Resolve human-readable employee display name for conversation (avoiding raw emails)
  const getConversationDisplayName = useCallback(
    (c) => {
      if (!c) return 'Conversation';
      const isSelf = Boolean(
        c.is_self ||
        c.type === 'self' ||
        String(c.id).startsWith('self_') ||
        c.name === 'Message Yourself'
      );
      if (isSelf) return selfDisplayName;

      const isGroupOrComm = Boolean(
        c.type === 'group' ||
        c.type === 'community' ||
        c.conversation_type === 'group' ||
        c.conversation_type === 'community' ||
        Boolean(c.is_group) ||
        String(c.id).startsWith('group_') ||
        String(c.id).startsWith('comm_') ||
        String(c.id).startsWith('conv_comm_')
      );
      if (isGroupOrComm) {
        return c.name || 'Group Chat';
      }

      const rawName = String(c.name || '').replace(/^Direct:\s*/i, '').trim();
      const otherPid = String(c.otherParticipantId || c.other_participant_id || '').trim();

      const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator', 'super administrator'];
      if (adminAliases.includes(otherPid.toLowerCase()) || adminAliases.includes(rawName.toLowerCase())) {
        return 'Administrator';
      }

      const allEmployees = [
        ...(Array.isArray(recipients) ? recipients : []),
        ...(Array.isArray(reduxEmployees) ? reduxEmployees : []),
      ];

      const match = allEmployees.find((emp) => {
        if (!emp) return false;
        const empId = String(emp.employee_id || emp.id || emp.employeeId || '').trim().toLowerCase();
        const empEmail = String(emp.corporate_email || emp.email || '').trim().toLowerCase();
        const empName = String(emp.full_name || emp.name || '').trim().toLowerCase();

        const rawLower = rawName.toLowerCase();
        const pidLower = otherPid.toLowerCase();

        return (
          (pidLower && empId === pidLower) ||
          (rawLower && empEmail === rawLower) ||
          (pidLower && empEmail === pidLower) ||
          (rawLower && empId === rawLower) ||
          (rawLower && empName === rawLower)
        );
      });

      if (match) {
        const resolved = match.full_name || match.name;
        if (resolved && !isEmailAddress(resolved)) {
          return resolved;
        }
      }

      if (Array.isArray(c.members)) {
        const otherMember = c.members.find(
          (m) => String(m.id || m.employee_id || '').toLowerCase() !== String(currentUserId || '').toLowerCase()
        );
        if (otherMember) {
          const memName = otherMember.full_name || otherMember.name;
          if (memName && !isEmailAddress(memName)) {
            return memName;
          }
        }
      }

      if (rawName && !isEmailAddress(rawName)) {
        return rawName;
      }

      if (isEmailAddress(rawName)) {
        return cleanEmailToDisplayName(rawName);
      }

      return rawName || 'Conversation';
    },
    [selfDisplayName, recipients, reduxEmployees, currentUserId]
  );
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);
  // CHANGES
  const [isDeleteSubmenuOpen, setIsDeleteSubmenuOpen] = useState(false);
  // CHANGES
  const [deleteSubmenuPos, setDeleteSubmenuPos] = useState({ top: 0, left: 0 });
  // CHANGES
  const deleteTriggerRef = useRef(null);
  // CHANGES
  const deleteSubmenuRef = useRef(null);
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);
  const [messageToForward, setMessageToForward] = useState(null);
  const [feedbackToast, setFeedbackToast] = useState(null);
  // CHANGES
  const [partnerStatusMessage, setPartnerStatusMessage] = useState(null);
  // CHANGES
  const [isStatusBannerDismissed, setIsStatusBannerDismissed] = useState(false);
  const [isConfirmDeleteMessageOpen, setIsConfirmDeleteMessageOpen] = useState(false);
  const [pendingDeleteMessage, setPendingDeleteMessage] = useState(null);
  const [isDeletingMessage, setIsDeletingMessage] = useState(false);
  const [deleteMessageError, setDeleteMessageError] = useState(null);
  const contextMenuRef = useRef(null);

  // Complete Unicode Emoji Picker State for Widget
  const [emojiPickerState, setEmojiPickerState] = useState({
    isOpen: false,
    messageId: null,
    anchorPosition: null,
    selectedEmojis: [],
  });

  const handleToggleReactionInWidget = async (messageId, emoji) => {
    try {
      const res = await messageService.toggleReaction(messageId, emoji, currentUserId, currentUserName);
      if (res && Array.isArray(res.reactions)) {
        const normalized = res.reactions.map((r) => ({
          id: r.id,
          messageId: r.message_id || r.messageId,
          userId: String(r.user_id || r.userId || ''),
          userName: r.user_name || r.userName || 'User',
          emoji: r.emoji,
          createdAt: r.created_at || r.createdAt,
        }));
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, reactions: normalized } : m))
        );
      }
    } catch (e) {
      console.error('Failed to react in widget:', e);
    }
  };

  const sortedPinnedMessages = useMemo(() => {
    return sortPinnedMessages((messages || []).filter((m) => m && m.isPinned && !m.isDeleted));
  }, [messages]);

  const latestPinnedMessage = sortedPinnedMessages[0] || null;

  const sortedMessages = useMemo(() => {
    if (!Array.isArray(messages) || messages.length === 0) return [];


    const validMessages = messages.filter((m) => m && typeof m === 'object' && m.id != null);
    if (validMessages.length === 0) return [];

    const seenServerIds = new Set();
    const seenClientMsgIds = new Set();

    // Pass 1: Collect confirmed server IDs and their clientMessageIds
    for (const msg of validMessages) {
      const isOptimistic = Boolean(
        msg.isOptimistic ||
        (typeof msg.id === 'string' && (msg.id.startsWith('cmsg_') || msg.id.startsWith('temp_')))
      );
      if (!isOptimistic) {
        if (msg.id != null) seenServerIds.add(String(msg.id));
        if (msg.clientMessageId) seenClientMsgIds.add(String(msg.clientMessageId));
      }
    }

    // Pass 2: Filter and deduplicate
    const deduped = [];
    const addedKeys = new Set();

    for (const msg of validMessages) {
      const isOptimistic = Boolean(
        msg.isOptimistic ||
        (typeof msg.id === 'string' && (msg.id.startsWith('cmsg_') || msg.id.startsWith('temp_')))
      );

      // If optimistic message, skip if confirmed message already exists with this clientMessageId or id
      if (isOptimistic) {
        if (msg.clientMessageId && seenClientMsgIds.has(String(msg.clientMessageId))) {
          continue;
        }
        if (msg.id != null && seenServerIds.has(String(msg.id))) {
          continue;
        }
        const optKey = `opt_${msg.clientMessageId || msg.id}`;
        if (addedKeys.has(optKey)) continue;
        addedKeys.add(optKey);
      } else {
        // Confirmed server message: deduplicate by server ID
        const key = String(msg.id);
        if (addedKeys.has(key)) continue;
        addedKeys.add(key);
      }

      deduped.push(msg);
    }

    const parseMsgTime = (msg) => {
      const d = getMessageDate(msg);
      if (d && !isNaN(d.getTime())) return d.getTime();
      const raw = msg.createdAt || msg.created_at;
      if (raw) {
        const parsed = new Date(raw).getTime();
        if (!isNaN(parsed)) return parsed;
      }
      if (typeof msg.id === 'string') {
        const match = msg.id.match(/(?:temp_|cmsg_)(\d+)/);
        if (match && match[1]) {
          const num = Number(match[1]);
          if (!isNaN(num) && num > 1000000000) return num;
        }
      }
      return msg.isOptimistic ? Date.now() : 0;
    };

    return deduped.sort((a, b) => {
      const timeA = parseMsgTime(a);
      const timeB = parseMsgTime(b);
      return timeA - timeB;





    });
  }, [messages]);

  const handleContextMenu = useCallback((e, msg, isCurrentUser) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }

    const clickX = e?.clientX ?? (window.innerWidth / 2);
    const clickY = e?.clientY ?? (window.innerHeight / 2);

    const menuWidth = 180;
    const menuHeight = 280;
    const margin = 12;

    const vh = window.innerHeight;
    const vw = window.innerWidth;

    const spaceBelow = vh - clickY;
    const shouldOpenUpward = spaceBelow < menuHeight + 20;

    let targetY;
    if (shouldOpenUpward) {
      targetY = clickY - menuHeight;
      if (targetY < margin) targetY = margin;
    } else {
      targetY = clickY;
      if (targetY + menuHeight > vh - margin) {
        targetY = Math.max(margin, vh - menuHeight - margin);
      }
    }

    const spaceRight = vw - clickX;
    const shouldOpenLeftward = spaceRight < menuWidth + 20;

    let targetX;
    if (shouldOpenLeftward) {
      targetX = clickX - menuWidth;
      if (targetX < margin) targetX = margin;
    } else {
      targetX = clickX;
      if (targetX + menuWidth > vw - margin) {
        targetX = Math.max(margin, vw - menuWidth - margin);
      }
    }

    // CHANGES
    setIsDeleteSubmenuOpen(false);
    setContextMenu({
      message: msg,
      isCurrentUser,
      x: targetX,
      y: targetY,
      openUpward: shouldOpenUpward,
    });
  }, []);

  const handleTogglePin = async (msg) => {
    if (!msg) return;
    const isCurrentlyPinned = Boolean(msg.isPinned);
    try {
      if (isCurrentlyPinned) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, isPinned: false, pinnedBy: null, pinnedAt: null } : m))
        );
        const updated = await messageService.unpinMessage(msg.id, currentUserId);
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? updated : m)));
        setFeedbackToast('Message unpinned');
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id ? { ...m, isPinned: true, pinnedBy: currentUserId, pinnedAt: new Date().toISOString() } : m
          )
        );
        const updated = await messageService.pinMessage(msg.id, currentUserId);
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? updated : m)));
        setFeedbackToast('Message pinned');
      }
      setTimeout(() => setFeedbackToast(null), 2000);
    } catch (err) {
      console.error('Failed to toggle pin in widget:', err);
      setFeedbackToast(err?.response?.data?.detail || 'Failed to update pin');
      setTimeout(() => setFeedbackToast(null), 2500);
    }
  };

  const handleForwardSuccess = async (messageId, targetConversationIds) => {
    try {
      const forwarded = await messageService.forwardMessage(messageId, {
        senderId: currentUserId,
        senderName: currentUserName,
        targetConversationIds,
      });
      if (forwarded && forwarded.length > 0 && selectedConversation) {
        forwarded.forEach((fMsg) => {
          if (fMsg.conversationId === selectedConversation.id) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === fMsg.id)) return prev;
              return [...prev, fMsg];
            });
          }
        });
      }
      setFeedbackToast(`Forwarded to ${targetConversationIds.length} chat${targetConversationIds.length > 1 ? 's' : ''}`);
      setTimeout(() => setFeedbackToast(null), 2000);
    } catch (err) {
      console.error('Failed to forward in widget:', err);
      throw err;
    }
  };

  // CHANGES
  const handleDeleteMessage = async (messageId, deleteType = 'for_everyone') => {
    // CHANGES
    if (!messageId) return;
    // CHANGES
    try {
      // CHANGES
      await messageService.deleteMessage(messageId, currentUserId, deleteType);
      // CHANGES
      if (deleteType === 'for_everyone') {
        // CHANGES
        setMessages((prev) =>
          // CHANGES
          prev.map((m) =>
            // CHANGES
            m.id === messageId
              // CHANGES
              ? {
                  // CHANGES
                  ...m,
                  // CHANGES
                  isDeleted: true,
                  // CHANGES
                  text: 'This message was deleted',
                  // CHANGES
                  attachmentUrl: null,
                  // CHANGES
                  attachmentName: null,
                  // CHANGES
                  file: null,
                  // CHANGES
                  reactions: [],
                // CHANGES
                }
              // CHANGES
              : m
          // CHANGES
          )
        // CHANGES
        );
        // CHANGES
        setConversations((prev) =>
          // CHANGES
          prev.map((c) => {
            // CHANGES
            if (selectedConversation && c.id === selectedConversation.id) {
              // CHANGES
              return { ...c, lastMessage: '🚫 This message was deleted' };
            // CHANGES
            }
            // CHANGES
            return c;
          // CHANGES
          })
        // CHANGES
        );
        // CHANGES
        setFeedbackToast('Message deleted for everyone');
      // CHANGES
      } else {
        // CHANGES
        // Delete for me: remove completely from current view
        // CHANGES
        setMessages((prev) => {
          // CHANGES
          const updated = prev.filter((m) => m.id !== messageId);
          // CHANGES
          const newLast = updated.length > 0 ? updated[updated.length - 1] : null;
          // CHANGES
          setConversations((cPrev) =>
            // CHANGES
            cPrev.map((c) => {
              // CHANGES
              if (selectedConversation && c.id === selectedConversation.id) {
                // CHANGES
                const lastSnippet = newLast
                  // CHANGES
                  ? (newLast.isDeleted ? '🚫 This message was deleted' : (newLast.text || (newLast.attachmentUrl ? '📎 Attachment' : '')))
                  // CHANGES
                  : '';
                // CHANGES
                return { ...c, lastMessage: lastSnippet };
              // CHANGES
              }
              // CHANGES
              return c;
            // CHANGES
            })
          // CHANGES
          );
          // CHANGES
          return updated;
        // CHANGES
        });
        // CHANGES
        setFeedbackToast('Message deleted for you');
      }
      setTimeout(() => setFeedbackToast(null), 1500);
    } catch (err) {
      console.error('Failed to delete message in widget:', err);
      throw err;
    }
  };

  const handleConfirmDeleteForEveryone = async () => {
    if (!pendingDeleteMessage) return;
    const msgId = pendingDeleteMessage.id;
    setIsDeletingMessage(true);
    setDeleteMessageError(null);
    try {
      await handleDeleteMessage(msgId, 'for_everyone');
      setIsConfirmDeleteMessageOpen(false);
      setPendingDeleteMessage(null);
      setDeleteMessageError(null);
    } catch (err) {
      console.error('Failed to delete message for everyone:', err);
      const errMsg = err?.response?.data?.detail || err?.message || 'Failed to delete message. Please try again.';
      setDeleteMessageError(errMsg);
      setFeedbackToast(errMsg);
      setTimeout(() => setFeedbackToast(null), 3000);
    } finally {
      setIsDeletingMessage(false);
    }
  };

  useEffect(() => {
    // CHANGES
    const handleClickOutside = (e) => {
      // CHANGES
      if (
        // CHANGES
        contextMenuRef.current &&
        // CHANGES
        !contextMenuRef.current.contains(e.target) &&
        // CHANGES
        (!deleteSubmenuRef.current || !deleteSubmenuRef.current.contains(e.target))
      // CHANGES
      ) {
        setContextMenu(null);
        // CHANGES
        setIsDeleteSubmenuOpen(false);
      }
    };
    // CHANGES
    const handleKey = (e) => {
      // CHANGES
      if (e.key === 'Escape') {
        // CHANGES
        setContextMenu(null);
        // CHANGES
        setIsDeleteSubmenuOpen(false);
      // CHANGES
      }
    // CHANGES
    };
    if (contextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      // CHANGES
      document.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      // CHANGES
      document.removeEventListener('keydown', handleKey);
    };
  }, [contextMenu]);

  // Dynamically clamp and reposition context menu when rendered in CompactChatWidget
  useLayoutEffect(() => {
    if (!contextMenu || !contextMenuRef.current) return;

    const el = contextMenuRef.current;
    const rect = el.getBoundingClientRect();
    const margin = 12;
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    let newX = contextMenu.x;
    let newY = contextMenu.y;
    let needsUpdate = false;

    if (rect.bottom > vh - margin) {
      newY = Math.max(margin, vh - rect.height - margin);
      needsUpdate = true;
    }
    if (rect.top < margin) {
      newY = margin;
      needsUpdate = true;
    }
    if (rect.right > vw - margin) {
      newX = Math.max(margin, vw - rect.width - margin);
      needsUpdate = true;
    }
    if (rect.left < margin) {
      newX = margin;
      needsUpdate = true;
    }

    if (needsUpdate) {
      el.style.top = `${newY}px`;
      el.style.left = `${newX}px`;
    }
  }, [contextMenu]);

  // CHANGES
  // Calculate and clamp delete submenu position next to Delete trigger in widget
  // CHANGES
  useLayoutEffect(() => {
    // CHANGES
    if (!isDeleteSubmenuOpen || !deleteTriggerRef.current) return;
    // CHANGES
    const triggerEl = deleteTriggerRef.current;
    // CHANGES
    const rect = triggerEl.getBoundingClientRect();
    // CHANGES
    const subEl = deleteSubmenuRef.current;
    // CHANGES
    const submenuWidth = subEl?.offsetWidth || 160;
    // CHANGES
    const isSender = Boolean(contextMenu?.isCurrentUser);
    // CHANGES
    const submenuHeight = subEl?.offsetHeight || (isSender ? 76 : 40);
    // CHANGES
    const margin = 8;
    // CHANGES
    const vw = window.innerWidth;
    // CHANGES
    const vh = window.innerHeight;
    // CHANGES
    let left = rect.right + 4;
    // CHANGES
    if (left + submenuWidth > vw - margin) {
      // CHANGES
      left = rect.left - submenuWidth - 4;
      // CHANGES
      if (left < margin) {
        // CHANGES
        left = Math.max(margin, vw - submenuWidth - margin);
      // CHANGES
      }
    // CHANGES
    }
    // CHANGES
    let top = rect.top;
    // CHANGES
    if (top + submenuHeight > vh - margin) {
      // CHANGES
      top = Math.max(margin, vh - submenuHeight - margin);
    // CHANGES
    }
    // CHANGES
    if (top < margin) {
      // CHANGES
      top = margin;
    // CHANGES
    }
    // CHANGES
    setDeleteSubmenuPos({ top, left });
  // CHANGES
  }, [isDeleteSubmenuOpen, contextMenu]);

  // Close context menu on window resize
  useEffect(() => {
    if (!contextMenu) return;
    // CHANGES
    const handleResize = () => {
      // CHANGES
      setContextMenu(null);
      // CHANGES
      setIsDeleteSubmenuOpen(false);
    // CHANGES
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [contextMenu]);

  // CHANGES
  useEffect(() => {
    // CHANGES
    if (!contextMenu) {
      // CHANGES
      setIsDeleteSubmenuOpen(false);
    // CHANGES
    }
  // CHANGES
  }, [contextMenu]);

  // Compute 1-to-1 participant work status from attendance data
  const getParticipantStatus = useCallback(
    (conv) => {
      if (!conv) return { type: 'offline', label: 'Offline', avatarStatus: 'offline' };
      return getEmployeePresenceStatus({
        conversation: conv,
        attendanceList,
        currentUserId,
      });
    },
    [attendanceList, currentUserId]
  );

  // Status for currently active conversation
  const selectedStatusInfo = useMemo(() => {
    return getParticipantStatus(selectedConversation);
  }, [selectedConversation, getParticipantStatus]);

  // CHANGES
  // Identify group or community conversation
  // CHANGES
  const isGroupOrCommunity = useMemo(() => {
    // CHANGES
    if (!selectedConversation) return false;
    // CHANGES
    return Boolean(
      // CHANGES
      selectedConversation.type === 'group' ||
        // CHANGES
        selectedConversation.type === 'community' ||
        // CHANGES
        selectedConversation.conversation_type === 'group' ||
        // CHANGES
        selectedConversation.conversation_type === 'community' ||
        // CHANGES
        String(selectedConversation.id || '').startsWith('group_') ||
        // CHANGES
        String(selectedConversation.id || '').startsWith('comm_') ||
        // CHANGES
        String(selectedConversation.id || '').startsWith('conv_comm_')
    // CHANGES
    );
  // CHANGES
  }, [selectedConversation]);

  // CHANGES
  const isSelfChat = Boolean(
    // CHANGES
    selectedConversation?.is_self ||
      // CHANGES
      selectedConversation?.type === 'self' ||
      // CHANGES
      String(selectedConversation?.id || '').startsWith('self_') ||
      selectedConversation?.name === 'Message Yourself'
  // CHANGES
  );
  const isDirectChat = Boolean(selectedConversation && !isGroupOrCommunity && !isSelfChat);

  const isGroupChat = useMemo(() => {
    if (!selectedConversation || isSelfChat) return false;
    const isComm = Boolean(
      selectedConversation.type === 'community' ||
      selectedConversation.conversation_type === 'community' ||
      String(selectedConversation.id || '').startsWith('comm_') ||
      String(selectedConversation.id || '').startsWith('conv_comm_')
    );
    if (isComm) return false;
    return Boolean(
      selectedConversation.type === 'group' ||
      selectedConversation.conversation_type === 'group' ||
      String(selectedConversation.id || '').startsWith('group_') ||
      String(selectedConversation.id || '').startsWith('conv_group_')
    );
  }, [selectedConversation, isSelfChat]);

  const [widgetGroupMembers, setWidgetGroupMembers] = useState([]);

  useEffect(() => {
    let isMounted = true;
    if (isGroupChat && selectedConversation?.id) {
      if (Array.isArray(selectedConversation.members) && selectedConversation.members.length > 0) {
        setWidgetGroupMembers(selectedConversation.members);
      }
      messageService.getGroupDetails(selectedConversation.id, currentUserId)
        .then((data) => {
          if (isMounted && data?.members && Array.isArray(data.members)) {
            setWidgetGroupMembers(data.members);
          }
        })
        .catch(() => {});
    } else {
      setWidgetGroupMembers([]);
    }
    return () => {
      isMounted = false;
    };
  }, [selectedConversation?.id, isGroupChat, currentUserId]);

  const activeWidgetMembers = useMemo(() => {
    if (widgetGroupMembers && widgetGroupMembers.length > 0) {
      return widgetGroupMembers;
    }
    return selectedConversation?.members || [];
  }, [widgetGroupMembers, selectedConversation?.members]);

  const [mentionState, setMentionState] = useState(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionedUserIds, setMentionedUserIds] = useState([]);

  const filteredMentionItems = useMemo(() => {
    if (!isGroupChat || !mentionState) return [];
    const cleanQuery = (mentionState.query || '').toLowerCase().trim();

    const showAll = !cleanQuery || 'all'.includes(cleanQuery) || 'all'.startsWith(cleanQuery);
    const allOpt = showAll
      ? {
          id: '__all__',
          isAll: true,
          name: 'All',
          description: 'Mention all members in this chat',
        }
      : null;

    const filtered = (activeWidgetMembers || []).filter((m) => {
      const mId = String(m.id || m.employee_id || m.user_id || '').toLowerCase();
      const curId = String(currentUserId || '').toLowerCase();
      if (curId && mId && mId === curId) {
        return false;
      }

      if (!cleanQuery) return true;

      const name = String(m.name || m.employee_name || m.user_name || '').toLowerCase();
      const email = String(m.email || m.corporate_email || '').toLowerCase();
      const role = String(m.job_role || m.role || '').toLowerCase();

      return name.includes(cleanQuery) || email.includes(cleanQuery) || role.includes(cleanQuery);
    });

    return allOpt ? [allOpt, ...filtered] : filtered;
  }, [isGroupChat, mentionState, activeWidgetMembers, currentUserId]);

  const handleSelectMention = (item) => {
    if (!mentionState) return;
    const input = inputRef.current;
    const cursor = input?.selectionStart ?? inputText.length;
    const { newText, newCursor } = insertMention(inputText, cursor, mentionState.atIndex, item);
    setInputText(newText);
    setMentionState(null);

    if (item.isAll) {
      const otherMemberIds = (activeWidgetMembers || [])
        .map((m) => m.id || m.employee_id || m.user_id)
        .filter((id) => id && String(id).toLowerCase() !== String(currentUserId).toLowerCase());
      setMentionedUserIds((prev) => Array.from(new Set([...prev, 'ALL', ...otherMemberIds])));
    } else {
      const uid = item.employee_id || item.id || item.user_id;
      if (uid) {
        setMentionedUserIds((prev) => Array.from(new Set([...prev, uid])));
      }
    }

    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(newCursor, newCursor);
      }
    }, 0);
  };
  // CHANGES
  const partnerId = useMemo(() => {
    // CHANGES
    if (!isDirectChat || !selectedConversation) return null;
    // CHANGES
    const otherMember = (selectedConversation.members || []).find((m) => {
      // CHANGES
      const mid = String(m?.id || m?.employee_id || m?.user_id || (typeof m === 'string' ? m : '')).toLowerCase();
      // CHANGES
      return mid && mid !== String(currentUserId || '').toLowerCase();
    // CHANGES
    });
    // CHANGES
    let partnerIdFromConvId = null;
    // CHANGES
    if (selectedConversation.id && String(selectedConversation.id).startsWith('dm_')) {
      // CHANGES
      const parts = String(selectedConversation.id).slice(3).split('_');
      // CHANGES
      const cUid = String(currentUserId || '').toLowerCase();
      // CHANGES
      const partner = parts.find((p) => p && p.toLowerCase() !== cUid);
      // CHANGES
      if (partner) partnerIdFromConvId = partner;
    // CHANGES
    }
    // CHANGES
    return (
      // CHANGES
      selectedConversation.otherParticipantId ||
      // CHANGES
      selectedConversation.other_participant_id ||
      // CHANGES
      (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id || otherMember?.user_id) ||
      // CHANGES
      partnerIdFromConvId ||
      // CHANGES
      null
    // CHANGES
    );
  // CHANGES
  }, [isDirectChat, selectedConversation, currentUserId]);

  // CHANGES
  useEffect(() => {
    // CHANGES
    setIsStatusBannerDismissed(false);
    // CHANGES
    if (!partnerId || !isDirectChat) {
      // CHANGES
      setPartnerStatusMessage(null);
      // CHANGES
      return;
    // CHANGES
    }
    // CHANGES
    let isMounted = true;
    // CHANGES
    messageService
      // CHANGES
      .getStatusMessage(partnerId)
      // CHANGES
      .then((res) => {
        // CHANGES
        if (isMounted) {
          // CHANGES
          if (res?.is_active && res?.show_when_messaging && res?.status_message) {
            // CHANGES
            setPartnerStatusMessage(res);
          // CHANGES
          } else {
            // CHANGES
            setPartnerStatusMessage(null);
          // CHANGES
          }
        // CHANGES
        }
      // CHANGES
      })
      // CHANGES
      .catch(() => {
        // CHANGES
        if (isMounted) setPartnerStatusMessage(null);
      // CHANGES
      });
    // CHANGES
    const handleStatusUpdated = (data) => {
      // CHANGES
      if (!data || !partnerId) return;
      // CHANGES
      const incomingId = String(data?.user_id || '').toLowerCase();
      // CHANGES
      const targetId = String(partnerId).toLowerCase();
      // CHANGES
      const adminAliases = ['admin', 'admin_01', 'super_admin'];
      // CHANGES
      const isTarget = incomingId === targetId || (adminAliases.includes(incomingId) && adminAliases.includes(targetId));
      // CHANGES
      if (isTarget) {
        // CHANGES
        if (data.is_active && data.show_when_messaging && data.status_message) {
          // CHANGES
          setPartnerStatusMessage(data);
          // CHANGES
          setIsStatusBannerDismissed(false);
        // CHANGES
        } else {
          // CHANGES
          setPartnerStatusMessage(null);
        // CHANGES
        }
      // CHANGES
      }
    // CHANGES
    };
    // CHANGES
    const unsubscribe = realtimeMessageService.on('user_status_message_updated', handleStatusUpdated);
    // CHANGES
    return () => {
      // CHANGES
      isMounted = false;
      // CHANGES
      if (typeof unsubscribe === 'function') unsubscribe();
    // CHANGES
    };
  // CHANGES
  }, [partnerId, isDirectChat]);

  // CHANGES
  useEffect(() => {
    // CHANGES
    if (!partnerStatusMessage?.expires_at || !partnerStatusMessage?.is_active) return;
    // CHANGES
    const msLeft = new Date(partnerStatusMessage.expires_at).getTime() - Date.now();
    // CHANGES
    if (msLeft <= 0) {
      // CHANGES
      setPartnerStatusMessage(null);
      // CHANGES
      return;
    // CHANGES
    }
    // CHANGES
    const timer = setTimeout(() => {
      // CHANGES
      setPartnerStatusMessage(null);
    // CHANGES
    }, msLeft);
    // CHANGES
    return () => clearTimeout(timer);
  // CHANGES
  }, [partnerStatusMessage]);

  // CHANGES
  const showPartnerStatusBanner = Boolean(
    // CHANGES
    isDirectChat &&
      // CHANGES
      partnerStatusMessage?.is_active &&
      // CHANGES
      partnerStatusMessage?.show_when_messaging &&
      // CHANGES
      partnerStatusMessage?.status_message &&
      // CHANGES
      !isStatusBannerDismissed &&
      // CHANGES
      (!partnerStatusMessage.expires_at || new Date(partnerStatusMessage.expires_at).getTime() > Date.now())
  // CHANGES
  );

  // Load conversations and recipients whenever widget opens
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoadingConvs(true);

    // Ensure realtime connection
    if (currentUserId) {
      realtimeMessageService.connect(currentUserId);
    }
// CHANGES
    // Fetch today's attendance for status indicators
// CHANGES
    api
// CHANGES
      .get('/api/employees/attendance/today')
// CHANGES
      .then((res) => {
// CHANGES
        if (!isMounted) return;
// CHANGES
        const list = Array.isArray(res) ? res : (res?.data || []);
// CHANGES
        if (list.length > 0) setLocalAttendance(list);
// CHANGES
      })
// CHANGES
      .catch(() => {});

    // CHANGES
    // Fetch conversations immediately to show existing chat list without delay
    // CHANGES
    messageService
      // CHANGES
      .getConversations(currentUserId)
      // CHANGES
      .then((convs) => {
        // CHANGES
        if (!isMounted) return;
        // CHANGES
        setConversations(convs || []);
        // CHANGES
        setLoadingConvs(false);
      // CHANGES
      })
      // CHANGES
      .catch(() => {
        // CHANGES
        if (!isMounted) return;
        // CHANGES
        setConversations([]);
        // CHANGES
        setLoadingConvs(false);
      // CHANGES
      });

    // CHANGES
    // Load recipients asynchronously in background for new search queries without blocking chat list
    // CHANGES
    messageService
      // CHANGES
      .getRecipients()
      // CHANGES
      .then((recs) => {
        // CHANGES
        if (!isMounted) return;
        // CHANGES
        setRecipients(recs || []);
      // CHANGES
      })
      // CHANGES
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [isOpen, currentUserId]);

  // CHANGES
  // Listen for global attendance punch updates to keep widget status indicators live
  // CHANGES
  useEffect(() => {
    // CHANGES
    const handleAttendanceUpdated = () => {
      // CHANGES
      api
        // CHANGES
        .get('/api/employees/attendance/today')
        // CHANGES
        .then((res) => {
          // CHANGES
          const list = Array.isArray(res) ? res : (res?.data || []);
          // CHANGES
          if (list.length > 0) setLocalAttendance(list);
        // CHANGES
        })
        // CHANGES
        .catch(() => {});
    // CHANGES
    };
    // CHANGES
    window.addEventListener('mpx_attendance_updated', handleAttendanceUpdated);
    // CHANGES
    return () => {
      // CHANGES
      window.removeEventListener('mpx_attendance_updated', handleAttendanceUpdated);
    // CHANGES
    };
  // CHANGES
  }, []);

  // CHANGES
  // Load messages and mark conversation as read when active chat is opened or selected
  // CHANGES
  useEffect(() => {
    // CHANGES
    if (!isOpen || !selectedConversation) {
      // CHANGES
      if (!selectedConversation) {
        // CHANGES
        setMessages([]);
        // CHANGES
        setTypingUsers([]);
      // CHANGES
      }
      // CHANGES
      return;
    // CHANGES
    }

    let isMounted = true;
    setLoadingMessages(true);

    messageService
      .getMessages(selectedConversation.id, currentUserId)
      .then((msgs) => {
        if (!isMounted) return;
        // CHANGES
        // Prevent stale fetched messages from overwriting newer local read statuses
        // CHANGES
        setMessages((prev) => {
          // CHANGES
          if (!prev || prev.length === 0) return msgs || [];
          // CHANGES
          const prevMap = new Map(prev.map((m) => [String(m.id), m]));
          // CHANGES
          return (msgs || []).map((m) => {
            // CHANGES
            const existing = prevMap.get(String(m.id));
            // CHANGES
            if (existing && (existing.isRead || existing.status === 'seen') && m.status !== 'seen') {
              // CHANGES
              return { ...m, isRead: true, status: 'seen' };
            // CHANGES
            }
            // CHANGES
            return m;
          // CHANGES
          });
        // CHANGES
        });
        setLoadingMessages(false);
      })
      .catch((err) => {
        console.error('Failed to load messages in widget:', err);
        if (isMounted) setLoadingMessages(false);
      });

    // Mark conversation as read
    messageService.markAsRead(selectedConversation.id, currentUserId);

    // Update local unread count
    setConversations((prev) =>
      prev.map((c) =>
        String(c.id) === String(selectedConversation.id) ? { ...c, unread: 0 } : c
      )
    );

    // Refresh unread count in Redux
    dispatch(fetchUnreadMessageCount(currentUserId));

    return () => {
      isMounted = false;
    };
  // CHANGES
  }, [isOpen, selectedConversation, currentUserId, dispatch]);

  // Auto-scroll messages to bottom
  useEffect(() => {
    if (selectedConversation) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, typingUsers, selectedConversation]);

  // Focus message input when active chat opens
  useEffect(() => {
    if (selectedConversation && !loadingMessages) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [selectedConversation, loadingMessages]);

  // Real-time message listener
  useEffect(() => {
    if (!isOpen) return;


    const unsub = realtimeMessageService.on('new_message', (data) => {
      const rawMsg = data.message || data;
      if (!rawMsg) { return; }
      const norm = normalizeMessageFromBackend(rawMsg);
      if (!norm) return;

      const normCmsgId =
        data?.client_message_id ||
        data?.clientMessageId ||
        rawMsg?.client_message_id ||
        rawMsg?.clientMessageId ||
        norm.clientMessageId;

      const isCurrentSelfChat =
        isSelfChat ||
        (selectedConversation &&
          (selectedConversation.is_self ||
            selectedConversation.type === 'self' ||
            String(selectedConversation.id || '').startsWith('self_') ||
            selectedConversation.name === 'Message Yourself'));

      const isMatchingConv =
        selectedConversation &&
        (String(norm.conversationId) === String(selectedConversation.id) ||
          (isCurrentSelfChat &&
            (norm.conversationId === selectedConversation.id ||
              String(norm.conversationId).startsWith('self_') ||
              norm.conversationId === `self_${currentUserId}`)));

      // If active conversation matches
      if (isMatchingConv) {
        const normSenderId = String(norm.senderId || '').toLowerCase();
        setTypingUsers((prev) => prev.filter((u) => String(u.userId).toLowerCase() !== normSenderId));

        setMessages((prev) => {
          if (prev.some((m) => String(m.id) === String(norm.id))) {
            return prev
              .filter((m) => {
                if (!m) return false;
                const isMatchingOpt =
                  Boolean(m.isOptimistic) &&
                  normCmsgId &&
                  (String(m.id) === String(normCmsgId) || String(m.clientMessageId) === String(normCmsgId));
                return !isMatchingOpt;
              })
              .map((m) => (String(m.id) === String(norm.id) ? { ...m, ...norm, isOptimistic: false } : m));
          }

          if (
            normCmsgId &&
            prev.some(
              (m) =>
                Boolean(m.isOptimistic) &&
                (String(m.clientMessageId) === String(normCmsgId) || String(m.id) === String(normCmsgId))
            )
          ) {
            return prev.map((m) => {
              if (
                Boolean(m.isOptimistic) &&
                (String(m.clientMessageId) === String(normCmsgId) || String(m.id) === String(normCmsgId))
              ) {
                return { ...norm, isOptimistic: false };
              }
              return m;
            });
          }

          return [...prev, norm];
        });

        messageService.markAsRead(norm.conversationId, currentUserId);
      }
      if (false) {
      if (!rawMsg) { return; }


      // If active conversation matches

        // CHANGES
        // Clear typing indicator for message sender when message arrives
        // CHANGES

        // CHANGES

        setMessages((prev) => {

          return [...prev, norm];
        });

      }

      // Update conversations list
      setConversations((prev) => {
        const isSelfMsg =
          isCurrentSelfChat ||
          String(norm.conversationId).startsWith('self_') ||
          (String(norm.senderId || '').toLowerCase() === String(currentUserId || '').toLowerCase() &&
            String(norm.recipientId || '').toLowerCase() === String(currentUserId || '').toLowerCase());

        const exists = prev.some((c) => {
          if (String(c.id) === String(norm.conversationId)) return true;
          if (
            isSelfMsg &&
            (c.is_self ||
              c.type === 'self' ||
              String(c.id).startsWith('self_') ||
              c.name === 'Message Yourself')
          ) {
            return true;
          }
          return false;
        });
        if (!exists) {
          // New conversation received, fetch fresh list
          messageService.getConversations(currentUserId).then(setConversations);
          return prev;
        }

        return prev.map((c) => {
          const isMatchingItem =
            String(c.id) === String(norm.conversationId) ||
            (isSelfMsg &&
              (c.is_self ||
                c.type === 'self' ||
                String(c.id).startsWith('self_') ||
                c.name === 'Message Yourself'));

          if (isMatchingItem) {
            const isSelected =
              selectedConversation &&
              (String(selectedConversation.id) === String(c.id) ||
                (isSelfMsg && isCurrentSelfChat));

            const isGroupOrComm =
              c.type === 'group' ||
              c.type === 'community' ||
              c.conversation_type === 'group' ||
              c.conversation_type === 'community' ||
              Boolean(c.is_group);

            const mentionDetection = isGroupOrComm
              ? detectUserMention({
                  text: norm.text || '',
                  mentions: norm.mentions || data?.mentions || rawMsg.mentions || [],
                  senderId: norm.senderId || rawMsg.sender_id,
                  senderName: norm.senderName || rawMsg.sender_name,
                  currentUserId,
                  currentUser: authUser,
                  members: c.members || [],
                })
              : { isMentioned: false, mentionTag: null, senderName: null };

            let displayLastMsg = norm.text || (norm.attachmentName ? `Attachment: ${norm.attachmentName}` : 'New message');
            if (isGroupOrComm) {
              const sender = mentionDetection.senderName || norm.senderName || rawMsg.sender_name || 'Member';
              const shortSender = sender.split(' ')[0] || sender;
              if (mentionDetection.isMentioned && mentionDetection.mentionTag) {
                displayLastMsg = `${shortSender}: ${mentionDetection.mentionTag}`;
              } else if (!norm.isFromMe) {
                displayLastMsg = `${shortSender}: ${displayLastMsg}`;
              }
            }

            return {
              ...c,
              lastMessage: displayLastMsg,
              lastMessageRaw: norm.text || '',
              lastMessageAt: norm.createdAt || new Date().toISOString(),
              time: 'Just now',
              unread: isSelected ? 0 : Number(c.unread || 0) + 1,
              is_user_mentioned: mentionDetection.isMentioned,
              isUserMentioned: mentionDetection.isMentioned,
              mentioned_username: mentionDetection.mentionTag,
              mentionedUsername: mentionDetection.mentionTag,
              last_sender_name: mentionDetection.senderName || norm.senderName || rawMsg.sender_name,
              lastSenderName: mentionDetection.senderName || norm.senderName || rawMsg.sender_name,
              last_sender_id: norm.senderId || rawMsg.sender_id,
              lastSenderId: norm.senderId || rawMsg.sender_id,
            };
          }
          return c;
        });
      });

      dispatch(fetchUnreadMessageCount(currentUserId));
    });

    // CHANGES
    const isSameUserId = (idA, idB) => {
      // CHANGES
      if (!idA || !idB) return false;
      // CHANGES
      const a = String(idA).trim().toLowerCase();
      // CHANGES
      const b = String(idB).trim().toLowerCase();
      // CHANGES
      if (a === b) return true;
      // CHANGES
      const adminSet = new Set(['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator', 'super administrator']);
      // CHANGES
      const isAAdmin = adminSet.has(a);
      // CHANGES
      const isBAdmin = adminSet.has(b);
      // CHANGES
      if (isAAdmin || isBAdmin) {
        // CHANGES
        return isAAdmin && isBAdmin;
      // CHANGES
      }
      // CHANGES
      const empRegex = /^(?:mpx[-_]?)?(?:emp[-_]?)?(\d+)$/;
      // CHANGES
      const matchA = a.match(empRegex);
      // CHANGES
      const matchB = b.match(empRegex);
      // CHANGES
      if (matchA && matchB) {
        // CHANGES
        const numA = parseInt(matchA[1], 10);
        // CHANGES
        const numB = parseInt(matchB[1], 10);
        // CHANGES
        return !isNaN(numA) && !isNaN(numB) && numA === numB;
      // CHANGES
      }
      // CHANGES
      return false;
    // CHANGES
    };

    // CHANGES
    const unsubPin = realtimeMessageService.on('message_pinned', (data) => {
      // CHANGES
      const convId = data?.conversation_id;
      // CHANGES
      const msgId = data?.message_id;
      // CHANGES
      if (!isSameUserId(data?.pinned_by, currentUserId)) {
        // CHANGES
        return;
      // CHANGES
      }
      // CHANGES
      if (selectedConversation && String(convId) === String(selectedConversation.id) && msgId) {
        // CHANGES
        setMessages((prev) =>
          // CHANGES
          prev.map((m) =>
            // CHANGES
            m.id === msgId
              // CHANGES
              ? {
                  // CHANGES
                  ...m,
                  // CHANGES
                  isPinned: true,
                  // CHANGES
                  pinnedBy: data.pinned_by,
                  // CHANGES
                  pinnedAt: data.message?.pinned_at || new Date().toISOString(),
                // CHANGES
                }
              // CHANGES
              : m
          // CHANGES
          )
        // CHANGES
        );
      // CHANGES
      }
    // CHANGES
    });

    // CHANGES
    const unsubUnpin = realtimeMessageService.on('message_unpinned', (data) => {
      // CHANGES
      const convId = data?.conversation_id;
      // CHANGES
      const msgId = data?.message_id;
      // CHANGES
      if (!isSameUserId(data?.unpinned_by, currentUserId)) {
        // CHANGES
        return;
      // CHANGES
      }
      // CHANGES
      if (selectedConversation && String(convId) === String(selectedConversation.id) && msgId) {
        // CHANGES
        setMessages((prev) =>
          // CHANGES
          prev.map((m) =>
            // CHANGES
            m.id === msgId
              // CHANGES
              ? {
                  // CHANGES
                  ...m,
                  // CHANGES
                  isPinned: false,
                  // CHANGES
                  pinnedBy: null,
                  // CHANGES
                  pinnedAt: null,
                // CHANGES
                }
              // CHANGES
              : m
          // CHANGES
          )
        // CHANGES
        );
      // CHANGES
      }
    // CHANGES
    });

    // CHANGES
    // Real-time messages_read listener to update sender's message ticks to read
    // CHANGES
    const unsubRead = realtimeMessageService.on('messages_read', (data) => {
      const convId = data?.conversation_id;
      if (!convId || !selectedConversation) return;
      if (data?.reader_id && String(data.reader_id).toLowerCase() === String(currentUserId || '').toLowerCase()) {
        return;
      }

      const normA = String(convId).replace(/^conv_/, '').toLowerCase();
      const normB = String(selectedConversation.id || '').replace(/^conv_/, '').toLowerCase();
      const isMatch = normA === normB || (normA.includes('dm_') && normB.includes('dm_') && normA.split('dm_').pop() === normB.split('dm_').pop());

      if (isMatch) {
        const isAllRead = data.is_all_read !== false;
        const currLower = String(currentUserId || '').toLowerCase();
        const currIsAdmin = ADMIN_ALIASES.includes(currLower);
        setMessages((prev) =>
          prev.map((m) => {
            const senderLower = String(m.senderId || m.sender_id || '').toLowerCase();
            const isMine =
              senderLower === currLower ||
              (currIsAdmin && ADMIN_ALIASES.includes(senderLower));
            if (isMine) {
              if (isAllRead) {
                return {
                  ...m,
                  isRead: true,
                  status: 'seen',
                  readAt: data.read_at || m.readAt || new Date().toISOString(),
                };
              } else if (m.status === 'sent') {
                return {
                  ...m,
                  status: 'delivered',
                };
              }
            }
            return m;
          })
        );
      }
    });

    // CHANGES
    const unsubDelete = realtimeMessageService.on('message_deleted', (data) => {
      // CHANGES
      const convId = data?.conversation_id;
      // CHANGES
      const msgId = data?.message_id;
      // CHANGES
      const deleteType = data?.delete_type || 'for_everyone';
      // CHANGES
      const deletedBy = data?.deleted_by;
      // CHANGES
      if (!convId || !msgId) return;
      // CHANGES
      if (selectedConversation && String(convId) === String(selectedConversation.id)) {
        // CHANGES
        if (deleteType === 'for_everyone') {
          // CHANGES
          setMessages((prev) =>
            // CHANGES
            prev.map((m) =>
              // CHANGES
              m.id === msgId
                // CHANGES
                ? {
                    // CHANGES
                    ...m,
                    // CHANGES
                    isDeleted: true,
                    // CHANGES
                    text: 'This message was deleted',
                    // CHANGES
                    attachmentUrl: null,
                    // CHANGES
                    attachmentName: null,
                    // CHANGES
                    file: null,
                    // CHANGES
                    reactions: [],
                  // CHANGES
                  }
                // CHANGES
                : m
            // CHANGES
            )
          // CHANGES
          );
          // CHANGES
          setConversations((cPrev) =>
            // CHANGES
            cPrev.map((c) => {
              // CHANGES
              if (String(c.id) === String(convId)) {
                // CHANGES
                return { ...c, lastMessage: '🚫 This message was deleted' };
              // CHANGES
              }
              // CHANGES
              return c;
            // CHANGES
            })
          // CHANGES
          );
        // CHANGES
        } else {
          // CHANGES
          const cid = String(currentUserId || '').toLowerCase();
          // CHANGES
          if (String(deletedBy || '').toLowerCase() === cid) {
            // CHANGES
            setMessages((prev) => {
              // CHANGES
              const updated = prev.filter((m) => m.id !== msgId);
              // CHANGES
              const newLast = updated.length > 0 ? updated[updated.length - 1] : null;
              // CHANGES
              setConversations((cPrev) =>
                // CHANGES
                cPrev.map((c) => {
                  // CHANGES
                  if (String(c.id) === String(convId)) {
                    // CHANGES
                    const lastSnippet = newLast
                      // CHANGES
                      ? (newLast.isDeleted ? '🚫 This message was deleted' : (newLast.text || (newLast.attachmentUrl ? '📎 Attachment' : '')))
                      // CHANGES
                      : '';
                    // CHANGES
                    return { ...c, lastMessage: lastSnippet };
                  // CHANGES
                  }
                  // CHANGES
                  return c;
                // CHANGES
                })
              // CHANGES
              );
              // CHANGES
              return updated;
            // CHANGES
            });
          // CHANGES
          }
        // CHANGES
        }
      // CHANGES
      }
    // CHANGES
    });

// CHANGES
    const unsubPresence = realtimeMessageService.on('user_presence', (data) => {
// CHANGES
      if (!data || !data.user_id) return;
// CHANGES
      const targetUid = String(data.user_id).trim().toLowerCase();
// CHANGES
      const isAdmin = Boolean(data.is_admin) || ADMIN_ALIASES.includes(targetUid);
// CHANGES
      const isOnline = data.status === 'online';
// CHANGES
      setConversations((prev) =>
// CHANGES
        prev.map((c) => {
// CHANGES
          const otherMember = c.members?.find((m) => {
// CHANGES
            const mid = String(m?.id || m?.employee_id || (typeof m === 'string' ? m : '')).toLowerCase();
// CHANGES
            return mid && mid !== String(currentUserId).toLowerCase();
// CHANGES
          });
// CHANGES
          const otherPid = String(c.otherParticipantId || (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id) || '').toLowerCase();
// CHANGES
          const isTargetAdmin = isAdmin && (ADMIN_ALIASES.includes(otherPid) || String(c.name || '').toLowerCase().includes('admin') || c.role === 'Super Administrator');
// CHANGES
          const isTargetUser = otherPid === targetUid || String(c.name || '').toLowerCase() === targetUid;
// CHANGES
          if (isTargetAdmin || isTargetUser) {
// CHANGES
            return { ...c, online: isOnline };
// CHANGES
          }
// CHANGES
          return c;
// CHANGES
        })
// CHANGES
      );
// CHANGES
      setSelectedConversation((prev) => {
// CHANGES
        if (!prev) return prev;
// CHANGES
        const otherMember = prev.members?.find((m) => {
// CHANGES
          const mid = String(m?.id || m?.employee_id || (typeof m === 'string' ? m : '')).toLowerCase();
// CHANGES
          return mid && mid !== String(currentUserId).toLowerCase();
// CHANGES
        });
// CHANGES
        const otherPid = String(prev.otherParticipantId || (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id) || '').toLowerCase();
// CHANGES
        const isTargetAdmin = isAdmin && (ADMIN_ALIASES.includes(otherPid) || String(prev.name || '').toLowerCase().includes('admin') || prev.role === 'Super Administrator');
// CHANGES
        const isTargetUser = otherPid === targetUid || String(prev.name || '').toLowerCase() === targetUid;
// CHANGES
        if (isTargetAdmin || isTargetUser) {
// CHANGES
          return { ...prev, online: isOnline };
// CHANGES
        }
// CHANGES
        return prev;
// CHANGES
      });
// CHANGES
      setRecipients((prev) =>
// CHANGES
        prev.map((r) => {
// CHANGES
          const rid = String(r.id || r.employeeId || '').toLowerCase();
// CHANGES
          const isTargetAdmin = isAdmin && (ADMIN_ALIASES.includes(rid) || String(r.name || '').toLowerCase().includes('admin'));
// CHANGES
          const isTargetUser = rid === targetUid;
// CHANGES
          if (isTargetAdmin || isTargetUser) {
// CHANGES
            return { ...r, online: isOnline };
// CHANGES
          }
// CHANGES
          return r;
// CHANGES
        })
// CHANGES
      );
// CHANGES
    });

    return () => {
      unsub?.();
      unsubPin?.();
      unsubUnpin?.();
      // CHANGES
      unsubRead?.();
      unsubDelete?.();
      // CHANGES
      unsubPresence?.();
    };
  }, [isOpen, selectedConversation, currentUserId, dispatch]);

  // Real-time typing listener for active conversation
  useEffect(() => {
    if (!selectedConversation?.id) return;

    const handleTypingStart = (data) => {
      if (String(data.conversation_id) !== String(selectedConversation.id)) return;
      const normSender = String(data.sender_id || '').toLowerCase();
      const normCurrent = String(currentUserId || '').toLowerCase();
      const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0'];
      const isOwn =
        normSender === normCurrent ||
        (adminAliases.includes(normCurrent) && adminAliases.includes(normSender));
      if (isOwn) return;

      const senderId = data.sender_id;
      const senderName = data.sender_name || 'Someone';

      if (safetyTimersRef.current[senderId]) {
        clearTimeout(safetyTimersRef.current[senderId]);
      }
      safetyTimersRef.current[senderId] = setTimeout(() => {
        delete safetyTimersRef.current[senderId];
        setTypingUsers((prev) => prev.filter((u) => u.userId !== senderId));
      }, 3500);

      setTypingUsers((prev) => {
        if (prev.some((u) => u.userId === senderId)) return prev;
        return [...prev, { userId: senderId, userName: senderName }];
      });
    };

    const handleTypingStop = (data) => {
      if (String(data.conversation_id) !== String(selectedConversation.id)) return;
      const senderId = data.sender_id;

      if (safetyTimersRef.current[senderId]) {
        clearTimeout(safetyTimersRef.current[senderId]);
        delete safetyTimersRef.current[senderId];
      }
      setTypingUsers((prev) => prev.filter((u) => u.userId !== senderId));
    };

    const unsubStart = realtimeMessageService.on('typing_start', handleTypingStart);
    const unsubStop = realtimeMessageService.on('typing_stop', handleTypingStop);

    return () => {
      unsubStart?.();
      unsubStop?.();
      Object.values(safetyTimersRef.current).forEach(clearTimeout);
      safetyTimersRef.current = {};
    };
  }, [selectedConversation, currentUserId]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        widgetRef.current &&
        !widgetRef.current.contains(e.target) &&
        (!toggleButtonRef?.current || !toggleButtonRef.current.contains(e.target))
      ) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, toggleButtonRef]);

  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Handle typing status emission
  const handleInputChange = (e) => {
    const val = e.target.value;
    const cursor = e.target.selectionStart ?? val.length;
    setInputText(val);

    if (isGroupChat) {
      const match = findMentionQuery(val, cursor);
      setMentionState(match);
      if (match) {
        setMentionIndex(0);
      }
    } else if (mentionState !== null) {
      setMentionState(null);
    }

    if (!selectedConversation) return;

    // CHANGES
    const memberIds = (selectedConversation.members || [])
      // CHANGES
      .map((m) => (typeof m === 'object' ? (m.id || m.employee_id || m.employeeId) : m))
      // CHANGES
      .filter(Boolean);

    if (val.trim()) {
      realtimeMessageService.sendTypingStart({
        conversationId: selectedConversation.id,
        recipientId: selectedConversation.otherParticipantId,
        // CHANGES
        memberIds,
        senderId: currentUserId,
        senderName: currentUserName,
      });

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
      typingTimerRef.current = setTimeout(() => {
        realtimeMessageService.sendTypingStop({
          conversationId: selectedConversation.id,
          recipientId: selectedConversation.otherParticipantId,
          // CHANGES
          memberIds,
          senderId: currentUserId,
          senderName: currentUserName,
        });
      }, 2000);
    } else {
      realtimeMessageService.sendTypingStop({
        conversationId: selectedConversation.id,
        recipientId: selectedConversation.otherParticipantId,
        // CHANGES
        memberIds,
        senderId: currentUserId,
        senderName: currentUserName,
      });
    }
  };

  const handleInputSelect = (e) => {
    if (!isGroupChat) return;
    const cursor = e.target.selectionStart;
    const match = findMentionQuery(inputText, cursor);
    setMentionState(match);
    if (match) {
      setMentionIndex(0);
    }
  };

  // Send message
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
    if (!text || !selectedConversation || sendingMessage) return;

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    // CHANGES
    const memberIds = (selectedConversation.members || [])
      // CHANGES
      .map((m) => (typeof m === 'object' ? (m.id || m.employee_id || m.employeeId) : m))
      // CHANGES
      .filter(Boolean);
    realtimeMessageService.sendTypingStop({
      conversationId: selectedConversation.id,
      recipientId: selectedConversation.otherParticipantId,
      // CHANGES
      memberIds,
      senderId: currentUserId,
      senderName: currentUserName,
    });

    const clientMessageId = `cmsg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const nowIso = new Date().toISOString();
    const mentionsPayload = mentionedUserIds.length > 0 ? mentionedUserIds : undefined;
    const optimisticMsg = {
      id: clientMessageId,
      clientMessageId,
      conversationId: selectedConversation.id,
      senderId: currentUserId,
      senderName: currentUserName,
      recipientId: selectedConversation.otherParticipantId,
      recipientName: selectedConversation.name,
      text,
      messageType: 'text',
      status: 'sent',
      isRead: false,
      isOptimistic: true,
      timestamp: formatMessageTime(nowIso),
      createdAt: nowIso,
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setInputText('');
    setMentionState(null);
    setMentionedUserIds([]);
    setSendingMessage(true);

    try {
      const sentMsg = await messageService.sendMessage({
        conversationId: selectedConversation.id,
        senderId: currentUserId,
        senderName: currentUserName,
        recipientId: selectedConversation.otherParticipantId,
        recipientName: selectedConversation.name,
        clientMessageId,
        text,
        mentions: mentionsPayload,
      });

      if (sentMsg) {
        setMessages((prev) => {
          const hasServerCopy = prev.some((m) => String(m.id) === String(sentMsg.id));
          if (hasServerCopy) {
            return prev.filter((m) => m.id !== clientMessageId && m.clientMessageId !== clientMessageId);
          }
          return prev.map((m) =>
            m.id === clientMessageId || (m.clientMessageId && m.clientMessageId === clientMessageId)
              ? { ...sentMsg, isOptimistic: false }
              : m
          );
        });
      }

      // Update last message in conversation list
      setConversations((prev) =>
        prev.map((c) =>
          (String(c.id) === String(selectedConversation.id) ||
            (isSelfChat &&
              (c.is_self ||
                c.type === 'self' ||
                String(c.id).startsWith('self_') ||
                c.name === 'Message Yourself')))
            ? {
                ...c,
                lastMessage: text,
                lastMessageAt: nowIso,
                time: 'Just now',
              }
            : c
        )
      );
    } catch (err) {
      console.error('Failed to send message in widget:', err);
    } finally {
      setSendingMessage(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  };

  // Deduplicated and sorted conversations
  const sortedConversations = useMemo(() => {
    const seen = new Set();
    const result = [];
    for (const c of conversations) {
      if (!c || !c.id) continue;
      const strId = String(c.id);
      if (seen.has(strId)) continue;
      const isSelf = Boolean(
        c.is_self ||
        c.type === 'self' ||
        strId.startsWith('self_') ||
        c.name === 'Message Yourself'
      );
      if (isSelf && seen.has('__SELF_CONV__')) continue;
      if (isSelf) seen.add('__SELF_CONV__');
      seen.add(strId);
      result.push(c);
    }

    return result.sort((a, b) => {
      const aIsSelf = Boolean(a.is_self || a.type === 'self' || String(a.id).startsWith('self_') || a.name === 'Message Yourself');
      const bIsSelf = Boolean(b.is_self || b.type === 'self' || String(b.id).startsWith('self_') || b.name === 'Message Yourself');
      if (aIsSelf && !bIsSelf) return -1;
      if (!aIsSelf && bIsSelf) return 1;

      const getTime = (conv) => {
        const raw = conv.lastMessageAt || conv.last_message_at || conv.createdAt || conv.created_at;
        if (!raw) return 0;
        const time = new Date(raw).getTime();
        return isNaN(time) ? 0 : time;
      };

      const diff = getTime(b) - getTime(a);
      if (diff !== 0) return diff;
      return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
    });
  }, [conversations]);

  // Filter conversations by search query
  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedConversations;
    return sortedConversations.filter((c) => {
      const isSelf = Boolean(
        c.is_self ||
        c.type === 'self' ||
        String(c.id).startsWith('self_') ||
        c.name === 'Message Yourself'
      );
      const name = getConversationDisplayName(c);
      return (
        name.toLowerCase().includes(q) ||
        (c.lastMessage || '').toLowerCase().includes(q) ||
        (isSelf && 'message yourself'.includes(q))
      );
    });
    /* old filter */ if (false) conversations.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.lastMessage || '').toLowerCase().includes(q)
    );
  }, [sortedConversations, searchQuery, getConversationDisplayName]);

  // Matching employees for starting a new chat if search is active
  const matchingEmployeesToStart = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const existingNames = new Set();
    conversations.forEach((c) => {
      if (c.name) existingNames.add(c.name.trim().toLowerCase());
      const disp = getConversationDisplayName(c);
      if (disp) existingNames.add(disp.trim().toLowerCase());
    });
    const existingPids = new Set(
      conversations.map((c) => String(c.otherParticipantId || c.other_participant_id || '').toLowerCase()).filter(Boolean)
    );

    return recipients.filter((emp) => {
      const name = (emp.name || '').toLowerCase();
      const id = String(emp.id || emp.employeeId || '').toLowerCase();
      const matches = name.includes(q) || id.includes(q);
      const isNotSelf = id !== String(currentUserId).toLowerCase();
      const notExisting = !existingNames.has(name) && !existingPids.has(id);
      return matches && isNotSelf && notExisting;
    });
  }, [searchQuery, recipients, conversations, currentUserId, getConversationDisplayName]);

  // Start new direct conversation with an employee
  const handleStartDirectChat = async (emp) => {
    try {
      const conv = await messageService.createDirectConversation({
        currentUserId,
        currentUserName,
        recipientId: emp.id || emp.employeeId,
        recipientName: emp.name,
      });

      setConversations((prev) => {
        if (prev.some((c) => String(c.id) === String(conv.id))) return prev;
        return [conv, ...prev];
      });

      setSelectedConversation(conv);
      setSearchQuery('');
    } catch (err) {
      console.error('Failed to start direct conversation:', err);
    }
  };

  if (!isOpen) return null;

  const widgetContent = (
    <div
      ref={widgetRef}
      role="dialog"
      aria-label="Compact Chat Widget"
      className="fixed inset-0 sm:inset-auto sm:top-0 sm:right-0 sm:bottom-0 h-full sm:h-[100dvh] w-full sm:w-[440px] md:w-[460px] lg:w-[480px] max-w-full z-[9999] bg-white dark:bg-slate-900 border-0 sm:border-l border-slate-200/90 dark:border-slate-800 shadow-2xl flex flex-col min-h-0 overflow-hidden overscroll-contain animate-fade-in select-none text-slate-800 dark:text-slate-100"
      style={{ overscrollBehavior: 'contain' }}
    >
      {/* VIEW 1: CONVERSATION LIST VIEW */}
      {!selectedConversation ? (
        <div className="flex flex-col h-full min-h-0 flex-1 overflow-hidden overscroll-contain">
          {/* Header */}
          <div className="h-14 sm:h-16 px-3.5 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shadow-2xs">
                <MessageSquare className="w-5 h-5" />
              </div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                Chats
              </h3>
            </div>
            {/* Right side controls: Open Chat icon -> X Close icon */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => handleOpenFullChat(e)}
                className="p-2 rounded-xl text-[#3155D9] hover:text-[#2647C7] dark:text-blue-400 dark:hover:text-blue-300 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center"
                title="Open Chats"
                aria-label="Open Chats"
              >
                <ExternalLink className="w-[19px] h-[19px]" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center"
                title="Close chat"
                aria-label="Close chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Quick Search */}
          <div className="p-2.5 px-3.5 sm:p-3 sm:px-6 shrink-0 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900">
            <div className="relative flex items-center w-full">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations or people..."
                className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#3155D9]/20 focus:border-[#3155D9] transition-all leading-normal"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Conversation List Scroll Area */}
          <div
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden divide-y divide-slate-100 dark:divide-slate-800/50 overscroll-contain overscroll-y-contain"
            style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}
          >
            {loadingConvs ? (
              <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-primary-500 mb-2" />
                <span className="text-xs">Loading chats...</span>
              </div>
            ) : filteredConversations.length === 0 && matchingEmployeesToStart.length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <MessageSquare className="w-8 h-8 mx-auto opacity-30 text-slate-400" />
                <p className="text-xs font-medium">No conversations found</p>
                <p className="text-[11px] text-slate-400">
                  {searchQuery ? 'Try another search term' : 'Start chatting with team members'}
                </p>
              </div>
            ) : (
              <>
                {/* Existing Conversations */}
                {filteredConversations.map((c) => {
                  const isSelf = Boolean(
                    c.is_self ||
                    c.type === 'self' ||
                    String(c.id).startsWith('self_') ||
                    c.name === 'Message Yourself'
                  );
                  const convDisplayName = getConversationDisplayName(c);
                  const convAvatarName = isSelf ? cleanSelfName : convDisplayName;
                  const convAvatarSrc = isSelf ? (authUser?.avatar || c.avatar) : c.avatar;
                  const statusInfo = isSelf ? { avatarStatus: null } : getParticipantStatus(c);
                  const isUnread = isSelf ? false : Number(c.unread || 0) > 0;
                  const isGroupOrCommunity =
                    !isSelf && (
                    c.type === 'group' ||
                    c.type === 'community' ||
                    c.conversation_type === 'group' ||
                    c.conversation_type === 'community' ||
                    Boolean(c.is_group));
                  const mentionDetails = isGroupOrCommunity
                    ? getConversationMentionDetails(c, currentUserId, authUser)
                    : { isMentioned: false, preview: c.lastMessage || '' };
                  const isUserMentioned = mentionDetails.isMentioned;
                  const displayLastMessage = isSelf
                    ? (c.lastMessage || 'Personal notes & messages')
                    : (mentionDetails.preview || c.lastMessage || 'Start a conversation');

                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedConversation(c)}
                      className="px-3.5 sm:px-6 py-3 sm:py-3.5 flex items-center gap-2.5 sm:gap-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 cursor-pointer transition-colors group"
                    >
                      <Avatar
                        src={convAvatarSrc}
                        name={convAvatarName}
                        size="md"
                        status={statusInfo.avatarStatus}
                        className="shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4
                            className={cn(
                              'text-[13px] sm:text-sm font-medium truncate group-hover:text-[#3155D9] dark:group-hover:text-blue-400 transition-colors',
                              isUnread
                                ? 'text-slate-900 dark:text-slate-100 font-medium'
                                : 'text-slate-800 dark:text-slate-200'
                            )}
                          >
                            {convDisplayName}
                          </h4>
                          <span
                            className={cn(
                              'text-[11px] sm:text-xs shrink-0 font-normal',
                              isGroupOrCommunity && (isUnread || isUserMentioned)
                                ? 'text-[#1daa61] font-medium'
                                : 'text-slate-400 dark:text-slate-500'
                            )}
                          >
                            {c.time || 'Just now'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p
                            className={cn(
                              'text-xs truncate leading-relaxed',
                              isUnread
                                ? 'text-slate-900 dark:text-slate-100 font-semibold'
                                : 'text-slate-500 dark:text-slate-400'
                            )}
                          >
                            {displayLastMessage}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isUserMentioned && (
                              <AtSign
                                className="w-4 h-4 text-[#1daa61] stroke-[2.5]"
                                aria-label="Mentioned"
                                title="You were mentioned in this chat"
                              />
                            )}
                            {isUnread && (
                              <span
                                className={cn(
                                  'min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0',
                                  isGroupOrCommunity || isUserMentioned ? 'bg-[#1daa61]' : 'bg-[#3155D9]'
                                )}
                              >
                                {c.unread > 99 ? '99+' : c.unread}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Search Matches: Start New Chat */}
                {matchingEmployeesToStart.length > 0 && (
                  <div className="pt-2 bg-slate-50/50 dark:bg-slate-900/50">
                    <div className="px-6 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Start New Chat
                    </div>
// CHANGES
                    {matchingEmployeesToStart.map((emp) => {
// CHANGES
                      const empStatusInfo = getEmployeePresenceStatus({
// CHANGES
                        employee: emp,
// CHANGES
                        attendanceList,
// CHANGES
                        currentUserId,
// CHANGES
                        isOnline: emp.online,
// CHANGES
                      });
// CHANGES
                      return (
                        <div
                          key={emp.id}
                          onClick={() => handleStartDirectChat(emp)}
                          className="px-6 py-3 flex items-center gap-3.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                        >
                          {/* // CHANGES */}
                          <Avatar
                            // CHANGES
                            src={emp.avatar}
                            // CHANGES
                            name={emp.name}
                            // CHANGES
                            size="sm"
                            // CHANGES
                            status={empStatusInfo.avatarStatus}
                            // CHANGES
                            className="shrink-0"
                          // CHANGES
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                              {emp.name}
                            </h4>
                            <p className="text-[10px] text-slate-400 truncate">
                              {emp.role || emp.department || 'Employee'}
                            </p>
                          </div>
                          <span className="text-[10px] font-semibold text-primary-600 dark:text-primary-400">
                            Chat
                          </span>
                        </div>
// CHANGES
                      );
// CHANGES
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        /* VIEW 2: ACTIVE CHAT VIEW */
        <div className="flex flex-col h-full min-h-0 flex-1 overflow-hidden overscroll-contain relative">
          {/* Header */}
          <div className="h-14 sm:h-16 px-3.5 sm:px-6 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0 z-10 shadow-2xs">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedConversation(null)}
                style={{ borderRadius: '100%' }}
                className="w-8 h-8 rounded-full border border-slate-200/90 dark:border-slate-700 bg-slate-100 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-all shrink-0 shadow-xs cursor-pointer"
                title="Back to conversations"
              >
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
              </button>
              <Avatar
                src={isSelfChat ? (authUser?.avatar || selectedConversation.avatar) : selectedConversation.avatar}
                name={isSelfChat ? cleanSelfName : getConversationDisplayName(selectedConversation)}
                size="sm"
                status={isSelfChat ? null : selectedStatusInfo.avatarStatus}
                className="shrink-0"
              />
              <div className="min-w-0">
                <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {getConversationDisplayName(selectedConversation)}
                </h4>
                <div className="text-[11px] leading-tight truncate">
                  {typingUsers.length > 0 ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      {/* // CHANGES */}
                      {isGroupOrCommunity
                        ? typingUsers.length === 1
                          ? `${typingUsers[0].userName} is typing...`
                          : typingUsers.length === 2
                          ? `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing...`
                          : `${typingUsers[0].userName} and ${typingUsers.length - 1} others are typing...`
                        : 'typing...'}
                    </span>
                  ) : isSelfChat ? (
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      Personal notes & messages
                    </span>
                  ) : isGroupOrCommunity || selectedStatusInfo.type === 'group' ? (
                    /* // CHANGES */
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      {/* // CHANGES */}
                      {selectedStatusInfo.headerText}
                    {/* // CHANGES */}
                    </span>
                  ) : selectedStatusInfo.type === 'away' ? (
                    <span className="text-[#D99B00] dark:text-amber-400 font-medium inline-flex items-center gap-1">
                      <AwayArrowIcon className="w-2.5 h-2.5 inline-block shrink-0" />
                      Away
                    </span>
                  ) : selectedStatusInfo.type === 'checked_in' ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 inline-block" />
                      Available
                    </span>
                  ) : selectedStatusInfo.type === 'online' ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 inline-block" />
                      Online
                    </span>
                  ) : selectedStatusInfo.type === 'offline' ? (
                    <span className="text-slate-400 dark:text-slate-500 font-medium inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 inline-block" />
                      Offline
                    </span>
                  ) : (
                    // CHANGES
                    <span className="text-[#546782] font-medium inline-flex items-center gap-1" style={{ color: '#546782' }}>
                      {/* // CHANGES */}
                      <span className="w-1.5 h-1.5 rounded-full bg-[#546782] shrink-0 inline-block" style={{ backgroundColor: '#546782' }} />
                      {/* // CHANGES */}
                      Out of office
                    {/* // CHANGES */}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {/* Right side controls: Open Chat icon -> X Close icon */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => handleOpenFullChat(e, selectedConversation?.id)}
                className="p-2 rounded-xl text-[#3155D9] hover:text-[#2647C7] dark:text-blue-400 dark:hover:text-blue-300 hover:bg-[#EEF4FF] dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                title="Open Chats"
                aria-label="Open Chats"
              >
                <ExternalLink className="w-[19px] h-[19px]" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer flex items-center justify-center"
                title="Close chat"
                aria-label="Close chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Pinned Message Banner - Displays ONLY the latest pinned message */}
          {latestPinnedMessage && (
            <div className="bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700/80 px-3 py-1 flex items-center justify-between gap-1.5 shadow-2xs backdrop-blur-xs select-none z-10 text-[11px] shrink-0">
              <div
                onClick={() => {
                  const el = document.getElementById(`widget-msg-${latestPinnedMessage.id}`);
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="flex items-center gap-1.5 min-w-0 flex-1 cursor-pointer hover:opacity-80 transition-opacity"
                title="Click to jump to pinned message"
              >
                <Pin className="w-3 h-3 text-primary-600 dark:text-primary-400 rotate-45 shrink-0" />
                <span className="font-semibold text-primary-600 dark:text-primary-400 shrink-0">Pinned:</span>
                <span className="truncate text-slate-600 dark:text-slate-300">
                  {latestPinnedMessage.text || latestPinnedMessage.attachmentName || 'Attachment'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePin(latestPinnedMessage)}
                className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title="Unpin message"
              >
                <PinOff className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Messages Stream */}
          <div
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3 space-y-2.5 bg-slate-50/60 dark:bg-slate-950/40 overscroll-contain overscroll-y-contain"
            style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}
          >
            {loadingMessages ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-primary-500 mb-2" />
                <span className="text-xs">Loading messages...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 p-6 space-y-2">
                <MessageSquare className="w-8 h-8 opacity-25" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  No messages yet
                </p>
                <p className="text-[11px] text-slate-400">
                  Send a message to start the conversation!
                </p>
              </div>
            ) : (
              sortedMessages.map((msg, index) => {
                // CHANGES
                const sid = String(msg.senderId || '').trim().toLowerCase();
                // CHANGES
                const cid = String(currentUserId || '').trim().toLowerCase();
                // CHANGES
                const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator'];
                // CHANGES
                const isCurrAdmin = isCurrentUserAdmin || adminAliases.includes(cid);
                // CHANGES
                let isCurrentUser = false;
                // CHANGES
                if (isCurrAdmin) {
                  // CHANGES
                  isCurrentUser = adminAliases.includes(sid) || sid.includes('admin');
                // CHANGES
                } else {
                  // CHANGES
                  const myIds = new Set([
                    // CHANGES
                    cid,
                    // CHANGES
                    String(authUser?.id || '').trim().toLowerCase(),
                    // CHANGES
                    String(authUser?.employee_id || authUser?.employeeId || '').trim().toLowerCase(),
                    // CHANGES
                    String(authUser?.empId || '').trim().toLowerCase(),
                  // CHANGES
                  ].filter(Boolean));
                  // CHANGES
                  isCurrentUser = myIds.has(sid);
                  // CHANGES
                  if (!isCurrentUser) {
                    // CHANGES
                    const sMatch = sid.match(/^(?:mpx[-_]?)?(?:emp[-_]?)?(\d+)$/);
                    // CHANGES
                    if (sMatch) {
                      // CHANGES
                      const sNum = sMatch[1].replace(/^0+/, '') || '0';
                      // CHANGES
                      for (const myId of Array.from(myIds)) {
                        // CHANGES
                        const mMatch = myId.match(/^(?:mpx[-_]?)?(?:emp[-_]?)?(\d+)$/);
                        // CHANGES
                        if (mMatch) {
                          // CHANGES
                          const mNum = mMatch[1].replace(/^0+/, '') || '0';
                          // CHANGES
                          if (sNum === mNum) {
                            // CHANGES
                            isCurrentUser = true;
                            // CHANGES
                            break;
                          // CHANGES
                          }
                        // CHANGES
                        }
                      // CHANGES
                      }
                    // CHANGES
                    }
                  // CHANGES
                  }
                // CHANGES
                }

                const previousMsg = index > 0 ? sortedMessages[index - 1] : null;
                const showSeparator = shouldShowDateSeparator(previousMsg, msg);
                const dateLabel = showSeparator ? formatChatDateSeparator(msg) : null;

                return (
                  <React.Fragment key={msg.id}>
                    {showSeparator && (
                      <ChatDateSeparator label={dateLabel} className="my-2" />
                    )}
                    <div
                      id={`widget-msg-${msg.id}`}
                      // CHANGES
                      onContextMenu={(e) => !msg.isDeleted && handleContextMenu(e, msg, isCurrentUser)}
                      className={cn('flex flex-col select-text', isCurrentUser ? 'items-end' : 'items-start')}
                    >
                    <div
                      className={cn(
                        'px-3 py-1.5 sm:py-2 text-xs rounded-2xl max-w-[85%] break-words shadow-2xs',
                        // CHANGES
                        msg.isDeleted
                          // CHANGES
                          ? 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 italic border border-slate-200 dark:border-slate-700/40 rounded-tl-xs'
                          : isCurrentUser
                          ? 'bg-primary-600 text-white rounded-tr-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 rounded-tl-xs'
                      )}
                    >
                      {/* Forwarded Tag */}
                      {/* CHANGES */}
                      {msg.isForwarded && !msg.isDeleted && (
                        <div
                          className={cn(
                            'flex items-center gap-1 text-[10px] italic mb-1 font-medium select-none',
                            isCurrentUser ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                          )}
                        >
                          <CornerUpRight className="w-3 h-3 shrink-0" />
                          <span>Forwarded</span>
                        </div>
                      )}

                      {/* Group / Community sender name */}
                      {!isCurrentUser &&
                        (selectedConversation?.type === 'group' ||
                          selectedConversation?.type === 'community') && (
                          <div className="font-bold text-[10px] text-primary-600 dark:text-primary-400 mb-0.5 truncate">
                            {resolveSenderName(msg, selectedConversation?.members, recipients)}
                          </div>
                        )}

                      {/* Attached file link if present */}
                      {/* CHANGES */}
                      {(msg.attachmentUrl || msg.file?.url) && !msg.isDeleted && (
                        <a
                          href={appendAuthToken(msg.attachmentUrl || msg.file?.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            'flex items-center gap-1.5 mb-1 underline text-[11px] font-medium break-all',
                            isCurrentUser ? 'text-white/95' : 'text-primary-600 dark:text-primary-400'
                          )}
                        >
                          <Paperclip className="w-3 h-3 shrink-0" />
                          <span>{msg.attachmentName || msg.file?.name || 'Attachment'}</span>
                        </a>
                      )}

                      {/* Text content with WhatsApp-style bottom-right timestamp */}
                      {msg.text && (
                        <div className="relative block min-w-full">
                          <span className="whitespace-pre-wrap break-words leading-relaxed text-xs">
                            {renderMessageTextWithMentions(msg.text, activeWidgetMembers)}
                            {/* Inline spacer to reserve space for bottom-right timestamp and ticks */}
                            <span
                              className="inline-block h-3 select-none pointer-events-none align-baseline"
                              style={{ width: isCurrentUser ? (msg.isPinned ? '5.4rem' : '4.4rem') : (msg.isPinned ? '4.2rem' : '3.2rem') }}
                              aria-hidden="true"
                            />
                          </span>
                          {/* Bottom-right timestamp inside the bubble */}
                          <span
                            className={cn(
                              'absolute bottom-0 right-0 inline-flex items-center gap-1 text-[9px] select-none leading-none pb-0.5',
                              isCurrentUser ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'
                            )}
                          >
                            {/* CHANGES */}
                            {msg.isPinned && !msg.isDeleted && (
                              <Pin
                                className={cn(
                                  'w-2.5 h-2.5 rotate-45 shrink-0',
                                  isCurrentUser
                                    ? 'text-white/90 fill-white/20'
                                    : 'text-primary-600 dark:text-primary-400 fill-primary-600/20'
                                )}
                                title="Pinned message"
                              />
                            )}
                            <span>{msg.timestamp || formatMessageTime(msg.createdAt)}</span>
                            {/* CHANGES */}
                            {isCurrentUser && !msg.isDeleted && (
                              <span>
                                {msg.isRead || msg.status === 'read' || msg.status === 'seen' ? (
                                  <CheckCheck className="w-3 h-3 text-blue-200" title="Read" />
                                ) : msg.status === 'delivered' ? (
                                  <CheckCheck className="w-3 h-3 text-white/70" title="Delivered" />
                                ) : (
                                  <Check className="w-3 h-3 text-white/70" title="Sent" />
                                )}
                              </span>
                            )}
                          </span>
                        </div>
                      )}

                      {/* Attachment message without text */}
                      {!msg.text && (msg.attachmentUrl || msg.file?.url) && (
                        <div
                          className={cn(
                            'flex items-center justify-end gap-1 mt-0.5 text-[9px] select-none',
                            isCurrentUser ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'
                          )}
                        >
                          {msg.isPinned && (
                            <Pin
                              className={cn(
                                'w-2.5 h-2.5 rotate-45 shrink-0',
                                isCurrentUser
                                  ? 'text-white/90 fill-white/20'
                                  : 'text-primary-600 dark:text-primary-400 fill-primary-600/20'
                              )}
                              title="Pinned message"
                            />
                          )}
                          <span>{msg.timestamp || formatMessageTime(msg.createdAt)}</span>
                          {isCurrentUser && (
                            <span>
                              {msg.isRead || msg.status === 'read' || msg.status === 'seen' ? (
                                <CheckCheck className="w-3 h-3 text-blue-200" title="Read" />
                              ) : msg.status === 'delivered' ? (
                                <CheckCheck className="w-3 h-3 text-white/70" title="Delivered" />
                              ) : (
                                <Check className="w-3 h-3 text-white/70" title="Sent" />
                              )}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Reaction Badges in Compact Widget */}
                    {Array.isArray(msg.reactions) && msg.reactions.length > 0 && (() => {
                      const map = new Map();
                      msg.reactions.forEach((r) => {
                        const em = r.emoji;
                        if (!map.has(em)) {
                          map.set(em, { emoji: em, count: 0, hasReacted: false });
                        }
                        const g = map.get(em);
                        g.count += 1;
                        const uid = String(r.userId || r.user_id || '').toLowerCase();
                        const cur = String(currentUserId || '').toLowerCase();
                        if (uid === cur || (isAdminRole && ['admin', 'admin_01', '0'].includes(uid))) {
                          g.hasReacted = true;
                        }
                      });
                      return (
                        <div className={cn('flex flex-wrap items-center gap-1 mt-1 px-1', isCurrentUser ? 'justify-end' : 'justify-start')}>
                          {Array.from(map.values()).map((g) => (
                            <button
                              key={g.emoji}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleReactionInWidget(msg.id, g.emoji);
                              }}
                              className={cn(
                                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] border shadow-2xs transition-transform hover:scale-105 select-none cursor-pointer',
                                g.hasReacted
                                  ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-300 border-[#3155D9]/40 ring-1 ring-[#3155D9]/20 font-semibold'
                                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                              )}
                              style={{
                                fontFamily:
                                  '"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", sans-serif',
                              }}
                            >
                              <span className="leading-none">{g.emoji}</span>
                              {g.count > 0 && (
                                <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">{g.count}</span>
                              )}
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </React.Fragment>
              );
            })
            )}

            {/* WhatsApp-style incoming typing bubble */}
            {/* // CHANGES */}
            <TypingIndicator typers={typingUsers} isGroup={isGroupOrCommunity} />

            <div ref={messagesEndRef} />
          </div>

          {/* Message Composer Footer */}
          <div className="relative p-2.5 px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
            {isGroupChat && (
              <MentionDropdown
                isOpen={mentionState !== null}
                onClose={() => setMentionState(null)}
                onSelect={handleSelectMention}
                members={activeWidgetMembers}
                currentUserId={currentUserId}
                query={mentionState?.query || ''}
                selectedIndex={mentionIndex}
                setSelectedIndex={setMentionIndex}
                className="!left-2 !right-2 !w-auto !max-w-none"
              />
            )}
            {/* CHANGES */}
            {showPartnerStatusBanner && (
              // CHANGES
              <div className="mb-2 animate-fade-in">
                {/* CHANGES */}
                <div className="flex items-start gap-2 px-2.5 py-1.5 bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 rounded-xl text-[11px]">
                  {/* CHANGES */}
                  <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  {/* CHANGES */}
                  <div className="flex-1 min-w-0 pr-1">
                    {/* CHANGES */}
                    <span className="font-semibold text-blue-900 dark:text-blue-300 mr-1">
                      {/* CHANGES */}
                      {selectedConversation?.name || 'Status'}:
                    {/* CHANGES */}
                    </span>
                    {/* CHANGES */}
                    <span className="text-slate-700 dark:text-slate-200 break-words italic line-clamp-2">
                      {/* CHANGES */}
                      "{partnerStatusMessage.status_message}"
                    {/* CHANGES */}
                    </span>
                  {/* CHANGES */}
                  </div>
                  {/* CHANGES */}
                  <button
                    // CHANGES
                    type="button"
                    // CHANGES
                    onClick={() => setIsStatusBannerDismissed(true)}
                    // CHANGES
                    className="p-0.5 -mr-1 -mt-0.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    // CHANGES
                    title="Dismiss status banner"
                  // CHANGES
                  >
                    {/* CHANGES */}
                    <X className="w-3 h-3" />
                  {/* CHANGES */}
                  </button>
                {/* CHANGES */}
                </div>
              {/* CHANGES */}
              </div>
            // CHANGES
            )}
            <form onSubmit={handleSendMessage} className="flex items-center gap-1.5">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={handleInputChange}
                onSelect={handleInputSelect}
                onClick={handleInputSelect}
                onKeyDown={(e) => {
                  if (isGroupChat && mentionState !== null && filteredMentionItems.length > 0) {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setMentionIndex((prev) => (prev + 1) % filteredMentionItems.length);
                      return;
                    }
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setMentionIndex((prev) => (prev - 1 + filteredMentionItems.length) % filteredMentionItems.length);
                      return;
                    }
                    if (e.key === 'Enter' || e.key === 'Tab') {
                      e.preventDefault();
                      const selected = filteredMentionItems[mentionIndex];
                      if (selected) {
                        handleSelectMention(selected);
                      }
                      return;
                    }
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      setMentionState(null);
                      return;
                    }
                  }

                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Type a message..."
                disabled={sendingMessage}
                className="flex-1 min-w-0 py-2 sm:py-1.5 px-3 text-sm sm:text-xs rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 border border-transparent focus:border-primary-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || sendingMessage}
                className="p-2 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-all shadow-xs shrink-0"
                title="Send message"
              >
                {sendingMessage ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </form>
          </div>

          {/* Delete Message Confirmation Dialog */}
          <ConfirmDialog
            isOpen={isConfirmDeleteMessageOpen}
            onClose={() => {
              setIsConfirmDeleteMessageOpen(false);
              setPendingDeleteMessage(null);
              setDeleteMessageError(null);
            }}
            onConfirm={handleConfirmDeleteForEveryone}
            title="Delete message for everyone?"
            subtitle="Confirmation required"
            message="This action can't be revert back."
            confirmText="Delete for everyone"
            cancelText="Cancel"
            variant="danger"
            seamless={true}
            contained={true}
            portal={false}
            isLoading={isDeletingMessage}
            error={deleteMessageError}
          />
        </div>
      )}

      {/* Right-Click Message Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className="fixed z-50 min-w-[170px] max-w-[240px] max-h-[calc(100vh-24px)] overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/80 p-1 flex flex-col gap-0.5 text-xs animate-scale-in select-none"
        >
          {/* Quick Reaction Bar */}
          <div
            // CHANGES
            onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
            className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-700/60 mb-0.5 gap-1"
          >
            {['👍', '❤️', '😂', '😮', '😢', '🙏'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={async () => {
                  await handleToggleReactionInWidget(contextMenu.message.id, emoji);
                  setContextMenu(null);
                }}
                className="hover:scale-130 active:scale-110 transition-transform text-base p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 leading-none cursor-pointer"
                title={emoji}
              >
                {emoji}
              </button>
            ))}
            {/* ＋ Add Reaction Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                const targetMsg = contextMenu.message;
                const existingReactions = targetMsg.reactions || [];
                const cleanCurrent = String(currentUserId || '').toLowerCase();
                const myEmojis = existingReactions
                  .filter((r) => {
                    const cleanUid = String(r.userId || r.user_id || '').toLowerCase();
                    return cleanUid === cleanCurrent || (isAdminRole && ['admin', 'admin_01', '0'].includes(cleanUid));
                  })
                  .map((r) => r.emoji);

                setEmojiPickerState({
                  isOpen: true,
                  messageId: targetMsg.id,
                  anchorPosition: { x: rect.left, y: rect.bottom + 6 },
                  selectedEmojis: myEmojis,
                });
                setContextMenu(null);
              }}
              className="hover:scale-115 active:scale-95 transition-transform text-slate-500 hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 leading-none flex items-center justify-center cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-600"
              title="Add Reaction"
              aria-label="Add Reaction"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>

          {/* Reply */}
          <button
            type="button"
            // CHANGES
            onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
            onClick={() => {
              setInputText(`@${contextMenu.message.senderName}: "${(contextMenu.message.text || '').slice(0, 30)}..." `);
              inputRef.current?.focus();
              setContextMenu(null);
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
          >
            <Reply className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
            <span>Reply</span>
          </button>

          {/* Forward */}
          <button
            type="button"
            // CHANGES
            onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
            onClick={() => {
              setMessageToForward(contextMenu.message);
              setIsForwardModalOpen(true);
              setContextMenu(null);
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
          >
            <Forward className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
            <span>Forward</span>
          </button>

          {/* Copy (if text is present) */}
          {contextMenu.message.text && (
            <button
              type="button"
              // CHANGES
              onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
              onClick={() => {
                navigator.clipboard.writeText(contextMenu.message.text);
                setFeedbackToast('Copied to clipboard');
                setTimeout(() => setFeedbackToast(null), 1500);
                setContextMenu(null);
              }}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy</span>
            </button>
          )}

          {/* Pin / Unpin */}
          <button
            type="button"
            // CHANGES
            onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
            onClick={() => {
              handleTogglePin(contextMenu.message);
              setContextMenu(null);
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
          >
            {contextMenu.message.isPinned ? (
              <>
                <PinOff className="w-3.5 h-3.5 text-amber-500" />
                <span>Unpin</span>
              </>
            ) : (
              <>
                <Pin className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400 rotate-45" />
                <span>Pin</span>
              </>
            )}
          </button>

          {/* // CHANGES */}
          {/* Delete options (if not already deleted) */}
          {/* // CHANGES */}
          {!contextMenu.message.isDeleted && (
            // CHANGES
            <button
              // CHANGES
              ref={deleteTriggerRef}
              // CHANGES
              type="button"
              // CHANGES
              onClick={(e) => {
                // CHANGES
                e.stopPropagation();
                // CHANGES
                setIsDeleteSubmenuOpen((prev) => !prev);
              // CHANGES
              }}
              // CHANGES
              onMouseEnter={() => setIsDeleteSubmenuOpen(true)}
              // CHANGES
              className={cn(
                // CHANGES
                'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg font-medium text-left transition-colors border-t border-slate-100 dark:border-slate-700/60 mt-0.5 pt-1.5 cursor-pointer',
                // CHANGES
                isDeleteSubmenuOpen
                  // CHANGES
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                  // CHANGES
                  : 'hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400'
              // CHANGES
              )}
            // CHANGES
            >
              {/* // CHANGES */}
              <div className="flex items-center gap-2">
                {/* // CHANGES */}
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                {/* // CHANGES */}
                <span>Delete</span>
              {/* // CHANGES */}
              </div>
              {/* // CHANGES */}
              <ChevronRight className={`w-3.5 h-3.5 text-rose-400 dark:text-rose-400 transition-transform ${isDeleteSubmenuOpen ? 'rotate-90 sm:rotate-0' : ''}`} />
            {/* // CHANGES */}
            </button>
          // CHANGES
          )}
        </div>
      )}

      {/* // CHANGES */}
      {/* Delete Submenu Secondary Popup */}
      {/* // CHANGES */}
      {contextMenu && !contextMenu.message.isDeleted && isDeleteSubmenuOpen && (
        // CHANGES
        <div
          // CHANGES
          ref={deleteSubmenuRef}
          // CHANGES
          style={{ top: `${deleteSubmenuPos.top}px`, left: `${deleteSubmenuPos.left}px` }}
          // CHANGES
          className="fixed z-60 min-w-[160px] max-w-[210px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/80 p-1 flex flex-col gap-0.5 text-xs animate-scale-in select-none"
        // CHANGES
        >
          {/* // CHANGES */}
          {/* Delete for me */}
          {/* // CHANGES */}
          <button
            // CHANGES
            type="button"
            // CHANGES
            onClick={() => {
              // CHANGES
              const targetMsg = contextMenu.message;
              // CHANGES
              setContextMenu(null);
              // CHANGES
              setIsDeleteSubmenuOpen(false);
              // CHANGES
              handleDeleteMessage(targetMsg.id, 'for_me');
            // CHANGES
            }}
            // CHANGES
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium text-left transition-colors cursor-pointer"
          // CHANGES
          >
            {/* // CHANGES */}
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            {/* // CHANGES */}
            <span>Delete for me</span>
          {/* // CHANGES */}
          </button>

          {/* // CHANGES */}
          {/* Delete for everyone (only when sent by current user) */}
          {/* // CHANGES */}
          {Boolean(contextMenu.isCurrentUser) && (
            // CHANGES
            <button
              // CHANGES
              type="button"
              // CHANGES
              onClick={() => {
                // CHANGES
                setPendingDeleteMessage(contextMenu.message);
                // CHANGES
                setIsConfirmDeleteMessageOpen(true);
                // CHANGES
                setContextMenu(null);
                // CHANGES
                setIsDeleteSubmenuOpen(false);
              // CHANGES
              }}
              // CHANGES
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium text-left transition-colors cursor-pointer"
            // CHANGES
            >
              {/* // CHANGES */}
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              {/* // CHANGES */}
              <span>Delete for everyone</span>
            {/* // CHANGES */}
            </button>
          // CHANGES
          )}
        {/* // CHANGES */}
        </div>
      // CHANGES
      )}

      {/* Forward Message Modal */}
      {isForwardModalOpen && (
        <ForwardMessageModal
          isOpen={isForwardModalOpen}
          onClose={() => {
            setIsForwardModalOpen(false);
            setMessageToForward(null);
          }}
          message={messageToForward}
          conversations={sortedConversations}
          currentUserId={currentUserId}
          onForwardSuccess={handleForwardSuccess}
        />
      )}

      {/* Toast Feedback */}
      {feedbackToast && (
        <div className="fixed bottom-12 right-6 px-3.5 py-1.5 bg-slate-900/90 text-white text-xs font-medium rounded-full shadow-lg z-50 pointer-events-none animate-fade-in flex items-center gap-1.5 backdrop-blur-xs border border-white/10">
          <Check className="w-3.5 h-3.5 text-primary-400" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* Complete Unicode Emoji Picker Modal */}
      <EmojiPickerModal
        isOpen={emojiPickerState.isOpen}
        onClose={() => setEmojiPickerState((prev) => ({ ...prev, isOpen: false }))}
        onSelectEmoji={(emoji) => {
          if (emojiPickerState.messageId) {
            handleToggleReactionInWidget(emojiPickerState.messageId, emoji);
          }
        }}
        selectedEmojis={emojiPickerState.selectedEmojis}
        anchorPosition={emojiPickerState.anchorPosition}
      />
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(widgetContent, document.body) : widgetContent;
};

export default CompactChatWidget;

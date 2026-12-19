import React, { useRef, useEffect, useLayoutEffect, useState, useMemo, useCallback } from 'react';
import {
  MoreVertical,
  MessageSquare,
  Plus,
  Users,
  Trash2,
  Reply,
  Copy,
  Edit3,
  Check,
  Paperclip,
  LogOut,
  Search,
  UserPlus,
  Star,
  StarOff,
  X,
  Eraser,
  Pin,
  PinOff,
  Forward,
  ArrowLeft,
  // CHANGES
  ChevronRight,
  // CHANGES
  AlertCircle,
  // CHANGES
  Info,
  
  
  
} from '@/icons/pageIcons';
const Phone = () => null, Video = () => null, Calendar = () => null, Pencil = Edit3; import Avatar from '../common/Avatar';
import AwayArrowIcon from '../common/AwayArrowIcon';
import ConfirmDialog from '../common/ConfirmDialog';
import MessageBubble from './MessageBubble';
import ChatDateSeparator from './ChatDateSeparator';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import ChatSearchPanel from './ChatSearchPanel';
import ForwardMessageModal from './ForwardMessageModal';
import EmojiPickerModal from './EmojiPickerModal';
import PinnedMessagesModal, { sortPinnedMessages } from './PinnedMessagesModal';
// CHANGES
import DuplicateFileModal from './DuplicateFileModal';
import messageService, {
  // CHANGES
  generateUniqueCopyFilename,
// CHANGES
} from '../../services/messageService';
import realtimeMessageService from '../../services/realtimeMessageService';
import { formatChatDateSeparator, shouldShowDateSeparator, getMessageDate } from '../../utils/formatDate';
import { getEmployeePresenceStatus } from '../../utils/employeeStatus';
import { isSameUserId } from '../../pages/messages/Messages';

export const ChatWindow = ({
  conversation,
  messages = [],
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onDeleteConversation,
  onToggleReaction,
  onPinMessage,
  onUnpinMessage,
  onForwardMessage,
  conversations = [],
  currentUserId = 'usr_01',
  currentUserName,
  currentUser,
  onOpenNewChat,
  onOpenCommunityInfo,
  onLeaveCommunity,
  onDeleteCommunity,
  onCloseChat,
  onClearChat,
  onToggleFavorite,
  isFavorite = false,
  onOpenGroupInfo,
  onExitGroup,
  onAddMember,
  onOpenEmployeeProfile,
  attendanceList = [],
  isUploading = false,
  uploadProgress = 0,
  // CHANGES
  onCancelUpload,
  // CHANGES
  onRetryUpload,
  // CHANGES
  uploadErrorToast,
  // CHANGES
  onDismissUploadErrorToast,
  onMarkAsRead,
  highlightMessageId,
  // CHANGES
  onNavigateToMessage,
  
  
  onOpenEditHistory,
  onLoadMoreMessages,
  loadingOlder = false,
  hasMoreOlder = true,
}) => {
  const messagesEndRef = useRef(null);
  const contextMenuRef = useRef(null);
  const headerMenuRef = useRef(null);

  // CHANGES
  const adminAliases = useMemo(() => ['admin', 'admin_01', 'super_admin', 'superadmin', '0'], []);
  // CHANGES
  const isCurrentUserAdmin = useMemo(() => {
    // CHANGES
    return (
      // CHANGES
      adminAliases.includes(String(currentUserId || '').toLowerCase()) ||
      // CHANGES
      String(currentUser?.role || '').toLowerCase().includes('admin')
    // CHANGES
    );
  // CHANGES
  }, [adminAliases, currentUserId, currentUser]);

  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);

  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isConfirmLeaveOpen, setIsConfirmLeaveOpen] = useState(false);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);
  const [isConfirmExitGroupOpen, setIsConfirmExitGroupOpen] = useState(false);
  /*
  useEffect(() => {
    if (!isMeetingDropdownOpen) return;
    const handleClickOutside = (e) => {
      if (meetingDropdownRef.current && !meetingDropdownRef.current.contains(e.target)) {
        setIsMeetingDropdownOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setIsMeetingDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []); */

// CHANGES
  // Real-time typing status state: [{ userId, userName }]
// CHANGES
  const [typingUsers, setTypingUsers] = useState([]);
// CHANGES
  const safetyTimersRef = useRef({});
// CHANGES
  const lastProcessedMessageIdRef = useRef(null);

  // Chat Search & Message Highlight state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [highlightedMessageId, setHighlightedMessageId] = useState(null);
  const highlightTimerRef = useRef(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState(null); // { message, isCurrentUser, x, y }
  // CHANGES
  const [isDeleteSubmenuOpen, setIsDeleteSubmenuOpen] = useState(false);
  // CHANGES
  const [deleteSubmenuPos, setDeleteSubmenuPos] = useState({ top: 0, left: 0 });
  // CHANGES
  const deleteTriggerRef = useRef(null);
  // CHANGES
  const deleteSubmenuRef = useRef(null);
  const [copyToast, setCopyToast] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState(null);
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);
  const [messageToForward, setMessageToForward] = useState(null);
  const [isConfirmDeleteMessageOpen, setIsConfirmDeleteMessageOpen] = useState(false);
  const [pendingDeleteMessage, setPendingDeleteMessage] = useState(null);
  const [pendingDeleteType, setPendingDeleteType] = useState('for_everyone');
  const [isDeletingMessage, setIsDeletingMessage] = useState(false);
  const [deleteMessageError, setDeleteMessageError] = useState(null);
  const [isPinnedModalOpen, setIsPinnedModalOpen] = useState(false);
  const [serverPinnedMessages, setServerPinnedMessages] = useState([]);
  // CHANGES
  const [duplicateModalState, setDuplicateModalState] = useState({
    // CHANGES
    isOpen: false,
    // CHANGES
    pendingPayload: null,
    // CHANGES
    existingFile: null,
    // CHANGES
    suggestedCopyName: '',
  // CHANGES
  });
  // CHANGES
  const [partnerStatusMessage, setPartnerStatusMessage] = useState(null);
  // CHANGES
  const [isStatusBannerDismissed, setIsStatusBannerDismissed] = useState(false);

  // Fetch pinned messages for this conversation to ensure full history of pins is loaded
  useEffect(() => {
    if (!conversation?.id) {
      setServerPinnedMessages([]);
      return;
    }
    let isMounted = true;
    messageService
      .getPinnedMessages(conversation.id, currentUserId)
      .then((serverList) => {
        if (isMounted && Array.isArray(serverList)) {
          setServerPinnedMessages(serverList.filter((m) => m && !m.isDeleted));
        }
      })
      .catch((err) => {
        console.error('Failed to load pinned messages for conversation:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [conversation?.id, currentUserId]);

  // Complete Unicode Emoji Picker Modal State
  const [emojiPickerState, setEmojiPickerState] = useState({
    isOpen: false,
    messageId: null,
    anchorPosition: null,
    selectedEmojis: [],
  });

  const handleOpenEmojiPicker = (messageId, anchorPosition, selectedEmojis = []) => {
    setEmojiPickerState({
      isOpen: true,
      messageId,
      anchorPosition,
      selectedEmojis,
    });
  };

  const handleSelectEmojiFromPicker = (emoji) => {
    if (emojiPickerState.messageId && onToggleReaction) {
      onToggleReaction(emojiPickerState.messageId, emoji);
    }
  };

  const sortedPinnedMessages = useMemo(() => {
    const localPinned = (messages || []).filter((m) => m && m.isPinned && !m.isDeleted);
    const map = new Map();
    localPinned.forEach((m) => map.set(m.id, m));
    serverPinnedMessages.forEach((m) => {
      const local = (messages || []).find((lm) => lm.id === m.id);
      if (local) {
        if (local.isPinned && !local.isDeleted) {
          map.set(m.id, { ...m, ...local });
        } else {
          map.delete(m.id);
        }
      } else {
        map.set(m.id, m);
      }
    });
    return sortPinnedMessages(Array.from(map.values()));
  }, [messages, serverPinnedMessages]);

  const latestPinnedMessage = sortedPinnedMessages[0] || null;
  const pinnedMessages = sortedPinnedMessages;

  const sortedMessages = useMemo(() => {
    if (!Array.isArray(messages) || messages.length === 0) return [];

    const validMessages = messages.filter((m) => m && typeof m === 'object' && m.id != null);
    if (validMessages.length === 0) return [];

    const seenServerIds = new Set();
    const seenClientMsgIds = new Set();

    // Pass 1: Collect all confirmed server IDs and their clientMessageIds
    for (const msg of validMessages) {
      const isOptimistic = Boolean(msg.isOptimistic || (typeof msg.id === 'string' && (msg.id.startsWith('cmsg_') || msg.id.startsWith('temp_'))));
      const cmsg = msg.clientMessageId || msg.client_message_id;
      if (!isOptimistic) {
        if (msg.id != null) seenServerIds.add(String(msg.id));
        const cmsg = msg.clientMessageId || msg.client_message_id;
        if (cmsg) seenClientMsgIds.add(String(cmsg));
      }
    }

    // Pass 2: Filter and deduplicate
    const deduped = [];
    const addedIds = new Set();
    const addedClientMsgIds = new Set();
    const addedCallCardKeys = new Set();

    for (const msg of validMessages) {
      const isOptimistic = Boolean(msg.isOptimistic || (typeof msg.id === 'string' && (msg.id.startsWith('cmsg_') || msg.id.startsWith('temp_'))));
      const cmsg = msg.clientMessageId || msg.client_message_id;

      // If optimistic message, skip if confirmed message already exists with this clientMessageId or id
      if (isOptimistic) {
        if (msg.clientMessageId && seenClientMsgIds.has(String(msg.clientMessageId))) {
          continue;
        }
        if (msg.id != null && seenServerIds.has(String(msg.id))) {
          continue;
        }
        const optKey = `opt_${msg.clientMessageId || msg.id}`;
        if (addedIds.has(optKey)) continue;
        addedIds.add(optKey);
      } else {
        // Confirmed server message: deduplicate by server ID
        const key = String(msg.id);
        if (addedIds.has(key)) continue;
        if (cmsg) {
          if (addedClientMsgIds.has(String(cmsg))) continue;
          addedClientMsgIds.add(String(cmsg));
        }
        addedIds.add(key);
      }

      // Deduplicate call/conference/meeting cards: exactly 1 card per call_id
      const isCallOrMeeting =
        msg.attachmentType === 'call' ||
        msg.messageType === 'call' ||
        msg.message_type === 'call' ||
        msg.attachment_type === 'call';
      const callId = msg.metadata?.call_id || msg.metadata?.callId || msg.call_id || msg.callId;
      if (isCallOrMeeting && callId) {
        const callKey = `call_card_${callId}`;
        const existingIdx = deduped.findIndex((m) => {
          const mCallId = m.metadata?.call_id || m.metadata?.callId || m.call_id || m.callId;
          return mCallId && String(mCallId) === String(callId);
        });
        if (existingIdx !== -1) {
          const existingMsg = deduped[existingIdx];
          const isCurrentEnded = ['ended', 'missed', 'declined', 'rejected', 'cancelled', 'busy'].includes(String(msg.metadata?.status || '').toLowerCase());
          const isExistingEnded = ['ended', 'missed', 'declined', 'rejected', 'cancelled', 'busy'].includes(String(existingMsg.metadata?.status || '').toLowerCase());
          if (isCurrentEnded || !isExistingEnded) {
            deduped[existingIdx] = msg;
          }
          continue;
        }
        addedCallCardKeys.add(callKey);
      }

      deduped.push(msg);
    }

    return deduped.sort((a, b) => {
      const timeA = getMessageDate(a)?.getTime() || 0;
      const timeB = getMessageDate(b)?.getTime() || 0;
      return timeA - timeB;
    });
  }, [messages]);

  const INITIAL_VISIBLE_COUNT = 60;
  const [visibleMessageCount, setVisibleMessageCount] = useState(INITIAL_VISIBLE_COUNT);

  useEffect(() => {
    setVisibleMessageCount(INITIAL_VISIBLE_COUNT);
  }, [conversation?.id]);

  const visibleMessages = useMemo(() => {
    if (sortedMessages.length <= visibleMessageCount) return sortedMessages;
    return sortedMessages.slice(-visibleMessageCount);
  }, [sortedMessages, visibleMessageCount]);

  // #livekit - Fast, memoized check for whether a given sender ID belongs to current user
  const isSenderMe = useCallback((senderId) => {
    if (!senderId) return false;
    const sid = String(senderId).trim().toLowerCase();
    const cid = String(currentUserId || '').trim().toLowerCase();
    const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator'];
    const isCurrAdmin = adminAliases.includes(cid) || String(currentUser?.role || '').toLowerCase().includes('admin');
    if (isCurrAdmin) {
      return adminAliases.includes(sid) || sid.includes('admin');
    }
    if (sid === cid) return true;
    const myEmpId = String(currentUser?.employee_id || currentUser?.employeeId || currentUser?.empId || currentUser?.id || '').trim().toLowerCase();
    if (myEmpId && sid === myEmpId) return true;
    return isSameUserId(sid, currentUserId) || (myEmpId ? isSameUserId(sid, myEmpId) : false);
  }, [currentUserId, currentUser]);

  const handleTogglePin = async (msg) => {
    if (!msg) return;
    const isCurrentlyPinned = Boolean(msg.isPinned);
    try {
      if (isCurrentlyPinned) {
        setServerPinnedMessages((prev) => prev.filter((m) => m && m.id !== msg.id));
        if (onUnpinMessage) {
          await onUnpinMessage(msg.id);
        } else {
          await messageService.unpinMessage(msg.id, currentUserId);
        }
        setFeedbackToast('Message unpinned');
      } else {
        setServerPinnedMessages((prev) => [{ ...msg, isPinned: true }, ...prev.filter((m) => m && m.id !== msg.id)]);
        if (onPinMessage) {
          await onPinMessage(msg.id);
        } else {
          await messageService.pinMessage(msg.id, currentUserId);
        }
        setFeedbackToast('Message pinned');
      }
      setTimeout(() => setFeedbackToast(null), 2000);
    } catch (err) {
      console.error('Failed to toggle pin on message:', err);
      setFeedbackToast(err?.response?.data?.detail || 'Failed to update pin state');
      setTimeout(() => setFeedbackToast(null), 2500);
    }
  };

  const handleForwardSubmit = async (messageId, targetConversationIds) => {
    try {
      if (onForwardMessage) {
        await onForwardMessage(messageId, targetConversationIds);
      } else {
        await messageService.forwardMessage(messageId, {
          senderId: currentUserId,
          senderName: currentUserName,
          targetConversationIds,
        });
      }
      setFeedbackToast(`Forwarded to ${targetConversationIds.length} chat${targetConversationIds.length > 1 ? 's' : ''}`);
      setTimeout(() => setFeedbackToast(null), 2000);
    } catch (err) {
      console.error('Failed to forward message:', err);
      throw err;
    }
  };

  // Drag and drop states
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [droppedFile, setDroppedFile] = useState(null);
  const dragCounter = useRef(0);

  // Prevent browser from opening dragged files when dropped anywhere in window
  useEffect(() => {
    const preventWindowFileDrop = (e) => {
      if (Array.from(e.dataTransfer?.types || []).includes('Files')) {
        e.preventDefault();
      }
    };
    window.addEventListener('dragover', preventWindowFileDrop);
    window.addEventListener('drop', preventWindowFileDrop);
    return () => {
      window.removeEventListener('dragover', preventWindowFileDrop);
      window.removeEventListener('drop', preventWindowFileDrop);
    };
  }, []);

  // Auto-scroll to latest message or typing indicator
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  // Connect to realtime service if currentUserId is set
  useEffect(() => {
    if (currentUserId) {
      realtimeMessageService.connect(currentUserId);
    }
  }, [currentUserId]);

// CHANGES
  // Subscribe to real-time typing events
// CHANGES
  useEffect(() => {
// CHANGES
    if (!conversation?.id) return;

// CHANGES
    const handleTypingStart = (data) => {
// CHANGES
      if (String(data?.conversation_id) !== String(conversation.id)) return;

// CHANGES
      const normSender = String(data?.sender_id || '').toLowerCase().trim();
// CHANGES
      const normCurrent = String(currentUserId || '').toLowerCase().trim();
// CHANGES
      if (!normSender || normSender === normCurrent) return;

// CHANGES
      const senderId = data.sender_id;
// CHANGES
      const senderName = data.sender_name || 'Someone';
// CHANGES
      const timerKey = normSender;

// CHANGES
      // Reset safety timer (4.0s) for this user to auto-clear on unexpected disconnect
// CHANGES
      if (safetyTimersRef.current[timerKey]) {
// CHANGES
        clearTimeout(safetyTimersRef.current[timerKey]);
// CHANGES
      }
// CHANGES
      safetyTimersRef.current[timerKey] = setTimeout(() => {
// CHANGES
        delete safetyTimersRef.current[timerKey];
// CHANGES
        setTypingUsers((prev) => prev.filter((u) => String(u.userId).toLowerCase().trim() !== timerKey));
// CHANGES
      }, 4000);

// CHANGES
      // Add to or refresh in typingUsers state
// CHANGES
      setTypingUsers((prev) => {
// CHANGES
        const exists = prev.some((u) => String(u.userId).toLowerCase().trim() === timerKey);
// CHANGES
        if (exists) {
// CHANGES
          return prev.map((u) =>
// CHANGES
            String(u.userId).toLowerCase().trim() === timerKey ? { ...u, userName: senderName } : u
// CHANGES
          );
// CHANGES
        }
// CHANGES
        return [...prev, { userId: senderId, userName: senderName }];
// CHANGES
      });
// CHANGES
    };

// CHANGES
    const handleTypingStop = (data) => {
// CHANGES
      if (String(data?.conversation_id) !== String(conversation.id)) return;
// CHANGES
      const normSender = String(data?.sender_id || '').toLowerCase().trim();
// CHANGES
      if (!normSender) return;

// CHANGES
      if (safetyTimersRef.current[normSender]) {
// CHANGES
        clearTimeout(safetyTimersRef.current[normSender]);
// CHANGES
        delete safetyTimersRef.current[normSender];
// CHANGES
      }

// CHANGES
      setTypingUsers((prev) => prev.filter((u) => String(u.userId).toLowerCase().trim() !== normSender));
// CHANGES
    };

// CHANGES
    const handleConnStatus = (status) => {
// CHANGES
      if (!status?.connected) {
// CHANGES
        Object.values(safetyTimersRef.current).forEach(clearTimeout);
// CHANGES
        safetyTimersRef.current = {};
// CHANGES
        setTypingUsers([]);
// CHANGES
      }
// CHANGES
    };

// CHANGES
    const unsubStart = realtimeMessageService.on('typing_start', handleTypingStart);
// CHANGES
    const unsubStop = realtimeMessageService.on('typing_stop', handleTypingStop);
// CHANGES
    const unsubConn = realtimeMessageService.on('connection_status', handleConnStatus);

// CHANGES
    return () => {
// CHANGES
      unsubStart();
// CHANGES
      unsubStop();
// CHANGES
      unsubConn();
// CHANGES
    };
// CHANGES
  }, [conversation?.id, currentUserId]);

  // Reset reply/edit/context/drag/search state when conversation switches
  useEffect(() => {
    setReplyingTo(null);
    setEditingMessage(null);
    setIsHeaderMenuOpen(false);
    setContextMenu(null);
    setIsDraggingOver(false);
    setDroppedFile(null);
    dragCounter.current = 0;
    setIsSearchOpen(false);
    setHighlightedMessageId(null);
    setIsPinnedModalOpen(false);
    // CHANGES
    setDuplicateModalState({ isOpen: false, pendingPayload: null, existingFile: null, suggestedCopyName: '' });
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }

// CHANGES
    // Immediately clear all typing indicators and safety timers on conversation switch
// CHANGES
    Object.values(safetyTimersRef.current).forEach(clearTimeout);
// CHANGES
    safetyTimersRef.current = {};
// CHANGES
    setTypingUsers([]);
// CHANGES
    lastProcessedMessageIdRef.current = null;
  }, [conversation?.id]);

  // Cleanup highlight timer on unmount
  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // CHANGES
  // Jump to specific message from search results or pinned messages with temporary pulsing highlight
  // CHANGES
  // CHANGES
  const handleJumpToMessage = (msgId, targetConvId) => {
    // CHANGES
    if (!msgId) return;
    // CHANGES
    const isSameConv = (a, b) => {
      // CHANGES
      if (!a || !b) return false;
      // CHANGES
      const sa = String(a).trim();
      // CHANGES
      const sb = String(b).trim();
      // CHANGES
      if (sa === sb) return true;
      // CHANGES
      if (sa.startsWith('dm_') && sb.startsWith('dm_')) {
        // CHANGES
        return sa.slice(3).split('_').sort().join('_') === sb.slice(3).split('_').sort().join('_');
      // CHANGES
      }
      // CHANGES
      if (sa.startsWith('conv_dm_') && sb.startsWith('conv_dm_')) {
        // CHANGES
        return sa.slice(8).split('_').sort().join('_') === sb.slice(8).split('_').sort().join('_');
      // CHANGES
      }
      // CHANGES
      if ((sa.startsWith('comm_') && sb.startsWith('conv_comm_')) ||
          (sa.startsWith('conv_comm_') && sb.startsWith('comm_'))) {
        // CHANGES
        return sa.replace(/^conv_/, '') === sb.replace(/^conv_/, '');
      // CHANGES
      }
      // CHANGES
      return false;
    // CHANGES
    };
    // CHANGES
    if (targetConvId && conversation?.id && !isSameConv(targetConvId, conversation.id)) {
      // CHANGES
      if (onNavigateToMessage) {
        // CHANGES
        onNavigateToMessage(msgId, targetConvId);
        // CHANGES
        return;
      // CHANGES
      }
    // CHANGES
    }
    setHighlightedMessageId(msgId);
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedMessageId(null);
    }, 3000);

    const tryScroll = (attemptsLeft) => {
      const el = document.getElementById(`msg-${msgId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (attemptsLeft > 0) {
        setTimeout(() => tryScroll(attemptsLeft - 1), 100);
      }
    };
    // CHANGES
    setTimeout(() => tryScroll(25), 60);
  };

  // Sync external jump to message (e.g. from global search file click)
  useEffect(() => {
    if (highlightMessageId) {
      handleJumpToMessage(highlightMessageId);
    }
  }, [highlightMessageId, conversation?.id]);

  // Keyboard shortcut: Ctrl+F / Cmd+F to toggle chat search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (conversation?.id) {
          e.preventDefault();
          setIsSearchOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [conversation?.id]);

// CHANGES
  // When a genuinely NEW message arrives, clear that sender's typing indicator
// CHANGES
  useEffect(() => {
// CHANGES
    if (!messages || messages.length === 0) return;
// CHANGES
    const lastMsg = messages[messages.length - 1];
// CHANGES
    if (!lastMsg || !lastMsg.id) return;

// CHANGES
    if (lastProcessedMessageIdRef.current === lastMsg.id) {
// CHANGES
      return;
// CHANGES
    }
// CHANGES
    const isInitialMount = lastProcessedMessageIdRef.current === null;
// CHANGES
    lastProcessedMessageIdRef.current = lastMsg.id;
// CHANGES
    if (isInitialMount) {
// CHANGES
      return;
// CHANGES
    }

// CHANGES
    const lastSenderId = String(lastMsg.senderId || '').toLowerCase().trim();
// CHANGES
    if (lastSenderId) {
// CHANGES
      if (safetyTimersRef.current[lastSenderId]) {
// CHANGES
        clearTimeout(safetyTimersRef.current[lastSenderId]);
// CHANGES
        delete safetyTimersRef.current[lastSenderId];
// CHANGES
      }
// CHANGES
      setTypingUsers((prev) =>
// CHANGES
        prev.filter((t) => String(t.userId).toLowerCase().trim() !== lastSenderId)
// CHANGES
      );
// CHANGES
    }
// CHANGES
  }, [messages]);

// CHANGES
  // Automatically mark incoming messages as read when viewing this active conversation
// CHANGES
  useEffect(() => {
// CHANGES
    if (!conversation?.id || !onMarkAsRead) return;
// CHANGES
    const hasUnreadIncoming = messages.some((m) => {
// CHANGES
      if (!m || m.isOptimistic) return false;
// CHANGES
      const sId = String(m.senderId || '').toLowerCase();
// CHANGES
      const cId = String(currentUserId || '').toLowerCase();
// CHANGES
      return !isSameUserId(sId, cId) && !m.isRead && m.status !== 'seen' && m.status !== 'read';
// CHANGES
    });
// CHANGES
    const hasUnreadCount = Number(conversation.unread) > 0;

// CHANGES
    if (hasUnreadIncoming || hasUnreadCount) {
// CHANGES
      onMarkAsRead(conversation.id);
// CHANGES
    }
// CHANGES
  }, [conversation?.id, conversation?.unread, messages, currentUserId, onMarkAsRead]);

// CHANGES
  // Immediate mark-as-read on user click of any message
// CHANGES
  const handleMessageClick = () => {
// CHANGES
    if (onMarkAsRead && conversation?.id && Number(conversation.unread) > 0) {
// CHANGES
      onMarkAsRead(conversation.id);
// CHANGES
    }
// CHANGES
  };

// CHANGES
  const handleUserTypingStart = () => {
// CHANGES
    if (onMarkAsRead && conversation?.id && Number(conversation.unread) > 0) {
// CHANGES
      onMarkAsRead(conversation.id);
// CHANGES
    }
// CHANGES
    if (!conversation?.id || conversation.isDeactivated) return;

// CHANGES
    const isGroupChat = conversation.type === 'group' || String(conversation.id).startsWith('group_') || String(conversation.id).startsWith('conv_group_');
// CHANGES
    const isCommChat = conversation.type === 'community' || String(conversation.id).startsWith('comm_') || String(conversation.id).startsWith('conv_comm_');
// CHANGES
    const isDirectChat = !isGroupChat && !isCommChat && !conversation.is_self && conversation.type !== 'self';

// CHANGES
    const memberIds = (conversation.members || []).map((m) => {
// CHANGES
      if (typeof m === 'string') return m;
// CHANGES
      return m?.id || m?.employee_id || m?.user_id || null;
// CHANGES
    }).filter(Boolean);

// CHANGES
    let otherPid = conversation.otherParticipantId || conversation.other_participant_id || null;
// CHANGES
    if (!otherPid && isDirectChat) {
// CHANGES
      const other = (conversation.members || []).find((m) => {
// CHANGES
        const mid = typeof m === 'string' ? m : (m?.id || m?.employee_id || m?.user_id);
// CHANGES
        return mid && !isSameUserId(mid, currentUserId);
// CHANGES
      });
// CHANGES
      if (other) {
// CHANGES
        otherPid = typeof other === 'string' ? other : (other.id || other.employee_id || other.user_id);
// CHANGES
      }
// CHANGES
    }

// CHANGES
    realtimeMessageService.sendTypingStart({
// CHANGES
      conversationId: conversation.id,
// CHANGES
      recipientId: isDirectChat ? otherPid : null,
// CHANGES
      senderId: currentUserId,
// CHANGES
      senderName: currentUserName,
// CHANGES
      memberIds: !isDirectChat ? memberIds : [],
// CHANGES
    });
// CHANGES
  };

// CHANGES
  const handleUserTypingStop = () => {
// CHANGES
    if (!conversation?.id) return;

// CHANGES
    const isGroupChat = conversation.type === 'group' || String(conversation.id).startsWith('group_') || String(conversation.id).startsWith('conv_group_');
// CHANGES
    const isCommChat = conversation.type === 'community' || String(conversation.id).startsWith('comm_') || String(conversation.id).startsWith('conv_comm_');
// CHANGES
    const isDirectChat = !isGroupChat && !isCommChat && !conversation.is_self && conversation.type !== 'self';

// CHANGES
    const memberIds = (conversation.members || []).map((m) => {
// CHANGES
      if (typeof m === 'string') return m;
// CHANGES
      return m?.id || m?.employee_id || m?.user_id || null;
// CHANGES
    }).filter(Boolean);

// CHANGES
    let otherPid = conversation.otherParticipantId || conversation.other_participant_id || null;
// CHANGES
    if (!otherPid && isDirectChat) {
// CHANGES
      const other = (conversation.members || []).find((m) => {
// CHANGES
        const mid = typeof m === 'string' ? m : (m?.id || m?.employee_id || m?.user_id);
// CHANGES
        return mid && !isSameUserId(mid, currentUserId);
// CHANGES
      });
// CHANGES
      if (other) {
// CHANGES
        otherPid = typeof other === 'string' ? other : (other.id || other.employee_id || other.user_id);
// CHANGES
      }
// CHANGES
    }

// CHANGES
    realtimeMessageService.sendTypingStop({
// CHANGES
      conversationId: conversation.id,
// CHANGES
      recipientId: isDirectChat ? otherPid : null,
// CHANGES
      senderId: currentUserId,
// CHANGES
      senderName: currentUserName,
// CHANGES
      memberIds: !isDirectChat ? memberIds : [],
// CHANGES
    });
// CHANGES
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (conversation?.isDeactivated) return;
    const isFile = Array.from(e.dataTransfer?.types || []).includes('Files');
    if (!isFile) return;

    dragCounter.current += 1;
    if (dragCounter.current === 1) {
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (conversation?.isDeactivated) return;
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = Math.max(0, dragCounter.current - 1);
    if (dragCounter.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setIsDraggingOver(false);

    if (conversation?.isDeactivated) return;

    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      setDroppedFile({
        file: files[0],
        allCount: files.length,
        timestamp: Date.now(),
      });
    }
  };

  const handlePaste = (e) => {
    if (conversation?.isDeactivated) return;

    // If focused on an input/textarea inside ChatWindow (like MessageInput's textarea),
    // let MessageInput's own onPaste handle it directly.
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'INPUT')) {
      return;
    }

    const clipboardData = e.clipboardData;
    if (!clipboardData) return;

    let fileToAttach = null;
    let allFileCount = 0;

    if (clipboardData.files && clipboardData.files.length > 0) {
      allFileCount = clipboardData.files.length;
      fileToAttach = clipboardData.files[0];
    } else if (clipboardData.items) {
      for (let i = 0; i < clipboardData.items.length; i++) {
        if (clipboardData.items[i].kind === 'file') {
          const file = clipboardData.items[i].getAsFile();
          if (file) {
            allFileCount += 1;
            if (!fileToAttach) fileToAttach = file;
          }
        }
      }
    }

    if (fileToAttach) {
      e.preventDefault();
      setDroppedFile({
        file: fileToAttach,
        allCount: allFileCount,
        timestamp: Date.now(),
      });
    }
  };

  // Close header menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(e.target)) {
        setIsHeaderMenuOpen(false);
      }
    };
    if (isHeaderMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isHeaderMenuOpen]);

  // Close context menu on click outside or Escape
  useEffect(() => {
    // CHANGES
    const handleDown = (e) => {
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
      if (e.key === 'Escape') {
        setContextMenu(null);
        // CHANGES
        setIsDeleteSubmenuOpen(false);
      }
    };
    if (contextMenu) {
      document.addEventListener('mousedown', handleDown);
      document.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [contextMenu]);

  // Dynamically measure and reposition context menu to guarantee 0 viewport clipping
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

    // Check bottom viewport overflow
    if (rect.bottom > vh - margin) {
      newY = Math.max(margin, vh - rect.height - margin);
      needsUpdate = true;
    }
    // Check top viewport overflow
    if (rect.top < margin) {
      newY = margin;
      needsUpdate = true;
    }
    // Check right viewport overflow
    if (rect.right > vw - margin) {
      newX = Math.max(margin, vw - rect.width - margin);
      needsUpdate = true;
    }
    // Check left viewport overflow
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
  // Dynamically clamp and reposition delete submenu relative to Delete trigger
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
    const submenuWidth = subEl?.offsetWidth || 175;
    // CHANGES
    const isSender = Boolean(contextMenu?.isCurrentUser);
    // CHANGES
    const submenuHeight = subEl?.offsetHeight || (isSender ? 86 : 46);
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

  const handleReply = (message) => {
    setEditingMessage(null);
    setReplyingTo(message);
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
  };

  const handleStartEdit = (message) => {
    setReplyingTo(null);
    setEditingMessage(message);
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
  };

  const handleSaveEdit = async (newText) => {
    if (!editingMessage || !onEditMessage) return;
    await onEditMessage(editingMessage.id, newText);
    setEditingMessage(null);
  };

  // CHANGES
  const handleInputSendMessage = async (payload) => {
    // CHANGES
    const file = typeof payload === 'object' ? payload?.file : null;
    // CHANGES
    if (!file || !conversation?.id) {
      // CHANGES
      if (onSendMessage) {
        // CHANGES
        onSendMessage(payload);
      // CHANGES
      }
      // CHANGES
      return;
    // CHANGES
    }

    // CHANGES
    try {
      // CHANGES
      // Query server for duplicate file in the active conversation
      // CHANGES
      const duplicateRes = await messageService.checkDuplicateFile(conversation.id, file.name);
      // CHANGES
      if (duplicateRes?.is_duplicate && duplicateRes?.existing_file) {
        // CHANGES
        setDuplicateModalState({
          // CHANGES
          isOpen: true,
          // CHANGES
          pendingPayload: payload,
          // CHANGES
          existingFile: duplicateRes.existing_file,
          // CHANGES
          suggestedCopyName: duplicateRes.suggested_copy_name || `${file.name}(1)`,
        // CHANGES
        });
        // CHANGES
        return;
      // CHANGES
      }
    // CHANGES
    } catch (checkErr) {
      // CHANGES
      console.warn('Backend duplicate check failed, evaluating local messages:', checkErr);
    // CHANGES
    }

    // CHANGES
    // Local fallback check in case backend query failed or was unreachable
    // CHANGES
    const localMatch = (messages || []).find((m) => {
      // CHANGES
      if (!m || m.isDeleted) return false;
      // CHANGES
      const mName = m.attachmentName || m.attachment_name || m.file?.name;
      // CHANGES
      return mName && String(mName).trim().toLowerCase() === String(file.name).trim().toLowerCase();
    // CHANGES
    });

    // CHANGES
    if (localMatch) {
      // CHANGES
      const existingNames = (messages || [])
        // CHANGES
        .map((m) => m?.attachmentName || m?.attachment_name || m?.file?.name)
        // CHANGES
        .filter(Boolean);
      // CHANGES
      const copyName = generateUniqueCopyFilename(file.name, existingNames);
      // CHANGES
      setDuplicateModalState({
        // CHANGES
        isOpen: true,
        // CHANGES
        pendingPayload: payload,
        // CHANGES
        existingFile: {
          // CHANGES
          id: localMatch.file?.id || localMatch.id,
          // CHANGES
          message_id: localMatch.id,
          // CHANGES
          filename: file.name,
          // CHANGES
          file_size: localMatch.attachmentSize || localMatch.file?.size || file.size || 0,
          // CHANGES
          file_type: localMatch.attachmentType || localMatch.file?.type || file.type || '',
          // CHANGES
          attachment_url: localMatch.attachmentUrl || localMatch.attachment_url || localMatch.file?.url,
          // CHANGES
          created_at: localMatch.createdAt || localMatch.created_at,
          // CHANGES
          uploader_id: localMatch.senderId || localMatch.sender_id,
          // CHANGES
          uploader_name: localMatch.senderName || localMatch.sender_name,
        // CHANGES
        },
        // CHANGES
        suggestedCopyName: copyName,
      // CHANGES
      });
      // CHANGES
      return;
    // CHANGES
    }

    // CHANGES
    // Not a duplicate: send message immediately
    // CHANGES
    if (onSendMessage) {
      // CHANGES
      onSendMessage(payload);
    // CHANGES
    }
  // CHANGES
  };

  // CHANGES
  const handleConfirmUploadCopy = (copyFilename) => {
    // CHANGES
    const { pendingPayload } = duplicateModalState;
    // CHANGES
    setDuplicateModalState({
      // CHANGES
      isOpen: false,
      // CHANGES
      pendingPayload: null,
      // CHANGES
      existingFile: null,
      // CHANGES
      suggestedCopyName: '',
    // CHANGES
    });
    // CHANGES
    if (!pendingPayload?.file || !onSendMessage) return;

    // Construct a renamed File object with the unique copy filename
    // CHANGES
    const originalFile = pendingPayload.file;
    // CHANGES
    const finalFilename = copyFilename || `${originalFile.name}(1)`;
    // CHANGES
    const copyFile = new File([originalFile], finalFilename, {
      // CHANGES
      type: originalFile.type,
      // CHANGES
      lastModified: originalFile.lastModified || Date.now(),
    // CHANGES
    });

    // CHANGES
    onSendMessage({
      // CHANGES
      ...pendingPayload,
      // CHANGES
      file: copyFile,
    // CHANGES
    });
  // CHANGES
  };

  // CHANGES
  const handleConfirmShareExisting = () => {
    // CHANGES
    const { pendingPayload, existingFile } = duplicateModalState;
    // CHANGES
    setDuplicateModalState({
      // CHANGES
      isOpen: false,
      // CHANGES
      pendingPayload: null,
      // CHANGES
      existingFile: null,
      // CHANGES
      suggestedCopyName: '',
    // CHANGES
    });
    // CHANGES
    if (!existingFile || !onSendMessage) return;

    // Send existing attachment reference without uploading the binary again
    // CHANGES
    onSendMessage({
      // CHANGES
      text: pendingPayload?.text || '',
      // CHANGES
      replyToId: pendingPayload?.replyToId || null,
      // CHANGES
      file: null,
      // CHANGES
      attachmentUrl: existingFile.attachment_url,
      // CHANGES
      attachmentName: existingFile.filename,
      // CHANGES
      attachmentType: existingFile.file_type,
      // CHANGES
      attachmentSize: existingFile.file_size,
    // CHANGES
    });
  // CHANGES
  };

  // CHANGES
  const handleCloseDuplicateModal = () => {
    // CHANGES
    setDuplicateModalState({
      // CHANGES
      isOpen: false,
      // CHANGES
      pendingPayload: null,
      // CHANGES
      existingFile: null,
      // CHANGES
      suggestedCopyName: '',
    // CHANGES
    });
  // CHANGES
  };

  const handleConfirmDelete = async () => {
    if (!conversation) return;
    try {
      if (conversation.type === 'community' && onDeleteCommunity) {
        await onDeleteCommunity(conversation.communityId || conversation.id);
      } else if (onDeleteConversation) {
        await onDeleteConversation(conversation.id);
      }
    } catch (err) {
      console.error('Failed to delete conversation/community:', err);
    } finally {
      setIsConfirmDeleteOpen(false);
    }
  };

  const handleConfirmLeave = async () => {
    if (!conversation || !onLeaveCommunity) return;
    try {
      await onLeaveCommunity(conversation.communityId || conversation.id);
    } catch (err) {
      console.error('Failed to leave community:', err);
    } finally {
      setIsConfirmLeaveOpen(false);
    }
  };

  const handleConfirmClearChat = () => {
    if (!conversation) return;
    try {
      if (onClearChat) {
        onClearChat(conversation.id);
      }
    } catch (err) {
      console.error('Failed to clear chat:', err);
    } finally {
      setIsConfirmClearOpen(false);
    }
  };

  const handleConfirmExitGroup = async () => {
    if (!conversation) return;
    try {
      if (onExitGroup) {
        await onExitGroup(conversation.id);
      }
    } catch (err) {
      console.error('Failed to exit group:', err);
    } finally {
      setIsConfirmExitGroupOpen(false);
    }
  };

  // Open right-click / more-options context menu with dynamic viewport positioning
  const handleContextMenu = useCallback((e, message, isCurrentUser) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }

    const clickX = e?.clientX ?? (window.innerWidth / 2);
    const clickY = e?.clientY ?? (window.innerHeight / 2);

    const menuWidth = 180;
    // CHANGES
    const menuHeight = 320;
    const margin = 12;

    const vh = window.innerHeight;
    const vw = window.innerWidth;

    // Check vertical space: open upward if near bottom edge or composer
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

    // Check horizontal space: open leftward if near right edge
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
      message,
      isCurrentUser,
      x: targetX,
      y: targetY,
      openUpward: shouldOpenUpward,
    });
  }, []);

  const handleConfirmDeleteMessage = async () => {
    if (!pendingDeleteMessage || !onDeleteMessage) return;
    setIsDeletingMessage(true);
    setDeleteMessageError(null);
    try {
      await onDeleteMessage(pendingDeleteMessage.id, pendingDeleteType || 'for_everyone');
      setIsConfirmDeleteMessageOpen(false);
      setPendingDeleteMessage(null);
      setPendingDeleteType('for_everyone');
      setDeleteMessageError(null);
    } catch (err) {
      console.error('Failed to delete message:', err);
      const errMsg = err?.response?.data?.detail || err?.message || 'Failed to delete message. Please try again.';
      setDeleteMessageError(errMsg);
      setFeedbackToast(errMsg);
      setTimeout(() => setFeedbackToast(null), 3000);
    } finally {
      setIsDeletingMessage(false);
    }
  };

  const isSelf = Boolean(
    conversation?.is_self ||
    conversation?.type === 'self' ||
    String(conversation?.id || '').startsWith('self_')
  );
// CHANGES
  const isCommunity = !isSelf && (conversation?.type === 'community' || String(conversation?.id || '').startsWith('comm_'));
  // CHANGES
  const isGroup = !isSelf && !isCommunity && (conversation?.type === 'group' || String(conversation?.id || '').startsWith('group_'));
  // CHANGES
  const selfEmployeeName =
    // CHANGES
    currentUser?.name ||
    // CHANGES
    currentUser?.full_name ||
    // CHANGES
    currentUser?.first_name ||
    // CHANGES
    currentUser?.username ||
    // CHANGES
    currentUserName ||
    // CHANGES
    'You';
  // CHANGES
  const cleanSelfName = String(selfEmployeeName).replace(/\s*\(You\)$/i, '').trim();
  // CHANGES
  const selfDisplayName = cleanSelfName && cleanSelfName.toLowerCase() !== 'you' ? `${cleanSelfName} (You)` : 'You';
  const isAdmin = conversation?.isAdmin || conversation?.myRole === 'admin';

  const [groupDetailsMembers, setGroupDetailsMembers] = useState([]);

  useEffect(() => {
    let isMounted = true;
    if (isGroup && conversation?.id) {
      if (Array.isArray(conversation.members) && conversation.members.length > 0) {
        setGroupDetailsMembers(conversation.members);
      }
      messageService.getGroupDetails(conversation.id, currentUserId)
        .then((data) => {
          if (isMounted && data?.members && Array.isArray(data.members)) {
            setGroupDetailsMembers(data.members);
          }
        })
        .catch((err) => {
          console.warn('Could not fetch fresh group details for mentions:', err);
        });
    } else {
      setGroupDetailsMembers([]);
    }
    return () => {
      isMounted = false;
    };
  }, [conversation?.id, isGroup, currentUserId]);

  const activeGroupMembers = useMemo(() => {
    if (groupDetailsMembers && groupDetailsMembers.length > 0) {
      return groupDetailsMembers;
    }
    return conversation?.members || [];
  }, [groupDetailsMembers, conversation?.members]);

  // Compute 1-to-1 participant work status from attendance data
  const participantWorkStatus = useMemo(() => {
    if (isSelf || isCommunity || isGroup || !conversation) return null;
    return getEmployeePresenceStatus({
      conversation,
      attendanceList,
      currentUserId,
    });
  }, [isSelf, isCommunity, isGroup, conversation, currentUserId, attendanceList]);

  // CHANGES
  const isDirect = Boolean(conversation && !isSelf && !isCommunity && !isGroup);
  // CHANGES
  const partnerId = useMemo(() => {
    // CHANGES
    if (!isDirect || !conversation) return null;
    // CHANGES
    const otherMember = (conversation.members || []).find((m) => {
      // CHANGES
      const mid = String(m?.id || m?.employee_id || m?.user_id || (typeof m === 'string' ? m : '')).toLowerCase();
      // CHANGES
      return mid && mid !== String(currentUserId || '').toLowerCase();
    // CHANGES
    });
    // CHANGES
    let partnerIdFromConvId = null;
    // CHANGES
    if (conversation.id && String(conversation.id).startsWith('dm_')) {
      // CHANGES
      const parts = String(conversation.id).slice(3).split('_');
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
      conversation.other_participant_id ||
      // CHANGES
      conversation.otherParticipantId ||
      // CHANGES
      (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id || otherMember?.user_id) ||
      // CHANGES
      partnerIdFromConvId ||
      // CHANGES
      null
    // CHANGES
    );
  // CHANGES
  }, [isDirect, conversation, currentUserId]);

  // CHANGES
  useEffect(() => {
    // CHANGES
    setIsStatusBannerDismissed(false);
    // CHANGES
    if (!partnerId || !isDirect) {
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
  }, [partnerId, isDirect]);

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
    isDirect &&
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

  if (!conversation) {
    return (
      <div className="flex-1 hidden md:flex flex-col items-center justify-center p-8 text-center bg-slate-50/50 dark:bg-slate-900/50">
        <div className="max-w-sm flex flex-col items-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center shadow-sm">
            <MessageSquare className="w-7 h-7" />
          </div>
          <h3 className="text-base font-medium text-slate-800 dark:text-slate-200">
            No Conversation Selected
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Choose an existing conversation from the list, or start a new direct message or group with registered employees.
          </p>
          {onOpenNewChat && (
            <button
              type="button"
              onClick={() => onOpenNewChat('direct')}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-all shadow-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Start New Chat</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex-1 flex flex-row h-full overflow-hidden bg-[#F8FAFC] dark:bg-slate-900/60 relative ${!conversation ? 'hidden sm:flex' : 'flex'}`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPaste={handlePaste}
    >
      {/* Main Chat Column */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0 relative">
        {/* Drag & Drop Visual Highlight Overlay */}
      {isDraggingOver && !conversation?.isDeactivated && (
        <div className="absolute inset-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 animate-fade-in pointer-events-none">
          <div className="w-full h-full max-w-lg max-h-[85%] border-2 border-dashed border-[#3155D9] dark:border-blue-500 rounded-3xl bg-[#EEF4FF]/60 dark:bg-[#1e2d5a]/40 flex flex-col items-center justify-center text-center p-8 transition-all shadow-inner">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shadow-lg border border-[#D6E4FF] dark:border-slate-700 mb-4 animate-bounce">
              <Paperclip className="w-8 h-8 -rotate-45" />
            </div>
            <p className="text-lg sm:text-xl font-bold text-[#172033] dark:text-slate-100">
              Drop files here
            </p>
            <p className="text-xs sm:text-sm text-[#7A879D] dark:text-slate-400 font-medium mt-1">
              to send
            </p>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className={`p-2.5 sm:p-3.5 gap-2 border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shrink-0 relative ${isHeaderMenuOpen ? 'z-30' : 'z-20'} shadow-xs`}>
        <div className="flex items-center gap-2 min-w-0">
          {onCloseChat && (
            <button
              type="button"
              onClick={onCloseChat}
              style={{ borderRadius: '100%' }}
              className="md:hidden w-8 h-8 rounded-full border border-slate-200/90 dark:border-slate-700 bg-slate-100 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-all shadow-xs shrink-0 cursor-pointer"
              title="Back to chats"
              aria-label="Back to chats"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
            </button>
          )}
          <div
            className="flex items-center gap-3 min-w-0 cursor-pointer group/header hover:opacity-95 transition-opacity"
          onClick={() => {
            if (isSelf) return;
            if (isCommunity && onOpenCommunityInfo) {
              onOpenCommunityInfo(conversation);
            } else if (isGroup && onOpenGroupInfo) {
              onOpenGroupInfo(conversation);
            } else if (!isGroup && !isCommunity && onOpenEmployeeProfile) {
              const otherMember = conversation.members?.find((m) => {
                const mid = String(m?.id || m?.employee_id || (typeof m === 'string' ? m : '')).toLowerCase();
                return mid && mid !== String(currentUserId).toLowerCase();
              });
              let partnerIdFromConvId = null;
              if (conversation.id && String(conversation.id).startsWith('dm_')) {
                const parts = String(conversation.id).slice(3).split('_');
                const cUid = String(currentUserId || '').toLowerCase();
                const partner = parts.find((p) => p && p.toLowerCase() !== cUid);
                if (partner) partnerIdFromConvId = partner;
              }
              const otherPid =
                conversation.other_participant_id ||
                conversation.otherParticipantId ||
                (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id) ||
                partnerIdFromConvId;
              onOpenEmployeeProfile(otherPid, conversation);
            }
          }}
          title={
            // CHANGES
            isSelf
              // CHANGES
              ? `${selfDisplayName} (Personal notes)`
              : isGroup
              ? 'Click for Group Info'
              : isCommunity
              ? 'Click for Community Info'
              : 'Click for Contact Info'
          }
        >
          {isCommunity ? (
            conversation.avatar ? (
              <img
                src={conversation.avatar}
                alt={conversation.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500/40 shadow-xs shrink-0 group-hover/header:scale-105 transition-transform"
              />
            ) : (
              <div
                className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border-2 border-emerald-500/40 shrink-0 shadow-xs group-hover/header:scale-105 transition-transform"
              >
                <Users className="w-5 h-5" />
              </div>
            )
          ) : isGroup ? (
            <div className="w-10 h-10 rounded-full bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 text-[#3155D9] dark:text-blue-400 flex items-center justify-center border border-[#D6E4FF] dark:border-[#2b417c] shrink-0 shadow-xs group-hover/header:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          ) : (
            <Avatar
              src={isSelf ? (currentUser?.avatar || conversation.avatar) : conversation.avatar}
              // CHANGES
              name={isSelf ? (cleanSelfName || 'You') : conversation.name}
              size="md"
              status={
                isSelf
                  ? null
                  : conversation.isDeactivated
                  ? 'offline'
                  : participantWorkStatus
                  ? participantWorkStatus.avatarStatus
                  : conversation.online
                  ? 'online'
                  : 'offline'
              }
              className="group-hover/header:scale-105 transition-transform"
            />
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {/* // CHANGES */}
              <h4
                className="text-sm font-medium text-[#172033] dark:text-slate-100 truncate group-hover/header:text-[#3155D9] dark:group-hover/header:text-blue-400 transition-colors"
              >
                {/* // CHANGES */}
                {isSelf ? selfDisplayName : conversation.name}
              {/* // CHANGES */}
              </h4>
              {/* // CHANGES */}
              {isSelf ? null : isCommunity ? (
                <span className="px-1.5 py-0.2 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 text-[9px] font-bold border border-emerald-200 dark:border-emerald-800 shrink-0">
                  Community
                </span>
              ) : isGroup ? (
                <span className="px-1.5 py-0.2 rounded bg-[#EEF4FF] text-[#3155D9] dark:bg-[#1e2d5a]/80 dark:text-blue-400 text-[9px] font-semibold border border-[#D6E4FF] dark:border-[#2b417c]">
                  Group
                </span>
              ) : null}
            </div>

            <div className="text-[11px] truncate mt-0.5">
              {isSelf ? (
                <span className="text-slate-500 dark:text-slate-400 font-normal">
                  Message yourself • Personal notes & messages
                </span>
// CHANGES
              ) : isCommunity ? (
// CHANGES
                typingUsers.length > 0 ? (
// CHANGES
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium animate-fade-in">
                    {/* // CHANGES */}
                    {typingUsers.length === 1
                      ? `${typingUsers[0].userName} is typing...`
                      : typingUsers.length === 2
                      ? `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing...`
                      : `${typingUsers[0].userName} and ${typingUsers.length - 1} others are typing...`}
                    {/* // CHANGES */}
                  </span>
// CHANGES
                ) : (
                  <span
                    className="text-slate-500 dark:text-slate-400 group-hover/header:text-emerald-600 transition-colors"
                  >
                    {conversation.role || `${conversation.members?.length || 0} members`} • Click for details
                  </span>
                )
// CHANGES
              ) : isGroup ? (
// CHANGES
                typingUsers.length > 0 ? (
// CHANGES
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium animate-fade-in">
                    {/* // CHANGES */}
                    {typingUsers.length === 1
                      ? `${typingUsers[0].userName} is typing...`
                      : typingUsers.length === 2
                      ? `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing...`
                      : `${typingUsers[0].userName} and ${typingUsers.length - 1} others are typing...`}
                    {/* // CHANGES */}
                  </span>
// CHANGES
                ) : (
                  <span className="text-[#7A879D] dark:text-slate-400 group-hover/header:text-slate-600 dark:group-hover/header:text-slate-300 transition-colors">
                    {conversation.members?.map((m) => m.name).join(', ') || conversation.role}
                  </span>
                )
              ) : conversation.isDeactivated ? (
                <span className="text-rose-500 font-medium">Deactivated Account</span>
              ) : typingUsers.length > 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium animate-fade-in">
                  typing...
                </span>
              // CHANGES
              ) : participantWorkStatus ? (
                // CHANGES
                participantWorkStatus.type === 'away' ? (
                  // CHANGES
                  <span className="text-[#D99B00] dark:text-amber-400 font-medium">
                    {/* // CHANGES */}
                    Away
                  {/* // CHANGES */}
                  </span>
                // CHANGES
                ) : participantWorkStatus.type === 'checked_in' ? (
                  // CHANGES
                  <span className="text-[#10B981] font-medium">
                    {/* // CHANGES */}
                    Available
                  {/* // CHANGES */}
                  </span>
                // CHANGES
                ) : participantWorkStatus.type === 'checked_out' || participantWorkStatus.type === 'not_checked_in' ? (
                  // CHANGES
                  <span className="text-[#546782] font-medium" style={{ color: '#546782' }}>
                    {/* // CHANGES */}
                    Out of office
                  {/* // CHANGES */}
                  </span>
                // CHANGES
                ) : participantWorkStatus.type === 'online' ? (
                  // CHANGES
                  <span className="text-[#10B981] font-medium">
                    {/* // CHANGES */}
                    Online
                  {/* // CHANGES */}
                  </span>
                // CHANGES
                ) : participantWorkStatus.type === 'offline' ? (
                  // CHANGES
                  <span className="text-slate-400 font-medium">
                    {/* // CHANGES */}
                    Offline
                  {/* // CHANGES */}
                  </span>
                // CHANGES
                ) : (
                  // CHANGES
                  <span className="text-[#546782] font-medium" style={{ color: '#546782' }}>
                    {/* // CHANGES */}
                    Out of office
                  {/* // CHANGES */}
                  </span>
                // CHANGES
                )
              // CHANGES
              ) : conversation.online ? (
                // CHANGES
                <span className="text-[#10B981] font-medium">
                  {/* // CHANGES */}
                  Online
                {/* // CHANGES */}
                </span>
              // CHANGES
              ) : (
                // CHANGES
                <span className="text-slate-400 font-medium">
                  {/* // CHANGES */}
                  Offline
                {/* // CHANGES */}
                </span>
              // CHANGES
              )}
            </div>
          </div>
        </div>
      </div>

        <div className="flex items-center gap-1 text-slate-400 relative">
          {/* Search Button */}
          <button
            type="button"
            onClick={() => setIsSearchOpen((prev) => !prev)}
            className={`p-2 rounded-xl transition-colors ${
              isSearchOpen
                ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 text-slate-400'
            }`}
            title="Search messages and files (Ctrl+F)"
            aria-label="Search messages and files"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Three-dot options menu */}
          <div ref={headerMenuRef} className={`relative ${isHeaderMenuOpen ? 'z-50' : ''}`}>
            <button
              type="button"
              onClick={() => setIsHeaderMenuOpen((prev) => !prev)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              title="More options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isHeaderMenuOpen && (
              <div className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-100 dark:border-slate-700/80 p-1 flex flex-col gap-0.5 text-xs animate-fade-in z-50 max-h-[calc(100vh-120px)] sm:max-h-[calc(100vh-140px)] overflow-y-auto">
                {isGroup ? (
                  <>
                    {/* Group Options (Exact Order) */}
                    {/* 1. Group info */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onOpenGroupInfo) onOpenGroupInfo(conversation);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <Users className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400" />
                      <span>Group info</span>
                    </button>

                    {/* 2. Add member */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onAddMember) onAddMember(conversation);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Add member</span>
                    </button>

                    {/* 3. Pinned messages */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsPinnedModalOpen(true);
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <div className="flex items-center gap-2">
                        <Pin className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400 rotate-45" />
                        <span>Pinned Messages</span>
                      </div>
                      {pinnedMessages.length > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#EEF4FF] dark:bg-blue-950/60 text-[#3155D9] dark:text-blue-400 border border-[#D6E4FF] dark:border-blue-900/60">
                          {pinnedMessages.length}
                        </span>
                      )}
                    </button>

                    {/* 4. Search in chat */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsSearchOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Search in chat</span>
                    </button>

                    {/* 4. Add to favorites / Remove from favorites */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onToggleFavorite) onToggleFavorite(conversation.id);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      {isFavorite ? (
                        <>
                          <StarOff className="w-3.5 h-3.5 text-amber-500" />
                          <span>Remove from favorites</span>
                        </>
                      ) : (
                        <>
                          <Star className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>Add to favorites</span>
                        </>
                      )}
                    </button>

                    {/* 5. Close chat */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onCloseChat) onCloseChat();
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <X className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Close chat</span>
                    </button>

                    {/* 6. Clear chat */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsConfirmClearOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium border-t border-slate-100 dark:border-slate-700/60"
                    >
                      <Eraser className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Clear chat</span>
                    </button>

                    {/* 7. Exit group */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsConfirmExitGroupOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left transition-colors font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Exit group</span>
                    </button>

                    {/* 8. Delete conversation */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsConfirmDeleteOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left transition-colors font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete conversation</span>
                    </button>
                  </>
                ) : isCommunity ? (
                  <>
                    {/* Community Options */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onOpenCommunityInfo) onOpenCommunityInfo(conversation);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <Users className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Community Info</span>
                    </button>

                    {/* Pinned messages */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsPinnedModalOpen(true);
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <div className="flex items-center gap-2">
                        <Pin className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400 rotate-45" />
                        <span>Pinned Messages</span>
                      </div>
                      {pinnedMessages.length > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#EEF4FF] dark:bg-blue-950/60 text-[#3155D9] dark:text-blue-400 border border-[#D6E4FF] dark:border-blue-900/60">
                          {pinnedMessages.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsSearchOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Search in chat</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onToggleFavorite) onToggleFavorite(conversation.id);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      {isFavorite ? (
                        <>
                          <StarOff className="w-3.5 h-3.5 text-amber-500" />
                          <span>Remove from favorites</span>
                        </>
                      ) : (
                        <>
                          <Star className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>Add to favorites</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onCloseChat) onCloseChat();
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <X className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Close chat</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsConfirmClearOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium border-t border-slate-100 dark:border-slate-700/60"
                    >
                      <Eraser className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Clear chat</span>
                    </button>

                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsHeaderMenuOpen(false);
                          setIsConfirmDeleteOpen(true);
                        }}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left transition-colors font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Community</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsHeaderMenuOpen(false);
                          setIsConfirmLeaveOpen(true);
                        }}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left transition-colors font-medium"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Leave Community</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {/* 1-to-1 Chat Options (Exact Order) */}
                    {/* 1. Pinned messages */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsPinnedModalOpen(true);
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <div className="flex items-center gap-2">
                        <Pin className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400 rotate-45" />
                        <span>Pinned Messages</span>
                      </div>
                      {pinnedMessages.length > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#EEF4FF] dark:bg-blue-950/60 text-[#3155D9] dark:text-blue-400 border border-[#D6E4FF] dark:border-blue-900/60">
                          {pinnedMessages.length}
                        </span>
                      )}
                    </button>

                    {/* 2. Search in chat */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsSearchOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <Search className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Search in chat</span>
                    </button>

                    {/* 2. Add to favorites / Remove from favorites */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onToggleFavorite) onToggleFavorite(conversation.id);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      {isFavorite ? (
                        <>
                          <StarOff className="w-3.5 h-3.5 text-amber-500" />
                          <span>Remove from favorites</span>
                        </>
                      ) : (
                        <>
                          <Star className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>Add to favorites</span>
                        </>
                      )}
                    </button>

                    {/* 3. Close chat */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        if (onCloseChat) onCloseChat();
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium"
                    >
                      <X className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Close chat</span>
                    </button>

                    {/* 4. Clear chat */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsConfirmClearOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition-colors font-medium border-t border-slate-100 dark:border-slate-700/60"
                    >
                      <Eraser className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Clear chat</span>
                    </button>

                    {/* 5. Delete conversation */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsHeaderMenuOpen(false);
                        setIsConfirmDeleteOpen(true);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left transition-colors font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete conversation</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact single-row Pinned Message Bar - Shows ONLY latest pinned message, never expands into dropdown */}
      {latestPinnedMessage && (
        <div className="bg-slate-50/95 dark:bg-slate-800/95 border-b border-slate-200/80 dark:border-slate-700/80 px-3.5 py-1.5 flex items-center justify-between gap-2 shadow-xs backdrop-blur-xs select-none relative z-10 shrink-0 animate-fade-in">
          <div
            onClick={() => handleJumpToMessage(latestPinnedMessage.id)}
            className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer group hover:opacity-90 transition-opacity"
            title="Click to jump to pinned message in chat"
          >
            <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Pin className="w-3.5 h-3.5 fill-[#3155D9]/20 rotate-45" />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#3155D9] dark:text-blue-400 text-[11px] leading-tight">
                <span>Pinned {sortedPinnedMessages.length > 1 ? 'Messages' : 'Message'}</span>
                {sortedPinnedMessages.length > 1 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400 border border-[#D6E4FF] dark:border-blue-900/60 font-bold">
                    {sortedPinnedMessages.length}
                  </span>
                )}
              </div>
              <div className="truncate text-slate-600 dark:text-slate-300 text-[11px]">
                <span className="font-medium text-slate-700 dark:text-slate-200 mr-1">
                  {latestPinnedMessage.senderName}:
                </span>
                {latestPinnedMessage.text ||
                  (latestPinnedMessage.attachmentName
                    ? `📎 ${latestPinnedMessage.attachmentName}`
                    : 'Attachment')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {sortedPinnedMessages.length > 1 && (
              <button
                type="button"
                onClick={() => setIsPinnedModalOpen(true)}
                className="px-2 py-0.5 text-[11px] font-semibold text-[#3155D9] dark:text-blue-400 hover:bg-blue-100/60 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                title="View all pinned messages"
              >
                View all
              </button>
            )}
            <button
              type="button"
              onClick={() => handleTogglePin(latestPinnedMessage)}
              className="p-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              title="Unpin message"
              aria-label="Unpin message"
            >
              <PinOff className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Message Stream (Scrolls Independently) */}
      <div
        className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-1"
// CHANGES
        onClick={() => {
// CHANGES
          if (onMarkAsRead && conversation?.id && Number(conversation.unread) > 0) {
// CHANGES
            onMarkAsRead(conversation.id);
// CHANGES
          }
// CHANGES
        }}
// CHANGES
        onScroll={(e) => {
// CHANGES
          if (contextMenu) setContextMenu(null);
// CHANGES
          if (onMarkAsRead && conversation?.id && Number(conversation.unread) > 0) {
// CHANGES
            onMarkAsRead(conversation.id);
// CHANGES
          }
          if (e.currentTarget.scrollTop < 120 && sortedMessages.length > visibleMessageCount) {
            const container = e.currentTarget;
            const prevScrollHeight = container.scrollHeight;
            const prevScrollTop = container.scrollTop;
            setVisibleMessageCount((prev) => Math.min(sortedMessages.length, prev + 40));
            requestAnimationFrame(() => {
              const newScrollHeight = container.scrollHeight;
              container.scrollTop = prevScrollTop + (newScrollHeight - prevScrollHeight);
            });
          } else if (e.currentTarget.scrollTop < 60 && onLoadMoreMessages && !loadingOlder && hasMoreOlder && messages.length >= 20) {
            const container = e.currentTarget;
            const prevScrollHeight = container.scrollHeight;
            const prevScrollTop = container.scrollTop;
            const res = onLoadMoreMessages(conversation?.id);
            if (res && typeof res.then === 'function') {
              res.then(() => {
                setVisibleMessageCount((prev) => prev + 50);
                requestAnimationFrame(() => {
                  const newScrollHeight = container.scrollHeight;
                  container.scrollTop = prevScrollTop + (newScrollHeight - prevScrollHeight);
                });
              });
            }
          }
// CHANGES
        }}
      >
        {loadingOlder && (
          <div className="flex justify-center items-center py-2 text-xs text-slate-400">
            <span className="animate-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2" />
            Loading earlier messages...
          </div>
        )}
        {sortedMessages.length === 0 ? (
          isSelf ? (
            <div className="flex flex-col items-center justify-center p-8 text-center my-auto min-h-[320px] select-none animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shadow-xs mb-3 border border-blue-100 dark:border-blue-900/50">
                <MessageSquare className="w-8 h-8" />
              </div>
              {/* // CHANGES */}
              <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-1">
                {/* // CHANGES */}
                {selfDisplayName}
              {/* // CHANGES */}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed mb-3">
                Send messages to yourself to keep notes, save links, draft ideas, or keep important files within reach.
              </p>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                🔒 Personal notes are private to you
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 my-auto min-h-[220px] select-none">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                No messages yet
              </p>
              <p className="text-[11px] text-slate-400">
                Say hello to start the conversation!
              </p>
            </div>
          )
        ) : (
          visibleMessages.map((msg, index) => {
            /*

            // CHANGES
            const sid = String(msg.senderId || '').trim().toLowerCase();
            // CHANGES
            const cid = String(currentUserId || '').trim().toLowerCase();
            // CHANGES
            const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator'];
            // CHANGES
            const isCurrAdmin = adminAliases.includes(cid) || String(currentUser?.role || '').toLowerCase().includes('admin');
            // CHANGES
            // let isCurrentUser = false;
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
                String(currentUser?.id || '').trim().toLowerCase(),
                // CHANGES
                String(currentUser?.employee_id || currentUser?.employeeId || '').trim().toLowerCase(),
                // CHANGES
                String(currentUser?.empId || '').trim().toLowerCase(),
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

            */
            const isCurrentUser = isSenderMe(msg.senderId);
            const previousMsg = index > 0 ? visibleMessages[index - 1] : null;
            const showSeparator = shouldShowDateSeparator(previousMsg, msg);
            const dateLabel = showSeparator ? formatChatDateSeparator(msg) : null;

            return (
              <div
                key={msg.id}
                style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 68px' }}
              >
                {showSeparator && (
                  <ChatDateSeparator label={dateLabel} />
                )}
                <MessageBubble
                  message={msg}
                  isCurrentUser={isCurrentUser}
                  isGroup={isGroup || isCommunity}
                  conversationMembers={activeGroupMembers}
                  onContextMenu={handleContextMenu}
                  onToggleReaction={onToggleReaction}
                  onOpenEmojiPicker={handleOpenEmojiPicker}
                  onMessageClick={handleMessageClick}
                  currentUserId={currentUserId}
                  currentUserName={currentUserName}
                  isHighlighted={String(msg.id) === String(highlightedMessageId)}
                  // CHANGES
                  onCancelUpload={onCancelUpload}
                  // CHANGES
                  onRetryUpload={onRetryUpload}
                  conversation={conversation} // #livekit
                  /* onStartCall removed */
                  onOpenEditHistory={onOpenEditHistory}
                />
              </div>
            );
          })
        )}

        {/* Real-Time WhatsApp-Style Typing Bubble */}
        <TypingIndicator
          typers={typingUsers}
          isGroup={isGroup || isCommunity}
        />

        <div ref={messagesEndRef} />
      </div>

      {/* CHANGES */}
      {showPartnerStatusBanner && (
        // CHANGES
        <div className="px-4 pb-2 pt-1 shrink-0 animate-fade-in">
          {/* CHANGES */}
          <div className="flex items-start gap-2.5 px-3.5 py-2 bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 rounded-xl shadow-xs text-xs">
            {/* CHANGES */}
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            {/* CHANGES */}
            <div className="flex-1 min-w-0 pr-1">
              {/* CHANGES */}
              <span className="font-semibold text-blue-900 dark:text-blue-300 mr-1.5">
                {/* CHANGES */}
                {conversation.name || 'Status'}:
              {/* CHANGES */}
              </span>
              {/* CHANGES */}
              <span className="text-slate-700 dark:text-slate-200 break-words italic">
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
              className="p-1 -mr-1 -mt-0.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 transition-colors"
              // CHANGES
              title="Dismiss status banner"
            // CHANGES
            >
              {/* CHANGES */}
              <X className="w-3.5 h-3.5" />
            {/* CHANGES */}
            </button>
          {/* CHANGES */}
          </div>
        {/* CHANGES */}
        </div>
      // CHANGES
      )}

      {/* Input Form with Attachment Menu & Actions */}
      <MessageInput
        // CHANGES
        onSendMessage={handleInputSendMessage}
        isDeactivated={Boolean(conversation?.isDeactivated)}
        isUploading={isUploading}
        uploadProgress={uploadProgress}
        replyingTo={replyingTo}
        onCancelReply={handleCancelReply}
        editingMessage={editingMessage}
        onSaveEdit={handleSaveEdit}
        onCancelEdit={handleCancelEdit}
        droppedFile={droppedFile}
        onClearDroppedFile={() => setDroppedFile(null)}
        conversationId={conversation.id}
        onTypingStart={handleUserTypingStart}
        onTypingStop={handleUserTypingStop}
        isGroupChat={isGroup}
        conversationMembers={activeGroupMembers}
        currentUserId={currentUserId}
      />

      {/* Delete Message Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmDeleteMessageOpen}
        onClose={() => {
          setIsConfirmDeleteMessageOpen(false);
          setPendingDeleteMessage(null);
          setPendingDeleteType('for_everyone');
          setDeleteMessageError(null);
        }}
        onConfirm={handleConfirmDeleteMessage}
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

      {/* WhatsApp-Style In-Chat Search Drawer */}
      {isSearchOpen && (
        <ChatSearchPanel
          conversation={conversation}
          conversationId={conversation?.id}
          currentMessages={messages}
          currentUserId={currentUserId}
          onClose={() => setIsSearchOpen(false)}
          onJumpToMessage={handleJumpToMessage}
        />
      )}

      {/* Right-Click Message Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className="fixed z-50 min-w-[170px] max-w-[240px] max-h-[calc(100vh-24px)] overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/80 p-1 flex flex-col gap-0.5 text-xs animate-scale-in select-none"
        >
          {/* Quick Reaction Bar in Context Menu */}
          {!contextMenu.message.isDeleted && onToggleReaction && (
            <div
              // CHANGES
              onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
              className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-700/60 mb-0.5 gap-1"
            >
              {['👍', '❤️', '😂', '😮', '😢', '🙏'].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onToggleReaction(contextMenu.message.id, emoji);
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
                  const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0'];
                  const myEmojis = existingReactions
                    .filter((r) => {
                      const cleanUid = String(r.userId || r.user_id || '').toLowerCase();
                      return (
                        cleanUid === cleanCurrent ||
                        (adminAliases.includes(cleanCurrent) &&
                          (adminAliases.includes(cleanUid) || cleanUid.includes('admin')))
                      );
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
                className="hover:scale-115 active:scale-95 transition-transform text-slate-500 hover:text-[#3155D9] dark:text-slate-400 dark:hover:text-blue-400 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 leading-none flex items-center justify-center cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-600"
                title="Add Reaction"
                aria-label="Add Reaction"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          )}

          {/* Reply */}
          <button
            type="button"
            // CHANGES
            onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
            onClick={() => {
              handleReply(contextMenu.message);
              setContextMenu(null);
            }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
          >
            <Reply className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400" />
            <span>Reply</span>
          </button>

          {/* Forward */}
          {!contextMenu.message.isDeleted && (
            <button
              type="button"
              // CHANGES
              onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
              onClick={() => {
                setMessageToForward(contextMenu.message);
                setIsForwardModalOpen(true);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
            >
              <Forward className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400" />
              <span>Forward</span>
            </button>
          )}

          {/* Copy (if text is present) */}
          {contextMenu.message.text && !contextMenu.message.isDeleted && (
            <button
              type="button"
              // CHANGES
              onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
              onClick={() => {
                navigator.clipboard.writeText(contextMenu.message.text);
                setCopyToast(true);
                setTimeout(() => setCopyToast(false), 1500);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>Copy</span>
            </button>
          )}

          {/* Pin / Unpin */}
          {!contextMenu.message.isDeleted && (
            <button
              type="button"
              // CHANGES
              onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
              onClick={() => {
                handleTogglePin(contextMenu.message);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
            >
              {contextMenu.message.isPinned ? (
                <>
                  <PinOff className="w-3.5 h-3.5 text-amber-500" />
                  <span>Unpin</span>
                </>
              ) : (
                <>
                  <Pin className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400 rotate-45" />
                  <span>Pin</span>
                </>
              )}
            </button>
          )}

          {/* Edit (user's own message, has text, not deleted) */}
          {contextMenu.isCurrentUser && !contextMenu.message.isDeleted && Boolean(contextMenu.message.text) && (
            <button
              type="button"
              // CHANGES
              onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
              onClick={() => {
                handleStartEdit(contextMenu.message);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-500" />
              <span>Edit</span>
            </button>
          )}

          {/* View edit history (if message was edited) */}
          {contextMenu.message.isEdited && !contextMenu.message.isDeleted && (
            <button
              type="button"
              onMouseEnter={() => setIsDeleteSubmenuOpen(false)}
              onClick={() => {
                if (onOpenEditHistory) onOpenEditHistory(contextMenu.message);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-left transition-colors"
            >
              <Pencil className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400" />
              <span>View edit history</span>
            </button>
          )}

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
              className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl font-medium text-left transition-colors border-t border-slate-100 dark:border-slate-700/60 mt-0.5 pt-1.5 cursor-pointer ${
                // CHANGES
                isDeleteSubmenuOpen
                  // CHANGES
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                  // CHANGES
                  : 'hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400'
              // CHANGES
              }`}
            // CHANGES
            >
              {/* // CHANGES */}
              <div className="flex items-center gap-2.5">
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
          className="fixed z-60 min-w-[170px] max-w-[220px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/80 p-1 flex flex-col gap-0.5 text-xs animate-scale-in select-none"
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
              if (onDeleteMessage) {
                // CHANGES
                onDeleteMessage(targetMsg.id, 'for_me');
              // CHANGES
              }
            // CHANGES
            }}
            // CHANGES
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium text-left transition-colors cursor-pointer"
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
                setPendingDeleteType('for_everyone');
                // CHANGES
                setIsConfirmDeleteMessageOpen(true);
                // CHANGES
                setContextMenu(null);
                // CHANGES
                setIsDeleteSubmenuOpen(false);
              // CHANGES
              }}
              // CHANGES
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium text-left transition-colors cursor-pointer"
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

      {/* Temporary "Copied to clipboard" feedback toast */}
      {copyToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-3.5 py-1.5 bg-slate-900/90 text-white text-xs font-medium rounded-full shadow-lg z-50 pointer-events-none animate-fade-in flex items-center gap-1.5 backdrop-blur-xs border border-white/10">
          <Check className="w-3.5 h-3.5 text-[#3155D9]" />
          <span>Copied to clipboard</span>
        </div>
      )}

      {/* Generic feedback toast (e.g. pinned, unpinned, forwarded) */}
      {feedbackToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-3.5 py-1.5 bg-slate-900/90 text-white text-xs font-medium rounded-full shadow-lg z-50 pointer-events-none animate-fade-in flex items-center gap-1.5 backdrop-blur-xs border border-white/10">
          <Check className="w-3.5 h-3.5 text-[#3155D9]" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* // CHANGES */}
      {/* Upload Error Toast (visible for 4-5 seconds) */}
      {/* // CHANGES */}
      {uploadErrorToast && (
        // CHANGES
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-2 bg-rose-600/95 text-white text-xs font-medium rounded-full shadow-lg z-50 animate-fade-in flex items-center gap-2 backdrop-blur-xs border border-rose-400/30 pointer-events-auto">
          {/* // CHANGES */}
          <AlertCircle className="w-4 h-4 text-white shrink-0" />
          {/* // CHANGES */}
          <span className="max-w-xs sm:max-w-md truncate">{uploadErrorToast}</span>
          {/* // CHANGES */}
          {onDismissUploadErrorToast && (
            // CHANGES
            <button
              // CHANGES
              type="button"
              // CHANGES
              onClick={onDismissUploadErrorToast}
              // CHANGES
              className="p-0.5 ml-1 text-white/80 hover:text-white transition-colors cursor-pointer"
              // CHANGES
              title="Dismiss"
            // CHANGES
            >
              {/* // CHANGES */}
              <X className="w-3.5 h-3.5" />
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
          conversations={conversations}
          currentUserId={currentUserId}
          onForwardSuccess={handleForwardSubmit}
        />
      )}

      {/* Clear Chat Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmClearOpen}
        onClose={() => setIsConfirmClearOpen(false)}
        onConfirm={handleConfirmClearChat}
        title="Clear chat?"
        message="Are you sure you want to clear messages in this chat? This action cannot be revert back."
        confirmText="Clear chat"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Exit Group Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmExitGroupOpen}
        onClose={() => setIsConfirmExitGroupOpen(false)}
        onConfirm={handleConfirmExitGroup}
        title="Exit group?"
        message="Are you sure you want to exit this group?"
        confirmText="Exit group"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Delete Conversation / Community Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        onClose={() => setIsConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={
          isSelf
            ? 'Clear personal messages?'
            : conversation.type === 'community'
            ? 'Delete Community?'
            : 'Delete conversation?'
        }
        message={
          isSelf
            ? `All personal messages in this chat will be cleared. Your ${selfDisplayName} chat will remain available.`
            : conversation.type === 'community'
            ? 'This will permanently delete this community and all its messages for all members. This action cannot be revert back.'
            : 'Are you sure you want to delete this conversation? This action cannot be revert back.'
        }
        confirmText={isSelf ? 'Clear' : 'Delete'}
        cancelText="Cancel"
        variant="danger"
      />

      {/* Leave Community Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmLeaveOpen}
        onClose={() => setIsConfirmLeaveOpen(false)}
        onConfirm={handleConfirmLeave}
        title="Leave Community?"
        message="Are you sure you want to leave this community? You will no longer receive messages or updates from it."
        confirmText="Leave"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Complete Unicode Emoji Picker Modal */}
      <EmojiPickerModal
        isOpen={emojiPickerState.isOpen}
        onClose={() => setEmojiPickerState((prev) => ({ ...prev, isOpen: false }))}
        onSelectEmoji={handleSelectEmojiFromPicker}
        selectedEmojis={emojiPickerState.selectedEmojis}
        anchorPosition={emojiPickerState.anchorPosition}
      />

      {/* Pinned Messages Dedicated Modal */}
      {isPinnedModalOpen && (
        <PinnedMessagesModal
          isOpen={isPinnedModalOpen}
          onClose={() => setIsPinnedModalOpen(false)}
          conversationId={conversation?.id}
          conversationName={conversation?.name}
          currentUserId={currentUserId}
          currentMessages={sortedPinnedMessages}
          // CHANGES
          conversations={conversations}
          onJumpToMessage={handleJumpToMessage}
          onUnpinMessage={onUnpinMessage || ((msgId) => messageService.unpinMessage(msgId, currentUserId))}
        />
      )}

      {/* // CHANGES */}
      {/* Microsoft Teams-Style Duplicate File Modal */}
      {/* // CHANGES */}
      <DuplicateFileModal
        // CHANGES
        isOpen={duplicateModalState.isOpen}
        // CHANGES
        onClose={handleCloseDuplicateModal}
        // CHANGES
        existingFile={duplicateModalState.existingFile}
        // CHANGES
        suggestedCopyName={duplicateModalState.suggestedCopyName}
        // CHANGES
        onUploadCopy={handleConfirmUploadCopy}
        // CHANGES
        onShareExisting={handleConfirmShareExisting}
      // CHANGES
      />
    </div>
  );
};

export default ChatWindow;

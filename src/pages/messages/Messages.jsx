// CHANGES
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSearchParams, useNavigate } from 'react-router-dom';
import ConversationList from '../../components/messages/ConversationList';
import ChatWindow from '../../components/messages/ChatWindow';



const CallHistoryModal = () => null, MeetingSchedulerModal = () => null, ConferenceInvitationModal = () => null;
import NewConversationModal from '../../components/messages/NewConversationModal';
import CreateGroupModal from '../../components/messages/CreateGroupModal';
import CreateCommunityModal from '../../components/messages/CreateCommunityModal';
import CommunityInfoModal from '../../components/messages/CommunityInfoModal';
import GroupInfoModal from '../../components/messages/GroupInfoModal';
import AddGroupMemberModal from '../../components/messages/AddGroupMemberModal';
import EmployeeChatProfile from '../../components/messages/EmployeeChatProfile';
import MyProfileModal from '../../components/messages/MyProfileModal';
import EditHistoryModal from '../../components/messages/EditHistoryModal';
import messageService, { normalizeMessageFromBackend, normalizeConversationFromBackend } from '../../services/messageService';
import realtimeMessageService from '../../services/realtimeMessageService';
import api from '../../services/api';
import PageSkeleton from '../../components/common/PageSkeleton';
import ErrorBoundary from '../../components/common/ErrorBoundary'; // #livekit
import { setUnreadCount } from '../../store/slices/messageSlice';
import { updateUserProfile } from '../../store/slices/authSlice';

import { MESSAGES_WINDOW_NAME, NAV_BROADCAST_CHANNEL, openOrFocusDashboard } from '../../utils/navigation';
import { detectUserMention } from '../../utils/mentionHelper';
import {
  isSameUserId,
  parseDmParticipants,
  isMatchingConversation,
  matchesCallIdentifier,
} from '../../utils/conversationUtils';

export { isSameUserId, parseDmParticipants, isMatchingConversation, matchesCallIdentifier };

const EMPTY_ARRAY = [];

export const Messages = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetConvId = searchParams.get('conversationId') || searchParams.get('id');
  const startCall = () => {}, activeCall = null;

  const user = useSelector((state) => state.auth.user);
  const reduxEmployees = useSelector((state) => state.employees?.employees) || EMPTY_ARRAY;
  const isSuperAdmin = (user?.role || '').toUpperCase() === 'SUPER_ADMIN';
  const currentUserId = isSuperAdmin
    ? 'admin_01'
    : user?.employee_id || user?.empId || user?.id || 'admin_01';
  const currentUserName = isSuperAdmin
    ? 'Super Administrator'
    : user?.full_name || user?.name || user?.username || 'User';
  const selfEmployeeName = isSuperAdmin
    ? 'Super Administrator'
    : user?.full_name || user?.name || user?.first_name || user?.username || currentUserName || 'You';
  const cleanSelfName = String(selfEmployeeName).replace(/\s*\(You\)$/i, '').trim();
  const selfDisplayName = cleanSelfName && cleanSelfName.toLowerCase() !== 'you' ? `${cleanSelfName} (You)` : 'You';

  // #livekit - Checks whether a given identifier matches the currently logged-in user across all aliases
  const isCurrentUser = useCallback((id) => {
    if (!id) return false;
    const clean = String(id).trim().toLowerCase();
    if (isSameUserId(clean, currentUserId)) return true;
    if (user) {
      const candidates = [
        user.employee_id,
        user.empId,
        user.id,
        user.username,
        user.corporate_email,
        user.email,
        user.full_name,
        user.name,
      ].filter(Boolean);
      for (const cand of candidates) {
        if (isSameUserId(clean, cand) || String(cand).trim().toLowerCase() === clean) return true;
      }
    }
    if (Array.isArray(reduxEmployees) && reduxEmployees.length > 0) {
      const selfEmp = reduxEmployees.find(
        (e) => isSameUserId(e.id, currentUserId) || isSameUserId(e.employee_id, currentUserId)
      );
      if (selfEmp) {
        const empCandidates = [selfEmp.id, selfEmp.employee_id, selfEmp.corporate_email, selfEmp.full_name].filter(Boolean);
        for (const ec of empCandidates) {
          if (isSameUserId(clean, ec) || String(ec).trim().toLowerCase() === clean) return true;
        }
      }
    }
    return false;
  }, [currentUserId, user, reduxEmployees]);

  const handleGoToDashboard = useCallback(() => {
    openOrFocusDashboard(navigate, user?.role);
  }, [navigate, user?.role]);

  const getCachedConversations = useCallback((userId) => {
    if (!userId) return [];
    try {
      const saved = localStorage.getItem(`mpx_cached_conversations_${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch { }
    return [];
  }, []);

  const [conversations, setConversations] = useState(() => getCachedConversations(currentUserId));
  const [activeId, setActiveId] = useState(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const hasFetchedRecipientsRef = useRef(false);
  const lastDispatchedUnreadRef = useRef(-1);
  const markedAsReadSetRef = useRef(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFiles, setSearchFiles] = useState([]);
  const [highlightMessageId, setHighlightMessageId] = useState(null);
  const [messagesState, setMessagesState] = useState({});
  const [loadingConversations, setLoadingConversations] = useState(() => {
    const cached = getCachedConversations(currentUserId);
    return cached.length === 0;
  });
  const [conversationError, setConversationError] = useState(null);

  // Sync cached conversations when currentUserId changes or becomes available
  useEffect(() => {
    if (currentUserId) {
      const cached = getCachedConversations(currentUserId);
      if (cached.length > 0) {
        setConversations((prev) => (prev.length === 0 ? cached : prev));
        setLoadingConversations((prev) => (prev && cached.length > 0 ? false : prev));
      }
    }
  }, [currentUserId, getCachedConversations]);
  const isFetchingConversationsRef = useRef(false);
  const isRefreshingQuietlyRef = useRef(false);
  const consecutiveFailuresRef = useRef(0);
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [isNewGroupModalOpen, setIsNewGroupModalOpen] = useState(false);

  // Group info & member modal state
  const [isGroupInfoOpen, setIsGroupInfoOpen] = useState(false);
  const [isAddGroupMemberOpen, setIsAddGroupMemberOpen] = useState(false);
  const [selectedGroupForModal, setSelectedGroupForModal] = useState(null);

  // 1-to-1 Employee Profile Modal state
  const [isEmployeeProfileOpen, setIsEmployeeProfileOpen] = useState(false);
  const [selectedEmployeeForProfile, setSelectedEmployeeForProfile] = useState(null);

  // Logged-in User Profile Modal state
  const [isMyProfileOpen, setIsMyProfileOpen] = useState(false);

  // Edit History Modal state
  const [editHistoryModalState, setEditHistoryModalState] = useState({
    isOpen: false,
    message: null,
  });

  const handleOpenEditHistory = useCallback((msg) => {
    if (!msg) return;
    setEditHistoryModalState({
      isOpen: true,
      message: msg,
    });
  }, []);

  const handleCloseEditHistory = useCallback(() => {
    setEditHistoryModalState({
      isOpen: false,
      message: null,
    });
  }, []);

  // Attendance records for live work status indicators
  const [attendanceList, setAttendanceList] = useState([]);
  const [directoryEmployees, setDirectoryEmployees] = useState([]);

  useEffect(() => {
    if (Array.isArray(reduxEmployees) && reduxEmployees.length > 0) {
      setDirectoryEmployees(reduxEmployees);
    } else if (!hasFetchedRecipientsRef.current) {
      hasFetchedRecipientsRef.current = true;
      messageService.getRecipients().then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setDirectoryEmployees(list);
        }
      }).catch(() => {
        hasFetchedRecipientsRef.current = false;
      });
    }
  }, [reduxEmployees]);

  // Favorite chats stored in localStorage
  const [favoriteChatIds, setFavoriteChatIds] = useState(() => {
    try {
      const saved = localStorage.getItem('mpx_favorite_chats');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleToggleFavorite = (convId) => {
    setFavoriteChatIds((prev) => {
      const strId = String(convId);
      const isFav = prev.includes(strId);
      const next = isFav ? prev.filter((id) => id !== strId) : [strId, ...prev];
      try {
        localStorage.setItem('mpx_favorite_chats', JSON.stringify(next));
      } catch (err) {
        console.error('Failed to save favorite chats to localStorage:', err);
      }
      return next;
    });
  };

  // Synchronize global Redux unread count whenever conversations update (only on actual value change)
  useEffect(() => {
    const unreadChatsCount = (conversations || []).filter((c) => (Number(c.unread) || 0) > 0).length;
    if (unreadChatsCount !== lastDispatchedUnreadRef.current) {
      lastDispatchedUnreadRef.current = unreadChatsCount;
      dispatch(setUnreadCount(unreadChatsCount));
    }
  }, [conversations, dispatch]);

  // Community modals & selection state
  const [isCreateCommunityOpen, setIsCreateCommunityOpen] = useState(false);
  const [isCommunityInfoOpen, setIsCommunityInfoOpen] = useState(false);
  const [selectedCommunityForInfo, setSelectedCommunityForInfo] = useState(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  // CHANGES
  const uploadControllersRef = useRef({});
  // CHANGES
  const [uploadErrorToast, setUploadErrorToast] = useState(null);
  // CHANGES
  const uploadErrorToastTimerRef = useRef(null);

  // CHANGES
  // Dismiss error toast if user switches active conversation
  // CHANGES
  useEffect(() => {
    // CHANGES
    if (uploadErrorToastTimerRef.current) {
      // CHANGES
      clearTimeout(uploadErrorToastTimerRef.current);
    // CHANGES
    }
    // CHANGES
    setUploadErrorToast(null);
  // CHANGES
  }, [activeId]);

  // CHANGES
  // Cleanup upload error toast timer on unmount
  // CHANGES
  useEffect(() => {
    // CHANGES
    return () => {
      // CHANGES
      if (uploadErrorToastTimerRef.current) {
        // CHANGES
        clearTimeout(uploadErrorToastTimerRef.current);
      // CHANGES
      }
    // CHANGES
    };
  // CHANGES
  }, []);

  // Sync activeId with URL param if specified on explicit external navigation, then clean URL query so refresh doesn't reopen it
  useEffect(() => {
    if (targetConvId) {
      setActiveId(targetConvId);
      navigate('/messages', { replace: true });
    }
  }, [targetConvId, navigate]);

  useEffect(() => {
    try {
      window.name = MESSAGES_WINDOW_NAME;
    } catch (err) {
      // Ignore
    }
    document.title = 'Chats | MP-X';

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        const channel = new BroadcastChannel(NAV_BROADCAST_CHANNEL);
        channel.onmessage = (event) => {
          if (event.data?.type === 'ACTIVATE_MESSAGES') {
            window.focus();
            if (event.data?.conversationId) {
              setActiveId(event.data.conversationId);
            }
          }
        };
        return () => {
          channel.close();
        };
      } catch {
        // Ignore
      }
    }
  }, []);

  // Live search for matching files/attachments across all conversations
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchFiles([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const queryLower = trimmed.toLowerCase();

        // 1. Scan loaded messages in local memory
        const localMatches = [];
        Object.entries(messagesState).forEach(([cId, msgs]) => {
          if (!Array.isArray(msgs)) return;
          const conv = conversations.find((c) => String(c.id) === String(cId));
          msgs.forEach((m) => {
            const fileName = m.attachmentName || m.file?.name || m.file?.original_name || '';
            if (fileName && fileName.toLowerCase().includes(queryLower)) {
              localMatches.push({
                id: `file_${m.id}`,
                message_id: m.id,
                conversation_id: cId,
                conversation_name: conv?.name || 'Chat',
                conversation_type: conv?.type || 'direct',
                name: fileName,
                file_name: fileName,
                category: m.attachmentType || m.file?.category || 'document',
                size: m.attachmentSize || m.file?.size,
                url: m.attachmentUrl || m.file?.url,
                sender_id: m.senderId || m.sender_id,
                sender_name: m.senderName || m.sender_name || 'User',
                created_at: m.created_at || m.timestamp,
              });
            }
          });
        });

        // 2. Query backend for all matching files across accessible conversations
        const res = await messageService.searchAll(trimmed, currentUserId);
        const serverFiles = res?.files || [];

        // 3. Merge without duplicates (favoring backend records which contain full metadata)
        const filesMap = new Map();
        localMatches.forEach((f) => filesMap.set(String(f.message_id || f.id), f));
        serverFiles.forEach((f) => filesMap.set(String(f.message_id || f.id), f));

        setSearchFiles(Array.from(filesMap.values()));
      } catch (err) {
        console.error('Failed to search files:', err);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery, currentUserId, messagesState, conversations]);

  // Ensure global realtime WebSocket connection for the active user
  useEffect(() => {
    if (currentUserId) {
      realtimeMessageService.connect(currentUserId);
    }
  }, [currentUserId]);

  // Fetch conversations from backend
  const loadConversations = useCallback(
    async () => {
      try {
        if (isFetchingConversationsRef.current) return;
        isFetchingConversationsRef.current = true;
        setConversations((prev) => {
          if (!prev || prev.length === 0) {
            setLoadingConversations(true);
          }
          return prev;
        });
        setConversationError(null);
        const list = await messageService.getConversations(currentUserId);
        consecutiveFailuresRef.current = 0;
        let processedList = list;
        try {
          const cleared = JSON.parse(localStorage.getItem('mpx_cleared_chats') || '{}');
          processedList = list.map((c) => {
            const clearedTime = cleared[c.id];
            if (clearedTime && c.lastMessageAt) {
              if (new Date(c.lastMessageAt).getTime() <= new Date(clearedTime).getTime()) {
                return { ...c, lastMessage: 'Chat cleared', unread: 0 };
              }
            }
            return c;
          });
        } catch { }

        setConversations(processedList);
        setConversationError(null);
        consecutiveFailuresRef.current = 0;

        // Persist to local cache for instant zero-delay rendering on next visits
        try {
          if (currentUserId && processedList.length > 0) {
            localStorage.setItem(`mpx_cached_conversations_${currentUserId}`, JSON.stringify(processedList));
          }
        } catch { }

        if (processedList.length > 0) {
          // Retain currently active chat if it still exists in the list; never auto-select first conversation
          setActiveId((prev) => (prev && processedList.some((c) => c.id === prev) ? prev : null));
        } else {
          setActiveId(null);
        }
      } catch (err) {
        console.error('Failed to load conversations:', err);
        setConversationError(err?.message || 'Unable to connect to chat server.');
      } finally {
        setLoadingConversations(false);
        isFetchingConversationsRef.current = false;
      }
    },
    [currentUserId, dispatch]
  );

  // Load attendance list for live work status indicators
  const loadAttendance = useCallback(async () => {
    try {
      let data;
      try {
        data = await api.get('/api/employees/attendance/today');
      } catch {
        data = await api.get('/api/employees/attendance/');
      }
      const list = Array.isArray(data) ? data : (data?.data || []);
      setAttendanceList(list);
    } catch (err) {
      // quiet fail
    }
  }, []);

  const refreshConversationsQuietly = useCallback(async () => {
    if (isRefreshingQuietlyRef.current || isFetchingConversationsRef.current) return;
    if (consecutiveFailuresRef.current >= 3) {
      return;
    }
    isRefreshingQuietlyRef.current = true;
    try {
      const list = await messageService.getConversations(currentUserId);
      consecutiveFailuresRef.current = 0;
      let processedList = list;
      try {
        const cleared = JSON.parse(localStorage.getItem('mpx_cleared_chats') || '{}');
        processedList = list.map((c) => {
          const clearedTime = cleared[c.id];
          if (clearedTime && c.lastMessageAt) {
            if (new Date(c.lastMessageAt).getTime() <= new Date(clearedTime).getTime()) {
              return { ...c, lastMessage: 'Chat cleared', unread: 0 };
            }
          }
          return c;
        });
      } catch { }

      setConversations((prev) => {
        const prevActive = prev.find((c) => c.id === activeId);
        let merged = processedList;
        if (prevActive && prevActive.unread === 0) {
          merged = processedList.map((c) => (c.id === activeId ? { ...c, unread: 0 } : c));
        }

        const currentActive = prev.find((c) => c.id === activeId);
        let finalList = merged;
        if (
          currentActive &&
          !merged.some((c) => c.id === activeId) &&
          currentActive.type === 'direct' &&
          !currentActive.lastMessageAt
        ) {
          finalList = [currentActive, ...merged];
        }

        // Persist fresh list to local cache
        try {
          if (currentUserId && finalList.length > 0) {
            localStorage.setItem(`mpx_cached_conversations_${currentUserId}`, JSON.stringify(finalList));
          }
        } catch { }

        return finalList;
      });
    } catch (err) {
      consecutiveFailuresRef.current += 1;
      // quiet fail
    } finally {
      isRefreshingQuietlyRef.current = false;
    }
  }, [currentUserId, activeId, dispatch]);

  // Synchronize current user profile and avatar from database (single source of truth)
  useEffect(() => {
    if (!currentUserId) return;
    let isMounted = true;
    const syncCurrentUserProfile = async () => {
      try {
        let res;
        try {
          res = await api.get(`/api/employees/${currentUserId}`);
        } catch {
          res = await api.get('/api/auth/me');
        }
        const data = res?.data || res;
        if (data && isMounted) {
          // CHANGES
          const freshAvatar = data.avatar
            // CHANGES
            ? (data.avatar.startsWith('data:') ? `/api/employees/${currentUserId}/avatar` : data.avatar)
            // CHANGES
            : (data.profile_picture || '');
          const freshName = data.full_name || data.name;
          const freshEmail = data.corporate_email || data.email;
          const updates = {};
          // CHANGES
          const currentAvatar = user?.avatar || user?.profile_picture || '';
          // CHANGES: If currentAvatar is already versioned for this endpoint, do not overwrite with un-versioned URL
          // CHANGES
          const isSameBaseAvatar = currentAvatar && freshAvatar && currentAvatar.split('?')[0] === freshAvatar.split('?')[0];
          // CHANGES
          if (freshAvatar && freshAvatar !== currentAvatar && !isSameBaseAvatar) {
            // CHANGES
            updates.avatar = freshAvatar;
            // CHANGES
            updates.profile_picture = freshAvatar;
          // CHANGES
          }
          if (freshName && freshName !== user?.name) {
            updates.name = freshName;
            updates.full_name = freshName;
          }
          if (freshEmail && freshEmail !== user?.email) {
            updates.email = freshEmail;
          }
          if (Object.keys(updates).length > 0) {
            dispatch(updateUserProfile(updates));
          }
        }
      } catch (err) {
        // Quiet fail
      }
    };
    const timer = setTimeout(() => {
      if (isMounted) syncCurrentUserProfile();
    }, 100);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  // CHANGES
  }, [currentUserId, dispatch]);

  useEffect(() => {
    const initTimer = setTimeout(loadAttendance, 150);
    const handleAttendanceUpdate = () => {
      loadAttendance();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadAttendance();
      }
    };
    window.addEventListener('mpx_attendance_updated', handleAttendanceUpdate);
    window.addEventListener('visibilitychange', handleVisibility);
    const interval = setInterval(loadAttendance, 15000);
    return () => {
      clearTimeout(initTimer);
      window.removeEventListener('mpx_attendance_updated', handleAttendanceUpdate);
      window.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(interval);
    };
  }, [loadAttendance]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Periodic background conversation refresh to keep snippets and unread badges synced
  useEffect(() => {
    const timer = setInterval(() => {
      refreshConversationsQuietly();
    }, 25000);
    return () => clearInterval(timer);
  }, [refreshConversationsQuietly]);

  // CHANGES
  // Mark conversation messages as read when user explicitly views/interacts with them
  const handleMarkAsRead = useCallback(
    async (convId) => {
      const targetId = convId || activeIdRef.current;
      if (!targetId || !currentUserId) return;

      try {
        await messageService.markAsRead(targetId, currentUserId);
      } catch (err) {
        console.error('Failed to mark conversation as read in backend:', err);
      }

      setConversations((prev) => {
        const target = prev.find((c) => c.id === targetId || isMatchingConversation(c.id, targetId));
        if (!target || (Number(target.unread) || 0) <= 0) return prev;
        return prev.map((c) => (c.id === targetId || isMatchingConversation(c.id, targetId) ? { ...c, unread: 0 } : c));
      });

      setMessagesState((prev) => {
        const matchedKeys = Object.keys(prev).filter((k) => k === targetId || isMatchingConversation(k, targetId));
        if (matchedKeys.length === 0) return prev;
        let changed = false;
        const nextState = { ...prev };
        matchedKeys.forEach((k) => {
          const list = prev[k];
          if (Array.isArray(list) && list.length > 0) {
            const updatedMsgs = list.map((m) => {
              const sid = String(m?.senderId || m?.sender_id || '').toLowerCase();
              const cid = String(currentUserId || '').toLowerCase();
              if (!isSameUserId(sid, cid) && (!m.isRead || m.status !== 'seen')) {
                changed = true;
                return { ...m, isRead: true, status: 'seen' };
              }
              return m;
            });
            if (changed) nextState[k] = updatedMsgs;
          }
        });
        return changed ? nextState : prev;
      });
    },
    [currentUserId]
  );

  // Fetch messages and synchronize status when active conversation changes
  useEffect(() => {
    if (!activeId) return;

    let isMounted = true;
    const fetchAndSyncMessages = async () => {
      try {
        const msgs = await messageService.getMessages(activeId, currentUserId);
        let visibleMsgs = msgs;
        try {
          const cleared = JSON.parse(localStorage.getItem('mpx_cleared_chats') || '{}');
          const clearedTime = cleared[activeId];
          if (clearedTime) {
            const clearTimeMs = new Date(clearedTime).getTime();
            visibleMsgs = msgs.filter((m) => {
              const msgTime = m.createdAt ? new Date(m.createdAt).getTime() : 0;
              return msgTime > clearTimeMs;
            });
          }
        } catch { }

        if (isMounted) {
          const hasUnread = visibleMsgs.some(
            (m) =>
              !m.isOptimistic &&
              !isSameUserId(m.senderId || m.sender_id, currentUserId) &&
              (!m.isRead || m.status !== 'seen')
          );
          if (hasUnread) {
            markedAsReadSetRef.current.add(activeId);
            handleMarkAsRead(activeIdRef.current);
          }

          setMessagesState((prev) => {
            const currentList = prev[activeId] || [];
            const areReactionsEqual = (r1 = [], r2 = []) => {
              if (r1.length !== r2.length) return false;
              const s1 = new Set(r1.map((r) => `${r.userId || r.user_id}:${r.emoji}`));
              return r2.every((r) => s1.has(`${r.userId || r.user_id}:${r.emoji}`));
            };

            // Deduplicate visibleMsgs by server ID
            const seenServerIds = new Set();
            const seenClientIds = new Set();
            const dedupedServerMsgs = [];
            for (const m of visibleMsgs) {
              const sid = String(m.id);
              if (seenServerIds.has(sid)) continue;
              seenServerIds.add(sid);
              if (m.clientMessageId) {
                seenClientIds.add(String(m.clientMessageId));
              }
              dedupedServerMsgs.push(m);
            }

            // CHANGES
            // Retain any pending in-flight optimistic, locally confirmed, or failed messages not yet returned by the server poll
            // CHANGES
            const inFlightOrUnconfirmed = currentList.filter(
              // CHANGES
              (m) => {
                // CHANGES
                if (!m) return false;
                // CHANGES
                // Always retain failed upload messages so the error remains visible with retry support until user acts
                // CHANGES
                if (m.status === 'failed') return true;
                // CHANGES
                return (
                  // CHANGES
                  !seenServerIds.has(String(m.id)) &&
                  // CHANGES
                  (!m.clientMessageId || !seenClientIds.has(String(m.clientMessageId)))
                // CHANGES
                );
              // CHANGES
              }
            // CHANGES
            );
            // CHANGES
            const reconciledList = [...dedupedServerMsgs, ...inFlightOrUnconfirmed];

            if (
              currentList.length === reconciledList.length &&
              currentList.every(
                (m, idx) =>
                  m.id === reconciledList[idx].id &&
                  m.clientMessageId === reconciledList[idx].clientMessageId &&
                  m.status === reconciledList[idx].status &&
                  Boolean(m.isRead) === Boolean(reconciledList[idx].isRead) &&
                  m.isDeleted === reconciledList[idx].isDeleted &&
                  m.isEdited === reconciledList[idx].isEdited &&
                  m.isPinned === reconciledList[idx].isPinned &&
                  m.text === reconciledList[idx].text &&
                  areReactionsEqual(m.reactions, reconciledList[idx].reactions)
              )
            ) {
              return prev;
            }
            return {
              ...prev,
              [activeId]: reconciledList,
            };
          });
        }
      } catch (err) {
        console.error(`Failed to load messages for conversation ${activeId}:`, err);
      }
    };

    fetchAndSyncMessages();

    // Fallback sync active conversation every 5s (primary updates driven by realtime WebSocket events)
    const pollInterval = setInterval(() => {
      fetchAndSyncMessages();
    }, 5000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      markedAsReadSetRef.current.delete(activeId);
    };
  // CHANGES
  }, [activeId, currentUserId, handleMarkAsRead]);

  // Handle incoming real-time messages: increment unread for non-active chats, live-update message stream for active chat
  useEffect(() => {
    const handleNewMessage = (payload) => {
      try {
        // #livekit - Safely extract conversation ID from top-level payload or message payload
        const convId = payload?.conversation_id || payload?.message?.conversation_id || payload?.message?.conversationId;
        const newMsg = payload?.message;
        if (!convId || !newMsg) return;

      const sid = String(newMsg.sender_id || newMsg.senderId || '').toLowerCase();
      const cid = String(currentUserId || '').toLowerCase();
      const isFromMe = isSameUserId(sid, cid);
      const isSelfChat = Boolean(payload?.is_self || String(convId).startsWith('self_'));

      let conversationFound = false;
      setConversations((prev) => {
        let exists = false;
        const updated = prev.map((c) => {
          if (c.id === convId || isMatchingConversation(c.id, convId)) {
            exists = true;
            const isNonActiveIncoming = !isFromMe && !isSelfChat && c.id !== activeIdRef.current;
            const newUnread = isSelfChat ? 0 : (isNonActiveIncoming ? (Number(c.unread) || 0) + 1 : (c.unread || 0));

            const isGroupOrComm =
              c.type === 'group' ||
              c.type === 'community' ||
              c.conversation_type === 'group' ||
              c.conversation_type === 'community' ||
              Boolean(c.is_group);

            const mentionDetection = isGroupOrComm
              ? detectUserMention({
                  text: newMsg.text || '',
                  mentions: newMsg.mentions || payload?.mentions || [],
                  senderId: newMsg.sender_id || newMsg.senderId,
                  senderName: newMsg.sender_name || newMsg.senderName,
                  currentUserId,
                  currentUser: user,
                  members: c.members || [],
                })
              : { isMentioned: false, mentionTag: null, senderName: null };

            const baseSnippet = newMsg.text || (newMsg.attachment_name ? `📎 ${newMsg.attachment_name}` : 'New message');
            let formattedLastMessage = baseSnippet;
            if (isGroupOrComm) {
              const sender = mentionDetection.senderName || newMsg.sender_name || newMsg.senderName || 'Member';
              const shortSender = sender.split(' ')[0] || sender;
              if (mentionDetection.isMentioned && mentionDetection.mentionTag) {
                formattedLastMessage = `${shortSender}: ${mentionDetection.mentionTag}`;
              } else if (!isFromMe) {
                formattedLastMessage = `${shortSender}: ${baseSnippet}`;
              }
            }

            return {
              ...c,
              lastMessage: formattedLastMessage,
              lastMessageRaw: newMsg.text || '',
              lastMessageAt: newMsg.created_at || new Date().toISOString(),
              time: 'Just now',
              unread: newUnread,
              is_user_mentioned: mentionDetection.isMentioned,
              isUserMentioned: mentionDetection.isMentioned,
              mentioned_username: mentionDetection.mentionTag,
              mentionedUsername: mentionDetection.mentionTag,
              last_sender_name: mentionDetection.senderName || newMsg.sender_name || newMsg.senderName,
              lastSenderName: mentionDetection.senderName || newMsg.sender_name || newMsg.senderName,
              last_sender_id: newMsg.sender_id || newMsg.senderId,
              lastSenderId: newMsg.sender_id || newMsg.senderId,
            };
          }
          return c;
        });

        conversationFound = exists;
        if (!exists) {
          return prev;
        }
        return updated;
      });

      if (!conversationFound) {
        refreshConversationsQuietly();
      }

      const currentActiveId = activeIdRef.current;
      const isTargetActive = Boolean(convId && currentActiveId && (String(convId) === String(currentActiveId) || isMatchingConversation(convId, currentActiveId)));
      if (isTargetActive) {
        if (!isFromMe && !isSelfChat) {
          handleMarkAsRead(currentActiveId);
        }
      } else if (!isFromMe && !isSelfChat && convId) {
        messageService.markAsDelivered(convId, currentUserId).catch(() => {});
      }

      // #livekit - Identify all target conversation keys to update (active window, in-call chat, and cached conversation)
      const targetCids = new Set();
      if (isTargetActive && currentActiveId) targetCids.add(currentActiveId);
      if (convId) targetCids.add(convId);
      if (convId && (convId.startsWith('dm_') || convId.startsWith('conv_dm_'))) {
        const parts = parseDmParticipants(convId);
        if (parts.length === 2) {
          const sorted = [String(parts[0]), String(parts[1])].sort();
          const canonicalDm = `dm_${sorted[0]}_${sorted[1]}`;
          targetCids.add(canonicalDm);
          targetCids.add(`conv_${canonicalDm}`);
          if (currentActiveId && isMatchingConversation(currentActiveId, canonicalDm)) {
            targetCids.add(currentActiveId);
          }
        }
      }
      const partSender = newMsg.sender_id || newMsg.senderId || newMsg.metadata?.initiator_id;
      const partRecip = newMsg.recipient_id || newMsg.recipientId || newMsg.metadata?.recipient_id;
      if (partSender && partRecip) {
        const sorted = [String(partSender), String(partRecip)].sort();
        const canonicalDm = `dm_${sorted[0]}_${sorted[1]}`;
        targetCids.add(canonicalDm);
        targetCids.add(`conv_${canonicalDm}`);
        if (currentActiveId && isMatchingConversation(currentActiveId, canonicalDm)) {
          targetCids.add(currentActiveId);
        }
      }
      if (currentActiveId && isMatchingConversation(currentActiveId, convId)) {
        targetCids.add(currentActiveId);
      }
      if (activeCall?.conversation?.id && (String(activeCall.conversation.id) === String(convId) || isMatchingConversation(activeCall.conversation.id, convId))) {
        targetCids.add(activeCall.conversation.id);
      }
      if (activeCall?.roomName && (String(activeCall.roomName) === String(convId) || isMatchingConversation(activeCall.roomName, convId))) {
        targetCids.add(activeCall.roomName);
      }

      if (targetCids.size === 0) return;

        // CHANGES
        setMessagesState((prev) => {
          const cmsgId = payload?.client_message_id || payload?.clientMessageId || newMsg.client_message_id || newMsg.clientMessageId;
          const formatted = normalizeMessageFromBackend(newMsg);
          if (!formatted) return prev;
          if (!isFromMe && !isSelfChat) {
            formatted.status = isTargetActive ? 'seen' : 'delivered';
            formatted.isRead = Boolean(isTargetActive);
          }
          const targetCmsgId = cmsgId || formatted?.clientMessageId;

          const nextState = { ...prev };
          targetCids.forEach((cidKey) => {
            if (!cidKey) return;
            const currentList = prev[cidKey] || [];

            // 1. If server ID already exists in list, prune leftover optimistic copy and update server item
            if (currentList.some((m) => m && String(m.id) === String(formatted.id))) {
              nextState[cidKey] = currentList
                .filter((m) => {
                  if (!m) return false;
                  return !(Boolean(m?.isOptimistic) && m.status !== 'failed' && targetCmsgId && (String(m?.id) === String(targetCmsgId) || String(m?.clientMessageId) === String(targetCmsgId)));
                })
                .map((m) => {
                  if (!m || String(m.id) !== String(formatted.id)) return m;
                  return {
                    ...m,
                    ...formatted,
                    isOptimistic: false,
                    isUploading: false,
                    uploadProgress: 100,
                    uploadError: null,
                    file: formatted.file || m.file,
                    attachmentUrl: formatted.attachmentUrl || m.attachmentUrl,
                    attachmentName: formatted.attachmentName || m.attachmentName,
                    attachmentSize: formatted.attachmentSize !== undefined ? formatted.attachmentSize : m.attachmentSize,
                    attachmentType: formatted.attachmentType || m.attachmentType,
                  };
                });
              return;
            }

            // 2. If optimistic copy exists matching targetCmsgId or temp ID, replace it in-place
            if (targetCmsgId && currentList.some((m) => Boolean(m?.isOptimistic) && (String(m?.clientMessageId) === String(targetCmsgId) || String(m?.id) === String(targetCmsgId)))) {
              nextState[cidKey] = currentList.map((m) =>
                (Boolean(m?.isOptimistic) && (String(m?.clientMessageId) === String(targetCmsgId) || String(m?.id) === String(targetCmsgId)))
                  ? {
                      ...m,
                      ...formatted,
                      isOptimistic: false,
                      isUploading: false,
                      uploadProgress: 100,
                      uploadError: null,
                      rawFile: null,
                      file: formatted.file || m.file,
                      attachmentUrl: formatted.attachmentUrl || m.attachmentUrl,
                      attachmentName: formatted.attachmentName || m.attachmentName,
                      attachmentSize: formatted.attachmentSize !== undefined ? formatted.attachmentSize : m.attachmentSize,
                      attachmentType: formatted.attachmentType || m.attachmentType,
                    }
                  : m
              );
              return;
            }

            // #livekit - If a call or meeting card already exists with matching clientMessageId or call_id, update in-place to prevent duplicates
            const isCallCard = formatted.attachmentType === 'call' || formatted.messageType === 'call' ||
              (targetCmsgId && (String(targetCmsgId).startsWith('call_') || String(targetCmsgId).startsWith('meeting_') || String(targetCmsgId).startsWith('sched_')));
            const callId = formatted.metadata?.call_id || formatted.metadata?.callId;
            if (isCallCard && currentList.some((m) => {
              if (!m) return false;
              if (targetCmsgId && (String(m.clientMessageId) === String(targetCmsgId) || String(m.id) === String(targetCmsgId))) return true;
              const mCallId = m.metadata?.call_id || m.metadata?.callId;
              return callId && mCallId && String(callId) === String(mCallId);
            })) {
              nextState[cidKey] = currentList.map((m) => {
                const matchCmsg = targetCmsgId && (String(m?.clientMessageId) === String(targetCmsgId) || String(m?.id) === String(targetCmsgId));
                const matchCallId = callId && (m?.metadata?.call_id || m?.metadata?.callId) && String(callId) === String(m?.metadata?.call_id || m?.metadata?.callId);
                if (matchCmsg || matchCallId) {
                  return {
                    ...m,
                    ...formatted,
                    isOptimistic: false,
                  };
                }
                return m;
              });
              return;
            }

            // 3. Otherwise append new message
            nextState[cidKey] = [...currentList, formatted];
          });

          return nextState;
        });
      } catch (err) {
        console.error('[Messages] handleNewMessage error:', err);
      }
    };

    const handleMessagePinned = (data) => {
      // CHANGES
      const convId = data?.conversation_id;
      // CHANGES
      const msgId = data?.message_id;
      // CHANGES
      // Pin status is private: only update if pinned by the current user
      // CHANGES
      if (!isSameUserId(data?.pinned_by, currentUserId)) {
        // CHANGES
        return;
      // CHANGES
      }
      const currentActive = activeIdRef.current;
      const targetKeys = new Set();
      if (convId) targetKeys.add(convId);
      if (currentActive && (String(currentActive) === String(convId) || isMatchingConversation(currentActive, convId))) {
        targetKeys.add(currentActive);
      }
      if (msgId && targetKeys.size > 0) {
        setMessagesState((prev) => {
          let hasChanges = false;
          const nextState = { ...prev };
          targetKeys.forEach((key) => {
            const list = prev[key];
            if (Array.isArray(list)) {
              hasChanges = true;
              nextState[key] = list.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      isPinned: true,
                      pinnedBy: data.pinned_by,
                      pinnedAt: data.message?.pinned_at || new Date().toISOString(),
                    }
                  : m
              );
            }
          });
          return hasChanges ? nextState : prev;
        });
      }
    };

    const handleMessageUnpinned = (data) => {
      const convId = data?.conversation_id;
      const msgId = data?.message_id;
      // Pin status is private: only update if unpinned by the current user
      if (!isSameUserId(data?.unpinned_by, currentUserId)) {
        return;
      }
      const currentActive = activeIdRef.current;
      const targetKeys = new Set();
      if (convId) targetKeys.add(convId);
      if (currentActive && (String(currentActive) === String(convId) || isMatchingConversation(currentActive, convId))) {
        targetKeys.add(currentActive);
      }
      if (msgId && targetKeys.size > 0) {
        setMessagesState((prev) => {
          let hasChanges = false;
          const nextState = { ...prev };
          targetKeys.forEach((key) => {
            const list = prev[key];
            if (Array.isArray(list)) {
              hasChanges = true;
              nextState[key] = list.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      isPinned: false,
                      pinnedBy: null,
                      pinnedAt: null,
                    }
                  : m
              );
            }
          });
          return hasChanges ? nextState : prev;
        });
      }
    };

    const handleMessageEdited = (data) => {
      try {
        // #livekit - Safely extract conversation ID and message ID
        const convId = data?.conversation_id || data?.message?.conversation_id || data?.message?.conversationId;
        const msgId = data?.message_id || data?.message?.id;
        const newMsg = data?.message;
        if (!msgId && !newMsg) return;

      const targetCmsgId = newMsg?.client_message_id || newMsg?.clientMessageId;
      const targetCallId = newMsg?.metadata?.call_id || newMsg?.metadata?.callId || newMsg?.call_id || data?.call_id;

      setMessagesState((prev) => {
        let hasChanges = false;
        const nextState = { ...prev };

        Object.keys(nextState).forEach((key) => {
          const list = nextState[key];
          if (!Array.isArray(list)) return;
          const msgIdx = list.findIndex((m) => {
            if (!m) return false;
            if (msgId && String(m.id) === String(msgId)) return true;
            if (targetCmsgId && (String(m.clientMessageId) === String(targetCmsgId) || String(m.id) === String(targetCmsgId))) return true;
            if (targetCallId) {
              const mMeta = m.metadata || {};
              const mCallId = mMeta.call_id || mMeta.callId || m.call_id;
              if (mCallId && String(mCallId) === String(targetCallId)) return true;
            }
            return false;
          });
          if (msgIdx !== -1) {
            hasChanges = true;
            const m = list[msgIdx];
            const updated = [...list];
            updated[msgIdx] = {
              ...m,
              text: newMsg?.text ?? m.text,
              // #livekit - preserve and update call event metadata & durations
              attachmentName: newMsg?.attachment_name ?? newMsg?.attachmentName ?? m.attachmentName,
              attachmentSize: newMsg?.attachment_size ?? newMsg?.attachmentSize ?? m.attachmentSize,
              attachmentType: newMsg?.attachment_type ?? newMsg?.attachmentType ?? m.attachmentType,
              metadata: newMsg?.metadata ?? m.metadata,
              senderId: newMsg?.sender_id || newMsg?.senderId || m.senderId,
              senderName: newMsg?.sender_name || newMsg?.senderName || m.senderName,
              recipientId: newMsg?.recipient_id || newMsg?.recipientId || m.recipientId,
              recipientName: newMsg?.recipient_name || newMsg?.recipientName || m.recipientName,
              createdAt: newMsg?.created_at || newMsg?.createdAt || m.createdAt,
              timestamp: newMsg?.timestamp || m.timestamp,
              isEdited: Boolean(newMsg?.is_edited ?? m.isEdited),
              editedAt: newMsg?.edited_at || m.editedAt,
            };
            nextState[key] = updated;
          }
        });

        // #livekit - If this was a call message and wasn't found in existing lists, append it to matching conversation key(s)
        if (!hasChanges && (newMsg?.attachment_type === 'call' || newMsg?.message_type === 'call' || newMsg?.attachmentType === 'call')) {
          const formatted = normalizeMessageFromBackend(newMsg);
          if (formatted) {
            const currentActiveId = activeIdRef.current;
            const targetKeys = new Set();
            if (currentActiveId && (String(currentActiveId) === String(convId) || isMatchingConversation(currentActiveId, convId))) {
              targetKeys.add(currentActiveId);
            }
            if (convId) {
              targetKeys.add(convId);
            }
            if (convId && (convId.startsWith('dm_') || convId.startsWith('conv_dm_'))) {
              const parts = parseDmParticipants(convId);
              if (parts.length === 2) {
                const sorted = [String(parts[0]), String(parts[1])].sort();
                const canonicalDm = `dm_${sorted[0]}_${sorted[1]}`;
                targetKeys.add(canonicalDm);
                targetKeys.add(`conv_${canonicalDm}`);
                if (currentActiveId && isMatchingConversation(currentActiveId, canonicalDm)) {
                  targetKeys.add(currentActiveId);
                }
              }
            }
            const editSender = newMsg?.sender_id || newMsg?.senderId || newMsg?.metadata?.initiator_id;
            const editRecip = newMsg?.recipient_id || newMsg?.recipientId || newMsg?.metadata?.recipient_id;
            if (editSender && editRecip) {
              const sorted = [String(editSender), String(editRecip)].sort();
              const canonicalDm = `dm_${sorted[0]}_${sorted[1]}`;
              targetKeys.add(canonicalDm);
              targetKeys.add(`conv_${canonicalDm}`);
              if (currentActiveId && isMatchingConversation(currentActiveId, canonicalDm)) {
                targetKeys.add(currentActiveId);
              }
            }
            if (activeCall?.roomName && (String(activeCall.roomName) === String(convId) || isMatchingConversation(activeCall.roomName, convId))) {
              targetKeys.add(activeCall.roomName);
              if (currentActiveId) targetKeys.add(currentActiveId);
            }
            if (activeCall?.conversation?.id && (String(activeCall.conversation.id) === String(convId) || isMatchingConversation(activeCall.conversation.id, convId))) {
              targetKeys.add(activeCall.conversation.id);
              if (currentActiveId) targetKeys.add(currentActiveId);
            }
            targetKeys.forEach((key) => {
              const currentList = nextState[key] || [];
              if (!currentList.some((m) => m && (String(m.id) === String(formatted.id) || (targetCmsgId && String(m.clientMessageId) === String(targetCmsgId))))) {
                nextState[key] = [...currentList, formatted];
                hasChanges = true;
              }
            });
          }
        }

        return hasChanges ? nextState : prev;
      });

      // #livekit - Also update conversation snippet in left panel
      if (convId && newMsg?.text) {
        setConversations((prev) =>
          prev.map((c) => {
            const isMatch =
              String(c.id) === String(convId) ||
              isMatchingConversation(c.id, convId) ||
              (activeCall?.roomName && isMatchingConversation(c.id, activeCall.roomName)) ||
              (activeCall?.conversation?.id && isMatchingConversation(c.id, activeCall.conversation.id));
            if (isMatch) {
              return {
                ...c,
                lastMessage: newMsg.text,
                lastMessageRaw: newMsg.text,
                lastMessageAt: newMsg.created_at || new Date().toISOString(),
                time: 'Just now',
              };
            }
            return c;
          })
        );
      }
    } catch (err) {
      console.error('[Messages] handleMessageEdited error:', err);
    }
  };

    // CHANGES
    const handleMessageDeleted = (data) => {
      // CHANGES
      const convId = data?.conversation_id;
      // CHANGES
      const msgId = data?.message_id;
      // CHANGES
      const deleteType = data?.delete_type;
      // CHANGES
      const deletedBy = data?.deleted_by;
      // CHANGES
      if (!convId || !msgId) return;

      // CHANGES
      setMessagesState((prev) => {
        // CHANGES
        const list = prev[convId] || [];
        // CHANGES
        if (deleteType === 'for_everyone') {
          // CHANGES
          setConversations((cPrev) =>
            // CHANGES
            cPrev.map((c) => {
              // CHANGES
              if (c.id === convId) {
                // CHANGES
                const lastMsg = list.length > 0 ? list[list.length - 1] : null;
                // CHANGES
                if (lastMsg && lastMsg.id === msgId) {
                  // CHANGES
                  return { ...c, lastMessage: '🚫 This message was deleted' };
                // CHANGES
                }
              // CHANGES
              }
              // CHANGES
              return c;
            // CHANGES
            })
          // CHANGES
          );
          // CHANGES
          return {
            // CHANGES
            ...prev,
            // CHANGES
            [convId]: list.map((m) =>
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
                    file: null,
                    // CHANGES
                    attachmentUrl: null,
                    // CHANGES
                    attachmentName: null,
                    // CHANGES
                    attachmentType: null,
                    // CHANGES
                    reactions: [],
                  // CHANGES
                  }
                // CHANGES
                : m
            // CHANGES
            ),
          // CHANGES
          };
        // CHANGES
        } else {
          // CHANGES
          const cid = String(currentUserId || '').toLowerCase();
          // CHANGES
          if (String(deletedBy || '').toLowerCase() === cid) {
            // CHANGES
            const updated = list.filter((m) => m.id !== msgId);
            // CHANGES
            const newLast = updated.length > 0 ? updated[updated.length - 1] : null;
            // CHANGES
            setConversations((cPrev) =>
              // CHANGES
              cPrev.map((c) => {
                // CHANGES
                if (c.id === convId) {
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
            return {
              // CHANGES
              ...prev,
              // CHANGES
              [convId]: updated,
            // CHANGES
            };
          // CHANGES
          }
          // CHANGES
          return prev;
        // CHANGES
        }
      // CHANGES
      });
    // CHANGES
    };

    const handleReactionUpdated = (data) => {
      const convId = data?.conversation_id;
      const msgId = data?.message_id;
      const reactions = data?.reactions;
      if (!convId || !msgId || !Array.isArray(reactions)) return;

      setMessagesState((prev) => {
        const list = prev[convId] || [];
        return {
          ...prev,
          [convId]: list.map((m) =>
            m.id === msgId
              ? {
                  ...m,
                  reactions: reactions.map((r) => ({
                    id: r.id,
                    messageId: r.message_id || r.messageId,
                    userId: r.user_id || r.userId,
                    userName: r.user_name || r.userName || 'User',
                    emoji: r.emoji,
                    createdAt: r.created_at || r.createdAt,
                  })),
                }
              : m
          ),
        };
      });
    };

    const handleUserPresence = (data) => {
      if (!data || !data.user_id) return;
      const targetUid = String(data.user_id).trim().toLowerCase();
      const isAdmin = Boolean(data.is_admin) || ['admin', 'admin_01', 'super_admin', 'superadmin', '0'].includes(targetUid);
      const isOnline = data.status === 'online';

      setConversations((prev) =>
        prev.map((c) => {
          const otherMember = c.members?.find((m) => {
            const mid = String(m?.id || m?.employee_id || (typeof m === 'string' ? m : '')).toLowerCase();
            return mid && mid !== String(currentUserId).toLowerCase();
          });
          const otherPid = String(c.otherParticipantId || (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id) || '').toLowerCase();
          const isTargetAdmin = isAdmin && (['admin', 'admin_01', 'super_admin', 'superadmin', '0'].includes(otherPid) || String(c.name || '').toLowerCase().includes('admin') || c.role === 'Super Administrator');
          const isTargetUser = otherPid === targetUid || String(c.name || '').toLowerCase() === targetUid;

          if (isTargetAdmin || isTargetUser) {
            return { ...c, online: isOnline };
          }
          return c;
        })
      );
    };

    const handleMessagesRead = (payload) => {
      const convId = payload?.conversation_id;
      if (!convId) return;
      if (payload?.reader_id && isSameUserId(payload.reader_id, currentUserId)) {
        return;
      }
      setMessagesState((prev) => {
        let anyChanged = false;
        const nextState = { ...prev };
        Object.keys(prev).forEach((k) => {
          if (k === convId || isMatchingConversation(k, convId)) {
            const list = prev[k];
            if (Array.isArray(list) && list.length > 0) {
              const updated = list.map((m) => {
                const sid = String(m?.senderId || m?.sender_id || '').toLowerCase();
                const cid = String(currentUserId || '').toLowerCase();
                const isSenderMatch = isSameUserId(sid, cid);
                if (isSenderMatch) {
                  // For group read receipts, only show blue double ticks when all members have read
                  if (payload.is_all_read === false) {
                    if (m.status !== 'delivered' && m.status !== 'seen') {
                      anyChanged = true;
                      return {
                        ...m,
                        status: 'delivered',
                        deliveredAt: payload?.read_at || new Date().toISOString(),
                      };
                    }
                  } else {
                    if (!m.isRead || m.status !== 'seen') {
                      anyChanged = true;
                      return {
                        ...m,
                        isRead: true,
                        status: 'seen',
                        readAt: payload?.read_at || new Date().toISOString(),
                      };
                    }
                  }
                }
                return m;
              });
              if (anyChanged) nextState[k] = updated;
            }
          }
        });
        return anyChanged ? nextState : prev;
      });
    };

    const unsubNew = realtimeMessageService.on('new_message', handleNewMessage);

    const handleMessagesDelivered = (payload) => {
      const convId = payload?.conversation_id;
      if (!convId) return;
      if (payload?.delivered_to && isSameUserId(payload.delivered_to, currentUserId)) {
        return;
      }
      setMessagesState((prev) => {
        let anyChanged = false;
        const nextState = { ...prev };
        Object.keys(prev).forEach((k) => {
          if (k === convId || isMatchingConversation(k, convId)) {
            const list = prev[k];
            if (Array.isArray(list) && list.length > 0) {
              const updated = list.map((m) => {
                const sid = String(m?.senderId || m?.sender_id || '').toLowerCase();
                const cid = String(currentUserId || '').toLowerCase();
                const isSenderMatch = isSameUserId(sid, cid);
                if (isSenderMatch && (!m.status || m.status === 'sent') && !m.isRead) {
                  anyChanged = true;
                  return {
                    ...m,
                    status: 'delivered',
                    deliveredAt: payload?.delivered_at || new Date().toISOString(),
                  };
                }
                return m;
              });
              if (anyChanged) nextState[k] = updated;
            }
          }
        });
        return anyChanged ? nextState : prev;
      });
    };

    const unsubRead = realtimeMessageService.on('messages_read', handleMessagesRead);
    const unsubDelivered = realtimeMessageService.on('messages_delivered', handleMessagesDelivered);
    const unsubPin = realtimeMessageService.on('message_pinned', handleMessagePinned);
    const unsubUnpin = realtimeMessageService.on('message_unpinned', handleMessageUnpinned);
    const unsubEdit = realtimeMessageService.on('message_edited', handleMessageEdited);
    const unsubDelete = realtimeMessageService.on('message_deleted', handleMessageDeleted);
    const unsubReaction = realtimeMessageService.on('reaction_updated', handleReactionUpdated);
    const unsubPresence = realtimeMessageService.on('user_presence', handleUserPresence);

    // #livekit - New conversation created (e.g. 1-to-1 call auto-converted to group)
    const handleNewConversation = (data) => {
      if (!data) return;
      const conv = data?.conversation || data;
      if (!conv || !conv.id) return;
      setConversations((prev) => {
        if (prev.some((c) => String(c.id) === String(conv.id))) return prev;
        const normalized = typeof normalizeConversationFromBackend === 'function'
          ? normalizeConversationFromBackend(conv, currentUserId)
          : (messageService.normalizeConversationFromBackend ? messageService.normalizeConversationFromBackend(conv, currentUserId) : conv);
        return [normalized, ...prev];
      });
      refreshConversationsQuietly();
    };
    const unsubNewConv = realtimeMessageService.on('new_conversation', handleNewConversation);

    // #livekit - Authoritative call end synchronization across caller and receiver
    const handleCallEndedEvent = (dataOrEvent) => {
      const data = dataOrEvent?.detail || dataOrEvent;
      const targetCid = data?.conversationId || data?.conversation_id;
      const targetRoom = data?.roomName || data?.room_name;
      const targetCallId = data?.callId || data?.call_id;

      // Optimistically flip any matching active/scheduled meeting cards in state to ended
      setMessagesState((prev) => {
        let changed = false;
        const next = { ...prev };
        Object.keys(next).forEach((k) => {
          const list = next[k];
          if (!Array.isArray(list)) return;
          const updated = list.map((m) => {
            const isCallMsg = m?.messageType === 'call' || m?.attachmentType === 'call';
            if (!isCallMsg) return m;
            const meta = m.metadata || {};
            const mCallId = meta.call_id || meta.callId;
            const mRoom = meta.room_name || meta.roomName;
            const isMatch =
              (targetCallId && String(mCallId) === String(targetCallId)) ||
              (targetRoom && String(mRoom) === String(targetRoom)) ||
              (targetCid && (String(k) === String(targetCid) || isMatchingConversation(k, targetCid)));
            if (isMatch && (meta.status !== 'ended' || (m.text && m.text.includes('(active)')))) {
              changed = true;
              const durSec = Number(data?.duration || meta.duration || 0);
              const hours = Math.floor(durSec / 3600);
              const minutes = Math.floor((durSec % 3600) / 60);
              const seconds = durSec % 60;
              const durClock = hours > 0
                ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
                : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
              const callTypeLabel = (meta.callType === 'video' || meta.call_type === 'video') ? 'Video Call' : 'Audio Call';
              const formattedText = durSec > 0 ? `${callTypeLabel} · ${durClock}` : `${callTypeLabel} ended`;

              return {
                ...m,
                text: formattedText,
                attachmentSize: durSec,
                metadata: {
                  ...meta,
                  status: 'ended',
                  duration: durSec,
                  duration_formatted: data?.duration ? durClock : meta.duration_formatted,
                },
              };
            }
            return m;
          });
          if (changed) {
            next[k] = updated;
          }
        });
        return changed ? next : prev;
      });

      // Refetch messages from backend to get fresh database state and any new system messages
      const currentActiveId = activeIdRef.current;
      const isCurrentActiveTarget =
        currentActiveId &&
        (
          !targetCid && !targetRoom ? true :
          (
            (targetCid && (String(currentActiveId) === String(targetCid) || isMatchingConversation(currentActiveId, targetCid))) ||
            (targetRoom && (String(currentActiveId) === String(targetRoom) || isMatchingConversation(currentActiveId, targetRoom)))
          )
        );

      if (currentActiveId && isCurrentActiveTarget) {
        messageService.getMessages(currentActiveId, currentUserId).then((fresh) => {
          if (Array.isArray(fresh)) {
            setMessagesState((prev) => ({
              ...prev,
              [currentActiveId]: fresh.map((m) => normalizeMessageFromBackend(m) || m),
            }));
          }
        }).catch(() => {});
      }
      refreshConversationsQuietly();
    };

    window.addEventListener('mpx_call_ended', handleCallEndedEvent);
    window.addEventListener('mpx_meeting_status_updated', handleCallEndedEvent);
    const unsubCallEnd = realtimeMessageService.on('call_end', handleCallEndedEvent);
    const unsubConfEnd = realtimeMessageService.on('conference_end', handleCallEndedEvent);
    const unsubMeetingUpdated = realtimeMessageService.on('meeting_status_updated', handleCallEndedEvent);

    return () => {
      unsubNew();
      // CHANGES
      unsubRead();
      if (typeof unsubDelivered === 'function') unsubDelivered();
      unsubPin();
      unsubUnpin();
      unsubEdit();
      unsubDelete();
      unsubReaction();
      unsubPresence();
      if (typeof unsubNewConv === 'function') unsubNewConv();
      window.removeEventListener('mpx_call_ended', handleCallEndedEvent);
      window.removeEventListener('mpx_meeting_status_updated', handleCallEndedEvent);
      if (typeof unsubCallEnd === 'function') unsubCallEnd();
      if (typeof unsubConfEnd === 'function') unsubConfEnd();
      if (typeof unsubMeetingUpdated === 'function') unsubMeetingUpdated();
    };
  // CHANGES
  }, [currentUserId, dispatch, refreshConversationsQuietly, handleMarkAsRead]);

  const activeConversation = useMemo(() => {
    if (!activeId) return null;
    const found = conversations.find((c) => c.id === activeId);
    if (found) {
      // CHANGES
      const isSelf = Boolean(found.is_self || found.type === 'self' || String(found.id).startsWith('self_'));
      // CHANGES
      return isSelf ? { ...found, name: selfDisplayName } : found;
    // CHANGES
    }

    const isSelf = String(activeId).startsWith('self_') || activeId === 'self';
    if (isSelf) {
      return {
        id: activeId,
        // CHANGES
        name: selfDisplayName,
        role: 'Message yourself',
        department: 'Personal',
        lastMessage: 'Personal notes & messages',
        time: 'Just now',
        unread: 0,
        online: true,
        isDeactivated: false,
        avatar: user?.avatar || null,
        type: 'self',
        is_self: true,
        members: [{ id: currentUserId, name: currentUserName, avatar: user?.avatar || null }],
      };
    }
    return null;
  // CHANGES
  }, [conversations, activeId, currentUserId, currentUserName, user?.avatar, selfDisplayName]);

  const currentMessages = useMemo(() => {
    if (!activeId) return [];
    const list = messagesState[activeId];
    return Array.isArray(list) ? list : [];
  }, [messagesState, activeId]);

  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState({});

  const handleLoadMoreMessages = useCallback(async (convId) => {
    const targetId = convId || activeIdRef.current;
    if (!targetId || loadingOlder) return;
    const currentList = messagesState[targetId] || [];
    if (currentList.length === 0) return;

    const validServerMsgs = currentList.filter((m) => m && m.id && typeof m.id === 'number');
    if (validServerMsgs.length === 0) return;
    const oldestId = Math.min(...validServerMsgs.map((m) => m.id));
    if (!oldestId || !isFinite(oldestId)) return;

    setLoadingOlder(true);
    try {
      const older = await messageService.getMessages(targetId, currentUserId, { beforeId: oldestId, limit: 50 });
      if (Array.isArray(older)) {
        if (older.length < 50) {
          setHasMoreOlder((prev) => ({ ...prev, [targetId]: false }));
        }
        if (older.length > 0) {
          setMessagesState((prev) => {
            const existing = prev[targetId] || [];
            const existingIds = new Set(existing.map((m) => String(m.id)));
            const newOlder = older.filter((m) => !existingIds.has(String(m.id)));
            return {
              ...prev,
              [targetId]: [...newOlder, ...existing],
            };
          });
        }
      }
    } catch (err) {
      console.warn('Failed to load older messages:', err);
    } finally {
      setLoadingOlder(false);
    }
  }, [currentUserId, messagesState, loadingOlder]);

  // #livekit - Calling system modal states
  const [isCallHistoryOpen, setIsCallHistoryOpen] = useState(false);
  const [isMeetingSchedulerOpen, setIsMeetingSchedulerOpen] = useState(false);
  const [schedulerTargetConversation, setSchedulerTargetConversation] = useState(null);
  const [isNewConferenceModalOpen, setIsNewConferenceModalOpen] = useState(false);

  const handleOpenMeetingScheduler = useCallback((targetConv = null) => {
    // #livekit - Strictly respect targetConv: null for general header scheduler, conversation for group chat scheduler
    const validConv = targetConv && typeof targetConv === 'object' && targetConv.id && !targetConv.nativeEvent && !targetConv._reactName ? targetConv : null;
    setSchedulerTargetConversation(validConv);
    setIsMeetingSchedulerOpen(true);
  }, []);

  // #livekit - Refresh conversations and messages when a meeting is scheduled
  useEffect(() => {
    const handleScheduled = (e) => {
      refreshConversationsQuietly();
      if (e?.detail?.conversationId && activeId === e.detail.conversationId) {
        messageService.getMessages(e.detail.conversationId, currentUserId).then((msgs) => {
          if (Array.isArray(msgs)) {
            setMessagesState((prev) => ({
              ...prev,
              [e.detail.conversationId]: msgs,
            }));
          }
        }).catch(() => {});
      }
    };
    window.addEventListener('mpx_meeting_scheduled', handleScheduled);
    return () => window.removeEventListener('mpx_meeting_scheduled', handleScheduled);
  }, [activeId, currentUserId, refreshConversationsQuietly]);




  // #livekit - Synchronize chat history and conversation snippets whenever a call ends or conference is linked
  useEffect(() => {
    const handleCallEndedEvent = (e) => {
      try {
        refreshConversationsQuietly();
        const targetCids = Array.from(new Set([
          e?.detail?.conversation_id,
          e?.detail?.conversationId,
          e?.detail?.room_name,
          e?.detail?.roomName,
          activeId,
        ].filter(Boolean)));
        targetCids.forEach((cid) => {
          messageService.getMessages(cid, currentUserId).then((msgs) => {
            if (Array.isArray(msgs)) {
              setMessagesState((prev) => ({
                ...prev,
                [cid]: msgs,
                ...(activeId && isMatchingConversation(cid, activeId) ? { [activeId]: msgs } : {}),
              }));
            }
          }).catch(() => {});
        });
      } catch (err) {
        console.error('[Messages] handleCallEndedEvent error:', err);
      }
    };
    window.addEventListener('mpx_call_ended', handleCallEndedEvent);
    return () => window.removeEventListener('mpx_call_ended', handleCallEndedEvent);
  }, [activeId, currentUserId, refreshConversationsQuietly]);

  // #livekit - Start an individual call or group conference (delegated to application-level CallContext)
  const handleStartCall = useCallback((callType = 'audio', conv) => {
    const targetConv = conv || activeConversation;
    if (!targetConv || !targetConv.id) return;
    startCall(callType, targetConv);
  }, [activeConversation, startCall]);

  // #livekit - Join scheduled meeting from scheduler modal (delegated to application-level CallContext)
  const handleJoinScheduledMeeting = useCallback((meeting) => {
    if (!meeting) return;
    const roomIdentifier = String(meeting.room_name || meeting.meeting_link || `meeting_${meeting.id}`);
    const hostId = meeting.host_id || meeting.hostId || meeting.organizer_id;
    const hostName = meeting.host_name || meeting.hostName || meeting.organizer_name || 'Meeting Host';
    startCall(meeting.call_type || 'video', {
      id: roomIdentifier,
      roomName: roomIdentifier,
      name: meeting.title || 'Scheduled Conference',
      title: meeting.title || 'Scheduled Conference',
      isConference: true,
      type: 'conference',
      callMode: 'conference',
      hostId,
      hostName,
      other_participant_name: hostName,
      ...meeting,
    });
  }, [startCall]);

  // #livekit - Start new instant conference with selected colleagues (delegated to application-level CallContext)
  const handleStartNewConference = useCallback((selectedEmployeeIds, conferenceTitle = 'Group Conference', callType = 'video') => {
    if (!selectedEmployeeIds || selectedEmployeeIds.length === 0) return;
    const roomIdentifier = `conf_${Date.now()}`;
    const myIdLower = String(currentUserId).toLowerCase();
    const invitedIds = selectedEmployeeIds.filter((id) => String(id).toLowerCase() !== myIdLower);
    startCall(callType || 'video', {
      id: roomIdentifier,
      roomName: roomIdentifier,
      name: conferenceTitle,
      title: conferenceTitle,
      isConference: true,
      type: 'conference',
      callMode: 'conference',
      participant_ids: invitedIds,
      members: invitedIds,
    });
  }, [currentUserId, startCall]);

  // CHANGES
  const extractUploadErrorMessage = (error) => {
    // CHANGES
    if (!error) return 'Upload failed. Please try again.';
    // CHANGES
    const data = error?.response?.data;
    // CHANGES
    if (data?.detail) {
      // CHANGES
      if (typeof data.detail === 'string') return data.detail;
      // CHANGES
      if (Array.isArray(data.detail) && data.detail.length > 0) {
        // CHANGES
        return data.detail.map((d) => d?.msg || (typeof d === 'string' ? d : JSON.stringify(d))).join(', ');
      // CHANGES
      }
      // CHANGES
      if (typeof data.detail === 'object') {
        // CHANGES
        return data.detail.message || JSON.stringify(data.detail);
      // CHANGES
      }
    // CHANGES
    }
    // CHANGES
    if (data?.message && typeof data.message === 'string') return data.message;
    // CHANGES
    if (error?.response?.status === 413) return 'File size exceeds maximum allowed limit.';
    // CHANGES
    if (error?.response?.status === 415) return 'Unsupported file format.';
    // CHANGES
    if (error?.code === 'ECONNABORTED' || (typeof error?.message === 'string' && error.message.toLowerCase().includes('timeout'))) {
      // CHANGES
      return 'Upload timed out. Please check your connection and retry.';
    // CHANGES
    }
    // CHANGES
    if (error?.message && typeof error.message === 'string') return error.message;
    // CHANGES
    return 'Upload failed. Please try again.';
  // CHANGES
  };

  // Send a message (with optional file attachment and reply)
  const handleSendMessage = async (payload) => {
    if (!activeId) return;

    const text = typeof payload === 'string' ? payload : payload?.text || '';
    const file = typeof payload === 'object' ? payload?.file : null;
    const replyToId = typeof payload === 'object' ? payload?.replyToId : null;
    const mentions = typeof payload === 'object' ? payload?.mentions : undefined;
    // CHANGES
    const incomingAttachmentUrl = typeof payload === 'object' ? payload?.attachmentUrl : null;
    // CHANGES
    const incomingAttachmentName = typeof payload === 'object' ? payload?.attachmentName : null;
    // CHANGES
    const incomingAttachmentType = typeof payload === 'object' ? payload?.attachmentType : null;
    // CHANGES
    const incomingAttachmentSize = typeof payload === 'object' ? payload?.attachmentSize : undefined;

    // CHANGES
    if (!text?.trim() && !file && !incomingAttachmentUrl) return;

    // CHANGES
    const activeConv = conversations.find((c) => String(c.id) === String(activeId));
    // CHANGES
    const isSelf = Boolean(
      // CHANGES
      activeConv?.is_self ||
      // CHANGES
      activeConv?.type === 'self' ||
      // CHANGES
      String(activeId).startsWith('self_')
    // CHANGES
    );
    // CHANGES
    const isGroupOrCommunity = Boolean(
      // CHANGES
      activeConv?.type === 'group' ||
      // CHANGES
      activeConv?.type === 'community' ||
      // CHANGES
      String(activeId).startsWith('group_') ||
      // CHANGES
      String(activeId).startsWith('comm_')
    // CHANGES
    );

    // CHANGES
    let recipientId = isGroupOrCommunity ? undefined : (activeConv?.other_participant_id || activeConv?.otherParticipantId);
    // CHANGES
    let recipientName = isGroupOrCommunity ? undefined : activeConv?.name;

    if (isSelf) {
      recipientId = currentUserId;
      recipientName = currentUserName;
    } else if (!recipientId && activeConv?.members?.length > 0 && !isGroupOrCommunity) {
      const other = activeConv.members.find(
        (m) => !isSameUserId(m.id, currentUserId)
      );
      if (other) {
        recipientId = other.id;
        recipientName = other.name;
      }
    } else if (!recipientId && !isGroupOrCommunity && !isSelf && (String(activeId).startsWith('dm_') || String(activeId).startsWith('conv_dm_'))) {
      const parts = parseDmParticipants(activeId);
      if (parts.length === 2) {
        let partner = null;
        if (isSameUserId(parts[0], currentUserId)) {
          partner = parts[1];
        } else if (isSameUserId(parts[1], currentUserId)) {
          partner = parts[0];
        }
        if (partner) {
          recipientId = partner;
        }
      }
    }

    // CHANGES
    const clientMessageId =
      // CHANGES
      (typeof payload === 'object' && (payload?.clientMessageId || payload?.client_message_id)) ||
      // CHANGES
      `cmsg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    try {
      // CHANGES
      let abortController = null;
      if (file) {
        setIsUploading(true);
        // CHANGES
        setUploadProgress(0);
        // CHANGES
        abortController = new AbortController();
        // CHANGES
        uploadControllersRef.current[clientMessageId] = abortController;
      }

      let fileObj = null;
      let fileUrl = null;
      let fileType = null;
      let fileName = null;
      let fileSize = null;
      let messageType = 'text';

      if (file) {
        fileUrl = URL.createObjectURL(file);
        fileName = file.name || 'attachment';
        fileType = file.type || '';
        fileSize = file.size || 0;
        if (fileType.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
          messageType = 'image';
        } else if (fileType.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(fileName)) {
          messageType = 'video';
        } else if (fileType.includes('zip') || /\.(zip|rar|7z|tar|gz)$/i.test(fileName)) {
          messageType = 'zip';
        } else {
          messageType = 'document';
        }
        fileObj = {
          id: null,
          name: fileName,
          type: fileType,
          size: fileSize,
          url: fileUrl,
        };
      // CHANGES
      } else if (incomingAttachmentUrl) {
        // CHANGES
        fileUrl = incomingAttachmentUrl;
        // CHANGES
        fileName = incomingAttachmentName || 'attachment';
        // CHANGES
        fileType = incomingAttachmentType || '';
        // CHANGES
        fileSize = incomingAttachmentSize || 0;
        // CHANGES
        if (fileType.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
          // CHANGES
          messageType = 'image';
        // CHANGES
        } else if (fileType.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(fileName)) {
          // CHANGES
          messageType = 'video';
        // CHANGES
        } else if (fileType.includes('zip') || /\.(zip|rar|7z|tar|gz)$/i.test(fileName)) {
          // CHANGES
          messageType = 'zip';
        // CHANGES
        } else {
          // CHANGES
          messageType = 'document';
        // CHANGES
        }
        // CHANGES
        fileObj = {
          // CHANGES
          id: null,
          // CHANGES
          name: fileName,
          // CHANGES
          type: fileType,
          // CHANGES
          size: fileSize,
          // CHANGES
          url: fileUrl,
        // CHANGES
        };
      }

      let replyObj = null;
      if (replyToId) {
        const origMsg = (messagesState[activeId] || []).find((m) => m.id === replyToId);
        if (origMsg) {
          replyObj = {
            id: origMsg.id,
            text: origMsg.text || '',
            sender: origMsg.senderName || 'User',
            type: origMsg.messageType || 'text',
          };
        }
      }

      const optimisticMsg = {
        id: clientMessageId,
        // CHANGES
        clientMessageId,
        // CHANGES
        conversationId: activeId,
        // CHANGES
        senderId: currentUserId,
        // CHANGES
        senderName: currentUserName,
        // CHANGES
        recipientId: isSelf ? currentUserId : (isGroupOrCommunity ? undefined : recipientId),
        // CHANGES
        recipientName: isSelf ? currentUserName : (isGroupOrCommunity ? undefined : recipientName),
        text: text?.trim() || '',
        messageType,
        file: fileObj,
        attachmentUrl: fileUrl,
        attachmentType: messageType !== 'text' ? messageType : fileType,
        attachmentName: fileName,
        attachmentSize: fileSize,
        // CHANGES
        status: isSelf ? 'read' : (file ? 'uploading' : 'sending'),
        isRead: Boolean(isSelf),
        timestamp: 'Just now',
        createdAt: new Date().toISOString(),
        deliveredAt: isSelf ? new Date().toISOString() : null,
        readAt: isSelf ? new Date().toISOString() : null,
        replyTo: replyObj,
        reactions: [],
        isEdited: false,
        isDeleted: false,
        isPinned: false,
        isOptimistic: true,
        // CHANGES
        isUploading: Boolean(file),
        // CHANGES
        uploadProgress: 0,
        // CHANGES
        uploadLoaded: 0,
        // CHANGES
        uploadTotal: fileSize || (file ? file.size : 0) || 0,
        // CHANGES
        uploadError: null,
        // CHANGES
        rawFile: file || null,
        // CHANGES
        rawText: text || '',
        // CHANGES
        replyToId: replyToId || null,
      };

      // Optimistically append to local message stream
      setMessagesState((prev) => ({
        ...prev,
        [activeId]: [...(prev[activeId] || []), optimisticMsg],
      }));

      // Determine snippet for conversation list
      let snippet = text?.trim();
      // CHANGES
      if (!snippet && (file || incomingAttachmentUrl)) {
        if (messageType === 'image') snippet = '📷 Photo';
        else if (messageType === 'video') snippet = '🎥 Video';
        else if (messageType === 'zip') snippet = `📦 ${fileName || 'ZIP file'}`;
        else snippet = `📄 ${fileName || 'Document'}`;
      } else if (!snippet) {
        snippet = '📎 Attachment';
      }

      // Optimistically bump conversation preview snippet in list
      setConversations((prev) => {
        const target = prev.find((c) => c.id === activeId);
        const updated = target
          ? {
            ...target,
            lastMessage: snippet,
            lastMessageAt: new Date().toISOString(),
            time: 'Just now',
            unread: 0,
          }
          : {
            id: activeId,
            // CHANGES
            name: isSelf ? selfDisplayName : (recipientName || 'Direct message'),
            lastMessage: snippet,
            lastMessageAt: new Date().toISOString(),
            time: 'Just now',
            unread: 0,
            online: true,
            type: isSelf ? 'self' : (activeConv?.type || 'direct'),
            is_self: isSelf,
            members: isSelf ? [{ id: currentUserId, name: currentUserName }] : (activeConv?.members || []),
            role: isSelf ? 'Message yourself' : (activeConv?.role || 'Direct message'),
            department: isSelf ? 'Personal' : (activeConv?.department || ''),
            isDeactivated: false,
          };
        const others = prev.filter(
          (c) => c.id !== activeId && !(isSelf && (c.is_self || c.type === 'self' || String(c.id).startsWith('self_')))
        );
        const finalList = isSelf
          ? [updated, ...others]
          : (
            others.some((o) => o.is_self || o.type === 'self' || String(o.id).startsWith('self_'))
              ? [
                  others.find((o) => o.is_self || o.type === 'self' || String(o.id).startsWith('self_')),
                  updated,
                  ...others.filter((o) => !o.is_self && o.type !== 'self' && !String(o.id).startsWith('self_')),
                ]
              : [updated, ...others]
          );
        return finalList;
      });

      // CHANGES
      const savedMsg = await messageService.sendMessage({
        // CHANGES
        conversationId: activeId,
        // CHANGES
        senderId: currentUserId,
        // CHANGES
        senderName: currentUserName,
        // CHANGES
        recipientId: isGroupOrCommunity ? undefined : recipientId,
        // CHANGES
        recipientName: isGroupOrCommunity ? undefined : recipientName,
        // CHANGES
        text,
        // CHANGES
        file,
        // CHANGES
        attachmentUrl: incomingAttachmentUrl || undefined,
        // CHANGES
        attachmentType: incomingAttachmentType || (incomingAttachmentUrl ? fileType : undefined),
        // CHANGES
        attachmentName: incomingAttachmentName || (incomingAttachmentUrl ? fileName : undefined),
        // CHANGES
        attachmentSize: incomingAttachmentSize !== undefined ? incomingAttachmentSize : undefined,
        // CHANGES
        replyToId,
        mentions,
        clientMessageId,
        // CHANGES
        signal: abortController?.signal,
        // CHANGES
        onProgress: (progressData) => {
          // CHANGES
          const pct = typeof progressData === 'object' ? progressData.percent : progressData;
          // CHANGES
          const loaded = typeof progressData === 'object' ? progressData.loaded : undefined;
          // CHANGES
          const total = typeof progressData === 'object' ? progressData.total : undefined;
          // CHANGES
          const clamped = Math.min(100, Math.max(0, Number(pct) || 0));
          // CHANGES
          setUploadProgress(clamped);
          // CHANGES
          setMessagesState((prev) => {
            // CHANGES
            const list = prev[activeId] || [];
            // CHANGES
            return {
              // CHANGES
              ...prev,
              // CHANGES
              [activeId]: list.map((m) =>
                // CHANGES
                (m && (m.id === clientMessageId || m.clientMessageId === clientMessageId))
                  // CHANGES
                  ? {
                      // CHANGES
                      ...m,
                      // CHANGES
                      uploadProgress: clamped,
                      // CHANGES
                      uploadLoaded: loaded !== undefined ? loaded : (m.uploadLoaded ?? Math.round((clamped / 100) * (m.uploadTotal || fileSize || 1))),
                      // CHANGES
                      uploadTotal: total !== undefined ? total : (m.uploadTotal || fileSize || 0),
                    // CHANGES
                    }
                  // CHANGES
                  : m
              // CHANGES
              ),
            // CHANGES
            };
          // CHANGES
          });
        // CHANGES
        },
      // CHANGES
      });

      // CHANGES
      if (file) {
        // CHANGES
        delete uploadControllersRef.current[clientMessageId];
      // CHANGES
      }

      if (savedMsg) {
        // Update/reconcile messages: replace optimistic placeholder with confirmed server message
        // CHANGES
        setMessagesState((prev) => {
          // CHANGES
          const list = prev[activeId] || [];
          // CHANGES
          const serverId = savedMsg?.id;
          // CHANGES
          const targetClientId = savedMsg?.clientMessageId || clientMessageId;
          // CHANGES
          const existsByServerId = serverId != null && list.some((m) => m && String(m.id) === String(serverId));
          // CHANGES
          if (existsByServerId) {
            // CHANGES
            // If already confirmed (e.g. by WebSocket or poll), prune leftover optimistic copy and update server item
            // CHANGES
            const updated = list
              // CHANGES
              .filter((m) => {
                // CHANGES
                if (!m) return false;
                // CHANGES
                const mClientId = m.clientMessageId || (typeof m.id === 'string' && m.id.startsWith('cmsg_') ? m.id : null);
                // CHANGES
                return !(Boolean(m.isOptimistic) && targetClientId && (String(mClientId) === String(targetClientId) || String(m.id) === String(targetClientId)));
              // CHANGES
              })
              // CHANGES
              .map((m) => {
                // CHANGES
                if (!m || String(m.id) !== String(serverId)) return m;
                // CHANGES
                return {
                  // CHANGES
                  ...m,
                  // CHANGES
                  ...savedMsg,
                  // CHANGES
                  isOptimistic: false,
                  // CHANGES
                  isUploading: false,
                  // CHANGES
                  uploadProgress: 100,
                  // CHANGES
                  uploadError: null,
                  // CHANGES
                  rawFile: null,
                  // CHANGES
                  file: savedMsg.file || m.file,
                  // CHANGES
                  attachmentUrl: savedMsg.attachmentUrl || m.attachmentUrl,
                  // CHANGES
                  attachmentName: savedMsg.attachmentName || m.attachmentName,
                  // CHANGES
                  attachmentSize: savedMsg.attachmentSize !== undefined ? savedMsg.attachmentSize : m.attachmentSize,
                  // CHANGES
                  attachmentType: savedMsg.attachmentType || m.attachmentType,
                // CHANGES
                };
              // CHANGES
              });
            // CHANGES
            return {
              // CHANGES
              ...prev,
              // CHANGES
              [activeId]: updated,
            // CHANGES
            };
          // CHANGES
          }
          // CHANGES
          // Replace optimistic placeholder with confirmed server message
          // CHANGES
          const hasOptimistic = list.some((m) => {
            // CHANGES
            if (!m) return false;
            // CHANGES
            const mClientId = m.clientMessageId || (typeof m.id === 'string' && m.id.startsWith('cmsg_') ? m.id : null);
            // CHANGES
            return (
              // CHANGES
              (Boolean(m.isOptimistic) && targetClientId && (String(mClientId) === String(targetClientId) || String(m.id) === String(targetClientId))) ||
              // CHANGES
              (typeof m.id === 'string' && m.id.startsWith('cmsg_') && (m.isOptimistic || m.isUploading))
            // CHANGES
            );
          // CHANGES
          });
          // CHANGES
          if (hasOptimistic) {
            // CHANGES
            return {
              // CHANGES
              ...prev,
              // CHANGES
              [activeId]: list.map((m) => {
                // CHANGES
                if (!m) return m;
                // CHANGES
                const mClientId = m.clientMessageId || (typeof m.id === 'string' && m.id.startsWith('cmsg_') ? m.id : null);
                // CHANGES
                const isMatch = (
                  // CHANGES
                  (Boolean(m.isOptimistic) && targetClientId && (String(mClientId) === String(targetClientId) || String(m.id) === String(targetClientId))) ||
                  // CHANGES
                  (typeof m.id === 'string' && m.id.startsWith('cmsg_') && (m.isOptimistic || m.isUploading))
                // CHANGES
                );
                // CHANGES
                if (isMatch) {
                  // CHANGES
                  const preservedStatus = (m.status === 'seen' || m.isRead) ? 'seen' : (savedMsg.status || 'sent');
                  // CHANGES
                  return {
                    // CHANGES
                    ...m,
                    // CHANGES
                    ...savedMsg,
                    // CHANGES
                    isOptimistic: false,
                    // CHANGES
                    isUploading: false,
                    // CHANGES
                    uploadProgress: 100,
                    // CHANGES
                    uploadError: null,
                    // CHANGES
                    rawFile: null,
                    // CHANGES
                    status: preservedStatus,
                    // CHANGES
                    isRead: preservedStatus === 'seen' || Boolean(savedMsg.isRead),
                    // CHANGES
                    file: savedMsg.file || m.file,
                    // CHANGES
                    attachmentUrl: savedMsg.attachmentUrl || m.attachmentUrl,
                    // CHANGES
                    attachmentName: savedMsg.attachmentName || m.attachmentName,
                    // CHANGES
                    attachmentSize: savedMsg.attachmentSize !== undefined ? savedMsg.attachmentSize : m.attachmentSize,
                    // CHANGES
                    attachmentType: savedMsg.attachmentType || m.attachmentType,
                  // CHANGES
                  };
                // CHANGES
                }
                // CHANGES
                return m;
              // CHANGES
              }),
            // CHANGES
            };
          // CHANGES
          }
          // CHANGES
          // Fallback: append if neither exists
          // CHANGES
          return {
            // CHANGES
            ...prev,
            // CHANGES
            [activeId]: [
              // CHANGES
              ...list,
              // CHANGES
              {
                // CHANGES
                ...savedMsg,
                // CHANGES
                isOptimistic: false,
                // CHANGES
                isUploading: false,
                // CHANGES
                uploadProgress: 100,
                // CHANGES
                uploadError: null,
                // CHANGES
                rawFile: null,
              // CHANGES
              },
            // CHANGES
            ],
          // CHANGES
          };
        // CHANGES
        });
      // CHANGES
      }


    } catch (error) {
      console.error('Failed to send message:', error);
      // CHANGES
      if (file) {
        // CHANGES
        delete uploadControllersRef.current[clientMessageId];
      // CHANGES
      }
      const isCancelled =
        // CHANGES
        error?.name === 'CanceledError' ||
        // CHANGES
        error?.name === 'AbortError' ||
        // CHANGES
        error?.code === 'ERR_CANCELED';
      // CHANGES
      if (!isCancelled) {
        // CHANGES
        const friendlyError = extractUploadErrorMessage(error);
        // CHANGES
        if (uploadErrorToastTimerRef.current) {
          // CHANGES
          clearTimeout(uploadErrorToastTimerRef.current);
        // CHANGES
        }
        // CHANGES
        setUploadErrorToast(friendlyError);
        // CHANGES
        uploadErrorToastTimerRef.current = setTimeout(() => {
          // CHANGES
          setUploadErrorToast(null);
        // CHANGES
        }, 4500);
        // CHANGES
        // Mark optimistic message as failed
        // CHANGES
        setMessagesState((prev) => {
          // CHANGES
          const list = prev[activeId] || [];
          // CHANGES
          const targetClientId = clientMessageId;
          // CHANGES
          return {
            // CHANGES
            ...prev,
            // CHANGES
            [activeId]: list.map((m) => {
              // CHANGES
              if (!m) return m;
              // CHANGES
              const mClientId = m.clientMessageId || (typeof m.id === 'string' && m.id.startsWith('cmsg_') ? m.id : null);
              // CHANGES
              const isMatch = Boolean(m.isOptimistic) && targetClientId && (mClientId === targetClientId || m.id === targetClientId);
              // CHANGES
              return isMatch
                // CHANGES
                ? {
                    // CHANGES
                    ...m,
                    // CHANGES
                    isUploading: false,
                    // CHANGES
                    status: 'failed',
                    // CHANGES
                    uploadError: friendlyError,
                  // CHANGES
                  }
                // CHANGES
                : m;
            // CHANGES
            }),
          // CHANGES
          };
        // CHANGES
        });
      // CHANGES
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // CHANGES
  const handleCancelUpload = (messageId) => {
    // CHANGES
    if (!messageId) return;
    // CHANGES
    const controller = uploadControllersRef.current[messageId];
    // CHANGES
    if (controller) {
      // CHANGES
      try {
        // CHANGES
        controller.abort();
      // CHANGES
      } catch {}
      // CHANGES
      delete uploadControllersRef.current[messageId];
    // CHANGES
    }
    // CHANGES
    setMessagesState((prev) => {
      // CHANGES
      const list = prev[activeId] || [];
      // CHANGES
      const updated = list.filter(
        // CHANGES
        (m) => m && m.id !== messageId && m.clientMessageId !== messageId
      // CHANGES
      );
      // CHANGES
      const newLast = updated.length > 0 ? updated[updated.length - 1] : null;
      // CHANGES
      setConversations((cPrev) =>
        // CHANGES
        cPrev.map((c) => {
          // CHANGES
          if (c.id === activeId) {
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
      return {
        // CHANGES
        ...prev,
        // CHANGES
        [activeId]: updated,
      // CHANGES
      };
    // CHANGES
    });
    // CHANGES
    setIsUploading(false);
    // CHANGES
    setUploadProgress(0);
    // CHANGES
    if (uploadErrorToastTimerRef.current) {
      // CHANGES
      clearTimeout(uploadErrorToastTimerRef.current);
    // CHANGES
    }
    // CHANGES
    setUploadErrorToast(null);
  // CHANGES
  };

  // CHANGES
  const handleRetryUpload = (failedMessage) => {
    // CHANGES
    if (!failedMessage) return;
    // CHANGES
    if (uploadErrorToastTimerRef.current) {
      // CHANGES
      clearTimeout(uploadErrorToastTimerRef.current);
    // CHANGES
    }
    // CHANGES
    setUploadErrorToast(null);
    // CHANGES
    const targetId = failedMessage.clientMessageId || failedMessage.id;
    // CHANGES
    if (uploadControllersRef.current[targetId]) {
      // CHANGES
      delete uploadControllersRef.current[targetId];
    // CHANGES
    }
    // CHANGES
    setMessagesState((prev) => ({
      // CHANGES
      ...prev,
      // CHANGES
      [activeId]: (prev[activeId] || []).filter(
        // CHANGES
        (m) => m && m.id !== targetId && m.clientMessageId !== targetId
      // CHANGES
      ),
    // CHANGES
    }));
    // CHANGES
    handleSendMessage({
      // CHANGES
      text: failedMessage.rawText || failedMessage.text || '',
      // CHANGES
      file: failedMessage.rawFile || null,
      // CHANGES
      replyToId: failedMessage.replyToId || failedMessage.replyTo?.id || null,
    // CHANGES
    });
  // CHANGES
  };

  // Edit message
  const handleEditMessage = async (messageId, newText) => {
    try {
      const updatedMsg = await messageService.editMessage(messageId, newText, currentUserId);
      setMessagesState((prev) => ({
        ...prev,
        [activeId]: (prev[activeId] || []).map((m) => (m.id === messageId ? updatedMsg : m)),
      }));

      // If this was the last message, update conversation snippet
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === activeId) {
            return { ...c, lastMessage: newText };
          }
          return c;
        })
      );
    } catch (err) {
      console.error('Failed to edit message:', err);
    }
  };

  // CHANGES
  // Delete message
  // CHANGES
  const handleDeleteMessage = async (messageId, deleteType = 'for_everyone') => {
    // CHANGES
    try {
      // CHANGES
      await messageService.deleteMessage(messageId, currentUserId, deleteType);

      // CHANGES
      if (deleteType === 'for_everyone') {
        // CHANGES
        setMessagesState((prev) => ({
          // CHANGES
          ...prev,
          // CHANGES
          [activeId]: (prev[activeId] || []).map((m) =>
            // CHANGES
            m.id === messageId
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
                  attachmentType: null,
                  // CHANGES
                  attachmentSize: null,
                // CHANGES
                }
              : m
          // CHANGES
          ),
        // CHANGES
        }));

        // CHANGES
        setConversations((prev) =>
          // CHANGES
          prev.map((c) => {
            // CHANGES
            if (c.id === activeId) {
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
        // Delete for me: remove completely from current view
        // CHANGES
        setMessagesState((prev) => {
          // CHANGES
          const updated = (prev[activeId] || []).filter((m) => m.id !== messageId);
          // CHANGES
          const newLast = updated.length > 0 ? updated[updated.length - 1] : null;
          // CHANGES
          setConversations((cPrev) =>
            // CHANGES
            cPrev.map((c) => {
              // CHANGES
              if (c.id === activeId) {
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
          return {
            // CHANGES
            ...prev,
            // CHANGES
            [activeId]: updated,
          // CHANGES
          };
        // CHANGES
        });
      // CHANGES
      }
    // CHANGES
    } catch (err) {
      console.error(`Failed to delete message ${messageId}:`, err);
      throw err;
    }
  };

  // WhatsApp-style emoji reaction toggle
  const handleToggleReaction = async (messageId, emoji) => {
    if (!messageId || !emoji) return;

    // Optimistically update reactions locally for instant visual feedback
    setMessagesState((prev) => {
      const currentList = prev[activeId] || [];
      const updatedList = currentList.map((m) => {
        if (m.id !== messageId) return m;

        const existingReactions = [...(m.reactions || [])];
        const isMe = (r) => {
          const uid = String(r.userId || r.user_id || '').toLowerCase();
          const cur = String(currentUserId || '').toLowerCase();
          return (
            uid === cur ||
            (isSuperAdmin && ['admin', 'admin_01', '0'].includes(uid))
          );
        };

        const myEmojiIndex = existingReactions.findIndex(
          (r) => isMe(r) && r.emoji === emoji
        );

        if (myEmojiIndex >= 0) {
          // Clicking same emoji removes that user's reaction
          existingReactions.splice(myEmojiIndex, 1);
        } else {
          // Add new emoji reaction (user can add multiple different reactions)
          existingReactions.push({
            id: `temp_${Date.now()}_${Math.random()}`,
            messageId,
            userId: String(currentUserId),
            userName: currentUserName,
            emoji,
          });
        }

        return {
          ...m,
          reactions: existingReactions,
        };
      });

      return {
        ...prev,
        [activeId]: updatedList,
      };
    });

    try {
      const res = await messageService.toggleReaction(
        messageId,
        emoji,
        currentUserId,
        currentUserName
      );

      if (res && Array.isArray(res.reactions)) {
        const normalized = res.reactions.map((r) => ({
          id: r.id,
          messageId: r.message_id || r.messageId,
          userId: String(r.user_id || r.userId || ''),
          userName: r.user_name || r.userName || 'User',
          emoji: r.emoji,
          createdAt: r.created_at || r.createdAt,
        }));

        setMessagesState((prev) => {
          const currentList = prev[activeId] || [];
          return {
            ...prev,
            [activeId]: currentList.map((m) =>
              m.id === messageId ? { ...m, reactions: normalized } : m
            ),
          };
        });
      }
    } catch (error) {
      console.error('Failed to toggle reaction on message:', error);
      // Revert on error by refetching latest messages
      const msgs = await messageService.getMessages(activeId, currentUserId);
      setMessagesState((prev) => ({
        ...prev,
        [activeId]: msgs,
      }));
    }
  };

  // Pin message
  const handlePinMessage = async (messageId) => {
    try {
      setMessagesState((prev) => {
        const currentList = prev[activeId] || [];
        return {
          ...prev,
          [activeId]: currentList.map((m) =>
            m.id === messageId
              ? { ...m, isPinned: true, pinnedBy: currentUserId, pinnedAt: new Date().toISOString() }
              : m
          ),
        };
      });
      const updated = await messageService.pinMessage(messageId, currentUserId);
      setMessagesState((prev) => {
        const currentList = prev[activeId] || [];
        return {
          ...prev,
          [activeId]: currentList.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  ...updated,
                  isPinned: true,
                  pinnedAt: updated?.pinnedAt || m.pinnedAt || new Date().toISOString(),
                }
              : m
          ),
        };
      });
    } catch (err) {
      console.error('Failed to pin message:', err);
      const msgs = await messageService.getMessages(activeId, currentUserId);
      setMessagesState((prev) => ({ ...prev, [activeId]: msgs }));
      throw err;
    }
  };

  // Unpin message
  const handleUnpinMessage = async (messageId) => {
    try {
      setMessagesState((prev) => {
        const currentList = prev[activeId] || [];
        return {
          ...prev,
          [activeId]: currentList.map((m) =>
            m.id === messageId
              ? { ...m, isPinned: false, pinnedBy: null, pinnedAt: null }
              : m
          ),
        };
      });
      const updated = await messageService.unpinMessage(messageId, currentUserId);
      setMessagesState((prev) => {
        const currentList = prev[activeId] || [];
        return {
          ...prev,
          // CHANGES
          [activeId]: currentList.map((m) => (m.id === messageId ? { ...m, ...updated, isPinned: false, pinnedBy: null, pinnedAt: null } : m)),
        };
      });
    } catch (err) {
      console.error('Failed to unpin message:', err);
      const msgs = await messageService.getMessages(activeId, currentUserId);
      setMessagesState((prev) => ({ ...prev, [activeId]: msgs }));
      throw err;
    }
  };

  // Forward message
  const handleForwardMessage = async (messageId, targetConversationIds) => {
    try {
      const forwardedMessages = await messageService.forwardMessage(messageId, {
        senderId: currentUserId,
        senderName: currentUserName,
        targetConversationIds,
      });

      if (forwardedMessages && forwardedMessages.length > 0) {
        forwardedMessages.forEach((fMsg) => {
          if (fMsg.conversationId === activeId) {
            setMessagesState((prev) => {
              const currentList = prev[activeId] || [];
              if (currentList.some((m) => m.id === fMsg.id)) return prev;
              return {
                ...prev,
                [activeId]: [...currentList, fMsg],
              };
            });
          }
        });
        loadConversations();
      }
      return forwardedMessages;
    } catch (err) {
      console.error('Failed to forward message:', err);
      throw err;
    }
  };

  // CHANGES
  // Delete conversation
  // CHANGES
  const handleDeleteConversation = async (conversationId) => {
    // CHANGES
    try {
      // CHANGES
      const conv = conversations.find((c) => String(c.id) === String(conversationId));
      // CHANGES
      const isSelf = Boolean(
        // CHANGES
        conv?.is_self ||
        // CHANGES
        conv?.type === 'self' ||
        // CHANGES
        String(conversationId).startsWith('self_')
      // CHANGES
      );

      // CHANGES
      if (conv?.type === 'community') {
        // CHANGES
        const commId = conv.communityId || String(conversationId).replace(/^conv_/, '');
        // CHANGES
        await handleDeleteCommunity(commId);
        // CHANGES
        return;
      // CHANGES
      }

      // CHANGES
      await messageService.deleteConversation(conversationId, currentUserId);

      // CHANGES
      // Clean up localStorage for this conversation
      // CHANGES
      try {
        // CHANGES
        const cleared = JSON.parse(localStorage.getItem('mpx_cleared_chats') || '{}');
        // CHANGES
        delete cleared[conversationId];
        // CHANGES
        localStorage.setItem('mpx_cleared_chats', JSON.stringify(cleared));

        // CHANGES
        const pinned = JSON.parse(localStorage.getItem('mpx_pinned_chats') || '[]');
        // CHANGES
        const updatedPinned = pinned.filter((id) => id !== String(conversationId));
        // CHANGES
        localStorage.setItem('mpx_pinned_chats', JSON.stringify(updatedPinned));
      // CHANGES
      } catch { }

      // CHANGES
      if (isSelf) {
        // CHANGES
        // For self chat, deleting clears all messages while keeping the container intact
        // CHANGES
        setMessagesState((prev) => ({
          // CHANGES
          ...prev,
          // CHANGES
          [conversationId]: [],
        // CHANGES
        }));
        // CHANGES
        setConversations((prev) =>
          // CHANGES
          prev.map((c) =>
            // CHANGES
            String(c.id) === String(conversationId)
              // CHANGES
              ? {
                  // CHANGES
                  ...c,
                  // CHANGES
                  lastMessage: 'Personal notes & messages',
                  // CHANGES
                  lastMessageAt: null,
                  // CHANGES
                  unread: 0,
                // CHANGES
                }
              : c
          // CHANGES
          )
        // CHANGES
        );
        // CHANGES
        return;
      // CHANGES
      }

      // CHANGES
      const targetPartnerId = conv?.other_participant_id ? String(conv.other_participant_id).toLowerCase() : null;
      // CHANGES
      setConversations((prev) =>
        // CHANGES
        prev.filter((c) => {
          // CHANGES
          if (String(c.id) === String(conversationId)) return false;
          // CHANGES
          if (targetPartnerId && c.type === 'direct' && c.other_participant_id) {
            // CHANGES
            if (String(c.other_participant_id).toLowerCase() === targetPartnerId) return false;
          // CHANGES
          }
          // CHANGES
          return true;
        // CHANGES
        })
      // CHANGES
      );
      setActiveId((prevActive) => {
        // CHANGES
        if (!prevActive) return null;
        // CHANGES
        if (String(prevActive) === String(conversationId)) return null;
        // CHANGES
        if (targetPartnerId) {
          // CHANGES
          const activeConv = conversations.find((c) => String(c.id) === String(prevActive));
          // CHANGES
          if (activeConv?.type === 'direct' && String(activeConv.other_participant_id || '').toLowerCase() === targetPartnerId) {
            // CHANGES
            return null;
          // CHANGES
          }
        // CHANGES
        }
        // CHANGES
        return prevActive;
      // CHANGES
      });
      // CHANGES
      setMessagesState((prev) => {
        // CHANGES
        const copy = { ...prev };
        // CHANGES
        delete copy[conversationId];
        // CHANGES
        return copy;
      // CHANGES
      });
    // CHANGES
    } catch (err) {
      // CHANGES
      console.error('Failed to delete conversation:', err);
      // CHANGES
      const errorMsg = err?.response?.data?.detail || 'Failed to delete conversation. Please try again.';
      // CHANGES
      setUploadErrorToast(errorMsg);
      // CHANGES
      throw err;
    // CHANGES
    }
  // CHANGES
  };

  // Delete multiple conversations (Batch delete)
  const handleDeleteConversations = async (conversationIds) => {
    if (!Array.isArray(conversationIds) || conversationIds.length === 0) return;

    const idSet = new Set(conversationIds.map(String));
    const activeWasDeleted = activeId && idSet.has(String(activeId));

    for (const cid of conversationIds) {
      try {
        const conv = conversations.find((c) => String(c.id) === String(cid));
        const isSelf = Boolean(
          conv?.is_self ||
          conv?.type === 'self' ||
          String(cid).startsWith('self_')
        );

        if (conv?.type === 'community') {
          const commId = conv.communityId || String(cid).replace(/^conv_/, '');
          await messageService.deleteCommunity(commId, currentUserId);
        } else {
          await messageService.deleteConversation(cid, currentUserId);
        }

        // Clean up localStorage for this conversation
        try {
          const cleared = JSON.parse(localStorage.getItem('mpx_cleared_chats') || '{}');
          delete cleared[cid];
          localStorage.setItem('mpx_cleared_chats', JSON.stringify(cleared));

          const pinned = JSON.parse(localStorage.getItem('mpx_pinned_chats') || '[]');
          const updatedPinned = pinned.filter((id) => id !== String(cid));
          localStorage.setItem('mpx_pinned_chats', JSON.stringify(updatedPinned));

          const favs = JSON.parse(localStorage.getItem('mpx_favorite_chats') || '[]');
          const updatedFavs = favs.filter((id) => id !== String(cid));
          localStorage.setItem('mpx_favorite_chats', JSON.stringify(updatedFavs));
        } catch {}
      } catch (err) {
        console.error(`Failed to delete conversation ${cid}:`, err);
      }
    }

    // CHANGES
    const targetPartnerIds = new Set(
      // CHANGES
      conversationIds
        // CHANGES
        .map((cid) => conversations.find((c) => String(c.id) === String(cid))?.other_participant_id)
        // CHANGES
        .filter(Boolean)
        // CHANGES
        .map((id) => String(id).toLowerCase())
    // CHANGES
    );

    // CHANGES
    setFavoriteChatIds((prev) => prev.filter((id) => !idSet.has(String(id))));

    // CHANGES
    setConversations((prev) =>
      // CHANGES
      prev
        // CHANGES
        .filter((c) => {
          // CHANGES
          const isSelf = Boolean(
            // CHANGES
            c.is_self || c.type === 'self' || String(c.id).startsWith('self_')
          // CHANGES
          );
          // CHANGES
          if (isSelf) return true;
          // CHANGES
          if (idSet.has(String(c.id))) return false;
          // CHANGES
          if (targetPartnerIds.size > 0 && c.type === 'direct' && c.other_participant_id) {
            // CHANGES
            if (targetPartnerIds.has(String(c.other_participant_id).toLowerCase())) return false;
          // CHANGES
          }
          // CHANGES
          return true;
        // CHANGES
        })
        // CHANGES
        .map((c) => {
          // CHANGES
          const isSelf = Boolean(
            // CHANGES
            c.is_self || c.type === 'self' || String(c.id).startsWith('self_')
          // CHANGES
          );
          // CHANGES
          if (isSelf && idSet.has(String(c.id))) {
            // CHANGES
            return {
              // CHANGES
              ...c,
              // CHANGES
              lastMessage: 'Personal notes & messages',
              // CHANGES
              lastMessageAt: null,
              // CHANGES
              unread: 0,
            // CHANGES
            };
          // CHANGES
          }
          // CHANGES
          return c;
        // CHANGES
        })
    // CHANGES
    );

    // CHANGES
    setMessagesState((prev) => {
      // CHANGES
      const copy = { ...prev };
      // CHANGES
      for (const cid of conversationIds) {
        // CHANGES
        const isSelf = String(cid).startsWith('self_') || cid === 'self' || cid === 'conv_self_chat';
        // CHANGES
        if (isSelf) {
          // CHANGES
          copy[cid] = [];
        // CHANGES
        } else {
          // CHANGES
          delete copy[cid];
        // CHANGES
        }
      // CHANGES
      }
      // CHANGES
      return copy;
    // CHANGES
    });

    // CHANGES
    const activeConv = activeId ? conversations.find((c) => String(c.id) === String(activeId)) : null;
    // CHANGES
    const activePartnerMatches = Boolean(
      // CHANGES
      activeConv?.type === 'direct' &&
      // CHANGES
      activeConv?.other_participant_id &&
      // CHANGES
      targetPartnerIds.has(String(activeConv.other_participant_id).toLowerCase())
    // CHANGES
    );
    // CHANGES
    if (activeWasDeleted || activePartnerMatches) {
      // CHANGES
      setActiveId(null);
    // CHANGES
    }
  };

  // Clear conversation messages
  const handleClearChat = (conversationId) => {
    const clearedTimestamp = new Date().toISOString();
    try {
      const existing = JSON.parse(localStorage.getItem('mpx_cleared_chats') || '{}');
      existing[conversationId] = clearedTimestamp;
      localStorage.setItem('mpx_cleared_chats', JSON.stringify(existing));
    } catch (e) {
      console.error('Failed to save cleared chat to localStorage:', e);
    }

    setMessagesState((prev) => ({
      ...prev,
      [conversationId]: [],
    }));

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
            ...c,
            lastMessage: 'Chat cleared',
            unread: 0,
          }
          : c
      )
    );
  };

  // Create community
  const handleCreateCommunity = async ({ name, description, image, memberIds, groupIds }) => {
    try {
      const newCommunity = await messageService.createCommunity({
        name,
        description,
        image,
        memberIds,
        groupIds,
        createdBy: currentUserId,
        creatorName: currentUserName,
      });

      await loadConversations();

      const targetId = newCommunity?.id || newCommunity?.conversation_id;
      if (targetId) {
        setActiveId(targetId);
      }
      setIsCreateCommunityOpen(false);
    } catch (err) {
      console.error('Failed to create community:', err);
      throw err;
    }
  };

  // Open Community Info Modal
  const handleOpenCommunityInfo = (communityOrConv) => {
    if (!communityOrConv) return;
    setSelectedCommunityForInfo(communityOrConv);
    setIsCommunityInfoOpen(true);
  };

  // Handle Community Updated
  const handleCommunityUpdated = async (updatedData) => {
    try {
      await refreshConversationsQuietly();
      if (selectedCommunityForInfo) {
        setSelectedCommunityForInfo((prev) => ({ ...prev, ...updatedData }));
      }
    } catch (err) {
      console.error('Failed to update community state:', err);
    }
  };

  // Leave Community
  const handleLeaveCommunity = async (communityId) => {
    try {
      const cleanCommId = String(communityId).replace(/^conv_/, '');
      const possibleIds = [cleanCommId, `conv_${cleanCommId}`, String(communityId)];

      setActiveId((prev) => (prev && possibleIds.includes(String(prev)) ? null : prev));

      setConversations((prev) =>
        prev.filter((c) => !possibleIds.includes(String(c.id)) && !possibleIds.includes(String(c.communityId)))
      );

      setIsCommunityInfoOpen(false);
      setSelectedCommunityForInfo(null);

      await messageService.leaveCommunity(cleanCommId, currentUserId);
      await loadConversations();
    } catch (err) {
      console.error('Failed to leave community:', err);
      await loadConversations();
      throw err;
    }
  };

  // Delete Community
  const handleDeleteCommunity = async (communityId) => {
    try {
      const cleanCommId = String(communityId).replace(/^conv_/, '');
      const possibleIds = [cleanCommId, `conv_${cleanCommId}`, String(communityId)];

      // Immediately clear active conversation if deleting current
      setActiveId((prev) => (prev && possibleIds.includes(String(prev)) ? null : prev));

      // Immediately remove the deleted community from conversations state and unlink associated groups
      setConversations((prev) =>
        prev
          .filter((c) => {
            const isPrimaryComm = possibleIds.includes(String(c.id));
            const isCommType = (c.type === 'community' || c.conversation_type === 'community') && possibleIds.includes(String(c.communityId));
            return !isPrimaryComm && !isCommType;
          })
          .map((c) => {
            if (possibleIds.includes(String(c.communityId))) {
              return { ...c, communityId: null, community_id: null };
            }
            return c;
          })
      );

      // Clean up localStorage for this community conversation
      try {
        const cleared = JSON.parse(localStorage.getItem('mpx_cleared_chats') || '{}');
        possibleIds.forEach((id) => delete cleared[id]);
        localStorage.setItem('mpx_cleared_chats', JSON.stringify(cleared));

        const pinned = JSON.parse(localStorage.getItem('mpx_pinned_chats') || '[]');
        const updatedPinned = pinned.filter((id) => !possibleIds.includes(String(id)));
        localStorage.setItem('mpx_pinned_chats', JSON.stringify(updatedPinned));
      } catch { }

      // Clean up messages state
      setMessagesState((prev) => {
        const copy = { ...prev };
        possibleIds.forEach((id) => delete copy[id]);
        return copy;
      });

      setIsCommunityInfoOpen(false);
      setSelectedCommunityForInfo(null);

      await messageService.deleteCommunity(cleanCommId, currentUserId);
      await loadConversations();
    } catch (err) {
      console.error('Failed to delete community:', err);
      await loadConversations();
      throw err;
    }
  };

  // Select employee for direct message
  const handleSelectEmployee = async (employee) => {
    if (!employee) return;
    const recipientEmpId = employee.employeeId || employee.id;
    const recipientName = employee.name;
    if (!recipientEmpId || !currentUserId) return;

    // If current user is selected, switch to self-conversation
    if (isSameUserId(recipientEmpId, currentUserId)) {
      const selfConv = conversations.find(
        (c) => c.is_self || c.type === 'self' || String(c.id).startsWith('self_')
      );
      if (selfConv) {
        setActiveId(selfConv.id);
        setIsNewChatModalOpen(false);
        return;
      }
    }

    // Bilateral matching: Verify both recipient and current user are participants
    const existingConv = conversations.find((c) => {
      if (c.type === 'group' || c.type === 'community' || c.type === 'self' || c.is_self) return false;
      if (
        String(c.id).startsWith('group_') ||
        String(c.id).startsWith('comm_') ||
        String(c.id).startsWith('conv_comm_') ||
        String(c.id).startsWith('self_')
      ) {
        return false;
      }

      // Check explicit members array if present
      if (Array.isArray(c.members) && c.members.length > 0) {
        const hasRecipient = c.members.some((m) => isSameUserId(m?.id || m?.employee_id, recipientEmpId));
        const hasCurrentUser = c.members.some((m) => isSameUserId(m?.id || m?.employee_id, currentUserId));
        if (hasRecipient && hasCurrentUser) {
          return true;
        }
        return false;
      }

      // Check other_participant_id and parseDmParticipants for conversation ID encoding
      const otherPid = c.other_participant_id || c.otherParticipantId;
      if (otherPid && isSameUserId(otherPid, recipientEmpId)) {
        if (String(c.id).startsWith('dm_') || String(c.id).startsWith('conv_dm_')) {
          const parts = parseDmParticipants(c.id);
          if (parts.length === 2) {
            const hasCurrentUser = isSameUserId(parts[0], currentUserId) || isSameUserId(parts[1], currentUserId);
            const hasRecipient = isSameUserId(parts[0], recipientEmpId) || isSameUserId(parts[1], recipientEmpId);
            return hasCurrentUser && hasRecipient;
          }
        }
        return true;
      }

      // Check conversation ID dm_a_b directly
      if (String(c.id).startsWith('dm_') || String(c.id).startsWith('conv_dm_')) {
        const parts = parseDmParticipants(c.id);
        if (parts.length === 2) {
          const hasCurrentUser = isSameUserId(parts[0], currentUserId) || isSameUserId(parts[1], currentUserId);
          const hasRecipient = isSameUserId(parts[0], recipientEmpId) || isSameUserId(parts[1], recipientEmpId);
          return hasCurrentUser && hasRecipient;
        }
      }

      return false;
    });

    if (existingConv) {
      setActiveId(existingConv.id);
      setIsNewChatModalOpen(false);
      return;
    }

    try {
      const conv = await messageService.createDirectConversation({
        currentUserId,
        currentUserName,
        recipientId: recipientEmpId,
        recipientName,
      });

      if (conv && conv.id) {
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === conv.id || isMatchingConversation(c.id, conv.id));
          if (exists) {
            return prev.map((c) => (c.id === conv.id || isMatchingConversation(c.id, conv.id) ? { ...c, ...conv } : c));
          }
          return [conv, ...prev];
        });

        setActiveId(conv.id);
      }
      setIsNewChatModalOpen(false);
    } catch (err) {
      console.error('Failed to create direct conversation:', err);
    }
  };

  // #livekit - Open corresponding conversation when message icon is clicked on incoming call popup
  const handleOpenIncomingCallChat = useCallback(async (incoming) => {
    if (!incoming) return;

    // Dismiss incoming call popup without accepting or rejecting the call
    setIncomingCall(null);

    const isConference = Boolean(
      incoming.call_mode === 'conference' ||
      incoming.type === 'conference_invite' ||
      incoming.type === 'conference' ||
      (incoming.member_ids && incoming.member_ids.length > 1) ||
      incoming.title ||
      incoming.conference_name ||
      !incoming.recipient_id
    );

    if (isConference) {
      // Find matching group conversation
      const targetCid =
        incoming.conversation_id ||
        incoming.conversationId ||
        incoming.room_name ||
        incoming.roomName;

      if (targetCid) {
        const matched = conversations.find(
          (c) => String(c.id) === String(targetCid) || isMatchingConversation(c.id, targetCid)
        );
        if (matched) {
          setActiveId(matched.id);
          if (Number(matched.unread) > 0) {
            handleMarkAsRead(matched.id);
          }
        } else {
          setActiveId(targetCid);
        }
      }
    } else {
      // 1-to-1 Call: Find or open DM conversation with caller
      const callerEmpId = incoming.caller_id || incoming.callerId;
      const callerName = incoming.caller_name || incoming.callerName || 'Colleague';
      const convId = incoming.conversation_id || incoming.conversationId;

      // 1. Try finding conversation by conversationId first if provided
      let matched = convId
        ? conversations.find(
            (c) => String(c.id) === String(convId) || isMatchingConversation(c.id, convId)
          )
        : null;

      // 2. Try finding by other_participant_id or members
      if (!matched && callerEmpId) {
        matched = conversations.find((c) => {
          if (c.type === 'group' || c.type === 'community' || c.type === 'self' || c.is_self) return false;
          const otherPid = c.other_participant_id || c.otherParticipantId;
          if (otherPid && isSameUserId(otherPid, callerEmpId)) {
            return true;
          }
          if (
            c.members?.some((m) => isSameUserId(m?.id || m?.employee_id, callerEmpId)) &&
            c.members?.some((m) => isSameUserId(m?.id || m?.employee_id, currentUserId))
          ) {
            return true;
          }
          return false;
        });
      }

      if (matched) {
        setActiveId(matched.id);
        if (Number(matched.unread) > 0) {
          handleMarkAsRead(matched.id);
        }
      } else if (callerEmpId) {
        // Use existing handleSelectEmployee to locate or create DM conversation
        await handleSelectEmployee({
          employeeId: callerEmpId,
          name: callerName,
          avatar: incoming.caller_avatar || incoming.callerAvatar,
        });
      }
    }
  }, [conversations, handleSelectEmployee, handleMarkAsRead]); // #livekit

  // Create new group
  const handleCreateGroup = async ({ name, memberIds }) => {
    try {
      const newGroup = await messageService.createGroup({
        name,
        memberIds,
        createdBy: currentUserId,
        creatorName: currentUserName,
      });

      setConversations((prev) => [newGroup, ...prev]);
      setActiveId(newGroup.id);
      setIsNewGroupModalOpen(false);
    } catch (err) {
      console.error('Failed to create group:', err);
      throw err;
    }
  };

  // Open Employee Chat Profile Modal (1-to-1 conversation)
  const handleOpenEmployeeProfile = (employeeId, conv) => {
    const targetConv = conv || activeConversation;
    if (
      targetConv?.is_self ||
      targetConv?.type === 'self' ||
      String(targetConv?.id || '').startsWith('self_')
    ) {
      return;
    }
    setSelectedEmployeeForProfile({
      employeeId,
      conversation: targetConv,
    });
    setIsEmployeeProfileOpen(true);
  };

  // Open Group Info Modal
  const handleOpenGroupInfo = (groupOrConv) => {
    const group = groupOrConv || activeConversation;
    if (!group) return;
    setSelectedGroupForModal(group);
    setIsGroupInfoOpen(true);
  };

  // Open Add Group Member Modal
  const handleOpenAddMember = (groupOrConv) => {
    const group = groupOrConv || activeConversation;
    if (!group) return;
    setSelectedGroupForModal(group);
    setIsAddGroupMemberOpen(true);
  };

  // Handle Group Members Added
  const handleGroupMembersAdded = async () => {
    await loadConversations();
  };

  // Exit group
  const handleExitGroup = async (groupId) => {
    try {
      await messageService.exitGroup(groupId, currentUserId);
      setConversations((prev) => prev.filter((c) => c.id !== groupId));
      setActiveId((prev) => (prev === groupId ? null : prev));
      setMessagesState((prev) => {
        const copy = { ...prev };
        delete copy[groupId];
        return copy;
      });
      setIsGroupInfoOpen(false);
      setSelectedGroupForModal(null);
      await loadConversations();
    } catch (err) {
      console.error('Failed to exit group:', err);
      await loadConversations();
      throw err;
    }
  };

  // Close active chat
  const handleCloseChat = () => {
    setActiveId(null);
  };

  const handleOpenNewChat = (tab = 'direct') => {
    if (tab === 'group') {
      setIsNewGroupModalOpen(true);
    } else {
      setIsNewChatModalOpen(true);
    }
  };

  const handleOpenNewGroup = () => {
    setIsNewGroupModalOpen(true);
  };

  // CHANGES
  const handleSelectFile = useCallback((file) => {
    if (!file) return;
    const targetConvId = file.conversation_id || file.conversationId;
    const targetMsgId = file.message_id || file.messageId || file.id;

    if (targetConvId) {
      setActiveId(targetConvId);
      const target = conversations.find((c) => c.id === targetConvId || isMatchingConversation(c.id, targetConvId));
      if (target && Number(target.unread) > 0) {
        handleMarkAsRead(targetConvId);
      }
    }
    if (targetMsgId) {
      setHighlightMessageId(targetMsgId);
    }
  }, [conversations, handleMarkAsRead]);

  const handleNavigateToMessage = useCallback((msgId, targetConvId) => {
    if (!msgId) return;
    if (targetConvId) {
      const matched = conversations.find((c) => String(c.id) === String(targetConvId) || isMatchingConversation(c.id, targetConvId));
      const effectiveConvId = matched ? matched.id : targetConvId;
      if (String(effectiveConvId) !== String(activeId)) {
        setActiveId(effectiveConvId);
        if (matched && Number(matched.unread) > 0) {
          handleMarkAsRead(effectiveConvId);
        }
      }
    }
    setHighlightMessageId(null);
    setTimeout(() => {
      setHighlightMessageId(msgId);
    }, 60);
  }, [conversations, activeId, handleMarkAsRead]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const query = searchQuery.toLowerCase();
    return conversations.filter((c) => {
      // CHANGES
      const isSelf = Boolean(c.is_self || c.type === 'self' || String(c.id).startsWith('self_'));
      // CHANGES
      const effectiveName = isSelf ? selfDisplayName : c.name;
      // CHANGES
      const nameMatch = effectiveName?.toLowerCase().includes(query) || (isSelf && 'message yourself'.includes(query));
      const lastMsgMatch = c.lastMessage?.toLowerCase().includes(query);
      const msgs = messagesState[c.id] || [];
      const textMatch = msgs.some((m) => m.text?.toLowerCase().includes(query));
      return Boolean(nameMatch || lastMsgMatch || textMatch);
    });
  // CHANGES
  }, [conversations, searchQuery, messagesState, selfDisplayName]);

  if (loadingConversations && conversations.length === 0 && !conversationError) {
    return <PageSkeleton type="generic" />;
  }

  return (
    <div className="h-screen supports-[height:100dvh]:h-[100dvh] w-full flex flex-col bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 overflow-hidden selection:bg-primary-500 selection:text-white transition-colors duration-200 animate-fade-in">
      <div className="flex-1 min-h-0 overflow-hidden flex bg-white dark:bg-slate-900 w-full h-full">
        <ConversationList
          conversations={filteredConversations}
          activeId={activeId}
          conversationError={conversationError}
          onRetryConversations={loadConversations}
          onSelectConversation={(cid) => {
            setActiveId(cid);
            setHighlightMessageId(null);
            const target = conversations.find((c) => c.id === cid || isMatchingConversation(c.id, cid));
            if (target && Number(target.unread) > 0) {
              handleMarkAsRead(cid);
            }
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchFiles={searchFiles}
          onSelectFile={handleSelectFile}
          onOpenNewChat={handleOpenNewChat}
          onOpenNewGroup={handleOpenNewGroup}
          onOpenNewCommunity={() => setIsCreateCommunityOpen(true)}
          onOpenCommunityInfo={handleOpenCommunityInfo}
          onClearChat={handleClearChat}
          onDeleteConversation={handleDeleteConversation}
          onDeleteConversations={handleDeleteConversations}
          onLeaveCommunity={handleLeaveCommunity}
          onDeleteCommunity={handleDeleteCommunity}
          currentUserId={currentUserId}
          currentUser={user}
          onOpenMyProfile={() => setIsMyProfileOpen(true)}
          favoriteChatIds={favoriteChatIds}
          onToggleFavorite={handleToggleFavorite}
          attendanceList={attendanceList}
          onGoToDashboard={handleGoToDashboard}



        />
        <ChatWindow
          conversation={activeConversation}
          messages={currentMessages}
          onSendMessage={handleSendMessage}
          onEditMessage={handleEditMessage}
          onDeleteMessage={handleDeleteMessage}
          onDeleteConversation={handleDeleteConversation}
          onToggleReaction={handleToggleReaction}
          onPinMessage={handlePinMessage}
          onUnpinMessage={handleUnpinMessage}
          onForwardMessage={handleForwardMessage}
          conversations={conversations}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          currentUser={user}
          onOpenNewChat={handleOpenNewChat}
          onOpenCommunityInfo={handleOpenCommunityInfo}
          onLeaveCommunity={handleLeaveCommunity}
          onDeleteCommunity={handleDeleteCommunity}
          onCloseChat={handleCloseChat}
          onClearChat={handleClearChat}
          onToggleFavorite={handleToggleFavorite}
          isFavorite={favoriteChatIds.includes(String(activeId))}
          onOpenGroupInfo={handleOpenGroupInfo}
          onExitGroup={handleExitGroup}
          onAddMember={handleOpenAddMember}
          onOpenEmployeeProfile={handleOpenEmployeeProfile}
          attendanceList={attendanceList}
          isUploading={isUploading}
          uploadProgress={uploadProgress}
          // CHANGES
          onCancelUpload={handleCancelUpload}
          // CHANGES
          onRetryUpload={handleRetryUpload}
          // CHANGES
          uploadErrorToast={uploadErrorToast}
          // CHANGES
          onDismissUploadErrorToast={() => setUploadErrorToast(null)}
          onMarkAsRead={handleMarkAsRead}
          highlightMessageId={highlightMessageId}
          // CHANGES
          onNavigateToMessage={handleNavigateToMessage}


          onOpenEditHistory={handleOpenEditHistory}
          onLoadMoreMessages={handleLoadMoreMessages}
          loadingOlder={loadingOlder}
          hasMoreOlder={hasMoreOlder[activeId] !== false}
        />
      </div>

      {/* 1. Direct Message Modal (1-to-1 conversation) */}
      <NewConversationModal
        isOpen={isNewChatModalOpen}
        onClose={() => setIsNewChatModalOpen(false)}
        onSelectEmployee={handleSelectEmployee}
        currentUserId={currentUserId}
        attendanceList={attendanceList}
      />

      {/* 2. Create New Group Modal (Group conversation) */}
      <CreateGroupModal
        isOpen={isNewGroupModalOpen}
        onClose={() => setIsNewGroupModalOpen(false)}
        onCreateGroup={handleCreateGroup}
        currentUserId={currentUserId}
        attendanceList={attendanceList}
      />

      {/* 3. Create Community Modal */}
      <CreateCommunityModal
        isOpen={isCreateCommunityOpen}
        onClose={() => setIsCreateCommunityOpen(false)}
        onCreateCommunity={handleCreateCommunity}
        currentUserId={currentUserId}
        attendanceList={attendanceList}
        currentUserName={currentUserName}
      />

      {/* 4. Group Info Modal */}
      <GroupInfoModal
        isOpen={isGroupInfoOpen}
        onClose={() => {
          setIsGroupInfoOpen(false);
          setSelectedGroupForModal(null);
        }}
        groupId={selectedGroupForModal?.id}
        conversation={selectedGroupForModal || activeConversation}
        currentUserId={currentUserId}
        attendanceList={attendanceList}
        currentUserName={currentUserName}
        isSuperAdmin={isSuperAdmin}
        onGroupUpdated={handleGroupMembersAdded}
        onExitGroup={handleExitGroup}
        onDeleteConversation={handleDeleteConversation}
        onAddMemberClick={(group) => {
          setSelectedGroupForModal(group);
          setIsAddGroupMemberOpen(true);
        }}
      />

      {/* 5. Add Group Member Modal */}
      <AddGroupMemberModal
        isOpen={isAddGroupMemberOpen}
        onClose={() => {
          setIsAddGroupMemberOpen(false);
        }}
        groupId={selectedGroupForModal?.id || activeConversation?.id}
        groupName={selectedGroupForModal?.name || activeConversation?.name}
        existingMembers={selectedGroupForModal?.members || activeConversation?.members || []}
        onMembersAdded={handleGroupMembersAdded}
        currentUserId={currentUserId}
        attendanceList={attendanceList}
      />

      <CommunityInfoModal
        isOpen={isCommunityInfoOpen}
        onClose={() => {
          setIsCommunityInfoOpen(false);
          setSelectedCommunityForInfo(null);
        }}
        communityId={
          selectedCommunityForInfo?.communityId ||
          selectedCommunityForInfo?.id?.replace(/^conv_/, '') ||
          selectedCommunityForInfo?.id
        }
        currentUserId={currentUserId}
        attendanceList={attendanceList}
        currentUserName={currentUserName}
        isSuperAdmin={isSuperAdmin}
        onCommunityUpdated={handleCommunityUpdated}
        onCommunityDeleted={handleDeleteCommunity}
        onCommunityLeft={handleLeaveCommunity}
      />

      {/* 6. Employee Chat Profile Details Modal (1-to-1 conversation) */}
      <EmployeeChatProfile
        isOpen={isEmployeeProfileOpen}
        onClose={() => {
          setIsEmployeeProfileOpen(false);
          setSelectedEmployeeForProfile(null);
        }}
        employeeId={selectedEmployeeForProfile?.employeeId}
        conversation={selectedEmployeeForProfile?.conversation || activeConversation}
        currentUserId={currentUserId}
        attendanceList={attendanceList}
      />

      {/* 7. My Profile Modal (Logged-in user profile & avatar edit) */}
      <MyProfileModal
        isOpen={isMyProfileOpen}
        onClose={() => setIsMyProfileOpen(false)}
        currentUser={user}
        currentUserId={currentUserId}
        attendanceList={attendanceList}
        onProfileUpdated={(updated) => {
          const newAvatar = updated?.avatar || updated?.profile_picture;
          if (newAvatar) {
            dispatch(updateUserProfile({ avatar: newAvatar, profile_picture: newAvatar }));
          }
          setConversations((prev) =>
            prev.map((c) => {
              const isSelf =
                c.isSelfChat ||
                c.is_self ||
                c.type === 'self' ||
                c.id === 'conv_self_chat' ||
                c.id === `conv_self_${currentUserId}` ||
                String(c.id).startsWith('self_');
              if (isSelf) {
                return {
                  ...c,
                  avatar: newAvatar,
                  members: (c.members || []).map((m) =>
                    String(m.id || '').toLowerCase() === String(currentUserId).toLowerCase()
                      ? { ...m, avatar: newAvatar }
                      : m
                  ),
                };
              }
              return c;
            })
          );
        }}
      />

      {/* #livekit - Call History Modal */}
      {false && (
      <CallHistoryModal
        isOpen={isCallHistoryOpen}
        onClose={() => setIsCallHistoryOpen(false)}
        onStartCall={(callType, conv) => {
          setIsCallHistoryOpen(false);
          handleStartCall(callType, conv);
        }}
        currentUserId={currentUserId}
      />

      )} {/* Meeting Scheduler Modal */}
      {false && (
        <ErrorBoundary
          fallback={
            <div className="livekit-settings-overlay" role="dialog" aria-modal="true">
              <div className="livekit-settings-modal max-w-sm p-6 bg-white rounded-2xl shadow-xl text-center space-y-3">
                <p className="text-sm font-bold text-slate-900">Meeting Scheduler Unavailable</p>
                <p className="text-xs text-slate-500">
                  An unexpected error occurred in the meeting scheduler.
                </p>
                <button
                  type="button"
                  onClick={() => setIsMeetingSchedulerOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          }
        >
          <MeetingSchedulerModal
            isOpen={isMeetingSchedulerOpen}
            onClose={() => setIsMeetingSchedulerOpen(false)}
            onJoinMeeting={(meeting) => {
              setIsMeetingSchedulerOpen(false);
              handleJoinScheduledMeeting(meeting);
            }}
            currentUserId={currentUserId}
            attendanceList={attendanceList} // #livekit
            employees={directoryEmployees.length > 0 ? directoryEmployees : reduxEmployees} // #livekit
            targetConversation={schedulerTargetConversation} // #livekit
          />
        </ErrorBoundary>
      )}

      {/* #livekit - Instant Conference Modal */}
      {false && (
        <ErrorBoundary
          fallback={
            <div className="livekit-settings-overlay" role="dialog" aria-modal="true">
              <div className="livekit-settings-modal max-w-sm p-6 bg-white rounded-2xl shadow-xl text-center space-y-3">
                <p className="text-sm font-bold text-slate-900">Conference Invitation Unavailable</p>
                <p className="text-xs text-slate-500">
                  An unexpected error occurred in the conference invitation modal.
                </p>
                <button
                  type="button"
                  onClick={() => setIsNewConferenceModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          }
        >
          <ConferenceInvitationModal
            isOpen={isNewConferenceModalOpen}
            onClose={() => setIsNewConferenceModalOpen(false)}
            onSendInvitations={(selectedIds) => {
              setIsNewConferenceModalOpen(false);
              handleStartNewConference(selectedIds);
            }}
            existingParticipantIds={[currentUserId]}
            currentUserId={currentUserId}
            title="Start Instant Conference"
            submitLabel="Start Call"
            attendanceList={attendanceList} // #livekit
            employees={directoryEmployees.length > 0 ? directoryEmployees : reduxEmployees} // #livekit
          />
        </ErrorBoundary>
      )}

      {/* Edit History Modal (Zoho Cliq Style) */}
      <EditHistoryModal
        isOpen={editHistoryModalState.isOpen}
        onClose={handleCloseEditHistory}
        message={editHistoryModalState.message}
        currentUserId={currentUserId}
      />
    </div>
  );
};

export default function SafeMessages(props) {
  return (
    <ErrorBoundary
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-white text-slate-700 p-6">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-md p-6 text-center space-y-4 border border-slate-200">
            <h3 className="text-base font-medium text-slate-800">Messages View Encountered an Error</h3>
            <p className="text-xs text-slate-500">
              A temporary issue occurred while rendering messages. Click below to reload.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Reload Messages
              </button>
            </div>
          </div>
        </div>
      }
    >
      <Messages {...props} />
    </ErrorBoundary>
  );
}

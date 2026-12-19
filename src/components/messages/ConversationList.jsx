import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  MessageSquare,
  Users,
  Globe,
  Pin,
  PinOff,
  Eraser,
  Trash2,
  LogOut,
  Settings,
  MoreVertical,
  Star,
  StarOff,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  Video,
  
  
  Archive,
  ExternalLink,
  Check,
  CheckSquare,
  AtSign,
  AlertCircle,
  RefreshCw,
} from '@/icons/pageIcons';
const Phone = () => null, Calendar = () => null; import Avatar from '../common/Avatar';
import SearchBar from '../common/SearchBar';
import ConfirmDialog from '../common/ConfirmDialog';
import { openOrFocusDashboard } from '../../utils/navigation';
import messageService from '../../services/messageService';
import { getEmployeePresenceStatus } from '../../utils/employeeStatus';
import { getConversationMentionDetails } from '../../utils/mentionHelper';

export const ConversationList = ({
  conversations = [],
  activeId,
  conversationError = null,
  onRetryConversations,
  onSelectConversation,
  searchQuery,
  onSearchChange,
  searchFiles = [],
  onSelectFile,
  onOpenNewChat,
  onOpenNewGroup,
  onOpenNewCommunity,
  onOpenCommunityInfo,
  onClearChat,
  onDeleteConversation,
  onDeleteConversations,
  onLeaveCommunity,
  onDeleteCommunity,
  currentUserId,
  favoriteChatIds: propFavoriteChatIds,
  onToggleFavorite: propToggleFavorite,
  attendanceList = [],
  onGoToDashboard,
  currentUser,
  onOpenMyProfile,
  
  
  
}) => {
  const navigate = useNavigate();

  const handleGoToDashboard = () => {
    if (onGoToDashboard) {
      onGoToDashboard();
    } else {
      openOrFocusDashboard(navigate);
    }
  };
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
    'You';
  // CHANGES
  const cleanSelfName = String(selfEmployeeName).replace(/\s*\(You\)$/i, '').trim();
  // CHANGES
  const selfDisplayName = cleanSelfName && cleanSelfName.toLowerCase() !== 'you' ? `${cleanSelfName} (You)` : 'You';
  // More options dropdown state
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef(null);
  const filterScrollRef = useRef(null);

  const handleFilterWheel = useCallback((e) => {
    if (filterScrollRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      filterScrollRef.current.scrollLeft += e.deltaY;
    }
  }, []);

  // Filter chip selection: 'all' | 'unread' | 'groups' | 'communities' | 'favorites'
  const [selectedFilter, setSelectedFilter] = useState('all');

  // Pinned chats stored in localStorage
  const [pinnedChatIds, setPinnedChatIds] = useState(() => {
    try {
      const saved = localStorage.getItem('mpx_pinned_chats');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Favorite chats stored in localStorage
  const [internalFavoriteChatIds, setInternalFavoriteChatIds] = useState(() => {
    try {
      const saved = localStorage.getItem('mpx_favorite_chats');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const favoriteChatIds = propFavoriteChatIds !== undefined ? propFavoriteChatIds : internalFavoriteChatIds;


  // Context menu state: { conv, x, y }
  const [contextMenu, setContextMenu] = useState(null);
  const contextMenuRef = useRef(null);

  // Dialog states for Clear, Delete & Leave
  const [targetChatForClear, setTargetChatForClear] = useState(null);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);

  const [targetChatForDelete, setTargetChatForDelete] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const [targetCommunityForLeave, setTargetCommunityForLeave] = useState(null);
  const [isLeaveCommunityDialogOpen, setIsLeaveCommunityDialogOpen] = useState(false);

  const [targetCommunityForDelete, setTargetCommunityForDelete] = useState(null);
  const [isDeleteCommunityDialogOpen, setIsDeleteCommunityDialogOpen] = useState(false);

  // Chat selection mode state (for multi-select and batch deletion)
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedChatIds, setSelectedChatIds] = useState([]);
  const [isBatchDeleteDialogOpen, setIsBatchDeleteDialogOpen] = useState(false);
  const [isDeletingBatch, setIsDeletingBatch] = useState(false);

  // Toggle pin/unpin for a conversation
  const handleTogglePin = (convId) => {
    setPinnedChatIds((prev) => {
      const strId = String(convId);
      const isPinned = prev.includes(strId);
      const next = isPinned ? prev.filter((id) => id !== strId) : [strId, ...prev];
      try {
        localStorage.setItem('mpx_pinned_chats', JSON.stringify(next));
      } catch (err) {
        console.error('Failed to save pinned chats to localStorage:', err);
      }
      return next;
    });
  };

  // Toggle favorite/unfavorite for a conversation
  const handleToggleFavorite = (convId) => {
    if (propToggleFavorite) {
      propToggleFavorite(convId);
      return;
    }
    setInternalFavoriteChatIds((prev) => {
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

  // Remove favorite helper
  const handleRemoveFavorite = (convId) => {
    const strId = String(convId);
    if (propToggleFavorite) {
      if (favoriteChatIds.includes(strId)) {
        propToggleFavorite(strId);
      }
    } else {
      setInternalFavoriteChatIds((prev) => {
        const next = prev.filter((id) => id !== strId);
        try {
          localStorage.setItem('mpx_favorite_chats', JSON.stringify(next));
        } catch (err) {
          console.error('Failed to save favorite chats to localStorage:', err);
        }
        return next;
      });
    }
  };

  // Handle clicking a filter chip (clicking active chip toggles back to 'all')
  const handleFilterClick = (filterKey) => {
    if (filterKey === 'all') {
      setSelectedFilter('all');
    } else {
      setSelectedFilter((prev) => (prev === filterKey ? 'all' : filterKey));
    }
  };

  // Dynamic unread-only conversation counts calculated for each filter (never total counts)
  const unreadFilterCounts = useMemo(() => {
    let unreadTotal = 0;
    let chatsUnread = 0;
    let groupsUnread = 0;
    let communitiesUnread = 0;
    let favoritesUnread = 0;

    // Deduplicate conversations ensuring at most one self conversation
    const uniqueConversations = (() => {
      const seen = new Set();
      const result = [];
      for (const c of conversations) {
        if (!c || !c.id) continue;
        const strId = String(c.id);
        if (seen.has(strId)) continue;
        const isSelf = Boolean(c.is_self || c.type === 'self' || strId.startsWith('self_'));
        if (isSelf && seen.has('__SELF_CONV__')) continue;
        if (isSelf) seen.add('__SELF_CONV__');
        seen.add(strId);
        result.push(c);
      }
      return result;
    })();

    uniqueConversations.forEach((c) => {
      const isSelf = Boolean(c.is_self || c.type === 'self' || String(c.id).startsWith('self_'));
      if (isSelf) return; // Self-chat unread is always 0 and never contributes to filter counts

      const hasUnread = Number(c.unread) > 0;
      if (hasUnread) {
        unreadTotal += 1;

        if (c.type === 'community') {
          communitiesUnread += 1;
        } else if (c.type === 'group') {
          groupsUnread += 1;
        } else {
          chatsUnread += 1;
        }

        if (favoriteChatIds.includes(String(c.id)) || Boolean(c.isFavorite || c.favorite)) {
          favoritesUnread += 1;
        }
      }
    });

    return {
      all: 0,
      unread: unreadTotal,
      chats: chatsUnread,
      groups: groupsUnread,
      communities: communitiesUnread,
      favorites: favoritesUnread,
    };
  }, [conversations, favoriteChatIds]);

  // Deduplicated conversations list
  const deduplicatedConversations = useMemo(() => {
    const seen = new Set();
    const result = [];
    for (const c of conversations) {
      if (!c || !c.id) continue;
      const strId = String(c.id);
      if (seen.has(strId)) continue;
      const isSelf = Boolean(c.is_self || c.type === 'self' || strId.startsWith('self_'));
      if (isSelf && seen.has('__SELF_CONV__')) continue;
      if (isSelf) seen.add('__SELF_CONV__');
      seen.add(strId);
      result.push(c);
    }
    return result;
  }, [conversations]);

  // Sort conversations: Message Yourself at the very top, then pinned chats, then latest activity
  const sortedConversations = useMemo(() => {
    return [...deduplicatedConversations].sort((a, b) => {
      const aIsSelf = Boolean(a.is_self || a.type === 'self' || String(a.id).startsWith('self_'));
      const bIsSelf = Boolean(b.is_self || b.type === 'self' || String(b.id).startsWith('self_'));
      if (aIsSelf && !bIsSelf) return -1;
      if (!aIsSelf && bIsSelf) return 1;

      const aPinned = pinnedChatIds.includes(String(a.id));
      const bPinned = pinnedChatIds.includes(String(b.id));
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;

      // Primary sorting by latest activity
      const getTime = (conv) => {
        const raw = conv.lastMessageAt || conv.last_message_at || conv.createdAt || conv.created_at;
        if (!raw) return 0;
        const time = new Date(raw).getTime();
        return isNaN(time) ? 0 : time;
      };

      const diff = getTime(b) - getTime(a);
      if (diff !== 0) return diff;

      // Secondary alphabetical sorting by name
      return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
    });
  }, [deduplicatedConversations, pinnedChatIds]);

  // Apply selected filter to sorted conversations in unified list
  // CHANGES
  const filteredConversations = useMemo(() => {
    // CHANGES
    return sortedConversations.filter((c) => {
      // CHANGES
      const isSelf = Boolean(c.is_self || c.type === 'self' || String(c.id).startsWith('self_'));

      // CHANGES
      if (selectedFilter === 'unread') {
        // CHANGES
        if (isSelf) return false;
        // CHANGES
        return Number(c.unread) > 0 || c.id === activeId;
      // CHANGES
      }
      // CHANGES
      if (selectedFilter === 'chats') {
        // CHANGES
        return isSelf || c.type === 'direct' || (c.type !== 'group' && c.type !== 'community');
      // CHANGES
      }
      // CHANGES
      if (selectedFilter === 'groups') {
        // CHANGES
        return !isSelf && c.type === 'group';
      // CHANGES
      }
      // CHANGES
      if (selectedFilter === 'communities') {
        // CHANGES
        return !isSelf && c.type === 'community';
      // CHANGES
      }
      // CHANGES
      if (selectedFilter === 'favorites') {
        // CHANGES
        return favoriteChatIds.includes(String(c.id)) || Boolean(c.isFavorite || c.favorite);
      // CHANGES
      }
      // CHANGES
      return true; // 'all'
    // CHANGES
    });
  // CHANGES
  }, [sortedConversations, selectedFilter, favoriteChatIds, activeId]);

  // Visible conversation IDs for Select All in selection mode
  const visibleConversationIds = useMemo(() => {
    return filteredConversations.map((c) => String(c.id));
  }, [filteredConversations]);

  const allVisibleSelected = useMemo(() => {
    return (
      visibleConversationIds.length > 0 &&
      visibleConversationIds.every((id) => selectedChatIds.includes(id))
    );
  }, [visibleConversationIds, selectedChatIds]);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedChatIds((prev) => prev.filter((id) => !visibleConversationIds.includes(id)));
    } else {
      setSelectedChatIds((prev) => Array.from(new Set([...prev, ...visibleConversationIds])));
    }
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedChatIds([]);
  };

  const handleConfirmBatchDelete = async () => {
    if (selectedChatIds.length === 0) return;
    setIsDeletingBatch(true);
    try {
      if (onDeleteConversations) {
        await onDeleteConversations(selectedChatIds);
      } else if (onDeleteConversation) {
        for (const id of selectedChatIds) {
          await onDeleteConversation(id);
        }
      }

      // Clean up local pinned and favorite chat IDs
      setPinnedChatIds((prev) => {
        const next = prev.filter((id) => !selectedChatIds.includes(String(id)));
        try {
          localStorage.setItem('mpx_pinned_chats', JSON.stringify(next));
        } catch {}
        return next;
      });

      if (favoriteChatIds.length > 0) {
        for (const id of selectedChatIds) {
          handleRemoveFavorite(id);
        }
      }

      setIsSelectionMode(false);
      setSelectedChatIds([]);
    } catch (err) {
      console.error('Failed to batch delete conversations:', err);
    } finally {
      setIsDeletingBatch(false);
      setIsBatchDeleteDialogOpen(false);
    }
  };

  // Filter search files by current searchQuery and selectedFilter tab
  const filteredFiles = useMemo(() => {
    if (!searchQuery || !searchFiles || searchFiles.length === 0) return [];
    const q = searchQuery.trim().toLowerCase();
    return searchFiles.filter((file) => {
      const fileName = (file.name || file.fileName || file.original_name || '').toLowerCase();
      // CHANGES
      if (q && !fileName.includes(q)) return false;

      // CHANGES
      if (selectedFilter === 'all') return true;
      // CHANGES
      const convType = (file.conversation_type || file.conversationType || '').toLowerCase();
      // CHANGES
      if (selectedFilter === 'chats') {
        // CHANGES
        return convType === 'direct' || (!convType.includes('group') && !convType.includes('community'));
      // CHANGES
      }
      // CHANGES
      if (selectedFilter === 'groups') {
        // CHANGES
        return convType.includes('group');
      // CHANGES
      }
      // CHANGES
      if (selectedFilter === 'communities') {
        // CHANGES
        return convType.includes('community');
      // CHANGES
      }
      // CHANGES
      if (selectedFilter === 'favorites') {
        // CHANGES
        const convId = String(file.conversation_id || file.conversationId || '');
        // CHANGES
        return favoriteChatIds.includes(convId);
      // CHANGES
      }
      // CHANGES
      return true; // 'all'
    // CHANGES
    });
  // CHANGES
  }, [searchFiles, searchQuery, selectedFilter, favoriteChatIds]);

  const formatFileDate = (dateInput) => {
    if (!dateInput) return '';
    if (typeof dateInput === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(dateInput)) {
      return dateInput;
    }
    try {
      const d = new Date(dateInput);
      if (isNaN(d.getTime())) return '';
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return '';
    }
  };

  const getFileTypeLabel = (fileName, category) => {
    const ext = (fileName || '').split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'xlsx':
      case 'xls':
      case 'csv':
        return 'Excel';
      case 'docx':
      case 'doc':
        return 'Word';
      case 'pptx':
      case 'ppt':
        return 'PowerPoint';
      case 'pdf':
        return 'PDF';
      case 'txt':
      case 'md':
      case 'rtf':
        return 'Text';
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'webp':
      case 'svg':
        return 'Image';
      case 'mp4':
      case 'mov':
      case 'avi':
      case 'mkv':
      case 'webm':
        return 'Video';
      case 'mp3':
      case 'wav':
      case 'ogg':
      case 'm4a':
        return 'Audio';
      case 'zip':
      case 'rar':
      case '7z':
      case 'tar':
      case 'gz':
        return 'Archive';
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
      case 'py':
      case 'json':
      case 'html':
      case 'css':
        return 'Code';
      default:
        if (category === 'image') return 'Image';
        if (category === 'video') return 'Video';
        if (category === 'audio') return 'Audio';
        if (ext && ext.length <= 5) return ext.toUpperCase();
        return 'Document';
    }
  };

  const formatFileSize = (bytes) => {
    const num = Number(bytes);
    if (!num || isNaN(num) || num <= 0) return '0 KB';
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${Math.round(num / 1024)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileBadge = (fileName, category) => {
    const ext = (fileName || '').split('.').pop()?.toLowerCase();
    if (['xlsx', 'xls', 'csv'].includes(ext)) {
      return {
        icon: FileSpreadsheet,
        bg: 'bg-emerald-50 dark:bg-emerald-950/60',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-200 dark:border-emerald-800/60',
      };
    }
    if (['docx', 'doc'].includes(ext)) {
      return {
        icon: FileText,
        bg: 'bg-blue-50 dark:bg-blue-950/60',
        text: 'text-blue-600 dark:text-blue-400',
        border: 'border-blue-200 dark:border-blue-800/60',
      };
    }
    if (ext === 'pdf') {
      return {
        icon: FileText,
        bg: 'bg-rose-50 dark:bg-rose-950/60',
        text: 'text-rose-600 dark:text-rose-400',
        border: 'border-rose-200 dark:border-rose-800/60',
      };
    }
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext) || category === 'image') {
      return {
        icon: ImageIcon,
        bg: 'bg-purple-50 dark:bg-purple-950/60',
        text: 'text-purple-600 dark:text-purple-400',
        border: 'border-purple-200 dark:border-purple-800/60',
      };
    }
    if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext) || category === 'video') {
      return {
        icon: Video,
        bg: 'bg-amber-50 dark:bg-amber-950/60',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-200 dark:border-amber-800/60',
      };
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
      return {
        icon: Archive,
        bg: 'bg-amber-50 dark:bg-amber-950/60',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-200 dark:border-amber-800/60',
      };
    }
    return {
      icon: FileText,
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-400',
      border: 'border-slate-200 dark:border-slate-700',
    };
  };

  // Horizontally scrollable filter chip options with unread-only counts
  // Order: All | Chats | Unread | Groups | Community | Fav
  // CHANGES
  const FILTER_OPTIONS = useMemo(() => {
    // CHANGES
    return [
      // CHANGES
      { key: 'all', label: 'All', unreadCount: 0 },
      // CHANGES
      { key: 'chats', label: 'Chats', unreadCount: unreadFilterCounts.chats },
      // CHANGES
      { key: 'unread', label: 'Unread', unreadCount: unreadFilterCounts.unread },
      // CHANGES
      { key: 'groups', label: 'Groups', unreadCount: unreadFilterCounts.groups },
      // CHANGES
      { key: 'communities', label: 'Community', unreadCount: unreadFilterCounts.communities },
      { key: 'favorites', label: 'Favorites', unreadCount: unreadFilterCounts.favorites },
    // CHANGES
    ];
  // CHANGES
  }, [unreadFilterCounts]);

  // Handle right-click context menu (clamped within viewport)
  const handleContextMenu = (e, conv) => {
    e.preventDefault();
    e.stopPropagation();

    const menuWidth = 180;
    const menuHeight = 200;
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 12);
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 12);

    setContextMenu({
      conv,
      x: Math.max(12, x),
      y: Math.max(12, y),
    });
  };

  // Close context menu on outside click or Escape key
  useEffect(() => {
    const handleDown = (e) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target)) {
        setContextMenu(null);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setContextMenu(null);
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

  // Close More options dropdown on click outside or Escape key
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setIsMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsMoreMenuOpen(false);
      }
    };
    if (isMoreMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreMenuOpen]);

  // Handle Clear Chat Confirmation
  const handleConfirmClearChat = () => {
    if (targetChatForClear && onClearChat) {
      onClearChat(targetChatForClear.id);
    }
    setIsClearDialogOpen(false);
    setTargetChatForClear(null);
  };

  // Handle Delete Chat Confirmation
  const handleConfirmDeleteChat = async () => {
    if (targetChatForDelete && onDeleteConversation) {
      const strId = String(targetChatForDelete.id);
      if (pinnedChatIds.includes(strId)) {
        setPinnedChatIds((prev) => {
          const next = prev.filter((id) => id !== strId);
          try {
            localStorage.setItem('mpx_pinned_chats', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
      if (favoriteChatIds.includes(strId)) {
        handleRemoveFavorite(strId);
      }
      await onDeleteConversation(targetChatForDelete.id);
    }
    setIsDeleteDialogOpen(false);
    setTargetChatForDelete(null);
  };

  // Handle Leave Community Confirmation
  const handleConfirmLeaveCommunity = async () => {
    if (targetCommunityForLeave && onLeaveCommunity) {
      const targetCommId = targetCommunityForLeave.communityId || targetCommunityForLeave.id;
      const strId = String(targetCommunityForLeave.id);
      if (favoriteChatIds.includes(strId)) {
        handleRemoveFavorite(strId);
      }
      await onLeaveCommunity(targetCommId);
    }
    setIsLeaveCommunityDialogOpen(false);
    setTargetCommunityForLeave(null);
  };

  // Handle Delete Community Confirmation
  const handleConfirmDeleteCommunity = async () => {
    if (targetCommunityForDelete && onDeleteCommunity) {
      const targetCommId = targetCommunityForDelete.communityId || targetCommunityForDelete.id;
      const strId = String(targetCommunityForDelete.id);
      if (pinnedChatIds.includes(strId)) {
        setPinnedChatIds((prev) => {
          const next = prev.filter((id) => id !== strId);
          try {
            localStorage.setItem('mpx_pinned_chats', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
      if (favoriteChatIds.includes(strId)) {
        handleRemoveFavorite(strId);
      }
      await onDeleteCommunity(targetCommId);
    }
    setIsDeleteCommunityDialogOpen(false);
    setTargetCommunityForDelete(null);
  };

  // Compute avatar status based on attendance data for 1-to-1 conversations
  const getAvatarStatus = (c) => {
    if (!c) return 'offline';
    if (c.is_self || c.type === 'self' || String(c.id).startsWith('self_')) {
      return null;
    }
    const statusObj = getEmployeePresenceStatus({
      conversation: c,
      attendanceList,
      currentUserId,
    });
    return statusObj.avatarStatus;
  };

  // Render a single conversation or community row
  const renderItem = (c) => {
    const isActive = c.id === activeId;
    const isSelf = Boolean(c.is_self || c.type === 'self' || String(c.id).startsWith('self_'));
    const isCommunity = !isSelf && c.type === 'community';
    const isGroup = !isSelf && !isCommunity && c.type === 'group';
    const isPinned = pinnedChatIds.includes(String(c.id));
    const isFavorite = favoriteChatIds.includes(String(c.id)) || Boolean(c.isFavorite || c.favorite);
    const isSelected = selectedChatIds.includes(String(c.id));

    const isGroupOrCommunity = isGroup || isCommunity;
    const mentionDetails = isGroupOrCommunity
      ? getConversationMentionDetails(c, currentUserId, currentUser)
      : { isMentioned: false, preview: c.lastMessage || (isSelf ? 'Personal notes & messages' : '') };
    const isUserMentioned = mentionDetails.isMentioned;
    const displayLastMessage = isSelf
      ? 'Personal notes & messages'
      : (mentionDetails.preview || c.lastMessage || '');

    const handleItemClick = () => {
      if (isSelectionMode) {
        setSelectedChatIds((prev) => {
          const strId = String(c.id);
          return prev.includes(strId)
            ? prev.filter((id) => id !== strId)
            : [...prev, strId];
        });
        return;
      }
      onSelectConversation(c.id);
    };

    const handleItemContextMenu = (e) => {
      if (isSelectionMode) {
        e.preventDefault();
        return;
      }
      handleContextMenu(e, c);
    };

    return (
      <div
        key={c.id}
        onClick={handleItemClick}
        onContextMenu={handleItemContextMenu}
        className={`p-2.5 sm:p-3 flex items-center gap-3 cursor-pointer transition-colors ${
          isSelectionMode && isSelected
            ? 'bg-[#EEF4FF]/70 dark:bg-[#1e2d5a]/50'
            : isActive && !isSelectionMode
            ? isCommunity
              ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-l-3 border-emerald-600'
              : 'bg-[#F1F5FF] dark:bg-[#1e2d5a]/40 border-l-3 border-[#3155D9]'
            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
        }`}
      >
        {/* Selection Checkbox (visible in selection mode) */}
        {isSelectionMode && (
          <div
            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              isSelected
                ? 'bg-[#3155D9] border-[#3155D9] text-white'
                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
            }`}
          >
            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </div>
        )}

        {/* Avatar with Status */}
        {isCommunity ? (
          c.avatar ? (
            <img
              src={c.avatar}
              alt={c.name}
              className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500/40 shadow-2xs shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border-2 border-emerald-500/40 shrink-0 shadow-2xs">
              <Users className="w-5 h-5" />
            </div>
          )
        ) : isGroup ? (
          <div className="w-10 h-10 rounded-full bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 text-[#3155D9] dark:text-blue-400 flex items-center justify-center border border-[#D6E4FF] dark:border-[#2b417c] shrink-0">
            <Users className="w-5 h-5" />
          </div>
        ) : (
          <Avatar
            src={isSelf ? (currentUser?.avatar || c.avatar) : c.avatar}
            // CHANGES
            name={isSelf ? (cleanSelfName || 'You') : c.name}
            size="md"
            status={getAvatarStatus(c)}
          />
        )}

        {/* Details */}
        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 truncate pr-1">
              {/* // CHANGES */}
              <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {/* // CHANGES */}
                {isSelf ? selfDisplayName : c.name}
              {/* // CHANGES */}
              </h4>
              {/* // CHANGES */}
              {isSelf ? null : isCommunity ? (
                <span className="text-[9px] px-1.5 py-0.2 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 rounded font-semibold border border-emerald-200 dark:border-emerald-800 shrink-0">
                  Community
                </span>
              ) : isGroup ? (
                <span className="text-[9px] px-1.5 py-0.2 bg-[#EEF4FF] text-[#3155D9] dark:bg-[#1e2d5a]/60 dark:text-blue-400 rounded font-medium border border-[#D6E4FF] dark:border-[#2b417c] shrink-0">
                  Group
                </span>
              ) : c.isDeactivated ? (
                <span className="text-[9px] px-1.5 py-0.2 bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 rounded font-medium shrink-0">
                  Deactivated
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isFavorite && (
                <Star
                  className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0"
                  title="Favorite"
                />
              )}
              {isPinned && (
                <Pin
                  className={`w-3 h-3 rotate-45 shrink-0 ${
                    isCommunity ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#3155D9] dark:text-blue-400'
                  }`}
                  title="Pinned"
                />
              )}
              <span
                className={`text-[10px] shrink-0 font-medium ${
                  isGroupOrCommunity && (c.unread > 0 || isUserMentioned)
                    ? 'text-[#1daa61]'
                    : 'text-slate-400'
                }`}
              >
                {c.time}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex-1">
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
              {!isSelf && c.unread > 0 && (
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0 ${
                    isGroupOrCommunity || isUserMentioned ? 'bg-[#1daa61]' : 'bg-[#3155D9]'
                  }`}
                >
                  {c.unread > 99 ? '99+' : c.unread}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render a file/attachment search result item
  const renderFileItem = (file) => {
    const fileName = file.name || file.fileName || file.original_name || 'Attachment';
    const fileDate = formatFileDate(file.formatted_date || file.created_at || file.createdAt);
    const fileType = getFileTypeLabel(fileName, file.category);
    const fileSize = formatFileSize(file.size || file.file_size || 0);
    const senderName = file.sender_name || file.senderName || 'User';
    const rawConvName = file.conversation_name || file.conversationName || 'Team';
    const convName =
      rawConvName && rawConvName !== senderName
        ? rawConvName
        : file.conversation_type === 'group'
        ? 'Group'
        : file.conversation_type === 'community'
        ? 'Community'
        : rawConvName || 'Team';
    const badge = getFileBadge(fileName, file.category);
    const IconComponent = badge.icon;

    const handleClick = (e) => {
      e.stopPropagation();
      if (onSelectFile) {
        onSelectFile(file);
      }
    };

    const handleOpenDirect = (e) => {
      e.stopPropagation();
      if (file.url) {
        window.open(file.url, '_blank', 'noopener,noreferrer');
      } else if (onSelectFile) {
        onSelectFile(file);
      }
    };

    return (
      <div
        key={`file-${file.id || file.message_id}-${fileName}`}
        onClick={handleClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick(e);
          }
        }}
        className="p-2.5 sm:p-3 flex items-start gap-3 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 select-none group border-l-3 border-transparent hover:border-primary-500"
      >
        {/* File Icon Badge */}
        <div
          className={`w-10 h-10 rounded-xl ${badge.bg} ${badge.text} border ${badge.border} flex items-center justify-center shrink-0 shadow-2xs mt-0.5`}
        >
          <IconComponent className="w-5 h-5" />
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <h4
              className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors"
              title={fileName}
            >
              {fileName}
            </h4>
            {fileDate && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0 font-medium">
                {fileDate}
              </span>
            )}
          </div>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
            <span>{fileType}</span>
            <span>•</span>
            <span>{fileSize}</span>
          </div>

          <div className="flex items-center justify-between gap-1 pt-0.5">
            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold truncate flex-1">
              <span>{senderName}</span>
              <span className="text-slate-400 font-normal mx-1">•</span>
              <span className="text-slate-500 dark:text-slate-400 font-normal">{convName}</span>
            </p>

            {file.url && (
              <button
                type="button"
                onClick={handleOpenDirect}
                title="Open attachment"
                className="p-1 rounded-md text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-slate-700/60 dark:hover:text-primary-400 transition-colors shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`flex flex-col h-full border-r border-slate-200/80 dark:border-slate-800/80 w-full md:w-[320px] lg:w-[350px] xl:w-[390px] bg-white dark:bg-slate-900 shrink-0 relative ${activeId ? 'hidden md:flex' : 'flex'}`}>
      {/* Header with Title and More Options (⋮) Dropdown */}
      <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
        {isSelectionMode ? (
          <div className="flex items-center justify-between mb-2.5 min-h-[32px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="text-xs font-semibold text-[#3155D9] dark:text-blue-400 hover:underline cursor-pointer"
              >
                {allVisibleSelected ? 'Deselect All' : 'Select All'}
              </button>
              {selectedChatIds.length > 0 && (
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                  {selectedChatIds.length} selected
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {selectedChatIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsBatchDeleteDialogOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                  title="Delete selected chats"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCancelSelection}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleGoToDashboard}
                style={{ borderRadius: '100%' }}
                className="hidden md:flex w-8 h-8 rounded-full border border-slate-200/90 dark:border-slate-700 bg-slate-100 hover:bg-slate-200/90 dark:bg-slate-800 dark:hover:bg-slate-700 items-center justify-center text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-all shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 group shrink-0"
                title="Go to Dashboard"
                aria-label="Go to Dashboard"
              >
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5 text-slate-700 dark:text-slate-200 group-hover:text-primary-600 dark:group-hover:text-primary-400" />
              </button>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                Chats
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              {/* #livekit - Quick Calling Actions */}
              {false && (
                <button
                  type="button"
                  onClick={() => onOpenMeetingScheduler?.()}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:text-slate-400 dark:hover:text-emerald-400 dark:hover:bg-slate-800 transition-colors"
                  title="Schedule Conference"
                  aria-label="Schedule Conference"
                >
                  <Calendar className="w-4 h-4" />
                </button>
              )}
              {false && (
                <button
                  type="button"
                  onClick={onOpenCallHistory}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:text-slate-400 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors"
                  title="Call History"
                  aria-label="Call History"
                >
                  <Phone className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenMyProfile}
                className="p-0.5 rounded-full hover:ring-2 hover:ring-primary-500/50 hover:opacity-90 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500 shrink-0"
                title="My Profile"
                aria-label="My Profile"
              >
                <Avatar
                  src={currentUser?.avatar}
                  name={currentUser?.name || currentUser?.full_name || 'User'}
                  size="xs"
                />
              </button>
              <div ref={moreMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                  title="More options"
                  aria-label="More options"
                  aria-expanded={isMoreMenuOpen}
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {isMoreMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-100 dark:border-slate-700/80 p-1 flex flex-col gap-0.5 text-xs animate-fade-in z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        if (onOpenNewChat) onOpenNewChat();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-left transition-colors font-medium cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400 shrink-0" />
                      <span>New Chat</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        if (onOpenNewGroup) {
                          onOpenNewGroup();
                        } else if (onOpenNewChat) {
                          onOpenNewChat('group');
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-left transition-colors font-medium cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>New Group</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        if (onOpenNewCommunity) {
                          onOpenNewCommunity();
                        } else if (onOpenNewChat) {
                          onOpenNewChat('community');
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-left transition-colors font-medium cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>New Community</span>
                    </button>

                    {/* #livekit - Calling options in dropdown */}
                    {false && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onOpenNewConference();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-left transition-colors font-medium cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>New Conference</span>
                      </button>
                    )}

                    {false && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onOpenMeetingScheduler();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-left transition-colors font-medium cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>Schedule Meeting</span>
                      </button>
                    )}

                    {false && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMoreMenuOpen(false);
                          onOpenCallHistory();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-left transition-colors font-medium cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span>Call History</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreMenuOpen(false);
                        setIsSelectionMode(true);
                        setSelectedChatIds([]);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 text-left transition-colors font-medium cursor-pointer border-t border-slate-100 dark:border-slate-700/60 pt-1 mt-0.5"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
                      <span>Delete Chats</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {/* // CHANGES */}
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search chats, communities or messages..."
          size="sm"
        />

        {/* WhatsApp-Style Filter Chips */}
        <div
          ref={filterScrollRef}
          onWheel={handleFilterWheel}
          className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pt-2 pb-0.5 px-0.5 scroll-smooth w-full pr-2"
          role="tablist"
          aria-label="Filter chats"
        >
          {FILTER_OPTIONS.map((filter) => {
            const isActive = selectedFilter === filter.key;
            const hasUnread = Boolean(filter.unreadCount && filter.unreadCount > 0);
            return (
              <button
                key={filter.key}
                type="button"
                role="tab"
                style={{ borderRadius: '9999px' }}
                aria-selected={isActive}
                aria-label={hasUnread ? `${filter.label} (${filter.unreadCount} unread)` : filter.label}
                title={hasUnread ? `${filter.label} (${filter.unreadCount} unread)` : filter.label}
                onClick={() => handleFilterClick(filter.key)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[11px] sm:text-[11.5px] font-medium whitespace-nowrap transition-all duration-150 select-none cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400 border border-[#3155D9]/30 dark:border-blue-500/40 font-semibold shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-400 border border-transparent'
                }`}
              >
                {filter.emoji && <span className="text-xs leading-none">{filter.emoji}</span>}
                <span>{filter.label}</span>
                {hasUnread && (
                  <span
                    className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full leading-none ${
                      isActive
                        ? 'bg-[#3155D9] text-white dark:bg-blue-600'
                        : 'bg-emerald-600 text-white dark:bg-emerald-600'
                    }`}
                  >
                    {filter.unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversations Stream */}
      <div
        className="flex-1 overflow-y-auto divide-y divide-slate-100/70 dark:divide-slate-800/40"
        onScroll={() => contextMenu && setContextMenu(null)}
      >
        {searchQuery ? (
          filteredConversations.length === 0 && filteredFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400 h-64">
              <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2 stroke-1" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                No results found
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 mb-3 max-w-[220px]">
                No chats, messages, or files match "{searchQuery}"
              </p>
            </div>
          ) : (
            <>
              {/* Chats & Messages matching search */}
              {filteredConversations.length > 0 && (
                <>
                  {filteredFiles.length > 0 && (
                    <div className="px-3.5 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/90 dark:bg-slate-800/60 sticky top-0 z-10 backdrop-blur-xs flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                      <span>Chats & Messages</span>
                      <span className="text-[10px] bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.2 rounded-full font-medium text-slate-600 dark:text-slate-300">
                        {filteredConversations.length}
                      </span>
                    </div>
                  )}
                  {filteredConversations.map(renderItem)}
                </>
              )}

              {/* Files & Attachments matching search */}
              {filteredFiles.length > 0 && (
                <>
                  <div className="px-3.5 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/90 dark:bg-slate-800/60 sticky top-0 z-10 backdrop-blur-xs flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                    <span>Files & Attachments</span>
                    <span className="text-[10px] bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.2 rounded-full font-medium text-slate-600 dark:text-slate-300">
                      {filteredFiles.length}
                    </span>
                  </div>
                  {filteredFiles.map(renderFileItem)}
                </>
              )}
            </>
          )
        ) : conversationError && conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-6 text-center text-slate-500 dark:text-slate-400 h-64">
            <div className="w-11 h-11 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center mb-2.5">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
              Unable to load chats
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[220px] mb-3">
              {conversationError}
            </p>
            {onRetryConversations && (
              <button
                type="button"
                onClick={onRetryConversations}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#3155D9] hover:bg-[#2647C7] rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400 h-64">
            <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2 stroke-1" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {selectedFilter === 'unread'
                ? 'No unread chats'
                : selectedFilter === 'chats'
                ? 'No 1-to-1 chats found'
                : selectedFilter === 'groups'
                ? 'No group chats found'
                : selectedFilter === 'communities'
                ? 'No communities found'
                : selectedFilter === 'favorites'
                ? 'No favorite chats'
                : 'No chats found'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 mb-3 max-w-[220px]">
              {selectedFilter === 'unread'
                ? "You're all caught up! No unread messages."
                : selectedFilter === 'chats'
                ? 'No 1-to-1 direct conversations match your filter.'
                : selectedFilter === 'groups'
                ? "You haven't joined or created any groups yet."
                : selectedFilter === 'communities'
                ? "You haven't joined or created any communities yet."
                : selectedFilter === 'favorites'
                ? 'Right-click any chat to mark it as a favorite.'
                : 'Start chatting with an employee, group, or community'}
            </p>
            {selectedFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => setSelectedFilter('all')}
                className="px-3 py-1.5 text-xs font-semibold text-[#3155D9] hover:bg-[#EEF4FF] dark:text-blue-400 dark:hover:bg-slate-800 rounded-xl transition-all border border-[#D6E4FF] dark:border-blue-900/50 cursor-pointer"
              >
                View all conversations
              </button>
            ) : (
              onOpenNewChat && (
                <button
                  type="button"
                  onClick={() => onOpenNewChat('direct')}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#3155D9] hover:bg-[#2647C7] rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Chat</span>
                </button>
              )
            )}
          </div>
        ) : (
          <>
            {filteredConversations.map(renderItem)}
          </>
        )}
      </div>

      {/* WhatsApp-Style Right-Click Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className="fixed z-50 min-w-[180px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700/80 p-1 flex flex-col gap-0.5 text-xs animate-fade-in select-none"
        >
          {contextMenu.conv.type === 'community' ? (
            <>
              {/* Community Context Menu Options */}
              {/* 1. Pin / Unpin Community */}
              <button
                type="button"
                onClick={() => {
                  handleTogglePin(contextMenu.conv.id);
                  setContextMenu(null);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-left transition-colors font-medium cursor-pointer"
              >
                {pinnedChatIds.includes(String(contextMenu.conv.id)) ? (
                  <>
                    <PinOff className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>Unpin Community</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Pin Community</span>
                  </>
                )}
              </button>

              {/* 2. Favorite / Unfavorite Community */}
              <button
                type="button"
                onClick={() => {
                  handleToggleFavorite(contextMenu.conv.id);
                  setContextMenu(null);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-left transition-colors font-medium cursor-pointer"
              >
                {favoriteChatIds.includes(String(contextMenu.conv.id)) || Boolean(contextMenu.conv.isFavorite || contextMenu.conv.favorite) ? (
                  <>
                    <StarOff className="w-4 h-4 text-amber-500" />
                    <span>Unfavorite Community</span>
                  </>
                ) : (
                  <>
                    <Star className="w-4 h-4 text-amber-500" />
                    <span>Favorite Community</span>
                  </>
                )}
              </button>

              {/* 3. Clear Chat */}
              <button
                type="button"
                onClick={() => {
                  setTargetChatForClear(contextMenu.conv);
                  setIsClearDialogOpen(true);
                  setContextMenu(null);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-left transition-colors font-medium cursor-pointer"
              >
                <Eraser className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <span>Clear Chat</span>
              </button>

              {/* 4. Community Settings / Info */}
              {onOpenCommunityInfo && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenCommunityInfo(contextMenu.conv);
                    setContextMenu(null);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-left transition-colors font-medium cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span>Community Settings</span>
                </button>
              )}

              {/* 5. Delete Community (for Admin) / Leave Community (for Member) */}
              {contextMenu.conv.isAdmin || contextMenu.conv.myRole === 'admin' ? (
                <button
                  type="button"
                  onClick={() => {
                    setTargetCommunityForDelete(contextMenu.conv);
                    setIsDeleteCommunityDialogOpen(true);
                    setContextMenu(null);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left transition-colors font-medium border-t border-slate-100 dark:border-slate-700/60 mt-0.5 pt-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span>Delete Community</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTargetCommunityForLeave(contextMenu.conv);
                    setIsLeaveCommunityDialogOpen(true);
                    setContextMenu(null);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left transition-colors font-medium border-t border-slate-100 dark:border-slate-700/60 mt-0.5 pt-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Leave Community</span>
                </button>
              )}
            </>
          ) : (
            <>
              {/* Normal Chat Context Menu Options */}
              {/* 1. Pin / Unpin Chat */}
              <button
                type="button"
                onClick={() => {
                  handleTogglePin(contextMenu.conv.id);
                  setContextMenu(null);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-left transition-colors font-medium cursor-pointer"
              >
                {pinnedChatIds.includes(String(contextMenu.conv.id)) ? (
                  <>
                    <PinOff className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>Unpin Chat</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <span>Pin Chat</span>
                  </>
                )}
              </button>

              {/* 2. Favorite / Unfavorite Chat */}
              <button
                type="button"
                onClick={() => {
                  handleToggleFavorite(contextMenu.conv.id);
                  setContextMenu(null);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-left transition-colors font-medium cursor-pointer"
              >
                {favoriteChatIds.includes(String(contextMenu.conv.id)) || Boolean(contextMenu.conv.isFavorite || contextMenu.conv.favorite) ? (
                  <>
                    <StarOff className="w-4 h-4 text-amber-500" />
                    <span>Unfavorite Chat</span>
                  </>
                ) : (
                  <>
                    <Star className="w-4 h-4 text-amber-500" />
                    <span>Favorite Chat</span>
                  </>
                )}
              </button>

              {/* 3. Clear Chat */}
              <button
                type="button"
                onClick={() => {
                  setTargetChatForClear(contextMenu.conv);
                  setIsClearDialogOpen(true);
                  setContextMenu(null);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-left transition-colors font-medium cursor-pointer"
              >
                <Eraser className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <span>Clear Chat</span>
              </button>

              {/* 3. Delete Chat */}
              <button
                type="button"
                onClick={() => {
                  setTargetChatForDelete(contextMenu.conv);
                  setIsDeleteDialogOpen(true);
                  setContextMenu(null);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left transition-colors font-medium border-t border-slate-100 dark:border-slate-700/60 mt-0.5 pt-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>Delete Chat</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Clear Chat Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isClearDialogOpen}
        onClose={() => {
          setIsClearDialogOpen(false);
          setTargetChatForClear(null);
        }}
        onConfirm={handleConfirmClearChat}
        title="Are you sure you want to clear this chat?"
        message="All messages in this chat will be cleared. The conversation will remain in your list."
        confirmText="Clear"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Delete Chat Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setTargetChatForDelete(null);
        }}
        onConfirm={handleConfirmDeleteChat}
        title="Are you sure you want to delete this chat?"
        message="This will remove the conversation from your list and delete its messages. This action cannot be revert back."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Batch Delete Selected Chats Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isBatchDeleteDialogOpen}
        onClose={() => {
          if (!isDeletingBatch) {
            setIsBatchDeleteDialogOpen(false);
          }
        }}
        onConfirm={handleConfirmBatchDelete}
        title="Delete selected chats?"
        message="Are you sure you want to delete the selected conversation(s)?"
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeletingBatch}
      />

      {/* Leave Community Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isLeaveCommunityDialogOpen}
        onClose={() => {
          setIsLeaveCommunityDialogOpen(false);
          setTargetCommunityForLeave(null);
        }}
        onConfirm={handleConfirmLeaveCommunity}
        title="Are you sure you want to leave this community?"
        message="You will no longer receive updates or messages from this community. An admin will need to add you back."
        confirmText="Leave"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Delete Community Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteCommunityDialogOpen}
        onClose={() => {
          setIsDeleteCommunityDialogOpen(false);
          setTargetCommunityForDelete(null);
        }}
        onConfirm={handleConfirmDeleteCommunity}
        title="Are you sure you want to delete this community?"
        message="This will permanently delete the community and all associated conversations and messages for everyone. This action cannot be revert back."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
};

export default ConversationList;

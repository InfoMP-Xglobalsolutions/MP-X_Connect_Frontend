import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import Avatar from '../common/Avatar';
// CHANGES
import {
  Pin,
  PinOff,
  FileText,
  Image as ImageIcon,
  Film,
  Archive,
  CornerDownRight,
} from 'lucide-react';
import messageService from '../../services/messageService';
import { getMessageDate } from '../../utils/formatDate';

/**
 * Sort pinned messages so newest pinned is always first (index 0)
 */
export const sortPinnedMessages = (list) => {
  if (!Array.isArray(list) || list.length === 0) return [];
  return [...list].sort((a, b) => {
    // 1. Sort by pinnedAt timestamp (newest pinned first)
    const timePinnedA = a.pinnedAt ? new Date(a.pinnedAt).getTime() : 0;
    const timePinnedB = b.pinnedAt ? new Date(b.pinnedAt).getTime() : 0;
    if (timePinnedA > 0 && timePinnedB > 0 && timePinnedA !== timePinnedB && !isNaN(timePinnedA) && !isNaN(timePinnedB)) {
      return timePinnedB - timePinnedA;
    }
    if (timePinnedA > 0 && (!timePinnedB || isNaN(timePinnedB))) return -1;
    if (timePinnedB > 0 && (!timePinnedA || isNaN(timePinnedA))) return 1;

    // 2. Fall back to message creation timestamp (newest message first)
    const dateA = getMessageDate(a)?.getTime() || 0;
    const dateB = getMessageDate(b)?.getTime() || 0;
    if (dateA !== dateB) {
      return dateB - dateA;
    }

    // 3. Fall back to message ID
    return String(b.id || '').localeCompare(String(a.id || ''), undefined, { numeric: true });
  });
};

// CHANGES
export const isSameConversation = (idA, idB) => {
  // CHANGES
  if (!idA || !idB) return false;
  // CHANGES
  const strA = String(idA).trim();
  // CHANGES
  const strB = String(idB).trim();
  // CHANGES
  if (strA === strB) return true;
  // CHANGES
  // Direct messages format dm_u1_u2 vs dm_u2_u1
  if (strA.startsWith('dm_') && strB.startsWith('dm_')) {
    // CHANGES
    const partsA = strA.slice(3).split('_').sort().join('_');
    // CHANGES
    const partsB = strB.slice(3).split('_').sort().join('_');
    // CHANGES
    return partsA === partsB;
  // CHANGES
  }
  // CHANGES
  if (strA.startsWith('conv_dm_') && strB.startsWith('conv_dm_')) {
    // CHANGES
    const partsA = strA.slice(8).split('_').sort().join('_');
    // CHANGES
    const partsB = strB.slice(8).split('_').sort().join('_');
    // CHANGES
    return partsA === partsB;
  // CHANGES
  }
  // CHANGES
  // Community format comm_123 vs conv_comm_123
  if (
    // CHANGES
    (strA.startsWith('comm_') && strB.startsWith('conv_comm_')) ||
    // CHANGES
    (strA.startsWith('conv_comm_') && strB.startsWith('comm_'))
  // CHANGES
  ) {
    // CHANGES
    return strA.replace(/^conv_/, '') === strB.replace(/^conv_/, '');
  // CHANGES
  }
  // CHANGES
  return false;
// CHANGES
};

// CHANGES
export const PinnedMessagesModal = ({
  // CHANGES
  isOpen,
  // CHANGES
  onClose,
  // CHANGES
  conversationId,
  // CHANGES
  conversationName,
  // CHANGES
  currentUserId,
  // CHANGES
  currentMessages = [],
  // CHANGES
  conversations = [],
  // CHANGES
  onJumpToMessage,
  // CHANGES
  onUnpinMessage,
// CHANGES
}) => {
  const [pinnedList, setPinnedList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [unpinningId, setUnpinningId] = useState(null);

  useEffect(() => {
    // CHANGES
    if (!isOpen) return;

    let isMounted = true;
    const loadPinned = async () => {
      try {
        setIsLoading(true);
        // CHANGES
        // Strictly fetch pinned messages for the current conversation only
        const targetConvId = conversationId;
        // CHANGES
        let serverPinned = [];
        // CHANGES
        if (targetConvId) {
          // CHANGES
          serverPinned = await messageService.getPinnedMessages(targetConvId, currentUserId);
        // CHANGES
        }
        if (isMounted) {
          // CHANGES
          const list = Array.isArray(serverPinned)
            // CHANGES
            ? serverPinned.filter((m) => {
                // CHANGES
                if (!m || m.isDeleted) return false;
                // CHANGES
                const msgCid = m.conversationId || m.conversation_id;
                // CHANGES
                return !targetConvId || !msgCid || isSameConversation(msgCid, targetConvId);
              // CHANGES
              })
            // CHANGES
            : [];
          // CHANGES
          const existingIds = new Set(list.map((m) => String(m.id)));
          // CHANGES
          (currentMessages || []).forEach((m) => {
            // CHANGES
            const msgCid = m?.conversationId || m?.conversation_id;
            // CHANGES
            const belongsToThisConv = !targetConvId || !msgCid || isSameConversation(msgCid, targetConvId);
            // CHANGES
            if (m && m.isPinned && !m.isDeleted && belongsToThisConv && !existingIds.has(String(m.id))) {
              // CHANGES
              list.push(m);
              // CHANGES
              existingIds.add(String(m.id));
            // CHANGES
            }
          // CHANGES
          });
          // CHANGES
          setPinnedList(sortPinnedMessages(list.filter((m) => !m.isDeleted)));
        }
      } catch (err) {
        console.error('Failed to load pinned messages in modal:', err);
        if (isMounted) {
          // CHANGES
          const localPinned = (currentMessages || []).filter((m) => {
            // CHANGES
            if (!m || !m.isPinned || m.isDeleted) return false;
            // CHANGES
            const msgCid = m.conversationId || m.conversation_id;
            // CHANGES
            return !conversationId || !msgCid || isSameConversation(msgCid, conversationId);
          // CHANGES
          });
          // CHANGES
          setPinnedList(sortPinnedMessages(localPinned));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadPinned();

    return () => {
      isMounted = false;
    };
  // CHANGES
  }, [isOpen, conversationId, currentUserId, currentMessages]);

  // CHANGES
  const handleJump = (msgId, targetConvId) => {
    if (onClose) onClose();
    if (onJumpToMessage) {
      // CHANGES
      onJumpToMessage(msgId, targetConvId || conversationId);
    }
  };

  const handleUnpin = async (msgId, e) => {
    if (e) e.stopPropagation();
    try {
      setUnpinningId(msgId);
      if (onUnpinMessage) {
        await onUnpinMessage(msgId);
      } else {
        await messageService.unpinMessage(msgId, currentUserId);
      }
      setPinnedList((prev) => prev.filter((m) => m.id !== msgId));
    } catch (err) {
      console.error('Failed to unpin message from modal:', err);
    } finally {
      setUnpinningId(null);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getAttachmentIcon = (type, name = '') => {
    const ext = name.split('.').pop()?.toLowerCase();
    if (type === 'image' || ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
      return <ImageIcon className="w-4 h-4 text-emerald-500" />;
    }
    if (type === 'video' || ['mp4', 'mov', 'webm'].includes(ext)) {
      return <Film className="w-4 h-4 text-purple-500" />;
    }
    if (type === 'archive' || ['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
      return <Archive className="w-4 h-4 text-amber-500" />;
    }
    return <FileText className="w-4 h-4 text-[#3155D9] dark:text-blue-400" />;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-lg"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] dark:bg-blue-950/60 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shrink-0 border border-[#D6E4FF] dark:border-blue-900/60">
            <Pin className="w-4 h-4 rotate-45 fill-current" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Pinned Messages
            </span>
            <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400 border border-[#D6E4FF] dark:border-[#2b417c]">
              {pinnedList.length}
            </span>
          </div>
        </div>
      }
      // CHANGES
      subtitle={
        // CHANGES
        pinnedList.length > 0
          // CHANGES
          ? `${pinnedList.length} pinned message${pinnedList.length === 1 ? '' : 's'}`
          // CHANGES
          : (conversationName ? `Messages pinned in ${conversationName}` : 'Messages pinned in this chat')
      // CHANGES
      }
    >
      <div className="p-4 sm:p-5 max-h-[62vh] overflow-y-auto space-y-3">
        {isLoading && pinnedList.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="w-8 h-8 border-2 border-[#3155D9] border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Loading pinned messages...
            </p>
          </div>
        ) : pinnedList.length === 0 ? (
          <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-[#3155D9] dark:text-blue-400 flex items-center justify-center mb-3 shadow-inner">
              <Pin className="w-7 h-7 rotate-45" />
            </div>
            <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No pinned messages
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs leading-relaxed">
              Right-click any message in the chat and choose &quot;Pin&quot; to keep important updates easily accessible here.
            </p>
          </div>
        ) : (
          pinnedList.map((msg) => {
            const hasAttachment = Boolean(msg.attachmentUrl || msg.file || msg.attachmentName);
            const isUnpinning = unpinningId === msg.id;
            // CHANGES
            const msgConvId = msg.conversationId || msg.conversation_id;
            // CHANGES
            const targetConv = conversations.find((c) => String(c.id) === String(msgConvId));
            // CHANGES
            const convName = targetConv?.name || targetConv?.participantName || null;

            return (
              // CHANGES
              <div
                // CHANGES
                key={msg.id}
                // CHANGES
                role="button"
                // CHANGES
                tabIndex={0}
                // CHANGES
                onClick={() => handleJump(msg.id, msgConvId || conversationId)}
                // CHANGES
                onKeyDown={(e) => {
                  // CHANGES
                  if (e.key === 'Enter' || e.key === ' ') {
                    // CHANGES
                    e.preventDefault();
                    // CHANGES
                    handleJump(msg.id, msgConvId || conversationId);
                  // CHANGES
                  }
                // CHANGES
                }}
                // CHANGES
                className="group p-3 sm:p-3.5 rounded-2xl bg-slate-50/70 hover:bg-slate-100/90 dark:bg-slate-800/40 dark:hover:bg-slate-800/90 border border-slate-200/80 hover:border-[#3155D9]/50 dark:border-slate-700/70 dark:hover:border-blue-500/50 transition-all duration-200 hover:shadow-xs cursor-pointer flex flex-col gap-2.5 select-none text-left"
              // CHANGES
              >
                {/* Header: Sender Info & Quick Actions */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={msg.senderAvatar}
                      name={msg.senderName || 'Staff Member'}
                      size="sm"
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {msg.senderName || 'Staff Member'}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-400 font-medium">
                          • {msg.timestamp || msg.createdAt ? new Date(msg.createdAt || Date.now()).toLocaleTimeString([], {  timeZone: 'Asia/Kolkata',hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                        {/* // CHANGES */}
                        {convName && (
                          // CHANGES
                          <span
                            // CHANGES
                            className="text-[10px] px-1.5 py-0.2 rounded-md bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400 border border-[#D6E4FF] dark:border-[#2b417c] font-medium truncate max-w-[130px]"
                            // CHANGES
                            title={`In conversation: ${convName}`}
                          // CHANGES
                          >
                            {/* // CHANGES */}
                            {convName}
                          {/* // CHANGES */}
                          </span>
                        // CHANGES
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions: Unpin button */}
                  <button
                    type="button"
                    onClick={(e) => handleUnpin(msg.id, e)}
                    disabled={isUnpinning}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                    title="Unpin message"
                    aria-label="Unpin message"
                  >
                    {isUnpinning ? (
                      <div className="w-3.5 h-3.5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <PinOff className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Quoted reply context if present */}
                {msg.replyTo && (
                  <div className="flex items-start gap-1.5 px-2.5 py-1 rounded-xl bg-slate-200/60 dark:bg-slate-700/60 text-[11px] text-slate-600 dark:text-slate-300 border-l-2 border-[#3155D9]">
                    <CornerDownRight className="w-3 h-3 text-[#3155D9] shrink-0 mt-0.5" />
                    <div className="truncate">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 mr-1">
                        {msg.replyTo.sender}:
                      </span>
                      <span>{msg.replyTo.text}</span>
                    </div>
                  </div>
                )}

                {/* Message Content Preview */}
                {msg.text && (
                  <p className="text-xs text-slate-700 dark:text-slate-200 font-normal leading-relaxed line-clamp-3 select-text">
                    {msg.text}
                  </p>
                )}

                {/* Attachment Preview */}
                {hasAttachment && (
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/60 shrink-0">
                    <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                      {getAttachmentIcon(msg.attachmentType, msg.attachmentName)}
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {msg.attachmentName || 'Attachment'}
                      </p>
                      {msg.attachmentSize && (
                        <p className="text-[10px] text-slate-400">
                          {formatFileSize(msg.attachmentSize)}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
};

export default PinnedMessagesModal;

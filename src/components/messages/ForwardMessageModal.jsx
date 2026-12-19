import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Users,
  Building,
  Check,
  Forward,
  CornerUpRight,
  FileText,
  Image as ImageIcon,
  Film,
  Archive,
  Loader2,
  X,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import messageService from '../../services/messageService';

export const ForwardMessageModal = ({
  isOpen,
  onClose,
  message,
  conversations = [],
  currentUserId,
  onForwardSuccess,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedIds([]);
      setError(null);
      setIsSubmitting(false);

      // Load active employee directory as well so user can forward to any colleague
      const fetchRecipients = async () => {
        setLoadingEmployees(true);
        try {
          const list = await messageService.getRecipients();
          setEmployees(list || []);
        } catch {
          setEmployees([]);
        } finally {
          setLoadingEmployees(false);
        }
      };
      fetchRecipients();
    }
  }, [isOpen]);

  // Build unified recipient list combining active conversations and colleagues
  const unifiedRecipients = useMemo(() => {
    const list = [];
    const seenIds = new Set();

    // 1. Add active conversations (Direct, Groups, Communities)
    (conversations || []).forEach((conv) => {
      if (!conv || !conv.id) return;
      const cleanId = String(conv.id);
      if (seenIds.has(cleanId)) return;
      seenIds.add(cleanId);

      let typeLabel = 'Direct Chat';
      let iconType = null;
      if (conv.type === 'community') {
        typeLabel = 'Community';
      } else if (conv.type === 'group' || conv.isGroup) {
        typeLabel = `Group (${conv.members?.length || 0} members)`;
      } else {
        typeLabel = conv.role || conv.department || 'Direct Chat';
      }

      list.push({
        id: cleanId,
        targetId: cleanId,
        name: conv.name || 'Unnamed Chat',
        avatar: conv.avatar || conv.image || null,
        type: conv.type || 'direct',
        subtitle: typeLabel,
        isConversation: true,
      });
    });

    // 2. Add employees from directory who don't already have an active conversation
    (employees || []).forEach((emp) => {
      const empId = String(emp.id || emp.employeeId || '');
      if (!empId) return;

      const normCurrent = String(currentUserId || '').toLowerCase();
      if (empId.toLowerCase() === normCurrent || (emp.employeeId && emp.employeeId.toLowerCase() === normCurrent)) {
        return; // Don't forward to self
      }

      // Check if employee already matches a direct conversation
      const alreadyInConv = list.some(
        (c) =>
          c.type === 'direct' &&
          (c.id === `dm_${empId}` ||
            c.id === `conv_${empId}` ||
            c.name.toLowerCase() === (emp.name || emp.full_name || '').toLowerCase())
      );

      if (!alreadyInConv && !seenIds.has(empId)) {
        seenIds.add(empId);
        list.push({
          id: empId,
          targetId: empId,
          name: emp.name || emp.full_name || 'Coworker',
          avatar: emp.avatar || null,
          type: 'employee',
          subtitle: emp.role || emp.department || 'Colleague',
          isConversation: false,
        });
      }
    });

    return list;
  }, [conversations, employees, currentUserId]);

  // Filter recipients based on search query
  const filteredRecipients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return unifiedRecipients;
    return unifiedRecipients.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.subtitle && r.subtitle.toLowerCase().includes(q))
    );
  }, [unifiedRecipients, searchQuery]);

  const toggleSelect = (targetId) => {
    setSelectedIds((prev) =>
      prev.includes(targetId)
        ? prev.filter((id) => id !== targetId)
        : [...prev, targetId]
    );
  };

  const handleForwardSubmit = async () => {
    if (!message || selectedIds.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);
    try {
      if (onForwardSuccess) {
        await onForwardSuccess(message.id, selectedIds);
      }
      onClose();
    } catch (err) {
      console.error('Failed to forward message:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to forward message. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  // Determine attachment preview icon/type
  const hasAttachment = Boolean(message?.attachmentUrl || message?.file);
  const msgType = message?.messageType || message?.attachmentType || 'text';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Forward message"
      subtitle="Select one or multiple chats or colleagues"
      maxWidth="max-w-md"
    >
      <div className="flex flex-col gap-3 py-1">
        {/* Message Preview Box */}
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium mb-1">
            <CornerUpRight className="w-3.5 h-3.5 text-[#3155D9] dark:text-blue-400 shrink-0" />
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {message?.senderName || 'Message'}
            </span>
          </div>

          {hasAttachment && (
            <div className="flex items-center gap-2 mb-1 text-slate-600 dark:text-slate-300">
              {msgType === 'image' && <ImageIcon className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
              {msgType === 'video' && <Film className="w-3.5 h-3.5 text-purple-500 shrink-0" />}
              {msgType === 'zip' && <Archive className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
              {msgType !== 'image' && msgType !== 'video' && msgType !== 'zip' && (
                <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              )}
              <span className="truncate font-medium">
                {message?.attachmentName || 'Attachment'}
              </span>
            </div>
          )}

          {message?.text ? (
            <p className="line-clamp-2 text-slate-600 dark:text-slate-300 italic">
              "{message.text}"
            </p>
          ) : (
            !hasAttachment && (
              <p className="text-slate-400 italic">No text content</p>
            )
          )}
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations or people..."
            className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]/30 focus:border-[#3155D9] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs">
            {error}
          </div>
        )}

        {/* Recipients List */}
        <div className="max-h-60 overflow-y-auto pr-1 flex flex-col gap-1 -mr-1">
          {filteredRecipients.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              No conversations or people found.
            </div>
          ) : (
            filteredRecipients.map((rec) => {
              const isSelected = selectedIds.includes(rec.targetId);
              return (
                <div
                  key={rec.id}
                  onClick={() => toggleSelect(rec.targetId)}
                  className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors select-none ${
                    isSelected
                      ? 'bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={rec.avatar}
                      name={rec.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-xs text-slate-800 dark:text-slate-200 truncate">
                        {rec.name}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {rec.subtitle}
                      </div>
                    </div>
                  </div>

                  {/* Selection Checkbox */}
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                      isSelected
                        ? 'bg-[#3155D9] border-[#3155D9] text-white shadow-xs'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 mt-1">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {selectedIds.length > 0 ? (
              <span className="text-[#3155D9] dark:text-blue-400 font-semibold">
                {selectedIds.length} recipient{selectedIds.length > 1 ? 's' : ''} selected
              </span>
            ) : (
              <span>Select recipients</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleForwardSubmit}
              disabled={selectedIds.length === 0 || isSubmitting}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-xs ${
                selectedIds.length === 0 || isSubmitting
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'bg-[#3155D9] hover:bg-[#2746be] text-white active:scale-95'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Forwarding...</span>
                </>
              ) : (
                <>
                  <Forward className="w-3.5 h-3.5" />
                  <span>Forward</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ForwardMessageModal;

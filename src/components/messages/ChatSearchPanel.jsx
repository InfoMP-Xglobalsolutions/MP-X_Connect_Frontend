import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  X,
  FileText,
  Image as ImageIcon,
  Video,
  Archive,
  Link as LinkIcon,
  MessageSquare,
  ExternalLink,
  ChevronRight,
  Loader2,
} from '@/icons/pageIcons';
import messageService, { appendAuthToken } from '../../services/messageService';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'messages', label: 'Messages' },
  { key: 'photos', label: 'Images' },
  { key: 'videos', label: 'Videos' },
  { key: 'documents', label: 'Documents' },
  { key: 'links', label: 'Links' },
];

export const ChatSearchPanel = ({
  conversation,
  conversationId,
  currentMessages = [],
  currentUserId,
  onClose,
  onJumpToMessage,
}) => {
  const activeConversationId = conversationId || conversation?.id;

  const [query, setQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [serverResults, setServerResults] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const searchInputRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const activeSearchIdRef = useRef(0);

  // Auto-focus input on mount
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Reset server results immediately whenever active conversation changes
  useEffect(() => {
    activeSearchIdRef.current += 1;
    setServerResults(null);
    setIsLoading(false);
  }, [activeConversationId]);

  // Format file size
  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Helper to determine file icon and badge
  const getFileBadge = (name = '', type = '') => {
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    if (type === 'image' || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
      return { icon: ImageIcon, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400', label: ext.toUpperCase() || 'IMG' };
    }
    if (type === 'video' || ['mp4', 'webm', 'mov'].includes(ext)) {
      return { icon: Video, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60 dark:text-purple-400', label: ext.toUpperCase() || 'VID' };
    }
    if (ext === 'pdf') {
      return { icon: FileText, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400', label: 'PDF' };
    }
    if (['xls', 'xlsx', 'csv'].includes(ext)) {
      return { icon: FileText, color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400', label: ext.toUpperCase() };
    }
    if (['doc', 'docx'].includes(ext)) {
      return { icon: FileText, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400', label: ext.toUpperCase() };
    }
    if (['ppt', 'pptx'].includes(ext)) {
      return { icon: FileText, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400', label: ext.toUpperCase() };
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
      return { icon: Archive, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400', label: 'ZIP' };
    }
    return { icon: FileText, color: 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300', label: ext.toUpperCase() || 'DOC' };
  };

  // Perform backend search strictly for activeConversationId
  const performSearch = async (qText, filterKey) => {
    const trimmed = (qText || '').trim();
    if (!trimmed) {
      activeSearchIdRef.current += 1;
      setServerResults(null);
      setIsLoading(false);
      return;
    }

    if (!activeConversationId || !currentUserId) {
      setServerResults(null);
      setIsLoading(false);
      return;
    }

    const searchId = ++activeSearchIdRef.current;

    try {
      setIsLoading(true);
      const res = await messageService.searchMessages(activeConversationId, trimmed, filterKey, currentUserId);
      // Ensure:
      // 1. This search request is still the latest one (searchId === activeSearchIdRef.current)
      // 2. The query has not been cleared in the meantime
      // 3. The conversationId matches activeConversationId
      if (
        searchId === activeSearchIdRef.current &&
        res &&
        (!res.conversation_id || String(res.conversation_id) === String(activeConversationId))
      ) {
        setServerResults(res);
      }
    } catch (err) {
      console.warn('Backend search error, falling back to local search:', err);
    } finally {
      if (searchId === activeSearchIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  // Handle immediate query clearing
  const handleClearQuery = () => {
    activeSearchIdRef.current += 1;
    setQuery('');
    setServerResults(null);
    setIsLoading(false);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    searchInputRef.current?.focus();
  };

  const handleQueryChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (!val.trim()) {
      activeSearchIdRef.current += 1;
      setServerResults(null);
      setIsLoading(false);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    }
  };

  // Trigger search on query or filter changes with debounce (only when query has non-whitespace characters)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = query.trim();
    if (!trimmed) {
      activeSearchIdRef.current += 1;
      setServerResults(null);
      setIsLoading(false);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      performSearch(query, selectedFilter);
    }, 200);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, selectedFilter, activeConversationId]);

  // Combine local in-memory messages search + backend server results
  const combinedResults = useMemo(() => {
    const qClean = query.trim().toLowerCase();

    // Do NOT display any messages or files if query.trim() is empty
    if (!qClean) {
      return { messages: [], files: [] };
    }

    const filterKey = selectedFilter;
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/i;

    // 1. Compute local in-memory results from loaded messages
    const localMsgs = [];
    const localFiles = [];

    currentMessages.forEach((m) => {
      if (m.isDeleted) return;

      // Strict in-conversation check: Ensure message belongs to activeConversationId
      if (m.conversationId && String(m.conversationId) !== String(activeConversationId)) return;
      if (m.conversation_id && String(m.conversation_id) !== String(activeConversationId)) return;

      const text = m.text || '';
      const sender = m.senderName || '';
      const fileObj = m.file;
      const fileName = fileObj?.name || m.attachmentName || '';
      const fileType = fileObj?.type || m.attachmentType || '';
      const fileUrl = fileObj?.url || m.attachmentUrl || '';
      const fileSize = fileObj?.size || m.attachmentSize || 0;
      const hasFile = Boolean(fileUrl || fileName);

      // Match filter
      let passFilter = true;
      if (filterKey === 'messages') passFilter = Boolean(text.trim());
      else if (filterKey === 'photos') passFilter = fileType === 'image' || /\.(jpg|jpeg|png|webp|gif)$/i.test(fileName);
      else if (filterKey === 'videos') passFilter = fileType === 'video' || /\.(mp4|webm|mov)$/i.test(fileName);
      else if (filterKey === 'documents') passFilter = !['image', 'video'].includes(fileType) && hasFile;
      else if (filterKey === 'links') passFilter = urlRegex.test(text);

      if (!passFilter) return;

      // Match query
      const matchesText = text.toLowerCase().includes(qClean);
      const matchesSender = sender.toLowerCase().includes(qClean);
      const matchesFile = hasFile && (
        fileName.toLowerCase().includes(qClean) ||
        fileType.toLowerCase().includes(qClean)
      );

      if (['all', 'messages', 'links'].includes(filterKey)) {
        if (matchesText || matchesSender || matchesFile) {
          localMsgs.push({
            id: m.id,
            conversation_id: activeConversationId,
            sender_name: sender,
            text,
            created_at: m.timestamp || m.createdAt,
            attachment_name: fileName || null,
            attachment_type: fileType || null,
            attachment_url: fileUrl || null,
          });
        }
      }

      if (hasFile && ['all', 'photos', 'videos', 'documents'].includes(filterKey)) {
        const matchesCaption = Boolean(text && text.toLowerCase().includes(qClean));
        if (matchesFile || matchesCaption) {
          localFiles.push({
            id: `file_${m.id}`,
            message_id: m.id,
            conversation_id: activeConversationId,
            name: fileName,
            category: fileType,
            size: fileSize,
            url: fileUrl,
            sender_name: sender,
            created_at: m.timestamp || m.createdAt,
            caption: text,
          });
        }
      }
    });

    // 2. Merge with server results without duplicates, strictly checking activeConversationId
    const isServerResultMatching = serverResults?.conversation_id && String(serverResults.conversation_id) === String(activeConversationId);
    const serverMsgs = isServerResultMatching ? (serverResults?.messages || []) : [];
    const serverFiles = isServerResultMatching ? (serverResults?.files || []) : [];

    const mergedMsgsMap = new Map();
    localMsgs.forEach((m) => mergedMsgsMap.set(String(m.id), m));
    serverMsgs.forEach((m) => {
      if (m.conversation_id && String(m.conversation_id) !== String(activeConversationId)) return;
      mergedMsgsMap.set(String(m.id), m);
    });

    const mergedFilesMap = new Map();
    localFiles.forEach((f) => mergedFilesMap.set(String(f.message_id || f.id), f));
    serverFiles.forEach((f) => {
      if (f.conversation_id && String(f.conversation_id) !== String(activeConversationId)) return;
      mergedFilesMap.set(String(f.message_id || f.id), f);
    });

    return {
      messages: Array.from(mergedMsgsMap.values()),
      files: Array.from(mergedFilesMap.values()),
    };
  }, [query, selectedFilter, currentMessages, serverResults, activeConversationId]);

  const totalResults = combinedResults.messages.length + combinedResults.files.length;

  return (
    <div className="absolute inset-0 sm:relative sm:inset-auto w-full sm:w-80 md:w-96 border-l border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full shrink-0 z-30 sm:z-20 animate-fade-in shadow-lg">
      {/* Header */}
      <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-[#3155D9] dark:text-blue-400" />
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Search in Chat
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Close search"
          aria-label="Close search"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={handleQueryChange}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Search messages or files..."
            className="w-full pl-9 pr-8 py-2 bg-slate-100/80 dark:bg-slate-800/80 text-xs rounded-xl border border-transparent focus:border-[#3155D9] focus:bg-white dark:focus:bg-slate-800 focus:outline-none text-slate-900 dark:text-slate-100 placeholder-slate-400 transition-all"
          />
          {query ? (
            <button
              type="button"
              onClick={handleClearQuery}
              className="absolute right-2.5 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : isLoading ? (
            <Loader2 className="w-3.5 h-3.5 text-[#3155D9] animate-spin absolute right-2.5" />
          ) : null}
        </div>

        {/* WhatsApp-Style Search Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-2.5 scroll-smooth">
          {FILTER_TABS.map((tab) => {
            const isActive = selectedFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedFilter(tab.key)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400 border border-[#3155D9]/30 dark:border-blue-500/40 font-semibold shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200/70 dark:bg-slate-800 dark:hover:bg-slate-700/70 text-slate-600 dark:text-slate-400 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {!query.trim() ? (
          <div className="py-16 px-4 text-center select-none">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Search className="w-5 h-5 opacity-50" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Search in this chat
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-[220px] mx-auto leading-relaxed">
              Search for messages, sender names, photos, documents, videos, or links.
            </p>
          </div>
        ) : totalResults === 0 ? (
          <div className="py-16 px-4 text-center select-none">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Search className="w-5 h-5 opacity-60" />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              No results found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[240px] mx-auto leading-relaxed">
              No messages, files, or attachments matching "{query.trim()}" were found in this conversation.
            </p>
          </div>
        ) : (
          <>
            {/* Section 1: Messages */}
            {combinedResults.messages.length > 0 && (
              <div>
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#3155D9]" />
                    Messages
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                    {combinedResults.messages.length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {combinedResults.messages.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => onJumpToMessage(m.id)}
                      className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-slate-100/80 dark:border-slate-800/80 cursor-pointer transition-all group/item"
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-bold text-slate-900 dark:text-slate-100 group-hover/item:text-[#3155D9] dark:group-hover/item:text-blue-400 transition-colors">
                          {m.sender_name || 'User'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {m.created_at}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {m.text || (m.attachment_name ? `📎 ${m.attachment_name}` : '')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 2: Files & Attachments */}
            {combinedResults.files.length > 0 && (
              <div>
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    Files
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                    {combinedResults.files.length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {combinedResults.files.map((file) => {
                    const badge = getFileBadge(file.name, file.category);
                    const IconComponent = badge.icon;
                    return (
                      <div
                        key={file.id || file.message_id}
                        onClick={() => onJumpToMessage(file.message_id)}
                        className="p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-slate-100/80 dark:border-slate-800/80 cursor-pointer transition-all flex items-center gap-2.5 group/file"
                      >
                        {/* File Thumbnail or Type Badge */}
                        {file.category === 'image' && file.url ? (
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/80 dark:border-slate-700">
                            <img
                              src={appendAuthToken(file.url)}
                              alt={file.name}
                              className="w-full h-full object-cover group-hover/file:scale-105 transition-transform"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          </div>
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-lg shrink-0 flex flex-col items-center justify-center font-bold text-[9px] ${badge.color} border border-black/5 dark:border-white/5`}
                          >
                            <IconComponent className="w-4 h-4 mb-0.5" />
                            <span>{badge.label}</span>
                          </div>
                        )}

                        {/* File Info */}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover/file:text-[#3155D9] dark:group-hover/file:text-blue-400 transition-colors">
                            {file.name || 'Attachment'}
                          </p>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5 truncate">
                            <span className="font-medium text-slate-600 dark:text-slate-300">
                              {file.sender_name || 'Sender'}
                            </span>
                            <span>•</span>
                            <span>{file.created_at}</span>
                            {file.size ? (
                              <>
                                <span>•</span>
                                <span>{formatFileSize(file.size)}</span>
                              </>
                            ) : null}
                          </div>
                          {file.caption ? (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 italic">
                              "{file.caption}"
                            </p>
                          ) : null}
                        </div>

                        {/* Jump indicator arrow */}
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover/file:text-[#3155D9] dark:text-slate-600 dark:group-hover/file:text-blue-400 shrink-0 transition-colors" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ChatSearchPanel;

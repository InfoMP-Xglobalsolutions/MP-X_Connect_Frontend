import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Send,
  Paperclip,
  X,
  Video,
  FileText,
  Archive,
  Image as ImageIcon,
  Loader2,
  Reply,
  Edit3,
  Check,
  Smile,
  AlertCircle,
  Info,
  // CHANGES
  Laptop,
} from '@/icons/pageIcons';
import EmojiPicker from './EmojiPicker';
import MentionDropdown from './MentionDropdown';
import { findMentionQuery, insertMention } from '../../utils/mentionHelper';
import { ALLOWED_FILE_EXTENSIONS, validateAttachmentFile } from '../../services/messageService';

// CHANGES
export const ALL_SUPPORTED_ATTACHMENT_TYPES = [
  // CHANGES
  ...ALLOWED_FILE_EXTENSIONS.doc,
  // CHANGES
  ...ALLOWED_FILE_EXTENSIONS.photo,
  // CHANGES
  ...ALLOWED_FILE_EXTENSIONS.video,
  // CHANGES
  ...ALLOWED_FILE_EXTENSIONS.zip,
  // CHANGES
  'image/*',
  // CHANGES
  'video/*',
  // CHANGES
  'application/pdf',
  // CHANGES
  'application/zip',
  // CHANGES
  'application/x-zip-compressed',
  // CHANGES
  'application/msword',
  // CHANGES
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  // CHANGES
  'application/vnd.ms-excel',
  // CHANGES
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  // CHANGES
  'application/vnd.ms-powerpoint',
  // CHANGES
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // CHANGES
  'text/plain',
  // CHANGES
  'text/csv',
// CHANGES
].join(',');

// CHANGES
export const ATTACHMENT_OPTIONS = [
  // CHANGES
  {
    // CHANGES
    id: 'computer',
    // CHANGES
    label: 'Upload from computer',
    // CHANGES
    accept: ALL_SUPPORTED_ATTACHMENT_TYPES,
    // CHANGES
    type: 'all',
  // CHANGES
  },
// CHANGES
];

export const MessageInput = ({
  onSendMessage,
  disabled,
  isDeactivated = false,
  isUploading,
  uploadProgress = 0,
  replyingTo = null,
  onCancelReply = null,
  editingMessage = null,
  onSaveEdit = null,
  onCancelEdit = null,
  droppedFile = null,
  onClearDroppedFile = null,
  conversationId = null,
  onTypingStart = null,
  onTypingStop = null,
  isGroupChat = false,
  conversationMembers = [],
  currentUserId = null,
}) => {
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [noticeMessage, setNoticeMessage] = useState(null);

  // Group chat WhatsApp-style @mention dropdown state
  const [mentionState, setMentionState] = useState(null); // { query: string, atIndex: number } | null
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionedUserIds, setMentionedUserIds] = useState([]);

  // Compute filtered mention suggestions for keyboard navigation and rendering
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

    const filtered = (conversationMembers || []).filter((m) => {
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
  }, [isGroupChat, mentionState, conversationMembers, currentUserId]);

  const fileInputRef = useRef(null);
  const menuRef = useRef(null);
  const textareaRef = useRef(null);

// CHANGES
  // Real-time typing tracking refs
// CHANGES
  const isTypingRef = useRef(false);
// CHANGES
  const typingTimeoutRef = useRef(null);
// CHANGES
  const lastTypingSentRef = useRef(0);

// CHANGES
  const stopTypingNow = () => {
// CHANGES
    if (typingTimeoutRef.current) {
// CHANGES
      clearTimeout(typingTimeoutRef.current);
// CHANGES
      typingTimeoutRef.current = null;
// CHANGES
    }
// CHANGES
    lastTypingSentRef.current = 0;
// CHANGES
    if (isTypingRef.current) {
// CHANGES
      isTypingRef.current = false;
// CHANGES
      onTypingStop?.();
// CHANGES
    }
// CHANGES
  };

// CHANGES
  const triggerTyping = (val) => {
// CHANGES
    const hasText = Boolean(val && val.length > 0);
// CHANGES
    if (hasText) {
// CHANGES
      const now = Date.now();
// CHANGES
      // Send typing_start on first keystroke OR refresh every 1800ms while user continues typing
// CHANGES
      if (!isTypingRef.current || now - lastTypingSentRef.current > 1800) {
// CHANGES
        isTypingRef.current = true;
// CHANGES
        lastTypingSentRef.current = now;
// CHANGES
        onTypingStart?.();
// CHANGES
      }
// CHANGES
      if (typingTimeoutRef.current) {
// CHANGES
        clearTimeout(typingTimeoutRef.current);
// CHANGES
      }
// CHANGES
      typingTimeoutRef.current = setTimeout(() => {
// CHANGES
        stopTypingNow();
// CHANGES
      }, 2500); // 2.5s inactivity safety timeout
// CHANGES
    } else {
// CHANGES
      stopTypingNow();
// CHANGES
    }
// CHANGES
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    const cursor = e.target.selectionStart ?? val.length;
    setText(val);
    triggerTyping(val);

    if (isGroupChat) {
      const match = findMentionQuery(val, cursor);
      setMentionState(match);
      if (match) {
        setMentionIndex(0);
      }
    } else if (mentionState !== null) {
      setMentionState(null);
    }
  };

  const handleTextareaSelect = (e) => {
    if (!isGroupChat) return;
    const cursor = e.target.selectionStart;
    const match = findMentionQuery(text, cursor);
    setMentionState(match);
    if (match) {
      setMentionIndex(0);
    }
  };

  const handleSelectMention = (item) => {
    if (!mentionState) return;
    const textarea = textareaRef.current;
    const cursor = textarea?.selectionStart ?? text.length;
    const { newText, newCursor } = insertMention(text, cursor, mentionState.atIndex, item);
    setText(newText);
    setMentionState(null);

    // Track mentioned user IDs
    if (item.isAll) {
      const otherMemberIds = (conversationMembers || [])
        .map((m) => m.id || m.employee_id || m.user_id)
        .filter((id) => id && String(id).toLowerCase() !== String(currentUserId).toLowerCase());
      setMentionedUserIds((prev) => Array.from(new Set([...prev, 'ALL', ...otherMemberIds])));
    } else {
      const uid = item.employee_id || item.id || item.user_id;
      if (uid) {
        setMentionedUserIds((prev) => Array.from(new Set([...prev, uid])));
      }
    }

    triggerTyping(newText);

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursor, newCursor);
      }
    }, 0);
  };

  // Clean up typing timers and text on conversation switch or unmount
  useEffect(() => {
    stopTypingNow();
    setMentionState(null);
    setMentionedUserIds([]);
    return () => {
      stopTypingNow();
    };
  }, [conversationId]);

  const handleSelectEmoji = (emoji) => {
    const textarea = textareaRef.current;
    let nextText = '';
    if (!textarea) {
      nextText = text + emoji;
      setText(nextText);
    } else {
      const start = textarea.selectionStart ?? text.length;
      const end = textarea.selectionEnd ?? text.length;
      nextText = text.substring(0, start) + emoji + text.substring(end);
      setText(nextText);

      setTimeout(() => {
        textarea.focus();
        const newCursorPos = start + emoji.length;
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    }
    triggerTyping(nextText);
  };

  // Sync editing text if in editing mode
  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.text || '');
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  // Close attachment menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        !e.target.closest('.attachment-btn')
      ) {
        setIsAttachmentMenuOpen(false);
      }
    };
    if (isAttachmentMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAttachmentMenuOpen]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(Math.max(textarea.scrollHeight, 38), 110);
      textarea.style.height = `${newHeight}px`;
    }
  }, [text]);

  // Auto-dismiss validation errors after 6s
  useEffect(() => {
    if (validationError) {
      const timer = setTimeout(() => setValidationError(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [validationError]);

  // Auto-dismiss multi-file notices after 5s
  useEffect(() => {
    if (noticeMessage) {
      const timer = setTimeout(() => setNoticeMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [noticeMessage]);

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileType = (file) => {
    if (!file) return 'document';
    const mime = file.type || '';
    const name = (file.name || '').toLowerCase();

    if (mime.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(name)) {
      return 'image';
    }
    if (mime.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(name)) {
      return 'video';
    }
    if (/\.(zip|rar|7z|tar|gz)$/i.test(name) || mime.includes('zip')) {
      return 'zip';
    }
    return 'document';
  };

  const processIncomingFile = (rawFile, allCount = 1) => {
    if (!rawFile) return;

    // Ensure file has a proper name & extension (especially for pasted screenshot blobs)
    let file = rawFile;
    if (!file.name || !file.name.includes('.')) {
      const mimeToExt = {
        'image/png': '.png',
        'image/jpeg': '.jpg',
        'image/jpg': '.jpg',
        'image/webp': '.webp',
        'image/gif': '.png',
        'video/mp4': '.mp4',
        'video/webm': '.webm',
        'video/quicktime': '.mov',
        'application/pdf': '.pdf',
        'application/zip': '.zip',
      };
      const ext = mimeToExt[file.type] || (file.type?.startsWith('image/') ? '.png' : '');
      if (ext) {
        const baseName =
          file.name && file.name !== 'blob' && file.name !== 'image'
            ? file.name
            : `pasted-image-${Date.now()}`;
        file = new File([rawFile], `${baseName}${ext}`, { type: rawFile.type || 'image/png' });
      }
    }

    const validation = validateAttachmentFile(file);
    if (!validation.valid) {
      setValidationError(validation.error);
      return;
    }

    if (allCount > 1) {
      setNoticeMessage(`Attached "${file.name}". (Only one attachment per message is supported)`);
    } else {
      setNoticeMessage(null);
    }
    setValidationError(null);

    if (filePreview?.url) {
      URL.revokeObjectURL(filePreview.url);
    }

    const fileType = validation.category;
    let previewUrl = null;
    if (fileType === 'image') {
      previewUrl = URL.createObjectURL(file);
    }

    setSelectedFile(file);
    setFilePreview({
      name: file.name,
      size: file.size,
      type: fileType,
      url: previewUrl,
    });
  };

  const handlePaste = (e) => {
    if (disabled || isUploading || isDeactivated) return;

    const clipboardData = e.clipboardData;
    if (!clipboardData) return;

    let fileToAttach = null;
    let allFileCount = 0;

    if (clipboardData.files && clipboardData.files.length > 0) {
      allFileCount = clipboardData.files.length;
      fileToAttach = clipboardData.files[0];
    } else if (clipboardData.items && clipboardData.items.length > 0) {
      for (let i = 0; i < clipboardData.items.length; i++) {
        const item = clipboardData.items[i];
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) {
            allFileCount += 1;
            if (!fileToAttach) {
              fileToAttach = file;
            }
          }
        }
      }
    }

    if (!fileToAttach) {
      // Normal text paste: let browser natively insert text into textarea
      return;
    }

    // A file was pasted: prevent default browser paste
    e.preventDefault();

    if (editingMessage) {
      setNoticeMessage('Cannot attach files while editing a message. Please save or cancel editing first.');
      return;
    }

    processIncomingFile(fileToAttach, allFileCount);
  };

  // Sync dropped file when sent from ChatWindow
  useEffect(() => {
    if (droppedFile?.file) {
      processIncomingFile(droppedFile.file, droppedFile.allCount || 1);
      if (onClearDroppedFile) onClearDroppedFile();
    }
  }, [droppedFile]);

  // CHANGES
  const handleUploadFromComputer = () => {
    // CHANGES
    setIsAttachmentMenuOpen(false);
    // CHANGES
    if (!fileInputRef.current) return;
    // CHANGES
    fileInputRef.current.accept = ALL_SUPPORTED_ATTACHMENT_TYPES;
    // CHANGES
    fileInputRef.current.click();
  // CHANGES
  };

  // CHANGES
  const handleOpenPicker = (option) => {
    // CHANGES
    setIsAttachmentMenuOpen(false);
    // CHANGES
    if (!fileInputRef.current) return;
    // CHANGES
    fileInputRef.current.accept = option?.accept || ALL_SUPPORTED_ATTACHMENT_TYPES;
    // CHANGES
    fileInputRef.current.click();
  // CHANGES
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processIncomingFile(file, 1);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = () => {
    if (filePreview?.url) {
      URL.revokeObjectURL(filePreview.url);
    }
    setSelectedFile(null);
    setFilePreview(null);
    setValidationError(null);
    setNoticeMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e) => {
    // If group mention dropdown is active, intercept navigation keys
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
      handleSubmit(e);
    }
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    stopTypingNow();

    if (editingMessage && onSaveEdit) {
      if (!text.trim()) return;
      onSaveEdit(text.trim());
      setText('');
      setIsEmojiPickerOpen(false);
      setIsAttachmentMenuOpen(false);
      setMentionState(null);
      setMentionedUserIds([]);
      return;
    }

    if (!text.trim() && !selectedFile) return;

    onSendMessage({
      text: text.trim(),
      file: selectedFile,
      replyToId: replyingTo?.id || null,
      mentions: mentionedUserIds.length > 0 ? mentionedUserIds : undefined,
    });

    if (filePreview?.url) {
      URL.revokeObjectURL(filePreview.url);
    }
    setText('');
    setSelectedFile(null);
    setFilePreview(null);
    setValidationError(null);
    setNoticeMessage(null);
    setIsEmojiPickerOpen(false);
    setIsAttachmentMenuOpen(false);
    setMentionState(null);
    setMentionedUserIds([]);
    if (onCancelReply) onCancelReply();
  };

  if (isDeactivated) {
    return (
      <div className="p-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400 select-none">
        This account is deactivated. You cannot send new messages.
      </div>
    );
  }

  return (
    <div className="relative border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
      {/* Upload Progress Bar */}
      {isUploading && (
        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1 overflow-hidden">
          <div
            className="bg-[#3155D9] h-full transition-all duration-200 ease-out"
            style={{ width: `${uploadProgress > 0 ? uploadProgress : 40}%` }}
          />
        </div>
      )}

      {/* Validation Error Banner */}
      {validationError && (
        <div className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900/60 flex items-center justify-between text-xs text-rose-700 dark:text-rose-400 animate-fade-in">
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span className="truncate">{validationError}</span>
          </div>
          <button
            type="button"
            onClick={() => setValidationError(null)}
            className="p-1 rounded-full hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-500 shrink-0"
            title="Dismiss error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Multi-file Notice Banner */}
      {noticeMessage && (
        <div className="px-3.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200 dark:border-blue-900/60 flex items-center justify-between text-[11px] text-blue-700 dark:text-blue-300 animate-fade-in">
          <div className="flex items-center gap-1.5 min-w-0 pr-2">
            <Info className="w-3.5 h-3.5 shrink-0 text-[#3155D9] dark:text-blue-400" />
            <span className="truncate">{noticeMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            className="p-1 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-500 shrink-0"
            title="Dismiss notice"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Replying Banner */}
      {replyingTo && (
        <div className="px-3.5 py-2 bg-[#EEF4FF] dark:bg-[#1e2d5a]/40 border-b border-[#D6E4FF] dark:border-slate-800 flex items-center justify-between border-l-4 border-[#3155D9] animate-fade-in">
          <div className="min-w-0 flex-1 pr-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#3155D9] dark:text-blue-400">
              <Reply className="w-3.5 h-3.5" />
              <span>Replying to {replyingTo.senderName}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
              {replyingTo.text ||
                (replyingTo.attachmentType === 'image'
                  ? '📷 Photo'
                  : replyingTo.attachmentType === 'video'
                  ? '🎥 Video'
                  : replyingTo.attachmentType === 'zip'
                  ? `📦 ${replyingTo.attachmentName || 'ZIP file'}`
                  : `📄 ${replyingTo.attachmentName || 'Document'}`)}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            title="Cancel reply"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Editing Banner */}
      {editingMessage && (
        <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 flex items-center justify-between border-l-4 border-amber-500 animate-fade-in">
          <div className="min-w-0 flex-1 pr-2">
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <Edit3 className="w-3.5 h-3.5" /> Editing message
            </span>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
              {editingMessage.text}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            title="Cancel edit"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* File Preview Bar */}
      {filePreview && (
        <div className="px-3.5 py-2 bg-white dark:bg-slate-800 border-b border-slate-200/80 dark:border-slate-700 flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2.5 min-w-0">
            {filePreview.type === 'image' && filePreview.url ? (
              <img
                src={filePreview.url}
                alt="Upload preview"
                className="w-10 h-10 object-cover rounded-md border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : filePreview.type === 'video' ? (
              <div className="w-10 h-10 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 flex items-center justify-center shrink-0">
                <Video className="w-5 h-5" />
              </div>
            ) : filePreview.type === 'zip' ? (
              <div className="w-10 h-10 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center shrink-0">
                <Archive className="w-5 h-5" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-md bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 text-[#3155D9] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-[#3155D9]" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#172033] dark:text-slate-200 truncate max-w-xs sm:max-w-md">
                {filePreview.name}
              </p>
              <p className="text-[10px] text-[#7A879D] dark:text-slate-400">
                {filePreview.type.toUpperCase()} • {formatFileSize(filePreview.size)}
              </p>
            </div>
          </div>

          {!isUploading && (
            <button
              type="button"
              onClick={handleRemoveFile}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              title="Remove attachment"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* WhatsApp-Style Emoji Picker */}
      {isEmojiPickerOpen && (
        <EmojiPicker
          onSelectEmoji={handleSelectEmoji}
          onClose={() => setIsEmojiPickerOpen(false)}
        />
      )}

      {/* // CHANGES */}
      {/* Attachment Menu with single "Upload from computer" option */}
      {/* // CHANGES */}
      {isAttachmentMenuOpen && (
        // CHANGES
        <div
          // CHANGES
          ref={menuRef}
          // CHANGES
          className="absolute bottom-14 right-14 sm:right-16 z-50 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-700 p-1.5 min-w-[210px] sm:min-w-[220px] flex flex-col gap-0.5 animate-fade-in select-none"
        // CHANGES
        >
          {/* // CHANGES */}
          <button
            // CHANGES
            type="button"
            // CHANGES
            onClick={handleUploadFromComputer}
            // CHANGES
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/60 text-left transition-colors group cursor-pointer w-full"
          // CHANGES
          >
            {/* // CHANGES */}
            <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 text-[#3155D9] dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform border border-[#3155D9]/15 dark:border-blue-500/20 shadow-2xs">
              {/* // CHANGES */}
              <Laptop className="w-4 h-4 text-[#3155D9] dark:text-blue-400" />
            {/* // CHANGES */}
            </div>
            {/* // CHANGES */}
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 group-hover:text-[#3155D9] dark:group-hover:text-blue-400">
              {/* // CHANGES */}
              Upload from computer
            {/* // CHANGES */}
            </span>
          {/* // CHANGES */}
          </button>
        {/* // CHANGES */}
        </div>
      // CHANGES
      )}

      {/* // CHANGES */}
      {/* Hidden File Input (supports all allowed attachment types) */}
      {/* // CHANGES */}
      <input
        // CHANGES
        type="file"
        // CHANGES
        ref={fileInputRef}
        // CHANGES
        accept={ALL_SUPPORTED_ATTACHMENT_TYPES}
        // CHANGES
        onChange={handleFileChange}
        // CHANGES
        className="hidden"
      />

      {/* WhatsApp-Style Group @Mention Dropdown */}
      {isGroupChat && (
        <MentionDropdown
          isOpen={mentionState !== null}
          onClose={() => setMentionState(null)}
          onSelect={handleSelectMention}
          members={conversationMembers}
          currentUserId={currentUserId}
          query={mentionState?.query || ''}
          selectedIndex={mentionIndex}
          setSelectedIndex={setMentionIndex}
        />
      )}

      {/* Input Bar: Emoji (left) | Center Textarea | Attachment (right) | Send Button (far right) */}
      <form onSubmit={handleSubmit} onPaste={handlePaste} className="flex items-center gap-2 p-2 sm:p-2.5">
        {/* WhatsApp-Style Rounded Input Capsule */}
        <div className="flex-1 flex items-center gap-1.5 sm:gap-2 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-2xl sm:rounded-3xl px-2.5 sm:px-3 py-1 shadow-2xs focus-within:ring-2 focus-within:ring-[#3155D9]/30 focus-within:border-[#3155D9] transition-all min-h-[42px]">
          {/* 1. Emoji / Smiley Button at the LEFT */}
          <button
            type="button"
            onClick={() => {
              setIsEmojiPickerOpen((prev) => !prev);
              setIsAttachmentMenuOpen(false);
            }}
            disabled={disabled || isUploading}
            className={`emoji-toggle-btn p-1.5 rounded-full transition-all shrink-0 ${
              isEmojiPickerOpen
                ? 'text-[#3155D9] bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 dark:text-blue-400'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
            } disabled:opacity-40`}
            title="Emoji"
          >
            <Smile className="w-5 h-5" />
          </button>

          {/* 2. Flexible Multiline Textarea in the CENTER */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleTextChange}
            onSelect={handleTextareaSelect}
            onClick={handleTextareaSelect}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              editingMessage
                ? 'Edit message (Enter to save, Esc to cancel)...'
                : selectedFile
                ? 'Add a caption (optional)...'
                : replyingTo
                ? `Reply to ${replyingTo.senderName}...`
                : isGroupChat
                ? 'Type a message... (Type @ to mention)'
                : 'Type a message'
            }
            disabled={disabled || isUploading}
            className="flex-1 bg-transparent border-0 focus:outline-none resize-none py-1.5 px-1 text-xs text-[#172033] dark:text-slate-100 placeholder-[#7A879D] leading-relaxed max-h-[110px]"
          />

          {/* 3. Attachment / Paperclip Button on the RIGHT (immediately before Send) */}
          {!editingMessage && (
            <button
              type="button"
              onClick={() => {
                setIsAttachmentMenuOpen((prev) => !prev);
                setIsEmojiPickerOpen(false);
              }}
              disabled={disabled || isUploading}
              className={`attachment-btn p-1.5 rounded-full transition-all shrink-0 ${
                isAttachmentMenuOpen
                  ? 'text-[#3155D9] bg-[#EEF4FF] dark:bg-[#1e2d5a]/60 dark:text-blue-400'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
              } disabled:opacity-40`}
              title="Attach"
            >
              <Paperclip className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 4. Send / Save Button on the far RIGHT */}
        <button
          type="submit"
          disabled={
            editingMessage
              ? !text.trim() || disabled
              : (!text.trim() && !selectedFile) || disabled || isUploading
          }
          className={`w-10 h-10 rounded-full text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm shrink-0 flex items-center justify-center ${
            editingMessage
              ? 'bg-amber-600 hover:bg-amber-500'
              : 'bg-[#3155D9] hover:bg-[#2647C7] active:scale-95'
          }`}
          title={editingMessage ? 'Save edit' : 'Send'}
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : editingMessage ? (
            <Check className="w-4 h-4 stroke-[2.5]" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  );
};

export default MessageInput;

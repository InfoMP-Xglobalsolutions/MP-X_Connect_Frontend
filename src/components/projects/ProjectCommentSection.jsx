import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { Send, AtSign, Trash2, Paperclip, X, Image as ImageIcon, Pencil, Check, Lock } from '@/icons/pageIcons';
import Avatar from '../common/Avatar';
import Button from '../common/Button';
import { employeeService } from '../../services/employeeService';
import { projectService, isSameProjectId } from '../../services/projectService';
import { deduplicateComments, parseCommentData, resolveCommentImageUrl, canUserCommentOnProject, parseCommentTimestamp } from '../../utils/helpers';

export const ProjectCommentSection = ({
  project,
  currentUser,
  comments = [],
  onPostComment,
  onDeleteComment,
  onEditComment,
  isPosting = false,
  canComment: canCommentProp,
}) => {
  const canComment = canCommentProp !== undefined
    ? Boolean(canCommentProp)
    : canUserCommentOnProject(project, currentUser);
  const [message, setMessage] = useState('');
  const [mentionList, setMentionList] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionFilter, setSuggestionFilter] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [imageError, setImageError] = useState('');
  const [previewModalImage, setPreviewModalImage] = useState(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  // Edit comment state
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [editingImage, setEditingImage] = useState(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isEditUploading, setIsEditUploading] = useState(false);
  const [editImageError, setEditImageError] = useState('');
  const editFileInputRef = useRef(null);
  const commentsContainerRef = useRef(null);

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB limit

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type || !file.type.startsWith('image/')) {
      setImageError('Please select a valid image file (PNG, JPG, WebP, GIF)');
      setSelectedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setImageError(`Image size must be less than 5 MB (selected file: ${(file.size / (1024 * 1024)).toFixed(1)} MB)`);
      setSelectedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setImageError('');
    const previewUrl = URL.createObjectURL(file);
    setSelectedImage({
      file,
      name: file.name,
      size: (file.size / 1024).toFixed(1),
      previewUrl,
    });
  };

  const handleRemoveImage = () => {
    if (selectedImage?.previewUrl && selectedImage.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedImage.previewUrl);
    }
    setSelectedImage(null);
    setImageError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleStartEdit = (comment, currentCleanText, currentImageUrl) => {
    const commentKey = comment.id || comment.created_at || `${comment.author_name || comment.author}-${comment.created_at || comment.message}`;
    setEditingCommentId(commentKey);
    setEditingText(currentCleanText || '');
    setEditingImage(currentImageUrl || null);
    setEditImageError('');
  };

  const handleCancelEdit = () => {
    if (editingImage?.previewUrl && editingImage.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(editingImage.previewUrl);
    }
    setEditingCommentId(null);
    setEditingText('');
    setEditingImage(null);
    setEditImageError('');
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const handleEditImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type || !file.type.startsWith('image/')) {
      setEditImageError('Please select a valid image file (PNG, JPG, WebP, GIF)');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setEditImageError(`Image size must be less than 5 MB (selected file: ${(file.size / (1024 * 1024)).toFixed(1)} MB)`);
      return;
    }

    setEditImageError('');
    const previewUrl = URL.createObjectURL(file);
    setEditingImage({
      file,
      name: file.name,
      size: (file.size / 1024).toFixed(1),
      previewUrl,
    });
  };

  const handleRemoveEditImage = () => {
    if (editingImage?.previewUrl && editingImage.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(editingImage.previewUrl);
    }
    setEditingImage(null);
    setEditImageError('');
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const handleSaveEdit = async (comment) => {
    const commentKey = comment.id || comment.created_at || `${comment.author_name || comment.author}-${comment.created_at || comment.message}`;
    if (!onEditComment) return;

    let finalImageUrl = typeof editingImage === 'string' ? editingImage : null;

    if (editingImage && typeof editingImage === 'object' && editingImage.file) {
      setIsEditUploading(true);
      try {
        const pid = project?.rawId || project?.id || '';
        finalImageUrl = await projectService.uploadCommentImage(editingImage.file, pid);
      } catch (err) {
        console.error('Failed to upload edit image:', err);
        setEditImageError('Failed to upload image. Please try again.');
        setIsEditUploading(false);
        return;
      } finally {
        setIsEditUploading(false);
      }
    }

    const cleanMsg = editingText.trim();
    if (!cleanMsg && !finalImageUrl) {
      return;
    }

    setIsSavingEdit(true);
    try {
      const nowIso = new Date().toISOString();
      await onEditComment(commentKey, {
        message: cleanMsg,
        old_message: comment.message,
        image_url: finalImageUrl,
        is_edited: true,
        updated_at: nowIso,
      });
      handleCancelEdit();
    } catch (err) {
      console.error('Failed to save edited comment:', err);
      setEditImageError('Failed to save comment edit');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const reduxEmployees = useSelector((state) => state.employees?.employees || []);

  useEffect(() => {
    let list = [];
    const seen = new Set();

    const addPerson = (name, role, email = '', avatar = '') => {
      if (!name || name === 'Unassigned') return;
      const key = (email || name).toLowerCase().trim();
      if (seen.has(key)) return;
      seen.add(key);
      list.push({
        name: name.trim(),
        role: role || 'Member',
        email: (email || '').trim(),
        avatar,
      });
    };

    addPerson('Super Administrator', 'SUPER_ADMIN / Executive', 'admin@mp-xglobal.com');
    addPerson('System Admin', 'ADMIN / System Administrator', 'admin@mpx.com');
    addPerson('Project Manager', 'MANAGER / Operations', 'manager@mpx.com');
    if (project?.lead) addPerson(project.lead, 'Project Lead', project.leadEmail || '');
    if (project?.reviewerName || project?.reviewer) addPerson(project.reviewerName || project.reviewer, 'Reviewer');

    const team = Array.isArray(project?.team)
      ? project.team
      : String(project?.teamMembers || '').split(',').map((n) => ({ name: n.trim(), role: 'Team Member' }));

    team.forEach((m) => {
      const n = typeof m === 'string' ? m : m.name;
      const r = typeof m === 'object' ? m.role : 'Team Member';
      const em = typeof m === 'object' ? (m.email || m.corporate_email || '') : '';
      addPerson(n, r, em);
    });

    // Reuse Redux corporate directory if available without extra network calls
    if (reduxEmployees && reduxEmployees.length > 0) {
      reduxEmployees.forEach((e) => {
        addPerson(e.name, e.jobRole || e.role || 'Employee', e.corporate_email || e.email || e.personal_email || '');
      });
      setMentionList([...list]);
    } else {
      employeeService.getEmployees().then((emps) => {
        (emps || []).forEach((e) => {
          addPerson(e.name, e.jobRole || e.role || 'Employee', e.corporate_email || e.email || e.personal_email || '');
        });
        setMentionList([...list]);
      }).catch(() => {
        setMentionList([...list]);
      });
    }
  }, [project?.id, project?.project_id, project?.lead, project?.reviewer, project?.teamMembers, reduxEmployees]);

  const handleTextareaChange = (e) => {
    const text = e.target.value;
    const pos = e.target.selectionStart;
    setMessage(text);
    setCursorPos(pos);

    const textBeforeCursor = text.slice(0, pos);
    const lastAtPos = textBeforeCursor.lastIndexOf('@');

    if (lastAtPos !== -1 && lastAtPos < pos) {
      const query = textBeforeCursor.slice(lastAtPos + 1);
      if (!query.includes('\n') && query.length <= 35) {
        setSuggestionFilter(query.toLowerCase());
        setShowSuggestions(true);
        return;
      }
    }
    setShowSuggestions(false);
  };

  const handleSelectMention = (person) => {
    const textBeforeCursor = message.slice(0, cursorPos);
    const textAfterCursor = message.slice(cursorPos);
    const lastAtPos = textBeforeCursor.lastIndexOf('@');

    const mentionTag = person.email ? `@${person.email}` : `@${person.name}`;
    const newText = textBeforeCursor.slice(0, lastAtPos) + `${mentionTag} ` + textAfterCursor;
    setMessage(newText);
    setShowSuggestions(false);

    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isPosting || isUploading) return;
    if (!message.trim() && !selectedImage) return;

    let uploadedImageUrl = null;
    if (selectedImage?.file) {
      setIsUploading(true);
      try {
        const pid = project?.rawId || project?.id || '';
        uploadedImageUrl = await projectService.uploadCommentImage(selectedImage.file, pid);
      } catch (err) {
        console.error('Failed to upload comment image:', err);
        setImageError('Failed to upload image to server. Please try again.');
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    let cleanMessage = message.trim();
    cleanMessage = cleanMessage.replace(/\[ATTACHED_IMAGE:[^\]]+\]/g, '').trim();

    // Prevent submitting pure dashed divider spam without an image
    if (!uploadedImageUrl && /^[-=_~\s]+$/.test(cleanMessage)) {
      cleanMessage = '';
    }

    if (!cleanMessage && !uploadedImageUrl) return;

    if (selectedImage?.previewUrl && selectedImage.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedImage.previewUrl);
    }

    await onPostComment({
      message: cleanMessage,
      type: 'status',
      author: currentUser?.name || currentUser?.email || 'Employee',
      image_url: uploadedImageUrl,
    });

    setMessage('');
    setSelectedImage(null);
    setImageError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setShowSuggestions(false);
    if (commentsContainerRef.current) {
      commentsContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const filteredSuggestions = mentionList.filter((item) =>
    item.name.toLowerCase().includes(suggestionFilter) ||
    item.role.toLowerCase().includes(suggestionFilter) ||
    (item.email && item.email.toLowerCase().includes(suggestionFilter))
  );

  const renderFormattedMessage = (msg) => {
    if (!msg) return null;
    const lines = String(msg).split(/\r?\n/);

    return lines.map((line, lineIdx) => {
      // Check if this line is a horizontal dashed or delimiter line
      if (/^[ \t]*[-=_~]{3,}[ \t]*$/.test(line)) {
        return (
          <hr
            key={`divider_${lineIdx}`}
            className="my-2 border-t border-slate-200 dark:border-slate-700 w-full"
          />
        );
      }

      const normalizedLine = line
        .replace(/[\$₹]/g, 'INR ')
        .replace(/Rs\./gi, 'INR ')
        .replace(/INR\s+/gi, 'INR ');

      const parts = normalizedLine.split(
        /(@[A-Za-z0-9._%+-]+(?:@[A-Za-z0-9.-]+\.[A-Za-z]{2,})?|@[A-Za-z0-9._\s-]+?)(?=\s|$|[.,!?])/g
      );

      const renderedParts = parts.map((part, i) => {
        if (!part) return null;
        if (typeof part === 'string' && part.startsWith('@')) {
          const mentionTag = part.slice(1).trim();
          const isMatched = (mentionList || []).some(
            (m) =>
              m &&
              ((m.name && m.name.toLowerCase() === mentionTag.toLowerCase()) ||
                (m.email && m.email.toLowerCase() === mentionTag.toLowerCase()))
          );
          if (isMatched || part.length > 2) {
            return (
              <span
                key={i}
                className="inline-flex items-center gap-1 font-bold px-1.5 py-0.5 rounded-md bg-primary-100 text-primary-700 dark:bg-primary-950/60 dark:text-cyan-300 text-[11px] mx-0.5 shadow-2xs"
              >
                <AtSign className="w-3 h-3 text-primary-500" />
                {mentionTag}
              </span>
            );
          }
        }
        return part;
      });

      return (
        <React.Fragment key={`line_${lineIdx}`}>
          {renderedParts}
          {lineIdx < lines.length - 1 && <br />}
        </React.Fragment>
      );
    });
  };

  const formatCommentDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      let str = String(dateStr).trim();
      if ((str.includes('T') || str.includes(' ')) && !str.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(str)) {
        str = str.replace(' ', 'T') + 'Z';
      }
      const d = new Date(str);
      if (isNaN(d.getTime())) return String(dateStr).replace('T', ' ').slice(0, 16);
      return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata',
      });
    } catch (e) {
      return String(dateStr).split('T')[0];
    }
  };

  const uniqueComments = React.useMemo(() => {
    const list = deduplicateComments(comments);
    const targetPid = project?.rawId || project?.id || project?.project_id || '';
    const targetTitle = String(project?.title || project?.project_title || '').trim().toLowerCase();

    const filtered = list.filter((c) => {
      if (!c) return false;
      const pid = c.project_id || c.projectId;
      if (pid && targetPid) {
        return isSameProjectId(pid, targetPid);
      }
      if (c.project_title && targetTitle) {
        return String(c.project_title).trim().toLowerCase() === targetTitle;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const timeA = parseCommentTimestamp(a.updated_at || a.created_at);
      const timeB = parseCommentTimestamp(b.updated_at || b.created_at);
      if (timeA !== timeB) return timeB - timeA;
      const idA = Number(a.id) || 0;
      const idB = Number(b.id) || 0;
      return idB - idA;
    });
  }, [comments, project]);

  if (!canComment) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
          Project Comments {canComment && `(${uniqueComments.length})`}
        </h4>
        <span className="text-[11px] text-slate-400">
          {canComment ? (
            <>Type <strong className="text-primary-600 dark:text-cyan-400">@</strong> to mention members</>
          ) : (
            <span className="font-semibold text-rose-500 dark:text-rose-400 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Access Restricted
            </span>
          )}
        </span>
      </div>

      {canComment ? (
        <>
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />

          {/* Comment Form */}
          <form onSubmit={handleSubmit} className="space-y-3 relative">
            <div className="relative rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-3 pr-12 focus-within:ring-2 focus-within:ring-primary-500/30 transition-all">
              <textarea
                ref={textareaRef}
                value={message}
                onChange={handleTextareaChange}
                onClick={(e) => setCursorPos(e.target.selectionStart)}
                onKeyUp={(e) => setCursorPos(e.target.selectionStart)}
                placeholder="Write a project comment... Type @ to mention team members"
                rows={3}
                className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 resize-none focus:outline-none"
              />

              {/* Selected Image Preview INSIDE Comment Box */}
              {selectedImage && (
                <div className="mt-2 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-3 w-fit max-w-full">
                  <img
                    src={selectedImage.previewUrl || selectedImage.dataUrl}
                    alt="Preview"
                    className="w-12 h-12 object-cover rounded-lg border border-slate-300 dark:border-slate-600 shrink-0"
                  />
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">{selectedImage.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{selectedImage.size} KB (Ready to upload)</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    title="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Paperclip Icon Symbol Inside Comment Box */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-2.5 bottom-2.5 p-1 text-indigo-500 hover:text-indigo-700 dark:text-cyan-400 dark:hover:text-cyan-300 transition-colors z-10"
                title="Upload Image (max 5 MB)"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {/* @Mention Autocomplete Dropdown */}
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute left-0 bottom-full mb-1 w-72 max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 p-1 space-y-1">
                  <div className="px-2.5 py-1 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    Mention Team Member
                  </div>
                  {filteredSuggestions.map((person, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectMention(person)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-primary-50 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar name={person.name} size="xs" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{person.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {person.email ? `${person.email} • ` : ''}{person.role}
                          </p>
                        </div>
                      </div>
                      <AtSign className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Error message for file size */}
            {imageError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs flex items-center justify-between font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold">⚠️</span>
                  <span>{imageError}</span>
                </div>
                <button type="button" onClick={() => setImageError('')} className="p-0.5 hover:text-rose-800 dark:hover:text-rose-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Action Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-[11px] text-slate-400">
                <AtSign className="w-3.5 h-3.5 text-primary-500" />
                <span>Tag members for instant notifications</span>
              </div>

              <Button
                type="submit"
                size="sm"
                icon={Send}
                isLoading={isPosting || isUploading}
                disabled={(!message.trim() && !selectedImage) || isPosting || isUploading}
              >
                {isUploading ? 'Uploading...' : 'Post Comment'}
              </Button>
            </div>
          </form>
        </>
      ) : (
        /* Access Restricted notice for Employees / Team Members */
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-3 text-slate-600 dark:text-slate-400">
          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Access Restricted
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Only Project Lead, Manager, and Admin have access to project comments and governance activity logs.
            </p>
          </div>
        </div>
      )}

      {/* Published Comments List (Authorized Leadership & Project Leads Only) */}
      {canComment && (
        <div ref={commentsContainerRef} className="space-y-3 max-h-[560px] overflow-y-auto pt-2 border-t border-slate-100 dark:border-slate-800 pr-1">
        {uniqueComments.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No comments yet. Post the first comment for this project!
          </p>
        ) : (
          uniqueComments.map((comment, idx) => {
            const { cleanText, imageUrl } = parseCommentData(comment);
            const commentKey = comment.id || comment.created_at || `${comment.author_name || comment.author}-${comment.created_at || comment.message}`;
            const isEditing = editingCommentId === commentKey;

            return (
              <div
                key={comment.id || `${comment.project_id || ''}_${comment.created_at || idx}`}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Avatar name={comment.author_name || comment.author || 'User'} size="xs" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {comment.author_name || comment.author || 'Team Member'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(comment.updated_at || comment.created_at) && (
                      <span
                        className="text-[10px] text-slate-400 font-mono"
                        title={
                          comment.updated_at
                            ? `Edited: ${formatCommentDate(comment.updated_at)} (Created: ${formatCommentDate(comment.created_at)})`
                            : String(comment.created_at)
                        }
                      >
                        {formatCommentDate(comment.updated_at || comment.created_at)}
                      </span>
                    )}
                    {(comment.is_edited || comment.edited) && (
                      <span
                        className="text-[10px] text-slate-400 font-mono italic"
                        title={
                          comment.updated_at
                            ? `Edited on ${formatCommentDate(comment.updated_at)}`
                            : 'Edited comment'
                        }
                      >
                        (edited)
                      </span>
                    )}
                    {canComment && onEditComment && !isEditing && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(comment, cleanText, imageUrl)}
                        className="p-1 rounded-md text-slate-400 hover:text-primary-600 dark:hover:text-cyan-400 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors ml-0.5"
                        title="Edit Comment"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canComment && onDeleteComment && !isEditing && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(commentKey)}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors ml-0.5"
                        title="Delete Comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="pl-6 pt-1 space-y-2.5">
                    <div className="relative">
                      <textarea
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl border border-primary-500/60 dark:border-primary-500/60 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 resize-y min-h-[72px] shadow-2xs leading-relaxed"
                        placeholder="Edit comment..."
                        rows={2}
                        autoFocus
                      />
                    </div>

                    {editImageError && (
                      <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-[11px] flex items-center justify-between font-medium">
                        <span>{editImageError}</span>
                        <button type="button" onClick={() => setEditImageError('')} className="p-0.5 hover:text-rose-800">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {editingImage && (
                      <div className="relative inline-block mt-1">
                        <img
                          src={typeof editingImage === 'string' ? editingImage : editingImage.previewUrl}
                          alt="Comment attachment"
                          className="max-h-36 max-w-xs rounded-xl border border-slate-200 dark:border-slate-700 object-cover shadow-2xs"
                        />
                        <button
                          type="button"
                          onClick={handleRemoveEditImage}
                          className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 shadow-md transition-transform hover:scale-110"
                          title="Remove attached image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <label
                          className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-primary-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                          title={editingImage ? "Replace image attachment" : "Add image attachment"}
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>{editingImage ? 'Change Image' : 'Attach Image'}</span>
                          <input
                            ref={editFileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleEditImageSelect}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={isSavingEdit || isEditUploading}
                          className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(comment)}
                          disabled={(!editingText.trim() && !editingImage) || isSavingEdit || isEditUploading}
                          className="px-3 py-1 text-xs font-semibold rounded-lg bg-primary-600 hover:bg-primary-700 text-white flex items-center gap-1.5 disabled:opacity-50 transition-colors shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {isSavingEdit || isEditUploading ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {cleanText ? (
                      <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed break-words break-all overflow-hidden pl-6">
                        {renderFormattedMessage(cleanText)}
                      </div>
                    ) : null}

                    {imageUrl && (
                      <div className="pl-6 pt-1">
                        <button
                          type="button"
                          onClick={() => setPreviewModalImage(imageUrl)}
                          className="inline-block group relative text-left"
                          title="Click to view full image"
                        >
                          <img
                            src={imageUrl}
                            alt="Comment attachment"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="max-h-48 max-w-xs rounded-xl border border-slate-200 dark:border-slate-700 object-cover shadow-xs group-hover:opacity-95 transition-opacity"
                          />
                          <span className="text-[10px] font-semibold text-primary-600 dark:text-cyan-400 hover:underline block mt-1 flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" /> View full image
                          </span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
      )}

      {/* Full-Screen Image Lightbox Viewer Modal */}
      {previewModalImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewModalImage(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-2 space-y-2 flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between px-3 py-1.5 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-primary-400" /> Attached Image View
              </span>
              <button
                type="button"
                onClick={() => setPreviewModalImage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto flex items-center justify-center w-full p-2">
              <img
                src={previewModalImage}
                alt="Full Attached View"
                className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectCommentSection;

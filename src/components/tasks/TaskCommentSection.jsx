import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { Send, AtSign, MessageSquare, Trash2, Paperclip, X, Image as ImageIcon, Pencil, Check } from '@/icons/pageIcons';
import Avatar from '../common/Avatar';
import Button from '../common/Button';
import { employeeService } from '../../services/employeeService';
import { deduplicateComments, parseCommentTimestamp } from '../../utils/helpers';

export const TaskCommentSection = ({
  task,
  currentUser,
  comments = [],
  onPostComment,
  onDeleteComment,
  onEditComment,
  isPosting = false,
  canComment = true,
}) => {
  const [message, setMessage] = useState('');
  const [mentionList, setMentionList] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionFilter, setSuggestionFilter] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageError, setImageError] = useState('');
  const [previewModalImage, setPreviewModalImage] = useState(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  // Edit comment state
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [editingImage, setEditingImage] = useState(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editImageError, setEditImageError] = useState('');
  const editFileInputRef = useRef(null);

  const MAX_FILE_SIZE = 100 * 1024; // 100 KB limit

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setImageError(`Image size must be less than 100 KB (selected file: ${(file.size / 1024).toFixed(1)} KB)`);
      setSelectedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setImageError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target.result;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
        setSelectedImage({
          name: file.name,
          size: (file.size / 1024).toFixed(1),
          dataUrl: compressedDataUrl || rawDataUrl,
        });
      };
      img.onerror = () => {
        setSelectedImage({
          name: file.name,
          size: (file.size / 1024).toFixed(1),
          dataUrl: rawDataUrl,
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImageError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleStartEdit = (comment, currentCleanText, currentImageUrl) => {
    const commentKey = comment.id || comment.created_at;
    setEditingCommentId(commentKey);
    setEditingText(currentCleanText || '');
    setEditingImage(currentImageUrl || null);
    setEditImageError('');
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingText('');
    setEditingImage(null);
    setEditImageError('');
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const handleEditImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setEditImageError(`Image size must be less than 100 KB (selected file: ${(file.size / 1024).toFixed(1)} KB)`);
      return;
    }

    setEditImageError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      setEditingImage(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async (comment) => {
    const commentKey = comment.id || comment.created_at;
    if (!onEditComment) return;

    const cleanMsg = editingText.trim();
    if (!cleanMsg && !editingImage) return;

    setIsSavingEdit(true);
    try {
      const nowIso = new Date().toISOString();
      await onEditComment(commentKey, {
        message: cleanMsg,
        old_message: comment.message,
        image_url: editingImage,
        is_edited: true,
        updated_at: nowIso,
      });
      handleCancelEdit();
    } catch (err) {
      console.error('Failed to save comment edit:', err);
      setEditImageError('Failed to save edit');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const reduxEmployees = useSelector((state) => state.employees?.employees || []);

  useEffect(() => {
    let list = [];
    const seen = new Set();

    const addPerson = (name, role, email = '') => {
      if (!name || name === 'Unassigned') return;
      const key = (email || name).toLowerCase().trim();
      if (seen.has(key)) return;
      seen.add(key);
      list.push({
        name: name.trim(),
        role: role || 'Member',
        email: (email || '').trim(),
      });
    };

    addPerson('Super Administrator', 'Admin', 'admin@mp-xglobal.com');
    if (task?.assignee) addPerson(task.assignee, 'Assigned Member');
    if (task?.reviewerName || task?.reviewer) addPerson(task.reviewerName || task.reviewer, 'Reviewer');

    if (reduxEmployees && reduxEmployees.length > 0) {
      reduxEmployees.forEach((e) => {
        addPerson(e.name, e.jobRole || e.role || 'Employee', e.corporate_email || e.email || '');
      });
      setMentionList([...list]);
    } else {
      employeeService.getEmployees().then((emps) => {
        (emps || []).forEach((e) => {
          addPerson(e.name, e.jobRole || e.role || 'Employee', e.corporate_email || e.email || '');
        });
        setMentionList([...list]);
      }).catch(() => {
        setMentionList([...list]);
      });
    }
  }, [task?.id, task?.task_id, task?.assignee, task?.reviewerName, reduxEmployees]);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim() && !selectedImage) return;

    let finalMessage = message.trim();
    if (selectedImage?.dataUrl) {
      finalMessage = finalMessage
        ? `${finalMessage}\n[ATTACHED_IMAGE:${selectedImage.dataUrl}]`
        : `[ATTACHED_IMAGE:${selectedImage.dataUrl}]`;
    }

    onPostComment({
      message: finalMessage,
      author: currentUser?.name || currentUser?.full_name || currentUser?.email || 'Employee',
      image_url: selectedImage ? selectedImage.dataUrl : null,
    });
    setMessage('');
    setSelectedImage(null);
    setImageError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setShowSuggestions(false);
  };

  const parseCommentData = (comment) => {
    const rawMsg = String(comment.message || comment.content || '');
    let cleanText = rawMsg;
    let imageUrl = comment.image_url || comment.image || comment.imageUrl || null;

    const imgMatch = rawMsg.match(/\[ATTACHED_IMAGE:(data:image\/[^\]]+)\]/);
    if (imgMatch) {
      imageUrl = imgMatch[1];
      cleanText = rawMsg.replace(/\[ATTACHED_IMAGE:data:image\/[^\]]+\]/g, '').trim();
    }

    return { cleanText, imageUrl };
  };

  const filteredSuggestions = mentionList.filter((item) =>
    item.name.toLowerCase().includes(suggestionFilter) ||
    item.role.toLowerCase().includes(suggestionFilter) ||
    (item.email && item.email.toLowerCase().includes(suggestionFilter))
  );

  const formatCommentDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr).split('T')[0];
      return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata',
      });
    } catch {
      return String(dateStr).split('T')[0];
    }
  };

  const uniqueComments = React.useMemo(() => {
    const list = deduplicateComments(comments);
    return [...list].sort((a, b) => {
      const timeA = parseCommentTimestamp(a.updated_at || a.created_at);
      const timeB = parseCommentTimestamp(b.updated_at || b.created_at);
      if (timeA !== timeB) return timeB - timeA;
      const idA = Number(a.id) || 0;
      const idB = Number(b.id) || 0;
      return idB - idA;
    });
  }, [comments]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary-500" />
          Task Comments & Discussion ({uniqueComments.length})
        </h4>
        <span className="text-[10px] text-slate-400">
          Type <strong className="text-primary-500">@</strong> to mention members
        </span>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageSelect}
        className="hidden"
      />

      {/* Form */}
      {canComment ? (
      <form onSubmit={handleSubmit} className="space-y-2.5 relative">
        <div className="relative rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-3 pr-12 focus-within:ring-2 focus-within:ring-primary-500/30 transition-all">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleTextareaChange}
            onClick={(e) => setCursorPos(e.target.selectionStart)}
            onKeyUp={(e) => setCursorPos(e.target.selectionStart)}
            placeholder="Write a task comment or review note... Type @ to mention members"
            rows={3}
            className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 resize-none focus:outline-none"
          />

          {/* Selected Image Preview INSIDE Comment Box */}
          {selectedImage && (
            <div className="mt-2 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-3 w-fit max-w-full">
              <img
                src={selectedImage.dataUrl}
                alt="Preview"
                className="w-12 h-12 object-cover rounded-lg border border-slate-300 dark:border-slate-600 shrink-0"
              />
              <div className="min-w-0 pr-2">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">{selectedImage.name}</p>
                <p className="text-[10px] text-slate-400 font-mono">{selectedImage.size} KB (Attached)</p>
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
            title="Upload Image (max 100 KB)"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {showSuggestions && filteredSuggestions.length > 0 && (
            <div className="absolute left-0 bottom-full mb-1 w-72 max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 p-1 space-y-1">
              <div className="px-2.5 py-1 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800">
                Mention Member
              </div>
              {filteredSuggestions.map((person, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectMention(person)}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar name={person.name} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{person.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{person.role}</p>
                    </div>
                  </div>
                  <AtSign className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* File Size Error Alert */}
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
          <span className="text-[11px] text-slate-400">Comments stay synchronized with task details</span>
          <Button type="submit" size="sm" icon={Send} isLoading={isPosting} disabled={!message.trim() && !selectedImage}>
            Add Comment
          </Button>
        </div>
      </form>
      ) : (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            View-only mode: Only assigned project team members, lead, manager, and admin can post comments on this task.
          </p>
        </div>
      )}

      {/* List */}
      <div className="space-y-3 max-h-72 overflow-y-auto pt-2 border-t border-slate-100 dark:border-slate-800">
        {uniqueComments.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">No task comments yet.</p>
        ) : (
          uniqueComments.map((comment, idx) => {
            const { cleanText, imageUrl } = parseCommentData(comment);
            const commentKey = comment.id || comment.created_at;
            const isEditing = editingCommentId === commentKey;

            return (
              <div
                key={comment.id || idx}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Avatar name={comment.author_name || comment.author || 'User'} size="xs" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {comment.author_name || comment.author || 'Member'}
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
                          src={editingImage}
                          alt="Comment attachment"
                          className="max-h-36 max-w-xs rounded-xl border border-slate-200 dark:border-slate-700 object-cover shadow-2xs"
                        />
                        <button
                          type="button"
                          onClick={() => setEditingImage(null)}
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
                          disabled={isSavingEdit}
                          className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(comment)}
                          disabled={(!editingText.trim() && !editingImage) || isSavingEdit}
                          className="px-3 py-1 text-xs font-semibold rounded-lg bg-primary-600 hover:bg-primary-700 text-white flex items-center gap-1.5 disabled:opacity-50 transition-colors shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {isSavingEdit ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {cleanText ? (
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap pl-6">
                        {cleanText}
                      </p>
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
                            alt="Task comment attachment"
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

export default TaskCommentSection;

import api from './api';

// Strict allowed file extensions and size limits (matching backend contracts)
export const ALLOWED_FILE_EXTENSIONS = {
  photo: ['.jpg', '.jpeg', '.png', '.webp'],
  video: ['.mp4', '.webm', '.mov'],
  doc: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv'],
  zip: ['.zip', '.rar', '.7z', '.tar', '.gz'],
};

export const FILE_SIZE_LIMITS = {
  photo: 25 * 1024 * 1024, // 25MB
  video: 100 * 1024 * 1024, // 100MB
  doc: 50 * 1024 * 1024, // 50MB
  zip: 100 * 1024 * 1024, // 100MB
};

export const appendAuthToken = (url) => {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('blob:') || url.startsWith('data:')) return url;
  if (!url.includes('/api/messages/files') && !url.includes('/api/messages/download')) return url;
  const token = typeof window !== 'undefined' ? sessionStorage.getItem('mpx_auth_token') : null;
  if (!token || url.includes('token=')) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}token=${encodeURIComponent(token)}`;
};

export const validateAttachmentFile = (file) => {
  if (!file) return { valid: false, error: 'No file provided.' };

  const name = file.name || '';
  const lastDot = name.lastIndexOf('.');
  const ext = lastDot !== -1 ? name.slice(lastDot).toLowerCase() : '';

  let category = null;
  let maxSize = 0;
  let maxMB = 0;

  if (ALLOWED_FILE_EXTENSIONS.photo.includes(ext) || (file.type && file.type.startsWith('image/'))) {
    category = 'image';
    maxSize = FILE_SIZE_LIMITS.photo;
    maxMB = 25;
  } else if (ALLOWED_FILE_EXTENSIONS.video.includes(ext) || (file.type && file.type.startsWith('video/'))) {
    category = 'video';
    maxSize = FILE_SIZE_LIMITS.video;
    maxMB = 100;
  } else if (ALLOWED_FILE_EXTENSIONS.zip.includes(ext) || (file.type && file.type.includes('zip'))) {
    category = 'zip';
    maxSize = FILE_SIZE_LIMITS.zip;
    maxMB = 100;
  } else if (ALLOWED_FILE_EXTENSIONS.doc.includes(ext)) {
    category = 'document';
    maxSize = FILE_SIZE_LIMITS.doc;
    maxMB = 50;
  }

  if (!category) {
    return {
      valid: false,
      error: `Unsupported file type '${ext || 'unknown'}'. Allowed formats: Photos (.jpg, .jpeg, .png, .webp), Videos (.mp4, .webm, .mov), Documents (.pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx, .txt, .csv), and ZIP files (.zip, .rar, .7z, .tar, .gz).`,
    };
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File exceeds maximum allowed size (${maxMB} MB).`,
    };
  }

  return { valid: true, category, error: null };
};

// CHANGES
export const generateUniqueCopyFilename = (filename, existingNames = []) => {
  // CHANGES
  if (!filename) return 'file(1)';
  // CHANGES
  const lastDot = filename.lastIndexOf('.');
  // CHANGES
  const base = lastDot !== -1 ? filename.slice(0, lastDot) : filename;
  // CHANGES
  const ext = lastDot !== -1 ? filename.slice(lastDot) : '';
  // CHANGES
  const match = base.match(/^(.*?)\((\d+)\)$/);
  // CHANGES
  const coreBase = match ? match[1].trim() : base;
  // CHANGES
  const startN = match ? parseInt(match[2], 10) : 0;
  // CHANGES
  const lowerSet = new Set(
    // CHANGES
    (existingNames || []).map((n) => (typeof n === 'string' ? n.trim().toLowerCase() : ''))
  // CHANGES
  );
  // CHANGES
  let n = Math.max(1, startN + 1);
  // CHANGES
  while (true) {
    // CHANGES
    const candidate = `${coreBase}(${n})${ext}`;
    // CHANGES
    if (!lowerSet.has(candidate.toLowerCase())) {
      // CHANGES
      return candidate;
    // CHANGES
    }
    // CHANGES
    n += 1;
  // CHANGES
  }
// CHANGES
};

export const normalizeEmployeeForRecipient = (emp) => ({
  id: emp.employee_id || String(emp.id),
  numericId: emp.id,
  employeeId: emp.employee_id || String(emp.id),
  name: emp.full_name || emp.name || 'Unnamed Employee',
  email: emp.corporate_email || emp.email || '',
  role: emp.job_role || emp.role || 'Team Member',
  department: emp.department || '',
  status: emp.employment_status || 'Active',
  // CHANGES
  avatar: emp.avatar
    // CHANGES
    ? (typeof emp.avatar === 'string' && emp.avatar.startsWith('data:')
      // CHANGES
      ? `/api/employees/${emp.employee_id || emp.id}/avatar`
      // CHANGES
      : emp.avatar)
    // CHANGES
    : null,
  createdAt: emp.created_at || emp.createdAt || null,
// CHANGES
  today_attendance: emp.today_attendance || emp.todayAttendance || null,
// CHANGES
  todayAttendance: emp.today_attendance || emp.todayAttendance || null,
// CHANGES
  online: emp.online !== undefined ? emp.online : undefined,
});

export const formatMessageTime = (dateInput) => {
  if (!dateInput) return 'Just now';
  try {
    let isoStr = String(dateInput);
    if (!isoStr.endsWith('Z') && !isoStr.includes('+') && isoStr.includes('T')) {
      isoStr += 'Z';
    }
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(dateInput);
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true,
    }).format(d);
  } catch {
    return String(dateInput);
  }
};

export const formatConversationTime = (dateInput) => {
  if (!dateInput) return 'Just now';
  try {
    let isoStr = String(dateInput);
    if (!isoStr.endsWith('Z') && !isoStr.includes('+') && isoStr.includes('T')) {
      isoStr += 'Z';
    }
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(dateInput);

    const dayKey = (value) => new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(value);
    const isToday = dayKey(d) === dayKey(new Date());
    const isYesterday = dayKey(d) === dayKey(new Date(Date.now() - 86400000));

    if (isToday) {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: 'numeric',
        hour12: true,
      }).format(d);
    }
    if (isYesterday) {
      return 'Yesterday';
    }
    // Older messages: DD/MM/YYYY
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric',
    }).format(d);
  } catch {
    return String(dateInput);
  }
};

export const isEmailAddress = (str) => typeof str === 'string' && str.includes('@');

export const cleanEmailToDisplayName = (emailStr) => {
  if (!emailStr || !emailStr.includes('@')) return emailStr || 'User';
  const username = emailStr.split('@')[0];
  const withoutDigits = username.replace(/\d+$/, '');
  const base = withoutDigits.length >= 2 ? withoutDigits : username;
  return base
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
};

export const resolveSenderName = (message, conversationMembers = [], employees = []) => {
  if (!message) return 'User';

  const rawName = String(message.senderName || message.sender_name || '').trim();
  const rawId = String(message.senderId || message.sender_id || '').trim();
  const normId = rawId.toLowerCase();
  const normIdNumeric = normId.replace(/^emp[-_]?/i, '');
  const normName = rawName.toLowerCase();

  // Admin aliases
  const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0'];
  if (adminAliases.includes(normId)) {
    return 'Administrator';
  }

  // 1. Search in conversation members
  const memberMatch = (conversationMembers || []).find((m) => {
    if (!m) return false;
    const mid = String(m.id || m.employee_id || '').trim().toLowerCase();
    const memail = String(m.email || m.corporate_email || '').trim().toLowerCase();
    const midNumeric = mid.replace(/^emp[-_]?/i, '');

    return (
      (normId && mid === normId) ||
      (normIdNumeric && midNumeric === normIdNumeric) ||
      (normName && memail === normName) ||
      (normId && memail === normId)
    );
  });

  if (memberMatch && memberMatch.name && !isEmailAddress(memberMatch.name)) {
    return memberMatch.name;
  }

  // 2. Search in Redux employees directory
  const empMatch = (employees || []).find((e) => {
    if (!e) return false;
    const eid = String(e.employee_id || e.id || '').trim().toLowerCase();
    const eemail = String(e.corporate_email || e.email || '').trim().toLowerCase();
    const eidNumeric = eid.replace(/^emp[-_]?/i, '');

    return (
      (normId && eid === normId) ||
      (normIdNumeric && eidNumeric === normIdNumeric) ||
      (normName && eemail === normName) ||
      (normId && eemail === normId)
    );
  });

  if (empMatch) {
    const candidate = empMatch.full_name || empMatch.name;
    if (candidate && !isEmailAddress(candidate)) {
      return candidate;
    }
  }

  // 3. If rawName is already a valid non-email name
  if (rawName && !isEmailAddress(rawName)) {
    return rawName;
  }

  // 4. If rawName or rawId is an email address, format into clean display name
  const emailToClean = isEmailAddress(rawName) ? rawName : (isEmailAddress(rawId) ? rawId : null);
  if (emailToClean) {
    return cleanEmailToDisplayName(emailToClean);
  }

  return rawName || 'User';
};

export const normalizeConversationFromBackend = (conv, currentUserId = null) => {
  const isSelf =
    conv.type === 'self' ||
    conv.conversation_type === 'self' ||
    conv.is_self === true ||
    String(conv.id).startsWith('self_');

  const isCommunity =
    !isSelf &&
    (conv.type === 'community' ||
      conv.conversation_type === 'community' ||
      String(conv.id).startsWith('conv_comm_') ||
      String(conv.id).startsWith('comm_'));
  const isGroup =
    !isSelf &&
    !isCommunity &&
    (conv.type === 'group' || conv.conversation_type === 'group' || String(conv.id).startsWith('group_'));

  let displayName = conv.name;
  let otherParticipantId = null;

  if (isSelf) {
    displayName = 'Message Yourself';
    otherParticipantId = currentUserId || conv.created_by || conv.other_participant_id;
  } else if (!isGroup && !isCommunity && Array.isArray(conv.members) && conv.members.length > 0 && currentUserId) {
    const otherMember = conv.members.find(
      (m) => String(m.id).toLowerCase() !== String(currentUserId).toLowerCase()
    );
    if (otherMember && otherMember.name) {
      displayName = otherMember.name;
      otherParticipantId = otherMember.id;
    }
  }

  const cleanName = isSelf ? 'Message Yourself' : (displayName || '').replace(/^Direct:\s*/i, '');
  const otherPid = conv.other_participant_id || otherParticipantId;

  // Use formatted conversation timestamp
  const rawDate = conv.last_message_at || conv.lastMessageAt || conv.created_at;
  const timeFormatted = rawDate ? formatConversationTime(rawDate) : (conv.time || 'Just now');

  const defaultRole = isSelf
    ? 'Message yourself'
    : isCommunity
    ? `${conv.members?.length || conv.member_count || 0} members`
    : isGroup
    ? `${conv.members?.length || 0} members`
    : 'Direct message';

  const defaultLastMsg = isSelf
    ? 'Personal notes & messages'
    : isCommunity
    ? 'Community created'
    : isGroup
    ? 'Group created'
    : 'Start a conversation';

  const communityId = conv.community_id || conv.communityId || (isCommunity ? String(conv.id).replace('conv_', '') : null);

  return {
    id: String(conv.id),
    communityId,
    name: cleanName || (isSelf ? 'Message Yourself' : isCommunity ? 'Community' : isGroup ? 'Group Chat' : 'Conversation'),
    description: conv.description || '',
    role: isSelf ? 'Message yourself' : (conv.role || defaultRole),
    department: conv.department || (isSelf ? 'Personal' : isCommunity ? 'Community' : isGroup ? 'Group' : ''),
    lastMessage: conv.lastMessage || defaultLastMsg,
    lastMessageAt: rawDate || null,
    time: timeFormatted,
    unread: isSelf ? 0 : Number(conv.unread || 0),
    online: isSelf ? true : (conv.online !== undefined ? Boolean(conv.online) : true),
    isDeactivated: isSelf ? false : Boolean(conv.is_deactivated || conv.isDeactivated),
    avatar: conv.avatar || conv.image || null,
    type: isSelf ? 'self' : isCommunity ? 'community' : isGroup ? 'group' : 'direct',
    is_self: Boolean(isSelf),
    isAdmin: isSelf ? false : Boolean(conv.is_admin || conv.isAdmin),
    myRole: isSelf ? 'owner' : (conv.my_role || conv.myRole || (conv.is_admin ? 'admin' : 'member')),
    members: conv.members || [],
    otherParticipantId: otherPid,
    other_participant_id: otherPid,
    other_participant_name: !isSelf && !isGroup && !isCommunity ? cleanName : null,
    is_user_mentioned: Boolean(conv.is_user_mentioned || conv.isUserMentioned),
    isUserMentioned: Boolean(conv.is_user_mentioned || conv.isUserMentioned),
    mentioned_username: conv.mentioned_username || conv.mentionedUsername || null,
    mentionedUsername: conv.mentioned_username || conv.mentionedUsername || null,
    last_sender_name: conv.last_sender_name || conv.lastSenderName || null,
    lastSenderName: conv.last_sender_name || conv.lastSenderName || null,
    last_sender_id: conv.last_sender_id || conv.lastSenderId || null,
    lastSenderId: conv.last_sender_id || conv.lastSenderId || null,
    last_message_raw: conv.last_message_raw || conv.lastMessageRaw || null,
    lastMessageRaw: conv.last_message_raw || conv.lastMessageRaw || null,
  };
};

export const normalizeMessageFromBackend = (msg) => {
  if (!msg || typeof msg !== 'object') return null;
  const target = (msg.data && typeof msg.data === 'object') ? msg.data : msg;
  if (!target || typeof target !== 'object' || target.id == null) return null;

  const rawTime = target.created_at || target.createdAt || target.timestamp;
  const timestamp = formatMessageTime(rawTime);
  const hasReply = Boolean(target.reply_to_id || target.replyToId);

  // File metadata object from Section 7
  const fileObj = target.file || null;
  const rawFileUrl = fileObj?.url || target.attachment_url || target.attachmentUrl || null;
  const fileUrl = rawFileUrl ? appendAuthToken(rawFileUrl) : null;
  const fileName = fileObj?.name || target.attachment_name || target.attachmentName || null;
  const fileType = fileObj?.type || target.attachment_type || target.attachmentType || null;
  const fileSize = fileObj?.size !== undefined ? fileObj.size : (target.attachment_size !== undefined ? target.attachment_size : target.attachmentSize);

  // Message type classification: image, video, document, zip, text
  let messageType = target.message_type || target.messageType || 'text';
  if (target.attachment_type === 'call' || target.attachmentType === 'call' || fileType === 'call') {
    messageType = 'call';
  }
  if (messageType === 'text' && fileType) {
    if (fileType.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(fileName || '')) messageType = 'image';
    else if (fileType.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(fileName || '')) messageType = 'video';
    else if (fileType.includes('zip') || /\.(zip|rar|7z|tar|gz)$/i.test(fileName || '')) messageType = 'zip';
    else messageType = 'document';
  }

  return {
    id: target.id,
    clientMessageId: target.client_message_id || target.clientMessageId || null,
    conversationId: target.conversation_id || target.conversationId,
    senderId: String(target.sender_id || target.senderId || ''),
    senderName: target.sender_name || target.senderName || 'User',
    senderAvatar: target.sender_avatar || target.senderAvatar || null,
    recipientId: String(target.recipient_id || target.recipientId || ''),
    recipientName: target.recipient_name || target.recipientName || '',
    text: target.text || '',
    messageType,
    file: fileObj
      ? {
          id: fileObj.id,
          name: fileName,
          type: fileType,
          size: fileSize,
          url: fileUrl,
        }
      : (fileUrl ? { id: null, name: fileName, type: fileType, size: fileSize, url: fileUrl } : null),
    attachmentUrl: fileUrl,
    attachmentType: (target.attachment_type === 'call' || target.attachmentType === 'call' || messageType === 'call') ? 'call' : (messageType !== 'text' ? messageType : fileType),
    attachmentName: fileName,
    attachmentSize: fileSize,
    metadata: target.metadata || (
      (fileName && typeof fileName === 'string' && fileName.trim().startsWith('{'))
        ? (() => { try { return JSON.parse(fileName); } catch(e) { return null; } })()
        : null
    ),
    status: target.status || (target.is_read || target.isRead ? 'seen' : 'sent'),
    isRead: Boolean(target.is_read ?? target.isRead),
    timestamp,
    createdAt: target.created_at || target.createdAt || (rawTime && !/^\d{1,2}:\d{2}/.test(String(rawTime)) ? rawTime : new Date().toISOString()),
    deliveredAt: target.delivered_at || target.deliveredAt || null,
    readAt: target.read_at || target.readAt || null,
    isEdited: Boolean(target.is_edited ?? target.isEdited),
    editedAt: target.edited_at || target.editedAt || null,
    isDeleted: Boolean(target.is_deleted ?? target.isDeleted),
    isPinned: Boolean(target.is_pinned ?? target.isPinned ?? false),
    pinnedAt: target.pinned_at || target.pinnedAt || null,
    pinnedBy: target.pinned_by || target.pinnedBy || null,
    isForwarded: Boolean(target.is_forwarded ?? target.isForwarded ?? false),
    replyTo: hasReply
      ? {
          id: target.reply_to_id || target.replyToId,
          text: target.reply_to_text || target.replyToText || '',
          sender: target.reply_to_sender || target.replyToSender || 'User',
          type: target.reply_to_type || target.replyToType || 'text',
        }
      : null,
    reactions: Array.isArray(target.reactions)
      ? target.reactions.map((r) => ({
          id: r.id,
          messageId: r.message_id || r.messageId,
          userId: String(r.user_id || r.userId || ''),
          userName: r.user_name || r.userName || 'User',
          emoji: r.emoji,
          createdAt: r.created_at || r.createdAt,
        }))
      : [],
    mentions: target.mentions || null,
  };
};

export const messageService = {
  getConversations: async (currentUserId = null) => {
    try {
      const url = currentUserId
        ? `/api/messages/conversations?current_user_id=${encodeURIComponent(currentUserId)}`
        : '/api/messages/conversations';
      const data = await api.get(url);
      const list = Array.isArray(data) ? data : (data?.data || []);
      const normalized = list.map((c) => normalizeConversationFromBackend(c, currentUserId));
      return normalized.sort((a, b) => {
        const aIsSelf = Boolean(a.is_self || a.type === 'self' || String(a.id).startsWith('self_'));
        const bIsSelf = Boolean(b.is_self || b.type === 'self' || String(b.id).startsWith('self_'));
        if (aIsSelf && !bIsSelf) return -1;
        if (!aIsSelf && bIsSelf) return 1;

        const timeA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const timeB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return timeB - timeA;
      });
    } catch (error) {
      console.error('Failed to load conversations:', error);
      throw error;
    }
  },

  getOrCreateSelfConversation: async (currentUserId, currentUserName) => {
    try {
      const payload = {
        current_user_id: String(currentUserId),
        current_user_name: String(currentUserName || ''),
      };
      const res = await api.post('/api/messages/conversations/self', payload);
      const conv = res?.data || res;
      return normalizeConversationFromBackend(conv, currentUserId);
    } catch (error) {
      console.error('Failed to get or create self conversation:', error);
      throw error;
    }
  },

  createDirectConversation: async ({
    currentUserId,
    currentUserName,
    recipientId,
    recipientName,
  }) => {

    try {
      const payload = {
        current_user_id: String(currentUserId),
        current_user_name: String(currentUserName),
        recipient_id: String(recipientId),
        recipient_name: String(recipientName),
      };
      const data = await api.post('/api/messages/conversations/direct', payload);
      const conv = data?.data || data;
      return normalizeConversationFromBackend(conv, currentUserId);
    } catch (error) {
      console.error('Failed to create direct conversation:', error);
      throw error;
    }
  },


  getGroups: async (currentUserId = null) => {
    try {
      const url = currentUserId
        ? `/api/messages/groups?current_user_id=${encodeURIComponent(currentUserId)}`
        : '/api/messages/groups';
      const data = await api.get(url);
      const list = Array.isArray(data) ? data : (data?.data || []);
      return list.map((g) => ({
        id: g.id,
        name: g.name || 'Group Chat',
        type: 'group',
        conversation_type: 'group',
        communityId: g.community_id,
        community_id: g.community_id,
        memberCount: g.member_count || (Array.isArray(g.members) ? g.members.length : 0),
        members: g.members || [],
        createdBy: g.created_by,
        createdAt: g.created_at,
        avatar: g.avatar || null,
      }));
    } catch (error) {
      console.warn('Failed to fetch from /api/messages/groups, falling back to conversations:', error);
      try {
        const convs = await messageService.getConversations(currentUserId);
        return convs
          .filter((c) => c.type === 'group' || c.conversation_type === 'group' || String(c.id).startsWith('group_'))
          .map((g) => ({
            id: g.id,
            name: g.name || 'Group Chat',
            type: 'group',
            conversation_type: 'group',
            communityId: g.communityId || g.community_id,
            community_id: g.communityId || g.community_id,
            memberCount: g.memberCount || (Array.isArray(g.members) ? g.members.length : 0),
            members: g.members || [],
            createdBy: g.createdBy,
            createdAt: g.createdAt,
            avatar: g.avatar || null,
          }));
      } catch (fallbackErr) {
        console.error('Failed to load groups fallback:', fallbackErr);
        return [];
      }
    }
  },

  createGroup: async ({ name, memberIds, createdBy, creatorName }) => {
    try {
      const payload = {
        name: String(name).trim(),
        member_ids: memberIds.map(String),
        created_by: String(createdBy),
        creator_name: String(creatorName || 'Administrator'),
      };
      const data = await api.post('/api/messages/groups', payload);
      const conv = data?.data || data;
      return normalizeConversationFromBackend(conv, createdBy);
    } catch (error) {
      console.error('Failed to create group conversation:', error);
      throw error;
    }
  },

  getGroupDetails: async (groupId, currentUserId = null) => {
    try {
      const url = currentUserId
        ? `/api/messages/groups/${encodeURIComponent(groupId)}?current_user_id=${encodeURIComponent(currentUserId)}`
        : `/api/messages/groups/${encodeURIComponent(groupId)}`;
      const data = await api.get(url);
      return data?.data || data;
    } catch (error) {
      console.error(`Failed to get group ${groupId} details:`, error);
      throw error;
    }
  },

  addGroupMembers: async (groupId, memberIds, currentUserId) => {
    try {
      const payload = {
        member_ids: memberIds.map(String),
      };
      const url = currentUserId
        ? `/api/messages/groups/${encodeURIComponent(groupId)}/members?current_user_id=${encodeURIComponent(currentUserId)}`
        : `/api/messages/groups/${encodeURIComponent(groupId)}/members`;
      const data = await api.post(url, payload);
      return data?.data || data;
    } catch (error) {
      console.error(`Failed to add members to group ${groupId}:`, error);
      throw error;
    }
  },

  removeGroupMember: async (groupId, employeeId, currentUserId) => {
    try {
      const url = currentUserId
        ? `/api/messages/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(employeeId)}?current_user_id=${encodeURIComponent(currentUserId)}`
        : `/api/messages/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(employeeId)}`;
      const res = await api.delete(url);
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to remove member ${employeeId} from group ${groupId}:`, error);
      throw error;
    }
  },

  exitGroup: async (groupId, currentUserId) => {
    try {
      const res = await api.post(
        `/api/messages/groups/${encodeURIComponent(groupId)}/exit?current_user_id=${encodeURIComponent(currentUserId)}`
      );
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to exit group ${groupId}:`, error);
      throw error;
    }
  },

  deleteConversation: async (conversationId, currentUserId) => {
    try {
      const res = await api.delete(
        `/api/messages/conversations/${encodeURIComponent(conversationId)}?current_user_id=${encodeURIComponent(currentUserId)}`
      );
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to delete conversation ${conversationId}:`, error);
      throw error;
    }
  },

  getMessages: async (conversationId, currentUserId = null, options = {}) => {
    if (!conversationId) return [];
    try {
      const url = currentUserId
        ? (() => {
          const params = new URLSearchParams();
          if (currentUserId) params.append('current_user_id', currentUserId);
          if (options?.limit !== undefined && options?.limit !== null) params.append('limit', String(options.limit));
          if (options?.beforeId) params.append('before_id', String(options.beforeId));
          const qs = params.toString();
          return qs ? `/api/messages/${encodeURIComponent(conversationId)}?${qs}` : `/api/messages/${encodeURIComponent(conversationId)}`;
        })()
        : (() => {
          const params = new URLSearchParams();
          if (options?.limit !== undefined && options?.limit !== null) params.append('limit', String(options.limit));
          if (options?.beforeId) params.append('before_id', String(options.beforeId));
          const qs = params.toString();
          return qs ? `/api/messages/${encodeURIComponent(conversationId)}?${qs}` : `/api/messages/${encodeURIComponent(conversationId)}`;
        })();
      const data = await api.get(url);
      const list = Array.isArray(data) ? data : (data?.data || []);
      return list.map(normalizeMessageFromBackend);
    } catch (error) {
      console.error(`Failed to load messages for conversation ${conversationId}:`, error);
      throw error;
    }
  },

  getAttachments: async (conversationId) => {
    if (!conversationId) return [];
    try {
      const data = await api.get(`/api/messages/${conversationId}/attachments`);
      const list = Array.isArray(data) ? data : (data?.data || []);
      return list.map(normalizeMessageFromBackend);
    } catch (error) {
      console.error(`Failed to load attachments for conversation ${conversationId}:`, error);
      return [];
    }
  },

  // CHANGES
  checkDuplicateFile: async (conversationId, filename) => {
    // CHANGES
    if (!conversationId || !filename) {
      // CHANGES
      return { is_duplicate: false, filename };
    // CHANGES
    }
    // CHANGES
    try {
      // CHANGES
      const res = await api.get(
        // CHANGES
        `/api/messages/${encodeURIComponent(conversationId)}/check-duplicate-file?filename=${encodeURIComponent(filename)}`
      // CHANGES
      );
      // CHANGES
      return res?.data || res || { is_duplicate: false, filename };
    // CHANGES
    } catch (error) {
      // CHANGES
      console.warn('Failed to check duplicate file from backend:', error);
      // CHANGES
      return { is_duplicate: false, filename };
    // CHANGES
    }
  // CHANGES
  },

  uploadAttachment: async (file, onProgress = null) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/api/messages/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(percent);
          }
        },
      });
      return res?.data || res;
    } catch (error) {
      console.error('Failed to upload attachment:', error);
      throw error;
    }
  },

  sendMessage: async ({
    conversationId, senderId, senderName, recipientId, recipientName, /*
    senderId,
    senderName,
    recipientId,
    recipientName,
  }) => {
    */ text,
    file,
    attachmentUrl,
    attachmentType,
    attachmentName,
    attachmentSize,
    replyToId,
    clientMessageId,
    mentions,
    // CHANGES
    onProgress,
    // CHANGES
    signal,
  }) => {

    try {
      // If a file object is provided, send atomically via multipart form
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('conversation_id', String(conversationId));
        formData.append('sender_id', String(senderId));
        formData.append('sender_name', String(senderName));
        if (recipientId) formData.append('recipient_id', String(recipientId));
        if (recipientName) formData.append('recipient_name', String(recipientName));
        if (text) formData.append('text', String(text).trim());
        if (replyToId) formData.append('reply_to_id', String(replyToId));
        if (clientMessageId) formData.append('client_message_id', String(clientMessageId));
        if (Array.isArray(mentions) && mentions.length > 0) {
          formData.append('mentions', JSON.stringify(mentions));
        }

        // CHANGES
        const res = await api.post('/api/messages/upload', formData, {
          // CHANGES
          headers: {
            // CHANGES
            'Content-Type': 'multipart/form-data',
          // CHANGES
          },
          // CHANGES
          signal,
          // CHANGES
          onUploadProgress: (progressEvent) => {
            // CHANGES
            if (onProgress && progressEvent) {
              // CHANGES
              const loaded = progressEvent.loaded || 0;
              // CHANGES
              const total = progressEvent.total || (file && file.size) || loaded || 1;
              // CHANGES
              const percent = Math.min(100, Math.round((loaded * 100) / total));
              // CHANGES
              onProgress({ percent, loaded, total });
            // CHANGES
            }
          // CHANGES
          },
        // CHANGES
        });
        // CHANGES
        const rawMsg = res?.data || res;
        // CHANGES
        let normalized = normalizeMessageFromBackend(rawMsg) || normalizeMessageFromBackend(res);
        // CHANGES
        if (normalized) {
          // CHANGES
          if (!normalized.clientMessageId && clientMessageId) {
            // CHANGES
            normalized.clientMessageId = String(clientMessageId);
          // CHANGES
          }
          // CHANGES
          if (!normalized.conversationId && conversationId) {
            // CHANGES
            normalized.conversationId = String(conversationId);
          // CHANGES
          }
          // CHANGES
          const fallbackUrl = res?.url || rawMsg?.attachment_url || (res?.data && res.data.attachment_url);
          // CHANGES
          if (!normalized.attachmentUrl && fallbackUrl) {
            // CHANGES
            normalized.attachmentUrl = fallbackUrl;
          // CHANGES
          }
          // CHANGES
          const fallbackName = res?.filename || rawMsg?.attachment_name || (res?.data && res.data.attachment_name) || file?.name;
          // CHANGES
          if (!normalized.attachmentName && fallbackName) {
            // CHANGES
            normalized.attachmentName = fallbackName;
          // CHANGES
          }
          // CHANGES
          const fallbackSize = res?.file_size !== undefined ? res.file_size : (rawMsg?.attachment_size !== undefined ? rawMsg.attachment_size : file?.size);
          // CHANGES
          if (normalized.attachmentSize == null && fallbackSize !== undefined) {
            // CHANGES
            normalized.attachmentSize = fallbackSize;
          // CHANGES
          }
        // CHANGES
        }
        // CHANGES
        return normalized;
      }

      const payload = {
        conversation_id: String(conversationId),
        sender_id: String(senderId),
        sender_name: String(senderName),
        recipient_id: recipientId ? String(recipientId) : undefined,
        recipient_name: recipientName ? String(recipientName) : undefined,
        text: String(text || '').trim(),
        attachment_url: attachmentUrl ? attachmentUrl.split('?')[0] : undefined,
        attachment_type: attachmentType || undefined,
        attachment_name: attachmentName || undefined,
        attachment_size: attachmentSize !== undefined ? attachmentSize : undefined,
        reply_to_id: replyToId ? Number(replyToId) : undefined,
        client_message_id: clientMessageId ? String(clientMessageId) : undefined,
        mentions: Array.isArray(mentions) && mentions.length > 0 ? mentions : undefined,
      };
      const res = await api.post('/api/messages/', payload);
      const rawMsg = res?.data || res;
      return normalizeMessageFromBackend(rawMsg);
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  },

  editMessage: async (messageId, text, currentUserId) => {
    try {
      const res = await api.patch(`/api/messages/${messageId}`, {
        text: String(text).trim(),
        current_user_id: String(currentUserId),
      });
      const rawMsg = res?.data || res;
      return normalizeMessageFromBackend(rawMsg);
    } catch (error) {
      console.error(`Failed to edit message ${messageId}:`, error);
      throw error;
    }
  },

  getMessageEditHistory: async (messageId, currentUserId) => {
    try {
      const url = currentUserId
        ? `/api/messages/${messageId}/history?current_user_id=${encodeURIComponent(currentUserId)}`
        : `/api/messages/${messageId}/history`;
      const res = await api.get(url);
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to get edit history for message ${messageId}:`, error);
      throw error;
    }
  },

  deleteMessage: async (messageId, currentUserId, deleteType = 'for_everyone') => {
    try {
      const res = await api.delete(
        `/api/messages/${messageId}?delete_type=${encodeURIComponent(deleteType)}&current_user_id=${encodeURIComponent(currentUserId)}`
      );
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to delete message ${messageId}:`, error);
      throw error;
    }
  },

  markAsRead: async (conversationId, currentUserId = null) => {
    if (!conversationId) return;
    try {
      const url = currentUserId
        ? `/api/messages/${conversationId}/read?current_user_id=${encodeURIComponent(currentUserId)}`
        : `/api/messages/${conversationId}/read`;
      return await api.patch(url);
    } catch (error) {
      console.error(`Failed to mark conversation ${conversationId} as read:`, error);
      return null;
    }
  },

  markAsDelivered: async (conversationId, currentUserId = null) => {
    if (!conversationId) return;
    try {
      const url = currentUserId
        ? `/api/messages/${conversationId}/delivered?current_user_id=${encodeURIComponent(currentUserId)}`
        : `/api/messages/${conversationId}/delivered`;
      return await api.patch(url);
    } catch (error) {
      console.error(`Failed to mark conversation ${conversationId} as delivered:`, error);
      return null;
    }
  },

  getRecipients: async () => {
    try {
      const data = await api.get('/api/employees/');
      const list = Array.isArray(data) ? data : (data?.data || []);
      const normalized = list.map(normalizeEmployeeForRecipient);
      // Filter out any terminated or inactive employees
      return normalized.filter(
        (emp) => !['terminated', 'deleted', 'inactive'].includes((emp.status || '').toLowerCase())
      );
    } catch (error) {
      console.error('Failed to load recipients from employees:', error);
      return [];
    }
  },

  toggleReaction: async (messageId, emoji, userId, userName) => {
    try {
      const payload = {
        emoji: String(emoji).trim(),
        user_id: String(userId),
        user_name: String(userName || 'User'),
      };
      const res = await api.post(`/api/messages/${messageId}/reactions`, payload);
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to toggle reaction on message ${messageId}:`, error);
      throw error;
    }
  },

  removeReaction: async (messageId, userId) => {
    try {
      const res = await api.delete(
        `/api/messages/${messageId}/reactions?user_id=${encodeURIComponent(userId)}`
      );
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to remove reaction on message ${messageId}:`, error);
      throw error;
    }
  },

  getReactions: async (messageId) => {
    try {
      const res = await api.get(`/api/messages/${messageId}/reactions`);
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to get reactions for message ${messageId}:`, error);
      return [];
    }
  },

  getCommunities: async (currentUserId = null) => {
    try {
      const url = currentUserId
        ? `/api/messages/communities?current_user_id=${encodeURIComponent(currentUserId)}`
        : '/api/messages/communities';
      const data = await api.get(url);
      const list = Array.isArray(data) ? data : (data?.data || []);
      return list.map((c) => normalizeConversationFromBackend(c, currentUserId));
    } catch (error) {
      console.error('Failed to load communities:', error);
      throw error;
    }
  },

  getCommunityDetails: async (communityId, currentUserId = null) => {
    try {
      const url = currentUserId
        ? `/api/messages/communities/${encodeURIComponent(communityId)}?current_user_id=${encodeURIComponent(currentUserId)}`
        : `/api/messages/communities/${encodeURIComponent(communityId)}`;
      const data = await api.get(url);
      const comm = data?.data || data;
      return normalizeConversationFromBackend(comm, currentUserId);
    } catch (error) {
      console.error(`Failed to load community ${communityId} details:`, error);
      throw error;
    }
  },

  createCommunity: async ({ name, description, image, memberIds = [], groupIds = [], createdBy, creatorName }) => {
    try {
      const payload = {
        name: String(name).trim(),
        description: description ? String(description).trim() : null,
        image: image || null,
        member_ids: (memberIds || []).map(String),
        group_ids: (groupIds || []).map(String),
        created_by: String(createdBy),
        creator_name: String(creatorName || 'Administrator'),
      };
      const data = await api.post('/api/messages/communities', payload);
      const comm = data?.data || data;
      const convData = comm.conversation || comm;
      return normalizeConversationFromBackend(
        {
          ...convData,
          id: convData.id || `conv_${comm.id}`,
          community_id: comm.id || convData.community_id,
          is_admin: true,
          my_role: 'admin',
        },
        createdBy
      );
    } catch (error) {
      console.error('Failed to create community:', error);
      throw error;
    }
  },

  updateCommunity: async (communityId, { name, description, image, currentUserId }) => {
    try {
      const payload = {
        name: name !== undefined ? String(name).trim() : undefined,
        description: description !== undefined ? (description ? String(description).trim() : null) : undefined,
        image: image !== undefined ? (image ? String(image).trim() : null) : undefined,
        current_user_id: String(currentUserId),
      };
      const data = await api.patch(`/api/messages/communities/${encodeURIComponent(communityId)}`, payload);
      const comm = data?.data || data;
      return normalizeConversationFromBackend(comm, currentUserId);
    } catch (error) {
      console.error(`Failed to update community ${communityId}:`, error);
      throw error;
    }
  },

  deleteCommunity: async (communityId, currentUserId) => {
    try {
      const res = await api.delete(
        `/api/messages/communities/${encodeURIComponent(communityId)}?current_user_id=${encodeURIComponent(currentUserId)}`
      );
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to delete community ${communityId}:`, error);
      throw error;
    }
  },

  addCommunityMembers: async (communityId, memberIds, currentUserId) => {
    try {
      const payload = {
        member_ids: memberIds.map(String),
        current_user_id: String(currentUserId),
      };
      const data = await api.post(`/api/messages/communities/${encodeURIComponent(communityId)}/members`, payload);
      const comm = data?.data || data;
      return normalizeConversationFromBackend(comm, currentUserId);
    } catch (error) {
      console.error(`Failed to add members to community ${communityId}:`, error);
      throw error;
    }
  },

  removeCommunityMember: async (communityId, userId, currentUserId) => {
    try {
      const res = await api.delete(
        `/api/messages/communities/${encodeURIComponent(communityId)}/members/${encodeURIComponent(userId)}?current_user_id=${encodeURIComponent(currentUserId)}`
      );
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to remove member ${userId} from community ${communityId}:`, error);
      throw error;
    }
  },

  leaveCommunity: async (communityId, currentUserId) => {
    try {
      const res = await api.post(
        `/api/messages/communities/${encodeURIComponent(communityId)}/leave?current_user_id=${encodeURIComponent(currentUserId)}`
      );
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to leave community ${communityId}:`, error);
      throw error;
    }
  },

  getCommunityMembers: async (communityId) => {
    try {
      const data = await api.get(`/api/messages/communities/${encodeURIComponent(communityId)}/members`);
      return Array.isArray(data) ? data : (data?.data || []);
    } catch (error) {
      console.error(`Failed to get community ${communityId} members:`, error);
      return [];
    }
  },

  searchMessages: async (conversationId, query = '', filter = 'all', currentUserId) => {
    try {
      const cleanCid = String(conversationId || '').trim();
      if (!cleanCid) {
        throw new Error('conversationId is mandatory for in-conversation search.');
      }
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      if (filter) params.append('filter', filter);
      if (currentUserId) params.append('current_user_id', currentUserId);

      if (cleanCid.toLowerCase() === 'all') {
        const res = await api.get(`/api/messages/search?${params.toString()}`);
        return res?.data || res;
      }

      const res = await api.get(`/api/messages/${encodeURIComponent(cleanCid)}/search?${params.toString()}`);
      return res?.data || res;
    } catch (error) {
      console.error(`Failed to search messages for conversation ${conversationId}:`, error);
      throw error;
    }
  },

  searchAll: async (query = '', currentUserId = null, filter = 'all') => {
    try {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      if (filter) params.append('filter', filter);
      if (currentUserId) params.append('current_user_id', currentUserId);
      const res = await api.get(`/api/messages/search?${params.toString()}`);
      return res?.data || res;
    } catch (error) {
      console.error('Failed to perform global search across messages and files:', error);
      return { files: [], messages: [] };
    }
  },

  pinMessage: async (messageId, currentUserId) => {
    try {
      const res = await api.patch(
        `/api/messages/${messageId}/pin?current_user_id=${encodeURIComponent(currentUserId)}`
      );
      const raw = res?.data || res;
      return normalizeMessageFromBackend(raw);
    } catch (error) {
      console.error(`Failed to pin message ${messageId}:`, error);
      throw error;
    }
  },

  unpinMessage: async (messageId, currentUserId) => {
    try {
      const res = await api.patch(
        `/api/messages/${messageId}/unpin?current_user_id=${encodeURIComponent(currentUserId)}`
      );
      const raw = res?.data || res;
      return normalizeMessageFromBackend(raw);
    } catch (error) {
      console.error(`Failed to unpin message ${messageId}:`, error);
      throw error;
    }
  },

// CHANGES
  getPinnedMessages: async (conversationId, currentUserId) => {
    // CHANGES
    const targetId = (!conversationId || conversationId === 'all' || conversationId === '*') ? 'all' : conversationId;
    // CHANGES
    try {
      // CHANGES
      const url = currentUserId
        // CHANGES
        ? `/api/messages/${encodeURIComponent(targetId)}/pinned?current_user_id=${encodeURIComponent(currentUserId)}`
        // CHANGES
        : `/api/messages/${encodeURIComponent(targetId)}/pinned`;
      // CHANGES
      const res = await api.get(url);
      // CHANGES
      const list = Array.isArray(res) ? res : (res?.data || []);
      // CHANGES
      return list.map(normalizeMessageFromBackend);
    // CHANGES
    } catch (error) {
      // CHANGES
      console.error(`Failed to get pinned messages for conversation ${targetId}:`, error);
      // CHANGES
      return [];
    // CHANGES
    }
  // CHANGES
  },

  forwardMessage: async (messageId, { senderId, senderName, targetConversationIds }) => {
    try {
      const payload = {
        sender_id: String(senderId),
        sender_name: String(senderName),
        target_conversation_ids: (targetConversationIds || []).map(String),
      };
      const res = await api.post(`/api/messages/${messageId}/forward`, payload);
      const list = Array.isArray(res) ? res : (res?.data || []);
      return list.map(normalizeMessageFromBackend);
    } catch (error) {
      console.error(`Failed to forward message ${messageId}:`, error);
      throw error;
    }
  },

  // CHANGES
  // Microsoft Teams-style Status Message APIs
  // CHANGES
  getStatusMessage: async (userId) => {
    // CHANGES
    if (!userId) return { user_id: '', status_message: null, is_active: false };
    // CHANGES
    try {
      // CHANGES
      const res = await api.get(`/api/messages/status-message/${encodeURIComponent(userId)}`);
      // CHANGES
      return res?.data || res;
    // CHANGES
    } catch (error) {
      // CHANGES
      console.warn(`Failed to fetch status message for ${userId}:`, error);
      // CHANGES
      return { user_id: userId, status_message: null, is_active: false, is_expired: false, show_when_messaging: false };
    // CHANGES
    }
  // CHANGES
  },

  // CHANGES
  setStatusMessage: async ({ userId, statusMessage, showWhenMessaging = true, clearAfter = 'never', customExpiry = null, currentUserId = null }) => {
    // CHANGES
    try {
      // CHANGES
      const payload = {
        // CHANGES
        user_id: userId,
        // CHANGES
        status_message: statusMessage,
        // CHANGES
        show_when_messaging: showWhenMessaging,
        // CHANGES
        clear_after: clearAfter,
        // CHANGES
        custom_expiry: customExpiry,
        // CHANGES
        current_user_id: currentUserId || userId,
      // CHANGES
      };
      // CHANGES
      const res = await api.put('/api/messages/status-message', payload);
      // CHANGES
      return res?.data || res;
    // CHANGES
    } catch (error) {
      // CHANGES
      console.error('Failed to set status message:', error);
      // CHANGES
      throw error;
    // CHANGES
    }
  // CHANGES
  },

  // CHANGES
  clearStatusMessage: async (userId, currentUserId = null) => {
    // CHANGES
    try {
      // CHANGES
      const cid = currentUserId || userId;
      // CHANGES
      const res = await api.delete(`/api/messages/status-message/${encodeURIComponent(userId)}?current_user_id=${encodeURIComponent(cid)}`);
      // CHANGES
      return res?.data || res;
    // CHANGES
    } catch (error) {
      // CHANGES
      console.error('Failed to clear status message:', error);
      // CHANGES
      throw error;
    // CHANGES
    }
  // CHANGES
  },
};



messageService.normalizeMessageFromBackend = normalizeMessageFromBackend;
messageService.normalizeConversationFromBackend = normalizeConversationFromBackend;

export {
  formatChatDateSeparator,
  shouldShowDateSeparator,
  getMessageDate,
} from '../utils/formatDate';

export default messageService;

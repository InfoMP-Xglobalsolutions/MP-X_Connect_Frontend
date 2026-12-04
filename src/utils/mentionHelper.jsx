import React from 'react';

/**
 * Detects whether the cursor in a text input is immediately preceded by a '@' mention query.
 * Returns { query, atIndex } or null if mention mode is not active.
 */
export const findMentionQuery = (text, cursorPosition) => {
  if (typeof text !== 'string' || cursorPosition == null) return null;

  const textBeforeCursor = text.slice(0, cursorPosition);
  const lastAtIndex = textBeforeCursor.lastIndexOf('@');

  if (lastAtIndex === -1) return null;

  // The '@' must be at index 0 or preceded by whitespace / newline / punctuation like '('
  const charBefore = textBeforeCursor[lastAtIndex - 1];
  const isPrecededByWhitespace = lastAtIndex === 0 || /[\s\n(,]/.test(charBefore);

  if (!isPrecededByWhitespace) return null;

  const query = textBeforeCursor.slice(lastAtIndex + 1);

  // If query contains whitespace or newline, the user is typing subsequent text
  if (/[\s\n]/.test(query)) return null;

  return {
    query,
    atIndex: lastAtIndex,
  };
};

/**
 * Inserts the selected mention into the text at the given atIndex and cursor position.
 * Returns { newText, newCursor, tag }.
 */
export const insertMention = (text, cursorPosition, atIndex, selectedItem) => {
  const mentionTag = selectedItem.isAll ? '@All ' : `@${selectedItem.name} `;
  const beforeAt = text.slice(0, atIndex);
  const afterCursor = text.slice(cursorPosition);
  const newText = beforeAt + mentionTag + afterCursor;
  const newCursor = atIndex + mentionTag.length;

  return {
    newText,
    newCursor,
    tag: mentionTag.trim(),
  };
};

/**
 * Formats message text in chat bubbles, highlighting mentions (@All and @Name) with distinct WhatsApp-style styling.
 */
export const renderMessageTextWithMentions = (text, members = []) => {
  if (!text) return null;

  // Collect member names to match against
  const memberNames = (members || [])
    .map((m) => (m.name || m.employee_name || m.user_name || '').trim())
    .filter((n) => n.length > 0);

  // Also include first names if at least 2 chars
  const allNames = [...memberNames];
  memberNames.forEach((full) => {
    const first = full.split(' ')[0];
    if (first && first.length >= 2 && !allNames.includes(first)) {
      allNames.push(first);
    }
  });

  // Sort names by length descending so longer full names match before first names
  allNames.sort((a, b) => b.length - a.length);

  const escapedNames = allNames.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const namesPattern = escapedNames.length > 0 ? `|@(?:${escapedNames.join('|')})\\b` : '';
  const regex = new RegExp(`(@all\\b|@All\\b${namesPattern}|@[A-Za-z0-9_.-]+)`, 'gi');

  const parts = text.split(regex);
  if (parts.length === 1) {
    return text;
  }

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('@')) {
      const lower = part.toLowerCase();
      const isAll = lower === '@all';
      return (
        <span
          key={idx}
          className="inline-flex items-center font-semibold text-[#3155D9] dark:text-blue-400 bg-[#3155D9]/10 dark:bg-blue-500/20 px-1.5 py-0.2 rounded-md mx-0.5 border border-[#3155D9]/20 dark:border-blue-400/30 text-xs sm:text-[13px] select-all cursor-pointer transition-colors"
          title={isAll ? 'Mentioned Everyone' : `Mentioned ${part.slice(1)}`}
        >
          {isAll ? '@All' : part}
        </span>
      );
    }
    return part;
  });
};

/**
 * Detects whether the current user is mentioned in a given message or text.
 * Evaluates explicit mentions metadata and text @tags against user IDs, employee IDs, email, and display names.
 */
export const detectUserMention = ({
  text = '',
  mentions = null,
  senderId = null,
  senderName = null,
  currentUserId = null,
  currentUser = null,
  members = [],
}) => {
  const myIds = new Set();
  const addId = (id) => {
    if (id != null && String(id).trim()) {
      myIds.add(String(id).trim().toLowerCase());
    }
  };

  addId(currentUserId);
  addId(currentUser?.id);
  addId(currentUser?.employeeId);
  addId(currentUser?.employee_id);
  addId(currentUser?.user_id);
  addId(currentUser?.username);
  addId(currentUser?.email);
  addId(currentUser?.corporate_email);

  // If user is admin, also recognize admin identifiers
  const adminSet = new Set(['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator', 'super administrator']);
  if ([...myIds].some((id) => adminSet.has(id))) {
    adminSet.forEach((a) => myIds.add(a));
  }

  // Exclude messages authored by the current user
  if (senderId && myIds.has(String(senderId).trim().toLowerCase())) {
    return { isMentioned: false, mentionTag: null, senderName: null };
  }

  // Find user's member object in conversation
  const myMember = (members || []).find((m) => {
    const mid = String(m?.id || m?.employee_id || m?.user_id || '').trim().toLowerCase();
    return mid && myIds.has(mid);
  });
  if (myMember) {
    addId(myMember.id);
    addId(myMember.employee_id);
    addId(myMember.user_id);
    addId(myMember.email);
    addId(myMember.corporate_email);
  }

  // Display names of user
  const myNames = new Set();
  const addName = (n) => {
    if (!n) return;
    const clean = String(n).replace(/\s*\(You\)$/i, '').trim().toLowerCase();
    if (clean && clean !== 'you') {
      myNames.add(clean);
      const first = clean.split(' ')[0];
      if (first && first.length >= 2) myNames.add(first);
    }
  };
  addName(currentUser?.name);
  addName(currentUser?.full_name);
  addName(currentUser?.first_name);
  addName(currentUser?.username);
  addName(myMember?.name);
  addName(myMember?.employee_name);

  // 1. Check explicit mentions metadata array
  if (Array.isArray(mentions) && mentions.length > 0) {
    for (const m of mentions) {
      const mStr = String(m).trim().toLowerCase();
      if (mStr === 'all' || mStr === '__all__') {
        return { isMentioned: true, mentionTag: '@All', senderName };
      }
      if (myIds.has(mStr)) {
        const rawText = String(text || '').trim();
        const textMatches = (rawText.match(/@([a-zA-Z0-9_.-]+)/g) || []);
        const foundTag = textMatches.find((t) => {
          const inner = t.slice(1).toLowerCase();
          return myIds.has(inner) || myNames.has(inner) || inner.includes(mStr) || mStr.includes(inner);
        }) || textMatches[0];
        const preferred = foundTag ? foundTag : `@${myMember?.employee_id || currentUser?.employeeId || myMember?.name || currentUser?.name || m}`;
        return { isMentioned: true, mentionTag: preferred, senderName };
      }
    }
  }

  // 2. Check text content for @mentions
  const rawText = String(text || '').trim();
  if (rawText) {
    if (/@all\b/i.test(rawText)) {
      return { isMentioned: true, mentionTag: '@All', senderName };
    }

    const matches = rawText.match(/@([a-zA-Z0-9_.-]+)/g);
    if (matches) {
      for (const match of matches) {
        const tag = match.slice(1).trim();
        const tagLower = tag.toLowerCase();

        if (tagLower === 'all') {
          return { isMentioned: true, mentionTag: '@All', senderName };
        }

        // Match against user IDs
        if (myIds.has(tagLower)) {
          return { isMentioned: true, mentionTag: match, senderName };
        }

        // Match against member employee IDs
        const matchedMem = (members || []).find((m) => {
          const empId = String(m?.employee_id || m?.employeeId || '').trim().toLowerCase();
          return empId && empId === tagLower;
        });
        if (matchedMem && myIds.has(String(matchedMem.id || matchedMem.employee_id).trim().toLowerCase())) {
          return { isMentioned: true, mentionTag: match, senderName };
        }

        // Match composite or partial name_id / id_name (e.g. Thangam_4693)
        const parts = tagLower.split(/[_.-]/);
        if (parts.length > 1 && parts.some((p) => p && (myIds.has(p) || myNames.has(p)))) {
          if (parts.some((p) => p && myIds.has(p))) {
            return { isMentioned: true, mentionTag: match, senderName };
          }
        }

        // Match against display names
        if (myNames.has(tagLower)) {
          return { isMentioned: true, mentionTag: match, senderName };
        }
      }
    }
  }

  return { isMentioned: false, mentionTag: null, senderName: null };
};

/**
 * Returns mention status and formatted preview for a group chat row:
 * If the user is mentioned in the latest message, preview is:
 * `${senderName}: ${mentionedTag}` (e.g. `MP-X: @Thangam_4693`)
 */
export const getConversationMentionDetails = (conversation, currentUserId, currentUser) => {
  if (!conversation) {
    return { isMentioned: false, preview: '' };
  }

  const isGroupOrComm =
    conversation.type === 'group' ||
    conversation.type === 'community' ||
    conversation.conversation_type === 'group' ||
    conversation.conversation_type === 'community' ||
    Boolean(conversation.is_group);

  if (!isGroupOrComm) {
    return { isMentioned: false, preview: conversation.lastMessage || '' };
  }

  // 1. If backend already set is_user_mentioned flag
  if (conversation.is_user_mentioned || conversation.isUserMentioned) {
    const sender =
      conversation.last_sender_name ||
      conversation.lastSenderName ||
      (conversation.lastMessage && conversation.lastMessage.includes(':')
        ? conversation.lastMessage.split(':')[0].trim()
        : 'Member');
    const tag = conversation.mentioned_username || conversation.mentionedUsername || conversation.mentioned_tag;
    if (tag) {
      return {
        isMentioned: true,
        preview: `${sender}: ${tag}`,
        mentionTag: tag,
      };
    }
  }

  // 2. Perform client-side detection on raw message / lastMessage
  const text = conversation.last_message_raw || conversation.lastMessageRaw || conversation.lastMessage || '';
  const detection = detectUserMention({
    text,
    mentions: conversation.mentions || conversation.latest_msg_mentions,
    senderId: conversation.last_sender_id || conversation.lastSenderId,
    senderName: conversation.last_sender_name || conversation.lastSenderName || (text.includes(':') ? text.split(':')[0].trim() : null),
    currentUserId,
    currentUser,
    members: conversation.members || [],
  });

  if (detection.isMentioned) {
    let sender = detection.senderName || conversation.last_sender_name || conversation.lastSenderName;
    if (!sender && text.includes(':')) {
      sender = text.split(':')[0].trim();
    }
    sender = sender || 'Member';
    return {
      isMentioned: true,
      preview: `${sender}: ${detection.mentionTag}`,
      mentionTag: detection.mentionTag,
    };
  }

  return {
    isMentioned: false,
    preview: conversation.lastMessage || '',
  };
};

/**
 * Clean, decoupled conversation and user identity matching utilities.
 * Extracted from component layers to prevent circular dependencies and cascading regressions.
 */

const ADMIN_IDENTIFIERS = new Set([
  'admin',
  'admin_01',
  'super_admin',
  'superadmin',
  'administrator',
  'super administrator',
  'super_administrator',
]);

const ADMIN_DM_PREFIXES = [
  'super_administrator',
  'super administrator',
  'super_admin',
  'superadmin',
  'admin_01',
  'admin',
  'administrator',
];

const EMP_ID_REGEX = /^(?:mpx[-_]?)?(?:emp[-_]?)?(\d+)$/;

/**
 * Checks if two user IDs represent the same identity,
 * handling case sensitivity, admin aliases, and employee ID numeric prefixes (e.g. "EMP-01", "mpx-01", "1").
 */
export const isSameUserId = (idA, idB) => {
  if (!idA || !idB) return false;
  const a = String(idA).trim().toLowerCase();
  const b = String(idB).trim().toLowerCase();
  if (a === b) return true;

  const isAAdmin = ADMIN_IDENTIFIERS.has(a);
  const isBAdmin = ADMIN_IDENTIFIERS.has(b);
  if (isAAdmin || isBAdmin) {
    return isAAdmin && isBAdmin;
  }

  const matchA = a.match(EMP_ID_REGEX);
  const matchB = b.match(EMP_ID_REGEX);
  if (matchA && matchB) {
    const numA = parseInt(matchA[1], 10);
    const numB = parseInt(matchB[1], 10);
    return !isNaN(numA) && !isNaN(numB) && numA === numB;
  }
  return false;
};

/**
 * Parses direct message participant identifiers from conversation IDs like "dm_usrA_usrB" or "conv_dm_usrA_usrB".
 */
export const parseDmParticipants = (cid) => {
  if (!cid) return [];
  const raw = String(cid).trim();
  const rest = raw.startsWith('conv_dm_')
    ? raw.slice(8)
    : raw.startsWith('dm_')
    ? raw.slice(3)
    : raw;
  if (!rest) return [];

  const lower = rest.toLowerCase();
  for (const adm of ADMIN_DM_PREFIXES) {
    if (lower.startsWith(`${adm}_`)) {
      return [rest.slice(0, adm.length), rest.slice(adm.length + 1)];
    }
    if (lower.endsWith(`_${adm}`)) {
      return [rest.slice(0, rest.length - adm.length - 1), rest.slice(rest.length - adm.length)];
    }
  }

  const parts = rest.split('_');
  if (parts.length >= 2) {
    return [parts[0], parts.slice(1).join('_')];
  }
  return parts;
};

/**
 * Determines whether two conversation IDs refer to the same conversation thread,
 * handling canonical prefixes ("conv_", "dm_", "conv_dm_") and reversed DM participant order.
 */
export const isMatchingConversation = (convIdA, convIdB) => {
  if (!convIdA || !convIdB) return false;
  const a = String(convIdA).trim();
  const b = String(convIdB).trim();
  if (a === b) return true;

  const isSelfA = a.startsWith('self_') || a === 'Message Yourself';
  const isSelfB = b.startsWith('self_') || b === 'Message Yourself';
  if (isSelfA && isSelfB) return true;

  const isDmA = a.startsWith('dm_') || a.startsWith('conv_dm_');
  const isDmB = b.startsWith('dm_') || b.startsWith('conv_dm_');
  if (isDmA && isDmB) {
    const partsA = parseDmParticipants(a);
    const partsB = parseDmParticipants(b);
    if (partsA.length === 2 && partsB.length === 2) {
      const matchExact = isSameUserId(partsA[0], partsB[0]) && isSameUserId(partsA[1], partsB[1]);
      const matchReversed = isSameUserId(partsA[0], partsB[1]) && isSameUserId(partsA[1], partsB[0]);
      if (matchExact || matchReversed) return true;
    }
  }

  const cleanA = a.replace(/^conv_/, '');
  const cleanB = b.replace(/^conv_/, '');
  return cleanA === cleanB;
};

/**
 * Checks whether an incoming/active call item matches signaling event data
 * by call_id or matching room/conversation identifier.
 */
export const matchesCallIdentifier = (item, data) => {
  if (!item || !data) return false;
  const itemCallId = item.call_id || item.callId;
  const dataCallId = data.call_id || data.callId;
  if (dataCallId && itemCallId) {
    return String(dataCallId) === String(itemCallId);
  }
  const itemRoom = String(item.room_name || item.roomName || item.conversation_id || item.conversation?.id || '');
  const dataRoom = String(data.room_name || data.roomName || data.conversation_id || data.conversationId || '');
  return Boolean(itemRoom && dataRoom && (itemRoom === dataRoom || isMatchingConversation(itemRoom, dataRoom)));
};

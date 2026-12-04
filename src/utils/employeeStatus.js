/**
 * Employee Status & Presence Utility
 * Single Source of Truth for Employee attendance status and Super Administrator presence
 * across the Messages / Chats module (Left Chats Panel, Active Chat Header, Contact Info, CompactChatWidget).
 *
 * Rules:
 * - Super Administrator: Presence only (Online: 🟢 Online, Offline: ⚪ Offline). No attendance.
 * - Normal Employee: Attendance from Employee module (single source of truth):
 *   1. Break / Away:
 *      - Left Panel: 🟠 Existing orange break indicator only
 *      - Chat Header: 🟠 Away
 *   2. Checked In:
 *      - Left Panel: 🟢 Green dot only
 *      - Chat Header: 🟢 Available
 *   3. Checked Out:
 *      - Left Panel: ⚪ #546782 dot
 *      - Chat Header: ⚪ Out of office (#546782)
 *   4. No Attendance Record / Not Checked In:
 *      - Left Panel: ⚪ #546782 dot
 *      - Chat Header: ⚪ Out of office (#546782)
 */

export const ADMIN_ALIASES = ['admin', 'admin_01', 'super_admin', 'superadmin', '0'];

/**
 * Check if a given identifier, role, or name corresponds to Super Administrator
 */
export const isSuperAdminUser = (identifier, role, name) => {
  const cleanId = String(identifier || '').trim().toLowerCase();
  const cleanRole = String(role || '').trim().toLowerCase();
  const cleanName = String(name || '').trim().toLowerCase();

  return (
    ADMIN_ALIASES.includes(cleanId) ||
    cleanRole.includes('super administrator') ||
    cleanRole === 'super_admin' ||
    cleanId.startsWith('admin_') ||
    cleanId === 'admin' ||
    cleanName === 'super administrator' ||
    cleanName === 'administrator'
  );
};

/**
 * Normalize an employee identifier into its candidate format variants
 * e.g., 'MPX-EMP-010' -> {'mpx-emp-010', 'emp-010', '010', '10'}
 */
export const normalizeIdVariants = (rawId) => {
  const clean = String(rawId || '').trim().toLowerCase();
  if (!clean) return new Set();

  const variants = new Set();
  variants.add(clean);

  // Strip 'mpx-' or 'mpx_' prefix if present
  const noMpx = clean.replace(/^mpx[-_]?/i, '');
  if (noMpx) variants.add(noMpx);

  // Strip 'emp-' or 'emp_' prefix if present
  const noEmp = noMpx.replace(/^emp[-_]?/i, '');
  if (noEmp) variants.add(noEmp);

  // Pure numeric variant (e.g., '010' -> '10')
  if (/^\d+$/.test(noEmp)) {
    const num = parseInt(noEmp, 10);
    if (!isNaN(num)) variants.add(String(num));
  }

  return variants;
};

/**
 * Check if an attendance record strictly matches any candidate ID
 */
export const recordMatchesId = (a, candidateIds) => {
  if (!a || !candidateIds || candidateIds.size === 0) return false;

  const aEmpId = String(a.employee_id || a.employeeId || a.empId || a.id || '').trim().toLowerCase();
  if (!aEmpId) return false;

  const aVariants = normalizeIdVariants(aEmpId);
  for (const v of aVariants) {
    if (candidateIds.has(v)) return true;
  }
  return false;
};

/**
 * Resolve today's attendance record for an employee from the attendance list.
 *
 * Strict Identity Rule:
 * 1. When an employee ID is supplied, match strictly by unique ID. NEVER fall back to name matching.
 * 2. Fall back to exact name matching ONLY when NO employee ID is provided.
 * 3. Never use substring or fuzzy name matching (prevents thangavel vs thangavel1 collisions).
 */
export const findTodayAttendanceRecord = (attendanceList, participantId, participantName) => {
  if (!Array.isArray(attendanceList) || attendanceList.length === 0) return null;

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const localToday = `${year}-${month}-${day}`;
  const isoToday = now.toISOString().slice(0, 10);

  const candidateIds = normalizeIdVariants(participantId);
  const cleanName = String(participantName || '').trim().toLowerCase();

  const isMatchingRecord = (a) => {
    if (!a) return false;

    // Strict priority 1: When an ID is available, match ONLY by ID
    if (candidateIds.size > 0) {
      return recordMatchesId(a, candidateIds);
    }

    // Fallback ONLY when NO ID is provided: Strict exact name match (never .includes or substring)
    if (cleanName) {
      const aName = String(a.employee_name || a.name || a.full_name || '').trim().toLowerCase();
      return Boolean(aName && aName === cleanName);
    }

    return false;
  };

  // 1. First priority: any active OPEN shift (check_in filled, check_out not filled, and status not checked out)
  const openShift = attendanceList.find((a) => {
    if (!isMatchingRecord(a)) return false;
    const rawCheckIn = a.check_in || a.checkIn;
    const rawCheckOut = a.check_out || a.checkOut;
    const hasCheckIn = Boolean(
      rawCheckIn &&
      rawCheckIn !== '--:--' &&
      rawCheckIn !== '-' &&
      rawCheckIn !== 'null' &&
      rawCheckIn !== 'None' &&
      String(rawCheckIn).trim() !== ''
    );
    const hasCheckOut = Boolean(
      rawCheckOut &&
      rawCheckOut !== '--:--' &&
      rawCheckOut !== '-' &&
      rawCheckOut !== 'null' &&
      rawCheckOut !== 'None' &&
      String(rawCheckOut).trim() !== ''
    );
    const isCheckedOut = hasCheckOut || String(a.status || '').toLowerCase() === 'checked out';
    return hasCheckIn && !isCheckedOut;
  });

  if (openShift) return openShift;

  // 2. Second priority: today's attendance record
  return (
    attendanceList.find((a) => {
      if (!isMatchingRecord(a)) return false;
      const aDate = String(a.attendance_date || a.date || '').slice(0, 10);
      if (!aDate) return true;
      return aDate === localToday || aDate === isoToday;
    }) || null
  );
};


/**
 * Calculate the unified presence and attendance status for a participant
 */
export const getEmployeePresenceStatus = ({
  conversation,
  attendanceList = [],
  currentUserId,
  employee,
  isOnline: isOnlineProp,
}) => {
  if (!conversation && !employee) {
    return {
      type: 'offline',
      state: 'offline',
      avatarStatus: 'offline',
      headerText: 'Offline',
      headerColor: 'text-slate-400',
      dotColor: 'bg-slate-400',
      label: 'Offline',
      isSuperAdmin: false,
      isAway: false,
      isCheckedIn: false,
      isCheckedOut: false,
      todayRecord: null,
    };
  }

  // Deactivated Account
  if (conversation?.isDeactivated || employee?.status === 'Deactivated') {
    return {
      type: 'deactivated',
      state: 'deactivated',
      avatarStatus: 'offline',
      headerText: 'Deactivated Account',
      headerColor: 'text-slate-400',
      dotColor: 'bg-slate-400',
      label: 'Deactivated Account',
      isDeactivated: true,
      isSuperAdmin: false,
      isAway: false,
      isCheckedIn: false,
      isCheckedOut: false,
      todayRecord: null,
    };
  }

  // CHANGES
  // Group or Community conversation: presence shows member count without individual status dot
  // CHANGES
  const isGroupOrCommunity = Boolean(
    // CHANGES
    conversation &&
    // CHANGES
    (conversation.type === 'group' ||
      // CHANGES
      conversation.type === 'community' ||
      // CHANGES
      conversation.conversation_type === 'group' ||
      // CHANGES
      conversation.conversation_type === 'community' ||
      // CHANGES
      String(conversation.id || '').startsWith('group_') ||
      // CHANGES
      String(conversation.id || '').startsWith('comm_') ||
      // CHANGES
      String(conversation.id || '').startsWith('conv_comm_'))
  // CHANGES
  );
  // CHANGES
  if (isGroupOrCommunity) {
    // CHANGES
    const memberCount = Array.isArray(conversation?.members)
      // CHANGES
      ? conversation.members.length
      // CHANGES
      : (conversation?.member_count || conversation?.memberCount || 0);
    // CHANGES
    const countLabel = memberCount > 0 ? `${memberCount} members` : 'Group';
    // CHANGES
    return {
      // CHANGES
      type: 'group',
      // CHANGES
      state: 'group',
      // CHANGES
      avatarStatus: null,
      // CHANGES
      headerText: countLabel,
      // CHANGES
      headerColor: 'text-slate-500 dark:text-slate-400',
      // CHANGES
      dotColor: null,
      // CHANGES
      label: countLabel,
      // CHANGES
      isGroup: true,
      // CHANGES
      isSuperAdmin: false,
      // CHANGES
      isAway: false,
      // CHANGES
      isCheckedIn: false,
      // CHANGES
      isCheckedOut: false,
      // CHANGES
      todayRecord: null,
    // CHANGES
    };
  // CHANGES
  }

  // Resolve target identifier, role, and name
  const otherMember = conversation?.members?.find((m) => {
    const mid = String(m?.id || m?.employee_id || (typeof m === 'string' ? m : '')).toLowerCase();
    return mid && mid !== String(currentUserId || '').toLowerCase();
  });

  let partnerIdFromConvId = null;
  if (conversation?.id && String(conversation.id).startsWith('dm_')) {
    const parts = String(conversation.id).slice(3).split('_');
    const cUid = String(currentUserId || '').toLowerCase();
    const partner = parts.find((p) => p && p.toLowerCase() !== cUid);
    if (partner) partnerIdFromConvId = partner;
  }

  const targetId =
    employee?.employee_id ||
    employee?.empId ||
    employee?.id ||
    conversation?.other_participant_id ||
    conversation?.otherParticipantId ||
    (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id) ||
    partnerIdFromConvId;

  const targetName =
    employee?.full_name ||
    employee?.name ||
    conversation?.other_participant_name ||
    conversation?.name ||
    (typeof otherMember === 'object' ? otherMember?.name : '');

  const targetRole =
    employee?.job_role ||
    employee?.role ||
    employee?.jobTitle ||
    conversation?.role ||
    '';

  // 1. SUPER ADMINISTRATOR
  // Super Administrator does NOT use employee attendance/check-in/check-out.
  // Use presence only: ONLINE -> 🟢 Online, OFFLINE -> ⚪ Offline.
  if (isSuperAdminUser(targetId, targetRole, targetName)) {
// CHANGES
    let isOnline = false;
// CHANGES
    if (isOnlineProp !== undefined && isOnlineProp !== null) {
// CHANGES
      isOnline = Boolean(isOnlineProp);
// CHANGES
    } else if (conversation && conversation.online !== undefined) {
// CHANGES
      isOnline = Boolean(conversation.online);
// CHANGES
    } else if (employee && employee.online !== undefined) {
// CHANGES
      isOnline = Boolean(employee.online);
// CHANGES
    }
    return {
      type: isOnline ? 'online' : 'offline',
      state: isOnline ? 'online' : 'offline',
      avatarStatus: isOnline ? 'online' : 'offline', // 'online' -> 🟢, 'offline' -> ⚪
      headerText: isOnline ? 'Online' : 'Offline',
      headerColor: isOnline ? 'text-[#10B981]' : 'text-slate-400',
      dotColor: isOnline ? 'bg-emerald-500' : 'bg-slate-400',
      label: isOnline ? 'Online' : 'Offline',
      isSuperAdmin: true,
      isAway: false,
      isCheckedIn: false,
      isCheckedOut: false,
      todayRecord: null,
    };
  }

  // 2. NORMAL EMPLOYEE
  // Single source of truth: live attendance record from Employee module, fallback to employee profile snapshot
  const attendanceRec = findTodayAttendanceRecord(attendanceList, targetId, targetName);
  const todayRec =
    attendanceRec ||
    employee?.today_attendance ||
    employee?.todayAttendance;

  if (todayRec) {
    const rawBreakStatus = todayRec.break_status || todayRec.breakStatus;
    const isAway = Boolean(
      (rawBreakStatus &&
        rawBreakStatus !== 'None' &&
        rawBreakStatus !== 'none' &&
        rawBreakStatus !== '-' &&
        rawBreakStatus !== '') ||
      String(todayRec.status || '').toLowerCase() === 'away'
    );

    const rawCheckOut = todayRec.check_out || todayRec.checkOut;
    const isCheckOutFilled = Boolean(
      rawCheckOut &&
      rawCheckOut !== '--:--' &&
      rawCheckOut !== '-' &&
      rawCheckOut !== 'null' &&
      rawCheckOut !== 'None' &&
      String(rawCheckOut).trim() !== ''
    );
    const isCheckedOut =
      isCheckOutFilled ||
      String(todayRec.status || '').toLowerCase() === 'checked out';

    const rawCheckIn = todayRec.check_in || todayRec.checkIn;
    const isCheckInFilled = Boolean(
      rawCheckIn &&
      rawCheckIn !== '--:--' &&
      rawCheckIn !== '-' &&
      rawCheckIn !== 'null' &&
      rawCheckIn !== 'None' &&
      String(rawCheckIn).trim() !== ''
    );

    const isCheckedIn =
      (isCheckInFilled ||
        ['active', 'present'].includes(String(todayRec.status || '').toLowerCase())) &&
      !isCheckedOut;

    // Priority 1: Break / Away
    if (isAway && !isCheckedOut) {
      const breakType =
        todayRec.break_status && todayRec.break_status !== 'None'
          ? todayRec.break_status
          : todayRec.breakStatus && todayRec.breakStatus !== 'None'
          ? todayRec.breakStatus
          : 'Break';
      return {
        type: 'away',
        state: 'break',
        avatarStatus: 'away', // 🟠 existing break indicator
        headerText: 'Away',
        headerColor: 'text-[#D99B00] dark:text-amber-400',
        dotColor: 'bg-amber-500',
        label: 'Away',
        isSuperAdmin: false,
        isAway: true,
        isCheckedIn: false,
        isCheckedOut: false,
        breakType,
        todayRecord: todayRec,
      };
    }

    // Priority 2: Checked In
    if (isCheckedIn) {
      return {
        type: 'checked_in',
        state: 'checked_in',
        avatarStatus: 'online', // 🟢 green dot
        headerText: 'Available',
        headerColor: 'text-[#10B981]',
        dotColor: 'bg-emerald-500',
        label: 'Available',
        isSuperAdmin: false,
        isAway: false,
        isCheckedIn: true,
        isCheckedOut: false,
        todayRecord: todayRec,
      };
    }

    // Priority 3: Checked Out
    if (isCheckedOut) {
      return {
        type: 'checked_out',
        state: 'checked_out',
        // CHANGES
        avatarStatus: 'out_of_office',
        headerText: 'Out of office',
        // CHANGES
        headerColor: 'text-[#546782]',
        // CHANGES
        dotColor: 'bg-[#546782]',
        label: 'Out of office',
        isSuperAdmin: false,
        isAway: false,
        isCheckedIn: false,
        isCheckedOut: true,
        todayRecord: todayRec,
      };
    }
  }

  // Priority 4: No attendance record → Out of office
  return {
    type: 'not_checked_in',
    state: 'not_checked_in',
    // CHANGES
    avatarStatus: 'out_of_office',
    headerText: 'Out of office',
    // CHANGES
    headerColor: 'text-[#546782]',
    // CHANGES
    dotColor: 'bg-[#546782]',
    label: 'Out of office',
    isSuperAdmin: false,
    isAway: false,
    isCheckedIn: false,
    isCheckedOut: false,
    todayRecord: null,
  };
};

export default getEmployeePresenceStatus;

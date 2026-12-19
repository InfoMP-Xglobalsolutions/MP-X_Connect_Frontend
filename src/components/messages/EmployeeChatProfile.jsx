import React, { useState, useEffect, useMemo } from 'react';
import {
  User,
  Mail,
  Phone,
  Building,
  Briefcase,
  MapPin,
  Clock,
  Coffee,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  AlertCircle,
  ShieldCheck,
  // CHANGES
  MessageSquare,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import AwayArrowIcon from '../common/AwayArrowIcon';
import employeeService from '../../services/employeeService';
import api from '../../services/api';
// CHANGES
import messageService from '../../services/messageService';
// CHANGES
import realtimeMessageService from '../../services/realtimeMessageService';
import {
  findTodayAttendanceRecord,
  isSuperAdminUser,
  normalizeIdVariants,
} from '../../utils/employeeStatus';

export const EmployeeChatProfile = ({
  isOpen,
  onClose,
  employeeId,
  conversation,
  currentUserId,
}) => {
  const [employee, setEmployee] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  // CHANGES
  const [statusMessage, setStatusMessage] = useState(null);

  // CHANGES
  const formatStatusExpiry = (expiresAt) => {
    // CHANGES
    if (!expiresAt) return null;
    // CHANGES
    try {
      // CHANGES
      const d = new Date(expiresAt);
      // CHANGES
      if (isNaN(d.getTime())) return null;
      // CHANGES
      const isToday = d.toDateString() === new Date().toDateString();
      // CHANGES
      const timeStr = d.toLocaleTimeString([], {  timeZone: 'Asia/Kolkata',hour: 'numeric', minute: '2-digit' });
      // CHANGES
      if (isToday) return `Expires today at ${timeStr}`;
      // CHANGES
      return `Expires on ${d.toLocaleDateString([], {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric' })} at ${timeStr}`;
    // CHANGES
    } catch {
      // CHANGES
      return null;
    // CHANGES
    }
  // CHANGES
  };

  const formatAttendanceTime = (timeStr) => {
    if (!timeStr) return '';
    if (typeof timeStr === 'string' && (timeStr.includes('AM') || timeStr.includes('PM'))) {
      return timeStr;
    }
    if (typeof timeStr === 'string' && timeStr.includes(':')) {
      const parts = timeStr.split(':');
      let hours = parseInt(parts[0], 10);
      const mins = parts[1] ? parts[1].padStart(2, '0') : '00';
      if (isNaN(hours)) return timeStr;
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      return `${hours}:${mins} ${ampm}`;
    }
    return String(timeStr);
  };

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchEmployeeDetails = async () => {
      setLoading(true);
      setError(null);

      try {
        // Target identifier priority
        const otherMember = conversation?.members?.find((m) => {
          const mid = String(m?.id || m?.employee_id || (typeof m === 'string' ? m : '')).toLowerCase();
          return mid && mid !== String(currentUserId).toLowerCase();
        });

        let partnerIdFromConvId = null;
        if (conversation?.id && String(conversation.id).startsWith('dm_')) {
          const parts = String(conversation.id).slice(3).split('_');
          const cUid = String(currentUserId || '').toLowerCase();
          const partner = parts.find((p) => p && p.toLowerCase() !== cUid);
          if (partner) partnerIdFromConvId = partner;
        }

        const targetId =
          employeeId ||
          conversation?.other_participant_id ||
          conversation?.otherParticipantId ||
          (typeof otherMember === 'string' ? otherMember : otherMember?.id || otherMember?.employee_id) ||
          partnerIdFromConvId;

        const targetName =
          conversation?.other_participant_name ||
          conversation?.name;

        const isAdminTarget = isSuperAdminUser(targetId, conversation?.role, targetName);

        // Fetch target employee direct details (including admin_01 for admin target), employee directory, and today's attendance in parallel
        const lookupTargetId = isAdminTarget ? 'admin_01' : targetId;
        const [empDetails, employees, todayAttRecords] = await Promise.all([
          lookupTargetId ? employeeService.getEmployeeById(lookupTargetId).catch(() => null) : Promise.resolve(null),
          employeeService.getEmployees().catch(() => []),
          api.get('/api/employees/attendance/today').catch(() => api.get('/api/employees/attendance/').catch(() => [])),
        ]);

        if (!isMounted) return;

        const safeAttendance = Array.isArray(todayAttRecords) ? todayAttRecords : (todayAttRecords?.data || []);

        // Find matching employee in directory
        let matched = empDetails;
        if (!matched && targetId) {
          const candidateIds = normalizeIdVariants(targetId);
          matched = employees.find((e) => {
            if (!e) return false;
            const eEmpId = String(e.employee_id || e.empId || e.id || '').trim().toLowerCase();
            const eEmail = String(e.corporate_email || e.email || '').trim().toLowerCase();
            const eVariants = normalizeIdVariants(eEmpId);
            for (const v of eVariants) {
              if (candidateIds.has(v)) return true;
            }
            return candidateIds.has(eEmail);
          });
        }

        if (!matched && targetName) {
          const cleanTName = String(targetName).trim().toLowerCase();
          matched = employees.find((e) => {
            if (!e) return false;
            const eName = String(e.full_name || e.name || '').trim().toLowerCase();
            return eName === cleanTName;
          });
        }

        // Handling for Super Administrator
        if (isAdminTarget) {
          const adminEmpFromDir = employees.find((e) =>
            String(e?.empId || e?.id || e?.employee_id || '').toLowerCase() === 'admin_01'
          );
          // CHANGES
          const rawAdminAvatar = empDetails?.avatar || adminEmpFromDir?.avatar || conversation?.avatar || '';
          // CHANGES: Ensure Admin uses cache-busted avatar URL if an avatar exists
          // CHANGES
          const adminAvatar = rawAdminAvatar && typeof rawAdminAvatar === 'string'
            // CHANGES
            ? (rawAdminAvatar.includes('?') ? rawAdminAvatar : `${rawAdminAvatar}?v=admin`)
            // CHANGES
            : '';
          matched = {
            id: 'admin_01',
            empId: 'admin_01',
            name: empDetails?.full_name || adminEmpFromDir?.name || targetName || 'Super Administrator',
            role: 'Super Administrator',
            jobTitle: empDetails?.job_role || 'Super Administrator',
            department: empDetails?.department || 'Executive Administration',
            email: empDetails?.corporate_email || 'admin@mp-xglobal.com',
            phone: empDetails?.contact_phone || '',
            location: empDetails?.location || 'Global HQ',
            avatar: adminAvatar,
            status: 'Active',
            isSuperAdmin: true,
          };
        } else if (!matched && conversation) {
          // Fallback to conversation data
          matched = {
            id: targetId || 'N/A',
            empId: targetId || '',
            name: conversation.name || 'Colleague',
            role:
              conversation.role && conversation.role !== 'Direct message'
                ? conversation.role
                : 'Team Member',
            jobTitle:
              conversation.role && conversation.role !== 'Direct message'
                ? conversation.role
                : 'Team Member',
            department:
              conversation.department && conversation.department !== 'Direct'
                ? conversation.department
                : '',
            email: '',
            phone: '',
            location: '',
            avatar: conversation.avatar || null,
            status: conversation.isDeactivated ? 'Deactivated' : 'Active',
          };
        }

        setEmployee(matched);

        // Derive today's attendance record for normal employee using unified helper
        let todayRecord = null;
        if (!isAdminTarget) {
          const resolvedEmpId =
            matched?.employee_id ||
            matched?.empId ||
            matched?.id ||
            targetId;
          const resolvedName =
            matched?.full_name ||
            matched?.name ||
            targetName;

          // 1. Live attendance record from Employee attendance list
          const attRec = findTodayAttendanceRecord(safeAttendance, resolvedEmpId, resolvedName);

          // 2. Fallback to employee profile snapshot
          todayRecord =
            attRec ||
            matched?.today_attendance ||
            matched?.todayAttendance ||
            null;
        }

        setAttendance(todayRecord || null);

        // CHANGES
        // Fetch Microsoft Teams status message for target user
        // CHANGES
        const resolvedTargetId = matched?.employee_id || matched?.empId || matched?.id || lookupTargetId || targetId;
        // CHANGES
        if (resolvedTargetId) {
          // CHANGES
          try {
            // CHANGES
            const stRes = await messageService.getStatusMessage(resolvedTargetId);
            // CHANGES
            if (isMounted) {
              // CHANGES
              setStatusMessage(stRes?.is_active && stRes?.status_message ? stRes : null);
            // CHANGES
            }
          // CHANGES
          } catch {
            // CHANGES
            if (isMounted) setStatusMessage(null);
          // CHANGES
          }
        // CHANGES
        } else {
          // CHANGES
          if (isMounted) setStatusMessage(null);
        // CHANGES
        }
      } catch (err) {
        console.error('Failed to load employee chat profile details:', err);
        if (isMounted) {
          setError('Failed to load employee details.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchEmployeeDetails();

    return () => {
      isMounted = false;
    };
  }, [isOpen, employeeId, conversation, currentUserId]);

  // CHANGES
  // Live listener for status message updates for the viewed employee
  // CHANGES
  useEffect(() => {
    // CHANGES
    if (!isOpen || !employee) return;
    // CHANGES
    const targetUid = String(employee?.empId || employee?.employee_id || employee?.id || '').toLowerCase();
    // CHANGES
    const adminAliases = ['admin', 'admin_01', 'super_admin'];
    // CHANGES
    const unsub = realtimeMessageService.on('user_status_message_updated', (data) => {
      // CHANGES
      const incomingId = String(data?.user_id || '').toLowerCase();
      // CHANGES
      const isTarget = incomingId === targetUid || (adminAliases.includes(incomingId) && adminAliases.includes(targetUid));
      // CHANGES
      if (isTarget) {
        // CHANGES
        if (data.is_active && data.status_message) {
          // CHANGES
          setStatusMessage(data);
        // CHANGES
        } else {
          // CHANGES
          setStatusMessage(null);
        // CHANGES
        }
      // CHANGES
      }
    // CHANGES
    });
    // CHANGES
    return () => unsub?.();
  // CHANGES
  }, [isOpen, employee]);

  // Determine work status according to strict requirements:
  // 1. Deactivated Account
  // 2. Super Administrator: Strictly Online or Offline based on presence (no attendance logic)
  // 3. Normal Employee: Priority order: Away -> Checked Out -> Checked In -> Fallback (Not Checked In)
  const workStatus = useMemo(() => {
    // 1. Deactivated
    if (employee?.status === 'Deactivated' || conversation?.isDeactivated) {
      return {
        type: 'deactivated',
        label: 'Deactivated Account',
        avatarStatus: 'offline',
        badgeBg: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border-rose-200 dark:border-rose-800',
        dotColor: 'bg-rose-500',
        icon: XCircle,
        subtext: 'Account has been deactivated',
      };
    }

    // 2. Super Administrator: Strictly Online or Offline presence
    const isSuperAdmin =
      employee?.isSuperAdmin ||
      isSuperAdminUser(
        employee?.employee_id || employee?.id || employee?.empId,
        employee?.role || employee?.jobTitle,
        employee?.name || conversation?.name
      );

    if (isSuperAdmin) {
      const isOnline = Boolean(conversation?.online);
      if (isOnline) {
        return {
          type: 'online',
          label: 'Online',
          avatarStatus: 'online',
          badgeBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
          dotColor: 'bg-emerald-500',
          icon: CheckCircle2,
          subtext: null,
        };
      }
      return {
        type: 'offline',
        label: 'Offline',
        avatarStatus: 'offline',
        badgeBg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700',
        dotColor: 'bg-slate-400',
        icon: User,
        subtext: null,
      };
    }

    // 3. Normal Employee attendance status
    if (attendance) {
      const isAway =
        (attendance.break_status && attendance.break_status !== 'None') ||
        (attendance.breakStatus && attendance.breakStatus !== 'None') ||
        String(attendance.status).toLowerCase() === 'away';

      const isCheckedOut =
        Boolean(attendance.check_out || attendance.checkOut) ||
        String(attendance.status).toLowerCase() === 'checked out';

      const isCheckedIn =
        Boolean(attendance.check_in || attendance.checkIn) ||
        String(attendance.status).toLowerCase() === 'active' ||
        String(attendance.status).toLowerCase() === 'present';

      // Priority 1: Away
      if (isAway && !isCheckedOut) {
        const breakType =
          attendance.break_status && attendance.break_status !== 'None'
            ? attendance.break_status
            : attendance.breakStatus && attendance.breakStatus !== 'None'
            ? attendance.breakStatus
            : 'Break';
        return {
          type: 'away',
          label: 'Away',
          avatarStatus: 'away',
          badgeBg: 'bg-[#FFF9EC] text-[#B88100] dark:bg-amber-950/60 dark:text-amber-300 border-[#FFE8A3] dark:border-amber-800',
          dotColor: 'bg-[#FFC42D]',
          icon: AwayArrowIcon,
          subtext: breakType !== 'None' && breakType !== 'Break' ? `On ${breakType}` : 'Currently on break',
        };
      }

      // Priority 2: Checked In
      if (isCheckedIn) {
        const inTime = attendance.check_in || attendance.checkIn;
        return {
          type: 'checked_in',
          label: 'Checked In',
          avatarStatus: 'online', // Green indicator
          badgeBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
          dotColor: 'bg-emerald-500',
          icon: CheckCircle2,
          subtext: inTime ? `Checked in at ${formatAttendanceTime(inTime)}` : 'Currently working',
        };
      }

      // Priority 3: Checked Out
      if (isCheckedOut) {
        const outTime = attendance.check_out || attendance.checkOut;
        return {
          type: 'checked_out',
          label: 'Checked Out',
          // CHANGES
          avatarStatus: 'out_of_office',
          badgeBg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700',
          // CHANGES
          dotColor: 'bg-[#546782]',
          icon: Clock,
          subtext: outTime ? `Checked out at ${formatAttendanceTime(outTime)}` : 'Checked out for today',
        };
      }
    }

    // Priority 4: Fallback if no attendance record today: "Not Checked In"
    return {
      type: 'not_checked_in',
      label: 'Not Checked In',
      // CHANGES
      avatarStatus: 'out_of_office',
      badgeBg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700',
      // CHANGES
      dotColor: 'bg-[#546782]',
      icon: Clock,
      subtext: 'Not checked in today',
    };
  }, [attendance, employee, conversation]);

  const handleCopy = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  // Safe field getters to cleanly hide undefined / missing fields
  const cleanId = employee?.empId || employee?.employee_id || (employee?.id && !String(employee.id).startsWith('N/A') ? employee.id : null);
  const cleanName = employee?.name || conversation?.name || 'Employee';
  const cleanRole = employee?.jobTitle || employee?.role || null;
  const cleanDept = employee?.department || null;
  const cleanEmail = employee?.email && employee.email !== 'undefined' && employee.email.includes('@') ? employee.email : null;
  const cleanPhone =
    employee?.phone &&
    String(employee.phone) !== 'undefined' &&
    String(employee.phone) !== 'null' &&
    String(employee.phone).trim().length > 0
      ? String(employee.phone)
      : null;
  const cleanLocation =
    employee?.location &&
    String(employee.location) !== 'undefined' &&
    String(employee.location) !== 'null' &&
    String(employee.location).trim().length > 0
      ? String(employee.location)
      : null;
  const isOfficeLocation = cleanLocation ? cleanLocation.toLowerCase().includes('office') : false;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Contact Info"
      maxWidth="max-w-md"
    >
      {/* // CHANGES */}
      {/* Single scrollable content container managed smoothly by Modal body */}
      {/* // CHANGES */}
      <div className="space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center gap-2.5 text-rose-700 dark:text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="flex-1">{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="w-8 h-8 text-[#3155D9] dark:text-blue-400 animate-spin" />
              <p className="text-xs text-slate-400">Loading profile details...</p>
            </div>
          ) : (
            <>
              {/* Profile Card Header */}
              <div className="flex flex-col items-center text-center p-5 bg-gradient-to-b from-slate-50 to-white dark:from-slate-800/50 dark:to-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-2xs">
                {/* Avatar with dynamic work status dot */}
                <div className="relative mb-3">
                  {/* CHANGES */}
                  <Avatar
                    // CHANGES
                    src={employee?.avatar || conversation?.avatar}
                    // CHANGES
                    name={cleanName}
                    // CHANGES
                    size="2xl"
                    // CHANGES
                    status={workStatus.avatarStatus}
                  // CHANGES
                  />
                </div>

                {/* Name */}
                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 tracking-tight truncate max-w-full">
                  {cleanName}
                </h3>

                {/* Role / Job Title */}
                {cleanRole && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {cleanRole}
                  </p>
                )}

                {/* ID Badge & Status Chip Row */}
                <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                  {cleanId && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      <User className="w-3 h-3 text-slate-400" />
                      <span>{cleanId}</span>
                    </span>
                  )}

                  {/* // CHANGES */}
                  {/* Location badge with MapPin icon */}
                  {cleanLocation && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {/* // CHANGES */}
                      <MapPin className="w-3 h-3" />
                      {/* // CHANGES */}
                      <span>{isOfficeLocation ? 'Office' : cleanLocation}</span>
                    </span>
                  )}
                </div>

                {/* // CHANGES */}
                {/* Microsoft Teams Status Message (displayed only if active and not expired) */}
                {/* // CHANGES */}
                {statusMessage?.is_active && statusMessage?.status_message && (
                  // CHANGES
                  <div className="w-full mt-3.5 p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60 text-left animate-fade-in shadow-2xs">
                    {/* // CHANGES */}
                    <div className="flex items-start gap-2.5">
                      {/* // CHANGES */}
                      <MessageSquare className="w-4 h-4 text-[#3155D9] dark:text-blue-400 mt-0.5 shrink-0" />
                      {/* // CHANGES */}
                      <div className="min-w-0 flex-1">
                        {/* // CHANGES */}
                        <p className="text-xs text-slate-800 dark:text-slate-200 font-medium whitespace-pre-wrap break-words leading-relaxed">
                          {/* // CHANGES */}
                          "{statusMessage.status_message}"
                        {/* // CHANGES */}
                        </p>
                        {/* // CHANGES */}
                        {statusMessage.expires_at && formatStatusExpiry(statusMessage.expires_at) && (
                          // CHANGES
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                            {/* // CHANGES */}
                            {formatStatusExpiry(statusMessage.expires_at)}
                          {/* // CHANGES */}
                          </p>
                        )}
                      {/* // CHANGES */}
                      </div>
                    {/* // CHANGES */}
                    </div>
                  {/* // CHANGES */}
                  </div>
                )}
              </div>

              {/* Information Details List */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-medium uppercase tracking-wider text-slate-400 px-1">
                  Employee Details
                </h4>

                {/* Department */}
                {cleanDept && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#3155D9] dark:bg-[#1e2d5a] dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Building className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Department
                        </p>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                          {cleanDept}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Designation / Role */}
                {cleanRole && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center shrink-0">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Designation
                        </p>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                          {cleanRole}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Phone Number (only rendered if available) */}
                {cleanPhone && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Phone
                        </p>
                        <a
                          href={`tel:${cleanPhone}`}
                          className="text-xs font-semibold text-[#3155D9] hover:underline dark:text-blue-400 truncate block mt-0.5"
                          title={`Call ${cleanPhone}`}
                        >
                          {cleanPhone}
                        </a>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(cleanPhone, 'phone')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors shrink-0"
                      title="Copy phone number"
                    >
                      {copiedField === 'phone' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {/* Email Address */}
                {cleanEmail && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Email
                        </p>
                        <a
                          href={`mailto:${cleanEmail}`}
                          className="text-xs font-semibold text-[#3155D9] hover:underline dark:text-blue-400 truncate block mt-0.5"
                          title={`Send email to ${cleanEmail}`}
                        >
                          {cleanEmail}
                        </a>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(cleanEmail, 'email')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors shrink-0"
                      title="Copy email"
                    >
                      {copiedField === 'email' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {/* Office / Work Location (only rendered if available) */}
                {cleanLocation && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Office / Location
                        </p>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                          {cleanLocation}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
      {/* // CHANGES */}
      </div>
    </Modal>
  );
};

export default EmployeeChatProfile;

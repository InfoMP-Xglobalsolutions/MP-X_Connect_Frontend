import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Users,
  Building,
  Mail,
  AlertCircle,
  RefreshCw,
  UserPlus,
  Check,
  X,
  Loader2,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import messageService from '../../services/messageService';
import api from '../../services/api';
import realtimeMessageService from '../../services/realtimeMessageService';
import { getEmployeePresenceStatus } from '../../utils/employeeStatus';

export const AddGroupMemberModal = ({
  isOpen,
  onClose,
  groupId,
  groupName,
  existingMembers = [],
  onMembersAdded,
  currentUserId,
  attendanceList: propAttendanceList = [],
}) => {
  const [employees, setEmployees] = useState([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [attendanceList, setAttendanceList] = useState(propAttendanceList || []);
  const [onlineUsers, setOnlineUsers] = useState({});

  useEffect(() => {
    if (isOpen) {
      setSelectedMemberIds([]);
      setSearchQuery('');
      setSelectedDept('All');
      setError(null);
      setSubmitting(false);
      loadEmployees();
    }
  }, [isOpen]);

  const loadEmployees = async () => {
    setLoadingEmployees(true);
    setError(null);
    try {
      const data = await messageService.getRecipients();
      setEmployees(data);
    } catch (err) {
      console.error('Error loading employees for adding to group:', err);
      setError('Unable to load employee directory. Please try again.');
    } finally {
      setLoadingEmployees(false);
    }
  };

  // Sync attendance list from props when parent updates
  useEffect(() => {
    if (Array.isArray(propAttendanceList) && propAttendanceList.length > 0) {
      setAttendanceList(propAttendanceList);
    }
  }, [propAttendanceList]);

  // Fetch live attendance from the existing Employee module
  const fetchAttendance = useCallback(async () => {
    try {
      let data;
      try {
        data = await api.get('/api/employees/attendance/today');
      } catch {
        data = await api.get('/api/employees/attendance/');
      }
      const list = Array.isArray(data) ? data : (data?.data || []);
      setAttendanceList(list);
    } catch {
      // quiet fail
    }
  }, []);

  // Listen to live presence and attendance updates when modal is open
  useEffect(() => {
    if (!isOpen) return;

    fetchAttendance();

    const handleAttendanceUpdate = () => {
      fetchAttendance();
    };

    const handleUserPresence = (data) => {
      if (!data || !data.user_id) return;
      const uid = String(data.user_id).trim().toLowerCase();
      setOnlineUsers((prev) => ({
        ...prev,
        [uid]: data.status === 'online',
      }));
    };

    window.addEventListener('mpx_attendance_updated', handleAttendanceUpdate);
    realtimeMessageService.on('user_presence', handleUserPresence);
    const intervalTimer = setInterval(fetchAttendance, 15000);

    return () => {
      window.removeEventListener('mpx_attendance_updated', handleAttendanceUpdate);
      realtimeMessageService.off('user_presence', handleUserPresence);
      clearInterval(intervalTimer);
    };
  }, [isOpen, fetchAttendance]);

  const existingIdsSet = useMemo(() => {
    const set = new Set();
    existingMembers.forEach((m) => {
      const id = String(m?.id || m?.employee_id || m?.employeeId || m?.userId || m || '').toLowerCase();
      if (id) set.add(id);
    });
    return set;
  }, [existingMembers]);

  const departments = useMemo(() => {
    const set = new Set();
    employees.forEach((e) => {
      if (e.department && e.department.trim()) {
        set.add(e.department.trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const empId = String(emp.id || emp.employeeId || '').toLowerCase();
      const numId = emp.numericId ? String(emp.numericId).toLowerCase() : '';

      // Exclude employees who are already in the group
      if (existingIdsSet.has(empId) || (numId && existingIdsSet.has(numId))) {
        return false;
      }

      // Department filter
      if (selectedDept !== 'All' && emp.department !== selectedDept) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const nameMatch = emp.name?.toLowerCase().includes(query);
        const roleMatch = emp.role?.toLowerCase().includes(query);
        const deptMatch = emp.department?.toLowerCase().includes(query);
        const emailMatch = emp.email?.toLowerCase().includes(query);
        const idMatch = emp.employeeId?.toLowerCase().includes(query);
        return nameMatch || roleMatch || deptMatch || emailMatch || idMatch;
      }

      return true;
    });
  }, [employees, existingIdsSet, selectedDept, searchQuery]);

  const toggleMember = (empId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (selectedMemberIds.length === 0 || !groupId) return;

    setSubmitting(true);
    setError(null);
    try {
      await messageService.addGroupMembers(groupId, selectedMemberIds, currentUserId);
      if (onMembersAdded) {
        await onMembersAdded();
      }
      onClose();
    } catch (err) {
      console.error('Failed to add group members:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to add members to the group.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Members"
      size="md"
    >
      <div className="flex flex-col max-h-[75vh]">
        {/* Header subtitle */}
        <div className="px-1 pb-3 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
          Add colleagues to <span className="font-semibold text-slate-800 dark:text-slate-200">{groupName || 'this group'}</span>
        </div>

        {error && (
          <div className="mx-1 mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center gap-2.5 text-rose-700 dark:text-rose-400 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        {/* Selected chips bar */}
        {selectedMemberIds.length > 0 && (
          <div className="px-1 pt-3 pb-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-[#3155D9] dark:text-blue-400">
                Selected ({selectedMemberIds.length})
              </span>
              <button
                type="button"
                onClick={() => setSelectedMemberIds([])}
                className="text-[11px] text-slate-400 hover:text-rose-500 transition-colors"
              >
                Clear all
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto py-0.5">
              {selectedMemberIds.map((id) => {
                const emp = employees.find((e) => String(e.id) === String(id) || String(e.employeeId) === String(id));
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-300 border border-[#D6E4FF] dark:border-[#2b417c]"
                  >
                    <span className="truncate max-w-[120px] font-medium">{emp?.name || id}</span>
                    <button
                      type="button"
                      onClick={() => toggleMember(id)}
                      className="hover:text-rose-600 dark:hover:text-rose-400 rounded-full transition-colors ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Search & Filter Controls */}
        <div className="flex items-center gap-2 py-3 px-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, role, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]"
            />
          </div>

          {departments.length > 2 && (
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-2.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]"
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept === 'All' ? 'All Depts' : dept}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Employee List */}
        <div className="flex-1 overflow-y-auto px-1 space-y-1.5 min-h-[220px] max-h-[340px]">
          {loadingEmployees ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#3155D9] mb-2" />
              <p className="text-xs">Loading colleagues...</p>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {searchQuery.trim() ? 'No colleagues match your search' : 'All available colleagues are already in this group'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {searchQuery.trim() ? 'Try a different search term or clear filters.' : ''}
              </p>
            </div>
          ) : (
            filteredEmployees.map((emp) => {
              const empId = emp.id || emp.employeeId;
              const isSelected = selectedMemberIds.includes(empId);
              const cleanId = String(empId).trim().toLowerCase();
              const isOnlineLive = onlineUsers[cleanId] !== undefined ? onlineUsers[cleanId] : Boolean(emp.online);
              const presence = getEmployeePresenceStatus({
                employee: emp,
                attendanceList,
                currentUserId,
                isOnline: isOnlineLive,
              });

              return (
                <div
                  key={empId}
                  onClick={() => toggleMember(empId)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#3155D9] bg-[#EEF4FF]/70 dark:bg-[#1e2d5a]/40 shadow-xs'
                      : 'border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={emp.avatar} name={emp.name} size="sm" status={presence.avatarStatus} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {emp.name}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-medium shrink-0 ${
                            presence.isAway
                              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                              : presence.avatarStatus === 'online'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className={`w-1 h-1 rounded-full ${presence.dotColor}`} />
                          {presence.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {emp.role && <span className="truncate">{emp.role}</span>}
                        {emp.department && (
                          <>
                            <span>•</span>
                            <span className="truncate flex items-center gap-0.5">
                              <Building className="w-2.5 h-2.5" />
                              {emp.department}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#3155D9] border-[#3155D9] text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Actions */}
        <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 px-1">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selectedMemberIds.length === 0 || submitting}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#3155D9] hover:bg-[#2544B8] text-white shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add {selectedMemberIds.length > 0 ? `(${selectedMemberIds.length})` : 'Members'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default AddGroupMemberModal;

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
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import messageService from '../../services/messageService';
import api from '../../services/api';
import realtimeMessageService from '../../services/realtimeMessageService';
import { getEmployeePresenceStatus } from '../../utils/employeeStatus';

export const CreateGroupModal = ({
  isOpen,
  onClose,
  onCreateGroup,
  currentUserId,
  attendanceList: propAttendanceList = [],
}) => {
  const [groupName, setGroupName] = useState('');
  const [selectedGroupMemberIds, setSelectedGroupMemberIds] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [attendanceList, setAttendanceList] = useState(propAttendanceList || []);
  const [onlineUsers, setOnlineUsers] = useState({});

  useEffect(() => {
    if (isOpen) {
      setGroupName('');
      setSelectedGroupMemberIds([]);
      setSearchQuery('');
      setSelectedDept('All');
      setError(null);
      setCreatingGroup(false);
      loadEmployees();
    }
  }, [isOpen]);

  const loadEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await messageService.getRecipients();
      setEmployees(data);
    } catch (err) {
      console.error('Error loading employees for group creation:', err);
      setError('Unable to load employee directory. Please try again.');
    } finally {
      setLoading(false);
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
      // Exclude current user from group selection list (current user is added as creator automatically)
      if (currentUserId && String(emp.id).toLowerCase() === String(currentUserId).toLowerCase()) {
        return false;
      }
      if (currentUserId && String(emp.employeeId).toLowerCase() === String(currentUserId).toLowerCase()) {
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
  }, [employees, currentUserId, selectedDept, searchQuery]);

  const toggleGroupMember = (empId) => {
    setSelectedGroupMemberIds((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  const handleCreateGroupSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!groupName.trim()) {
      setError('Please provide a group name.');
      return;
    }
    if (selectedGroupMemberIds.length === 0) {
      setError('Please select at least one member for the group.');
      return;
    }

    try {
      setCreatingGroup(true);
      setError(null);
      if (onCreateGroup) {
        await onCreateGroup({
          name: groupName.trim(),
          memberIds: selectedGroupMemberIds,
        });
      }
      onClose();
    } catch (err) {
      console.error('Failed to create group:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to create group. Please try again.');
    } finally {
      setCreatingGroup(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Group"
      subtitle="Enter a group name and select team members to collaborate with"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleCreateGroupSubmit} className="flex flex-col h-full max-h-[72vh] space-y-4 p-1">
        {/* Error notification banner if any */}
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1 font-medium">{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Group Name Input */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Group Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. Project Alpha Team, Sales & Marketing..."
            className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]/20 focus:border-[#3155D9] transition-all text-[#172033] dark:text-slate-100 placeholder-slate-400"
            required
            autoFocus
          />

          {/* Selected Members Chips */}
          {selectedGroupMemberIds.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1.5 max-h-24 overflow-y-auto">
              {selectedGroupMemberIds.map((id) => {
                const emp = employees.find((e) => e.employeeId === id || String(e.id) === id);
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#EEF4FF] text-[#3155D9] dark:bg-[#1e293b] dark:text-[#D6E4FF] border border-[#D6E4FF] dark:border-[#2b417c]"
                  >
                    <span>{emp?.name || id}</span>
                    <button
                      type="button"
                      onClick={() => toggleGroupMember(id)}
                      className="text-[#3155D9]/70 hover:text-[#3155D9] transition-colors"
                      title="Remove member"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Search & Department Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, role, email, ID..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]/20 focus:border-[#3155D9] transition-all text-[#172033] dark:text-slate-200 placeholder-slate-400"
            />
          </div>

          {departments.length > 1 && (
            <div className="sm:w-44">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]/20 focus:border-[#3155D9] transition-all text-[#172033] dark:text-slate-200"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept === 'All' ? 'All Departments' : dept}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Directory Count Info */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <div className="flex items-center gap-1.5 font-medium">
            <Users className="w-3.5 h-3.5 text-[#3155D9]" />
            <span>
              {selectedGroupMemberIds.length} member{selectedGroupMemberIds.length === 1 ? '' : 's'} selected
            </span>
          </div>
          <button
            type="button"
            onClick={loadEmployees}
            disabled={loading}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            title="Refresh directory"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Employee List Container */}
        <div className="flex-1 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/60 min-h-[220px] max-h-[320px] bg-white dark:bg-slate-900/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-[#3155D9]" />
              <span className="text-xs">Loading registered employees...</span>
            </div>
          ) : error && employees.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-rose-500 gap-2 p-4 text-center">
              <AlertCircle className="w-8 h-8" />
              <p className="text-xs font-semibold">{error}</p>
              <button
                type="button"
                onClick={loadEmployees}
                className="mt-2 px-3 py-1 text-xs bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 font-medium transition-colors"
              >
                Retry
              </button>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-2 p-6 text-center">
              <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 stroke-1" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                No matching employees found
              </p>
              <p className="text-xs text-slate-400 max-w-xs">
                {searchQuery
                  ? `No registered employee matched "${searchQuery}".`
                  : 'No registered employees are available in this department.'}
              </p>
            </div>
          ) : (
            filteredEmployees.map((emp) => {
              const empId = emp.employeeId || emp.id;
              const isSelected = selectedGroupMemberIds.includes(empId);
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
                  key={emp.id}
                  onClick={() => toggleGroupMember(empId)}
                  className={`group flex items-center justify-between p-3 sm:p-3.5 hover:bg-[#F1F5FF] dark:hover:bg-slate-800/60 cursor-pointer transition-all duration-150 ${
                    isSelected ? 'bg-[#F1F5FF] dark:bg-[#1e2d5a]/40' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Selection Checkbox */}
                    <div
                      className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all shrink-0 ${
                        isSelected
                          ? 'bg-[#3155D9] border-[#3155D9] text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>

                    <Avatar
                      src={emp.avatar}
                      name={emp.name}
                      size="md"
                      status={presence.avatarStatus}
                      className="shrink-0"
                    />

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-xs sm:text-sm font-medium text-[#172033] dark:text-slate-100 group-hover:text-[#3155D9] dark:group-hover:text-blue-400 transition-colors truncate">
                          {emp.name}
                        </h4>
                        <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          {emp.employeeId}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                            presence.isAway
                              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                              : presence.avatarStatus === 'online'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${presence.dotColor}`} />
                          {presence.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                        <span>{emp.role}</span>
                        {emp.department && (
                          <>
                            <span className="inline-block w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <span className="flex items-center gap-1">
                              <Building className="w-3 h-3 text-slate-400" />
                              {emp.department}
                            </span>
                          </>
                        )}
                        {emp.email && (
                          <>
                            <span className="inline-block w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                            <span className="flex items-center gap-1 text-[11px] text-slate-400 truncate max-w-[180px]">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              {emp.email}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 ml-3">
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                        isSelected
                          ? 'text-[#3155D9] bg-[#EEF4FF] border border-[#D6E4FF] dark:bg-[#1e2d5a]/60 dark:text-blue-300'
                          : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer for Group Creation */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {selectedGroupMemberIds.length} member{selectedGroupMemberIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!groupName.trim() || selectedGroupMemberIds.length === 0 || creatingGroup}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#3155D9] hover:bg-[#2647C7] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl shadow-sm transition-all"
            >
              {creatingGroup ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UserPlus className="w-3.5 h-3.5" />
              )}
              <span>Create Group</span>
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default CreateGroupModal;

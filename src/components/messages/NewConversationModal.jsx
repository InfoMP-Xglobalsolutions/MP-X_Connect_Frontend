import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Users,
  Building,
  Mail,
  AlertCircle,
  RefreshCw,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import messageService from '../../services/messageService';
// CHANGES
import api from '../../services/api';
// CHANGES
import { getEmployeePresenceStatus } from '../../utils/employeeStatus';

export const NewConversationModal = ({
  isOpen,
  onClose,
  onSelectEmployee,
  currentUserId,
// CHANGES
  attendanceList: propAttendanceList = [],
}) => {
// CHANGES
  const [attendanceList, setAttendanceList] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');

  useEffect(() => {
    if (isOpen) {
      loadEmployees();
// CHANGES
      if (Array.isArray(propAttendanceList) && propAttendanceList.length > 0) {
// CHANGES
        setAttendanceList(propAttendanceList);
// CHANGES
      } else {
// CHANGES
        api
// CHANGES
          .get('/api/employees/attendance/today')
// CHANGES
          .then((res) => {
// CHANGES
            const list = Array.isArray(res) ? res : (res?.data || []);
// CHANGES
            setAttendanceList(list);
// CHANGES
          })
// CHANGES
          .catch(() => {});
// CHANGES
      }
      setSearchQuery('');
      setSelectedDept('All');
      setError(null);
    }
// CHANGES
  }, [isOpen, propAttendanceList]);

  const loadEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await messageService.getRecipients();
      setEmployees(data);
    } catch (err) {
      console.error('Error loading employees for conversation:', err);
      setError('Unable to load employee directory. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const departments = useMemo(() => {
    const set = new Set();
    employees.forEach((e) => {
      if (e.department && e.department.trim()) {
        set.add(e.department.trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [employees]);

  const sortedAndFilteredEmployees = useMemo(() => {
    const list = employees.filter((emp) => {
      // Exclude current user from direct choices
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
        return Boolean(nameMatch || roleMatch || deptMatch || emailMatch || idMatch);
      }

      return true;
    });

    const getEmployeeTimeOrId = (emp) => {
      const dateVal = emp.createdAt || emp.created_at;
      if (dateVal) {
        const normalized = typeof dateVal === 'string' && dateVal.includes(' ') && !dateVal.includes('T')
          ? dateVal.replace(' ', 'T')
          : dateVal;
        const time = new Date(normalized).getTime();
        if (!isNaN(time) && time > 0) return time;
      }
      if (emp.numericId !== undefined && emp.numericId !== null) {
        const num = Number(emp.numericId);
        if (!isNaN(num)) return num;
      }
      if (typeof emp.id === 'number') {
        return emp.id;
      }
      const parsedId = parseInt(String(emp.id || emp.employeeId || '').replace(/\D/g, ''), 10);
      return !isNaN(parsedId) ? parsedId : 0;
    };

    return [...list].sort((a, b) => {
      const diff = getEmployeeTimeOrId(b) - getEmployeeTimeOrId(a);
      if (diff !== 0) return diff;
      return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
    });
  }, [employees, currentUserId, selectedDept, searchQuery]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Start New Conversation"
      subtitle="Select a person from your organization to start messaging"
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col h-full max-h-[72vh] space-y-4 p-1">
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
              autoFocus
            />
          </div>

          {departments.length > 1 && (
            <div className="sm:w-44">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                aria-label="Filter by department"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]/20 focus:border-[#3155D9] transition-all text-[#172033] dark:text-slate-200 cursor-pointer"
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
        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 px-1">
          <div className="flex items-center gap-1.5 font-medium">
            <Users className="w-3.5 h-3.5 text-[#3155D9]" />
            <span>
              {employees?.length || 0} people available
            </span>
          </div>
        </div>

        {/* Employee List Container */}
        <div className="flex-1 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/60 min-h-[240px] max-h-[380px] bg-white dark:bg-slate-900/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-52 text-slate-400 gap-3">
              <RefreshCw className="w-6 h-6 animate-spin text-[#3155D9]" />
              <span className="text-xs">Loading registered employees...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-52 text-rose-500 gap-2 p-4 text-center">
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
          ) : sortedAndFilteredEmployees.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-52 text-slate-400 gap-2 p-6 text-center">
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
// CHANGES
            sortedAndFilteredEmployees.map((emp) => {
// CHANGES
              const presenceStatus = getEmployeePresenceStatus({
// CHANGES
                employee: emp,
// CHANGES
                attendanceList,
// CHANGES
                currentUserId,
// CHANGES
                isOnline: emp.online,
// CHANGES
              });
// CHANGES
              return (
                <div
                  key={emp.id}
                  onClick={() => {
                    onSelectEmployee(emp);
                    onClose();
                  }}
                  className="group flex items-center justify-between p-3 sm:p-3.5 hover:bg-[#F1F5FF] dark:hover:bg-slate-800/60 cursor-pointer transition-all duration-150"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* // CHANGES */}
                    <Avatar
                      // CHANGES
                      src={emp.avatar}
                      // CHANGES
                      name={emp.name}
                      // CHANGES
                      size="md"
                      // CHANGES
                      status={presenceStatus.avatarStatus}
                      // CHANGES
                      className="shrink-0"
                    // CHANGES
                    />

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs sm:text-sm font-medium text-[#172033] dark:text-slate-100 group-hover:text-[#3155D9] dark:group-hover:text-blue-400 transition-colors truncate">
                        {emp.name}
                      </h4>
                      <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {emp.employeeId}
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
              </div>
// CHANGES
            );
// CHANGES
          })
          )}
        </div>
      </div>
    </Modal>
  );
};

export default NewConversationModal;
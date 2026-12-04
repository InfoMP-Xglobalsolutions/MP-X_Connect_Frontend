import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Plus, Check, X, Calendar as CalendarIcon, ShieldCheck, Mail, Send, Filter, Search, CheckCircle2, AlertCircle } from 'lucide-react';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import EmptyState from '../../components/common/EmptyState';
import PageSkeleton from '../../components/common/PageSkeleton';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import api from '../../services/api';
import { setLeaves, addLeaveRequest, updateLeaveStatus } from '../../store/slices/employeeSlice';

export const LeaveManagement = () => {
  const dispatch = useDispatch();
  const leaves = useSelector((state) => state.employees.leaves);
  const reduxEmployees = useSelector((state) => state.employees.employees);
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || '').toUpperCase();
  const userJobRole = (user?.job_role || user?.title || '').toUpperCase();
  const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';

  const [staffList, setStaffList] = useState([]);

  useEffect(() => {
    const fetchStaffList = async () => {
      try {
        const data = await api.get('/api/employees/');
        if (Array.isArray(data)) {
          const list = data
            .map((emp) => ({
              id: emp.employee_id || emp.id,
              name: emp.full_name || emp.name || 'Staff Member',
              email: emp.corporate_email || emp.personal_email || emp.email || '',
              role: (emp.job_role || emp.role || 'EMPLOYEE').toUpperCase(),
            }));
          setStaffList(list);
        }
      } catch (err) {
        console.warn('Failed to load employee list for recipients:', err);
      }
    };
    fetchStaffList();

    const handleUpdate = () => fetchStaffList();
    window.addEventListener('mpx_leaves_updated', handleUpdate);
    return () => {
      window.removeEventListener('mpx_leaves_updated', handleUpdate);
    };
  }, []);

  const managersOnly = staffList.filter((s) => {
    const r = (s.role || '').toUpperCase();
    return r.includes('MANAGER') || r.includes('MGR');
  });
  const displayManagers = managersOnly.length > 0 ? managersOnly : staffList;

  const tlsOnly = staffList.filter((s) => {
    const r = (s.role || '').toUpperCase();
    return r.includes('TL') || r.includes('LEAD') || r.includes('TEAM LEAD');
  });
  const displayTLs = tlsOnly.length > 0 ? tlsOnly : staffList;

  const currentStaff = staffList.find(
    (s) =>
      (s.id && (user?.empId || user?.employee_id || user?.id) && s.id.toString().toLowerCase() === (user?.empId || user?.employee_id || user?.id).toString().toLowerCase()) ||
      (s.email && user?.email && s.email.toLowerCase() === user.email.toLowerCase()) ||
      (s.name && user?.name && s.name.toLowerCase() === user.name.toLowerCase())
  );
  const staffRole = (currentStaff?.role || '').toUpperCase();

  const isHR = userRole.includes('HR') || userJobRole.includes('HR') || staffRole.includes('HR');
  const isManager = userRole.includes('MANAGER') || userRole.includes('MGR') || userJobRole.includes('MANAGER') || staffRole.includes('MANAGER');
  const isTL = userRole.includes('TL') || userRole.includes('LEAD') || userJobRole.includes('TL') || userJobRole.includes('LEAD') || staffRole.includes('TL') || staffRole.includes('LEAD');

  // Approvers: Super Admin, Admin, HR, Manager, Team Lead (TL)
  const canApproveLeaves = isSuperAdmin || isHR || isManager || isTL;

  // Check if a leave request belongs to Manager, TL, or HR (routes directly to Admin)
  const isLeaveDirectToAdmin = (leaveItem) => {
    if (!leaveItem) return false;
    const applicantEmp = staffList.find(
      (s) =>
        (s.id && leaveItem.employeeId && s.id.toString().trim().toLowerCase() === leaveItem.employeeId.toString().trim().toLowerCase()) ||
        (s.name && leaveItem.employeeName && s.name.toString().trim().toLowerCase() === leaveItem.employeeName.toString().trim().toLowerCase())
    );
    const r = ((leaveItem.applicantRole || applicantEmp?.role || (currentStaff?.id === leaveItem.employeeId ? staffRole : '') || '')).toUpperCase();
    return (
      r.includes('MANAGER') ||
      r.includes('MGR') ||
      r.includes('TL') ||
      r.includes('LEAD') ||
      r.includes('TEAM LEAD') ||
      r.includes('HR') ||
      r === 'SUPER_ADMIN' ||
      r === 'ADMIN'
    );
  };

  const handleEmailAdmin = (leave) => {
    const defaultAdminEmail = leave?.superAdminEmail || import.meta.env.VITE_ADMIN_EMAIL || 'admin@mp-xglobal.com';
    const isDirectToAdmin = isLeaveDirectToAdmin(leave) || isManager || isTL || isHR;

    let recipients = defaultAdminEmail;

    if (!isDirectToAdmin) {
      // Regular employee: include Manager and TL if present
      const managerEmail = leave?.managerEmail || (displayManagers.length > 0 ? displayManagers[0].email : '');
      const tlEmail = leave?.tlEmail || (displayTLs.length > 0 ? displayTLs[0].email : '');

      const emailsList = [
        defaultAdminEmail,
        managerEmail,
        tlEmail,
      ].filter((e) => e && typeof e === 'string' && e.trim().length > 0);

      const uniqueEmails = [...new Set(emailsList.map((e) => e.trim()))];
      recipients = uniqueEmails.join(',');
    }

    const greeting = isDirectToAdmin ? 'Dear Admin,' : 'Dear Management Team,';
    const roleNotice = isDirectToAdmin ? `\n(Routed directly to Admin for approval)\n\n` : `\n\n`;

    const subject = encodeURIComponent(`Leave Request: ${leave.employeeName || 'Employee'} - ${leave.type}`);
    const body = encodeURIComponent(
      `${greeting}\n\nA leave request has been submitted with the following details:\n\n` +
      `• Employee Name: ${leave.employeeName}\n` +
      `• Employee ID: ${leave.employeeId}\n` +
      `• Leave Type: ${leave.type}\n` +
      `• Date Range: ${leave.startDate} to ${leave.endDate}\n` +
      `• Duration: ${leave.days} day(s)\n` +
      `• Reason: ${leave.reason || 'N/A'}\n` +
      `• Status: ${(leave.status || 'pending').toUpperCase()}\n` +
      roleNotice +
      `Please review this leave application.\n\n` +
      `Best regards,\n` +
      `${leave.employeeName}`
    );

    const safeOpenMailto = (url) => {
      try {
        const link = document.createElement('a');
        link.href = url;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          if (document.body.contains(link)) {
            document.body.removeChild(link);
          }
        }, 500);
      } catch (err) {
        console.warn('Mailto link click warning:', err);
      }
    };

    safeOpenMailto(`mailto:${recipients}?subject=${subject}&body=${body}`);
  };

  const getDisplayName = (userObj) => {
    if (!userObj) return 'Staff Member';
    if (userObj.name && !userObj.name.includes('@')) {
      return userObj.name;
    }
    if (userObj.email) {
      const prefix = userObj.email.split('@')[0];
      return prefix.toUpperCase();
    }
    return 'Staff Member';
  };

  const defaultStaffName = getDisplayName(user);
  const defaultStaffId = user?.empId || user?.employee_id || user?.id || 'MPX-EMP-001';

  const location = useLocation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const targetLeaveId = searchParams.get('leave_id') || searchParams.get('id') || location.state?.leaveId;
    if (targetLeaveId && leaves && leaves.length > 0) {
      const found = leaves.find(
        (l) => String(l.id) === String(targetLeaveId) ||
               String(l.employeeId || '').toLowerCase() === String(targetLeaveId).toLowerCase()
      );
      if (found) {
        setSelectedLeave(found);
      }
    }
  }, [leaves, location.search, location.state]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingLeave, setRejectingLeave] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');
  const [submissionSuccess, setSubmissionSuccess] = useState(null);
  const [formError, setFormError] = useState('');

  // Auto-dismiss in-page success popup after 6 seconds
  useEffect(() => {
    if (!submissionSuccess) return;
    const timer = setTimeout(() => {
      setSubmissionSuccess(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [submissionSuccess]);

  // Handle escape key to dismiss in-page success popup
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && submissionSuccess) {
        setSubmissionSuccess(null);
      }
    };
    if (submissionSuccess) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [submissionSuccess]);
  
  // Current logged in user identifiers
  const currentUserId = (user?.id || user?.employee_id || user?.empId || '').toString().toLowerCase();
  const currentUserName = (user?.name || '').toLowerCase();
  const currentUserEmail = (user?.email || '').toLowerCase();

  // Filter leaves that belong specifically to the current employee
  const myLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      const leaveEmpId = (leave.employeeId || '').toString().toLowerCase();
      const leaveEmpName = (leave.employeeName || '').toLowerCase();
      const leaveEmpEmail = (leave.employeeEmail || '').toLowerCase();

      return (
        (currentUserId && leaveEmpId === currentUserId) ||
        (currentUserEmail && leaveEmpEmail === currentUserEmail) ||
        (currentUserName && leaveEmpName === currentUserName) ||
        (currentUserName && leaveEmpName && leaveEmpName.includes(currentUserName)) ||
        (currentUserEmail && leaveEmpName && currentUserEmail.includes(leaveEmpName))
      );
    });
  }, [leaves, currentUserId, currentUserName, currentUserEmail]);

  // Dynamic per-employee leave balance tracking (Casual: 12, Earned: 6, Sick: 6)
  const TOTAL_LEAVE_ALLOWANCES = {
    casual: 12,
    earned: 6,
    sick: 6,
  };

  const [backendBalances, setBackendBalances] = useState(null);

  const fetchLeaveBalances = useCallback(async () => {
    const targetId = currentUserId || defaultStaffId;
    if (!targetId) return;
    try {
      const res = await api.get(`/api/employees/leave/balances/${encodeURIComponent(targetId)}`);
      if (res && res.balances) {
        setBackendBalances(res.balances);
      }
    } catch (e) {
      // Fallback gracefully
    }
  }, [currentUserId, defaultStaffId]);

  useEffect(() => {
    fetchLeaveBalances();
  }, [fetchLeaveBalances, leaves]);

  const leaveBalances = useMemo(() => {
    if (backendBalances) return backendBalances;

    const approvedLeaves = myLeaves.filter(
      (l) => (l.status || '').toLowerCase() === 'approved'
    );

    const usedCasual = approvedLeaves
      .filter((l) => (l.type || '').toLowerCase().includes('casual'))
      .reduce((sum, l) => sum + (Number(l.days) || 1), 0);

    const usedEarned = approvedLeaves
      .filter((l) => (l.type || '').toLowerCase().includes('earned'))
      .reduce((sum, l) => sum + (Number(l.days) || 1), 0);

    const usedSick = approvedLeaves
      .filter((l) => (l.type || '').toLowerCase().includes('sick'))
      .reduce((sum, l) => sum + (Number(l.days) || 1), 0);

    return {
      casual: Math.max(0, TOTAL_LEAVE_ALLOWANCES.casual - usedCasual),
      earned: Math.max(0, TOTAL_LEAVE_ALLOWANCES.earned - usedEarned),
      sick: Math.max(0, TOTAL_LEAVE_ALLOWANCES.sick - usedSick),
    };
  }, [backendBalances, myLeaves]);

  const [formData, setFormData] = useState({
    employeeName: defaultStaffName,
    employeeId: defaultStaffId,
    type: 'Casual Leave',
    startDate: '',
    endDate: '',
    days: 1,
    reason: '',
    managerEmail: '',
    tlEmail: '',
    superAdminEmail: '',
  });

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        employeeName: defaultStaffName,
        employeeId: defaultStaffId,
      }));
    }
  }, [user]);

  const loadLeaves = async () => {
    try {
      setLoading(true);

      // Sync with backend API as source of truth
      try {
        const data = await api.get('/api/employees/leave/');
        if (Array.isArray(data)) {
          const apiLeaves = data.map((item) => ({
            id: item.id,
            employeeId: item.employee_id || item.employeeId || 'MPX-EMP-001',
            employeeName: item.employee_name || item.employeeName || 'Staff Member',
            employeeEmail: item.employee_email || item.employeeEmail || '',
            managerEmail: item.manager_email || item.managerEmail || '',
            tlEmail: item.tl_email || item.tlEmail || '',
            superAdminEmail: item.super_admin_email || item.superAdminEmail || '',
            type: item.leave_type || item.type || 'Annual Leave',
            startDate: item.start_date || item.startDate || '',
            endDate: item.end_date || item.endDate || '',
            days: item.duration || item.days || 1,
            reason: item.reason || '',
            status: (item.status || 'Pending').toLowerCase(),
          }));

          dispatch(setLeaves(apiLeaves));
          try {
            localStorage.setItem('mpx_employee_leaves', JSON.stringify(apiLeaves));
          } catch (e) { }
          return;
        }
      } catch (apiErr) {
        console.warn('Backend API leave fetch error, using local storage fallback:', apiErr);
      }

      // Offline fallback only when API call fails
      try {
        const savedLocal = localStorage.getItem('mpx_employee_leaves');
        if (savedLocal) {
          const parsed = JSON.parse(savedLocal);
          if (Array.isArray(parsed)) {
            dispatch(setLeaves(parsed));
          }
        }
      } catch (err) {
        console.warn('LocalStorage load error:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
    const handleUpdate = () => loadLeaves();
    window.addEventListener('mpx_leaves_updated', handleUpdate);
    // Clean up any legacy shared balance key that caused cross-employee balance contamination
    try {
      localStorage.removeItem('mpx_leave_balances');
    } catch (e) { }
    return () => {
      window.removeEventListener('mpx_leaves_updated', handleUpdate);
    };
  }, []);

  const calculateDays = (start, end) => {
    if (!start || !end) return 1;
    const d1 = new Date(start);
    const d2 = new Date(end);
    if (d2 < d1) return 1;
    const diffTime = d2.getTime() - d1.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays > 0 ? diffDays : 1;
  };

  const handleDateChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      const start = field === 'startDate' ? value : next.startDate;
      const end = field === 'endDate' ? value : next.endDate;
      if (start && end) {
        next.days = calculateDays(start, end);
      }
      return next;
    });
  };

  const selectedApplicant = staffList.find(
    (s) =>
      (s.id && formData.employeeId && s.id.toString().toLowerCase() === formData.employeeId.toString().toLowerCase()) ||
      (s.name && formData.employeeName && s.name.toLowerCase() === formData.employeeName.toLowerCase())
  );
  const applicantRole = (selectedApplicant?.role || staffRole || userRole || userJobRole || '').toUpperCase();
  const applicantIsDirectToAdmin =
    isManager ||
    isTL ||
    isHR ||
    isSuperAdmin ||
    applicantRole.includes('MANAGER') ||
    applicantRole.includes('MGR') ||
    applicantRole.includes('TL') ||
    applicantRole.includes('LEAD') ||
    applicantRole.includes('TEAM LEAD') ||
    applicantRole.includes('HR');

  const applicantRoleName = applicantRole.includes('MANAGER') || applicantRole.includes('MGR')
    ? 'Manager'
    : (applicantRole.includes('TL') || applicantRole.includes('LEAD'))
      ? 'Team Lead (TL)'
      : applicantRole.includes('HR')
        ? 'HR'
        : isSuperAdmin
          ? 'Super Admin'
          : 'Staff Member';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.startDate || !formData.endDate) {
      setFormError('Please select both start date and end date.');
      return;
    }

    if (new Date(formData.endDate) < new Date(formData.startDate)) {
      setFormError('End date cannot be earlier than start date.');
      return;
    }

    const duration = calculateDays(formData.startDate, formData.endDate);
    
    // Check if user has sufficient leave balance (for leave types tracked with quotas)
    const leaveTypeKey = formData.type.toLowerCase().replace(' leave', '').trim();
    const currentBalance = leaveBalances[leaveTypeKey];
    
    if (currentBalance !== undefined && currentBalance < duration) {
      setFormError(`Insufficient ${formData.type} balance. You have ${currentBalance} day(s) remaining but requested ${duration} day(s).`);
      return;
    }

    const isDirectToAdmin = applicantIsDirectToAdmin;
    const adminEmail = import.meta.env.VITE_ADMIN_EMAIL || 'admin@mp-xglobal.com';

    const newLeaveObj = {
      id: Date.now(),
      employeeId: formData.employeeId || defaultStaffId,
      employeeName: formData.employeeName || defaultStaffName,
      employeeEmail: user?.email || '',
      type: formData.type,
      startDate: formData.startDate,
      endDate: formData.endDate,
      days: duration,
      reason: formData.reason,
      status: 'pending',
      applicantRole: applicantRole,
      managerEmail: isDirectToAdmin ? '' : formData.managerEmail,
      tlEmail: isDirectToAdmin ? '' : formData.tlEmail,
      superAdminEmail: adminEmail,
    };

    const newLeavePayload = {
      employee_id: newLeaveObj.employeeId,
      employee_name: newLeaveObj.employeeName,
      employee_email: newLeaveObj.employeeEmail,
      manager_email: isDirectToAdmin ? null : (formData.managerEmail || null),
      tl_email: isDirectToAdmin ? null : (formData.tlEmail || null),
      super_admin_email: adminEmail,
      leave_type: newLeaveObj.type,
      start_date: newLeaveObj.startDate,
      end_date: newLeaveObj.endDate,
      duration: duration,
      reason: newLeaveObj.reason,
    };

    setIsSubmitting(true);

    try {
      try {
        const response = await api.post('/api/employees/leave/', newLeavePayload);
        const createdLeave = response?.leave_request;
        if (createdLeave) {
          newLeaveObj.id = createdLeave.id;
          newLeaveObj.status = (createdLeave.status || 'pending').toLowerCase();
        }
      } catch (error) {
        console.warn('API leave creation warning, saving locally:', error);
      }

      dispatch(addLeaveRequest(newLeaveObj));

      // Save updated list to localStorage
      try {
        const currentLocal = JSON.parse(localStorage.getItem('mpx_employee_leaves') || '[]');
        const updatedLocal = [newLeaveObj, ...currentLocal.filter((l) => l.id !== newLeaveObj.id)];
        localStorage.setItem('mpx_employee_leaves', JSON.stringify(updatedLocal));
        window.dispatchEvent(new Event('mpx_leaves_updated'));
      } catch (err) {
        console.warn('LocalStorage save error:', err);
      }

      // Automatically trigger mailto link so user can send email to Manager, Super Admin, & TL
      try {
        handleEmailAdmin(newLeaveObj);
      } catch (mailErr) {
        console.warn('Mailto error:', mailErr);
      }

      const submittedLeaveData = {
        employeeName: formData.employeeName || defaultStaffName,
        employeeId: formData.employeeId || defaultStaffId,
        type: formData.type,
        startDate: formData.startDate,
        endDate: formData.endDate,
        days: duration,
        reason: formData.reason,
      };

      setFormData({
        employeeName: defaultStaffName,
        employeeId: defaultStaffId,
        type: 'Casual Leave',
        startDate: '',
        endDate: '',
        days: 1,
        reason: '',
        managerEmail: '',
        tlEmail: '',
        superAdminEmail: import.meta.env.VITE_ADMIN_EMAIL || '',
      });
      setFormError('');
      setIsModalOpen(false);
      setSubmissionSuccess(submittedLeaveData);
    } catch (err) {
      console.error('Leave submission error:', err);
      setFormError('Failed to submit leave request: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Robustly resolve applicant employee email from multiple sources
  const resolveApplicantEmail = (leaveRequest) => {
    if (!leaveRequest) return '';

    // Direct email on leave object if valid and not a placeholder/admin
    const direct = (leaveRequest.employeeEmail || leaveRequest.employee_email || leaveRequest.email || '').trim();
    if (direct && direct.includes('@') && !direct.toLowerCase().includes('admin@')) {
      return direct;
    }

    const reqName = (leaveRequest.employeeName || leaveRequest.employee_name || '').trim().toLowerCase();
    const reqId = (leaveRequest.employeeId || leaveRequest.employee_id || '').trim().toLowerCase();

    // Pool all known employees from API staffList + Redux employees state
    const allKnown = [
      ...staffList,
      ...(reduxEmployees || []).map((e) => ({
        id: e.employee_id || e.empId || e.id,
        name: e.full_name || e.name,
        email: e.corporate_email || e.personal_email || e.email,
        role: e.job_role || e.role,
      })),
    ].filter((e) => e && e.email && typeof e.email === 'string' && e.email.includes('@'));

    // 1. Match by employee ID
    if (reqId) {
      const match = allKnown.find(
        (s) => s.id && s.id.toString().trim().toLowerCase() === reqId
      );
      if (match?.email) return match.email.trim();
    }

    // 2. Match by exact employee Name
    if (reqName) {
      const match = allKnown.find(
        (s) => s.name && s.name.toString().trim().toLowerCase() === reqName
      );
      if (match?.email) return match.email.trim();

      // 3. Match by partial employee Name (e.g. 'vignesh' in 'vigneshwaran' or 'vignesh' in 'vignesh b')
      const partialMatch = allKnown.find((s) => {
        if (!s.name) return false;
        const sName = s.name.toString().trim().toLowerCase();
        return sName.includes(reqName) || reqName.includes(sName);
      });
      if (partialMatch?.email) return partialMatch.email.trim();

      // 4. Match employee name within their email address (e.g. 'vignesh' in 'vigneshwaran.b@...')
      const emailMatch = allKnown.find(
        (s) => s.email && s.email.toLowerCase().includes(reqName)
      );
      if (emailMatch?.email) return emailMatch.email.trim();

      // 5. Look in other leave records for an existing valid email for this employee
      const matchInLeaves = leaves.find((l) => {
        const lName = (l.employeeName || l.employee_name || '').trim().toLowerCase();
        const lId = (l.employeeId || l.employee_id || '').trim().toLowerCase();
        const lEmail = (l.employeeEmail || l.employee_email || l.email || '').trim();
        return (
          lEmail &&
          lEmail.includes('@') &&
          !lEmail.toLowerCase().includes('admin@') &&
          ((reqId && lId === reqId) || (reqName && (lName === reqName || lName.includes(reqName) || reqName.includes(lName))))
        );
      });
      if (matchInLeaves) {
        const found = (matchInLeaves.employeeEmail || matchInLeaves.employee_email || matchInLeaves.email || '').trim();
        if (found) return found;
      }
    }

    // Direct fallback if it existed
    if (direct && direct.includes('@')) {
      return direct;
    }

    return '';
  };

  const sendReturnEmailToEmployee = (leaveRequest, status, rejectionReasonText = '') => {
    if (!leaveRequest) return;

    // 1. Resolve employee email (the applicant who applied for leave)
    let targetEmail = resolveApplicantEmail(leaveRequest);

    // 2. Resolve Admin email
    const adminEmail = leaveRequest.superAdminEmail || import.meta.env.VITE_ADMIN_EMAIL || 'admin@mp-xglobal.com';

    // 3. For Manager/TL/HR: return notification goes to the applicant and Admin!
    // For regular employees: can also include their manager and TL if configured.
    const isDirectToAdmin = isLeaveDirectToAdmin(leaveRequest);
    const isApproved = status.toLowerCase() === 'approved';
    const isAdminApproval = (isSuperAdmin || userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && isApproved;

    // Stakeholders list for CC (Manager, TL, Admin)
    const ccList = [];

    // Exclude admin email when admin approves the request
    if (!isAdminApproval && adminEmail) {
      ccList.push(adminEmail);
    }

    if (!isDirectToAdmin) {
      let managerEmail = leaveRequest.managerEmail;
      if (!managerEmail && displayManagers.length > 0) {
        managerEmail = displayManagers[0].email;
      }
      let tlEmail = leaveRequest.tlEmail;
      if (!tlEmail && displayTLs.length > 0) {
        tlEmail = displayTLs[0].email;
      }
      if (managerEmail) ccList.push(managerEmail);
      if (tlEmail) ccList.push(tlEmail);
    }

    const currentEmail = (user?.email || '').trim().toLowerCase();
    const adminEmailLower = (adminEmail || '').trim().toLowerCase();
    const targetEmailLower = (targetEmail || '').trim().toLowerCase();

    // Clean and deduplicate CC emails (exclude applicant, sender, and admin if admin approved)
    const uniqueCcEmails = [...new Set(
      ccList
        .filter((e) => e && typeof e === 'string' && e.trim().length > 0)
        .map((e) => e.trim())
        .filter((e) => {
          const lower = e.toLowerCase();
          // Never include the applicant in CC (they are exclusively in To:)
          if (targetEmailLower && lower === targetEmailLower) return false;
          // Never include the current approver's own email (they are the sender)
          if (currentEmail && lower === currentEmail) return false;
          // If admin approved, do not add admin email to recipients
          if (isAdminApproval && (lower === adminEmailLower || lower.startsWith('admin@'))) return false;
          return true;
        })
    )];

    // The applicant who applied for leave MUST be in "To:"
    // If targetEmail is still empty, fallback to first available stakeholder so To: is never blank
    const toRecipient = targetEmail || (uniqueCcEmails.length > 0 ? uniqueCcEmails[0] : adminEmail);
    const finalCcEmails = uniqueCcEmails.filter((e) => e.toLowerCase() !== toRecipient.toLowerCase());
    const ccParam = finalCcEmails.length > 0 ? `&cc=${finalCcEmails.join(',')}` : '';

    const statusText = status.toUpperCase();
    const reasonLine = (status === 'rejected' && rejectionReasonText)
      ? `• Reason for Rejection: ${rejectionReasonText}\n`
      : '';

    const subject = encodeURIComponent(`Leave Request ${statusText}: ${leaveRequest.employeeName || 'Employee'} - ${leaveRequest.type}`);
    const body = encodeURIComponent(
      `Dear ${leaveRequest.employeeName || 'Team Member'},\n\n` +
      `Your leave request has been ${statusText}.\n\n` +
      `• Employee Name: ${leaveRequest.employeeName}\n` +
      `• Employee ID: ${leaveRequest.employeeId}\n` +
      `• Leave Type: ${leaveRequest.type}\n` +
      `• Date Range: ${leaveRequest.startDate} to ${leaveRequest.endDate}\n` +
      `• Duration: ${leaveRequest.days} day(s)\n` +
      `• Decision: ${statusText}\n` +
      reasonLine +
      `\n` +
      `Best regards,\n` +
      `Management Team`
    );

    // CRITICAL: toRecipient and cc emails must NOT have '@' encoded to '%40',
    // as email clients (Outlook, Windows Mail) require literal '@' in recipient addresses.
    const mailtoUrl = `mailto:${toRecipient || recipients}?subject=${subject}${ccParam || ''}&body=${body}`;

    try {
      const link = document.createElement('a');
      link.href = mailtoUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        try {
          document.body.removeChild(link);
        } catch (e) {}
      }, 500);
    } catch (err) {
      window.location.href = mailtoUrl;
    }
  };

  const handleStatusUpdate = async (targetLeaveOrId, newStatus, rejectionReasonText = '') => {
    const backendStatus = newStatus === 'approved' ? 'Approved' : 'Rejected';
    
    // Resolve leave object reliably whether passed as object or id
    const leaveId = typeof targetLeaveOrId === 'object' && targetLeaveOrId ? targetLeaveOrId.id : targetLeaveOrId;
    const leaveRequest = (typeof targetLeaveOrId === 'object' && targetLeaveOrId)
      ? targetLeaveOrId
      : leaves.find((l) => String(l.id) === String(leaveId)) || null;

    // 1. Immediately trigger the email client synchronously so browser doesn't block mailto navigation
    if (leaveRequest) {
      sendReturnEmailToEmployee(leaveRequest, newStatus, rejectionReasonText);
    }

    const reviewerRole = userRole || userJobRole || (isSuperAdmin ? 'ADMIN' : isHR ? 'HR' : isManager ? 'MANAGER' : isTL ? 'TL' : 'MANAGEMENT');
    const reviewerName = user?.name || user?.username || 'Administrator';
    
    try {
      await api.put(`/api/employees/leave/${leaveId}/status`, { 
        status: backendStatus,
        reviewer_role: reviewerRole,
        reviewer_name: reviewerName,
        rejection_reason: rejectionReasonText || null
      });
    } catch (error) {
      console.warn('API status update error:', error);
    }
    
    dispatch(updateLeaveStatus({ id: leaveId, status: newStatus, rejectionReason: rejectionReasonText }));

    // Sync status change to localStorage
    try {
      const currentLocal = JSON.parse(localStorage.getItem('mpx_employee_leaves') || '[]');
      const updatedLocal = currentLocal.map((l) =>
        String(l.id) === String(leaveId) ? { ...l, status: newStatus, rejectionReason: rejectionReasonText } : l
      );
      localStorage.setItem('mpx_employee_leaves', JSON.stringify(updatedLocal));
      window.dispatchEvent(new Event('mpx_leaves_updated'));
    } catch (err) { }
  };

  const initiateReject = (leave) => {
    setRejectingLeave(leave);
    setRejectionReason('');
    setRejectionError('');
  };

  const handleConfirmReject = async (e) => {
    e?.preventDefault();
    if (!rejectionReason.trim()) {
      setRejectionError('Please provide a reason for rejecting this leave request.');
      return;
    }

    if (!rejectingLeave) return;

    const leaveToReject = rejectingLeave;
    const reasonText = rejectionReason.trim();

    setRejectingLeave(null);
    setRejectionReason('');
    setRejectionError('');

    await handleStatusUpdate(leaveToReject, 'rejected', reasonText);
  };

  // Approvers (Admin, HR, Manager, TL) see ALL employee requests list.
  // Regular employees ONLY see their own applied leave requests.
  const baseLeaves = canApproveLeaves ? leaves : myLeaves;

  // Available months dynamically extracted from leave requests list
  const availableMonths = useMemo(() => {
    const monthMap = new Map();

    baseLeaves.forEach((leave) => {
      const dates = [leave.startDate, leave.endDate].filter(Boolean);
      dates.forEach((d) => {
        if (d && d.length >= 7) {
          const ym = d.slice(0, 7);
          monthMap.set(ym, (monthMap.get(ym) || 0) + 1);
        }
      });
    });

    // Ensure current month is present
    const currentYm = new Date().toISOString().slice(0, 7);
    if (!monthMap.has(currentYm)) {
      monthMap.set(currentYm, 0);
    }

    const sortedYms = Array.from(monthMap.keys()).sort((a, b) => b.localeCompare(a));

    return sortedYms.map((ym) => {
      const parts = ym.split('-');
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const dateObj = new Date(year, month - 1, 1);
      const label = dateObj.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      return {
        value: ym,
        label: isNaN(dateObj.getTime()) ? ym : label,
      };
    });
  }, [baseLeaves]);

  // Real-time status counts (scoped to current month filter if active)
  const statusCounts = useMemo(() => {
    const monthScopedLeaves = baseLeaves.filter((leave) => {
      return (
        monthFilter === 'all' ||
        (leave.startDate && leave.startDate.startsWith(monthFilter)) ||
        (leave.endDate && leave.endDate.startsWith(monthFilter))
      );
    });

    return {
      all: monthScopedLeaves.length,
      pending: monthScopedLeaves.filter((l) => (l.status || '').toLowerCase() === 'pending').length,
      approved: monthScopedLeaves.filter((l) => (l.status || '').toLowerCase() === 'approved').length,
      rejected: monthScopedLeaves.filter((l) => (l.status || '').toLowerCase() === 'rejected').length,
    };
  }, [baseLeaves, monthFilter]);

  // Filtered & sorted leaves
  const displayedLeaves = useMemo(() => {
    const validStaffIds = new Set(staffList.map((s) => String(s.id || '').trim().toLowerCase()).filter(Boolean));
    const validStaffNames = new Set(staffList.map((s) => String(s.name || '').trim().toLowerCase()).filter(Boolean));

    const filtered = baseLeaves.filter((leave) => {
      // If staffList is loaded, only show leaves for existing employees
      if (staffList.length > 0) {
        const lId = String(leave.employeeId || '').trim().toLowerCase();
        const lName = String(leave.employeeName || '').trim().toLowerCase();
        const matchesStaff = (lId && validStaffIds.has(lId)) || (lName && validStaffNames.has(lName));
        if (!matchesStaff) return false;
      }

      const leaveStatus = (leave.status || '').toLowerCase();
      const statusMatch =
        statusFilter === 'all' || leaveStatus === statusFilter.toLowerCase();

      const monthMatch =
        monthFilter === 'all' ||
        (leave.startDate && leave.startDate.startsWith(monthFilter)) ||
        (leave.endDate && leave.endDate.startsWith(monthFilter));

      const query = searchQuery.trim().toLowerCase();
      const searchMatch =
        !query ||
        (leave.employeeName || '').toLowerCase().includes(query) ||
        (leave.employeeId || '').toLowerCase().includes(query) ||
        (leave.type || '').toLowerCase().includes(query) ||
        (leave.reason || '').toLowerCase().includes(query);

      return statusMatch && monthMatch && searchMatch;
    });

    // Sort order:
    // 1. Pending requests first so managers see what requires action first
    // 2. Then newest date first
    return [...filtered].sort((a, b) => {
      const aIsPending = (a.status || '').toLowerCase() === 'pending';
      const bIsPending = (b.status || '').toLowerCase() === 'pending';
      if (aIsPending && !bIsPending) return -1;
      if (!aIsPending && bIsPending) return 1;

      const dateA = new Date(a.startDate || 0).getTime();
      const dateB = new Date(b.startDate || 0).getTime();
      return dateB - dateA;
    });
  }, [baseLeaves, statusFilter, monthFilter, searchQuery, staffList]);

  const {
    currentPage: leaveCurrentPage,
    totalPages: leaveTotalPages,
    totalItems: leaveTotalItems,
    pageSize: leavePageSize,
    paginatedData: paginatedLeaves,
    goToPage: goToLeavePage,
  } = usePagination(displayedLeaves, 10);

  if (loading && leaves.length === 0) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Leave & Time-Off Management
            </h1>
            {canApproveLeaves ? (
              <Badge variant="primary" size="sm" icon={ShieldCheck}>
                {isSuperAdmin ? 'Super Admin' : `${isHR ? 'HR' : isManager ? 'Manager' : isTL ? 'Team Lead' : 'Management'} Approval View`}
              </Badge>
            ) : (
              <Badge variant="neutral" size="sm">
                Personal Leave Dashboard
              </Badge>
            )}
          </div>
        </div>
        {!isSuperAdmin && (
          <Button variant="primary" size="sm" icon={Plus} onClick={() => { setFormError(''); setIsModalOpen(true); }}>
            Apply for Leave
          </Button>
        )}
      </div>

      {/* Leave Balance Display */}
      {!isSuperAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/30 dark:to-emerald-900/30 border border-emerald-200/60 dark:border-emerald-800/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Casual Leave</p>
                <p className="text-2xl font-black text-emerald-900 dark:text-emerald-100 mt-1">{leaveBalances.casual} <span className="text-sm font-normal text-emerald-600">/ 12</span></p>
              </div>
              <div className="h-12 w-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <CalendarIcon className="h-6 w-6 text-emerald-600" />
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/30 dark:to-blue-900/30 border border-blue-200/60 dark:border-blue-800/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-blue-700 dark:text-blue-400">Earned Leave</p>
                <p className="text-2xl font-black text-blue-900 dark:text-blue-100 mt-1">{leaveBalances.earned} <span className="text-sm font-normal text-blue-600">/ 6</span></p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-500/20 flex items-center justify-center">
                <CalendarIcon className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/30 dark:to-amber-900/30 border border-amber-200/60 dark:border-amber-800/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">Sick Leave</p>
                <p className="text-2xl font-black text-amber-900 dark:text-amber-100 mt-1">{leaveBalances.sick} <span className="text-sm font-normal text-amber-600">/ 6</span></p>
              </div>
              <div className="h-12 w-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                <CalendarIcon className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table Filter Controls */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Filter Pill Tabs */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {[
              { id: 'all', label: 'All', count: statusCounts.all },
              { id: 'pending', label: 'Pending', count: statusCounts.pending, dotClass: 'bg-amber-500' },
              { id: 'approved', label: 'Approved', count: statusCounts.approved, dotClass: 'bg-emerald-500' },
              { id: 'rejected', label: 'Rejected', count: statusCounts.rejected, dotClass: 'bg-rose-500' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${tab.dotClass}`} />}
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    statusFilter === tab.id
                      ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400'
                      : 'bg-slate-200/70 dark:bg-slate-700/70 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Month Filter Dropdown */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex items-center">
              <CalendarIcon className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer shadow-xs transition-colors"
                aria-label="Filter leave requests by month"
              >
                <option value="all">All Months</option>
                {availableMonths.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            {monthFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setMonthFilter('all')}
                className="text-[11px] font-semibold text-primary-600 dark:text-primary-400 hover:underline px-1 cursor-pointer"
                title="Clear month filter"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Search Bar & Reset Filters */}
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search employee, ID, reason..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 shadow-xs transition-all"
            />
          </div>
          {(statusFilter !== 'all' || monthFilter !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setMonthFilter('all');
                setSearchQuery('');
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors whitespace-nowrap shadow-xs cursor-pointer"
              title="Reset all filters"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {displayedLeaves.length > 0 ? (
        <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Staff Member</th>
                <th className="py-3.5 px-4">Leave Type</th>
                <th className="py-3.5 px-4">Date Range</th>
                <th className="py-3.5 px-4">Duration</th>
                <th className="py-3.5 px-4">Reason</th>
                <th className="py-3.5 px-4">Status</th>
                {!canApproveLeaves && <th className="py-3.5 px-4 text-center">Email Admin</th>}
                {canApproveLeaves && <th className="py-3.5 px-4 text-right">Approval Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {paginatedLeaves.map((leave) => (
                <tr 
                  key={leave.id} 
                  onClick={() => setSelectedLeave(leave)}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  title="Click to view full leave details"
                >
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                    {leave.employeeName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                    {leave.type}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    {leave.startDate} → {leave.endDate}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-200">
                    {leave.days} {leave.days === 1 ? 'day' : 'days'}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                    {leave.reason || 'N/A'}
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge
                      variant={
                        leave.status === 'approved'
                          ? 'success'
                          : leave.status === 'rejected'
                            ? 'danger'
                            : 'warning'
                      }
                      size="sm"
                      dot
                    >
                      {leave.status}
                    </Badge>
                  </td>
                  {!canApproveLeaves && (
                    <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleEmailAdmin(leave)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 font-medium text-xs transition-colors shadow-xs"
                        title="Send email to admin via email client"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email Admin</span>
                      </button>
                    </td>
                  )}
                  {canApproveLeaves && (
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      {leave.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleStatusUpdate(leave, 'approved')}
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 transition-colors"
                            title="Approve Request"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => initiateReject(leave)}
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 transition-colors"
                            title="Reject Request"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 capitalize">{leave.status}</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            currentPage={leaveCurrentPage}
            totalPages={leaveTotalPages}
            totalItems={leaveTotalItems}
            pageSize={leavePageSize}
            onPageChange={goToLeavePage}
          />
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-6">
          <EmptyState
            icon={CalendarIcon}
            title={statusFilter !== 'all' || monthFilter !== 'all' || searchQuery ? 'No matching leave requests' : 'No leave requests filed'}
            description={
              statusFilter !== 'all' || monthFilter !== 'all' || searchQuery
                ? 'No requests match the selected status, month, or search filters. Try adjusting your filters.'
                : 'All upcoming vacation, sick leave, and time-off applications will be tracked here.'
            }
            actionLabel={statusFilter !== 'all' || monthFilter !== 'all' || searchQuery ? 'Reset Filters' : (!isSuperAdmin ? 'Apply for Leave' : undefined)}
            onAction={statusFilter !== 'all' || monthFilter !== 'all' || searchQuery ? () => { setStatusFilter('all'); setMonthFilter('all'); setSearchQuery(''); } : (!isSuperAdmin ? () => { setFormError(''); setIsModalOpen(true); } : undefined)}
          />
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setFormError(''); setIsModalOpen(false); }}
        title="Submit Leave Application"
        subtitle="Request planned absence or sick time"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Staff Name"
            value={formData.employeeName}
            onChange={(e) => setFormData((p) => ({ ...p, employeeName: e.target.value }))}
            required
          />
          <Select
            label="Leave Type"
            value={formData.type}
            onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
            options={['Casual Leave', 'Earned Leave', 'Sick Leave', 'Parental Leave', 'Conference / Training', 'Unpaid Absence']}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={formData.startDate}
              onChange={(e) => handleDateChange('startDate', e.target.value)}
              required
            />
            <Input
              label="End Date"
              type="date"
              min={formData.startDate || undefined}
              value={formData.endDate}
              onChange={(e) => handleDateChange('endDate', e.target.value)}
              required
            />
          </div>
          {formData.startDate && formData.endDate && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total Duration: <strong className="text-slate-800 dark:text-slate-200">
                {calculateDays(formData.startDate, formData.endDate)} {calculateDays(formData.startDate, formData.endDate) === 1 ? 'Day' : 'Days'}
              </strong>
            </p>
          )}
          <Input
            label="Reason / Notes"
            value={formData.reason}
            onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
            placeholder="Details for manager review..."
          />

          {!applicantIsDirectToAdmin && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select Email Recipients (Manager & Team Lead)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Manager"
                  value={formData.managerEmail}
                  onChange={(e) => setFormData((p) => ({ ...p, managerEmail: e.target.value }))}
                  options={[
                    { label: '-- Select Manager --', value: '' },
                    ...displayManagers.map((s) => ({
                      label: s.name,
                      value: s.email,
                    })),
                  ]}
                />
                <Select
                  label="Team Lead (TL)"
                  value={formData.tlEmail}
                  onChange={(e) => setFormData((p) => ({ ...p, tlEmail: e.target.value }))}
                  options={[
                    { label: '-- Select TL --', value: '' },
                    ...displayTLs.map((s) => ({
                      label: s.name,
                      value: s.email,
                    })),
                  ]}
                />
              </div>
              
              {/* Direct Email Overrides / Manual Entry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <Input
                  label="Custom Manager Email"
                  type="email"
                  value={formData.managerEmail}
                  onChange={(e) => setFormData((p) => ({ ...p, managerEmail: e.target.value }))}
                  placeholder="manager@company.com"
                />
                <Input
                  label="Custom TL Email"
                  type="email"
                  value={formData.tlEmail}
                  onChange={(e) => setFormData((p) => ({ ...p, tlEmail: e.target.value }))}
                  placeholder="tl@company.com"
                />
              </div>
            </div>
          )}
          {formError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span className="flex-1 font-medium">{formError}</span>
              <button
                type="button"
                onClick={() => setFormError('')}
                className="text-rose-400 hover:text-rose-600 dark:hover:text-rose-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" size="md" type="button" onClick={() => { setFormError(''); setIsModalOpen(false); }}>
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit" isLoading={isSubmitting} disabled={isSubmitting}>
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Leave Details Modal */}
      {selectedLeave && (
        <Modal
          isOpen={Boolean(selectedLeave)}
          onClose={() => setSelectedLeave(null)}
          title="Leave Application Details"
          subtitle="Detailed time-off schedule and reason"
          maxWidth="max-w-lg"
        >
          <div className="space-y-4">
            {/* Header info card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                  Applicant
                </span>
                <h4 className="text-base font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedLeave.employeeName}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedLeave.employeeId || selectedLeave.employeeEmail}
                </p>
              </div>
              <Badge
                variant={
                  selectedLeave.status === 'approved'
                    ? 'success'
                    : selectedLeave.status === 'rejected'
                    ? 'danger'
                    : 'warning'
                }
                size="md"
                dot
              >
                {selectedLeave.status}
              </Badge>
            </div>

            {/* Grid details */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <span className="text-slate-400 block">Leave Category</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                  {selectedLeave.type}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <span className="text-slate-400 block">Total Duration</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                  {selectedLeave.days} {selectedLeave.days === 1 ? 'Day' : 'Days'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1 col-span-2">
                <span className="text-slate-400 block">Date Range</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {selectedLeave.startDate} → {selectedLeave.endDate}
                </span>
              </div>
            </div>

            {/* Reason Box */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Reason / Note for Leave
              </label>
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed min-h-[60px] whitespace-pre-wrap">
                {selectedLeave.reason || 'No specific reason note provided.'}
              </div>
            </div>

            {/* If rejected and reason exists, show Rejection Reason */}
            {selectedLeave.status === 'rejected' && selectedLeave.rejectionReason && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                  Reason for Rejection
                </label>
                <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300 leading-relaxed whitespace-pre-wrap">
                  {selectedLeave.rejectionReason}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              {canApproveLeaves && selectedLeave.status === 'pending' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Check}
                    onClick={() => {
                      handleStatusUpdate(selectedLeave, 'approved');
                      setSelectedLeave(null);
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    icon={X}
                    onClick={() => {
                      const leaveToReject = selectedLeave;
                      setSelectedLeave(null);
                      initiateReject(leaveToReject);
                    }}
                  >
                    Reject
                  </Button>
                </div>
              ) : <div />}
              <Button variant="secondary" size="sm" onClick={() => setSelectedLeave(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Rejection Reason Modal */}
      <Modal
        isOpen={Boolean(rejectingLeave)}
        onClose={() => {
          setRejectingLeave(null);
          setRejectionReason('');
          setRejectionError('');
        }}
        title="Reject Leave Request"
        subtitle={
          rejectingLeave
            ? `Reviewing request for ${rejectingLeave.employeeName} (${rejectingLeave.type}, ${rejectingLeave.days} day(s))`
            : 'Specify the reason for rejection'
        }
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300">
            <p className="font-semibold">You are rejecting this leave application.</p>
            <p className="mt-0.5 text-rose-600 dark:text-rose-400">
              Please enter the reason below. This explanation will be included in the email notification sent to the employee.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Reason for Rejection <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={rejectionReason}
              onChange={(e) => {
                setRejectionReason(e.target.value);
                if (rejectionError) setRejectionError('');
              }}
              rows={4}
              placeholder="e.g. Critical project deadline on this date; please reschedule or coordinate with team lead."
              className={`w-full rounded-xl border ${
                rejectionError
                  ? 'border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-300 dark:border-slate-700 focus:ring-rose-500/30'
              } bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all resize-none`}
              autoFocus
            />
            {rejectionError && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {rejectionError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => {
                setRejectingLeave(null);
                setRejectionReason('');
                setRejectionError('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              type="submit"
              icon={Send}
            >
              Confirm Reject & Send Mail
            </Button>
          </div>
        </form>
      </Modal>

      {/* In-Page Leave Submission Success Popup Dialog */}
      {submissionSuccess && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
            onClick={() => setSubmissionSuccess(null)}
          />

          {/* Modal Card */}
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200/80 dark:border-slate-800 text-center z-10 flex flex-col items-center animate-slide-up">
            {/* Top Close Button */}
            <button
              type="button"
              onClick={() => setSubmissionSuccess(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Glowing Success Icon */}
            <div className="relative mb-4 mt-1">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/15">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 flex items-center justify-center text-white">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            </div>

            {/* Headings */}
            <h3 className="text-xl font-medium text-slate-900 dark:text-slate-100 mb-1">
              Leave Application Submitted!
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5 max-w-xs">
              Your leave request has been submitted successfully and sent for approval.
            </p>

            {/* Details Summary Card */}
            <div className="w-full bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 mb-6 text-left space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Applicant:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                  {submissionSuccess.employeeName}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Leave Type:</span>
                <span className="font-bold text-primary-600 dark:text-primary-400">
                  {submissionSuccess.type}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Duration:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {submissionSuccess.days} {submissionSuccess.days === 1 ? 'Day' : 'Days'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Date Range:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {submissionSuccess.startDate} → {submissionSuccess.endDate}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex justify-between items-center">
                <span className="text-slate-400 font-medium">Status:</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  Pending Approval
                </span>
              </div>
            </div>

            {/* In-page OK Button */}
            <Button
              variant="primary"
              size="md"
              className="w-full justify-center text-sm font-semibold shadow-lg shadow-primary-500/25 py-2.5"
              onClick={() => setSubmissionSuccess(null)}
            >
              OK
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveManagement;

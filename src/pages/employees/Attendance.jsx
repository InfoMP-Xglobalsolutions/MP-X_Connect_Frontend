import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  CalendarDays,
  Clock,
  CheckCircle2,
  Users,
  LogIn,
  LogOut,
  Coffee,
  Utensils,
  FileClock,
  Plus,
  AlertCircle,
  Search,
  ChevronDown,
  Check,
  X
} from 'lucide-react';

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getLocalMonthString = (date = new Date()) => getLocalDateString(date).slice(0, 7);

import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import PageSkeleton from '../../components/common/PageSkeleton';
import Pagination from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import api from '../../services/api';

import {
  setAttendance,
  addAttendance,
  updateAttendance
} from '../../store/slices/employeeSlice';

export const Attendance = () => {
  const attendance = useSelector((state) => state.employees.attendance);
  const employees = useSelector((state) => state.employees.employees);
  const authUser = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();

  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(getLocalMonthString);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('all');
  const [isEmployeeDropdownOpen, setIsEmployeeDropdownOpen] = useState(false);
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('');
  const employeeDropdownRef = useRef(null);
  const employeeSearchInputRef = useRef(null);
  const employeeListRef = useRef(null);
  const [directoryEmployees, setDirectoryEmployees] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [governmentHolidays, setGovernmentHolidays] = useState([]);
  const [overtimeRequests, setOvertimeRequests] = useState([]);
  const [overtimeDate, setOvertimeDate] = useState(getLocalDateString);
  const [overtimeHours, setOvertimeHours] = useState('2.0');
  const [overtimeWork, setOvertimeWork] = useState('');
  const [isOvertimeModalOpen, setIsOvertimeModalOpen] = useState(false);
  const [submittingOvertime, setSubmittingOvertime] = useState(false);
  const [overtimeSuccess, setOvertimeSuccess] = useState(null);
  const [overtimeError, setOvertimeError] = useState('');

  // Auto-dismiss in-page overtime success popup after 6 seconds
  useEffect(() => {
    if (!overtimeSuccess) return;
    const timer = setTimeout(() => {
      setOvertimeSuccess(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [overtimeSuccess]);

  // Handle escape key to dismiss in-page overtime success popup
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && overtimeSuccess) {
        setOvertimeSuccess(null);
      }
    };
    if (overtimeSuccess) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [overtimeSuccess]);

  const authRole = (authUser?.role || '').toUpperCase();
  const isPureAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(authRole);
  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'TL', 'HR'].includes(authRole);
  const isAdminReviewer = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'TL', 'HR'].includes(authRole);
  const canRequestOvertime = !isPureAdmin && ['EMPLOYEE', 'MANAGER', 'TL', 'HR'].includes(authRole);
  const canPerformAttendanceActions = ['MANAGER', 'TL', 'HR', 'EMPLOYEE'].includes(authRole);

  const location = useLocation();

  useEffect(() => {
    if (location.hash === '#overtime') {
      const timer = setTimeout(() => {
        const el = document.getElementById('overtime');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [location.hash, overtimeRequests.length]);

  useEffect(() => {
    const year = (selectedMonth === 'all' ? getLocalDateString() : selectedMonth).slice(0, 4);
    api.get(`/api/events/holidays/${year}`)
      .then((data) => {
        setGovernmentHolidays(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        console.error('Fetch government holidays error:', error);
      });
  }, [selectedMonth]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (employeeDropdownRef.current && !employeeDropdownRef.current.contains(event.target)) {
        setIsEmployeeDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsEmployeeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!isEmployeeDropdownOpen) return;

    const timer = setTimeout(() => {
      employeeSearchInputRef.current?.focus();
    }, 50);

    return () => {
      clearTimeout(timer);
    };
  }, [isEmployeeDropdownOpen]);

  const isSuperAdminEmployee = useCallback((emp) => {
    if (!emp) return false;
    const eid = String(emp.employee_id || emp.employeeId || emp.id || emp.empId || '').trim().toLowerCase();
    const role = String(emp.job_role || emp.role || '').toUpperCase();
    const email = String(emp.corporate_email || emp.email || '').trim().toLowerCase();
    return (
      ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator', 'super administrator'].includes(eid) ||
      role.includes('SUPER') ||
      email === 'admin@mpx.com'
    );
  }, []);

  const fetchMonthlySources = useCallback(async () => {
    const [employeeResult, leaveResult] = await Promise.allSettled([
        api.get('/api/employees/'),
        api.get('/api/employees/leave/'),
    ]);

    if (employeeResult.status === 'fulfilled') {
      const employeeData = employeeResult.value;
      const validEmps = (Array.isArray(employeeData) ? employeeData : []).filter(emp => !isSuperAdminEmployee(emp));
      setDirectoryEmployees(validEmps);
    } else {
      console.error('Fetch attendance employees error:', employeeResult.reason);
    }

    if (leaveResult.status === 'fulfilled') {
      setLeaveRequests(Array.isArray(leaveResult.value) ? leaveResult.value : []);
    } else {
      console.error('Fetch attendance leave records error:', leaveResult.reason);
    }
  }, [isSuperAdminEmployee]);

  const fetchOvertimeRequests = useCallback(async () => {
    try {
      const data = await api.get('/api/employees/overtime/');
      setOvertimeRequests(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Fetch overtime requests error:', error);
    }
  }, []);

  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      if (!sessionStorage.getItem('mpx_auth_token')) {
        throw new Error('Not authenticated. Please login again.');
      }

      const data = await api.get('/api/employees/attendance/');

      const mappedAttendance = (Array.isArray(data) ? data : []).map((item) => ({
        id: item.id,
        employeeId: item.employee_id,
        name: item.employee_name,
        date: item.attendance_date,
        checkIn: item.check_in,
        checkOut: item.check_out,
        shortBreakTime: item.short_break_time || '-',
        mealTime: item.meal_time || '-',
        breakStatus: item.break_status || 'None',
        hoursWorked: item.hours_logged,
        regularHours: item.regular_hours,
        overtimeHours: item.overtime_hours || 0,
        status: item.status
      }));

      dispatch(setAttendance(mappedAttendance));
    } catch (error) {
      console.error('Fetch attendance error:', error);
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    fetchAttendance();
    fetchMonthlySources();
    fetchOvertimeRequests();

    const handleRefetch = () => {
      fetchAttendance();
      fetchMonthlySources();
      fetchOvertimeRequests();
    };

    window.addEventListener('mpx_attendance_updated', handleRefetch);
    window.addEventListener('mpx_leaves_updated', handleRefetch);
    return () => {
      window.removeEventListener('mpx_attendance_updated', handleRefetch);
      window.removeEventListener('mpx_leaves_updated', handleRefetch);
    };
  }, [fetchAttendance, fetchMonthlySources, fetchOvertimeRequests]);

  const todayStr = getLocalDateString();
  const loggedUserEmpId = String(authUser?.employee_id || authUser?.empId || authUser?.id || authUser?.username || '').trim().toLowerCase();

  const myTodayRecord = attendance.find((a) => {
    const aEmpId = String(a.employeeId || a.employee_id || '').trim().toLowerCase();
    const aDate = String(a.date || a.attendance_date || '').slice(0, 10);
    const matchesUser = aEmpId === loggedUserEmpId || (authUser?.employee_id && aEmpId === String(authUser.employee_id).trim().toLowerCase());
    return matchesUser && aDate === todayStr;
  }) || null;
  const myUnclosedShift = attendance
    .filter((record) => {
      const employeeId = String(record.employeeId || record.employee_id || '').trim().toLowerCase();
      return employeeId === loggedUserEmpId && Boolean(record.checkIn || record.check_in) && !(record.checkOut || record.check_out);
    })
    .sort((a, b) => String(b.date || b.attendance_date || '').localeCompare(String(a.date || a.attendance_date || '')))[0] || null;
  const hasPreviousUnclosedShift = Boolean(
    myUnclosedShift && String(myUnclosedShift.date || myUnclosedShift.attendance_date || '').slice(0, 10) < todayStr
  );

  const handleAction = async (endpoint, label) => {
    try {
      setLoading(true);
      setActionMessage('');
      setActionError('');

      if (!sessionStorage.getItem('mpx_auth_token')) {
        throw new Error('Not authenticated. Please login again.');
      }

      const res = await api.post(`/api/employees/attendance/${endpoint}`);
      const item = res?.attendance;

      if (item) {
        const mapped = {
          id: item.id,
          employeeId: item.employee_id,
          // CHANGES
          employee_id: item.employee_id,
          name: item.employee_name,
          // CHANGES
          employee_name: item.employee_name,
          date: item.attendance_date,
          // CHANGES
          attendance_date: item.attendance_date,
          checkIn: item.check_in,
          // CHANGES
          check_in: item.check_in,
          checkOut: item.check_out,
          // CHANGES
          check_out: item.check_out,
          shortBreakTime: item.short_break_time || '-',
          // CHANGES
          short_break_time: item.short_break_time || '-',
          mealTime: item.meal_time || '-',
          // CHANGES
          meal_time: item.meal_time || '-',
          breakStatus: item.break_status || 'None',
          // CHANGES
          break_status: item.break_status || 'None',
          hoursWorked: item.hours_logged,
          regularHours: item.regular_hours,
          overtimeHours: item.overtime_hours || 0,
          status: item.status
        };

        const existing = attendance.find((a) => a.id === mapped.id);
        if (existing) {
          dispatch(updateAttendance(mapped));
        } else {
          dispatch(addAttendance(mapped));
        }
      }

      setActionMessage(res.message || `${label} recorded successfully!`);
      // Refresh this page and other attendance consumers from the shared event.
      window.dispatchEvent(new CustomEvent('mpx_attendance_updated'));
    } catch (error) {
      console.error(`${label} error:`, error);
      setActionError(error.message || `Failed to process ${label}`);
    } finally {
      setLoading(false);
    }
  };

  const openZohoMail = (mailtoUrl) => {
    try {
      const link = document.createElement('a');
      link.href = mailtoUrl;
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

  const triggerOvertimeRequestMail = (overtimeData) => {
    const adminEmail = import.meta.env.VITE_ADMIN_EMAIL || 'admin@mp-xglobal.com';
    const isApplicantManagement = ['MANAGER', 'MGR', 'TL', 'LEAD', 'HR'].some((k) =>
      authRole.includes(k)
    );

    let toRecipients = [];
    let ccRecipients = [];

    if (isApplicantManagement) {
      // TL, Manager, HR: Admin only
      toRecipients = [adminEmail];
    } else {
      // Regular employee: Manager, TL, and Admin
      const managerEmails = directoryEmployees
        .filter((e) => {
          const role = (e.job_role || e.role || '').toUpperCase();
          return role.includes('MANAGER') || role.includes('MGR');
        })
        .map((e) => e.corporate_email || e.email)
        .filter(Boolean);

      const tlEmails = directoryEmployees
        .filter((e) => {
          const role = (e.job_role || e.role || '').toUpperCase();
          return role.includes('TL') || role.includes('LEAD');
        })
        .map((e) => e.corporate_email || e.email)
        .filter(Boolean);

      toRecipients = [...new Set([...managerEmails, ...tlEmails])];
      if (toRecipients.length === 0) {
        toRecipients = [adminEmail];
      } else {
        ccRecipients = [adminEmail];
      }
    }

    // Resolve clean applicant name from employee directory or profile
    const empRecord = directoryEmployees.find((e) => {
      const eid = e.employee_id || e.employeeId || e.id;
      return (eid && authUser?.employee_id && eid.toString().toLowerCase() === authUser.employee_id.toString().toLowerCase())
        || (e.corporate_email && authUser?.username && e.corporate_email.toLowerCase() === authUser.username.toLowerCase())
        || (e.corporate_email && authUser?.email && e.corporate_email.toLowerCase() === authUser.email.toLowerCase());
    });

    let applicantName = empRecord?.full_name || empRecord?.name || authUser?.name;
    if (!applicantName || applicantName.includes('@')) {
      const rawUser = authUser?.username || '';
      if (rawUser.includes('@')) {
        const prefix = rawUser.split('@')[0].replace(/[._]/g, ' ');
        applicantName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
      } else {
        applicantName = rawUser || 'Employee';
      }
    }

    const applicantId = empRecord?.employee_id || authUser?.employee_id || authUser?.id || 'N/A';
    const hoursText = overtimeData.overtime_hours ? `${overtimeData.overtime_hours} hrs` : 'Standard Overtime';

    const subject = encodeURIComponent(`[MP-X Dashboard] Overtime Pre-Approval Request - ${applicantName} (${overtimeData.work_date})`);
    const bodyContent =
      `Dear Management Team / Admin,

An advance overtime pre-approval request has been submitted with the following details:

• Employee Name: ${applicantName}
• Employee ID: ${applicantId}
• Applicant Role: ${authRole}
• Scheduled Date: ${overtimeData.work_date}
• Estimated Hours: ${hoursText}
• Status: PENDING APPROVAL

Work Tasks / Justification:
${overtimeData.reason || 'No description provided'}

Please log in to the MP-X Dashboard to review and approve this overtime request before the scheduled work begins.

Best regards,
${applicantName}`;

    const encodedBody = encodeURIComponent(bodyContent);
    const toParam = toRecipients.join(',');
    const ccParam = ccRecipients.length > 0 ? `&cc=${ccRecipients.join(',')}` : '';
    const mailtoUrl = `mailto:${toParam}?subject=${subject}${ccParam}&body=${encodedBody}`;

    openZohoMail(mailtoUrl);
  };

  const triggerOvertimeReturnMail = (request, status) => {
    const adminEmail = import.meta.env.VITE_ADMIN_EMAIL || 'admin@mp-xglobal.com';
    const reviewerEmp = directoryEmployees.find((e) => {
      const eid = e.employee_id || e.employeeId || e.id;
      return (eid && authUser?.employee_id && eid.toString().toLowerCase() === authUser.employee_id.toString().toLowerCase())
        || (e.corporate_email && authUser?.username && e.corporate_email.toLowerCase() === authUser.username.toLowerCase())
        || (e.corporate_email && authUser?.email && e.corporate_email.toLowerCase() === authUser.email.toLowerCase());
    });
    let reviewerName = reviewerEmp?.full_name || reviewerEmp?.name || authUser?.name;
    if (!reviewerName || reviewerName.includes('@')) {
      const rawUser = authUser?.username || '';
      if (rawUser.includes('@')) {
        const prefix = rawUser.split('@')[0].replace(/[._]/g, ' ');
        reviewerName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
      } else {
        reviewerName = rawUser || 'Management';
      }
    }
    const reviewerRole = authRole || 'Approver';
    const statusUpper = status.toUpperCase();
    const isApproved = status.toLowerCase() === 'approved';

    // Find the applicant employee in directoryEmployees
    const applicantEmp = directoryEmployees.find((e) => {
      const eid = e.employee_id || e.employeeId || e.id;
      return eid && request.employee_id && eid.toString().toLowerCase() === request.employee_id.toString().toLowerCase();
    });

    const targetEmail = applicantEmp?.corporate_email || applicantEmp?.email || '';
    const toRecipient = targetEmail || adminEmail;
    const ccParam = targetEmail ? `&cc=${adminEmail}` : '';

    const hoursText = request.overtime_hours ? `${request.overtime_hours} hrs` : 'Standard Overtime';
    const decisionNotice = isApproved
      ? `Your overtime request has been APPROVED. Please ensure your clock-in and clock-out logs on ${request.work_date} reflect the approved overtime.`
      : 'Your overtime request has been REJECTED. If you require further clarification, please contact your manager or administrator.';

    const subject = encodeURIComponent(`[MP-X Dashboard] Overtime Request ${statusUpper} - ${request.employee_name} (${request.work_date})`);
    const bodyContent =
      `Dear ${request.employee_name},

Your advance overtime pre-approval request has been reviewed. Details are provided below:

• Employee Name: ${request.employee_name}
• Employee ID: ${request.employee_id}
• Scheduled Date: ${request.work_date}
• Overtime Hours: ${hoursText}
• Decision: ${statusUpper}
• Reviewed By: ${reviewerName} (${reviewerRole})

Work Tasks:
${request.reason || 'N/A'}

${decisionNotice}

Best regards,
${reviewerName}`;

    const encodedBody = encodeURIComponent(bodyContent);
    const mailtoUrl = `mailto:${toRecipient}?subject=${subject}${ccParam}&body=${encodedBody}`;

    openZohoMail(mailtoUrl);
  };

  const submitOvertimeRequest = async (event) => {
    event?.preventDefault();
    setOvertimeError('');
    if (!overtimeDate || !overtimeWork.trim()) {
      setOvertimeError('Please fill in both the date and work description.');
      return;
    }
    try {
      setSubmittingOvertime(true);
      const response = await api.post('/api/employees/overtime/', {
        work_date: overtimeDate,
        reason: overtimeWork.trim(),
        overtime_hours: parseFloat(overtimeHours) || 0.0,
      });
      setOvertimeRequests((previous) => [response, ...previous]);

      // Open the user's configured mail client with a pre-filled request message.
      try {
        triggerOvertimeRequestMail({
          work_date: overtimeDate,
          reason: overtimeWork.trim(),
          overtime_hours: parseFloat(overtimeHours) || 0.0,
        });
      } catch (mailErr) {
        console.warn('Zoho Mail trigger error:', mailErr);
      }

      const submittedOT = {
        work_date: overtimeDate,
        overtime_hours: parseFloat(overtimeHours) || 0.0,
        reason: overtimeWork.trim(),
        employee_name: response?.employee_name || authUser?.name || 'You',
      };

      setOvertimeWork('');
      setOvertimeHours('2.0');
      setOvertimeError('');
      setIsOvertimeModalOpen(false);
      setOvertimeSuccess(submittedOT);
    } catch (error) {
      console.error('Submit overtime request error:', error);
      const errMsg = error.message || 'Unable to submit overtime request.';
      setOvertimeError(errMsg);
    } finally {
      setSubmittingOvertime(false);
    }
  };

  const updateOvertimeStatus = async (id, status) => {
    try {
      const existingReq = overtimeRequests.find((item) => item.id === id);
      const updated = await api.put(`/api/employees/overtime/${id}/status`, { status });
      setOvertimeRequests((previous) => previous.map((item) => item.id === id ? updated : item));

      // Directly open Zoho Mail pre-filled with return decision details
      if (existingReq) {
        try {
          triggerOvertimeReturnMail(existingReq, status);
        } catch (mailErr) {
          console.warn('Zoho Mail return trigger error:', mailErr);
        }
      }
    } catch (error) {
      alert(error.message || 'Unable to update overtime request.');
    }
  };

  const getApplicantRole = (request) => {
    if (request.submitted_by_role && request.submitted_by_role !== 'EMPLOYEE') {
      return request.submitted_by_role.toUpperCase();
    }
    const allEmps = directoryEmployees.length > 0 ? directoryEmployees : employees;
    const found = allEmps.find((e) => {
      const eid = e.employee_id || e.employeeId || e.id || e.empId;
      return eid && request.employee_id && eid.toString().toLowerCase() === request.employee_id.toString().toLowerCase();
    });
    return (found?.job_role || found?.role || request.submitted_by_role || 'EMPLOYEE').toUpperCase();
  };

  const isRequestFromManagement = (request) => {
    const r = getApplicantRole(request);
    return ['MANAGER', 'MGR', 'TL', 'LEAD', 'TEAM LEAD', 'HR'].some((k) => r.includes(k));
  };

  const canReviewRequest = (request) => {
    if (!request || request.status !== 'Pending') return false;

    // Applicant cannot approve or reject their own request
    const applicantId = request.employee_id;
    if (loggedUserEmpId && applicantId && applicantId.toString().toLowerCase() === loggedUserEmpId.toString().toLowerCase()) {
      return false;
    }

    const managementApplicant = isRequestFromManagement(request);

    // If TL, Manager, or HR applied: Admin only has approve or reject access
    if (managementApplicant) {
      return isPureAdmin;
    }

    // If regular Employee applied: TL, Manager, and Admin all have approve or reject access
    return isAdminReviewer;
  };

  const activeMonthStr = (!selectedMonth || selectedMonth === 'all') ? getLocalMonthString() : selectedMonth;
  const monthStart = new Date(`${activeMonthStr}-01T00:00:00`);
  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);
  const monthDates = Array.from({ length: monthEnd.getDate() }, (_, index) => {
    const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), index + 1);
    return getLocalDateString(date);
  });
  const holidayDates = new Set(
    governmentHolidays.map((holiday) => holiday.holiday_date || holiday.date)
  );
  const isWeekend = (date) => {
    const day = new Date(`${date}T00:00:00`).getDay();
    return day === 0 || day === 6;
  };
  const cleanDirectoryEmployees = directoryEmployees.filter(emp => !isSuperAdminEmployee(emp));
  const cleanEmployees = employees.filter(emp => !isSuperAdminEmployee(emp));
  const selectedEmployee = selectedEmployeeId === 'all'
    ? null
    : [...cleanDirectoryEmployees, ...cleanEmployees].find(
      (employee) => (employee.employee_id || employee.employeeId || employee.id || employee.empId) === selectedEmployeeId
    );
  const allMonthlyEmployees = cleanDirectoryEmployees.length > 0 ? cleanDirectoryEmployees : cleanEmployees;
  const loggedEmployee = allMonthlyEmployees.find((employee) => {
    const employeeId = employee.employee_id || employee.employeeId || employee.id || employee.empId;
    return employeeId === loggedUserEmpId || employee.corporate_email === authUser?.email;
  });
  const monthlyEmployees = !isAdmin
    ? (loggedEmployee ? [loggedEmployee] : [])
    : selectedEmployee
      ? [selectedEmployee]
      : allMonthlyEmployees;

  const getEmployeeId = (employee) => employee.employee_id || employee.employeeId || employee.id || employee.empId;
  const getEmployeeName = (employee) => employee.full_name || employee.name || 'Employee';

  const sortedEmployees = [...allMonthlyEmployees].sort((a, b) => {
    const nameA = String(getEmployeeName(a)).toLowerCase();
    const nameB = String(getEmployeeName(b)).toLowerCase();
    return nameA.localeCompare(nameB);
  });

  const filteredSearchEmployees = sortedEmployees.filter((emp) => {
    if (!employeeSearchQuery.trim()) return true;
    const q = employeeSearchQuery.trim().toLowerCase();
    const name = String(getEmployeeName(emp)).toLowerCase();
    const id = String(getEmployeeId(emp)).toLowerCase();
    const role = String(emp.job_role || emp.role || '').toLowerCase();
    const email = String(emp.corporate_email || emp.email || '').toLowerCase();
    return name.includes(q) || id.includes(q) || role.includes(q) || email.includes(q);
  });

  const currentSelectedEmpObj = allMonthlyEmployees.find(
    (e) => String(getEmployeeId(e)).trim().toLowerCase() === String(selectedEmployeeId).trim().toLowerCase()
  );
  const selectedEmployeeLabel = selectedEmployeeId === 'all'
    ? 'All Employees'
    : currentSelectedEmpObj
      ? `${getEmployeeName(currentSelectedEmpObj)} (${getEmployeeId(currentSelectedEmpObj)})`
      : selectedEmployeeId;
  const monthlySummary = monthlyEmployees.map((employee) => {
    const employeeId = getEmployeeId(employee);
    const employeeIdNorm = String(employeeId).trim().toLowerCase();

    const employeeAttendance = attendance.filter((record) => {
      const recEmpId = String(record.employeeId || record.employee_id || '').trim().toLowerCase();
      return recEmpId === employeeIdNorm && record.date?.startsWith(activeMonthStr);
    });

    const employeeLeaves = leaveRequests.filter((leave) => {
      const leaveEmployeeId = String(leave.employee_id || leave.employeeId || '').trim().toLowerCase();
      return leaveEmployeeId === employeeIdNorm && (leave.status || '').toLowerCase() === 'approved';
    });

    const leaveDates = new Set();
    employeeLeaves.forEach((leave) => {
      const start = new Date(`${leave.start_date || leave.startDate}T00:00:00`);
      const end = new Date(`${leave.end_date || leave.endDate}T00:00:00`);
      monthDates.forEach((date) => {
        const current = new Date(`${date}T00:00:00`);
        if (current >= start && current <= end && !isWeekend(date) && !holidayDates.has(date)) {
          leaveDates.add(date);
        }
      });
    });

    const workingDates = monthDates.filter((date) => !isWeekend(date) && !holidayDates.has(date));

    // Calendar presence for working days: each attended day counts as 1 day worked
    const workedDates = new Set(
      employeeAttendance
        .filter((record) => record.checkIn || ['active', 'present', 'checked out'].includes((record.status || '').toLowerCase()))
        .map((record) => record.date)
    );
    const workedDays = workingDates.filter((date) => workedDates.has(date)).length;

    // Calculate Overtime Hours per attended shift based on check-in and check-out,
    // capped at approved overtime request hours for that date.
    let overtimeHours = 0;

    employeeAttendance.forEach((record) => {
      if (!record.checkIn || !record.checkOut) return;
      const recDate = String(record.date || record.attendance_date || '').slice(0, 10);
      if (!recDate.startsWith(activeMonthStr)) return;

      const actualHours = Number(record.hoursWorked || 0);
      const isWkndOrHol = isWeekend(recDate) || holidayDates.has(recDate);
      const actualOT = isWkndOrHol ? actualHours : Math.max(actualHours - 8.0, 0);

      // Total approved requested OT hours for this employee on this date
      const approvedForDate = overtimeRequests
        .filter((req) => {
          const reqEmpId = String(req.employee_id || req.employeeId || '').trim().toLowerCase();
          const reqDate = String(req.work_date || '').slice(0, 10);
          return reqEmpId === employeeIdNorm && reqDate === recDate && (req.status || '').toLowerCase() === 'approved';
        })
        .reduce((sum, req) => sum + Number(req.overtime_hours || 0), 0);

      // Capped at approved request hours; extended hours require a separate balance request
      const earnedOT = Math.min(actualOT, approvedForDate);
      overtimeHours += earnedOT;
    });

    // Overtime Days: only after 8 hours of OT is reached does it change to 1 day, after 16 hours to 2 days, before 8 hours shows 0 days
    const overtimeDays = Math.floor(overtimeHours / 8);

    return {
      id: employeeId,
      name: getEmployeeName(employee),
      workingDays: workingDates.length,
      workedDays,
      weekendDays: monthDates.filter(isWeekend).length,
      holidayDays: monthDates.filter((date) => holidayDates.has(date) && !isWeekend(date)).length,
      leaveDays: leaveDates.size,
      overtimeDays,
      overtimeHours,
    };
  });

  const validEmployeeIds = new Set(
    allMonthlyEmployees.map((e) => String(getEmployeeId(e) || '').trim().toLowerCase()).filter(Boolean)
  );
  const validEmployeeNames = new Set(
    allMonthlyEmployees.map((e) => String(getEmployeeName(e) || '').trim().toLowerCase()).filter(Boolean)
  );

  const filteredAttendance = attendance.filter((rec) => {
    // Only display attendance for existing employees in directory
    if (allMonthlyEmployees.length > 0) {
      const recEmpId = String(rec.employeeId || rec.employee_id || '').trim().toLowerCase();
      const recName = String(rec.name || rec.employee_name || '').trim().toLowerCase();
      const matchesExisting = (recEmpId && validEmployeeIds.has(recEmpId)) || (recName && validEmployeeNames.has(recName));
      if (!matchesExisting) return false;
    } else if (directoryEmployees.length === 0 && employees.length === 0 && !loading) {
      return false;
    }

    if (selectedMonth && selectedMonth !== 'all') {
      const recDate = String(rec.date || rec.attendance_date || '').slice(0, 7);
      if (recDate !== selectedMonth) {
        return false;
      }
    }
    if (isAdmin && selectedEmployeeId !== 'all') {
      const recEmpId = String(rec.employeeId || rec.employee_id || '').trim().toLowerCase();
      const targetEmpId = String(selectedEmployeeId).trim().toLowerCase();
      if (recEmpId !== targetEmpId) {
        return false;
      }
    }
    if (!isAdmin && loggedUserEmpId) {
      const recEmpId = String(rec.employeeId || rec.employee_id || '').trim().toLowerCase();
      if (recEmpId !== loggedUserEmpId) {
        return false;
      }
    }
    return true;
  });

  const getAttendanceRecordStatus = (rec) => {
    const status = String(rec.status || '').trim().toLowerCase();
    const breakStatus = String(rec.breakStatus || rec.break_status || '').trim().toLowerCase();
    const hasCheckedOut = Boolean(rec.checkOut || rec.check_out);
    const isAway = !hasCheckedOut && (status === 'away' || (breakStatus && !['none', '-'].includes(breakStatus)));
    if (isAway) return 'away';
    const isActive = !hasCheckedOut && (['active', 'present'].includes(status) || ((rec.checkIn || rec.check_in) && !isAway));
    if (isActive) return 'active';
    if (hasCheckedOut || status === 'checked out') return 'checked_out';
    return 'other';
  };

  const todayAttendance = attendance.filter((rec) => {
    const recDate = String(rec.date || rec.attendance_date || '').slice(0, 10);
    if (recDate !== todayStr) return false;

    const employeeId = String(rec.employeeId || rec.employee_id || '').trim().toLowerCase();
    const employeeName = String(rec.name || rec.employee_name || '').trim().toLowerCase();
    if (allMonthlyEmployees.length > 0 && !validEmployeeIds.has(employeeId) && !validEmployeeNames.has(employeeName)) return false;
    if (isAdmin && selectedEmployeeId !== 'all' && employeeId !== String(selectedEmployeeId).trim().toLowerCase()) return false;
    if (!isAdmin && loggedUserEmpId && employeeId !== loggedUserEmpId) return false;
    return true;
  });
  const presentCount = todayAttendance.filter((rec) => getAttendanceRecordStatus(rec) === 'active').length;
  const awayCount = todayAttendance.filter((rec) => getAttendanceRecordStatus(rec) === 'away').length;
  const checkedOutCount = todayAttendance.filter((rec) => getAttendanceRecordStatus(rec) === 'checked_out').length;
  const myBreakStatus = String(myTodayRecord?.breakStatus || myTodayRecord?.break_status || '').trim().toLowerCase();
  const isOnMyBreak = Boolean(myTodayRecord && (
    myBreakStatus && !['none', '-'].includes(myBreakStatus)
      || String(myTodayRecord.status || '').toLowerCase() === 'away'
  ));
  const hasCheckedInToday = Boolean(myTodayRecord?.checkIn || myTodayRecord?.check_in);
  const hasCheckedOutToday = Boolean(myTodayRecord?.checkOut || myTodayRecord?.check_out);

  const filteredOvertimeRequests = overtimeRequests.filter((req) => {
    // Only display overtime requests for existing employees in directory
    if (allMonthlyEmployees.length > 0) {
      const reqEmpId = String(req.employee_id || req.employeeId || '').trim().toLowerCase();
      const reqName = String(req.employee_name || '').trim().toLowerCase();
      const matchesExisting = (reqEmpId && validEmployeeIds.has(reqEmpId)) || (reqName && validEmployeeNames.has(reqName));
      if (!matchesExisting) return false;
    } else if (directoryEmployees.length === 0 && employees.length === 0 && !loading) {
      return false;
    }

    if (selectedMonth && selectedMonth !== 'all') {
      const reqDate = String(req.work_date || req.date || req.created_at || '').slice(0, 7);
      if (reqDate !== selectedMonth) {
        return false;
      }
    }
    if (isAdmin && selectedEmployeeId !== 'all') {
      const reqEmpId = String(req.employee_id || req.employeeId || '').trim().toLowerCase();
      const targetEmpId = String(selectedEmployeeId).trim().toLowerCase();
      if (reqEmpId !== targetEmpId) {
        return false;
      }
    }
    return true;
  });

  const {
    currentPage: summaryPage,
    totalPages: summaryTotalPages,
    totalItems: summaryTotalItems,
    pageSize: summaryPageSize,
    paginatedData: paginatedMonthlySummary,
    goToPage: goToSummaryPage,
  } = usePagination(monthlySummary, 10);

  const {
    currentPage: attendancePage,
    totalPages: attendanceTotalPages,
    totalItems: attendanceTotalItems,
    pageSize: attendancePageSize,
    paginatedData: paginatedAttendance,
    goToPage: goToAttendancePage,
  } = usePagination(filteredAttendance, 15);

  const {
    currentPage: overtimePage,
    totalPages: overtimeTotalPages,
    totalItems: overtimeTotalItems,
    pageSize: overtimePageSize,
    paginatedData: paginatedOvertimeRequests,
    goToPage: goToOvertimePage,
  } = usePagination(filteredOvertimeRequests, 10);

  if (loading && attendance.length === 0) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* Header with Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Workforce Attendance & Break Tracker
          </h1>
        </div>

        {/* Quick Action - Apply Overtime */}
        {canRequestOvertime && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setOvertimeError(''); setIsOvertimeModalOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-sm"
            >
              <FileClock className="w-3.5 h-3.5" />
              <span>Apply Overtime</span>
            </button>
          </div>
        )}
      </div>

      {/* Action Message */}
      {actionMessage && (
        <div className="p-3 rounded-xl bg-indigo-900/60 border border-indigo-400/30 text-indigo-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{actionMessage}</span>
        </div>
      )}
      {actionError && (
        <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}
      {canPerformAttendanceActions && (
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Today&apos;s Attendance</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {hasPreviousUnclosedShift
                ? `Unfinished shift from ${String(myUnclosedShift.date || myUnclosedShift.attendance_date).slice(0, 10)}. Check out before starting today.`
                : hasCheckedOutToday
                ? `Shift completed${myTodayRecord?.checkOut ? ` at ${myTodayRecord.checkOut}` : ''}.`
                : isOnMyBreak
                  ? `On break${myTodayRecord?.breakStatus && myTodayRecord.breakStatus !== 'None' ? ` (${myTodayRecord.breakStatus})` : ''}.`
                  : hasCheckedInToday
                    ? `Checked in${myTodayRecord?.checkIn ? ` at ${myTodayRecord.checkIn}` : ''}.`
                    : 'You have not checked in today.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasPreviousUnclosedShift ? (
              <Button variant="danger" size="sm" icon={LogOut} disabled={loading} onClick={() => handleAction('check-out', 'Previous Shift Check-Out')}>
                Check Out Previous Shift
              </Button>
            ) : !hasCheckedInToday ? (
              <Button variant="success" size="sm" icon={LogIn} disabled={loading} onClick={() => handleAction('check-in', 'Check-In')}>
                Check In
              </Button>
            ) : hasCheckedOutToday ? (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Shift complete
              </span>
            ) : isOnMyBreak ? (
              <Button variant="outline" size="sm" icon={Check} disabled={loading} onClick={() => handleAction('break', 'End Break')}>
                End Break
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" icon={Coffee} disabled={loading} onClick={() => handleAction('short-break', 'Short Break')}>
                  Short Break
                </Button>
                <Button variant="outline" size="sm" icon={Utensils} disabled={loading} onClick={() => handleAction('meal-break', 'Meal Break')}>
                  Meal Break
                </Button>
                <Button variant="danger" size="sm" icon={LogOut} disabled={loading} onClick={() => handleAction('check-out', 'Check-Out')}>
                  Check Out
                </Button>
              </>
            )}
          </div>
        </section>
      )}

      {/* Current Status Display - Light background for employee/manager/hr/tl */}
      {canPerformAttendanceActions && myTodayRecord && (
        <div className={`p-3 rounded-xl border ${['SUPER_ADMIN', 'ADMIN'].includes(authUser?.role?.toUpperCase())
          ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white shadow-xl border-slate-700/50'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={`text-xs font-bold uppercase tracking-wider ${['SUPER_ADMIN', 'ADMIN'].includes(authUser?.role?.toUpperCase()) ? 'text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}>
                Current Status ({authUser?.name || 'Staff Member'})
              </span>
              {myTodayRecord.status === 'Away' || (myTodayRecord.breakStatus && myTodayRecord.breakStatus !== 'None') ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                  <Clock className="w-3.5 h-3.5" /> Away ({myTodayRecord.breakStatus})
                </span>
              ) : myTodayRecord.checkOut ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-500/20 text-slate-300 border border-slate-500/40">
                  <LogOut className="w-3.5 h-3.5" /> Shift Completed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" /> Active / On Duty
                </span>
              )}
            </div>
          </div>
        </div>
      )}



      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Active Present */}
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3">
          <div className="w-8 h-8 shrink-0 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
          </div>
          <div>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold block">
              On Duty Today
            </span>
            <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
              {presentCount} On Duty
            </span>
          </div>
        </div>

        {/* Away */}
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3">
          <div className="w-8 h-8 shrink-0 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold block">
              On Break Today
            </span>
            <span className="text-xl font-extrabold text-amber-700 dark:text-amber-300">
              {awayCount} Away
            </span>
          </div>
        </div>

        {/* Checked Out / Shift Ended */}
        <div className="p-4 rounded-2xl bg-slate-500/10 border border-slate-500/20 flex items-center gap-3">
          <div className="w-8 h-8 shrink-0 flex items-center justify-center text-slate-600 dark:text-slate-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold block">
              Shifts Completed Today
            </span>
            <span className="text-xl font-extrabold text-slate-700 dark:text-slate-300">
              {checkedOutCount} Checked Out
            </span>
          </div>
        </div>
      </div>

      {/* Monthly Attendance Summary (Houses Common Filter for all sections) */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-medium text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-primary-500" /> Monthly Attendance Summary
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500"
              aria-label="Select attendance month"
            />
            {isAdmin && (
              <div className="relative" ref={employeeDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsEmployeeDropdownOpen((prev) => !prev)}
                  className="flex items-center justify-between gap-2 min-w-[170px] max-w-[260px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer hover:border-slate-400 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-xs transition-all"
                  aria-haspopup="listbox"
                  aria-expanded={isEmployeeDropdownOpen}
                >
                  <span className="truncate">{selectedEmployeeLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${isEmployeeDropdownOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {isEmployeeDropdownOpen && (
                  <div className="absolute right-0 z-20 mt-1.5 w-72 max-w-[90vw] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden animate-slide-up">
                    {/* Search Input Box */}
                    <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                          ref={employeeSearchInputRef}
                          type="text"
                          value={employeeSearchQuery}
                          onChange={(e) => setEmployeeSearchQuery(e.target.value)}
                          placeholder="Search employee name or ID..."
                          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                        {employeeSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setEmployeeSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Employee List */}
                    <div
                      ref={employeeListRef}
                      className="max-h-48 overflow-y-auto overscroll-contain divide-y divide-slate-100/60 dark:divide-slate-800/40 p-1"
                    >
                      {/* "All Employees" option */}
                      {(!employeeSearchQuery || 'all employees'.includes(employeeSearchQuery.toLowerCase())) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEmployeeId('all');
                            setIsEmployeeDropdownOpen(false);
                            setEmployeeSearchQuery('');
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg text-left transition-colors ${selectedEmployeeId === 'all'
                              ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 font-bold'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                        >
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            <span>All Employees</span>
                          </div>
                          {selectedEmployeeId === 'all' && (
                            <Check className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                          )}
                        </button>
                      )}

                      {/* Filtered employee items */}
                      {filteredSearchEmployees.length === 0 && employeeSearchQuery && !'all employees'.includes(employeeSearchQuery.toLowerCase()) ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                          No employees matching "{employeeSearchQuery}"
                        </div>
                      ) : (
                        filteredSearchEmployees.map((emp) => {
                          const eid = getEmployeeId(emp);
                          const ename = getEmployeeName(emp);
                          const isSelected = String(selectedEmployeeId).trim().toLowerCase() === String(eid).trim().toLowerCase();
                          return (
                            <button
                              key={eid}
                              type="button"
                              onClick={() => {
                                setSelectedEmployeeId(eid);
                                setIsEmployeeDropdownOpen(false);
                                setEmployeeSearchQuery('');
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg text-left transition-colors ${isSelected
                                  ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 font-bold'
                                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Avatar name={ename} size="xs" />
                                <div className="truncate">
                                  <span className="block truncate font-medium text-slate-900 dark:text-slate-100">{ename}</span>
                                  <span className="block text-[10px] text-slate-400">{eid}</span>
                                </div>
                              </div>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 shrink-0 text-primary-600 dark:text-primary-400" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Working Days</th>
                <th className="py-3 px-4">Days Worked</th>
                <th className="py-3 px-4">Saturday / Sunday</th>
                <th className="py-3 px-4">Leave</th>
                <th className="py-3 px-4">Overtime Days</th>
                <th className="py-3 px-4">Overtime Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {monthlySummary.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-400">No employee data available for this summary.</td></tr>
              ) : paginatedMonthlySummary.map((summary) => (
                <tr key={summary.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">{summary.name}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{summary.workingDays}</td>
                  <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400">{summary.workedDays}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{summary.weekendDays}</td>
                  <td className="py-3 px-4 text-amber-600 dark:text-amber-400">{summary.leaveDays}</td>
                  <td className="py-3 px-4 font-semibold text-purple-600 dark:text-purple-400">{summary.overtimeDays}</td>
                  <td className="py-3 px-4 font-semibold text-amber-600 dark:text-amber-400">{summary.overtimeHours.toFixed(2)} hrs</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            currentPage={summaryPage}
            totalPages={summaryTotalPages}
            totalItems={summaryTotalItems}
            pageSize={summaryPageSize}
            onPageChange={goToSummaryPage}
          />
        </div>
      </div>

      {/* Workforce Attendance Table */}
      <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
          <h3 className="font-medium text-sm text-slate-900 dark:text-slate-100">
            {isAdmin ? 'Admin Workforce Attendance & Status Monitor' : 'My Personal Attendance & Break Logs'}
          </h3>
          <span className="text-xs text-slate-400">
            Persisted in database across page refreshes
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
            <tr>
              <th className="py-3.5 px-4">Employee</th>
              <th className="py-3.5 px-4">Date</th>
              <th className="py-3.5 px-4">Check-In</th>
              <th className="py-3.5 px-4">Check-Out</th>
              <th className="py-3.5 px-4">Break Time</th>
              <th className="py-3.5 px-4">Hours Logged</th>
              <th className="py-3.5 px-4 text-right">Status Indicator</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {filteredAttendance.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400 text-xs">
                  {selectedMonth !== 'all'
                    ? `No attendance records found for ${selectedMonth}.`
                    : 'No attendance records found. Use the buttons above to Check In, take breaks, or Check Out.'}
                </td>
              </tr>
            ) : (
              paginatedAttendance.map((rec) => {
                const recStatus = getAttendanceRecordStatus(rec);
                const isRecAway = recStatus === 'away';
                const isRecActive = recStatus === 'active';

                const recEmpId = String(rec.employeeId || rec.employee_id || '').trim().toLowerCase();
                const recDate = String(rec.date || rec.attendance_date || '').slice(0, 10);
                const isWkndOrHol = isWeekend(recDate) || holidayDates.has(recDate);
                const actualHours = Number(rec.hoursWorked || 0);
                const actualOT = isWkndOrHol ? actualHours : Math.max(actualHours - 8.0, 0);

                const approvedForDate = overtimeRequests
                  .filter((req) => {
                    const reqEmpId = String(req.employee_id || req.employeeId || '').trim().toLowerCase();
                    const reqDate = String(req.work_date || '').slice(0, 10);
                    return reqEmpId === recEmpId && reqDate === recDate && (req.status || '').toLowerCase() === 'approved';
                  })
                  .reduce((sum, req) => sum + Number(req.overtime_hours || 0), 0);

                const earnedOT = (rec.checkIn && rec.checkOut) ? Math.min(actualOT, approvedForDate) : 0;
                const unapprovedBalance = (rec.checkIn && rec.checkOut && actualOT > approvedForDate)
                  ? actualOT - approvedForDate
                  : 0;

                const parseBreakMins = (str) => {
                  if (!str || str === '-') return 0;
                  const s = String(str).toLowerCase();
                  const hrMatch = s.match(/([\d.]+)\s*(?:hr|hour)/);
                  const minMatch = s.match(/(\d+)\s*(?:min|m\b)/);
                  let total = 0;
                  if (hrMatch) total += parseFloat(hrMatch[1]) * 60;
                  if (minMatch) total += parseInt(minMatch[1], 10);
                  if (!hrMatch && !minMatch) {
                    const numMatch = s.match(/(\d+)/);
                    if (numMatch) total += parseInt(numMatch[1], 10);
                  }
                  return Math.round(total);
                };

                const mealMins = parseBreakMins(rec.mealTime);
                const shortMins = parseBreakMins(rec.shortBreakTime);
                const totalBreakMins = mealMins + shortMins;

                return (
                  <tr key={rec.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={rec.name} size="xs" />
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100 block">
                            {rec.name}
                          </span>
                          <span className="text-[10px] text-slate-400">{rec.employeeId}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{rec.date}</td>

                    <td className="py-3.5 px-4 font-mono font-medium text-slate-800 dark:text-slate-200">
                      {rec.checkIn || '-'}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-medium text-slate-800 dark:text-slate-200">
                      {rec.checkOut || '-'}
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      {totalBreakMins > 0 ? (
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {totalBreakMins >= 60 ? `${(totalBreakMins / 60).toFixed(1).replace(/\.0$/, '')} hrs (${totalBreakMins}m)` : `${totalBreakMins} mins`}
                          </span>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                            {mealMins > 0 && <span className="text-purple-600 dark:text-purple-400 font-medium">Meal {mealMins}m</span>}
                            {mealMins > 0 && shortMins > 0 && <span>•</span>}
                            {shortMins > 0 && <span className="text-amber-600 dark:text-amber-400 font-medium">Break {shortMins}m</span>}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                      {rec.hoursWorked ? `${rec.hoursWorked} hrs` : '-'}
                      {earnedOT > 0 && <span className="ml-2 text-amber-600">+{earnedOT.toFixed(2)} OT</span>}
                      {unapprovedBalance > 0 && (
                        <span
                          className="ml-2 text-[10px] font-semibold text-rose-500"
                          title="Extended hours exceed approved OT. Please raise a request for the balance hours with reason."
                        >
                          (+{unapprovedBalance.toFixed(2)} balance needed)
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {isRecAway ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          <span>Away ({rec.breakStatus || 'Break'})</span>
                        </span>
                      ) : isRecActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <Badge variant="neutral" size="sm" dot={false}>
                          {rec.checkOut ? 'Checked Out' : (rec.status || 'Checked Out')}
                        </Badge>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <Pagination
          currentPage={attendancePage}
          totalPages={attendanceTotalPages}
          totalItems={attendanceTotalItems}
          pageSize={attendancePageSize}
          onPageChange={goToAttendancePage}
        />
      </div>

      <div id="overtime" className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm overflow-hidden scroll-mt-24">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-medium text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileClock className="w-4 h-4 text-indigo-500" /> Overtime Requests
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-medium">
              {filteredOvertimeRequests.length} request{filteredOvertimeRequests.length === 1 ? '' : 's'}
            </span>
            {canRequestOvertime && (
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => setIsOvertimeModalOpen(true)}
              >
                Apply Overtime
              </Button>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">OT Hours</th>
                <th className="py-3 px-4">Work / Reason</th>
                <th className="py-3 px-4">Status</th>
                {isAdminReviewer && <th className="py-3 px-4 text-right">Review Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredOvertimeRequests.length === 0 ? (
                <tr>
                  <td colSpan={isAdminReviewer ? 6 : 5} className="py-8 text-center text-slate-400">
                    {selectedMonth !== 'all'
                      ? `No overtime requests found for ${selectedMonth}.`
                      : 'No overtime requests found.'}
                  </td>
                </tr>
              ) : (
                paginatedOvertimeRequests.map((request) => {
                  const statusNormalized = (request.status || 'Pending').toLowerCase();
                  const statusVariant =
                    statusNormalized === 'approved'
                      ? 'success'
                      : statusNormalized === 'rejected'
                        ? 'danger'
                        : 'warning';

                  const isMgmt = isRequestFromManagement(request);
                  const applicantRole = getApplicantRole(request);
                  const userCanReview = canReviewRequest(request);
                  const isSelfRequest = loggedUserEmpId && request.employee_id && loggedUserEmpId.toString().toLowerCase() === request.employee_id.toString().toLowerCase();

                  return (
                    <tr key={request.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 flex-wrap">
                          <span>{request.employee_name}</span>
                          {isMgmt ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                              {applicantRole}
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                              Employee
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {request.employee_id}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                        {request.work_date}
                      </td>
                      <td className="py-3 px-4 font-semibold text-amber-600 dark:text-amber-400">
                        {Number(request.overtime_hours || 0) > 0 ? `${request.overtime_hours} hrs` : '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs break-words">
                        {request.reason}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={statusVariant} size="sm">
                          {request.status || 'Pending'}
                        </Badge>
                      </td>
                      {isAdminReviewer && (
                        <td className="py-3 px-4 text-right">
                          {request.status === 'Pending' ? (
                            userCanReview ? (
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => updateOvertimeStatus(request.id, 'Approved')}
                                  className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border border-emerald-500/30 transition-all"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => updateOvertimeStatus(request.id, 'Rejected')}
                                  className="px-2.5 py-1 rounded-md text-xs font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 border border-rose-500/30 transition-all"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : isMgmt && !isPureAdmin ? (
                              <span className="text-amber-600 dark:text-amber-400 text-[11px] font-semibold">
                                Admin Approval Only
                              </span>
                            ) : isSelfRequest ? (
                              <span className="text-slate-400 text-[11px] italic">
                                Your Request
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">-</span>
                            )
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">Reviewed</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          <Pagination
            currentPage={overtimePage}
            totalPages={overtimeTotalPages}
            totalItems={overtimeTotalItems}
            pageSize={overtimePageSize}
            onPageChange={goToOvertimePage}
          />
        </div>
      </div>

      {/* Apply Overtime Modal (available to employees, managers, TLs, and HR) */}
      {canRequestOvertime && (
      <Modal
          isOpen={isOvertimeModalOpen}
          onClose={() => { setOvertimeError(''); setIsOvertimeModalOpen(false); }}
          title="Apply for Overtime Request"
          subtitle="Submit before working overtime. Employee requests can be reviewed by management; management requests require Admin approval."
          maxWidth="max-w-lg"
        >
          <form onSubmit={submitOvertimeRequest} className="space-y-4">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Applicant:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {authUser?.name || 'Employee'} ({authUser?.employee_id || authUser?.id || authUser?.username})
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Overtime Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                min={getLocalDateString()}
                value={overtimeDate}
                onChange={(e) => setOvertimeDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Overtime request must be submitted in advance on or before the work date.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Estimated Overtime Hours <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="12"
                required
                value={overtimeHours}
                onChange={(e) => setOvertimeHours(e.target.value)}
                placeholder="e.g. 2.0"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Work Details / Reason for Overtime <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                minLength={3}
                value={overtimeWork}
                onChange={(e) => setOvertimeWork(e.target.value)}
                placeholder="Describe the specific work, tasks, or deliverables to be completed during overtime..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2">
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <span>
                <strong>Important:</strong> Overtime requests require approval from Manager, Team Lead (TL), or Admin before you can perform overtime work or check in on weekends/holidays.
              </span>
            </div>

            {overtimeError && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span className="flex-1 font-medium">{overtimeError}</span>
                <button
                  type="button"
                  onClick={() => setOvertimeError('')}
                  className="text-rose-400 hover:text-rose-600 dark:hover:text-rose-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => { setOvertimeError(''); setIsOvertimeModalOpen(false); }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                isLoading={submittingOvertime}
                icon={Plus}
              >
                Submit Request
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* In-Page Overtime Submission Success Popup Dialog */}
      {overtimeSuccess && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-fade-in"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
            onClick={() => setOvertimeSuccess(null)}
          />

          {/* Modal Card */}
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200/80 dark:border-slate-800 text-center z-10 flex flex-col items-center animate-slide-up">
            {/* Top Close Button */}
            <button
              type="button"
              onClick={() => setOvertimeSuccess(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Glowing Success Icon */}
            <div className="relative mb-4 mt-1">
              <div className="w-16 h-16 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/15">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-indigo-500 border-2 border-white dark:border-slate-900 flex items-center justify-center text-white">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            </div>

            {/* Headings */}
            <h3 className="text-xl font-medium text-slate-900 dark:text-slate-100 mb-1">
              Overtime Request Submitted!
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5 max-w-xs">
              Your advance overtime pre-approval request has been recorded and submitted for manager/admin approval.
            </p>

            {/* Details Summary Card */}
            <div className="w-full bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 mb-6 text-left space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Scheduled Date:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {overtimeSuccess.work_date}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-medium">Requested Hours:</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {overtimeSuccess.overtime_hours} hrs
                </span>
              </div>
              <div className="flex justify-between items-start gap-2">
                <span className="text-slate-400 font-medium shrink-0">Work Details:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300 text-right truncate max-w-[220px]">
                  {overtimeSuccess.reason}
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
              className="w-full justify-center text-sm font-semibold shadow-lg shadow-indigo-500/25 py-2.5 bg-indigo-600 hover:bg-indigo-700"
              onClick={() => setOvertimeSuccess(null)}
            >
              OK
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;

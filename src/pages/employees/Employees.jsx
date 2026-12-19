import React, { useEffect, useState } from 'react';
import { useSearchParams, useLocation, useParams, Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import api from "../../services/api";
import EmployeeFilters from '../../components/employees/EmployeeFilters';
import EmployeeTable from '../../components/employees/EmployeeTable';
import EmployeeCard from '../../components/employees/EmployeeCard';
import EmployeeForm from '../../components/employees/EmployeeForm';
import EmployeeProfile from '../../components/employees/EmployeeProfile';
import CredentialsModal from '../../components/employees/CredentialsModal';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { Users, Key, RefreshCw } from '@/icons/pageIcons';
import {
  setEmployees,
  setLoading,
  setError,
  addEmployee,
  updateEmployee,
  resetEmployeePassword,
  setFilterDepartment,
  setFilterRole,
  setFilterPosition,
  setSearchQuery,
} from '../../store/slices/employeeSlice';
import { downloadCSV, getDatesInRange } from '../../utils/helpers';
import employeeService from '../../services/employeeService';
import { taskService } from '../../services/taskService';
import { exportEmployeeDirectoryPDF } from '../../utils/exportEmployeeDirectoryPDF';
import { usePagination } from '../../hooks/usePagination';
import PageSkeleton from '../../components/common/PageSkeleton';
import { usePermissions } from '../../context/PermissionContext';
import { POSITIONS } from '../../utils/constants';

export const Employees = ({ adminPanel = false }) => {
  const dispatch = useDispatch();
  const { permissions } = usePermissions();

  useEffect(() => {

    const fetchEmployees = async () => {

      dispatch(setLoading(true));

      try {

        const data = await api.get('/api/employees/');

        console.log("Employees from backend:", data);

        const ADMIN_IDS = ['super_admin', 'superadmin', '0', 'super administrator'];
        const isSuperAdminEmployee = (emp) => {
          if (!emp) return false;
          const eid = String(emp.employee_id || emp.empId || emp.id || '').trim().toLowerCase();
          const role = String(emp.job_role || emp.role || emp.jobTitle || '').toUpperCase().replace(/[\s_-]/g, '');
          const email = String(emp.corporate_email || emp.email || '').trim().toLowerCase();
          return ADMIN_IDS.includes(eid) || ['SUPERADMIN', 'SUPERADMINISTRATOR'].includes(role) || email === 'admin@mpx.com';
        };
        const isAdminEmployee = (emp) => String(emp?.job_role || emp?.role || emp?.jobTitle || '').trim().toUpperCase() === 'ADMIN';

        const employees = (Array.isArray(data) ? data : [])
          .filter((emp) => !isSuperAdminEmployee(emp) && (adminPanel ? isAdminEmployee(emp) : !isAdminEmployee(emp)))
          .map((employee) => {
          // Use backend temporary_password only if present (do not fabricate a random password when already changed)
          const tempPassword = employee.temporary_password || "";

          // Get role-based permissions
          const roleKey = (employee.job_role || "Employee").toUpperCase();
          const formattedRole = roleKey === 'TEAM_LEAD' ? 'TL' : roleKey;
          const rolePerms = permissions[formattedRole] || permissions['EMPLOYEE'] || {};

          // Map permission keys to display module names (uppercase as shown in UI)
          const permissionToModuleMap = {
            dashboard: 'DASHBOARD',
            employees: 'EMPLOYEES',
            attendance: 'ATTENDANCE',
            leave: 'LEAVE',
            leave_approval: 'LEAVE_APPROVAL',
            tasks: 'TASKS',
            sprint: 'SPRINT',
            projects: 'PROJECTS',
            customers: 'CUSTOMERS',
            finance: 'FINANCE',
            products: 'PRODUCTS',
            salary: 'SALARY',
            reports: 'REPORTS',
            calendar: 'CALENDAR',
            messages: 'MESSAGES',
            notifications: 'NOTIFICATIONS',
            profile: 'PROFILE',
            settings: 'SETTINGS',
          };

          const dynamicModules = Object.entries(rolePerms)
            .filter(([_, isAllowed]) => isAllowed)
            .map(([key]) => permissionToModuleMap[key] || key.toUpperCase());

          const joinDate = employee.join_date || (employee.created_at ? employee.created_at.split('T')[0] : '');

          return {
            id: employee.employee_id,
            empId: employee.employee_id,

            name: employee.full_name,

            email: employee.corporate_email,

            loginEmail: employee.corporate_email,
            personalEmail: employee.personal_email || "",

            role: employee.job_role,

            jobTitle: employee.position || '',
            position: employee.position || '',

            department: employee.department || "",

            phone: employee.contact_phone || "",

            location: employee.location || "",
            country: employee.country || "",

            salary: employee.annual_salary || 0,

            status: employee.employment_status || "Active",

            avatar: employee.avatar || "",

            password: tempPassword,
            passwordChanged: Boolean(employee.password_changed),

            joinDate: joinDate,
            createdAt: employee.created_at || '',
            attendanceRate: employee.attendance_rate !== undefined ? employee.attendance_rate : 0,
            totalAttendanceDays: employee.total_attendance_days || 0,
            presentDays: employee.present_days || 0,
            monthlyAttendance: Array.isArray(employee.monthly_attendance) ? employee.monthly_attendance : [],
            performanceScore: employee.performance_score !== undefined ? employee.performance_score : (employee.kpi_score || 0),
            kpiScore: employee.kpi_score !== undefined ? employee.kpi_score : (employee.performance_score || 0),
            performanceRating: employee.performance_rating || '',

            allowedModules: dynamicModules.length > 0
              ? dynamicModules
              : ["tasks", "attendance", "leave", "calendar", "messages", "profile"]
          };
        });

        dispatch(setEmployees(employees));

      } catch (error) {

        console.error(
          "Employee fetch error:",
          error
        );

        dispatch(setError(error.message));

      } finally {

        dispatch(setLoading(false));

      }

    };

    fetchEmployees();

  }, [dispatch, adminPanel]);
  const { employees, filterDepartment, filterRole, filterPosition, searchQuery, loading } = useSelector((state) => state.employees);
  const user = useSelector((state) => state.auth?.user);
  const [leavesMap, setLeavesMap] = useState({});

  useEffect(() => {
    const fetchLeaves = async () => {
      try {
        let allLeaves = [];
        try {
          const lData = await employeeService.getLeaves();
          if (Array.isArray(lData)) allLeaves = lData;
        } catch (e) {}

        let allTasks = [];
        try {
          const tData = await taskService.getTasks();
          if (Array.isArray(tData)) allTasks.push(...tData);
        } catch (e) {}

        try {
          const savedTasks = localStorage.getItem('mpx_sprint_tasks') || localStorage.getItem('mpx_tasks');
          if (savedTasks) {
            const parsed = JSON.parse(savedTasks);
            if (Array.isArray(parsed)) allTasks.push(...parsed);
          }
        } catch (e) {}

        const map = {};
        const registerLeave = (empIdentifier, leaveItem) => {
          if (!empIdentifier) return;
          const k = String(empIdentifier).toLowerCase().trim();
          if (!map[k]) map[k] = [];
          map[k].push(leaveItem);
        };

        allLeaves.forEach((l) => {
          if (['rejected', 'cancelled'].includes((l.status || '').toLowerCase())) return;
          const item = {
            id: l.id,
            type: l.type || l.leave_type || 'Leave',
            startDate: l.startDate || l.start_date,
            endDate: l.endDate || l.end_date,
            days: l.days || l.duration || 1,
            reason: l.reason,
            status: l.status || 'approved',
            dates: l.leaveDates || [],
          };
          if (l.employeeId) registerLeave(l.employeeId, item);
          if (l.employeeName) registerLeave(l.employeeName, item);
          if (l.employeeEmail) registerLeave(l.employeeEmail, item);
        });

        allTasks.forEach((t) => {
          const emp = t.employee || t.assignee || t.assigned_employee;
          if (!emp || emp === 'Unassigned') return;
          const raw = t.leaveDates || t.leave_dates;
          let datesArr = [];
          if (Array.isArray(raw)) datesArr = raw;
          else if (typeof raw === 'string') {
            try { datesArr = JSON.parse(raw); } catch {}
          }
          if (datesArr.length > 0) {
            const cleanDates = datesArr.map((d) => String(d).slice(0, 10)).filter(Boolean);
            const item = {
              id: `SPRINT-${emp}-${cleanDates[0]}`,
              type: 'Sprint Leave',
              startDate: cleanDates[0],
              endDate: cleanDates[cleanDates.length - 1],
              days: cleanDates.length,
              reason: 'Scheduled sprint leave days',
              status: 'approved',
              dates: cleanDates,
            };
            registerLeave(emp, item);
            if (t.assigned_employee_id) registerLeave(t.assigned_employee_id, item);
          }
        });

        setLeavesMap(map);
      } catch (err) {
        console.warn('Failed to load leave records for employees:', err);
      }
    };

    fetchLeaves();
    window.addEventListener('mpx_leaves_updated', fetchLeaves);
    window.addEventListener('mpx_tasks_updated', fetchLeaves);
    return () => {
      window.removeEventListener('mpx_leaves_updated', fetchLeaves);
      window.removeEventListener('mpx_tasks_updated', fetchLeaves);
    };
  }, []);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';
  const isManager = userRole === 'MANAGER';

  if (userRole === 'EMPLOYEE') {
    return <Navigate to="/unauthorized" replace />;
  }

  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [credentialsEmployee, setCredentialsEmployee] = useState(null);
  const [submittedRequest, setSubmittedRequest] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const params = useParams();

  const editParam = searchParams.get('edit') || params.id || location.state?.editEmployeeId;

  // Auto-open Edit Employee modal when navigated with edit parameter / state
  useEffect(() => {
    // 1. If full employee object was passed via route state, open immediately
    if (location.state?.employee && !editingEmployee) {
      setEditingEmployee(location.state.employee);
      return;
    }

    if (!editParam || editingEmployee) return;

    const targetStr = String(editParam).trim().toLowerCase();

    // 2. Try finding in already loaded employees store
    if (employees && employees.length > 0) {
      const found = employees.find(
        (e) =>
          String(e.id || '').trim().toLowerCase() === targetStr ||
          String(e.empId || '').trim().toLowerCase() === targetStr ||
          String(e.employee_id || '').trim().toLowerCase() === targetStr ||
          String(e.name || '').trim().toLowerCase() === targetStr ||
          String(e.full_name || '').trim().toLowerCase() === targetStr
      );
      if (found) {
        setEditingEmployee(found);
        return;
      }
    }

    // 3. Fallback: fetch directly from backend API by ID or search
    api.get(`/api/employees/${encodeURIComponent(editParam)}`)
      .then((res) => {
        const emp = res?.employee || res;
        if (emp && (emp.id || emp.employee_id)) {
          setEditingEmployee(emp);
        }
      })
      .catch(() => {
        api.get('/api/employees/').then((all) => {
          const list = Array.isArray(all) ? all : (all?.data || []);
          const match = list.find((e) =>
            String(e.full_name || e.name || '').trim().toLowerCase() === targetStr ||
            String(e.employee_id || e.id || '').trim().toLowerCase() === targetStr
          );
          if (match) setEditingEmployee(match);
        }).catch(() => {});
      });
  }, [editParam, employees, location.state]);

  const handleCloseEdit = () => {
    setEditingEmployee(null);
    if (searchParams.get('edit')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('edit');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const enrichedEmployees = React.useMemo(() => {
    return employees.map((emp) => {
      const keys = [
        String(emp.id || '').toLowerCase().trim(),
        String(emp.empId || '').toLowerCase().trim(),
        String(emp.name || '').toLowerCase().trim(),
        String(emp.email || '').toLowerCase().trim(),
      ].filter(Boolean);

      let empLeaves = [];
      const seenIds = new Set();
      keys.forEach((k) => {
        const list = leavesMap[k] || [];
        list.forEach((l) => {
          const lKey = `${l.startDate}_${l.endDate}_${l.type}`;
          if (!seenIds.has(lKey)) {
            seenIds.add(lKey);
            empLeaves.push(l);
          }
        });
      });

      const datesSet = new Set();
      empLeaves.forEach((l) => {
        if (Array.isArray(l.dates) && l.dates.length > 0) {
          l.dates.forEach((d) => datesSet.add(d));
        } else if (l.startDate) {
          const s = l.startDate;
          const e = l.endDate || s;
          const r = getDatesInRange(s, e);
          r.forEach((d) => datesSet.add(d));
        }
      });

      const sortedDates = Array.from(datesSet).sort();
      let leaveSummary = '';
      if (sortedDates.length === 1) {
        leaveSummary = sortedDates[0];
      } else if (sortedDates.length > 1) {
        const first = sortedDates[0];
        const last = sortedDates[sortedDates.length - 1];
        leaveSummary = `${first} to ${last} (${sortedDates.length}d)`;
      }

      const activeLeaveType = empLeaves.length > 0 ? empLeaves[0].type : '';

      return {
        ...emp,
        leaves: empLeaves,
        leaveDates: sortedDates,
        leaveSummary,
        activeLeaveType,
      };
    });
  }, [employees, leavesMap]);

  // Filter employees
  const filteredEmployees = enrichedEmployees.filter((emp) => {
    const eid = String(emp.employee_id || emp.empId || emp.id || '').trim().toLowerCase();
    const role = String(emp.role || emp.job_role || emp.jobTitle || '').toUpperCase().replace(/[\s_-]/g, '');
    const email = String(emp.email || emp.corporate_email || '').trim().toLowerCase();
    const isAdminEmployee = role === 'ADMIN';
    const isSuperAdminEmployee = ['super_admin', 'superadmin', '0', 'super administrator'].includes(eid) || ['SUPERADMIN', 'SUPERADMINISTRATOR'].includes(role) || email === 'admin@mpx.com';
    if (isSuperAdminEmployee || (adminPanel ? !isAdminEmployee : isAdminEmployee)) {
      return false;
    }

    const matchesDept =
      filterDepartment === 'All' ||
      filterDepartment === 'All Departments' ||
      String(emp.department || '').toLowerCase() === filterDepartment.toLowerCase();
    const matchesRole = filterRole === 'All' || filterRole === 'All Roles' || String(emp.role || emp.job_role || '').toLowerCase() === filterRole.toLowerCase();
    const empPosition = String(emp.position || emp.job_title || emp.department || '').trim();
    const matchesPosition = filterPosition === 'All' || filterPosition === 'All Positions' || empPosition.toLowerCase() === filterPosition.toLowerCase();

    const q = searchQuery.toLowerCase();
    const matchesSearch =
      String(emp.empId || emp.id || '').toLowerCase().includes(q) ||
      (emp.name || '').toLowerCase().includes(q) ||
      (emp.email || '').toLowerCase().includes(q) ||
      (emp.role || '').toLowerCase().includes(q) ||
      (emp.location || '').toLowerCase().includes(q) ||
      (emp.country || '').toLowerCase().includes(q);

    return matchesDept && matchesRole && matchesPosition && matchesSearch;
  });

  const uniqueValues = (values) => [...new Set(values.map((value) => String(value || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const roleOptions = uniqueValues(employees.map((emp) => emp.role || emp.job_role));
  const departmentOptions = uniqueValues(employees.map((emp) => emp.department));
  const positionOptions = uniqueValues([...POSITIONS, ...employees.map((emp) => emp.position || emp.job_title)]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(filteredEmployees, 8);

  const handleCreate = async (data) => {
    if (!isAdmin && !isManager) {
      alert('Access denied: Only administrators and managers can add employees.');
      return;
    }

    try {

      const employeeData = {
        employee_id: data.empId?.trim(),

        full_name: data.name?.trim(),

        corporate_email: data.email?.trim().toLowerCase(),

        job_role: data.role,

        department: data.department,

        position: data.position,

        contact_phone: data.phone || '',

        location: data.location || '',

        country: data.country || '',

        annual_salary: Number(data.salary) || 0,

        employment_status: data.status || 'Active',

        avatar: data.avatar || '',
        personal_email: data.personalEmail || ''
      };

      console.log("Creating employee:", employeeData);

      const response = await api.post(
        '/api/employees/',
        employeeData
      );

      if (isManager) {
        setIsAddModalOpen(false);
        const pendingEmployee = response.employee || {};
        const requestView = {
          ...data,
          ...pendingEmployee,
          id: pendingEmployee.employee_id || employeeData.employee_id,
          empId: pendingEmployee.employee_id || employeeData.employee_id,
          name: pendingEmployee.full_name || employeeData.full_name,
          email: pendingEmployee.corporate_email || employeeData.corporate_email,
          role: pendingEmployee.job_role || employeeData.job_role,
          department: pendingEmployee.department || employeeData.department,
          position: pendingEmployee.position || employeeData.position,
          status: pendingEmployee.employment_status || 'Pending Approval',
        };
        dispatch(addEmployee(requestView));
        setSubmittedRequest(requestView);
        return;
      }

      console.log(
        "Employee created successfully:",
        response
      );

      const empDetails = response.employee || {};
      const createdJoinDate = empDetails.join_date || (empDetails.created_at ? empDetails.created_at.split('T')[0] : new Date().toISOString().split('T')[0]);

      const resolvedEmpId = response.employee?.employee_id || employeeData.employee_id;

      const fullEmployee = {

        ...data,

        id: resolvedEmpId,

        empId: resolvedEmpId,

        name: employeeData.full_name,

        email: employeeData.corporate_email,

        loginEmail: employeeData.corporate_email,
        personalEmail: employeeData.personal_email,

        role: employeeData.job_role,

        jobTitle: employeeData.position,
        position: employeeData.position,

        department: employeeData.department,

        phone: employeeData.contact_phone,

        location: employeeData.location,
        country: employeeData.country,

        salary: employeeData.annual_salary,

        status: employeeData.employment_status,

        avatar: employeeData.avatar,

        joinDate: createdJoinDate,
        createdAt: empDetails.created_at || new Date().toISOString(),
        attendanceRate: empDetails.attendance_rate !== undefined ? empDetails.attendance_rate : 0,
        totalAttendanceDays: empDetails.total_attendance_days || 0,
        presentDays: empDetails.present_days || 0,
        performanceScore: empDetails.performance_score !== undefined ? empDetails.performance_score : 0,
        kpiScore: empDetails.kpi_score !== undefined ? empDetails.kpi_score : 0,
        performanceRating: empDetails.performance_rating || 'New Joiner',

        password:
          response.login_credentials?.temporary_password,

        allowedModules: data.permissions
          ? Object.keys(data.permissions).filter((k) => data.permissions[k])
          : [
            "tasks",
            "attendance",
            "leave",
            "calendar",
            "messages",
            "profile",
            "projects"
          ]
      };

      // Update frontend Redux
      dispatch(addEmployee(fullEmployee));

      // Close Add Employee modal
      setIsAddModalOpen(false);

      // Show credentials generated by BACKEND
      setCredentialsEmployee(fullEmployee);

    } catch (error) {

      console.error(
        "Employee creation failed:",
        error
      );

      alert(
        error.message ||
        "Failed to create employee"
      );
    }
  };
  const handleUpdate = async (data) => {

    try {

      const employeeId =
        data.empId ||
        data.employee_id ||
        data.id;

      const employeeData = {
        employee_id: employeeId,

        full_name:
          data.name?.trim() ||
          data.full_name?.trim(),

        corporate_email:
          data.email?.trim().toLowerCase() ||
          data.corporate_email?.trim().toLowerCase(),

        job_role:
          data.role ||
          data.job_role,

        department:
          data.department,

        position:
          data.position,

        contact_phone:
          data.phone ||
          data.contact_phone ||
          "",

        location:
          data.location || "",

        country:
          data.country || "",

        annual_salary:
          Number(data.salary) || 0,

        employment_status:
          data.status || "Active",

        status_change_notes: data.statusChangeNotes || null,

        avatar: data.avatar || "",
        personal_email: data.personalEmail || ""
      };

      console.log("Updating employee:", employeeData);

      const response = await api.put(
        `/api/employees/${employeeId}`,
        employeeData
      );

      console.log(
        "Employee updated successfully:",
        response
      );

      const existing = employees.find(e => e.id === employeeId || e.empId === employeeId) || {};
      const updatedDetails = response.employee || {};

      // Update Redux only after backend update succeeds
      dispatch(
        updateEmployee({
          ...existing,
          ...data,

          id: employeeId,
          empId: employeeId,

          name: employeeData.full_name,
          email: employeeData.corporate_email,
          loginEmail: employeeData.corporate_email,
          personalEmail: employeeData.personal_email,

          role: employeeData.job_role,
          jobTitle: employeeData.position,
          position: employeeData.position,

          department: employeeData.department,
          phone: employeeData.contact_phone,
          location: employeeData.location,

          salary: employeeData.annual_salary,
          status: employeeData.employment_status,
          avatar: employeeData.avatar,

          joinDate: updatedDetails.join_date || existing.joinDate,
          createdAt: updatedDetails.created_at || existing.createdAt,
          attendanceRate: updatedDetails.attendance_rate !== undefined ? updatedDetails.attendance_rate : existing.attendanceRate,
          totalAttendanceDays: updatedDetails.total_attendance_days !== undefined ? updatedDetails.total_attendance_days : existing.totalAttendanceDays,
          presentDays: updatedDetails.present_days !== undefined ? updatedDetails.present_days : existing.presentDays,
          performanceScore: updatedDetails.performance_score !== undefined ? updatedDetails.performance_score : existing.performanceScore,
          kpiScore: updatedDetails.kpi_score !== undefined ? updatedDetails.kpi_score : existing.kpiScore,
          performanceRating: updatedDetails.performance_rating || existing.performanceRating,
        })
      );

      if (String(existing.status || '').trim().toLowerCase() !== String(employeeData.employment_status || '').trim().toLowerCase()) {
        window.dispatchEvent(new CustomEvent('mpx_employee_status_updated', { detail: { employeeId } }));
      }

      handleCloseEdit();

    } catch (error) {

      console.error(
        "Employee update failed:",
        error
      );

      alert(
        error.message ||
        "Failed to update employee"
      );
    }
  };

  const handleResetPassword = async (id, newPass) => {
    try {
      const res = await api.post(`/api/employees/${id}/reset-password`, { new_password: newPass });
      const finalPass = res.temporary_password || newPass;
      dispatch(resetEmployeePassword({ id, newPassword: finalPass }));
      setCredentialsEmployee(prev => prev ? { ...prev, password: finalPass, passwordChanged: false } : null);
      return finalPass;
    } catch (err) {
      console.error('Failed to reset password in backend:', err);
      dispatch(resetEmployeePassword({ id, newPassword: newPass }));
      return newPass;
    }
  };

  const handleExportPDF = async () => {
    await exportEmployeeDirectoryPDF(filteredEmployees);
  };

  if (loading && employees.length === 0) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex w-full items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            {adminPanel ? 'Admin Panel' : 'Workforce & Access Management'}
            </h1>
          </div>
          {isAdmin && <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white" onClick={() => setIsAddModalOpen(true)}>Add Employee</button>}
        </div>
      </div>

      {/* Filters & Action bar */}
      <EmployeeFilters
        searchQuery={searchQuery}
        onSearchChange={(val) => dispatch(setSearchQuery(val))}
        department={filterDepartment}
        onDepartmentChange={(val) => dispatch(setFilterDepartment(val))}
        role={filterRole}
        onRoleChange={(val) => dispatch(setFilterRole(val))}
        roles={roleOptions}
        position={filterPosition}
        onPositionChange={(val) => dispatch(setFilterPosition(val))}
        positions={positionOptions}
        departments={departmentOptions}
        showAttributeFilters={!adminPanel}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onExportPDF={handleExportPDF}
      />

      {/* Main Content */}
      {paginatedData.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No employees found"
          description={
            (isAdmin || isManager)
              ? "Provision your first employee to generate their portal login credentials."
              : "No employee records found matching your filters."
          }
          actionLabel={isAdmin ? "Provision New Employee" : undefined}
          onAction={isAdmin ? () => setIsAddModalOpen(true) : undefined}
        />
      ) : viewMode === 'table' ? (
        <div className="space-y-4">
          <EmployeeTable
            employees={paginatedData}
            onView={(emp) => setViewingEmployee(emp)}
            onEdit={(emp) => setEditingEmployee(emp)}
            onCredentials={(emp) => setCredentialsEmployee(emp)}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={goToPage}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedData.map((emp) => (
              <EmployeeCard
                key={emp.id}
                employee={emp}
                onView={(item) => setViewingEmployee(item)}
                onEdit={(item) => setEditingEmployee(item)}
                onCredentials={(item) => setCredentialsEmployee(item)}
              />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={goToPage}
          />
        </div>
      )}

      {/* Add Employee Modal */}
      {(isAdmin || isManager) && (
        <Modal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          title={isManager ? "Submit Employee for Approval" : "Provision New Employee Member"}
        >
          <EmployeeForm
            onSubmit={handleCreate}
            onCancel={() => setIsAddModalOpen(false)}
          />
        </Modal>
      )}

      {/* Edit Employee Modal */}
      <Modal
        isOpen={!!editingEmployee}
        onClose={handleCloseEdit}
        closeOnBackdropClick={false}
        title="Edit Employee & Access"
        subtitle={`Updating record for ${editingEmployee?.name || editingEmployee?.full_name || ''}`}
      >
        <EmployeeForm
          initialData={editingEmployee}
          onSubmit={handleUpdate}
          onCancel={handleCloseEdit}
        />
      </Modal>

      <Modal
        isOpen={!!submittedRequest}
        onClose={() => setSubmittedRequest(null)}
        title="Employee request submitted"
        subtitle="Your request has been sent to the Admin for approval."
        maxWidth="max-w-md"
      >
        <div className="space-y-5 p-5 sm:p-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            <p className="font-semibold">{submittedRequest?.name || 'Employee'} added to the approval queue.</p>
            <p className="mt-1">Login access and credentials will be sent after the Admin approves this request.</p>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => setSubmittedRequest(null)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Done</button>
          </div>
        </div>
      </Modal>

      {/* Employee Profile Modal */}
      <Modal
        isOpen={!!viewingEmployee}
        onClose={() => setViewingEmployee(null)}
        title="Employee Profile"
        maxWidth="max-w-4xl"
      >
        <EmployeeProfile
          employee={viewingEmployee}
          onEdit={(emp) => {
            setViewingEmployee(null);
            setEditingEmployee(emp || viewingEmployee);
          }}
          onClose={() => setViewingEmployee(null)}
        />
      </Modal>

      {/* View / Copy Credentials Modal */}
      <CredentialsModal
        isOpen={!!credentialsEmployee}
        employee={credentialsEmployee}
        onClose={() => setCredentialsEmployee(null)}
        onResetPassword={handleResetPassword}
      />

    </div>
  );
};

export default Employees;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import EmployeeForm from '../../components/employees/EmployeeForm';
import CredentialsModal from '../../components/employees/CredentialsModal';
import Modal from '../../components/common/Modal';
import { addEmployee, resetEmployeePassword } from '../../store/slices/employeeSlice';
import { usePermissions } from '../../context/PermissionContext';
import { generateNextEmployeeId } from '../../utils/helpers';
import api from '../../services/api';

const EMPTY_ARRAY = [];

export const AddEmployee = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth?.user);
  const employeesList = useSelector((state) => state.employees?.employees) || EMPTY_ARRAY;
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';
  const isManager = userRole === 'MANAGER';
  const canSubmitEmployee = isAdmin || isManager;

  const [createdEmployee, setCreatedEmployee] = useState(null);
  const [submittedRequest, setSubmittedRequest] = useState(null);
  const { permissions } = usePermissions();

  useEffect(() => {
    if (!canSubmitEmployee) {
      navigate('/unauthorized', { replace: true });
    }
  }, [canSubmitEmployee, navigate]);

  if (!canSubmitEmployee) {
    return null;
  }

  const handleCreate = async (data) => {
    const rawId = data.empId?.trim() || data.id || '';
    const finalId = (!rawId || rawId === 'MPX-EMP-0')
      ? generateNextEmployeeId(employeesList)
      : rawId;

    const payload = {
      employee_id: finalId,
      full_name: data.name?.trim() || '',
      corporate_email: (data.email || '').trim().toLowerCase(),
      personal_email: (data.personalEmail || data.personal_email || '').trim(),
      job_role: data.role,
      department: data.department,
      position: data.position,
      contact_phone: data.phone || '',
      location: data.location || '',
      country: data.country || '',
      annual_salary: Number(data.salary) || 0,
      employment_status: data.status || 'Active',
      avatar: data.avatar || '',
    };

    try {
      const result = await api.post('/api/employees/', payload);
      console.log("Employee created successfully:", result);

      if (isManager) {
        setSubmittedRequest(result.employee || payload);
        return;
      }

      let roleKey = (data.role || "Employee").toUpperCase();
      if (roleKey === 'TEAM_LEAD') {
        roleKey = 'TL';
      }
      
      const rolePerms = permissions[roleKey] || permissions['EMPLOYEE'] || {};
      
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

      const fullEmployee = {
        ...data,
        id: finalId,
        empId: finalId,
        name: payload.full_name,
        email: payload.corporate_email,
        corporate_email: payload.corporate_email,
        personalEmail: payload.personal_email,
        personal_email: payload.personal_email,
        loginEmail: result.login_credentials?.username || payload.corporate_email,
        password: result.login_credentials?.temporary_password || "",
        role: data.role,
        allowedModules: dynamicModules.length > 0 
          ? dynamicModules 
          : ["tasks", "attendance", "leave", "calendar", "messages", "profile"],
      };

      dispatch(addEmployee(fullEmployee));
      setCreatedEmployee(fullEmployee);

    } catch (error) {
      console.error("Employee creation error:", error);
      alert(error.message || "Failed to create employee");
    }
  };

  const handleCloseModal = () => {
    const createdAdmin = userRole === 'SUPER_ADMIN' && String(createdEmployee?.role || '').toUpperCase() === 'ADMIN';
    setCreatedEmployee(null);
    navigate(createdAdmin ? '/employees/admin-panel' : '/employees');
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-5 animate-fade-in pb-12">
      <div>
        <h1 className="text-base sm:text-lg lg:text-xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          {isManager ? 'Request New Employee' : 'Onboard New Employee'}
        </h1>
      </div>

      <EmployeeForm
        onSubmit={handleCreate}
        onCancel={() => navigate('/employees')}
      />

      <Modal
        isOpen={!!submittedRequest}
        onClose={() => navigate('/employees')}
        title="Employee request submitted"
        subtitle="Your request has been sent to the Admin for approval."
        maxWidth="max-w-md"
      >
        <div className="space-y-5 p-5 sm:p-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            <p className="font-semibold">{submittedRequest?.full_name || 'Employee'} added to the approval queue.</p>
            <p className="mt-1">Login access and credentials will be sent after the Admin approves this request.</p>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/employees')}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Back to Employees
            </button>
          </div>
        </div>
      </Modal>

      {/* Credentials are shown only for accounts created directly by an administrator. */}
      {createdEmployee && (
        <CredentialsModal
          isOpen={!!createdEmployee}
          employee={createdEmployee}
          onClose={handleCloseModal}
          onResetPassword={(id, newPass) => dispatch(resetEmployeePassword({ id, newPassword: newPass }))}
        />
      )}
    </div>
  );
};

export default AddEmployee;

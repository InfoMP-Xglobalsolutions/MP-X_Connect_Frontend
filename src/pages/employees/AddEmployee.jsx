import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import EmployeeForm from '../../components/employees/EmployeeForm';
import CredentialsModal from '../../components/employees/CredentialsModal';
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

  const [createdEmployee, setCreatedEmployee] = useState(null);
  const { permissions } = usePermissions();

  useEffect(() => {
    if (!isAdmin) {
      navigate('/unauthorized', { replace: true });
    }
  }, [isAdmin, navigate]);

  if (!isAdmin) {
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
      contact_phone: data.phone || '',
      location: data.location || '',
      annual_salary: Number(data.salary) || 0,
      employment_status: data.status || 'Active',
      avatar: data.avatar || '',
    };

    try {
      const result = await api.post('/api/employees/', payload);
      console.log("Employee created successfully:", result);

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
    setCreatedEmployee(null);
    navigate('/employees');
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-5 animate-fade-in pb-12">
      <div>
        <h1 className="text-base sm:text-lg lg:text-xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          Onboard New Staff Member
        </h1>
      </div>

      <EmployeeForm
        onSubmit={handleCreate}
        onCancel={() => navigate('/employees')}
      />

      {/* Credentials Modal automatically displayed AFTER staff member is created */}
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

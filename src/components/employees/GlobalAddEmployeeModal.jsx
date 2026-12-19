import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Modal from '../common/Modal';
import EmployeeForm from './EmployeeForm';
import CredentialsModal from './CredentialsModal';
import { useSidebar } from '../../context/SidebarContext';
import api from '../../services/api';
import { addEmployee, resetEmployeePassword } from '../../store/slices/employeeSlice';

export const GlobalAddEmployeeModal = () => {
  const dispatch = useDispatch();
  const { isAddEmployeeModalOpen, closeAddEmployeeModal } = useSidebar();
  const user = useSelector((state) => state.auth?.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = userRole === 'SUPER_ADMIN' || userRole === 'ADMIN';

  const [isLoading, setIsLoading] = useState(false);
  const [credentialsEmployee, setCredentialsEmployee] = useState(null);

  const handleCreate = async (data) => {
    if (!isAdmin) {
      alert('Access denied: Only administrators can add employees.');
      return;
    }
    try {
      setIsLoading(true);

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
        personal_email: data.personalEmail || '',
      };

      const response = await api.post('/api/employees/', employeeData);
      const empDetails = response.employee || {};
      const createdJoinDate =
        empDetails.join_date ||
        (empDetails.created_at ? empDetails.created_at.split('T')[0] : new Date().toISOString().split('T')[0]);

      const resolvedEmpId = empDetails.employee_id || employeeData.employee_id;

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
        password: response.login_credentials?.temporary_password,
        allowedModules: data.permissions
          ? Object.keys(data.permissions).filter((k) => data.permissions[k])
          : [
              'tasks',
              'attendance',
              'leave',
              'calendar',
              'messages',
              'profile',
              'projects',
            ],
      };

      dispatch(addEmployee(fullEmployee));
      closeAddEmployeeModal();
      setCredentialsEmployee(fullEmployee);
    } catch (error) {
      console.error('Employee creation failed:', error);
      alert(error.message || 'Failed to create employee');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (id, newPass) => {
    try {
      const res = await api.post(`/api/employees/${id}/reset-password`, { new_password: newPass });
      const finalPass = res.temporary_password || newPass;
      dispatch(resetEmployeePassword({ id, newPassword: finalPass }));
      setCredentialsEmployee((prev) => (prev ? { ...prev, password: finalPass } : null));
      return finalPass;
    } catch (err) {
      console.error('Failed to reset password in backend:', err);
      dispatch(resetEmployeePassword({ id, newPassword: newPass }));
      return newPass;
    }
  };

  if (!isAdmin && !credentialsEmployee) {
    return null;
  }

  return (
    <>
      <Modal
        isOpen={isAddEmployeeModalOpen}
        onClose={closeAddEmployeeModal}
        title="Provision New Employee Member"
      >
        <EmployeeForm
          onSubmit={handleCreate}
          onCancel={closeAddEmployeeModal}
          isLoading={isLoading}
        />
      </Modal>

      {credentialsEmployee && (
        <CredentialsModal
          isOpen={Boolean(credentialsEmployee)}
          onClose={() => setCredentialsEmployee(null)}
          employee={credentialsEmployee}
          onResetPassword={handleResetPassword}
        />
      )}
    </>
  );
};

export default GlobalAddEmployeeModal;

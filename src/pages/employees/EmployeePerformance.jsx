import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import PerformanceCommandCenter from '../../components/employees/PerformanceCommandCenter';
import employeeService from '../../services/employeeService';
import { setEmployees } from '../../store/slices/employeeSlice';
import PageSkeleton from '../../components/common/PageSkeleton';

export const EmployeePerformance = () => {
  const dispatch = useDispatch();
  const employees = useSelector((state) => state.employees.employees);
  const currentUser = useSelector((state) => state.auth.user);

  const [timeframe, setTimeframe] = useState('Quarterly');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [loading, setLoading] = useState(true);

  let storedUser = {};
  try {
    if (typeof window !== 'undefined') storedUser = JSON.parse(sessionStorage.getItem('mpx_auth_user') || '{}');
  } catch {
    storedUser = {};
  }
  const activeRole = String(currentUser?.role || storedUser?.role || '').toUpperCase().trim();
  const isSuperAdmin = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'MGR', 'HR', 'TL', 'TEAM_LEAD', 'TEAM LEAD'].includes(activeRole);

  useEffect(() => {
    const loadPerformanceSources = async () => {
      try {
        setLoading(true);
        if (!employees || employees.length === 0) {
          const emps = await employeeService.getEmployees();
          if (Array.isArray(emps)) {
            dispatch(setEmployees(emps));
          }
        }
      } catch (err) {
        console.error('Error loading employee list:', err);
      } finally {
        setLoading(false);
      }
    };

    loadPerformanceSources();
  }, [dispatch, employees]);

  if (loading && employees.length === 0) {
    return <PageSkeleton type="cards" />;
  }

  return (
    <PerformanceCommandCenter
      employees={employees}
      loading={loading}
      currentUser={currentUser}
      timeframe={timeframe}
      setTimeframe={setTimeframe}
      selectedEmployeeIds={selectedEmployeeIds}
      setSelectedEmployeeIds={setSelectedEmployeeIds}
      isSuperAdmin={isSuperAdmin}
    />
  );
};

export default EmployeePerformance;

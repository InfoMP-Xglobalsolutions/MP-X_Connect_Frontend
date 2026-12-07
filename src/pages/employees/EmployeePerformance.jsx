import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import PerformanceCommandCenter from '../../components/employees/PerformanceCommandCenter';
import api from '../../services/api';
import employeeService from '../../services/employeeService';
import projectService from '../../services/projectService';
import taskService from '../../services/taskService';
import { setEmployees, setAttendance, setLeaves } from '../../store/slices/employeeSlice';
import { setProjects } from '../../store/slices/projectSlice';
import { setTasks } from '../../store/slices/taskSlice';
import PageSkeleton from '../../components/common/PageSkeleton';

export const EmployeePerformance = () => {
  const dispatch = useDispatch();
  const employees = useSelector((state) => state.employees.employees);
  const attendance = useSelector((state) => state.employees.attendance);
  const leaves = useSelector((state) => state.employees.leaves);
  const projects = useSelector((state) => state.projects.projects);
  const tasks = useSelector((state) => state.tasks.tasks);
  const currentUser = useSelector((state) => state.auth.user);

  const [timeframe, setTimeframe] = useState('Quarterly');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);

  const storedUser = typeof window !== 'undefined' ? JSON.parse(sessionStorage.getItem('mpx_auth_user') || '{}') : {};
  const activeRole = (currentUser?.role || storedUser?.role || 'SUPER_ADMIN').toUpperCase();
  const isSuperAdmin = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL'].includes(activeRole);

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
  }, [dispatch]);

  if (loading && employees.length === 0) {
    return <PageSkeleton type="cards" />;
  }

  return (
    <PerformanceCommandCenter
      employees={employees}
      attendance={attendance}
      leaves={leaves}
      projects={projects}
      tasks={tasks}
      holidays={holidays}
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

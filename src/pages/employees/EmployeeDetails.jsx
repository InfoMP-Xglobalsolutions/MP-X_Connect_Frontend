import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from '@/icons/pageIcons';
import EmployeeProfile from '../../components/employees/EmployeeProfile';
import EmployeeEmploymentStatusHistory from '../../components/employees/EmployeeEmploymentStatusHistory';
import Button from '../../components/common/Button';
import employeeService from '../../services/employeeService';

export const EmployeeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError('');
    employeeService.getEmployeeById(id, { forceRefresh: true })
      .then((result) => {
        if (!isMounted) return;
        if (!result || !result.name || result.name === 'Unnamed Employee') {
          setError('Employee could not be found.');
          return;
        }
        setEmployee(result);
      })
      .catch(() => {
        if (isMounted) setError('Could not load this employee. Please try again.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => { isMounted = false; };
  }, [id]);

  const handleStatusChanged = useCallback((status) => {
    setEmployee((current) => current ? { ...current, status } : current);
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-5 lg:px-6 py-2 sm:py-4 space-y-4 sm:space-y-6 animate-fade-in min-w-0">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/employees')}>
          Back to Directory
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-8 text-sm text-slate-500">Loading employee details...</div>
      ) : error ? (
        <div role="alert" className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-8 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </div>
      ) : employee ? (
        <>
          <div className="min-w-0 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-6 lg:p-8 shadow-sm">
            <EmployeeProfile
              employee={employee}
              onEdit={(emp) => {
                const target = emp || employee;
                const targetId = target?.id || target?.empId || target?.employee_id;
                navigate(`/employees?edit=${encodeURIComponent(targetId)}`, {
                  state: { editEmployeeId: targetId, employee: target },
                });
              }}
              onClose={() => navigate('/employees')}
            />
          </div>
          <EmployeeEmploymentStatusHistory
            key={employee.id}
            employeeId={employee.id}
            currentStatus={employee.status}
            onStatusChanged={handleStatusChanged}
          />
        </>
      ) : null}
    </div>
  );
};

export default EmployeeDetails;

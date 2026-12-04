import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowLeft } from 'lucide-react';
import EmployeeProfile from '../../components/employees/EmployeeProfile';
import Button from '../../components/common/Button';

export const EmployeeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const employees = useSelector((state) => state.employees.employees);

  const employee = employees.find((e) => e.id === id) || employees[0];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/employees')}>
          Back to Directory
        </Button>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-6 sm:p-8 shadow-sm">
        <EmployeeProfile
          employee={employee}
          onEdit={(emp) => {
            const target = emp || employee;
            const targetId = target?.id || target?.empId || target?.employee_id || target?.name;
            navigate(`/employees?edit=${encodeURIComponent(targetId)}`, {
              state: { editEmployeeId: targetId, employee: target },
            });
          }}
          onClose={() => navigate('/employees')}
        />
      </div>
    </div>
  );
};

export default EmployeeDetails;

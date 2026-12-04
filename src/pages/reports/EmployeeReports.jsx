import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import EmployeeChart from '../../components/dashboard/EmployeeChart';
import PerformanceChart from '../../components/employees/PerformanceChart';
import ExportButtons from '../../components/reports/ExportButtons';
import { downloadExcel } from '../../utils/helpers';
import employeeService from '../../services/employeeService';
import { setEmployees } from '../../store/slices/employeeSlice';

export const EmployeeReports = () => {
  const dispatch = useDispatch();
  const employees = useSelector((state) => state.employees.employees);
  const departmentBreakdown = useSelector((state) => state.dashboard.departmentBreakdown);

  useEffect(() => {
    if (!employees || employees.length === 0) {
      employeeService
        .getEmployees()
        .then((data) => {
          if (Array.isArray(data)) dispatch(setEmployees(data));
        })
        .catch((err) => console.error('Failed to load employees for report:', err));
    }
  }, [dispatch, employees]);

  const handleExportExcel = () => {
    const reportData = (employees || []).map((emp) => ({
      'Employee ID': emp.empId || emp.employee_id || emp.id || '',
      'Full Name': emp.name || emp.full_name || '',
      'Corporate Email': emp.email || emp.corporate_email || '',
      'Department': emp.department || '',
      'Role': emp.role || emp.jobTitle || emp.job_role || '',
      'Location': emp.location || '',
      'Status': emp.status || emp.employment_status || 'Active',
      'Annual Compensation (₹)': Number(emp.salary || emp.annual_salary || 0),
    }));
    downloadExcel(reportData, 'workforce_hr_report.xlsx', 'Workforce Report');
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Human Resources & Workforce Audit
          </h1>
        </div>
        <ExportButtons
          onExportExcel={handleExportExcel}
          onExportPDF={() => window.print()}
          onPrint={() => window.print()}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EmployeeChart data={departmentBreakdown} />
        <PerformanceChart employees={employees} />
      </div>
    </div>
  );
};

export default EmployeeReports;

import React, { useState, useEffect, useMemo } from 'react';
import { Mail, Phone, MapPin, Calendar, IndianRupee, Award, CheckCircle2, Key, Shield, FolderKanban, CheckSquare, ShieldCheck, Clock } from '@/icons/pageIcons';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import Button from '../common/Button';
import CredentialsModal from './CredentialsModal';
import { formatCurrency } from '../../utils/formatCurrency';
import { isUserAssignedToProject, getKanbanTaskId, getDatesInRange } from '../../utils/helpers';
import employeeService from '../../services/employeeService';
import { useDispatch, useSelector } from 'react-redux';
import { resetEmployeePassword } from '../../store/slices/employeeSlice';
import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { usePermissions } from '../../context/PermissionContext';
import { getEmploymentStatusBadgeClass } from '../../utils/employmentStatusStyles';

export const EmployeeProfile = ({ employee, onEdit, onClose }) => {
  const dispatch = useDispatch();
  const currency = useSelector((state) => state.user.preferences.currency);
  const permissionsCtx = usePermissions();
  const permissions = permissionsCtx?.permissions;
  const [isCredModalOpen, setIsCredModalOpen] = useState(false);
  const [assignedProjects, setAssignedProjects] = useState([]);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [employeeLeaves, setEmployeeLeaves] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const allowedModulesList = useMemo(() => {
    if (employee?.allowedModules && Array.isArray(employee.allowedModules) && employee.allowedModules.length > 0) {
      return employee.allowedModules.map((m) => String(m).toUpperCase());
    }

    const roleKey = (employee?.role || employee?.job_role || 'Employee').toUpperCase();
    const formattedRole = roleKey === 'TEAM_LEAD' ? 'TL' : roleKey;
    const rolePerms = permissions?.[formattedRole] || permissions?.['EMPLOYEE'] || {};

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
      services: 'SERVICES',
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

    if (dynamicModules.length > 0) return dynamicModules;

    if (formattedRole === 'SUPER_ADMIN' || formattedRole === 'ADMIN') {
      return ['DASHBOARD', 'EMPLOYEES', 'ATTENDANCE', 'LEAVE', 'LEAVE_APPROVAL', 'TASKS', 'SPRINT', 'PROJECTS', 'CUSTOMERS', 'FINANCE', 'PRODUCTS', 'SALARY', 'REPORTS', 'CALENDAR', 'MESSAGES', 'NOTIFICATIONS', 'PROFILE', 'SETTINGS'];
    }
    if (formattedRole === 'MANAGER') {
      return ['DASHBOARD', 'EMPLOYEES', 'ATTENDANCE', 'LEAVE', 'LEAVE_APPROVAL', 'TASKS', 'SPRINT', 'PROJECTS', 'CUSTOMERS', 'PRODUCTS', 'REPORTS', 'CALENDAR', 'MESSAGES', 'NOTIFICATIONS', 'PROFILE'];
    }
    if (formattedRole === 'TL') {
      return ['DASHBOARD', 'EMPLOYEES', 'ATTENDANCE', 'LEAVE', 'LEAVE_APPROVAL', 'TASKS', 'SPRINT', 'PROJECTS', 'REPORTS', 'CALENDAR', 'MESSAGES', 'NOTIFICATIONS', 'PROFILE'];
    }
    return ['DASHBOARD', 'ATTENDANCE', 'LEAVE', 'TASKS', 'SPRINT', 'PROJECTS', 'CALENDAR', 'MESSAGES', 'NOTIFICATIONS', 'PROFILE'];
  }, [employee, permissions]);

  useEffect(() => {
    if (!employee) return;
    let isMounted = true;
    setLoadingData(true);

    const empName = String(employee.name || '').toLowerCase().trim();
    const empEmail = String(employee.email || '').toLowerCase().trim();
    const empLogin = String(employee.loginEmail || '').toLowerCase().trim();
    const empId = String(employee.id || employee.empId || employee.employee_id || '').toLowerCase().trim();

    const matchesEmp = (val) => {
      if (!val) return false;
      const v = String(val).toLowerCase().trim();
      if (!v) return false;
      if (empName && (v.includes(empName) || empName.includes(v))) return true;
      if (empEmail && (v.includes(empEmail) || empEmail.includes(v))) return true;
      if (empLogin && (v.includes(empLogin) || empLogin.includes(v))) return true;
      if (empId && (v.includes(empId) || empId.includes(v))) return true;
      const tokens = empName.split(' ').filter((t) => t.length > 2);
      if (tokens.some((tok) => v.includes(tok) || tok.includes(v))) return true;
      return false;
    };

    Promise.all([
      projectService.getProjects().catch(() => []),
      taskService.getTasks().catch(() => []),
      employeeService.getLeaves().catch(() => []),
    ]).then(([projectsData, tasksData, leavesData]) => {
      if (!isMounted) return;

      const allLeaves = Array.isArray(leavesData) ? leavesData : [];

      // Find matching leaves
      const matchedLeaves = [];
      const seenLKeys = new Set();
      allLeaves.forEach((l) => {
        if (['rejected', 'cancelled'].includes((l.status || '').toLowerCase())) return;
        if (matchesEmp(l.employeeName) || matchesEmp(l.employeeId) || matchesEmp(l.employeeEmail)) {
          const lKey = `${l.startDate || l.start_date}_${l.endDate || l.end_date}_${l.type || l.leave_type}`;
          if (!seenLKeys.has(lKey)) {
            seenLKeys.add(lKey);
            matchedLeaves.push({
              id: l.id,
              type: l.type || l.leave_type || 'Leave Request',
              startDate: l.startDate || l.start_date,
              endDate: l.endDate || l.end_date,
              days: l.days || l.duration || 1,
              reason: l.reason,
              status: l.status || 'approved',
              dates: l.leaveDates || getDatesInRange(l.startDate || l.start_date, l.endDate || l.end_date),
            });
          }
        }
      });

      // Also parse sprint task leave dates
      (tasksData || []).forEach((t) => {
        if (matchesEmp(t.assignee) || matchesEmp(t.employee) || matchesEmp(t.assigned_employee)) {
          const raw = t.leaveDates || t.leave_dates;
          let dList = [];
          if (Array.isArray(raw)) dList = raw;
          else if (typeof raw === 'string') {
            try { dList = JSON.parse(raw); } catch {}
          }
          if (dList.length > 0) {
            const cleanDates = dList.map((d) => String(d).slice(0, 10)).filter(Boolean);
            const lKey = `sprint_${cleanDates.join('_')}`;
            if (!seenLKeys.has(lKey)) {
              seenLKeys.add(lKey);
              matchedLeaves.push({
                id: `SPRINT-${cleanDates[0]}`,
                type: 'Sprint Leave / Time Off',
                startDate: cleanDates[0],
                endDate: cleanDates[cleanDates.length - 1],
                days: cleanDates.length,
                reason: 'Scheduled sprint leave days',
                status: 'approved',
                dates: cleanDates,
              });
            }
          }
        }
      });

      setEmployeeLeaves(matchedLeaves);
      if (!isMounted) return;

      const userTasks = (tasksData || []).filter((t) => matchesEmp(t.assignee) || matchesEmp(t.employee) || matchesEmp(t.assigned_employee));
      setAssignedTasks(userTasks);

      const userProjects = (projectsData || []).filter((p) =>
        isUserAssignedToProject(p, employee, userTasks)
      );

      setAssignedProjects(userProjects);
      setLoadingData(false);
    });

    return () => {
      isMounted = false;
    };
  }, [employee]);

  if (!employee) return null;

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-4 text-center sm:text-left min-w-0">
        <Avatar src={employee.avatar} name={employee.name} size="xl" status="online" />
        <div className="space-y-1 flex-1 min-w-0 w-full">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-xl font-medium text-slate-900 dark:text-slate-100">{employee.name}</h3>
              <p className="text-sm font-semibold text-primary-600 dark:text-primary-400">{employee.role}</p>
              {employee.position && <p className="text-sm text-slate-500 dark:text-slate-400">{employee.position}</p>}
            </div>
            <div className="flex items-center justify-center sm:justify-end gap-2 flex-wrap max-w-full">
              <Badge variant={employee.role === 'SUPER_ADMIN' ? 'primary' : 'success'} size="md">
                Role: {employee.role || 'Employee'}
              </Badge>
              <Badge variant="neutral" size="md" className={getEmploymentStatusBadgeClass(employee.status)}>
                {employee.status}
              </Badge>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
            {employee.department ? `${employee.department} Division • ` : ''}ID: {employee.id}
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
          <span className="text-[10px] font-semibold uppercase text-slate-400">KPI Score</span>
          <p className="text-lg font-extrabold text-primary-600 dark:text-primary-400">
            {employee.kpiScore !== undefined && employee.kpiScore !== null
              ? employee.kpiScore
              : (employee.performanceScore !== undefined && employee.performanceScore !== null ? employee.performanceScore : 0)}%
          </p>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 font-medium">
            {employee.performanceRating || (Number(employee.kpiScore || employee.performanceScore || 0) > 0 ? 'Evaluated' : 'New Joiner')}
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
          <span className="text-[10px] font-semibold uppercase text-slate-400">Attendance</span>
          <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
            {employee.attendanceRate !== undefined && employee.attendanceRate !== null ? employee.attendanceRate : 0}%
          </p>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 font-medium">
            {employee.totalAttendanceDays ? `${employee.presentDays || 0}/${employee.totalAttendanceDays} working days` : '0 days logged'}
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
          <span className="text-[10px] font-semibold uppercase text-slate-400">Join Date</span>
          <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-1">
            {employee.joinDate || (employee.createdAt ? employee.createdAt.split('T')[0] : 'N/A')}
          </p>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 font-medium">
            Official Joining
          </span>
        </div>
      </div>

      {/* Details list */}
      <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 sm:p-4 space-y-3 text-xs min-w-0">
        <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-1.5 py-2 border-b border-slate-100 dark:border-slate-800/60">
          <span className="text-slate-400 flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> Corporate Email</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 min-w-0 break-all min-[480px]:text-right">{employee.email}</span>
        </div>
        {employee.personalEmail && (
          <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-1.5 py-2 border-b border-slate-100 dark:border-slate-800/60">
            <span className="text-slate-400 flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> Personal Email</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 min-w-0 break-all min-[480px]:text-right">{employee.personalEmail}</span>
          </div>
        )}
        <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-1.5 py-2 border-b border-slate-100 dark:border-slate-800/60">
          <span className="text-slate-400 flex items-center gap-2"><Key className="w-3.5 h-3.5" /> Portal Login ID</span>
          <span className="font-mono font-bold text-primary-600 dark:text-cyan-400 min-w-0 break-all min-[480px]:text-right">{employee.loginEmail || employee.email}</span>
        </div>
        <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-1.5 py-2 border-b border-slate-100 dark:border-slate-800/60">
          <span className="text-slate-400 flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> Phone</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 break-words min-[480px]:text-right">{employee.phone || 'N/A'}</span>
        </div>
        <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-1.5 py-2 border-b border-slate-100 dark:border-slate-800/60">
          <span className="text-slate-400 flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> Office Location</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 break-words min-[480px]:text-right">{[employee.location, employee.country].filter(Boolean).join(', ') || 'N/A'}</span>
        </div>
        <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-1.5 py-2 border-b border-slate-100 dark:border-slate-800/60">
          <span className="text-slate-400 flex items-center gap-2"><Calendar className="w-3.5 h-3.5" /> Joining Date</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 min-[480px]:text-right">
            {employee.joinDate || (employee.createdAt ? employee.createdAt.split('T')[0] : 'N/A')}
          </span>
        </div>
        {employee.totalAttendanceDays > 0 && (
          <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between gap-1.5 py-2 border-b border-slate-100 dark:border-slate-800/60">
            <span className="text-slate-400 flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5" /> This Month Attendance</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 min-[480px]:text-right">
              {employee.presentDays || 0} / {employee.totalAttendanceDays} Working Days ({employee.attendanceRate}%)
            </span>
          </div>
        )}
        {Array.isArray(employee.monthlyAttendance) && employee.monthlyAttendance.length > 0 && (
          <div className="py-1.5 border-b border-slate-100 dark:border-slate-800/60 space-y-1.5">
            <span className="text-slate-400 flex items-center gap-2"><Calendar className="w-3.5 h-3.5" /> Monthly Attendance (Excl. Sat & Sun)</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
              {employee.monthlyAttendance.map((m) => (
                <div
                  key={m.month_key}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-[11px]"
                >
                  <span className="font-medium text-slate-600 dark:text-slate-300">{m.month_label}</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                    {m.present_days}/{m.working_days} days ({m.attendance_rate}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-col min-[480px]:flex-row min-[480px]:items-start min-[480px]:justify-between gap-1.5 py-1">
          <span className="text-slate-400 flex items-center gap-2"><Shield className="w-3.5 h-3.5" /> Allowed Modules</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200 min-w-0 min-[480px]:max-w-[70%] break-words min-[480px]:text-right">
            {allowedModulesList.join(', ')}
          </span>
        </div>
      </div>

      {/* Assigned Projects Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            Assigned Projects ({assignedProjects.length})
          </h4>
        </div>

        {loadingData ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-400">Loading projects...</div>
        ) : assignedProjects.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 text-center">
            No active projects assigned to {employee.name}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {assignedProjects.map((proj) => {
              const projReviewer = proj.reviewerName || proj.reviewer || 'Unassigned';
              return (
                <div key={proj.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 space-y-2.5 shadow-sm">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono font-bold text-slate-400 break-all">{proj.id}</span>
                      <h5 className="text-xs font-medium text-slate-900 dark:text-slate-100 break-words">{proj.title}</h5>
                      <p className="text-[11px] text-slate-500">{proj.client}</p>
                    </div>
                    <Badge variant={proj.status === 'completed' ? 'success' : proj.status === 'in_progress' ? 'primary' : 'warning'} size="sm">
                      {String(proj.status || '').replace('_', ' ')}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Progress</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{proj.progress || 0}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-primary-600 rounded-full" style={{ width: `${proj.progress || 0}%` }} />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px]">
                    <div className="text-slate-500">
                      Lead: <span className="font-semibold text-slate-700 dark:text-slate-300">{proj.lead || 'Unassigned'}</span>
                    </div>
                    <div className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Reviewer: {projReviewer}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Assigned Tasks Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Assigned Tasks ({assignedTasks.length})
          </h4>
        </div>

        {loadingData ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-400">Loading tasks...</div>
        ) : assignedTasks.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 text-center">
            No active tasks assigned to {employee.name}.
          </div>
        ) : (
          <div className="space-y-2">
            {assignedTasks.map((tsk) => {
              const parentProj = (assignedProjects || []).find((p) => {
                const pTitle = (p.title || '').toLowerCase().trim();
                const pId = (p.id || '').toLowerCase().trim();
                const tProj = (tsk.projectName || tsk.project_association || '').toLowerCase().trim();
                return tProj && (tProj === pTitle || tProj === pId || pTitle.includes(tProj) || tProj.includes(pTitle));
              });
              const projRev = parentProj?.reviewerName || parentProj?.reviewer;
              const taskReviewer = (tsk.reviewerName && tsk.reviewerName !== 'Unassigned')
                ? tsk.reviewerName
                : (tsk.reviewer && tsk.reviewer !== 'Unassigned')
                ? tsk.reviewer
                : (projRev && projRev !== 'Unassigned')
                ? projRev
                : 'Unassigned';
              return (
                <div key={tsk.id} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold text-slate-400">{getKanbanTaskId(tsk) || tsk.id}</span>
                      <h5 className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{tsk.title}</h5>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                      <span>Project: <strong className="text-slate-700 dark:text-slate-300">{tsk.projectName || 'General'}</strong></span>
                      {tsk.sprint && <span>• Sprint: {tsk.sprint}</span>}
                    </div>
                  </div>

                  <div className="flex items-center sm:justify-end gap-2 sm:gap-3 min-w-0 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant={tsk.priority === 'urgent' ? 'danger' : tsk.priority === 'high' ? 'warning' : 'neutral'} size="sm">
                        {tsk.priority}
                      </Badge>
                      <Badge variant={tsk.status === 'done' ? 'success' : tsk.status === 'in_progress' ? 'primary' : 'neutral'} size="sm">
                        {String(tsk.status || '').replace('_', ' ')}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 px-2 py-1 rounded-lg max-w-full">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Reviewer: {taskReviewer}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Leave Dates & Time Off Section */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-500" />
            Leave Dates & Records ({employeeLeaves.length})
          </h4>
          {employeeLeaves.length > 0 && (
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              Total: {employeeLeaves.reduce((sum, l) => sum + (Number(l.days) || 1), 0)} Day(s) on Leave
            </span>
          )}
        </div>

        {employeeLeaves.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 text-center">
            No leave dates recorded for {employee.name}.
          </div>
        ) : (
          <div className="space-y-2">
            {employeeLeaves.map((l, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {l.type || 'Leave Request'}
                    </span>
                    <Badge
                      variant={
                        (l.status || '').toLowerCase() === 'approved'
                          ? 'success'
                          : (l.status || '').toLowerCase() === 'pending'
                          ? 'warning'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {(l.status || 'Scheduled').toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-medium">
                    <span>📅 {l.startDate} {l.endDate && l.endDate !== l.startDate ? `to ${l.endDate}` : ''}</span>
                    <span>• Duration: {l.days || 1} day(s)</span>
                  </div>
                  {l.reason && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                      "{l.reason}"
                    </p>
                  )}
                  {Array.isArray(l.dates) && l.dates.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap pt-1">
                      <span className="text-[10px] text-slate-400">Dates:</span>
                      {l.dates.map((d, dIdx) => (
                        <span
                          key={dIdx}
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-amber-200/60 dark:border-amber-900/40 text-[10px] font-mono text-amber-800 dark:text-amber-300"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <Button
          variant="outline"
          size="sm"
          icon={Key}
          className="w-full sm:w-auto"
          onClick={() => setIsCredModalOpen(true)}
        >
          View / Copy Login Credentials
        </Button>
        <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
          {onClose && (
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          )}
          {onEdit && (
            <Button variant="primary" size="sm" onClick={() => onEdit(employee)}>
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      {/* Credentials Modal */}
      <CredentialsModal
        isOpen={isCredModalOpen}
        employee={employee}
        onClose={() => setIsCredModalOpen(false)}
        onResetPassword={(id, newPass) => dispatch(resetEmployeePassword({ id, newPassword: newPass }))}
      />
    </div>
  );
};

export default EmployeeProfile;

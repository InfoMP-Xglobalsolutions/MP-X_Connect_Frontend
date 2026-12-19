import React, { useState, useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  FlaskConical,
  ShieldCheck,
  ArrowRight,
  Search,
  Check,
  X,
  AlertCircle,
  Plus,
  Loader2,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Avatar from '../common/Avatar';
import { setEmployees } from '../../store/slices/employeeSlice';
import { employeeService } from '../../services/employeeService';

export const AssignStageModal = ({
  isOpen,
  onClose,
  task,
  targetStage = 'testing', // 'testing' | 'review'
  employees: propEmployees = [],
  onConfirm,
}) => {
  const dispatch = useDispatch();
  const reduxEmployees = useSelector((state) => state.employees?.employees || []);
  const reduxTasks = useSelector((state) => state.tasks?.tasks || []);
  const reduxProjects = useSelector((state) => state.projects?.projects || []);
  const authUser = useSelector((state) => state.auth?.user);

  const [fetchedEmployees, setFetchedEmployees] = useState([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);

  // Fetch employees if none loaded in props or Redux
  useEffect(() => {
    if (!isOpen) return;
    if (propEmployees.length > 0 || reduxEmployees.length > 0) return;

    setIsLoadingEmployees(true);
    employeeService
      .getEmployees()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setFetchedEmployees(data);
          dispatch(setEmployees(data));
          try {
            localStorage.setItem('mpx_cached_employees', JSON.stringify(data));
          } catch {}
        }
      })
      .catch((err) => console.warn('AssignStageModal: failed loading employees:', err))
      .finally(() => setIsLoadingEmployees(false));
  }, [isOpen, propEmployees.length, reduxEmployees.length, dispatch]);

  const isTesting = targetStage === 'testing';

  // Aggregate comprehensive employee list from all available sources
  const allEmployees = useMemo(() => {
    const list = [];
    const seen = new Set();

    const add = (emp) => {
      if (!emp) return;
      let name = '';
      let email = '';
      let role = '';
      let dept = '';
      let avatar = null;

      if (typeof emp === 'string') {
        name = emp.trim();
      } else if (typeof emp === 'object') {
        name = String(emp.name || emp.full_name || emp.username || emp.employee_name || emp.label || '').trim();
        email = String(emp.email || emp.corporate_email || emp.loginEmail || '').trim();
        role = String(emp.role || emp.designation || emp.jobTitle || emp.job_role || '').trim();
        dept = String(emp.department || emp.dept || '').trim();
        avatar = emp.avatar || null;
      }

      if (
        !name ||
        name === 'Unassigned' ||
        name.toLowerCase() === 'unassigned' ||
        name.toLowerCase() === 'null' ||
        name.toLowerCase() === 'undefined'
      ) {
        return;
      }

      const key = name.toLowerCase();
      if (seen.has(key)) {
        const existing = list.find((e) => e.name.toLowerCase() === key);
        if (existing) {
          if (!existing.email && email) existing.email = email;
          if ((!existing.role || existing.role === 'Team Member') && role) existing.role = role;
          if (!existing.dept && dept) existing.dept = dept;
          if (!existing.avatar && avatar) existing.avatar = avatar;
        }
        return;
      }
      seen.add(key);

      if (!email) {
        const emailSlug = key.replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '');
        email = emailSlug ? `${emailSlug}@mp-xglobalsolutions.com` : '';
      }

      if (!role) {
        role = isTesting ? 'QA / Tester' : 'Reviewer';
      }

      list.push({
        id: (emp && (emp.id || emp.empId || emp.employee_id)) || `emp-${key}`,
        name,
        email,
        role,
        department: dept || 'Engineering',
        avatar,
      });
    };

    // 1. From propEmployees
    if (Array.isArray(propEmployees)) {
      propEmployees.forEach(add);
    }

    // 2. From Redux employees
    if (Array.isArray(reduxEmployees)) {
      reduxEmployees.forEach(add);
    }

    // 3. From fetchedEmployees
    if (Array.isArray(fetchedEmployees)) {
      fetchedEmployees.forEach(add);
    }

    // 4. From current task
    if (task) {
      if (task.assignee) add({ name: task.assignee, email: task.assigneeEmail, role: 'Developer' });
      if (task.employee) add({ name: task.employee, email: task.employeeEmail, role: 'Developer' });
      if (task.assigned_employee) add({ name: task.assigned_employee, email: task.assigneeEmail, role: 'Developer' });
      if (task.tester) add({ name: task.tester, email: task.testerEmail, role: 'QA Tester' });
      if (task.testerName) add({ name: task.testerName, email: task.testerEmail, role: 'QA Tester' });
      if (task.reviewer) add({ name: task.reviewer, email: task.reviewerEmail, role: 'Reviewer' });
      if (task.reviewerName) add({ name: task.reviewerName, email: task.reviewerEmail, role: 'Reviewer' });
      if (task.lead || task.leadName) add({ name: task.lead || task.leadName, email: task.leadEmail, role: 'Project Lead' });
      if (task.manager || task.managerName) add({ name: task.manager || task.managerName, email: task.managerEmail, role: 'Project Manager' });
    }

    // 5. From Redux tasks
    if (Array.isArray(reduxTasks)) {
      reduxTasks.forEach((t) => {
        const empName = t.employee || t.assignee || t.assigned_employee;
        if (empName) add({ name: empName, email: t.assigneeEmail || t.email, role: t.roleName || t.role || 'Developer' });
        const tName = t.tester || t.testerName || t.tester_name || t.assigned_tester;
        if (tName) add({ name: tName, email: t.testerEmail, role: 'QA Tester' });
        const rName = t.reviewer || t.reviewerName || t.reviewer_name || t.assigned_reviewer;
        if (rName) add({ name: rName, email: t.reviewerEmail, role: 'Reviewer' });
        const lName = t.lead || t.leadName;
        if (lName) add({ name: lName, email: t.leadEmail, role: 'Project Lead' });
      });
    }

    // 6. From Redux projects
    if (Array.isArray(reduxProjects)) {
      reduxProjects.forEach((p) => {
        if (Array.isArray(p.team)) p.team.forEach((m) => add(m));
        if (Array.isArray(p.members)) p.members.forEach((m) => add(m));
        if (p.lead || p.project_lead) add({ name: p.lead || p.project_lead, email: p.leadEmail, role: 'Project Lead' });
        if (p.manager || p.project_manager || p.projectManager) add({ name: p.manager || p.project_manager || p.projectManager, email: p.managerEmail, role: 'Project Manager' });
      });
    }

    // 7. From cached localStorage
    try {
      const cached = JSON.parse(localStorage.getItem('mpx_cached_employees') || '[]');
      if (Array.isArray(cached)) cached.forEach(add);
    } catch {}

    // 8. Auth user
    if (authUser && (authUser.name || authUser.username)) {
      add({
        name: authUser.name || authUser.username,
        email: authUser.email || authUser.corporate_email,
        role: authUser.role || 'Team Member',
      });
    }

    return list;
  }, [propEmployees, reduxEmployees, fetchedEmployees, task, reduxTasks, reduxProjects, authUser, isTesting]);

  // Default initial selected person
  const initialPersonName = isTesting
    ? (task?.testerName || task?.tester || task?.tester_name || '')
    : (task?.reviewerName || task?.reviewer || task?.reviewer_name || '');

  const [selectedPerson, setSelectedPerson] = useState(null);

  useEffect(() => {
    if (!initialPersonName || initialPersonName === 'Unassigned') {
      setSelectedPerson(null);
      return;
    }
    const found = allEmployees.find((e) => {
      const name = String(e.name || e.full_name || '').toLowerCase().trim();
      return name === initialPersonName.toLowerCase().trim();
    });
    if (found) {
      setSelectedPerson({
        name: found.name || found.full_name,
        email: found.email || found.corporate_email || '',
        role: found.designation || found.role || (isTesting ? 'QA Tester' : 'Reviewer'),
      });
    } else if (initialPersonName && !selectedPerson) {
      setSelectedPerson({
        name: initialPersonName,
        email: `${initialPersonName.toLowerCase().replace(/\s+/g, '.')}@mp-xglobalsolutions.com`,
        role: isTesting ? 'QA Tester' : 'Reviewer',
      });
    }
  }, [initialPersonName, allEmployees, isTesting]);

  const [searchQuery, setSearchQuery] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Filter employees by search query
  const filteredEmployees = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allEmployees.slice(0, 30);
    return allEmployees.filter((e) => {
      const name = String(e.name || e.full_name || '').toLowerCase();
      const email = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase();
      const role = String(e.role || e.designation || '').toLowerCase();
      const dept = String(e.department || e.dept || '').toLowerCase();
      return name.includes(q) || email.includes(q) || role.includes(q) || dept.includes(q);
    }).slice(0, 30);
  }, [allEmployees, searchQuery]);

  if (!isOpen || !task) return null;

  const taskId = task.id || task.rawId || 'TASK';
  const taskTitle = task.title || 'Untitled Task';
  const projectName = task.projectName || task.project_association || 'General Project';

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!selectedPerson || !selectedPerson.name || selectedPerson.name === 'Unassigned') {
      setErrorMessage(`Please select a ${isTesting ? 'Tester' : 'Reviewer'} before continuing.`);
      return;
    }

    setErrorMessage('');
    const payload = {
      assignedPerson: selectedPerson,
      remarks: remarks.trim(),
      targetStage,
    };
    onClose();
    if (onConfirm) {
      onConfirm(payload);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isTesting ? 'Assign Tester & Move to Testing' : 'Assign Reviewer & Move to Review'}
      subtitle={`Task #${taskId} • ${taskTitle}`}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Stage Transition Header: No background color, no box border, words in black */}
        <div className="flex items-center justify-between text-xs py-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800 text-black dark:text-white border border-slate-200 dark:border-slate-700">
              {isTesting ? <FlaskConical className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <span className="font-bold block text-sm text-black dark:text-white">
                {isTesting ? 'Move Task to Testing Stage' : 'Approve & Move to Review Stage'}
              </span>
              <span className="text-[11px] text-black dark:text-slate-300 block truncate">
                {isTesting
                  ? 'Assign QA Tester to evaluate code and verify requirements'
                  : 'Assign Reviewer to perform final review and approve deliverables'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-transparent font-mono font-bold text-[10px] shrink-0 border border-slate-300 dark:border-slate-700 text-black dark:text-white">
            <span>{isTesting ? 'In Progress' : 'Testing'}</span>
            <ArrowRight className="w-3 h-3 text-black dark:text-white" />
            <span className="underline">{isTesting ? 'Testing' : 'Review'}</span>
          </div>
        </div>

        {/* Selected Employee: White background box with blue border */}
        {selectedPerson && (
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border-2 border-blue-500 dark:border-blue-500 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar name={selectedPerson.name} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-black dark:text-white truncate">
                    {selectedPerson.name}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 dark:bg-blue-950/60 text-black dark:text-white border border-blue-200 dark:border-blue-800">
                    Selected {isTesting ? 'Tester' : 'Reviewer'}
                  </span>
                </div>
                <span className="text-[11px] text-black/80 dark:text-slate-300 block truncate">
                  {selectedPerson.email || 'Corporate Email will be resolved'}
                  {selectedPerson.role ? ` • ${selectedPerson.role}` : ''}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPerson(null)}
              className="p-1 rounded-lg text-slate-500 hover:text-black dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Change Selection"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search & Select Employee (if not selected or changing) */}
        {!selectedPerson && (
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Select {isTesting ? 'Tester' : 'Reviewer'} <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${isTesting ? 'tester' : 'reviewer'} by name, role, department...`}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                autoFocus
              />
            </div>

            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {isLoadingEmployees && allEmployees.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                  <span>Loading employees...</span>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 space-y-2">
                  <p>No matching employees found.</p>
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        const cleanName = searchQuery.trim();
                        setSelectedPerson({
                          name: cleanName,
                          email: `${cleanName.toLowerCase().replace(/\s+/g, '.')}@mp-xglobalsolutions.com`,
                          role: isTesting ? 'QA Tester' : 'Reviewer',
                        });
                        setErrorMessage('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/60 hover:bg-primary-100 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Assign "{searchQuery.trim()}" as {isTesting ? 'Tester' : 'Reviewer'}</span>
                    </button>
                  )}
                </div>
              ) : (
                filteredEmployees.map((emp) => {
                  const empName = emp.name || emp.full_name || 'Member';
                  const empEmail = emp.email || emp.corporate_email || emp.loginEmail || '';
                  const empRole = emp.designation || emp.role || emp.department || (isTesting ? 'QA Tester' : 'Reviewer');
                  return (
                    <button
                      key={emp.id || emp.email || empName}
                      type="button"
                      onClick={() => {
                        setSelectedPerson({ name: empName, email: empEmail, role: empRole });
                        setErrorMessage('');
                      }}
                      className="w-full p-2.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={empName} size="xs" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{empName}</p>
                          <p className="text-[10px] text-slate-400 truncate">{empRole}{empEmail ? ` • ${empEmail}` : ''}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-primary-600 dark:text-primary-400 px-2 py-0.5 rounded bg-primary-50 dark:bg-primary-950/60 shrink-0">
                        Select
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Remarks / Instructions */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            {isTesting ? 'Testing Instructions / Remarks (Optional)' : 'Review Notes / Feedback (Optional)'}
          </label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder={
              isTesting
                ? 'e.g. Please test responsive layout and form submission edge cases...'
                : 'e.g. Testing passed cleanly with 0 defects. Ready for final review & signoff...'
            }
            className="w-full p-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 leading-relaxed"
          />
        </div>

        {/* Error Message */}
        {errorMessage && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            isLoading={isSubmitting}
            className="!bg-white hover:!bg-blue-50/70 dark:!bg-slate-900 dark:hover:!bg-slate-800 !border-2 !border-blue-500 dark:!border-blue-500 !text-black dark:!text-white font-bold px-4 py-2 rounded-xl shadow-xs cursor-pointer transition-all"
          >
            {isTesting ? 'Move to Testing' : 'Approve & Move to Review'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AssignStageModal;

import React, { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Search, ShieldCheck, ChevronDown, ChevronUp, Check, X, Building2, UserCheck, FlaskConical, Code2 } from '@/icons/pageIcons';
import { employeeService } from '../../services/employeeService';
import Modal from '../common/Modal';

export const ReviewerSearchSelect = ({
  currentReviewer,
  currentTester,
  showReviewer = true,
  showTester = true,
  onSelectReviewer,
  onSelectTester,
  onSelect,
  onSubmitAssignments,
  employees: propEmployees = [],
  disabled = false,
  inline = false,
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  initialRole = 'reviewer',
  hideTrigger = false,
}) => {
  const reduxEmployees = useSelector((state) => state.employees?.employees || []);
  const [isOpen, setIsOpen] = useState(false);
  const [assignmentRole, setAssignmentRole] = useState(initialRole || 'reviewer'); // 'reviewer' | 'tester'
  const [searchQuery, setSearchQuery] = useState('');
  const [fetchedEmployees, setFetchedEmployees] = useState([]);
  const [collapsedDepts, setCollapsedDepts] = useState({});

  // Draft selection state inside the modal before submission
  const [draftReviewer, setDraftReviewer] = useState(currentReviewer || 'Unassigned');
  const [draftTester, setDraftTester] = useState(currentTester || 'Unassigned');

  const isModalOpen = controlledIsOpen !== undefined ? controlledIsOpen : isOpen;

  const closeModal = () => {
    if (controlledOnClose) {
      controlledOnClose();
    }
    setIsOpen(false);
  };

  const loadLatestEmployees = React.useCallback(() => {
    if (propEmployees && propEmployees.length > 0) {
      setFetchedEmployees(propEmployees);
      return;
    }
    if (reduxEmployees && reduxEmployees.length > 0) {
      setFetchedEmployees(reduxEmployees);
      return;
    }
    employeeService.getEmployees()
      .then((res) => setFetchedEmployees(Array.isArray(res) ? res : []))
      .catch(() => setFetchedEmployees([]));
  }, [propEmployees, reduxEmployees]);

  useEffect(() => {
    if (reduxEmployees && reduxEmployees.length > 0) {
      setFetchedEmployees(reduxEmployees);
    } else {
      loadLatestEmployees();
    }
  }, [reduxEmployees, loadLatestEmployees]);

  useEffect(() => {
    if (controlledIsOpen) {
      setDraftReviewer(currentReviewer || 'Unassigned');
      setDraftTester(currentTester || 'Unassigned');
      if (initialRole) {
        setAssignmentRole(initialRole);
      }
      if (!fetchedEmployees || fetchedEmployees.length === 0) {
        loadLatestEmployees();
      }
    }
  }, [controlledIsOpen, initialRole, currentReviewer, currentTester, fetchedEmployees, loadLatestEmployees]);

  const handleOpenModal = () => {
    loadLatestEmployees();
    setDraftReviewer(currentReviewer || 'Unassigned');
    setDraftTester(currentTester || 'Unassigned');
    setIsOpen(true);
  };

  // Combine employees from Redux store, props, or fresh API fetch
  const activeEmployees = useMemo(() => {
    if (reduxEmployees && reduxEmployees.length > 0) return reduxEmployees;
    if (propEmployees && propEmployees.length > 0) return propEmployees;
    return fetchedEmployees;
  }, [reduxEmployees, propEmployees, fetchedEmployees]);

  // Group employees dynamically strictly by their department from the Employee page
  const departmentGroups = useMemo(() => {
    const groups = {};
    (activeEmployees || []).forEach((emp) => {
      const rawDept = String(emp.department || emp.dept || emp.department_name || 'General').trim();
      if (!rawDept) return;
      if (!groups[rawDept]) groups[rawDept] = [];
      groups[rawDept].push(emp);
    });
    return groups;
  }, [activeEmployees]);

  // Total departments and members statistics
  const totalDepartmentsCount = Object.keys(departmentGroups).length;
  const totalMembersCount = (activeEmployees || []).length;

  // Filter employees by search query & active assignment role
  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    // If QA Tester tab is active, filter or prioritize Testing / QA departments
    let groupsToFilter = departmentGroups;
    if (assignmentRole === 'tester') {
      const testingGroups = {};
      Object.entries(departmentGroups).forEach(([deptName, members]) => {
        const isTestingDept = deptName.toLowerCase().includes('test') || deptName.toLowerCase().includes('qa') || deptName.toLowerCase().includes('quality');
        if (isTestingDept || q) {
          testingGroups[deptName] = members;
        }
      });
      // Fallback if no testing dept found
      groupsToFilter = Object.keys(testingGroups).length > 0 ? testingGroups : departmentGroups;
    }

    if (!q) return groupsToFilter;

    const result = {};
    Object.entries(groupsToFilter).forEach(([deptName, members]) => {
      const matchingMembers = members.filter((emp) => {
        const empId = String(emp.empId || emp.employee_id || emp.id || '').toLowerCase();
        const name = String(emp.name || emp.full_name || '').toLowerCase();
        const role = String(emp.role || emp.jobTitle || emp.job_role || '').toLowerCase();
        return name.includes(q) || role.includes(q) || empId.includes(q) || deptName.toLowerCase().includes(q);
      });

      if (matchingMembers.length > 0 || deptName.toLowerCase().includes(q)) {
        result[deptName] = matchingMembers;
      }
    });

    return result;
  }, [departmentGroups, searchQuery, assignmentRole]);

  const toggleDeptCollapse = (deptName) => {
    setCollapsedDepts((prev) => ({
      ...prev,
      [deptName]: !prev[deptName],
    }));
  };

  const parseList = (str) => {
    if (!str || str === 'Unassigned') return [];
    if (Array.isArray(str)) return str.filter((s) => s && s !== 'Unassigned');
    return String(str).split(',').map((s) => s.trim()).filter((s) => s && s !== 'Unassigned');
  };

  const formatList = (arr) => {
    const filtered = arr.filter((s) => s && s !== 'Unassigned');
    return filtered.length > 0 ? filtered.join(', ') : 'Unassigned';
  };

  const handlePickMember = (emp) => {
    const empName = emp.name || emp.full_name;
    if (assignmentRole === 'reviewer') {
      const currentList = parseList(draftReviewer);
      let updatedList;
      if (currentList.some((n) => n.toLowerCase() === empName.toLowerCase())) {
        updatedList = currentList.filter((n) => n.toLowerCase() !== empName.toLowerCase());
      } else {
        updatedList = [...currentList, empName];
      }
      setDraftReviewer(formatList(updatedList));
    } else {
      const currentList = parseList(draftTester);
      let updatedList;
      if (currentList.some((n) => n.toLowerCase() === empName.toLowerCase())) {
        updatedList = currentList.filter((n) => n.toLowerCase() !== empName.toLowerCase());
      } else {
        updatedList = [...currentList, empName];
      }
      setDraftTester(formatList(updatedList));
    }
  };

  const handleSubmitModal = () => {
    closeModal();
    if (onSubmitAssignments) {
      onSubmitAssignments(draftReviewer, draftTester);
    } else if (onSelect) {
      onSelect(draftReviewer, draftTester);
    } else {
      if (onSelectReviewer && draftReviewer !== currentReviewer) {
        onSelectReviewer(draftReviewer);
      }
      if (onSelectTester && draftTester !== currentTester) {
        onSelectTester(draftTester);
      }
    }
  };

  const handleClearRole = (roleType, e) => {
    e.stopPropagation();
    const newRev = roleType === 'reviewer' ? 'Unassigned' : (currentReviewer || 'Unassigned');
    const newTest = roleType === 'tester' ? 'Unassigned' : (currentTester || 'Unassigned');

    if (onSubmitAssignments) {
      onSubmitAssignments(newRev, newTest);
    } else if (onSelect) {
      onSelect(newRev, newTest);
    } else {
      if (roleType === 'reviewer' && onSelectReviewer) onSelectReviewer(newRev);
      if (roleType === 'tester' && onSelectTester) onSelectTester(newTest);
    }
  };

  const selectedReviewerVal = currentReviewer || 'Unassigned';
  const selectedTesterVal = currentTester || 'Unassigned';

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <>
      {!hideTrigger && (
        inline ? (
          <div className="flex flex-col gap-1.5 text-xs">
            {showReviewer && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setAssignmentRole('reviewer');
                  handleOpenModal();
                }}
                className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 font-medium transition-colors disabled:opacity-60 group"
                title="Click to select or change Reviewer"
              >
                <Code2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="text-slate-500 font-medium">Reviewer:</span>
                <strong className="text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 underline decoration-slate-300 dark:decoration-slate-600 underline-offset-2">
                  {selectedReviewerVal}
                </strong>
                {selectedReviewerVal !== 'Unassigned' && !disabled && (
                  <X
                    className="w-3.5 h-3.5 text-slate-400 hover:text-red-500 cursor-pointer shrink-0 ml-0.5"
                    onClick={(e) => handleClearRole('reviewer', e)}
                  />
                )}
              </button>
            )}

            {showTester && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setAssignmentRole('tester');
                  handleOpenModal();
                }}
                className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 font-medium transition-colors disabled:opacity-60 group"
                title="Click to select or change Tester"
              >
                <FlaskConical className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                <span className="text-slate-500 font-medium">Tester:</span>
                <strong className="text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 underline decoration-slate-300 dark:decoration-slate-600 underline-offset-2">
                  {selectedTesterVal}
                </strong>
                {selectedTesterVal !== 'Unassigned' && !disabled && (
                  <X
                    className="w-3.5 h-3.5 text-slate-400 hover:text-red-500 cursor-pointer shrink-0 ml-0.5"
                    onClick={(e) => handleClearRole('tester', e)}
                  />
                )}
              </button>
            )}
          </div>
        ) : (
          <div className="w-full space-y-2">
            {/* Trigger Button */}
            <button
              type="button"
              disabled={disabled}
              onClick={handleOpenModal}
              className="w-full text-left p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-primary-500 transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-60 shadow-sm space-y-1.5 group"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Review & Testing Assignment</span>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-primary-500 transition-colors" />
              </div>

              <div className={`grid grid-cols-1 ${showReviewer && showTester ? 'sm:grid-cols-2' : ''} gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]`}>
                {showReviewer && (
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Code2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">
                        Reviewer: <strong>{selectedReviewerVal}</strong>
                      </span>
                    </div>
                    {selectedReviewerVal !== 'Unassigned' && !disabled && (
                      <X
                        className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 cursor-pointer shrink-0 ml-1"
                        onClick={(e) => handleClearRole('reviewer', e)}
                      />
                    )}
                  </div>
                )}

                {showTester && (
                  <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FlaskConical className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                      <span className="truncate">
                        Tester: <strong>{selectedTesterVal}</strong>
                      </span>
                    </div>
                    {selectedTesterVal !== 'Unassigned' && !disabled && (
                      <X
                        className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 cursor-pointer shrink-0 ml-1"
                        onClick={(e) => handleClearRole('tester', e)}
                      />
                    )}
                  </div>
                )}
              </div>
            </button>
          </div>
        )
      )}

      {/* Reviewer & Tester Selection Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title=""
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4 text-xs font-sans">
          {/* Slot Switcher Tabs: Reviewer vs Tester */}
          <div className="p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center gap-1 border border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => setAssignmentRole('reviewer')}
              className={`flex-1 py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                assignmentRole === 'reviewer'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm border border-slate-200 dark:border-slate-800'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Code2 className="w-4 h-4 text-amber-500" />
              <span>Assign Reviewers (Any Department)</span>
            </button>

            <button
              type="button"
              onClick={() => setAssignmentRole('tester')}
              className={`flex-1 py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                assignmentRole === 'tester'
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm border border-slate-200 dark:border-slate-800'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <FlaskConical className="w-4 h-4 text-purple-500" />
              <span>Assign Testers (Testing Department)</span>
            </button>
          </div>

          {/* Top Header Bar: DEPARTMENTS (Count) + Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-extrabold uppercase tracking-wider text-xs">
              <div className="w-7 h-7 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <span>
                DEPARTMENTS ({totalDepartmentsCount}) — {assignmentRole === 'reviewer' ? 'Reviewer Selection' : 'Tester Selection'}
              </span>
            </div>

            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={assignmentRole === 'tester' ? "Search tester name or testing department..." : "Search member name or role..."}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Subheader Stats Bar */}
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
              <UserCheck className="w-3.5 h-3.5 text-primary-500" />
              <span>
                Selected: Reviewer (<strong className="text-amber-600 dark:text-amber-400">{draftReviewer}</strong>) | Tester (<strong className="text-purple-600 dark:text-purple-400">{draftTester}</strong>)
              </span>
            </div>
            <div>
              <span>{totalMembersCount} Total Members across {totalDepartmentsCount} Departments</span>
            </div>
          </div>

          {/* Collapsible Department Cards List */}
          <div className="max-h-[380px] overflow-y-auto space-y-3.5 pr-1">
            {Object.keys(filteredGroups).length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                No members matching search query "{searchQuery}"
              </div>
            ) : (
              Object.entries(filteredGroups).map(([deptName, members]) => {
                const isCollapsed = Boolean(collapsedDepts[deptName]);
                const isTestingDepartment = deptName.toLowerCase().includes('test') || deptName.toLowerCase().includes('qa');

                return (
                  <div
                    key={deptName}
                    className={`rounded-2xl border p-4 space-y-3 transition-all ${
                      assignmentRole === 'tester' && isTestingDepartment
                        ? 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-300 dark:border-purple-900'
                        : 'bg-slate-50/90 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    {/* Department Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-md flex items-center justify-center ${
                          isTestingDepartment
                            ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400'
                            : 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400'
                        }`}>
                          {isTestingDepartment ? <FlaskConical className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                        </div>
                        <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100">
                          {deptName}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold text-[10px]">
                          {members.length} {members.length === 1 ? 'member' : 'members'}
                        </span>
                        {isTestingDepartment && (
                          <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 font-extrabold text-[10px]">
                            Testing Department
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleDeptCollapse(deptName)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        <span>{isCollapsed ? 'Show Members' : 'Hide Members'}</span>
                        {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {/* Department Members List */}
                    {!isCollapsed && (
                      <div className="space-y-2 pt-1">
                        {members.length === 0 ? (
                          <div className="p-3 text-center text-[11px] text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                            No members assigned to this department
                          </div>
                        ) : (
                          members.map((emp) => {
                            const empName = emp.name || emp.full_name;
                            const empRole = emp.role || emp.jobTitle || emp.job_role || 'Employee';
                            const isReviewerSelected = parseList(draftReviewer).some((n) => n.toLowerCase() === empName.toLowerCase());
                            const isTesterSelected = parseList(draftTester).some((n) => n.toLowerCase() === empName.toLowerCase());
                            const isSelectedCurrentRole = assignmentRole === 'reviewer' ? isReviewerSelected : isTesterSelected;

                            return (
                              <div
                                key={emp.id || empName}
                                onClick={() => handlePickMember(emp)}
                                className={`p-3 rounded-xl bg-white dark:bg-slate-900 border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                  isSelectedCurrentRole
                                    ? 'border-primary-500 ring-2 ring-primary-500/20 shadow-sm'
                                    : 'border-slate-200/80 dark:border-slate-800 hover:border-primary-400 hover:shadow-sm'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  {/* Selection Checkbox */}
                                  <input
                                    type="checkbox"
                                    checked={isSelectedCurrentRole}
                                    onChange={() => handlePickMember(emp)}
                                    className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 cursor-pointer"
                                  />

                                  {/* Avatar Initials Badge */}
                                  <div className={`w-8 h-8 rounded-full text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-sm ${
                                    isTestingDepartment ? 'bg-purple-500' : 'bg-cyan-500'
                                  }`}>
                                    {getInitials(empName)}
                                  </div>

                                  {/* Member Info */}
                                  <div>
                                    <h5 className="text-xs font-medium text-slate-900 dark:text-slate-100">
                                      {empName}
                                    </h5>
                                    <p className="text-[11px] text-slate-400 font-medium">
                                      {empRole}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  {isReviewerSelected && (
                                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold border border-amber-200">
                                      Reviewer
                                    </span>
                                  )}
                                  {isTesterSelected && (
                                    <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300 text-[10px] font-bold border border-purple-200">
                                      Tester
                                    </span>
                                  )}
                                  {isSelectedCurrentRole && (
                                    <Check className="w-4 h-4 text-primary-600 shrink-0" />
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Modal Footer with Submit Button */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-xs sm:max-w-md">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Selected Assignments:</span>{' '}
              <span className="text-amber-600 dark:text-amber-400 font-bold">Reviewer: {draftReviewer}</span>
              {' | '}
              <span className="text-purple-600 dark:text-purple-400 font-bold">Tester: {draftTester}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitModal}
                className="px-4 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold transition-colors shadow-sm text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Submit Assignments</span>
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ReviewerSearchSelect;

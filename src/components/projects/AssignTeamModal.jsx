import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { UserCheck, Search, X, Filter } from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import { useSelector, useDispatch } from 'react-redux';
import { employeeService } from '../../services/employeeService';
import { projectService } from '../../services/projectService';
import { adminService } from '../../services/adminService';
import { isDesignatedProjectLead, parseAssignedTeam } from '../../utils/helpers';

// In-memory cache for employee list to prevent modal blinking/re-fetching
let cachedAssignEmployees = null;

const isPersonMatching = (target, emp) => {
  if (!target || !emp) return false;
  const targetStr = (typeof target === 'object' ? (target.name || target.full_name || target.label || '') : String(target)).toLowerCase().trim();
  if (!targetStr || targetStr === 'unassigned' || targetStr === 'none' || targetStr === 'null') return false;

  const cleanTarget = targetStr
    .replace(/\[.*?\]/g, '')
    .replace(/\(.*?\)/g, '')
    .trim();

  const empName = String(emp.name || emp.full_name || '').toLowerCase().trim();
  const empEmail = String(emp.email || emp.corporate_email || emp.loginEmail || '').toLowerCase().trim();
  const empId = String(emp.id || emp.empId || emp.employee_id || '').toLowerCase().trim();

  if (empName) {
    if (targetStr === empName || cleanTarget === empName) return true;
    if (cleanTarget && (cleanTarget.includes(empName) || empName.includes(cleanTarget))) return true;
    if (targetStr.includes(empName)) return true;
  }
  if (empEmail) {
    if (targetStr === empEmail || cleanTarget === empEmail) return true;
    if (targetStr.includes(empEmail) || cleanTarget.includes(empEmail)) return true;
    const emailPrefix = empEmail.split('@')[0];
    if (emailPrefix && (cleanTarget === emailPrefix || cleanTarget.includes(emailPrefix))) return true;
  }
  if (empId) {
    if (targetStr === empId || targetStr.includes(empId) || cleanTarget === empId) return true;
  }
  return false;
};

export const AssignTeamModal = ({ isOpen, onClose, project, onSave }) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const reduxProjects = useSelector((state) => state.projects?.projects || []);
  const activeProj = useMemo(() => {
    if (!project) return null;
    const pId = String(project.id || project.rawId || project.project_id || '');
    const found = reduxProjects.find((p) => String(p?.project_id || p?.id || p?.rawId || '') === pId);
    return { ...project, ...(found || {}) };
  }, [project, reduxProjects]);

  const rawLead = activeProj?.lead || activeProj?.project_lead || activeProj?.projectLead || project?.lead || project?.project_lead || project?.projectLead || '';
  const rawManager = activeProj?.manager || activeProj?.project_manager || activeProj?.projectManager || project?.manager || project?.project_manager || project?.projectManager || '';

  const isAssignedLead = useMemo(() => {
    if (!project || !user) return false;
    const isLeadRole = ['TL', 'LEAD', 'TEAM_LEAD', 'TEAM LEAD'].includes(userRole);
    if (rawLead && isPersonMatching(rawLead, user)) return true;
    return isDesignatedProjectLead(project, user) || isLeadRole;
  }, [project, user, userRole, rawLead]);

  const isAssignedManager = useMemo(() => {
    if (!project || !user) return false;
    const isMgrRole = ['MANAGER', 'PROJECT_MANAGER', 'MGR'].includes(userRole);
    if (rawManager && isPersonMatching(rawManager, user)) return true;
    return isMgrRole;
  }, [project, user, userRole, rawManager]);
  const [employees, setEmployees] = useState(cachedAssignEmployees || []);
  const [currentTeam, setCurrentTeam] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedMap, setSelectedMap] = useState({});
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const projectId = project?.id || project?.rawId;
  const prevOpenRef = React.useRef(false);
  const prevProjectIdRef = React.useRef(null);

  useEffect(() => {
    if (isOpen && (!prevOpenRef.current || prevProjectIdRef.current !== projectId)) {
      const parsed = parseAssignedTeam(project?.team, project?.teamMembers || project?.team_members);
      setCurrentTeam(parsed || []);
      setSelectedMap({});
      setSearchQuery('');
      setSelectedDepartment('All');

      if (!cachedAssignEmployees || cachedAssignEmployees.length === 0) {
        setLoading(true);
        employeeService.getEmployees()
          .then((list) => {
            const safeList = Array.isArray(list) ? list : [];
            cachedAssignEmployees = safeList;
            setEmployees(safeList);
          })
          .catch((err) => console.error('Failed to fetch employees:', err))
          .finally(() => setLoading(false));
      } else {
        setEmployees(cachedAssignEmployees);
        setLoading(false);
      }
    }
    prevOpenRef.current = isOpen;
    prevProjectIdRef.current = projectId;
  }, [isOpen, projectId]);

  const handleToggleSelect = (empName) => {
    setSelectedMap((prev) => ({ ...prev, [empName]: !prev[empName] }));
  };

  const handleRemoveCurrentMember = (memberName) => {
    setCurrentTeam((prev) =>
      prev.filter((m) => (typeof m === 'object' ? m.name : m).toLowerCase().trim() !== memberName.toLowerCase().trim())
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!project) return;
    const isAuthorized = isAdmin || isAssignedLead || isAssignedManager;
    if (!isAuthorized) {
      alert(`Permission Denied: Only the designated Project Lead (${project.lead || 'Unassigned'}), Project Manager (${project.manager || 'Unassigned'}), or Admin can assign team members for "${project.title}".`);
      return;
    }
    setSaving(true);

    try {
      const selectedNames = Object.keys(selectedMap).filter((name) => selectedMap[name]);

      // Combine preserved current team + newly assigned members
      const newlyAddedMembers = selectedNames.map((name) => ({
        name,
        role: 'Team Member',
        progress: 0,
      }));

      const updatedTeamList = [...currentTeam, ...newlyAddedMembers];

      const targetId = project.rawId || project.id;
      const updaterName = user?.name || user?.full_name || user?.username || project.lead || 'Project Lead';
      const updatedProj = await projectService.updateProject(targetId, {
        ...project,
        team: updatedTeamList,
        teamMembers: JSON.stringify(updatedTeamList),
        budgetUpdatedBy: updaterName,
        budget_updated_by: updaterName,
      });

      // Dispatch notifications to assigned team members
      const notificationAssignments = selectedNames.map((name) => {
        const empObj = employees.find(
          (e) => (e.name || e.full_name || '').toLowerCase().trim() === name.toLowerCase().trim()
        );
        return {
          employee_name: name,
          email: empObj?.email || empObj?.corporate_email || empObj?.loginEmail || '',
          task_title: 'Project Assignment',
          task_description: 'Assigned to Project Team',
          priority: 'medium',
          due_date: project?.dueDate || project?.deadline || '',
        };
      });

      // Dynamically determine the assigner role
      let assignerRole = 'Admin';
      let assignerRoleType = 'ADMIN';

      if (isAdmin) {
        assignerRole = 'Admin';
        assignerRoleType = 'ADMIN';
      } else if (isAssignedManager) {
        assignerRole = 'Project Manager';
        assignerRoleType = 'MANAGER';
      } else if (isAssignedLead) {
        assignerRole = 'Project Lead';
        assignerRoleType = 'TL';
      } else if (['MANAGER', 'PROJECT_MANAGER', 'MGR'].includes(userRole)) {
        assignerRole = 'Project Manager';
        assignerRoleType = 'MANAGER';
      } else if (['TL', 'LEAD', 'TEAM_LEAD', 'TEAM LEAD'].includes(userRole)) {
        assignerRole = 'Project Lead';
        assignerRoleType = 'TL';
      }

      if (notificationAssignments.length > 0) {
        projectService.notifyTeamMembers(project.rawId || project.id || project.title, {
          assigned_by: user?.name || user?.full_name || user?.username || assignerRole,
          assigned_by_id: user?.employee_id || user?.id || user?.username || '',
          assigned_by_role: assignerRole,
          assigner_role_type: assignerRoleType,
          previous_team: currentTeam,
          assignments: notificationAssignments,
        }).catch((err) => console.warn('Team email notification dispatch notice:', err));
      }

      // Record employee change log for Admin details page
      try {
        const oldTeamMembers = Array.isArray(project.team)
          ? project.team.map(m => typeof m === 'object' ? m.name : m).join(', ')
          : (project.teamMembers || 'None');
        const newTeamMembers = selectedNames.join(', ') || 'None';

        await adminService.recordAssignmentChange({
          change_type: 'EMPLOYEE_CHANGE',
          entity_type: 'PROJECT',
          entity_id: String(project.rawId || project.id),
          entity_title: project.title,
          old_value: oldTeamMembers || 'None',
          new_value: newTeamMembers,
          changed_by: user?.name || user?.full_name || project.lead || 'Project Lead',
          changed_by_role: user?.role || 'TL',
          details: `Project team members assigned/updated: ${newTeamMembers}`
        });

        // Ensure Team Member Update comment is recorded immediately for real-time display
        const memberNames = updatedTeamList.map((m) => (typeof m === 'object' ? (m.name || m.full_name) : m)).filter(Boolean).join(', ') || 'None';
        await projectService.createProjectComment(targetId, {
          message: `Team Member Update: Team members updated: ${memberNames} by ${updaterName}.`,
          comment_type: 'status',
          author_name: updaterName,
        }, project).catch(() => {});

      } catch (logErr) {
        console.warn('Failed recording assignment change:', logErr);
      }

      if (onSave) {
        onSave(updatedProj, notificationAssignments);
      }
      onClose();
    } catch (err) {
      console.error('Failed to save team assignment:', err);
      alert(err.message || 'Failed to save team assignment');
    } finally {
      setSaving(false);
    }
  };

  const selectedCount = Object.values(selectedMap).filter(Boolean).length;



  // Rule 1: Project Lead and Manager names must not appear in team member assignment list
  // Rule 2: Assigned team members must not appear in the available team member list & excluded from department lists
  const availableEmployees = useMemo(() => {
    return employees.filter((emp) => {
      // Exclude Project Lead
      if (isPersonMatching(rawLead, emp)) return false;

      // Exclude Project Manager
      if (isPersonMatching(rawManager, emp)) return false;

      // Exclude already assigned Team Members
      for (const m of currentTeam) {
        if (isPersonMatching(m, emp)) return false;
      }

      return true;
    });
  }, [employees, rawLead, rawManager, currentTeam]);

  const departmentsList = useMemo(() => {
    const depts = new Set();
    availableEmployees.forEach((emp) => {
      const dept = (emp.department || 'Engineering').trim();
      if (dept) depts.add(dept);
    });
    return ['All', ...Array.from(depts)];
  }, [availableEmployees]);

  const displayedEmployees = useMemo(() => {
    return availableEmployees.filter((emp) => {
      const dept = (emp.department || 'Engineering').trim();
      const matchesDept = selectedDepartment === 'All' || dept.toLowerCase() === selectedDepartment.toLowerCase();
      if (!matchesDept) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      const name = String(emp.name || emp.full_name || '').toLowerCase();
      const role = String(emp.role || emp.jobTitle || emp.job_role || '').toLowerCase();
      return name.includes(q) || role.includes(q) || dept.toLowerCase().includes(q);
    });
  }, [availableEmployees, selectedDepartment, searchQuery]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Team"
    >
      <form
        onSubmit={handleSubmit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
            e.preventDefault();
          }
        }}
        className="space-y-4 max-h-[75vh] flex flex-col"
      >
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading employees...</div>
        ) : employees.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No active employees found.</div>
        ) : (
          <div className="flex flex-col flex-1 min-h-0 space-y-3">
            {/* Currently Assigned Members Banner */}
            {currentTeam.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2 shrink-0">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span className="text-xs font-bold text-black dark:text-white">Assigned Team Member ({currentTeam.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                  {currentTeam.map((member) => {
                    const mName = typeof member === 'object' ? member.name : member;
                    return (
                      <span
                        key={mName}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-medium shadow-2xs"
                      >
                        <span>{mName}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCurrentMember(mName)}
                          className="text-slate-400 hover:text-rose-600 transition-colors"
                          title={`Unassign ${mName}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Header Controls: Department Dropdown & Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 py-1">
              {/* Department Dropdown */}
              <div className="flex items-center gap-2 shrink-0">
                <Filter className="w-4 h-4 text-indigo-500 shrink-0 ml-0.5" />
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer hover:border-slate-300 transition-colors"
                >
                  <option value="All">All Departments</option>
                  {departmentsList.filter(d => d !== 'All').map((dept) => {
                    const cleanName = dept.replace(/\s*Department$/i, '').trim() || dept;
                    return (
                      <option key={dept} value={dept}>
                        {cleanName}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Search Box */}
              <div className="relative w-full sm:w-52 shrink-0">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search member name or role..."
                  className="w-full pl-8 pr-8 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Selection Counter */}
            <div className="flex items-center justify-between text-xs text-slate-500 shrink-0 px-1">
              <span className="font-semibold">{selectedCount} Employee(s) Selected</span>
            </div>

            {/* Department Members List */}
            <div className="overflow-y-auto space-y-2 pr-1 flex-1 min-h-0">
              {displayedEmployees.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No members found in {selectedDepartment === 'All' ? 'any department' : selectedDepartment.replace(/\s*Department$/i, '').trim()}.
                </div>
              ) : (
                displayedEmployees.map((emp) => {
                  const empName = emp.name || emp.full_name;
                  const isSelected = !!selectedMap[empName];
                  const empDept = (emp.department || 'Engineering').trim();

                  return (
                    <div
                      key={emp.id || empName}
                      className={`rounded-xl border p-3 transition-all duration-200 ${
                        isSelected
                          ? 'border-primary-500/80 bg-white dark:bg-slate-900 shadow-sm'
                          : 'border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(empName)}
                          className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                        <Avatar src={emp.avatar} name={empName} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{empName}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {emp.role || emp.jobTitle || emp.job_role || 'Employee'}
                            {selectedDepartment === 'All' && ` • ${empDept}`}
                          </p>
                        </div>
                      </label>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <Button variant="outline" type="button" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} disabled={loading} icon={UserCheck} className="bg-primary-600 hover:bg-primary-700 text-white font-bold">
            Save & Assign Team
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AssignTeamModal;

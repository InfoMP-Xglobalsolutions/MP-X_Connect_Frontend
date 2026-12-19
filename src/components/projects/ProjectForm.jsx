import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSelector } from 'react-redux';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { employeeService } from '../../services/employeeService';
import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { adminService } from '../../services/adminService';
import { isDesignatedProjectLead, isProjectTeamMember } from '../../utils/helpers';
import { X, Mail, Plus, ChevronDown, Check } from '@/icons/pageIcons';

const DEFAULT_PROJECT_TYPES = [
  'Marketing Projects',
  'Construction Projects',
  'Research and development',
  'IT and Software Projects',
];

export const ProjectForm = ({ initialData, onSubmit, onCancel, isLoading, showTeamMembers = false }) => {
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isLeadOrManager = ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'MANAGER', 'LEAD'].includes(userRole);

  const isAssignedLead = initialData ? isDesignatedProjectLead(initialData, user) : true;
  const canEditProject = isAdmin || isAssignedLead;
  const isNonLeadUser = Boolean(initialData && !canEditProject);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    client: '',
    budget: '',
    progress: 0,
    startDate: '',
    dueDate: '',
    lead: '',
    manager: '',
    reviewer: '',
    teamMembers: [],
    priority: 'high',
    status: 'in_progress',
    projectType: '',
  });
  const [projectTypes, setProjectTypes] = useState(() => {
    let custom = [];
    try {
      const saved = localStorage.getItem('mpx_custom_project_types');
      if (saved) custom = JSON.parse(saved);
    } catch {}
    const combined = [...DEFAULT_PROJECT_TYPES, ...(Array.isArray(custom) ? custom : [])];
    return Array.from(new Set(combined.filter(Boolean)));
  });
  const [isProjectTypeDropdownOpen, setIsProjectTypeDropdownOpen] = useState(false);
  const [projectTypeHighlightedIndex, setProjectTypeHighlightedIndex] = useState(-1);
  const [isAddingCustomType, setIsAddingCustomType] = useState(false);
  const [customTypeInput, setCustomTypeInput] = useState('');
  const projectTypeContainerRef = useRef(null);
  const [employees, setEmployees] = useState([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (projectTypeContainerRef.current && !projectTypeContainerRef.current.contains(e.target)) {
        setIsProjectTypeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (initialData) {
      const rawManager = initialData.manager || initialData.project_manager || initialData.projectManager || '';
      const cleanManager = typeof rawManager === 'string' ? rawManager.replace(/^\[.*?\]\s*/, '').trim() : (rawManager || '');
      const rawLead = initialData.lead || initialData.project_lead || initialData.projectLead || '';
      const cleanLead = typeof rawLead === 'string' ? rawLead.replace(/^\[.*?\]\s*/, '').trim() : (rawLead || '');

      setFormData({
        ...initialData,
        lead: cleanLead,
        manager: cleanManager,
        budget: initialData.budget !== null && initialData.budget !== undefined && Number(initialData.budget) > 0 ? initialData.budget : '',
        progress: initialData.progress !== undefined && initialData.progress !== null ? Number(initialData.progress) : 0,
        reviewer: initialData.reviewer || initialData.reviewerName || '',
        projectType: initialData.projectType || initialData.project_type || '',
        teamMembers: typeof initialData.teamMembers === 'string' 
          ? initialData.teamMembers.split(', ').filter(m => m.trim()) 
          : (initialData.teamMembers || []),
      });
    }
  }, [initialData]);

  useEffect(() => {
    projectService.getProjectTypes()
      .then(types => {
        if (types && types.length > 0) {
          setProjectTypes(prev => Array.from(new Set([...prev, ...types])));
        }
      })
      .catch(err => console.error('Failed to load project types:', err));
  }, []);

  const filteredProjectTypes = useMemo(() => {
    const query = String(formData.projectType || '').trim().toLowerCase();
    if (!query) {
      return projectTypes;
    }
    return projectTypes.filter((pt) => {
      const label = typeof pt === 'object' ? pt.label || pt.name || pt.value : pt;
      return String(label).toLowerCase().includes(query);
    });
  }, [projectTypes, formData.projectType]);

  const handleSelectProjectType = async (val) => {
    const trimmed = String(val || '').trim();
    setFormData(prev => ({ ...prev, projectType: trimmed }));
    setIsProjectTypeDropdownOpen(false);
    setProjectTypeHighlightedIndex(-1);

    if (trimmed && !projectTypes.some((pt) => {
      const label = typeof pt === 'object' ? pt.name || pt.value || pt.label : pt;
      return String(label || '').trim().toLowerCase() === trimmed.toLowerCase();
    })) {
      const updated = [...projectTypes, trimmed];
      setProjectTypes(updated);
      try {
        const saved = localStorage.getItem('mpx_custom_project_types');
        const list = saved ? JSON.parse(saved) : [];
        if (!list.includes(trimmed)) {
          list.push(trimmed);
          localStorage.setItem('mpx_custom_project_types', JSON.stringify(list));
        }
      } catch {}
      try {
        await projectService.createProjectType(trimmed);
      } catch (err) {
        console.warn('Failed saving project type to backend:', err);
      }
    }
  };

  const handleDeleteCustomProjectType = (e, typeToDelete) => {
    e.preventDefault();
    e.stopPropagation();
    const typeStr = String(typeToDelete || '').trim();
    const updated = projectTypes.filter(
      (pt) => String(pt || '').trim().toLowerCase() !== typeStr.toLowerCase()
    );
    setProjectTypes(updated);
    try {
      const saved = localStorage.getItem('mpx_custom_project_types');
      const list = saved ? JSON.parse(saved) : [];
      const filtered = list.filter(t => String(t).toLowerCase() !== typeStr.toLowerCase());
      localStorage.setItem('mpx_custom_project_types', JSON.stringify(filtered));
    } catch {}
    if (String(formData.projectType || '').trim().toLowerCase() === typeStr.toLowerCase()) {
      setFormData(prev => ({ ...prev, projectType: '' }));
    }
  };

  useEffect(() => {
    const fetchEmployees = async () => {
      setIsLoadingEmployees(true);
      try {
        const employeesData = await employeeService.getEmployees();
        setEmployees(employeesData);
      } catch (error) {
        console.error('Failed to fetch employees:', error);
      } finally {
        setIsLoadingEmployees(false);
      }
    };

    fetchEmployees();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      // Rule 1: If Lead or Manager is assigned, remove them from teamMembers if they were selected
      if (name === 'lead' || name === 'manager') {
        const valLower = String(value || '').trim().toLowerCase();
        if (valLower && Array.isArray(updated.teamMembers)) {
          updated.teamMembers = updated.teamMembers.filter(
            m => String(m).trim().toLowerCase() !== valLower
          );
        }
      }
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const isClosingOrCompleting = formData.status === 'completed' || formData.status === 'closed';
    const projectId = initialData?.rawId || initialData?.id;

    if (initialData && isClosingOrCompleting) {
      try {
        const allTasks = await taskService.getTasks().catch(() => []);
        const pTitle = String(initialData.title || formData.title || '').toLowerCase().trim();
        const pId = String(projectId || '').toLowerCase().trim();

        const projTasks = (allTasks || []).filter((t) => {
          const tProj = String(t.projectName || t.project_association || t.project || '').toLowerCase().trim();
          const tProjId = String(t.projectId || t.project_id || '').toLowerCase().trim();
          return (pTitle && (tProj === pTitle || tProj.includes(pTitle) || pTitle.includes(tProj))) || (pId && (tProjId === pId || tProjId.endsWith(pId) || pId.endsWith(tProjId)));
        });

        const incompleteTasks = projTasks.filter((t) => {
          const s = String(t.status || '').toLowerCase().trim();
          return s !== 'done' && s !== 'completed';
        });

        if (incompleteTasks.length > 0) {
          alert(`Project Closure Restricted: Project "${formData.title}" cannot be closed or completed because ${incompleteTasks.length} associated task(s) are not yet Completed. All project tasks must reach Completed status before project closure.`);
          return;
        }
      } catch (err) {
        console.warn('Failed to verify project tasks prior to closure:', err);
      }
    }

    // Enforce that ONLY Admin can change the Project Lead / Manager
    const finalLead = isAdmin ? formData.lead : (initialData?.lead || formData.lead);
    const finalManager = isAdmin ? formData.manager : (initialData?.manager || formData.manager);
    const cleanFinalLead = typeof finalLead === 'string' ? finalLead.replace(/^\[.*?\]\s*/, '').trim() : (finalLead || '');
    const cleanFinalManager = typeof finalManager === 'string' ? finalManager.replace(/^\[.*?\]\s*/, '').trim() : (finalManager || '');

    const formattedTeam = Array.isArray(formData.teamMembers) 
      ? formData.teamMembers.join(', ') 
      : formData.teamMembers;

    // Record Lead Change if Lead changed
    if (initialData && initialData.lead !== finalLead) {
      const oldLead = initialData.lead || 'Unassigned';
      const newLead = finalLead || 'Unassigned';

      // 1. Log in Admin details history page
      adminService.recordAssignmentChange({
        change_type: 'LEAD_CHANGE',
        entity_type: 'PROJECT',
        entity_id: String(projectId || ''),
        entity_title: formData.title,
        old_value: oldLead,
        new_value: newLead,
        changed_by: user?.name || user?.full_name || 'Admin',
        changed_by_role: user?.role || 'ADMIN',
        details: `Project lead changed from '${oldLead}' to '${newLead}' by Admin.`
      });

// Lead update comment is recorded automatically by project service update
    }

    // Record Employee Change if Team Members changed
    const oldTeamStr = Array.isArray(initialData?.teamMembers)
      ? initialData.teamMembers.join(', ')
      : (initialData?.teamMembers || 'None');

    if (initialData && oldTeamStr !== formattedTeam) {
      // 1. Log in Admin details history page
      adminService.recordAssignmentChange({
        change_type: 'EMPLOYEE_CHANGE',
        entity_type: 'PROJECT',
        entity_id: String(projectId || ''),
        entity_title: formData.title,
        old_value: oldTeamStr || 'None',
        new_value: formattedTeam || 'None',
        changed_by: user?.name || user?.full_name || 'Project Lead',
        changed_by_role: user?.role || 'TL',
        details: `Project team members changed from '${oldTeamStr}' to '${formattedTeam}'`
      });

// Team update comment is recorded automatically by project service update
    }

    if (formData.projectType && formData.projectType.trim()) {
      const ptTrimmed = formData.projectType.trim();
      if (!projectTypes.some(pt => String(pt).toLowerCase() === ptTrimmed.toLowerCase())) {
        try {
          const saved = localStorage.getItem('mpx_custom_project_types');
          const list = saved ? JSON.parse(saved) : [];
          if (!list.includes(ptTrimmed)) {
            list.push(ptTrimmed);
            localStorage.setItem('mpx_custom_project_types', JSON.stringify(list));
          }
        } catch {}
        projectService.createProjectType(ptTrimmed).catch(() => {});
      }
    }

    onSubmit({
      ...formData,
      projectType: formData.projectType || '',
      project_type: formData.projectType || '',
      lead: cleanFinalLead,
      manager: cleanFinalManager,
      project_manager: cleanFinalManager,
      budget: formData.budget !== '' && formData.budget !== null && formData.budget !== undefined && !isNaN(Number(formData.budget)) ? Number(formData.budget) : null,
      progress: Number(formData.progress) || 0,
      teamMembers: formattedTeam,
    });
  };

  // Helper to check if an employee is assigned the TL (Team Lead) role
  const isTeamLeadRole = (roleStr) => {
    if (!roleStr) return false;
    const r = String(roleStr).toLowerCase().trim();
    return (
      r === 'tl' ||
      r === 'team lead' ||
      r === 'team_lead' ||
      r === 'teamlead' ||
      r === 'project lead' ||
      r === 'project_lead' ||
      r.startsWith('tl ') ||
      r.startsWith('tl-') ||
      r.startsWith('tl/') ||
      r.endsWith(' tl') ||
      r.includes('team lead') ||
      r.includes('team_lead') ||
      r.includes('technical lead') ||
      r.includes('tech lead')
    );
  };

  // Only employees in the role of TL should show for selecting project lead
  const leadEmployees = employees.filter((emp) => {
    if (!emp) return false;
    return (
      isTeamLeadRole(emp.role) ||
      isTeamLeadRole(emp.job_role) ||
      isTeamLeadRole(emp.jobTitle) ||
      isTeamLeadRole(emp.userRole) ||
      isTeamLeadRole(emp.designation)
    );
  });
  
  let managerEmployees = employees.filter(emp => {
    if (!emp) return false;
    const r = String(emp.role || emp.job_role || emp.jobTitle || '').toUpperCase().trim();
    return r === 'MANAGER' || r.includes('MANAGER') || r === 'ADMIN' || r === 'SUPER_ADMIN' || r === 'MANAGEMENT';
  });
  if (managerEmployees.length === 0 && employees.length > 0) {
    managerEmployees = employees;
  }

  // For team members:
  // Rule 1: Once Lead and Manager are assigned to a project, their names should not appear in team member assignment list
  // Rule 2: Once a team member is assigned to a project, they should not appear in the available team member list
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
    }
    if (empId) {
      if (targetStr === empId || targetStr.includes(empId) || cleanTarget === empId) return true;
    }
    return false;
  };

  const assignedLead = formData.lead;
  const assignedManager = formData.manager;
  const currentAssignedMembers = Array.isArray(formData.teamMembers) ? formData.teamMembers : [];

  let teamMemberEmployees = employees.filter(emp => {
    if (isPersonMatching(assignedLead, emp)) return false;
    if (isPersonMatching(assignedManager, emp)) return false;
    for (const m of currentAssignedMembers) {
      if (isPersonMatching(m, emp)) return false;
    }

    return emp.role && (emp.role.toLowerCase() === 'employee' || emp.role === 'Employee');
  });

  // Fallback: if no employees with Employee role, show all non-lead employees
  if (teamMemberEmployees.length === 0 && employees.length > 0) {
    teamMemberEmployees = employees.filter(emp => {
      if (isPersonMatching(assignedLead, emp)) return false;
      if (isPersonMatching(assignedManager, emp)) return false;
      for (const m of currentAssignedMembers) {
        if (isPersonMatching(m, emp)) return false;
      }

      return emp.role && emp.role.toLowerCase() !== 'tl' && emp.role.toLowerCase() !== 'team lead';
    });
  }

  // Convert employees to select options
  const leadOptions = leadEmployees.map(emp => ({
    label: emp.name || emp.full_name || 'Unnamed',
    value: emp.name || emp.full_name || ''
  }));
  if (formData.lead && !leadOptions.some(opt => opt.value === formData.lead)) {
    leadOptions.unshift({ label: formData.lead, value: formData.lead });
  }

  const managerOptions = managerEmployees.map(emp => ({
    label: emp.name || emp.full_name || 'Unnamed',
    value: emp.name || emp.full_name || ''
  }));
  if (formData.manager && !managerOptions.some(opt => opt.value === formData.manager)) {
    const cleanLabel = String(formData.manager).replace(/^\[.*?\]\s*/, '').trim();
    managerOptions.unshift({ label: cleanLabel || formData.manager, value: formData.manager });
  }

  const teamMemberOptions = teamMemberEmployees.map(emp => ({
    label: emp.name,
    value: emp.name
  }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isNonLeadUser && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold">
          Project configuration, team, reviewer, budget, and status updates are locked to the designated Project Lead ({initialData?.lead || 'Unassigned'}).
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Input
            label="Project Title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            disabled={isNonLeadUser}
            placeholder="e.g. NextGen Microservice Gateway"
          />
        </div>

        <div className="sm:col-span-2 space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Project Description
          </label>
          <textarea
            name="description"
            rows="3"
            value={formData.description}
            onChange={handleChange}
            disabled={isNonLeadUser}
            placeholder="Scope, requirements, and deliverables..."
            className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800"
          />
        </div>

        <Input
          label="Client / Sponsor Account"
          name="client"
          value={formData.client}
          onChange={handleChange}
          required
          disabled={isNonLeadUser}
          placeholder="e.g. Apex Global Corp"
        />

        {(isAdmin || isLeadOrManager || canEditProject || !initialData) && (
          <div ref={projectTypeContainerRef} className="relative w-full space-y-1.5 z-30">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Project Type
              </label>
              {!isNonLeadUser && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCustomType((prev) => !prev);
                    setIsProjectTypeDropdownOpen(false);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isAddingCustomType ? 'Cancel' : 'Add Custom'}</span>
                </button>
              )}
            </div>

            {isAddingCustomType && !isNonLeadUser && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <input
                  type="text"
                  value={customTypeInput}
                  onChange={(e) => setCustomTypeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (customTypeInput.trim()) {
                        handleSelectProjectType(customTypeInput.trim());
                        setCustomTypeInput('');
                        setIsAddingCustomType(false);
                      }
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setIsAddingCustomType(false);
                      setCustomTypeInput('');
                    }
                  }}
                  placeholder="Enter custom project type..."
                  className="flex-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary-500"
                  autoFocus
                />
                <Button
                  type="button"
                  variant="primary"
                  size="xs"
                  disabled={!customTypeInput.trim()}
                  onClick={() => {
                    if (!customTypeInput.trim()) return;
                    handleSelectProjectType(customTypeInput.trim());
                    setCustomTypeInput('');
                    setIsAddingCustomType(false);
                  }}
                >
                  Add
                </Button>
              </div>
            )}
            <div className="relative">
              <input
                type="text"
                name="projectType"
                value={formData.projectType || ''}
                disabled={isNonLeadUser}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData(prev => ({ ...prev, projectType: val }));
                  setIsProjectTypeDropdownOpen(true);
                }}
                onFocus={() => {
                  if (!isNonLeadUser) setIsProjectTypeDropdownOpen(true);
                }}
                onClick={() => {
                  if (!isNonLeadUser) setIsProjectTypeDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filteredProjectTypes.length > 0 && projectTypeHighlightedIndex >= 0 && filteredProjectTypes[projectTypeHighlightedIndex]) {
                      handleSelectProjectType(filteredProjectTypes[projectTypeHighlightedIndex]);
                    } else if (formData.projectType && formData.projectType.trim()) {
                      handleSelectProjectType(formData.projectType.trim());
                    }
                    setIsProjectTypeDropdownOpen(false);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setIsProjectTypeDropdownOpen(false);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setIsProjectTypeDropdownOpen(true);
                    setProjectTypeHighlightedIndex((prev) =>
                      prev < filteredProjectTypes.length - 1 ? prev + 1 : 0
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setIsProjectTypeDropdownOpen(true);
                    setProjectTypeHighlightedIndex((prev) =>
                      prev > 0 ? prev - 1 : filteredProjectTypes.length - 1
                    );
                  }
                }}
                placeholder="e.g. IT and Software Projects"
                className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-primary-500 dark:focus:border-primary-500 px-3.5 py-2 pr-9 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800"
              />
              <button
                type="button"
                tabIndex={-1}
                disabled={isNonLeadUser}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsProjectTypeDropdownOpen((prev) => !prev);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer disabled:pointer-events-none"
              >
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isProjectTypeDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Floating searchable dropdown */}
            {isProjectTypeDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1 z-50 text-sm">
                {filteredProjectTypes.length > 0 &&
                  filteredProjectTypes.map((pt, idx) => {
                    const val = typeof pt === 'object' ? pt.name || pt.value || pt.label : pt;
                    const lbl = val;
                    const isSelected = String(formData.projectType || '').trim().toLowerCase() === String(val).toLowerCase();
                    const isHighlighted = idx === projectTypeHighlightedIndex;
                    const isCustom = !DEFAULT_PROJECT_TYPES.some(
                      (d) => d.toLowerCase() === String(val).toLowerCase()
                    );

                    return (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectProjectType(val);
                        }}
                        onMouseEnter={() => setProjectTypeHighlightedIndex(idx)}
                        className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between transition-colors cursor-pointer group/item ${
                          isSelected
                            ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-bold'
                            : isHighlighted
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span>{lbl}</span>
                        <div className="flex items-center gap-1.5">
                          {isCustom && (
                            <span
                              role="button"
                              tabIndex={0}
                              onMouseDown={(e) => handleDeleteCustomProjectType(e, val)}
                              title="Delete custom project type"
                              className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50 text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover/item:opacity-100"
                            >
                              <X className="w-3.5 h-3.5" />
                            </span>
                          )}
                          {isSelected && <Check className="w-4 h-4 text-primary-600 dark:text-primary-400 stroke-[2.5]" />}
                        </div>
                      </button>
                    );
                  })}
                {formData.projectType?.trim() &&
                  !projectTypes.some((pt) => {
                    const val = typeof pt === 'object' ? pt.name || pt.value || pt.label : pt;
                    return String(val || '').trim().toLowerCase() === formData.projectType.trim().toLowerCase();
                  }) && (
                    <div className="p-1.5 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectProjectType(formData.projectType.trim());
                        }}
                        className="w-full text-left px-3 py-2 text-xs rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-medium hover:bg-primary-100 dark:hover:bg-primary-900/50 flex items-center justify-between transition-colors"
                      >
                        <span>Add &ldquo;{formData.projectType.trim()}&rdquo; as new Project Type</span>
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}

        <Select
          label="Project Lead"
          name="lead"
          value={formData.lead}
          onChange={handleChange}
          options={[
            {
              label: leadOptions.length === 0 ? 'No Team Leads (TL) available' : 'Select Project Lead',
              value: '',
            },
            ...leadOptions,
          ]}
          disabled={isLoadingEmployees || Boolean(initialData && isNonLeadUser)}
          helperText={leadOptions.length === 0 ? 'Only employees in the role of TL (Team Lead) can be selected as Project Lead.' : undefined}
        />

        <Select
          label="Project Manager"
          name="manager"
          value={formData.manager || ''}
          onChange={handleChange}
          options={[
            { label: 'Select Project Manager', value: '' },
            ...managerOptions
          ]}
          disabled={isLoadingEmployees || Boolean(initialData && isNonLeadUser)}
        />


        {showTeamMembers && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Team Members
            </label>

            {Array.isArray(formData.teamMembers) && formData.teamMembers.length > 0 && (
              <div className="flex flex-wrap gap-2 p-2 rounded-xl bg-primary-50 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-800">
                {formData.teamMembers.map((member) => (
                  <div
                    key={member}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 text-sm font-medium"
                  >
                    <span>{member}</span>
                    {!isNonLeadUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            teamMembers: prev.teamMembers.filter(m => m !== member)
                          }));
                        }}
                        className="hover:text-primary-900 dark:hover:text-primary-100 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 max-h-40 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-2">
              {teamMemberOptions.map((option) => (
                <label key={option.value} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 p-1 rounded">
                  <input
                    type="checkbox"
                    name="teamMembers"
                    value={option.value}
                    checked={Array.isArray(formData.teamMembers)
                      ? formData.teamMembers.includes(option.value)
                      : false}
                    onChange={(e) => {
                      if (isNonLeadUser) return;
                      const value = e.target.value;
                      setFormData(prev => {
                        const currentMembers = Array.isArray(prev.teamMembers)
                          ? prev.teamMembers
                          : [];
                        if (e.target.checked) {
                          return { ...prev, teamMembers: [...currentMembers, value] };
                        } else {
                          return { ...prev, teamMembers: currentMembers.filter(m => m !== value) };
                        }
                      });
                    }}
                    disabled={isLoadingEmployees || isNonLeadUser}
                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-300">{option.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <Input
          label="Total Budget (₹)"
          name="budget"
          type="number"
          max="999999999999"
          value={formData.budget}
          onChange={handleChange}
          disabled={isNonLeadUser}
          placeholder="e.g. 250000"
        />

        {Boolean(initialData) && (
          <Input
            label="Progress Percentage (0-100)"
            name="progress"
            type="number"
            min="0"
            max="100"
            value={formData.progress}
            onChange={handleChange}
            disabled={isNonLeadUser}
          />
        )}

        <Input
          label="Start Date"
          name="startDate"
          type="date"
          value={formData.startDate}
          onChange={handleChange}
          disabled={isNonLeadUser}
        />

        <Input
          label="Due Date"
          name="dueDate"
          type="date"
          value={formData.dueDate}
          onChange={handleChange}
          disabled={isNonLeadUser}
        />

        <Select
          label="Priority"
          name="priority"
          value={formData.priority}
          onChange={handleChange}
          disabled={isNonLeadUser}
          options={[
            { label: 'High', value: 'high' },
            { label: 'Medium', value: 'medium' },
            { label: 'Low', value: 'low' },
          ]}
        />

        {Boolean(initialData) && (
          <Select
            label="Project Status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            disabled={isNonLeadUser}
            options={[
              { label: 'In Progress', value: 'in_progress' },
              { label: 'Pending Start', value: 'pending' },
              { label: 'Completed', value: 'completed' },
              { label: 'On Hold', value: 'on_hold' },
            ]}
          />
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <Button variant="secondary" size="md" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          variant="primary"
          size="md"
          type="submit"
          isLoading={isLoading}
          icon={initialData ? undefined : Mail}
          className={initialData ? "" : "bg-blue-600 hover:bg-blue-700 text-white font-bold"}
        >
          {initialData ? 'Update Project' : 'Create Project & Send Mail'}
        </Button>
      </div>
    </form>
  );
};

export default ProjectForm;

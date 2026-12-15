import React, { useState ,useEffect } from 'react';


import { setTasks } from '../../store/slices/taskSlice';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Download, Grid, List, Plus, Edit2, RotateCcw, AlertCircle, RefreshCw } from 'lucide-react';
import ProjectCard from '../../components/projects/ProjectCard';

import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';

import ProjectTable from '../../components/projects/ProjectTable';
import ProjectForm from '../../components/projects/ProjectForm';
import SendProjectMailModal from '../../components/projects/SendProjectMailModal';
import SendTeamMailModal from '../../components/projects/SendTeamMailModal';
import AssignTeamModal from '../../components/projects/AssignTeamModal';
import SearchBar from '../../components/common/SearchBar';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import {
  setProjects,
  addProject,
  updateProject,
  deleteProject,
  setFilterStatus,
  setFilterPriority,
  setFilterProjectType,
  setSearchQuery,
  resetFilters,
} from '../../store/slices/projectSlice';
import { deleteTasksByProject } from '../../store/slices/taskSlice';
import { downloadExcel, isDesignatedProjectLead, isUserAssignedToProject } from '../../utils/helpers';
import { exportOverallReportPDF, getLogoDataUrl } from '../../utils/exportProjectPDF';
import { usePagination } from '../../hooks/usePagination';
import PageSkeleton from '../../components/common/PageSkeleton';

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: 'All' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Pending', value: 'pending' },
  { label: 'On Hold', value: 'on_hold' },
  { label: 'Cancelled', value: 'cancelled' },
];

const PRIORITY_OPTIONS = [
  { label: 'All Priorities', value: 'All' },
  { label: 'High Priority', value: 'high' },
  { label: 'Medium Priority', value: 'medium' },
  { label: 'Low Priority', value: 'low' },
];

export const Projects = ({ initialViewMode = 'grid' }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);

  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isHR = ['HR', 'HR_MANAGER', 'HR MANAGER', 'HR_EXECUTIVE', 'HR EXECUTIVE'].includes(userRole);
  const isManagementRole = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'LEADERSHIP', 'EXECUTIVE'].includes(userRole);
  const isLeadOrManager = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEADERSHIP', 'EXECUTIVE', 'LEAD'].includes(userRole);
  const isEmployee = !isManagementRole || userRole === 'EMPLOYEE';
  const isLeadOrEmployeeRestricted = isEmployee || ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD'].includes(userRole);
  const isTeamLead = ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD', 'PROJECT_LEAD', 'PROJECT LEAD'].includes(userRole);

  const reduxProjectsInitial = useSelector((state) => state.projects?.projects || []);
  const [isLoading, setIsLoading] = useState(() => !(reduxProjectsInitial && reduxProjectsInitial.length > 0));
  const [userTasks, setUserTasks] = useState([]);
  const reduxTasks = useSelector((state) => state.tasks?.tasks || []);
  const activeTasks = userTasks.length > 0 ? userTasks : reduxTasks;
  const [employeesList, setEmployeesList] = useState([]);
  const [projectScope, setProjectScope] = useState('All Projects');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const handleFetchAllData = async () => {
    setIsRefreshing(true);
    setLoadError(null);
    try {
      dispatch(resetFilters());
      setProjectScope('All Projects');
      const [projectsData, tasksData, employeesData] = await Promise.all([
        projectService.getProjects(),
        taskService.getTasks().catch((err) => { console.error('Failed loading tasks:', err); return []; }),
        employeeService.getEmployees().catch((err) => { console.error('Failed loading employees:', err); return []; }),
      ]);
      if (projectsData) dispatch(setProjects(projectsData));
      if (tasksData) {
        setUserTasks(tasksData);
        dispatch(setTasks(tasksData));
      }
      if (employeesData) setEmployeesList(employeesData);
    } catch (err) {
      console.error('Failed refreshing data:', err);
      setLoadError(err.message || 'Failed to load projects');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const fetchInitialData = async () => {
      try {
        const [projectsData, tasksData, employeesData] = await Promise.all([
          projectService.getProjects(),
          taskService.getTasks().catch((err) => { console.error('Failed loading tasks:', err); return []; }),
          employeeService.getEmployees().catch((err) => { console.error('Failed loading employees:', err); return []; }),
        ]);

        if (isMounted) {
          setLoadError(null);
          dispatch(setProjects(projectsData || []));
          setUserTasks(tasksData || []);
          dispatch(setTasks(tasksData || []));
          setEmployeesList(employeesData || []);
        }
      } catch (error) {
        console.error('Failed loading project initial data:', error);
        if (isMounted) {
          setLoadError(error.message || 'Failed to load projects');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchInitialData();
    return () => { isMounted = false; };
  }, [dispatch]);

  const matchedEmp = employeesList.find((e) => {
    const eEmail = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase().trim();
    const uEmail = String(user?.email || user?.username || '').toLowerCase().trim();
    const eId = String(e.id || e.empId || e.employee_id || '').toLowerCase().trim();
    const uId = String(user?.id || user?.employee_id || user?.empId || '').toLowerCase().trim();
    return (eEmail && uEmail && eEmail === uEmail) || (eId && uId && eId === uId);
  });

  const fullUser = matchedEmp
    ? { ...user, ...matchedEmp, name: matchedEmp.name || matchedEmp.full_name || user?.name }
    : user;

  const { projects, filterStatus, filterPriority, filterProjectType, searchQuery } = useSelector((state) => state.projects);

  const [viewMode, setViewMode] = useState(initialViewMode); // 'grid' | 'table'
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [cancellingProject, setCancellingProject] = useState(null);
  const [resumingProject, setResumingProject] = useState(null);
  const [assignTeamProject, setAssignTeamProject] = useState(null);
  const [projectTypesList, setProjectTypesList] = useState([
    'Marketing Projects',
    'Construction Projects',
    'Research and development',
    'IT and Software Projects',
  ]);
  const [isAddTypeModalOpen, setIsAddTypeModalOpen] = useState(false);
  const [newTypeInput, setNewTypeInput] = useState('');
  const [isAddingTypeSubmitting, setIsAddingTypeSubmitting] = useState(false);
  const [detailedProjectTypes, setDetailedProjectTypes] = useState([]);
  const [editingTypeName, setEditingTypeName] = useState(null);
  const [editingTypeValue, setEditingTypeValue] = useState('');

  useEffect(() => {
    if (isAddTypeModalOpen) {
      projectService.getProjectTypesDetailed()
        .then((data) => setDetailedProjectTypes(data || []))
        .catch(() => {});
    }
  }, [isAddTypeModalOpen]);

  useEffect(() => {
    projectService.getProjectTypes()
      .then((types) => {
        if (types && types.length > 0) setProjectTypesList(types);
      })
      .catch((err) => console.error('Failed to load project types in Projects page:', err));
  }, []);

  const handleCreateProjectType = async (e) => {
    if (e) e.preventDefault();
    const clean = newTypeInput.trim();
    if (!clean) return;
    setIsAddingTypeSubmitting(true);
    try {
      const updated = await projectService.createProjectType(clean);
      const list = Array.isArray(updated) && updated.length > 0 ? updated : [...projectTypesList, clean];
      const unique = Array.from(new Set([...list, clean]));
      setProjectTypesList(unique);
      const detailed = await projectService.getProjectTypesDetailed().catch(() => []);
      setDetailedProjectTypes(detailed);
      setNewTypeInput('');
    } catch (err) {
      console.error('Failed to add project type:', err);
      setProjectTypesList((prev) => Array.from(new Set([...prev, clean])));
      setNewTypeInput('');
    } finally {
      setIsAddingTypeSubmitting(false);
    }
  };

  const handleSaveEditProjectType = async (oldName) => {
    const clean = editingTypeValue.trim();
    if (!clean || clean === oldName) {
      setEditingTypeName(null);
      return;
    }
    setIsAddingTypeSubmitting(true);
    try {
      const types = await projectService.updateProjectType(oldName, clean);
      setProjectTypesList(types);
      const detailed = await projectService.getProjectTypesDetailed().catch(() => []);
      setDetailedProjectTypes(detailed);
      if (filterProjectType === oldName) {
        dispatch(setFilterProjectType(clean));
      }
      setEditingTypeName(null);
      setEditingTypeValue('');
      const freshProjects = await projectService.getProjects().catch(() => []);
      if (freshProjects && freshProjects.length > 0) {
        dispatch(setProjects(freshProjects));
      }
    } catch (err) {
      console.error('Failed to update project type:', err);
      alert('Failed to update project type: ' + (err.message || 'Error'));
    } finally {
      setIsAddingTypeSubmitting(false);
    }
  };

  const filteredProjects = projects.filter((proj) => {
    const isClosedOrCompleted = proj.status === 'completed' || proj.status === 'closed' || proj.isClosed;
    if (isClosedOrCompleted) {
      return false;
    }

    if (projectScope === 'Assigned Projects' || projectScope === 'My Assigned Projects' || projectScope === 'Assigned to Me') {
      if (!isUserAssignedToProject(proj, fullUser, activeTasks)) return false;
    }

    const matchesStatus =
      filterStatus === 'All' || filterStatus === 'All Statuses' || proj.status === filterStatus;
    const matchesPriority =
      filterPriority === 'All' || filterPriority === 'All Priorities' || proj.priority === filterPriority;
    const isAllType =
      !filterProjectType ||
      filterProjectType === 'All' ||
      filterProjectType === 'All Project Types';
    const matchesType =
      isAllType ||
      (proj.projectType || '').toLowerCase().trim() === String(filterProjectType).toLowerCase().trim();
    const matchesSearch =
      !searchQuery ||
      (proj.title && proj.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (proj.client && proj.client.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (proj.lead && proj.lead.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (proj.manager && proj.manager.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (proj.reviewerName && proj.reviewerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (proj.reviewer && proj.reviewer.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesPriority && matchesType && matchesSearch;
  });

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(filteredProjects, 6);

  const [createdProjectForMail, setCreatedProjectForMail] = useState(null);
  const [isMailModalOpen, setIsMailModalOpen] = useState(false);
  const [teamMailData, setTeamMailData] = useState(null);
  const [isPendingMailAfterEdit, setIsPendingMailAfterEdit] = useState(false);

  const handleCreate = async (data) => {
    if (!isAdmin) {
      alert('Permission Denied: Only Admins can create new projects.');
      return;
    }
    try {
      const created = await projectService.createProject(data);
      dispatch(addProject(created));
      setIsCreateModalOpen(false);
      setCreatedProjectForMail(created);
      setIsMailModalOpen(true);
    } catch (error) {
      console.error('Failed to create project:', error);
      alert(error.message || 'Failed to create project');
    }
  };

  const handleUpdate = async (data) => {
    try {
      const targetId = editingProject?.rawId || editingProject?.id || data.id;
      const isClosingOrCompleting = data.status === 'completed' || data.status === 'closed' || data.isClosed;

      if (isClosingOrCompleting) {
        const pTitle = String(editingProject?.title || data.title || '').toLowerCase().trim();
        const pId = String(targetId || '').toLowerCase().trim();

        const allTasks = userTasks.length > 0 ? userTasks : await taskService.getTasks().catch(() => []);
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
          alert(`Project Closure Restricted: Project "${editingProject?.title || data.title || ''}" cannot be closed or completed because ${incompleteTasks.length} associated task(s) are not yet Completed. All project tasks must reach Completed status before project closure.`);
          return;
        }
      }

      const updated = await projectService.updateProject(targetId, data);
      dispatch(updateProject(updated));
      setEditingProject(null);
      if (isPendingMailAfterEdit) {
        setCreatedProjectForMail(updated);
        setIsMailModalOpen(true);
        setIsPendingMailAfterEdit(false);
      }
    } catch (error) {
      console.error('Failed to update project:', error);
      alert(error.message || 'Failed to update project');
    }
  };


  const handleCancelProject = (proj) => {
    if (!isAdmin) {
      alert('Permission Denied: Only Administrator can cancel projects.');
      return;
    }
    setCancellingProject(proj);
  };

  const handleConfirmCancelProject = async () => {
    if (!isAdmin || !cancellingProject) return;
    const prjObj = typeof cancellingProject === 'object' ? cancellingProject : { id: cancellingProject };
    const pId = prjObj.id || prjObj.rawId || prjObj.project_id || cancellingProject;
    try {
      const updated = await projectService.updateProject(pId, {
        ...prjObj,
        status: 'cancelled',
        project_status: 'cancelled',
      });
      dispatch(updateProject(updated));
    } catch (err) {
      console.error('Failed to cancel project:', err);
      dispatch(updateProject({ ...prjObj, status: 'cancelled', project_status: 'cancelled' }));
    } finally {
      setCancellingProject(null);
    }
  };

  const handleResumeProject = (proj) => {
    if (!isAdmin) {
      alert('Permission Denied: Only Administrator can resume projects.');
      return;
    }
    setResumingProject(proj);
  };

  const handleConfirmResumeProject = async () => {
    if (!isAdmin || !resumingProject) return;
    const prjObj = typeof resumingProject === 'object' ? resumingProject : { id: resumingProject };
    const pId = prjObj.id || prjObj.rawId || prjObj.project_id || resumingProject;
    try {
      const updated = await projectService.updateProject(pId, {
        ...prjObj,
        status: 'in_progress',
        project_status: 'in_progress',
      });
      dispatch(updateProject(updated));
    } catch (err) {
      console.error('Failed to resume project:', err);
      dispatch(updateProject({ ...prjObj, status: 'in_progress', project_status: 'in_progress' }));
    } finally {
      setResumingProject(null);
    }
  };

  const handleDelete = async () => {
    if (deletingId) {
      try {
        const foundProj = (projects || []).find((p) => String(p.id) === String(deletingId) || String(p.project_id) === String(deletingId) || String(p.rawId) === String(deletingId));
        await projectService.deleteProject(deletingId, foundProj);
        dispatch(deleteProject(deletingId));
        if (foundProj?.title) dispatch(deleteTasksByProject(foundProj.title));
        dispatch(deleteTasksByProject(deletingId));
        setDeletingId(null);
      } catch (error) {
        console.error('Failed to delete project:', error);
        alert(error.message || 'Failed to delete project');
      }
    }
  };

  const handleExportPDF = async () => {
    if (filteredProjects.length === 0) return;
    try {
      const logoUrl = await getLogoDataUrl();
      await exportOverallReportPDF(
        filteredProjects,
        'Strategic Initiatives & Projects Audit Report',
        projectScope || 'all',
        null,
        logoUrl
      );
    } catch (err) {
      console.error('Failed to export PDF report:', err);
      await exportOverallReportPDF(filteredProjects, 'Strategic Initiatives & Projects Audit Report');
    }
  };

  if (isLoading && projects.length === 0) {
    return <PageSkeleton type="grid" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Strategic Initiatives & Projects
          </h1>
        </div>
      </div>


      {/* Filters & Actions Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {/* Left: Filters */}
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <SearchBar
            size="sm"
            value={searchQuery}
            onChange={(val) => dispatch(setSearchQuery(val))}
            placeholder="Search projects, sponsors..."
            className="w-full sm:w-52 md:w-60 min-w-[180px] shrink-0"
          />

          <div className="w-full sm:w-36 shrink-0">
            <Select
              value={filterStatus}
              onChange={(e) => dispatch(setFilterStatus(e.target.value))}
              options={STATUS_OPTIONS}
              className="rounded-xl py-1.5 text-xs h-9"
            />
          </div>

          <div className="w-full sm:w-40 shrink-0">
            <Select
              value={filterPriority}
              onChange={(e) => dispatch(setFilterPriority(e.target.value))}
              options={PRIORITY_OPTIONS}
              className="rounded-xl py-1.5 text-xs h-9"
            />
          </div>

          {isAdmin && (
            <div className="w-full sm:w-44 shrink-0">
              <Select
                value={filterProjectType === 'All' || !filterProjectType ? 'All Project Types' : filterProjectType}
                onChange={(e) => dispatch(setFilterProjectType(e.target.value === 'All Project Types' ? 'All' : e.target.value))}
                options={['All Project Types', ...projectTypesList]}
                className="rounded-xl py-1.5 text-xs h-9"
              />
            </div>
          )}

          {(searchQuery || (filterStatus !== 'All' && filterStatus !== 'All Statuses') || (filterPriority !== 'All' && filterPriority !== 'All Priorities') || (filterProjectType && filterProjectType !== 'All' && filterProjectType !== 'All Project Types')) && (
            <button
              type="button"
              onClick={handleFetchAllData}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-xl text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* View Modes Switcher */}
          <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 h-9 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExportPDF}
            disabled={filteredProjects.length === 0}
            title="Export PDF"
            aria-label="Export PDF"
            className="rounded-xl h-9 px-2.5"
          />
        </div>
      </div>

      {loadError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{loadError}</span>
          </div>
          <Button variant="outline" size="xs" icon={RefreshCw} onClick={handleFetchAllData} isLoading={isRefreshing}>
            Retry
          </Button>
        </div>
      )}

      {/* Main Content View Switcher */}
      {paginatedData.length === 0 ? (
        <EmptyState
          icon={Grid}
          title="No projects found"
          description="There are no projects matching your current filters or assignment scope."
          actionLabel={
            searchQuery || (filterStatus !== 'All' && filterStatus !== 'All Statuses') || (filterPriority !== 'All' && filterPriority !== 'All Priorities') || (filterProjectType && filterProjectType !== 'All' && filterProjectType !== 'All Project Types')
              ? 'Reset Filters'
              : isAdmin
              ? 'Create Project'
              : undefined
          }
          onAction={
            searchQuery || (filterStatus !== 'All' && filterStatus !== 'All Statuses') || (filterPriority !== 'All' && filterPriority !== 'All Priorities') || (filterProjectType && filterProjectType !== 'All' && filterProjectType !== 'All Project Types')
              ? handleFetchAllData
              : isAdmin
              ? () => setIsCreateModalOpen(true)
              : undefined
          }
        />
      ) : viewMode === 'table' ? (
        <div className="space-y-4">
          <ProjectTable
            projects={paginatedData}
            onView={(item) => navigate(`/projects/${item.project_id || item.rawId || item.id}`)}
            onAssignTeam={(item) => {
              const isLead = isDesignatedProjectLead(item, user);
              const isAdminUser = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes((user?.role || '').toUpperCase());
              if (!isLead && !isAdminUser) {
                alert(`Permission Denied: Only the designated Project Lead, Project Manager, or Admin can assign team members.`);
                return;
              }
              setAssignTeamProject(item);
            }}
            onEdit={isAdmin ? (item) => setEditingProject(item) : undefined}
            onCancel={isAdmin ? handleCancelProject : undefined}
            onResume={isAdmin ? handleResumeProject : undefined}
            onDelete={isAdmin ? (item) => {
              const targetId = typeof item === 'object' ? item.project_id || item.id || item.rawId : item;
              setDeletingId(targetId);
            } : undefined}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={goToPage}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedData.map((proj) => (
              <ProjectCard
                key={proj.project_id || proj.id}
                project={proj}
                onView={(item) => navigate(`/projects/${item.project_id || item.rawId || item.id}`)}
                onAssignTeam={(item) => {
                  const isLead = isDesignatedProjectLead(item, user);
                  const isAdminUser = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes((user?.role || '').toUpperCase());
                  if (!isLead && !isAdminUser) {
                    alert(`Permission Denied: Only the designated Project Lead, Project Manager, or Admin can assign team members for "${item.title}".`);
                    return;
                  }
                  setAssignTeamProject(item);
                }}
                onEdit={isAdmin ? (item) => setEditingProject(item) : undefined}
                onCancel={isAdmin ? handleCancelProject : undefined}
                onResume={isAdmin ? handleResumeProject : undefined}
                onDelete={isAdmin ? (item) => {
                  const targetId = typeof item === 'object' ? item.id || item.rawId : item;
                  setDeletingId(targetId);
                } : undefined}
              />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={goToPage}
          />
        </div>
      )}

      {/* Assign Team & Tasks Modal */}
      <AssignTeamModal
        isOpen={!!assignTeamProject}
        onClose={() => setAssignTeamProject(null)}
        project={assignTeamProject}
        onSave={(updated, notificationAssignments) => {
          dispatch(updateProject(updated));
          handleFetchAllData();
          if (notificationAssignments && notificationAssignments.length > 0) {
            setTeamMailData({ project: updated, assignments: notificationAssignments });
          }
        }}
      />

      {/* Create Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Initialize New Project"
        subtitle="Define project scope, budget allocation, and lead architect"
      >
        <ProjectForm
          onSubmit={handleCreate}
          onCancel={() => setIsCreateModalOpen(false)}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={!!editingProject}
        onClose={() => {
          setEditingProject(null);
          setIsPendingMailAfterEdit(false);
        }}
        title="Edit Project Specification"
        subtitle={`Updating ${editingProject?.title}`}
      >
        <ProjectForm
          initialData={editingProject}
          onSubmit={handleUpdate}
          onCancel={() => {
            setEditingProject(null);
            setIsPendingMailAfterEdit(false);
          }}
        />
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Archive Project"
        message="Are you sure you want to delete this project? All associated tasks, milestones, and reports will be removed."
      />

      {/* Confirm Cancel Project */}
      <ConfirmDialog
        isOpen={!!cancellingProject}
        onClose={() => setCancellingProject(null)}
        onConfirm={handleConfirmCancelProject}
        title="Cancel Project"
        message={`Are you sure you want to cancel project "${cancellingProject?.title || cancellingProject?.project_title || ''}"? This will mark the project as Cancelled, but it will NOT be deleted.`}
        confirmText="Yes, Cancel"
        variant="warning"
      />

      {/* Confirm Resume Project */}
      <ConfirmDialog
        isOpen={!!resumingProject}
        onClose={() => setResumingProject(null)}
        onConfirm={handleConfirmResumeProject}
        title="Resume Project"
        message={`Are you sure you want to resume project "${resumingProject?.title || resumingProject?.project_title || ''}"? This will set its status back to In Progress.`}
        confirmText="Yes, Resume"
        variant="primary"
      />

      <SendProjectMailModal
        isOpen={isMailModalOpen}
        onClose={() => setIsMailModalOpen(false)}
        project={createdProjectForMail}
        onBack={(proj) => {
          setIsMailModalOpen(false);
          setEditingProject(proj || createdProjectForMail);
          setIsPendingMailAfterEdit(true);
        }}
      />

      <SendTeamMailModal
        isOpen={!!teamMailData}
        onClose={() => setTeamMailData(null)}
        project={teamMailData?.project}
        assignments={teamMailData?.assignments}
        onBack={(proj) => {
          const target = proj || teamMailData?.project;
          setTeamMailData(null);
          if (target) setAssignTeamProject(target);
        }}
      />

      {/* Manage Project Types Modal (Admin) */}
      <Modal
        isOpen={isAddTypeModalOpen}
        onClose={() => {
          setIsAddTypeModalOpen(false);
          setNewTypeInput('');
          setEditingTypeName(null);
        }}
        title="Project Types Management"
        subtitle="Create, update, and track database timestamps for all project types"
      >
        <div className="space-y-5">
          <form onSubmit={handleCreateProjectType} className="space-y-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="New Project Type Name"
                  value={newTypeInput}
                  onChange={(e) => setNewTypeInput(e.target.value)}
                  placeholder="e.g. Healthcare Projects"
                  autoFocus
                />
              </div>
              <Button
                variant="primary"
                size="md"
                type="submit"
                isLoading={isAddingTypeSubmitting}
                disabled={!newTypeInput.trim()}
              >
                Add Type
              </Button>
            </div>
          </form>

          {/* Existing Project Types in DB Storage */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Database Storage Types ({detailedProjectTypes.length || projectTypesList.length})
            </h4>
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {(detailedProjectTypes.length > 0 ? detailedProjectTypes : projectTypesList.map((name, idx) => ({ id: idx + 1, name }))).map((pt) => {
                const isEditing = editingTypeName === pt.name;
                return (
                  <div
                    key={pt.id || pt.name}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingTypeValue}
                            onChange={(e) => setEditingTypeValue(e.target.value)}
                            className="px-2 py-1 text-xs rounded border border-primary-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex-1"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditProjectType(pt.name)}
                            className="px-2 py-1 text-[11px] font-bold text-white bg-primary-600 rounded hover:bg-primary-700"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTypeName(null)}
                            className="px-2 py-1 text-[11px] font-bold text-slate-500 hover:text-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">
                            {pt.name}
                          </span>
                          <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-0.5 font-mono">
                            {pt.created_at && (
                              <span>Created: {String(pt.created_at).replace('T', ' ').substring(0, 19)}</span>
                            )}
                            {pt.updated_at && (
                              <span>Updated: {String(pt.updated_at).replace('T', ' ').substring(0, 19)}</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTypeName(pt.name);
                          setEditingTypeValue(pt.name);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
                        title="Edit Type"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="secondary"
              size="md"
              type="button"
              onClick={() => {
                setIsAddTypeModalOpen(false);
                setNewTypeInput('');
                setEditingTypeName(null);
              }}
            >
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Projects;

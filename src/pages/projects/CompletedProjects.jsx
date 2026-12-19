import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Grid, List, Download } from '@/icons/pageIcons';
import ProjectCard from '../../components/projects/ProjectCard';
import ProjectTable from '../../components/projects/ProjectTable';
import SearchBar from '../../components/common/SearchBar';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/common/Button';
import { setProjects, deleteProject } from '../../store/slices/projectSlice';
import { deleteTasksByProject } from '../../store/slices/taskSlice';
import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import { downloadExcel, isUserAssignedToProject } from '../../utils/helpers';
import { exportOverallReportPDF, getLogoDataUrl } from '../../utils/exportProjectPDF';
import { usePagination } from '../../hooks/usePagination';

export const CompletedProjects = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const projects = useSelector((state) => state.projects.projects);
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isHR = ['HR', 'HR_MANAGER', 'HR MANAGER', 'HR_EXECUTIVE', 'HR EXECUTIVE'].includes(userRole);
  const isManagementRole = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'LEADERSHIP', 'EXECUTIVE'].includes(userRole);
  const isEmployee = !isManagementRole || userRole === 'EMPLOYEE';
  const isLeadOrEmployeeRestricted = isEmployee || ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'LEAD'].includes(userRole);

  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [userTasks, setUserTasks] = useState([]);
  const reduxTasks = useSelector((state) => state.tasks?.tasks || []);
  const [employeesList, setEmployeesList] = useState([]);
  const [deletingProject, setDeletingProject] = useState(null);

  useEffect(() => {
    projectService
      .getProjects()
      .then((data) => dispatch(setProjects(data)))
      .catch((error) => console.error('Failed to load completed projects:', error));

    taskService
      .getTasks()
      .then((tasks) => setUserTasks(tasks || []))
      .catch((err) => console.error('Failed loading tasks:', err));

    employeeService
      .getEmployees()
      .then((emps) => setEmployeesList(emps || []))
      .catch((err) => console.error('Failed loading employees:', err));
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

  const completed = projects.filter((project) => {
    // Only Admins / Super Admins can see all completed projects. All non-admin employees strictly see ONLY assigned projects.
    if (!isAdmin && !isHR && !isUserAssignedToProject(project, fullUser, userTasks.length > 0 ? userTasks : reduxTasks)) {
      return false;
    }

    const isCompletedOrClosed =
      project.status === 'completed' ||
      project.status === 'closed' ||
      project.isClosed ||
      Boolean(project.closeComments && String(project.closeComments).trim());

    if (!isCompletedOrClosed) return false;
    const haystack = `${project.title || ''} ${project.client || ''} ${project.lead || ''}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });


  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(completed, 6);

  const handleView = (item) => {
    navigate(`/projects/${item.project_id || item.rawId || item.id}`);
  };

  const handleDeleteProject = (proj) => {
    setDeletingProject(proj);
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    const prjObj = typeof deletingProject === 'object' ? deletingProject : { id: deletingProject };
    const pId = prjObj.id || prjObj.rawId || deletingProject;
    try {
      await projectService.deleteProject(pId, prjObj);
      dispatch(deleteProject(pId));
      if (prjObj.title) dispatch(deleteTasksByProject(prjObj.title));
      dispatch(deleteTasksByProject(pId));
      if (prjObj.rawId) dispatch(deleteProject(prjObj.rawId));
    } catch (err) {
      console.error('Failed to delete completed project:', err);
      dispatch(deleteProject(pId));
      if (prjObj.title) dispatch(deleteTasksByProject(prjObj.title));
      dispatch(deleteTasksByProject(pId));
    } finally {
      setDeletingProject(null);
    }
  };

  const handleExportPDF = async () => {
    try {
      const logoUrl = await getLogoDataUrl();
      await exportOverallReportPDF(
        completed,
        'Completed Projects Archive Report',
        'completed',
        null,
        logoUrl
      );
    } catch (err) {
      console.error('Failed to export PDF:', err);
      await exportOverallReportPDF(completed, 'Completed Projects Archive Report');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Page Header — matches All Projects style */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Completed Projects
          </h1>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <SearchBar
            size="sm"
            value={query}
            onChange={(val) => setQuery(val)}
            placeholder="Search projects, sponsors, leads..."
            className="w-full sm:w-64 min-w-[160px] shrink-0"
          />
        </div>

        <div className="flex items-center gap-2 justify-end shrink-0">
          {/* View Modes Switcher - Icon Only (Grid & Table) */}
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
            title="Export PDF"
            aria-label="Export PDF"
            className="rounded-xl h-9 px-2.5"
          />
        </div>
      </div>

      {/* Main Content */}
      {paginatedData.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No completed projects"
          description="When a project is closed, it moves here so the full record can still be viewed."
        />
      ) : viewMode === 'table' ? (
        <div className="space-y-4">
          <ProjectTable
            projects={paginatedData}
            onView={handleView}
            onDelete={isAdmin ? handleDeleteProject : undefined}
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
                key={proj.id}
                project={proj}
                onView={handleView}
                onDelete={isAdmin ? handleDeleteProject : undefined}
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

      {/* Confirm Delete Project */}
      <ConfirmDialog
        isOpen={!!deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleConfirmDelete}
        title="Archive Project"
        message={`Are you sure you want to delete project "${deletingProject?.title || deletingProject?.project_title || ''}"? This action cannot be reverted.`}
        confirmText="Yes, Delete"
        variant="danger"
      />
    </div>
  );
};

export default CompletedProjects;

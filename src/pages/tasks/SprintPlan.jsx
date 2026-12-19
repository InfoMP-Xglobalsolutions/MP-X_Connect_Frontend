import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2 } from '@/icons/pageIcons';
import SprintMatrix from '../../components/tasks/SprintMatrix';
import SprintClosingReview from '../../components/tasks/SprintClosingReview';
import AddSprintPlanView from '../../components/tasks/AddSprintPlanView';
import PageSkeleton from '../../components/common/PageSkeleton';
import { useSelector, useDispatch } from 'react-redux';
import {
  setTasks,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from '../../store/slices/taskSlice';
import { setProjects } from '../../store/slices/projectSlice';
import { setEmployees } from '../../store/slices/employeeSlice';
import { taskService } from '../../services/taskService';
import { projectService } from '../../services/projectService';
import { employeeService } from '../../services/employeeService';
import { isSprintTask } from '../../utils/helpers';
import { setSearchQuery } from '../../store/slices/sprintSlice';

export const SprintPlan = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth?.user);

  const [closingSprintGroup, setClosingSprintGroup] = useState(
    () => location.state?.sprintGroup || null
  );
  const [isAddingSprint, setIsAddingSprint] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [showSprintCharts, setShowSprintCharts] = useState(false);
  const [projectsList, setProjectsList] = useState([]);
  const [employeesList, setEmployeesList] = useState([]);

  const reduxTasksInitial = useSelector((state) => state.tasks?.tasks || []);
  const [isLoading, setIsLoading] = useState(
    () => !(reduxTasksInitial && reduxTasksInitial.length > 0)
  );

  // Sync state if sprintGroup is passed via navigation state
  useEffect(() => {
    if (location.state?.sprintGroup) {
      setClosingSprintGroup(location.state.sprintGroup);
    }
  }, [location.state]);

  // Deep-link handling: automatically focus / filter by sprint_id or search query
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const sprintId = searchParams.get('sprint_id') || searchParams.get('task_id') || location.state?.sprintId || location.state?.taskId;
    const query = searchParams.get('search') || location.state?.search;
    if (sprintId) {
      dispatch(setSearchQuery(String(sprintId)));
    } else if (query) {
      dispatch(setSearchQuery(String(query)));
    }
  }, [location.search, location.state, dispatch]);

  // Initial Data Fetching for Sprint Planning
  useEffect(() => {
    let isMounted = true;
    const fetchInitialData = async () => {
      try {
        const [tasksData, projectsData, employeesData] = await Promise.all([
          taskService.getTasks({}, { forceRefresh: true }).catch((err) => {
            console.error('Failed loading tasks for sprint plan:', err);
            return [];
          }),
          projectService.getProjects().catch((err) => {
            console.error('Failed loading projects for sprint plan:', err);
            return [];
          }),
          employeeService.getEmployees().catch((err) => {
            console.error('Failed loading employees for sprint plan:', err);
            return [];
          }),
        ]);

        if (isMounted) {
          try {
            dispatch(setTasks(tasksData || []));
          } catch (e) {
            console.error('Failed dispatching setTasks:', e);
          }
          try {
            dispatch(setProjects(projectsData || []));
          } catch (e) {
            console.error('Failed dispatching setProjects:', e);
          }
          try {
            if (Array.isArray(employeesData) && employeesData.length > 0) {
              dispatch(setEmployees(employeesData));
            }
          } catch (e) {
            console.error('Failed dispatching setEmployees:', e);
          }
          setProjectsList(projectsData || []);
          setEmployeesList(employeesData || []);
        }
      } catch (error) {
        console.error('Failed loading sprint plan data:', error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchInitialData();
    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  // Real-time synchronization for sprint tasks
  useEffect(() => {
    let timer = null;
    const handleSync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const tasksData = await taskService.getTasks({}, { forceRefresh: true });
          if (tasksData) dispatch(setTasks(tasksData));
        } catch {}
      }, 50);
    };

    window.addEventListener('mpx_tasks_updated', handleSync);
    window.addEventListener('focus', handleSync);

    const handleStorage = (e) => {
      if (e.key === 'mpx_tasks_last_updated') {
        handleSync();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('mpx_tasks_updated', handleSync);
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [dispatch]);

  const tasks = useSelector((state) => state.tasks.tasks);
  const reduxProjects = useSelector((state) => state.projects?.projects || []);

  const activeProjects = useMemo(() => {
    const raw = projectsList && projectsList.length > 0 ? projectsList : reduxProjects || [];
    return raw.filter((p) => {
      if (!p) return false;
      const status = String(p.status || p.project_status || '').toLowerCase().trim();
      const closeCommStr = String(p.closeComments || p.close_comments || '').trim().toLowerCase();
      const hasCloseComments = closeCommStr !== '' && closeCommStr !== 'none' && closeCommStr !== 'null';
      const isClosedOrCompleted =
        status === 'completed' ||
        status === 'closed' ||
        status === 'done' ||
        Boolean(p.isClosed) ||
        Boolean(p.is_closed) ||
        hasCloseComments;
      return !isClosedOrCompleted;
    });
  }, [projectsList, reduxProjects]);

  // STRICT SPRINT SEPARATION: Sprint view only contains sprint tasks
  const filteredSprintTasks = useMemo(() => {
    return (tasks || []).filter((task) => {
      if (!task) return false;
      return isSprintTask(task);
    });
  }, [tasks]);

  const handleStatusChange = async (id, targetStatus, options = {}) => {
    if (targetStatus === 'deleted') {
      dispatch(deleteTask(id));
      return;
    }
    dispatch(updateTaskStatus({ id, status: targetStatus }));
    try {
      await taskService.updateTaskStatus(id, targetStatus);
    } catch (e) {
      console.error('Failed to update sprint task status:', e);
    }
  };

  if (isLoading && tasks.length === 0) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* Top Header - Hidden when viewing sprint closing review or adding sprint */}
      {!closingSprintGroup && !isAddingSprint && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Sprint Planning
            </h1>
            {selectedDepartment && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-cyan-300 border border-primary-200 dark:border-primary-800 text-xs font-bold">
                <Building2 className="w-3.5 h-3.5" />
                {selectedDepartment}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Main Sprint Content */}
      {closingSprintGroup ? (
        <SprintClosingReview
          sprintGroup={closingSprintGroup}
          onBack={() => setClosingSprintGroup(null)}
          onClosed={() => {
            setClosingSprintGroup(null);
            navigate('/tasks/sprint-close');
          }}
        />
      ) : isAddingSprint ? (
        <AddSprintPlanView
          onBack={() => setIsAddingSprint(false)}
          onSuccess={() => setIsAddingSprint(false)}
          existingTasks={tasks}
        />
      ) : (
        <SprintMatrix
          tasks={filteredSprintTasks}
          projectsList={projectsList && projectsList.length > 0 ? projectsList : activeProjects}
          onStatusChange={handleStatusChange}
          showCharts={showSprintCharts}
          onToggleCharts={() => setShowSprintCharts((prev) => !prev)}
          onOpenSprintClosing={(sprintGroup) => setClosingSprintGroup(sprintGroup)}
          onOpenAddSprint={() => setIsAddingSprint(true)}
          selectedDepartment={selectedDepartment}
          onSelectDepartment={setSelectedDepartment}
        />
      )}
    </div>
  );
};

export default SprintPlan;

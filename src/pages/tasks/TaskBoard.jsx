import React, { useState, useEffect, useMemo } from 'react';

import { useNavigate, useLocation } from 'react-router-dom';

import KanbanBoard from '../../components/tasks/KanbanBoard';

import { TaskCard } from '../../components/tasks/TaskCard';

import TaskFilters from '../../components/tasks/TaskFilters';

import TaskForm from '../../components/tasks/TaskForm';

import TaskDetails from '../../components/tasks/TaskDetails';

import ProjectDetailsModal from '../../components/projects/ProjectDetailsModal';

import Modal from '../../components/common/Modal';

import ConfirmDialog from '../../components/common/ConfirmDialog';

import SendKanbanMailModal from '../../components/tasks/SendKanbanMailModal';

import AssignStageModal from '../../components/tasks/AssignStageModal';

import AddKanbanStatusModal from '../../components/tasks/AddKanbanStatusModal';

import PageSkeleton from '../../components/common/PageSkeleton';

import { useSelector, useDispatch } from 'react-redux';

import {

  setTasks,

  addTask,

  updateTask,

  updateTaskStatus,

  deleteTask,

  setFilterPriority,

  setFilterStatus,

  setFilterProject,

  setSearchQuery,

} from '../../store/slices/taskSlice';

import { setProjects, updateProject } from '../../store/slices/projectSlice';

import { setEmployees } from '../../store/slices/employeeSlice';

import { taskService } from '../../services/taskService';

import { projectService } from '../../services/projectService';

import { employeeService } from '../../services/employeeService';

import { isSprintTask,

  isTaskForKanbanBoard,

  canUserChangeTaskStatus,

  canUserMoveToTestingOrReview,

  canUserManageKanbanStatuses,

  resolveCompletedTaskRecipients,

  isUserAllowedToViewTask,

  getUserAssignedProjectContext,

  parseAssignedTeam,

  isTaskMatchingMember,

  getTaskProgressPercentage,

  isTaskForProject,

  isUserMatchingMember,

  placeKanbanColumn, deduplicateTasks, isTaskDeleted, isProjectDeleted } from '../../utils/helpers';

import {

  Send,

  CheckCircle2,

  RotateCcw,

} from '@/icons/pageIcons';



const DEFAULT_KANBAN_COLUMNS = [

  { id: 'todo', title: 'To Do / Backlog', color: 'bg-slate-400' },

  { id: 'in_progress', title: 'In Progress', color: 'bg-primary-500' },

  { id: 'testing', title: 'Testing', color: 'bg-purple-500' },

  { id: 'review', title: 'Review', color: 'bg-amber-500' },

  { id: 'done', title: 'Completed', color: 'bg-emerald-500' },

];



const getInitialKanbanColumns = () => {

  try {

    const savedAll = localStorage.getItem('mpx_kanban_all_columns');

    if (savedAll) {

      const parsed = JSON.parse(savedAll);

      if (Array.isArray(parsed) && parsed.length > 0) return parsed;

    }

    const savedCustom = localStorage.getItem('mpx_kanban_custom_columns');

    if (savedCustom) {

      const parsed = JSON.parse(savedCustom);

      if (Array.isArray(parsed) && parsed.length > 0) {

        if (parsed.some((c) => c.id === 'todo' || c.id === 'in_progress')) {

          return parsed;

        }

        const beforeDone = parsed.filter((c) => c.placement !== 'end');

        const atEnd = parsed.filter((c) => c.placement === 'end');

        return [

          DEFAULT_KANBAN_COLUMNS[0],

          DEFAULT_KANBAN_COLUMNS[1],

          DEFAULT_KANBAN_COLUMNS[2],

          DEFAULT_KANBAN_COLUMNS[3],

          ...beforeDone,

          DEFAULT_KANBAN_COLUMNS[4],

          ...atEnd,

        ];

      }

    }

  } catch {}

  return DEFAULT_KANBAN_COLUMNS;

};



export const TaskBoard = () => {

  const navigate = useNavigate();

  const location = useLocation();

  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth?.user);



  const getInitialTab = (pathname) => {

    if (pathname.includes('/grid')) return 'grid';

    return 'kanban';

  };



  const [activeTab, setActiveTab] = useState(() => getInitialTab(location.pathname));

  const [projectsList, setProjectsList] = useState([]);

  const [employeesList, setEmployeesList] = useState([]);



  const matchedEmp = employeesList.find((e) => {

    const eEmail = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase().trim();

    const uEmail = String(user?.email || user?.username || '').toLowerCase().trim();

    const eId = String(e.id || e.empId || e.employee_id || '').toLowerCase().trim();

    const uId = String(user?.id || user?.employee_id || user?.empId || '').toLowerCase().trim();

    return (eEmail && uEmail && eEmail === uEmail) || (eId && uId && eId === uId);

  });



  const fullUser = matchedEmp

    ? {

        ...user,

        ...matchedEmp,

        name: matchedEmp.name || matchedEmp.full_name || user?.name,

        full_name: matchedEmp.full_name || matchedEmp.name || user?.name,

        role: (matchedEmp.job_role || user?.role || '').toUpperCase(),

      }

    : user

    ? { ...user, role: (user.role || '').toUpperCase() }

    : user;

  const canManageStatus = canUserManageKanbanStatuses(fullUser);

  const [viewingProject, setViewingProject] = useState(null);

  const reduxTasksInitial = useSelector((state) => state.tasks?.tasks || []);

  const [isLoading, setIsLoading] = useState(() => !(reduxTasksInitial && reduxTasksInitial.length > 0));



  // Reviewer status action modal state

  const [reviewModalTask, setReviewModalTask] = useState(null);

  const [stageAssignModalConfig, setStageAssignModalConfig] = useState(null);

  const [reviewComment, setReviewComment] = useState('');

  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const [kanbanMailData, setKanbanMailData] = useState(null);



  const [isMinimized, setIsMinimized] = useState(() => {

    try {

      localStorage.removeItem('mp_x_kanban_view_minimized');

    } catch {}

    return true;

  });



  const toggleMinimized = () => {

    setIsMinimized((prev) => !prev);

  };



  const [boardColumns, setBoardColumns] = useState(getInitialKanbanColumns);

  const [isAddStatusModalOpen, setIsAddStatusModalOpen] = useState(false);



  const handleAddBoardColumn = (newCol) => {

    setBoardColumns((prev) => {

      const updated = placeKanbanColumn(prev, newCol);

      try {

        localStorage.setItem('mpx_kanban_all_columns', JSON.stringify(updated));

        localStorage.setItem('mpx_kanban_custom_columns', JSON.stringify(updated));

        window.dispatchEvent(new Event('mpx_kanban_columns_updated'));

      } catch {}

      return updated;

    });

  };



  const handleEditBoardColumn = (colId, updatedData) => {

    setBoardColumns((prev) => {

      const updated = placeKanbanColumn(prev, updatedData, colId);

      try {

        localStorage.setItem('mpx_kanban_all_columns', JSON.stringify(updated));

        localStorage.setItem('mpx_kanban_custom_columns', JSON.stringify(updated));

        window.dispatchEvent(new Event('mpx_kanban_columns_updated'));

      } catch {}

      return updated;

    });

  };



  const handleDeleteBoardColumn = (colId) => {

    setBoardColumns((prev) => {

      if (prev.length <= 1) return prev;

      const updated = prev.filter((c) => c.id !== colId);

      try {

        localStorage.setItem('mpx_kanban_all_columns', JSON.stringify(updated));

        localStorage.setItem('mpx_kanban_custom_columns', JSON.stringify(updated));

        window.dispatchEvent(new Event('mpx_kanban_columns_updated'));

      } catch {}

      return updated;

    });

  };



  useEffect(() => {

    setActiveTab(getInitialTab(location.pathname));

  }, [location.pathname]);



  // Initial Data Fetching

  useEffect(() => {

    let isMounted = true;

    const fetchInitialData = async () => {

      try {

        const [tasksData, projectsData, employeesData] = await Promise.all([

          taskService.getTasks().catch((err) => {

            console.error('Failed loading tasks:', err);

            return [];

          }),

          projectService.getProjects().catch((err) => {

            console.error('Failed loading projects:', err);

            return [];

          }),

          employeeService.getEmployees().catch((err) => {

            console.error('Failed loading employees:', err);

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
            if (Array.isArray(projectsData) && projectsData.length > 0) {
              dispatch(setProjects(projectsData));
            }
          } catch (e) {}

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
        console.error('Failed loading kanban board initial data:', error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchInitialData();
    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  // Real-time synchronization when tasks or projects are added/modified/deleted
  useEffect(() => {
    let timer = null;
    const handleSync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const [tasksData, projectsData] = await Promise.all([
            taskService.getTasks(),
            projectService.getProjects().catch(() => null),
          ]);
          if (tasksData) dispatch(setTasks(tasksData));
          if (Array.isArray(projectsData)) {
            dispatch(setProjects(projectsData));
            setProjectsList(projectsData);
          }
        } catch {}
      }, 50);
    };

    window.addEventListener('mpx_tasks_updated', handleSync);
    window.addEventListener('mpx_projects_updated', handleSync);
    window.addEventListener('focus', handleSync);

    const handleStorage = (e) => {
      if (e.key === 'mpx_tasks_last_updated' || e.key === 'mpx_deleted_task_ids' || e.key === 'mpx_deleted_project_ids') {
        handleSync();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('mpx_tasks_updated', handleSync);
      window.removeEventListener('mpx_projects_updated', handleSync);
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [dispatch]);



  const tasks = useSelector((state) => state.tasks.tasks);

  const filterPriority = useSelector((state) => state.tasks.filterPriority);

  const filterStatus = useSelector((state) => state.tasks.filterStatus);

  const filterProject = useSelector((state) => state.tasks.filterProject || 'All');

  const searchQuery = useSelector((state) => state.tasks.searchQuery);

  const reduxProjects = useSelector((state) => state.projects?.projects || []);



  const activeProjects = useMemo(() => {
    const raw = reduxProjects && reduxProjects.length > 0 ? reduxProjects : (projectsList || []);
    const filtered = (raw || []).filter((p) => {
      if (!p) return false;
      const pid = p.id || p.project_id || p.rawId || p.title;
      if (isProjectDeleted(pid) || isProjectDeleted(p.title) || isProjectDeleted(p.name)) return false;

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

    return filtered.sort((a, b) => {
      const nameA = String(a.title || a.name || a.project_title || '').toLowerCase();
      const nameB = String(b.title || b.name || b.project_title || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [projectsList, reduxProjects]);

  const userProjectContext = useMemo(() => {
    const validProjects = activeProjects && activeProjects.length > 0 ? activeProjects : (projectsList || []);
    return getUserAssignedProjectContext(fullUser, validProjects, tasks);
  }, [fullUser, projectsList, activeProjects, tasks]);

  // STRICT KANBAN FILTERING: Only non-sprint tasks assigned in projects alone
  const filteredTasks = useMemo(() => {
    const validProjects = activeProjects && activeProjects.length > 0 ? activeProjects : (projectsList || []).filter(p => !isProjectDeleted(p?.id) && !isProjectDeleted(p?.title));
    const rawList = (tasks || []).filter((task) => {
      if (!task) return false;

      // Role-based visibility: team members see all tasks from their assigned projects
      if (fullUser && !isUserAllowedToViewTask(task, fullUser, validProjects, tasks, userProjectContext)) {
        return false;
      }

      // SPRINT SEPARATION: Sprint tasks must NEVER appear in Kanban board
      if (isSprintTask(task)) return false;

      // Explicitly deleted task check
      if (isTaskDeleted(task.id) || isTaskDeleted(task.task_id) || isTaskDeleted(task.rawId) || isTaskDeleted(null, task)) {
        return false;
      }

      // Deleted project check
      if (
        isProjectDeleted(task.projectName) ||
        isProjectDeleted(task.project_association) ||
        isProjectDeleted(task.projectId) ||
        isProjectDeleted(task.project_id) ||
        isProjectDeleted(task.id || task.task_id)
      ) {
        return false;
      }

      // KANBAN BOARD ONLY SHOWS TASKS ASSIGNED IN PROJECTS ALONE
      if (!isTaskForKanbanBoard(task, validProjects)) return false;



      // Project Filter

      if (filterProject && filterProject !== 'All' && filterProject !== 'All Projects') {

        const selectedProj = (activeProjects || []).find(

          (p) =>

            String(p.id || p.project_id || p.rawId) === String(filterProject) ||

            String(p.title || p.name || p.project_title).toLowerCase().trim() === String(filterProject).toLowerCase().trim()

        );



        let matchesProject = false;

        if (selectedProj) {

          if (isTaskForProject(task, selectedProj, selectedProj.id)) {

            matchesProject = true;

          } else {

            const pTitle = String(selectedProj.title || selectedProj.project_title || selectedProj.name || '').toLowerCase().trim();

            const pId = String(selectedProj.id || selectedProj.project_id || selectedProj.rawId || '').toLowerCase().trim();

            const tProj = String(task.projectName || task.project_association || task.project || task.project_name || '').toLowerCase().trim();

            const tId = String(task.projectId || task.project_id || '').toLowerCase().trim();

            if (

              (pTitle && tProj && (pTitle === tProj || pTitle.includes(tProj) || tProj.includes(pTitle))) ||

              (pId && tId && (pId === tId || pId.includes(tId) || tId.includes(pId))) ||

              (pId && tProj && (pId === tProj || tProj.includes(pId)))

            ) {

              matchesProject = true;

            }

          }

        } else {

          const tProj = String(

            task.projectName || task.project_association || task.project || task.project_name || task.projectId || task.project_id || ''

          ).toLowerCase().trim();

          const target = String(filterProject).toLowerCase().trim();

          if (tProj && (tProj === target || tProj.includes(target) || target.includes(tProj))) {

            matchesProject = true;

          }

        }



        if (!matchesProject) return false;

      }



      // Search Query Filter

      if (searchQuery && searchQuery.trim() !== '') {

        const q = searchQuery.toLowerCase().trim();

        const title = String(task.title || '').toLowerCase();

        const desc = String(task.description || '').toLowerCase();

        const assignee = String(task.assignee || task.employee || '').toLowerCase();

        const id = String(task.id || '').toLowerCase();

        const matchesQuery = title.includes(q) || desc.includes(q) || assignee.includes(q) || id.includes(q);

        if (!matchesQuery) return false;

      }



      // Priority Filter

      if (filterPriority && filterPriority !== 'All' && filterPriority !== 'All Priorities') {

        const taskPriority = String(task.priority || '').toLowerCase().trim();

        const targetPriority = String(filterPriority).toLowerCase().trim();

        if (taskPriority !== targetPriority) return false;

      }



      // Status Filter

      if (filterStatus && filterStatus !== 'All' && filterStatus !== 'All Statuses') {

        const taskStatus = String(task.status || task.task_status || '').toLowerCase().trim();

        const targetStatus = String(filterStatus).toLowerCase().trim();



        if (targetStatus === 'todo') {

          if (!taskStatus.includes('todo') && !taskStatus.includes('backlog') && !taskStatus.includes('open') && !taskStatus.includes('pending'))

            return false;

        } else if (targetStatus === 'in_progress') {

          if (!taskStatus.includes('progress') && !taskStatus.includes('doing') && !taskStatus.includes('dev')) return false;

        } else if (targetStatus === 'testing') {

          if (!taskStatus.includes('testing') && !taskStatus.includes('qa') && !taskStatus.includes('test')) return false;

        } else if (targetStatus === 'review') {

          if ((!taskStatus.includes('review') && !taskStatus.includes('code')) || taskStatus.includes('qa test') || taskStatus === 'qa')

            return false;

        } else if (targetStatus === 'done') {

          if (!taskStatus.includes('done') && !taskStatus.includes('complete') && !taskStatus.includes('delivered') && !taskStatus.includes('closed'))

            return false;

        } else {

          const matchedCol = (boardColumns || []).find(

            (c) => c.id.toLowerCase() === targetStatus || c.title?.toLowerCase() === targetStatus

          );

          if (matchedCol) {

            const cId = matchedCol.id.toLowerCase();

            const cTitle = (matchedCol.title || '').toLowerCase();

            if (taskStatus !== cId && taskStatus !== cTitle && !taskStatus.includes(cId) && !taskStatus.includes(cTitle)) {

              return false;

            }

          } else if (taskStatus !== targetStatus && !taskStatus.includes(targetStatus)) {

            return false;

          }

        }

      }



      return true;
    });

    return deduplicateTasks(
      rawList.filter(
        (t) =>
          !isTaskDeleted(t.id, t) &&
          !isTaskDeleted(t.task_id, t) &&
          !isTaskDeleted(t.rawId, t) &&
          !isProjectDeleted(t.projectName) &&
          !isProjectDeleted(t.project_association) &&
          !isProjectDeleted(t.projectId) &&
          !isProjectDeleted(t.project_id)
      )
    );
  }, [tasks, searchQuery, filterPriority, filterStatus, filterProject, activeProjects, boardColumns, fullUser, userProjectContext, projectsList]);



  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [editingTask, setEditingTask] = useState(null);

  const [viewingTask, setViewingTask] = useState(null);

  const [deletingId, setDeletingId] = useState(null);



  const handleCreate = async (formData) => {

    try {

      const isCompleted = formData.status === 'done';

      const isTodo = formData.status === 'todo';

      const numProg = isCompleted ? 100 : isTodo ? 0 : formData.progress !== undefined ? Number(formData.progress) : 0;

      const payload = {

        ...formData,

        progress: numProg,

        task_progress: numProg,

        efficiency_status: `${numProg}%`,

        efficiencyStatus: `${numProg}%`,

      };

      const newTask = await taskService.createTask(payload);

      dispatch(addTask(newTask));

      try {
        const freshTasks = await taskService.getTasks();
        if (freshTasks) {
          dispatch(setTasks(freshTasks));
        }
      } catch {}

      setIsCreateModalOpen(false);

    } catch (error) {

      console.error('Failed to create task:', error);

      alert(error.message || 'Failed to create task');

    }

  };



  const handleUpdate = async (formData) => {

    try {

      const targetId = editingTask?.task_id || editingTask?.id || editingTask?.rawId;

      const updated = await taskService.updateTask(targetId, formData);

      dispatch(updateTask(updated));

      try {
        const freshTasks = await taskService.getTasks();
        if (freshTasks) {
          dispatch(setTasks(freshTasks));
        }
      } catch {}

      setEditingTask(null);

    } catch (error) {

      console.error('Failed to update task:', error);

      alert(error.message || 'Failed to update task');

    }

  };



  const checkCanManageTask = (t) => {
    if (canManageStatus) return true;
    if (!t) return false;
    const pTitle = (t?.projectName || t?.project_association || t?.project || t?.project_name || '').toLowerCase().trim();
    const pId = String(t?.projectId || t?.project_id || '').toLowerCase().trim();
    const matchP = (activeProjects || projectsList || []).find((p) => {
      const title = (p.title || p.name || p.project_title || '').toLowerCase().trim();
      const id = String(p.id || p.rawId || p.project_id || '').toLowerCase().trim();
      return (title && title === pTitle) || (id && id === pId) || (pTitle && (title.includes(pTitle) || pTitle.includes(title)));
    });
    return Boolean(
      (matchP?.lead && isUserMatchingMember(matchP.lead, fullUser)) ||
      (matchP?.manager && isUserMatchingMember(matchP.manager, fullUser))
    );
  };

  const handleEditTask = (t) => {
    if (!checkCanManageTask(t)) {
      alert('Access Restricted — Only Admins, Leads, and Managers can edit tasks.');
      return;
    }
    setEditingTask(t);
  };

  const handleDeleteTask = (id) => {
    const taskToDelete = (tasks || []).find(
      (t) =>
        String(t.id || '').toLowerCase() === String(id).toLowerCase() ||
        String(t.task_id || '').toLowerCase() === String(id).toLowerCase() ||
        String(t.rawId || '').toLowerCase() === String(id).toLowerCase()
    );
    if (!checkCanManageTask(taskToDelete)) {
      alert('Access Restricted — Only Admins, Leads, and Managers can delete tasks.');
      return;
    }
    setDeletingId(id);
  };

  const handleDelete = async () => {
    if (deletingId) {
      try {
        const taskToDelete = (tasks || []).find(
          (t) =>
            String(t.id || '').toLowerCase() === String(deletingId).toLowerCase() ||
            String(t.task_id || '').toLowerCase() === String(deletingId).toLowerCase() ||
            String(t.rawId || '').toLowerCase() === String(deletingId).toLowerCase()
        );
        if (!checkCanManageTask(taskToDelete)) {
          alert('Access Restricted — Only Admins, Leads, and Managers can delete tasks.');
          setDeletingId(null);
          return;
        }
        const targetId = taskToDelete?.task_id || taskToDelete?.id || taskToDelete?.rawId || deletingId;
        await taskService.deleteTask(targetId, taskToDelete);
        dispatch(deleteTask(deletingId));
        if (taskToDelete?.id) dispatch(deleteTask(taskToDelete.id));
        if (taskToDelete?.task_id) dispatch(deleteTask(taskToDelete.task_id));
        if (taskToDelete?.rawId) dispatch(deleteTask(taskToDelete.rawId));
        try {
          const freshTasks = await taskService.getTasks();
          if (freshTasks) {
            dispatch(setTasks(freshTasks));
          }
        } catch {
          // fallback already handled by dispatch(deleteTask)
        }
        setDeletingId(null);
      } catch (error) {
        console.error('Failed to delete task:', error);
        alert(error.message || 'Failed to delete task');
      }
    }
  };



  const resolveMemberEmails = (nameStr, list = []) => {

    if (!nameStr || nameStr === 'Unassigned') return '';

    const names = String(nameStr)

      .split(',')

      .map((n) => n.trim())

      .filter((n) => n && n !== 'Unassigned');

    const emails = [];

    names.forEach((n) => {

      const matched = list.find((e) => {

        const empName = (e.name || e.full_name || '').toLowerCase().trim();

        return empName && (empName === n.toLowerCase() || empName.includes(n.toLowerCase()) || n.toLowerCase().includes(empName));

      });

      const email = matched?.email || matched?.corporate_email || matched?.loginEmail;

      if (email) emails.push(email);

    });

    return Array.from(new Set(emails)).join(', ');

  };



  const triggerReviewerModal = (task, targetStatus) => {

    const currentNorm = (task.status || 'todo').toLowerCase().trim();

    const isReviewStage =

      currentNorm === 'review' || currentNorm === 'code_review' || currentNorm.includes('review') || currentNorm.includes('code');

    const isTestingStage =

      !isReviewStage && (currentNorm === 'testing' || currentNorm === 'qa' || currentNorm.includes('testing') || currentNorm.includes('qa'));

    const isApproved = targetStatus === 'review' || targetStatus === 'done' || targetStatus === 'completed';



    setReviewModalTask({

      task,

      stage: isTestingStage ? 'testing' : 'review',

      targetStatus,

      approved: isApproved,

    });



    if (targetStatus === 'testing') {

      setReviewComment('Returned to Testing');

    } else if (isApproved) {

      setReviewComment(isTestingStage ? 'Testing Passed Cleanly' : 'Approved');

    } else {

      setReviewComment('Request Changes');

    }

  };



  const syncProjectProgressForTask = async (taskToSync, updatedStatus = 'done') => {

    if (!taskToSync) return;

    const taskProj = (taskToSync.projectName || taskToSync.project_association || taskToSync.project || '').toLowerCase().trim();

    const taskProjId = String(taskToSync.projectId || taskToSync.project_id || '').toLowerCase().trim();



    const matchingProject = (projectsList || []).find((p) => {

      const pTitle = (p.title || p.name || p.project_title || '').toLowerCase().trim();

      const pId = String(p.id || p.rawId || p.project_id || '').toLowerCase().trim();

      return (

        (pTitle && (pTitle === taskProj || pTitle.includes(taskProj) || taskProj.includes(pTitle))) ||

        (pId && (pId === taskProjId || pId === taskProj || taskProjId === pId))

      );

    });



    if (!matchingProject) return;



    const completedTaskId = String(taskToSync.id || taskToSync.rawId || taskToSync.task_id);



    const allProjectTasks = (tasks || [])

      .map((t) => {

        const tId = String(t.id || t.rawId || t.task_id);

        if (tId === completedTaskId) {

          return {

            ...t,

            ...taskToSync,

            status: updatedStatus,

            task_status: 'Completed',

            progress: 100,

            task_progress: 100,

            efficiency_status: '100%',

            efficiencyStatus: '100%',

          };

        }

        return t;

      })

      .filter((t) => isTaskForProject(t, matchingProject, matchingProject.id));



    if (!allProjectTasks.some((t) => String(t.id || t.rawId || t.task_id) === completedTaskId)) {

      allProjectTasks.push({

        ...taskToSync,

        status: updatedStatus,

        task_status: 'Completed',

        progress: 100,

        task_progress: 100,

        efficiency_status: '100%',

        efficiencyStatus: '100%',

      });

    }



    const rawTeam = parseAssignedTeam(matchingProject.team, matchingProject.teamMembers || matchingProject.team_members);

    let updatedTeam = [];

    let newOverallProgress = 0;



    if (rawTeam && rawTeam.length > 0) {

      updatedTeam = rawTeam.map((m) => {

        const mName = typeof m === 'string' ? m : m.name;

        const memberTasks = allProjectTasks.filter((tsk) => isTaskMatchingMember(tsk, mName));

        const calculatedMemberProgress =

          memberTasks.length > 0

            ? Math.round(memberTasks.reduce((acc, t) => acc + getTaskProgressPercentage(t), 0) / memberTasks.length)

            : typeof m === 'object' && m?.progress !== undefined

            ? Number(m.progress) || 0

            : 0;

        return {

          name: mName,

          role: typeof m === 'object' ? m.role || 'Team Member' : 'Team Member',

          progress: calculatedMemberProgress,

        };

      });



      const totalMemberSum = updatedTeam.reduce((acc, m) => acc + (Number(m.progress) || 0), 0);

      newOverallProgress = Math.round(totalMemberSum / updatedTeam.length);

    } else if (allProjectTasks.length > 0) {

      const totalTaskSum = allProjectTasks.reduce((acc, t) => acc + getTaskProgressPercentage(t), 0);

      newOverallProgress = Math.round(totalTaskSum / allProjectTasks.length);

    } else {

      newOverallProgress = 100;

    }



    const updatedProjPayload = {

      ...matchingProject,

      team: updatedTeam.length > 0 ? updatedTeam : matchingProject.team,

      teamMembers: updatedTeam.length > 0 ? JSON.stringify(updatedTeam) : matchingProject.teamMembers,

      progress: newOverallProgress,

      progress_percentage: newOverallProgress,

    };



    dispatch(updateProject(updatedProjPayload));



    try {

      const pTargetId = matchingProject.project_id || matchingProject.id || matchingProject.rawId;

      await projectService.updateProject(pTargetId, {

        progress_percentage: newOverallProgress,

        progress: newOverallProgress,

        team_members: updatedTeam.length > 0 ? JSON.stringify(updatedTeam) : undefined,

      });

    } catch (err) {

      console.warn('Could not sync project progress to backend:', err);

    }

  };



  const handleStatusChange = async (id, targetStatus, options = {}) => {

    const task = tasks.find((t) => t.id === id || String(t.id) === String(id) || String(t.rawId) === String(id));

    if (!task) return;



    const currentNorm = (task.status || 'todo').toLowerCase().trim();

    const targetNorm = (targetStatus || '').toLowerCase().trim();



    if (currentNorm === targetNorm) return;



    const isReviewStage =

      currentNorm === 'review' || currentNorm === 'code_review' || currentNorm.includes('review') || currentNorm.includes('code');

    const isTestingStage =

      !isReviewStage && (currentNorm === 'testing' || currentNorm === 'qa' || currentNorm.includes('testing') || currentNorm.includes('qa'));



    const isMovingToInProgress = targetNorm === 'in_progress' || targetNorm === 'todo';

    const isReviewToTesting =

      isReviewStage && (targetNorm === 'testing' || targetNorm === 'qa' || targetNorm.includes('test') || targetNorm.includes('qa'));

    const isTargetReview =

      targetNorm === 'review' || targetNorm === 'code_review' || targetNorm.includes('review') || targetNorm.includes('code');

    const isTargetTesting =

      (targetNorm === 'testing' || targetNorm === 'qa' || targetNorm.includes('test') || targetNorm.includes('qa')) && !isTargetReview;



    const isTestingToReview = isTestingStage && isTargetReview;

    const isInProgressToTesting = !isTestingStage && !isReviewStage && isTargetTesting;



    if (!options?.skipModal) {

      if (isTargetReview && !isReviewStage) {

        const allowed = canUserMoveToTestingOrReview(task, projectsList, fullUser);

        if (!allowed) {

          alert('Access Restricted — Only Admin, Project Manager, Project Lead, or Task Assigned Member can move this task to Review.');

          return;

        }

        setStageAssignModalConfig({

          task,

          targetStage: 'review',

        });

        return;

      }



      if (isReviewToTesting) {

        triggerReviewerModal(task, targetNorm);

        return;

      }



      if (isTargetTesting && !isTestingStage && !isReviewStage) {

        const allowed = canUserMoveToTestingOrReview(task, projectsList, fullUser);

        if (!allowed) {

          alert('Access Restricted — Only Admin, Project Manager, Project Lead, or Task Assigned Member can move this task to Testing.');

          return;

        }

        setStageAssignModalConfig({

          task,

          targetStage: 'testing',

        });

        return;

      }



      if ((isReviewStage || isTestingStage) && isMovingToInProgress) {

        triggerReviewerModal(task, targetNorm);

        return;

      }

    }



    if (!options?.force) {

      const check = canUserChangeTaskStatus(task, targetStatus, fullUser);

      if (!check.allowed) {

        alert(check.message || 'Access Restricted — You do not have permission to change this task status.');

        return;

      }

    }



    try {

      const isTargetCompleted = targetNorm === 'done' || targetNorm === 'completed';

      const isTargetTodo = targetNorm === 'todo' || targetNorm === 'backlog' || targetNorm === 'to_do';

      const keys = [id, task.id, task.rawId, task.task_id].filter(Boolean);



      if (isTargetCompleted) {
        // Only auto update 100% when task moves to completed status
        const currentProg = getTaskProgressPercentage(task);
        if (currentProg > 0 && currentProg < 100) {
          try {
            for (const k of keys) {
              localStorage.setItem(`task_progress_before_completed_${k}`, String(currentProg));
            }
          } catch {}
        }

        const completedTaskPayload = {
          ...task,
          status: 'done',
          task_status: 'Completed',
          progress: 100,
          task_progress: 100,
          efficiency_status: '100%',
          efficiencyStatus: '100%',
        };

        dispatch(updateTask(completedTaskPayload));

        try {
          for (const k of keys) {
            localStorage.setItem(`task_progress_${k}`, '100');
          }
        } catch {}
      } else {
        // Otherwise show percentage as it is in projects page
        let preservedProg;
        const isFromCompleted = ['done', 'completed', 'delivered', 'closed'].includes(currentNorm);
        if (isFromCompleted) {
          let preComp = null;
          try {
            for (const k of keys) {
              const val = localStorage.getItem(`task_progress_before_completed_${k}`);
              if (val !== null && val !== undefined && val !== '') {
                preComp = Number(val);
                break;
              }
            }
          } catch {}
          preservedProg = (preComp !== null && !isNaN(preComp)) ? preComp : (Number(task.original_progress) || 0);
          try {
            for (const k of keys) {
              localStorage.setItem(`task_progress_${k}`, String(preservedProg));
            }
          } catch {}
        } else {
          preservedProg = getTaskProgressPercentage(task);
        }

        dispatch(updateTask({
          ...task,
          status: targetStatus,
          task_status: targetStatus,
          progress: preservedProg,
          task_progress: preservedProg,
          efficiency_status: `${preservedProg}%`,
          efficiencyStatus: `${preservedProg}%`,
        }));
      }

      dispatch(updateTaskStatus({ id, status: targetStatus }));

      const finalProg = isTargetCompleted ? 100 : getTaskProgressPercentage(task);

      const updatedTaskRes = await taskService.updateTaskStatus(
        id,
        targetStatus,
        {
          efficiency_status: `${finalProg}%`,
          progress: finalProg,
          task_progress: finalProg,
        }
      );

      if (updatedTaskRes) {

        dispatch(updateTask(updatedTaskRes));

      }



      if (isTargetCompleted) {

        await syncProjectProgressForTask(task, 'done');

      }



      if (isTestingToReview) {

        const reviewerNameStr = task.reviewerName || task.reviewer || task.reviewer_name || task.assigned_reviewer || '';

        const reviewerEmail = resolveMemberEmails(reviewerNameStr, employeesList);

        const assigneeEmail = resolveMemberEmails(task.assignee || task.employee, employeesList);

        const targetEmail = reviewerEmail || assigneeEmail;



        const actionLabel = 'Testing Passed & Moved to Review';

        const commentText = 'Task passed testing cleanly and has been moved to Review. Ready for final review and approval.';



        projectService

          .notifyTaskReviewDecision({

            task,

            decision: actionLabel,

            reviewComment: commentText,

            reviewerName: user?.name || user?.full_name || 'Tester',

            reviewerRole: 'Tester',

            assigneeEmail: targetEmail,

            leadEmail: '',

          })

          .catch((e) => console.warn('Review decision email notification notice:', e));



        setKanbanMailData({

          task,

          type: 'decision',

          decisionType: actionLabel,

          reviewComment: commentText,

          reviewerOrTesterName: user?.name || user?.full_name || 'Tester',

          reviewerOrTesterRole: 'Tester',

          assigneeName: reviewerNameStr || 'Assigned Reviewer',

          assigneeEmail: targetEmail,

        });

      }



      if (isInProgressToTesting) {

        const testerNameStr = task.testerName || task.tester || task.tester_name || task.assigned_tester || '';

        const testerEmail = task.testerEmail || task.tester_email || resolveMemberEmails(testerNameStr, employeesList);

        const assigneeEmail = resolveMemberEmails(task.assignee || task.employee, employeesList);

        const combinedEmails = Array.from(

          new Set(

            [testerEmail, assigneeEmail]

              .flatMap((e) => (e || '').split(','))

              .map((e) => e.trim())

              .filter(Boolean)

          )

        ).join(', ');

        const targetEmail = combinedEmails || testerEmail || assigneeEmail;



        const actionLabel = 'Moved to Testing (Ready for QA & Testing)';

        const commentText = 'Task development completed and moved to Testing column. Ready for testing.';



        projectService

          .notifyTaskReviewDecision({

            task,

            decision: actionLabel,

            reviewComment: commentText,

            reviewerName: user?.name || user?.full_name || 'Developer',

            reviewerRole: 'Developer',

            assigneeEmail: targetEmail,

            leadEmail: '',

          })

          .catch((e) => console.warn('Testing decision email notification notice:', e));



        setKanbanMailData({

          task,

          type: 'decision',

          decisionType: actionLabel,

          reviewComment: commentText,

          reviewerOrTesterName: user?.name || user?.full_name || 'Developer',

          reviewerOrTesterRole: 'Developer',

          assigneeName: testerNameStr ? `${testerNameStr} (Assigned Tester)` : task.assignee || task.employee || 'Assigned Member',

          assigneeEmail: targetEmail,

        });

      }



      const isToCompleted = targetNorm === 'done' || targetNorm === 'completed';

      if (isToCompleted) {

        const resolved = resolveCompletedTaskRecipients(task, projectsList, employeesList, fullUser);

        const actionLabel = 'Approved & Marked Completed';

        const commentText = 'Task review completed and approved. Task is marked completed.';



        projectService

          .notifyTaskReviewDecision({

            task,

            decision: actionLabel,

            reviewComment: commentText,

            reviewerName: user?.name || user?.full_name || 'Reviewer',

            reviewerRole: 'Reviewer',

            assigneeEmail: resolved.recipientsString,

            leadEmail: resolved.leadObj?.email || '',

          })

          .catch((e) => console.warn('Completion decision email notification notice:', e));



        setKanbanMailData({

          task,

          type: 'completion',

          decisionType: actionLabel,

          reviewComment: commentText,

          reviewerOrTesterName: user?.name || user?.full_name || 'Reviewer',

          reviewerOrTesterRole: 'Reviewer',

          assigneeName: 'Admin, Project Lead, Project Manager & Task Team Members',

          assigneeEmail: resolved.recipientsString,

          adminList: resolved.adminList,

          leadObj: resolved.leadObj,

          managerObj: resolved.managerObj,

          teamMembersList: resolved.teamMembersList,

        });

      }



      if (!isTestingToReview && !isInProgressToTesting && !isToCompleted) {

        const assignedMemberName = task.assignee || task.employee || task.assigned_to || 'Assigned Member';

        const resolvedEmail = resolveMemberEmails(assignedMemberName, employeesList);

        const directEmail = task.assigneeEmail || task.email || '';

        const combinedEmails = Array.from(

          new Set(

            [resolvedEmail, directEmail]

              .flatMap((e) => (e || '').split(','))

              .map((e) => e.trim())

              .filter(Boolean)

          )

        ).join(', ');

        const targetEmail = combinedEmails || resolvedEmail || directEmail;



        const matchedCol = (boardColumns || []).find(

          (c) => c.id === targetStatus || c.id === targetNorm || c.title?.toLowerCase() === targetNorm

        );

        const statusDisplayTitle =

          matchedCol?.title ||

          (targetNorm === 'todo'

            ? 'To Do / Backlog'

            : targetNorm === 'in_progress'

            ? 'In Progress'

            : targetNorm === 'testing'

            ? 'Testing'

            : targetNorm === 'review'

            ? 'Review'

            : targetNorm === 'done'

            ? 'Completed'

            : targetStatus);



        const actionLabel = `Moved to ${statusDisplayTitle}`;

        const commentText = `Task status has been updated to "${statusDisplayTitle}".`;

        const senderName = user?.name || user?.full_name || 'Admin / Lead';

        const senderRole = user?.role || 'Lead';



        projectService

          .notifyTaskReviewDecision({

            task,

            decision: actionLabel,

            reviewComment: commentText,

            reviewerName: senderName,

            reviewerRole: senderRole,

            assigneeEmail: targetEmail,

            leadEmail: '',

          })

          .catch((e) => console.warn('Status change email notification notice:', e));



        setKanbanMailData({

          task,

          type: 'decision',

          decisionType: actionLabel,

          reviewComment: commentText,

          reviewerOrTesterName: senderName,

          reviewerOrTesterRole: senderRole,

          assigneeName: assignedMemberName,

          assigneeEmail: targetEmail,

        });

      }

    } catch (error) {

      console.error('Failed to update task status:', error);

    }

  };



  const handleConfirmStageAssign = ({ assignedPerson, remarks, targetStage }) => {

    if (!stageAssignModalConfig?.task) return;

    const task = stageAssignModalConfig.task;

    const isTesting = targetStage === 'testing';

    const targetStatus = isTesting ? 'testing' : 'review';



    const updatedTask = {

      ...task,

      status: targetStatus,

      ...(isTesting

        ? {

            testerName: assignedPerson.name,

            testerEmail: assignedPerson.email || '',

            tester: assignedPerson.name,

            tester_name: assignedPerson.name,

          }

        : {

            reviewerName: assignedPerson.name,

            reviewerEmail: assignedPerson.email || '',

            reviewer: assignedPerson.name,

            reviewer_name: assignedPerson.name,

          }),

    };



    dispatch(updateTask(updatedTask));

    dispatch(updateTaskStatus({ id: task.id, status: targetStatus }));

    setStageAssignModalConfig(null);



    if (viewingTask && (viewingTask.id === task.id || viewingTask.rawId === task.id)) {

      setViewingTask(updatedTask);

    }



    const targetEmail = assignedPerson.email || resolveMemberEmails(assignedPerson.name, employeesList);



    setKanbanMailData({

      task: updatedTask,

      type: isTesting ? 'tester_assignment' : 'reviewer_assignment',

      testerName: isTesting ? assignedPerson.name : task.testerName || '',

      testerEmail: isTesting ? targetEmail : task.testerEmail || '',

      reviewerName: !isTesting ? assignedPerson.name : task.reviewerName || '',

      reviewerEmail: !isTesting ? targetEmail : task.reviewerEmail || '',

      reviewComment: remarks,

      reviewerOrTesterName: assignedPerson.name,

      reviewerOrTesterRole: isTesting ? 'Tester' : 'Reviewer',

      assigneeName: assignedPerson.name,

      assigneeEmail: targetEmail,

    });



    Promise.allSettled([

      taskService.updateTask(task.id, updatedTask),

      taskService.updateTaskStatus(task.id, targetStatus, {

        reviewer_name: !isTesting ? assignedPerson.name : task.reviewerName || task.reviewer_name,

        tester_name: isTesting ? assignedPerson.name : task.testerName || task.tester_name,

        remarks,

      }),

      taskService.createTaskComment(task.id, {

        author_name: user?.name || user?.full_name || user?.username || 'Team Member',

        message: isTesting

          ? `🔬 Task moved to Testing. Assigned Tester: ${assignedPerson.name}.${remarks ? ` Notes: "${remarks}"` : ''}`

          : `📋 Task moved to Review. Assigned Reviewer: ${assignedPerson.name}.${remarks ? ` Notes: "${remarks}"` : ''}`,

        comment_type: 'review',

      }),

      projectService.notifyTaskReviewDecision({

        task: updatedTask,

        decision: isTesting ? 'Assigned for Testing' : 'Assigned for Review',

        reviewComment: remarks || (isTesting ? 'Task assigned for Testing.' : 'Task assigned for Review.'),

        reviewerName: user?.name || user?.full_name || 'Project Lead',

        reviewerRole: isTesting ? 'Assigned Tester' : 'Assigned Reviewer',

        assigneeEmail: targetEmail,

        leadEmail: '',

      }),

    ]).catch(() => {});

  };



  const handleReview = async (task, approved) => {

    if (!task) return;

    const currentNorm = (task.status || 'todo').toLowerCase().trim();

    const isReviewStage =

      currentNorm === 'review' || currentNorm === 'code_review' || currentNorm.includes('review') || currentNorm.includes('code');

    const isTestingStage =

      !isReviewStage && (currentNorm === 'testing' || currentNorm === 'qa' || currentNorm.includes('testing') || currentNorm.includes('qa'));

    const targetStatus = approved ? (isTestingStage ? 'review' : 'done') : 'in_progress';



    const check = canUserChangeTaskStatus(task, targetStatus, fullUser);

    if (!check.allowed) {

      alert(check.message || 'Access Restricted — You do not have permission to change this task status.');

      return;

    }



    if (!approved || targetStatus === 'in_progress') {

      triggerReviewerModal(task, targetStatus);

    } else {

      try {

        const isToDone = targetStatus === 'done' || targetStatus === 'completed';

        if (isToDone) {

          const completedTaskPayload = {

            ...task,

            status: 'done',

            task_status: 'Completed',

            progress: 100,

            task_progress: 100,

            efficiency_status: '100%',

            efficiencyStatus: '100%',

          };

          dispatch(updateTask(completedTaskPayload));

          try {

            const keys = [task.id, task.rawId, task.task_id].filter(Boolean);

            for (const k of keys) {

              localStorage.setItem(`task_progress_${k}`, '100');

            }

          } catch {}

        }

        dispatch(updateTaskStatus({ id: task.id, status: targetStatus }));

        await taskService.updateTaskStatus(task.id, targetStatus, isToDone ? { efficiency_status: '100%', progress: 100 } : {});

        if (isToDone) {

          await syncProjectProgressForTask(task, 'done');



          const resolved = resolveCompletedTaskRecipients(task, projectsList, employeesList, fullUser);

          const actionLabel = 'Review Approved & Marked Completed';

          const commentText = 'Task review approved and marked completed.';



          setKanbanMailData({

            task: { ...task, status: 'done', progress: 100 },

            type: 'completion',

            decisionType: actionLabel,

            reviewComment: commentText,

            reviewerOrTesterName: user?.name || user?.full_name || 'Reviewer',

            reviewerOrTesterRole: 'Reviewer',

            assigneeName: 'Admin, Project Lead, Project Manager & Task Team Members',

            assigneeEmail: resolved.recipientsString,

            adminList: resolved.adminList,

            leadObj: resolved.leadObj,

            managerObj: resolved.managerObj,

            teamMembersList: resolved.teamMembersList,

          });

        }

      } catch (error) {

        console.error('Failed to update task status:', error);

      }

    }

  };



  const handleConfirmReviewSubmission = async () => {

    if (!reviewModalTask) return;

    const { task, targetStatus, approved, stage } = reviewModalTask;



    setIsSubmittingReview(true);

    try {

      const matchedAssignee = employeesList.find((e) => {

        const name = (e.name || e.full_name || '').toLowerCase().trim();

        const tAssignee = (task.assignee || task.employee || '').toLowerCase().trim();

        return name && tAssignee && (name === tAssignee || name.includes(tAssignee) || tAssignee.includes(name));

      });



      const assigneeEmail =

        matchedAssignee?.email ||

        matchedAssignee?.corporate_email ||

        matchedAssignee?.loginEmail ||

        task.assigneeEmail ||

        task.email ||

        '';



      const isToTesting = targetStatus === 'testing' || targetStatus === 'qa';

      const isToCompleted = targetStatus === 'done' || targetStatus === 'completed';

      const tName = task.testerName || task.tester_name || task.tester || '';

      const resolvedTesterEmails = resolveMemberEmails(tName, employeesList);



      let targetEmail = assigneeEmail;

      let targetAssigneeName = task.assignee || task.employee || 'Assigned Member';

      let completionMeta = null;



      if (isToTesting) {

        const emailList = Array.from(

          new Set(

            [assigneeEmail, resolvedTesterEmails]

              .flatMap((e) => (e || '').split(','))

              .map((e) => e.trim())

              .filter(Boolean)

          )

        );

        targetEmail = emailList.join(', ') || assigneeEmail;

        if (tName && tName !== 'Unassigned' && !targetAssigneeName.toLowerCase().includes(tName.toLowerCase())) {

          targetAssigneeName = `${targetAssigneeName} & ${tName}`;

        }

      } else if (isToCompleted) {

        const resolved = resolveCompletedTaskRecipients(task, projectsList, employeesList, fullUser);

        targetEmail = resolved.recipientsString;

        targetAssigneeName = 'Admin, Project Lead, Project Manager & Task Team Members';

        completionMeta = resolved;

      }



      const reviewerOrTesterRole = stage === 'testing' ? 'Tester' : 'Reviewer';

      const reviewerOrTesterName =

        user?.name || user?.full_name || user?.username || (stage === 'testing' ? 'Assigned Tester' : 'Assigned Reviewer');

      const commentText = reviewComment.trim() || (approved ? (stage === 'testing' ? 'Testing Passed Cleanly' : 'Review Approved') : 'Request Changes');



      const decisionType =

        targetStatus === 'testing'

          ? 'Moved to Testing (Ask Changes)'

          : approved

          ? stage === 'testing'

            ? 'Tester Approved'

            : 'Reviewer Approved'

          : stage === 'testing'

          ? 'Tester Change Requested'

          : 'Reviewer Change Requested';



      const updated = await taskService.submitReview(task.id, {

        approved,

        targetStatus,

        reviewerName: reviewerOrTesterName,

        remarks: commentText,

        assigneeEmail: targetEmail,

        leadEmail: task.leadEmail || '',

        taskTitle: task.title,

        projectName: task.projectName || task.project_association,

      });



      if (isToCompleted) {

        try {

          const keys = [task.id, task.rawId, task.task_id].filter(Boolean);

          for (const k of keys) {

            localStorage.setItem(`task_progress_${k}`, '100');

          }

        } catch {}

      }



      dispatch(updateTaskStatus({ id: task.id, status: targetStatus }));

      if (updated) {

        dispatch(

          updateTask(

            isToCompleted

              ? {

                  ...updated,

                  status: 'done',

                  progress: 100,

                  task_progress: 100,

                  efficiency_status: '100%',

                  efficiencyStatus: '100%',

                }

              : updated

          )

        );

      } else if (isToCompleted) {

        dispatch(

          updateTask({

            ...task,

            status: 'done',

            progress: 100,

            task_progress: 100,

            efficiency_status: '100%',

            efficiencyStatus: '100%',

          })

        );

      }



      if (isToCompleted) {

        await syncProjectProgressForTask(task, 'done');

      }



      projectService

        .notifyTaskReviewDecision({

          task: updated || task,

          decision: decisionType,

          reviewComment: commentText,

          reviewerName: reviewerOrTesterName,

          reviewerRole: reviewerOrTesterRole,

          assigneeEmail: targetEmail,

          leadEmail: task.leadEmail || '',

        })

        .catch((e) => console.warn('Review decision email notification notice:', e));



      setKanbanMailData({

        task: updated || task,

        type: isToCompleted ? 'completion' : 'decision',

        decisionType,

        reviewComment: commentText,

        reviewerOrTesterName,

        reviewerOrTesterRole,

        assigneeName: targetAssigneeName,

        assigneeEmail: targetEmail,

        adminList: completionMeta?.adminList || [],

        leadObj: completionMeta?.leadObj || null,

        managerObj: completionMeta?.managerObj || null,

        teamMembersList: completionMeta?.teamMembersList || [],

      });



      setReviewModalTask(null);

      setReviewComment('');

    } catch (error) {

      console.error('Failed to submit decision:', error);

      alert(error.message || 'Failed to submit decision');

    } finally {

      setIsSubmittingReview(false);

    }

  };



  const handleViewTask = (taskOrId) => {

    if (!taskOrId) return;

    const taskObj =

      typeof taskOrId === 'object'

        ? taskOrId

        : (tasks || []).find(

            (t) =>

              String(t.id).toLowerCase() === String(taskOrId).toLowerCase() ||

              String(t.rawId).toLowerCase() === String(taskOrId).toLowerCase() ||

              String(t.task_id).toLowerCase() === String(taskOrId).toLowerCase()

          );



    const targetId = taskObj?.id || taskObj?.task_id || taskObj?.rawId || taskOrId;

    const finalId = String(targetId || '').trim();



    if (finalId && finalId !== '[object Object]') {

      navigate(`/tasks/${encodeURIComponent(finalId)}`, {

        state: {

          from: location.pathname + location.search,

          task: taskObj,

        },

      });

    }

  };



  const handleViewProject = (task) => {

    if (!task) {

      navigate('/projects');

      return;

    }

    const matchP = (projectsList || []).find((p) => {

      const pTitle = (p.title || p.name || p.project_title || '').toLowerCase().trim();

      const pId = String(p.id || p.rawId || p.project_id || '').toLowerCase().trim();

      const taskProj = (task.projectName || task.project_association || task.project || task.project_name || '').toLowerCase().trim();

      const taskProjId = String(task.projectId || task.project_id || '').toLowerCase().trim();

      return (pTitle && pTitle === taskProj) || (pId && pId === taskProjId) || (taskProj && (pTitle.includes(taskProj) || taskProj.includes(pTitle)));

    });



    setViewingTask(null);



    const targetPId = matchP?.project_id || matchP?.rawId || matchP?.id || task.projectId || task.project_id || matchP?.title || task.projectName || task.project;



    if (targetPId) {

      navigate(`/projects/${encodeURIComponent(targetPId)}`);

    } else {

      navigate('/projects');

    }

  };



  if (isLoading && tasks.length === 0) {

    return <PageSkeleton type="table" />;

  }



  const canCreateTask = canManageStatus;



  return (

    <div className="w-full space-y-5 animate-fade-in">

      {/* Top Header */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

        <div>

          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">

            Project Execution Center

          </h1>

        </div>

      </div>



      {/* Kanban Filters */}

      <TaskFilters

        filterProject={filterProject}

        onProjectChange={(val) => dispatch(setFilterProject(val))}

        projects={activeProjects}

        filterPriority={filterPriority}

        filterStatus={filterStatus}

        searchQuery={searchQuery}

        viewMode="board"

        onPriorityChange={(val) => dispatch(setFilterPriority(val))}

        onStatusChange={(val) => dispatch(setFilterStatus(val))}

        onSearchChange={(val) => dispatch(setSearchQuery(val))}

        onCreateTask={canCreateTask ? () => setIsCreateModalOpen(true) : null}

        isMinimized={isMinimized}

        onToggleMinimized={toggleMinimized}

        showMinimizeToggle={activeTab === 'kanban'}

        columns={boardColumns}

        onAddStatus={activeTab === 'kanban' && canManageStatus ? () => setIsAddStatusModalOpen(true) : undefined}

      />



      {/* Main Kanban Content */}

      {activeTab === 'kanban' && (

        <KanbanBoard
          tasks={filteredTasks}
          projectsList={projectsList && projectsList.length > 0 ? projectsList : activeProjects}
          onStatusChange={handleStatusChange}
          onEdit={handleEditTask}
          onEditTask={handleEditTask}
          onDelete={handleDeleteTask}
          onDeleteTask={handleDeleteTask}
          onReview={handleReview}
          onViewTask={handleViewTask}
          onViewProject={handleViewProject}
          isMinimized={isMinimized}
          onToggleMinimized={toggleMinimized}
          columns={boardColumns}
          onAddColumn={canManageStatus ? handleAddBoardColumn : undefined}
          onEditColumn={canManageStatus ? handleEditBoardColumn : undefined}
          onDeleteColumn={canManageStatus ? handleDeleteBoardColumn : undefined}
          canManageStatus={canManageStatus}
        />

      )}



      {/* Cards Grid Content */}

      {activeTab === 'grid' && (

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

          {filteredTasks.map((task) => (

            <TaskCard

              key={task.id}

              task={task}

              projectsList={projectsList && projectsList.length > 0 ? projectsList : activeProjects}

              columns={boardColumns}

              onStatusChange={handleStatusChange}

              onEdit={handleEditTask}

              onDelete={handleDeleteTask}

              onReview={handleReview}

              onView={handleViewTask}

              onViewTask={handleViewTask}

              onViewProject={handleViewProject}

            />

          ))}

        </div>

      )}



      {/* Reviewer Status Action Modal Popup */}

      {reviewModalTask && (

        <Modal

          isOpen={Boolean(reviewModalTask)}

          onClose={() => {

            if (!isSubmittingReview) {

              setReviewModalTask(null);

              setReviewComment('');

            }

          }}

          title=""

          maxWidth="max-w-lg"

        >

          <div className="space-y-4 text-xs font-sans">

            <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">

              <div

                className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${

                  reviewModalTask.approved

                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'

                    : 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'

                }`}

              >

                {reviewModalTask.approved ? (

                  <CheckCircle2 className="w-5 h-5" />

                ) : (

                  <RotateCcw className="w-5 h-5" />

                )}

              </div>

              <div>

                <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">

                  {reviewModalTask.targetStatus === 'testing'

                    ? 'Review Decision: Move to Testing (Ask Changes)'

                    : reviewModalTask.stage === 'testing'

                    ? reviewModalTask.approved

                      ? 'Testing Decision: Approve & Move to Review'

                      : 'Testing Decision: Request Changes (Return to In Progress)'

                    : reviewModalTask.approved

                    ? 'Review Decision: Approve & Move to Completed'

                    : 'Review Decision: Request Changes (Return to In Progress)'}

                </h3>

                <p className="text-[11px] text-slate-400 font-medium">

                  Task ID: <strong>{reviewModalTask.task.id || reviewModalTask.task.rawId}</strong> — {reviewModalTask.task.title}

                </p>

              </div>

            </div>



            <div className="space-y-1.5">

              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">

                Quick Preset Comments:

              </label>

              <div className="flex flex-wrap gap-2">

                {(reviewModalTask.targetStatus === 'testing'

                  ? ['Returned to Testing', 'Needs Additional Testing', 'Re-test Functionality', 'QA Validation Required']

                  : reviewModalTask.stage === 'testing'

                  ? [

                      reviewModalTask.approved ? 'Testing Passed Cleanly' : 'Request Changes',

                      reviewModalTask.approved ? 'Working Good' : 'Bug Found in Testing',

                      reviewModalTask.approved ? 'Testing Completed' : 'Fix UI Alignment & Margin',

                    ]

                  : [

                      reviewModalTask.approved ? 'Approved' : 'Request Changes',

                      reviewModalTask.approved ? 'Working Good' : 'Needs Refactoring',

                      reviewModalTask.approved ? 'Review Passed' : 'Fix Standards',

                    ]

                ).map((preset) => (

                  <button

                    key={preset}

                    type="button"

                    onClick={() => setReviewComment(preset)}

                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-950/40 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700"

                  >

                    + {preset}

                  </button>

                ))}

              </div>

            </div>



            <div className="space-y-1.5">

              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">

                <span>Enter {reviewModalTask.stage === 'testing' ? 'Testing' : 'Review'} Comment / Description:</span>

                <span className="text-[10px] text-slate-400 font-normal">Custom text</span>

              </label>

              <textarea

                autoFocus

                value={reviewComment}

                onChange={(e) => setReviewComment(e.target.value)}

                placeholder="Enter custom review comment (e.g. 'Request Changes', 'Working Good', defect notes...)"

                rows={4}

                className="w-full text-xs p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"

              />

            </div>



            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/50 flex items-center gap-2.5 text-[11px] text-indigo-900 dark:text-indigo-200 font-medium">

              <Send className="w-4 h-4 text-indigo-600 shrink-0" />

              <span>

                {reviewModalTask.targetStatus === 'done' || reviewModalTask.targetStatus === 'completed' ? (

                  <>

                    Mail will be sent to: <strong>Assigned Task Member, Admin, Project Lead & Project Manager</strong>

                  </>

                ) : reviewModalTask.targetStatus === 'testing' || reviewModalTask.targetStatus === 'qa' ? (

                  <>

                    Mail will be sent to assigned member & tester: <strong>{reviewModalTask.task.assignee || reviewModalTask.task.employee || 'Assigned Member'}</strong>

                    {reviewModalTask.task.testerName || reviewModalTask.task.tester_name || reviewModalTask.task.tester ? (

                      <> & <strong>{reviewModalTask.task.testerName || reviewModalTask.task.tester_name || reviewModalTask.task.tester}</strong></>

                    ) : null}

                  </>

                ) : (

                  <>

                    Mail will be sent to assigned member: <strong>{reviewModalTask.task.assignee || reviewModalTask.task.employee || 'Assigned Member'}</strong>

                  </>

                )}

              </span>

            </div>



            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">

              <button

                type="button"

                disabled={isSubmittingReview}

                onClick={() => {

                  setReviewModalTask(null);

                  setReviewComment('');

                }}

                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition-colors"

              >

                Cancel

              </button>

              <button

                type="button"

                disabled={isSubmittingReview}

                onClick={handleConfirmReviewSubmission}

                className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"

              >

                <Send className="w-3.5 h-3.5" />

                <span>{isSubmittingReview ? 'Submitting & Sending Mail...' : 'Submit & Send Mail'}</span>

              </button>

            </div>

          </div>

        </Modal>

      )}



      {/* Task Creation Modal */}

      <Modal

        isOpen={isCreateModalOpen}

        onClose={() => setIsCreateModalOpen(false)}

        title="Create New Task Ticket"

        maxWidth="max-w-2xl"

      >

        <TaskForm

          onSubmit={handleCreate}

          onCancel={() => setIsCreateModalOpen(false)}

        />

      </Modal>



      {/* Task Editing Modal */}

      <Modal

        isOpen={!!editingTask}

        onClose={() => setEditingTask(null)}

        title="Edit Task Ticket"

        maxWidth="max-w-2xl"

      >

        <TaskForm

          initialData={editingTask}

          onSubmit={handleUpdate}

          onCancel={() => setEditingTask(null)}

        />

      </Modal>



      {/* Task Details Modal */}

      <Modal

        isOpen={!!viewingTask}

        onClose={() => setViewingTask(null)}

        title="Task Ticket Details"

        maxWidth="max-w-2xl"

      >

        <TaskDetails

          task={viewingTask}

          allTasks={filteredTasks}

          projectsList={projectsList && projectsList.length > 0 ? projectsList : activeProjects}

          columns={boardColumns}

          onEdit={(t) => {
            if (!checkCanManageTask(t)) {
              alert('Access Restricted — Only Admins, Leads, and Managers can edit tasks.');
              return;
            }
            setViewingTask(null);
            setEditingTask(t);
          }}

          onClose={() => setViewingTask(null)}

          onUpdateTask={(updated) => {

            setViewingTask(updated);

          }}

          onStatusChange={(id, status) => {

            handleStatusChange(id, status);

            setViewingTask((prev) => ({ ...prev, status }));

          }}

          onViewProject={handleViewProject}

        />

      </Modal>



      {/* Project Details Modal */}

      <ProjectDetailsModal

        isOpen={!!viewingProject}

        onClose={() => setViewingProject(null)}

        project={viewingProject}

      />



      {/* Confirm Delete Dialog */}

      <ConfirmDialog

        isOpen={!!deletingId}

        onClose={() => setDeletingId(null)}

        onConfirm={handleDelete}

        title="Delete Task Ticket"

        message="Are you sure you want to permanently delete this task ticket?"

      />



      {/* Assign Tester / Reviewer Stage Modal */}

      {stageAssignModalConfig && (

        <AssignStageModal

          isOpen={Boolean(stageAssignModalConfig)}

          onClose={() => setStageAssignModalConfig(null)}

          task={stageAssignModalConfig.task}

          targetStage={stageAssignModalConfig.targetStage}

          employees={employeesList}

          onConfirm={handleConfirmStageAssign}

        />

      )}



      {/* Send Mail Modal */}

      <SendKanbanMailModal

        isOpen={Boolean(kanbanMailData)}

        onClose={() => setKanbanMailData(null)}

        task={kanbanMailData?.task}

        type={kanbanMailData?.type || 'assignment'}

        reviewerName={kanbanMailData?.reviewerName}

        reviewerEmail={kanbanMailData?.reviewerEmail}

        testerName={kanbanMailData?.testerName}

        testerEmail={kanbanMailData?.testerEmail}

        assigneeName={kanbanMailData?.assigneeName}

        assigneeEmail={kanbanMailData?.assigneeEmail}

        decisionType={kanbanMailData?.decisionType}

        reviewComment={kanbanMailData?.reviewComment}

        reviewerOrTesterName={kanbanMailData?.reviewerOrTesterName}

        reviewerOrTesterRole={kanbanMailData?.reviewerOrTesterRole}

        adminList={kanbanMailData?.adminList}

        leadObj={kanbanMailData?.leadObj}

        managerObj={kanbanMailData?.managerObj}

        teamMembersList={kanbanMailData?.teamMembersList}

      />



      {/* Add Custom Kanban Status Modal */}

      {isAddStatusModalOpen && canManageStatus && (

        <AddKanbanStatusModal

          isOpen={isAddStatusModalOpen}

          onClose={() => setIsAddStatusModalOpen(false)}

          existingColumns={boardColumns}

          onSave={handleAddBoardColumn}

        />

      )}

    </div>

  );

};



export default TaskBoard;


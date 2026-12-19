import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ArrowLeft, Loader2 } from '@/icons/pageIcons';
import TaskDetailsComponent from '../../components/tasks/TaskDetails';
import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { setTasks, updateTask, updateTaskStatus } from '../../store/slices/taskSlice';

export const TaskDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const tasks = useSelector((state) => state.tasks.tasks || []);
  const reduxProjects = useSelector((state) => state.projects.projects || []);
  const lastFetchedIdRef = React.useRef(null);
  const [taskData, setTaskData] = useState(() => location.state?.task || null);
  const [projectsList, setProjectsList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from);
    } else if (window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host)) {
      navigate(-1);
    } else {
      navigate('/tasks/board');
    }
  };

  // Fetch projects list (reusing Redux state when available)
  useEffect(() => {
    if (reduxProjects && reduxProjects.length > 0) {
      setProjectsList(reduxProjects);
      return;
    }
    projectService
      .getProjects()
      .then((data) => setProjectsList(data || []))
      .catch((err) => console.warn('Failed to load projects list:', err));
  }, [reduxProjects]);

  // Helper to match task in list
  const findMatchingTask = React.useCallback((list = [], targetId) => {
    if (!list || list.length === 0 || !targetId) return null;
    const cleanIdLower = String(targetId).trim().toLowerCase();

    // 1. Exact match on id, rawId, or task_id
    const exact = list.find((t) => {
      if (!t) return false;
      const tid = String(t.id || '').toLowerCase().trim();
      const rawId = String(t.rawId || '').toLowerCase().trim();
      const taskId = String(t.task_id || '').toLowerCase().trim();
      return tid === cleanIdLower || rawId === cleanIdLower || taskId === cleanIdLower;
    });
    if (exact) return exact;

    // 2. Exact match with project and task sequence (e.g. PRJ-001-TSK-01)
    const prjMatch = cleanIdLower.match(/^prj-(\d+)-tsk-(\d+)/i);
    if (prjMatch) {
      const prjNum = parseInt(prjMatch[1], 10);
      const tskNum = parseInt(prjMatch[2], 10);
      const byFormatted = list.find((t) => {
        const tTid = String(t.id || t.task_id || '').toLowerCase();
        const tMatch = tTid.match(/^prj-(\d+)-tsk-(\d+)/i);
        if (tMatch) {
          return parseInt(tMatch[1], 10) === prjNum && parseInt(tMatch[2], 10) === tskNum;
        }
        return false;
      });
      if (byFormatted) return byFormatted;
    }

    // 3. Fallback match by exact title
    return list.find((t) => String(t.title || t.task_title || '').toLowerCase().trim() === cleanIdLower) || null;
  }, []);

  // Fetch task on ID change without loop dependencies
  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      return;
    }

    // Check location state if passed from navigation
    if (location.state?.task && !taskData) {
      setTaskData(location.state.task);
      setIsLoading(false);
    }

    // Avoid duplicate fetching if same ID is already fetched
    if (lastFetchedIdRef.current === id && taskData) {
      return;
    }

    lastFetchedIdRef.current = id;
    const cleanIdLower = String(id).trim().toLowerCase();

    // Check store first for instantaneous UI render
    const matchInStore = findMatchingTask(tasks, id);
    if (matchInStore) {
      setTaskData(matchInStore);
      setIsLoading(false);
    }

    // Fetch latest task details with in-flight deduplication
    taskService
      .getTask(id)
      .then((res) => {
        if (res) {
          const resTid = String(res.id || res.task_id || '').toLowerCase();
          const resRawId = String(res.rawId || '').toLowerCase();
          const isDirectMatch = resTid === cleanIdLower || resRawId === cleanIdLower;
          const prjMatch = cleanIdLower.match(/^prj-(\d+)-tsk-(\d+)/i);
          const resMatch = resTid.match(/^prj-(\d+)-tsk-(\d+)/i);
          const isPrjMatch = prjMatch && resMatch && prjMatch[1] === resMatch[1] && prjMatch[2] === resMatch[2];

          if (isDirectMatch || isPrjMatch || !cleanIdLower.startsWith('prj-')) {
            setTaskData(res);
            dispatch(updateTask(res));
          }
        }
      })
      .catch((err) => console.warn('Failed to load specific task:', err))
      .finally(() => {
        setIsLoading(false);
      });
  }, [id, dispatch, findMatchingTask]);

  // Synchronize taskData if Redux tasks store is updated externally
  useEffect(() => {
    if (!id || !tasks || tasks.length === 0) return;
    const match = findMatchingTask(tasks, id);
    if (match) {
      setTaskData((prev) => {
        if (!prev) return match;
        const hasChanged =
          prev.status !== match.status ||
          prev.title !== match.title ||
          prev.progress !== match.progress ||
          prev.reviewerName !== match.reviewerName ||
          prev.testerName !== match.testerName ||
          prev.assignee !== match.assignee;
        return hasChanged ? { ...prev, ...match } : prev;
      });
    }
  }, [id, tasks, findMatchingTask]);

  const task = taskData || ((list) => {
    if (!list || list.length === 0) return null;
    const cleanIdLower = String(id || '').trim().toLowerCase();
    const exact = list.find((t) => {
      if (!t) return false;
      const tid = String(t.id || '').toLowerCase().trim();
      const rawId = String(t.rawId || '').toLowerCase().trim();
      const taskId = String(t.task_id || '').toLowerCase().trim();
      return tid === cleanIdLower || rawId === cleanIdLower || taskId === cleanIdLower;
    });
    if (exact) return exact;

    const prjMatch = cleanIdLower.match(/^prj-(\d+)-tsk-(\d+)/i);
    if (prjMatch) {
      const prjNum = parseInt(prjMatch[1], 10);
      const tskNum = parseInt(prjMatch[2], 10);
      return list.find((t) => {
        const tTid = String(t.id || t.task_id || '').toLowerCase();
        const tMatch = tTid.match(/^prj-(\d+)-tsk-(\d+)/i);
        return tMatch && parseInt(tMatch[1], 10) === prjNum && parseInt(tMatch[2], 10) === tskNum;
      }) || null;
    }
    return null;
  })(tasks);

  if (isLoading && !task) {
    return (
      <div className="p-12 text-center text-slate-500 space-y-4 flex flex-col items-center justify-center min-h-[350px]">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Loading task and project details...</p>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-8 text-center text-slate-500 space-y-4">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Task ticket specifications or task not found.</p>
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-primary-500" />
          <span>Back</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-5 animate-fade-in pb-12 px-4 sm:px-6 lg:px-8">
      {/* Top Header Navigation with Back Button */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 transition-all shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-primary-500" />
          <span>Back</span>
        </button>
      </div>

      <div className="w-full">
        <TaskDetailsComponent
          task={task}
          allTasks={tasks}
          projectsList={projectsList}
          onClose={handleBack}
          onUpdateTask={(updated) => {
            dispatch(updateTask(updated));
            setTaskData(updated);
          }}
          onStatusChange={async (taskId, status) => {
            const isToCompleted = String(status || '').toLowerCase() === 'done' || String(status || '').toLowerCase() === 'completed';
            if (isToCompleted) {
              dispatch(updateTask({
                id: taskId,
                status: 'done',
                task_status: 'Completed',
                progress: 100,
                task_progress: 100,
                efficiency_status: '100%',
                efficiencyStatus: '100%',
              }));
              setTaskData((prev) => (prev ? { ...prev, status: 'done', task_status: 'Completed', progress: 100, task_progress: 100, efficiency_status: '100%', efficiencyStatus: '100%' } : prev));
              try {
                localStorage.setItem(`task_progress_${taskId}`, '100');
              } catch {}
            } else {
              setTaskData((prev) => (prev ? { ...prev, status } : prev));
            }
            dispatch(updateTaskStatus({ id: taskId, status }));
            try {
              await taskService.updateTaskStatus(taskId, status, isToCompleted ? { efficiency_status: '100%', progress: 100 } : {});
            } catch (err) {
              console.error('Failed to update task status in backend:', err);
            }
          }}
          onViewProject={(t) => {
            const matchP = (projectsList || []).find((p) => {
              const pTitle = (p.title || p.name || '').toLowerCase().trim();
              const pId = String(p.id || p.rawId || '').toLowerCase().trim();
              const taskProj = (t.projectName || t.project_association || t.project || '').toLowerCase().trim();
              const taskProjId = String(t.projectId || t.project_id || '').toLowerCase().trim();
              return (pTitle && pTitle === taskProj) || (pId && pId === taskProjId) || (taskProj && (pTitle.includes(taskProj) || taskProj.includes(pTitle)));
            });
            const targetPId = matchP?.project_id || matchP?.rawId || matchP?.id || t.projectId || t.rawId;
            if (targetPId) {
              navigate(`/projects/${targetPId}`);
            } else {
              navigate('/projects');
            }
          }}
        />
      </div>
    </div>
  );
};

export default TaskDetailsPage;

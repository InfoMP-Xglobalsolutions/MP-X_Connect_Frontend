import React, { useState } from 'react';

import Avatar from '../common/Avatar';

import Badge from '../common/Badge';

import Modal from '../common/Modal';

import ConfirmDialog from '../common/ConfirmDialog';

import Button from '../common/Button';

import Input from '../common/Input';

import Select from '../common/Select';

import { Plus, Trash2, CheckSquare, Calculator, HelpCircle, Info, RefreshCw } from '@/icons/pageIcons';

import { useDispatch } from 'react-redux';

import { useAuth } from '../../hooks/useAuth';

import { addTask, updateTask, deleteTask as removeTaskFromStore, setTasks } from '../../store/slices/taskSlice';

import { taskService, toBackendStatus } from '../../services/taskService';

import { getKanbanTaskId, getTaskProgressPercentage, isDesignatedProjectLead, deduplicateTasks, isTaskDeleted } from '../../utils/helpers';

import SpinningProgressGauge from '../tasks/SpinningProgressGauge';



export { getTaskProgressPercentage };



export const isTaskMatchingMember = (task, memberName) => {

  if (!task || !memberName) return false;

  const taskAssignee = task.assignee || task.employee || task.assigned_employee || '';

  if (!taskAssignee) return false;



  const tStr = String(taskAssignee).toLowerCase().trim();

  const mStr = String(memberName).toLowerCase().trim();

  if (tStr === mStr) return true;



  const tClean = tStr.replace(/[^a-z0-9]/g, '');

  const mClean = mStr.replace(/[^a-z0-9]/g, '');

  if (!tClean || !mClean) return false;



  if (tClean === mClean) return true;

  if (tClean.includes(mClean) || mClean.includes(tClean)) return true;



  const tEmailPrefix = tStr.split('@')[0].replace(/[^a-z0-9]/g, '');

  const mEmailPrefix = mStr.split('@')[0].replace(/[^a-z0-9]/g, '');

  if (tEmailPrefix === mClean || mEmailPrefix === tClean || tEmailPrefix === mEmailPrefix) return true;

  if (tEmailPrefix.length >= 4 && mClean.length >= 4) {

    if (tEmailPrefix.includes(mClean) || mClean.includes(tEmailPrefix)) return true;

  }



  const ignored = new Set(['com', 'org', 'net', 'admin', 'user', 'emp', 'mp-xglobal', 'mp-xglo', 'solutions']);

  const getTokens = (str) => str.split('@')[0].split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !ignored.has(w));



  const tTokens = getTokens(tStr);

  const mTokens = getTokens(mStr);



  for (const tTok of tTokens) {

    for (const mTok of mTokens) {

      if (tTok === mTok) return true;

      if (tTok.length >= 4 && mTok.length >= 4) {

        if (tTok.includes(mTok) || mTok.includes(tTok)) return true;

        if (tTok.slice(0, 5) === mTok.slice(0, 5)) return true;

      }

    }

  }



  return false;

};

export const formatToISODate = (val) => {
  if (!val) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    const ddmmyyyy = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/);
    if (ddmmyyyy) {
      return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
    }
  }
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const ProjectTeam = ({

  project,

  team = [],

  lead,

  manager,

  reviewer,

  currentUser,

  projectTasks = [],

  projectId = '',

  projectTitle = '',

  projectDueDate = '',

  onAddMember,

  onRefreshTasks,

  showAssignButton = true,

  onMemberProgressUpdate,

  canEditProgress = true,

  isLeadOrAdmin = false,

}) => {

  const dispatch = useDispatch();

  const { user: authUser } = useAuth();

  const effectiveUser = currentUser || authUser;



  const [editingMember, setEditingMember] = useState(null);

  const [tempProgress, setTempProgress] = useState(0);

  const [isHelpCenterOpen, setIsHelpCenterOpen] = useState(false);



  // Modal state for updating individual task percentage

  const [taskProgressModal, setTaskProgressModal] = useState(null); // { task, member, progress }

  const [savingTaskProgress, setSavingTaskProgress] = useState(false);



  // Modal state for assigning task to a member
  const [taskModalMember, setTaskModalMember] = useState(null);
  const [creatingTask, setCreatingTask] = useState(false);
  const [deletingTask, setDeletingTask] = useState(null);

  const resolvedProjectDueDate = formatToISODate(
    projectDueDate || project?.dueDate || project?.due_date || project?.deadline || ''
  );

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: '',
    dueDate: resolvedProjectDueDate || '',
  });



  const userRole = (effectiveUser?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isManager = ['MANAGER', 'HR', 'HR_MANAGER', 'HR MANAGER', 'LEADERSHIP', 'EXECUTIVE', 'PROJECT_MANAGER', 'PROJECT MANAGER'].includes(userRole) || userRole.includes('MANAGER') || Boolean(effectiveUser?.is_manager || effectiveUser?.is_project_manager);
  const isLeadRole = ['LEAD', 'PROJECT_LEAD', 'PROJECT LEAD', 'TL', 'TEAM_LEAD', 'TEAM LEAD'].includes(userRole) || userRole.includes('LEAD') || Boolean(effectiveUser?.is_lead || effectiveUser?.is_project_lead);



  // Access for adding/assigning tasks: ONLY that specific project's lead, project manager, or admin!

  // If another TL or manager is assigned as a team member, they have permissions like a team member only.

  const isDesignatedLeadOrManager = isDesignatedProjectLead(

    project || {

      lead: lead || project?.lead || project?.project_lead,

      manager: manager || project?.manager || project?.project_manager || project?.projectManager,

    },

    effectiveUser

  );

  const canAssignTaskToMember = isAdmin || isDesignatedLeadOrManager;



  const isUserMatchingMember = (memberName, user) => {

    if (!memberName || !user) return false;



    const mStr = String(memberName).toLowerCase().trim();

    const mClean = mStr.replace(/[^a-z0-9]/g, '');

    if (!mClean) return false;



    const userStrings = [

      user.name,

      user.full_name,

      user.fullName,

      user.email,

      user.corporate_email,

      user.loginEmail,

      user.username,

      user.id,

      user.empId,

      user.employee_id,

    ]

      .filter(Boolean)

      .map((s) => String(s).toLowerCase().trim());



    if (userStrings.length === 0) return false;



    for (const uStr of userStrings) {

      const uClean = uStr.replace(/[^a-z0-9]/g, '');

      const emailPrefix = uStr.split('@')[0].replace(/[^a-z0-9]/g, '');



      if (mClean === uClean || mClean === emailPrefix) return true;

      if (mClean.length >= 4 && uClean.length >= 4) {

        if (mClean.includes(uClean) || uClean.includes(mClean)) return true;

      }

      if (emailPrefix.length >= 4 && mClean.length >= 4) {

        if (mClean.includes(emailPrefix) || emailPrefix.includes(mClean)) return true;

      }

    }



    const ignored = new Set(['com', 'org', 'net', 'admin', 'user', 'emp', 'mp-xglobal', 'mp-xglo', 'solutions']);

    const getTokens = (str) => {

      const main = str.split('@')[0];

      return main.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !ignored.has(w));

    };



    const mTokens = getTokens(mStr);

    const uTokens = userStrings.flatMap(getTokens);



    for (const mTok of mTokens) {

      for (const uTok of uTokens) {

        if (mTok === uTok) return true;

        if (mTok.length >= 5 && uTok.length >= 5) {

          if (mTok.includes(uTok) || uTok.includes(mTok)) return true;

          if (mTok.slice(0, 6) === uTok.slice(0, 6)) return true;

        }

      }

    }



    return false;
  };

  const leadName = lead || project?.lead || project?.project_lead || '';
  const isLeadByName = isUserMatchingMember(leadName, effectiveUser);



  const memberList = team

    .map((member) => {

      if (!member) return null;

      const mName = typeof member === 'string' ? member : member.name;

      if (!mName) return null;

      const cleanName = String(mName).trim();

      if (!cleanName || ['[]', '""', 'null', 'none', 'unassigned'].includes(cleanName.toLowerCase())) return null;

      return {

        name: cleanName,

        role: typeof member === 'object' ? member.role || member.department || 'Team Member' : 'Team Member',

        progress: typeof member === 'object' && member.progress !== undefined ? Number(member.progress) : 0,

      };

    })

    .filter(Boolean);



  const handleStartEdit = (member) => {

    setEditingMember(member.name);

    setTempProgress(member.progress);

  };



  const handleSaveMemberProgress = async (memberName) => {

    if (onMemberProgressUpdate) {

      await onMemberProgressUpdate(memberName, tempProgress);

    }

    setEditingMember(null);

  };



  const handleOpenAssignTaskModal = (memberName) => {
    setTaskModalMember(memberName);
    setTaskForm({
      title: '',
      description: '',
      priority: '',
      dueDate: resolvedProjectDueDate || '',
    });
  };

  const handleCreateTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskModalMember || !taskForm.title.trim()) return;

    const finalDueDate = taskForm.dueDate || resolvedProjectDueDate || '';
    if (resolvedProjectDueDate && finalDueDate && finalDueDate > resolvedProjectDueDate) {
      alert(`Due date cannot exceed the project due date (${resolvedProjectDueDate}). Only dates up to the project due date can be selected.`);
      return;
    }

    setCreatingTask(true);
    try {
      const created = await taskService.createTask({
        title: taskForm.title.trim(),
        description: taskForm.description ? taskForm.description.trim() : '',
        assignee: taskModalMember,
        projectName: projectTitle || '',
        project_association: projectTitle || '',
        projectId: projectId || '',
        project_id: projectId || '',
        priority: taskForm.priority || 'medium',
        dueDate: finalDueDate,

        status: 'todo',
        task_status: 'To Do / Backlog',
        isSprintTask: false,
        is_sprint_task: false,
        taskType: 'Project',
        task_type: 'Project',
        sprint: null,
        sprint_duration: null,

        progress: 0,

        task_progress: 0,

        efficiency_status: '0%',

        efficiencyStatus: '0%',
        creator_name: effectiveUser?.name || effectiveUser?.full_name || effectiveUser?.username || '',
        creator_role: effectiveUser?.role || '',
      });



      if (created) {
        try {
          const deletedStr = localStorage.getItem('mpx_deleted_task_ids');
          if (deletedStr) {
            const deletedList = JSON.parse(deletedStr);
            const toRemove = [created.id, created.task_id, created.rawId].filter(Boolean).map(String);
            const cleaned = deletedList.filter((d) => !toRemove.includes(String(d)));
            localStorage.setItem('mpx_deleted_task_ids', JSON.stringify(cleaned));
          }
        } catch { }

        dispatch(addTask(created));

        window.dispatchEvent(new CustomEvent('mpx_tasks_updated', { detail: created }));

        try {

          localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));

          const digits = String(projectId || '').replace(/[^0-9]/g, '');

          const key = digits ? `mpx_project_tasks_prj_${digits}` : `mpx_project_tasks_${String(projectId || '').toLowerCase()}`;

          const stored = localStorage.getItem(key);

          const existing = stored ? JSON.parse(stored) : [];

          localStorage.setItem(key, JSON.stringify([created, ...existing.filter(t => (t.id || t.task_id) !== (created.id || created.task_id))]));

        } catch { }

      }



      if (onRefreshTasks) {
        await onRefreshTasks(created);
      }



      setTaskModalMember(null);

    } catch (err) {

      console.error('Failed to create task:', err);

      alert(err.message || 'Failed to assign task');

    } finally {

      setCreatingTask(false);

    }

  };



  const handleDeleteTask = (taskItem) => {

    setDeletingTask(taskItem);

  };



  const handleConfirmDeleteTask = async () => {

    if (!deletingTask) return;

    const taskId = deletingTask.id || deletingTask.task_id || deletingTask.rawId;

    if (!taskId) return;



    try {

      try {

        const deletedStr = localStorage.getItem('mpx_deleted_task_ids');

        const deletedList = deletedStr ? JSON.parse(deletedStr) : [];

        const toAdd = [taskId, deletingTask.id, deletingTask.task_id, deletingTask.rawId].filter(Boolean).map(String);
        let changed = false;
        for (const tid of toAdd) {
          if (!deletedList.includes(tid)) {
            deletedList.push(tid);
            changed = true;
          }
        }
        if (changed) {
          localStorage.setItem('mpx_deleted_task_ids', JSON.stringify(deletedList));
        }

      } catch { }



      try {

        const digits = String(projectId || '').replace(/[^0-9]/g, '');

        const key = digits ? `mpx_project_tasks_prj_${digits}` : `mpx_project_tasks_${String(projectId || '').toLowerCase()}`;

        const stored = localStorage.getItem(key);

        if (stored) {

          const existing = JSON.parse(stored);

          const updated = existing.filter(t => String(t.id || t.task_id || t.rawId) !== String(taskId));

          localStorage.setItem(key, JSON.stringify(updated));

        }

      } catch { }



      // 1. Immediately remove from Redux task store
      dispatch(removeTaskFromStore({
        id: taskId,
        rawId: deletingTask.rawId,
        task_id: deletingTask.task_id,
        title: deletingTask.title,
        projectName: projectTitle,
      }));

      // 2. Call taskService deletion
      await taskService.deleteTask(taskId, deletingTask);

      try {
        const freshTasks = await taskService.getTasks();
        if (freshTasks) {
          dispatch(setTasks(freshTasks));
        }
      } catch (e) { }

      window.dispatchEvent(new CustomEvent('mpx_tasks_updated', { detail: { deletedId: taskId, task: deletingTask } }));
      try { localStorage.setItem('mpx_tasks_last_updated', String(Date.now())); } catch { }

      if (onRefreshTasks) {

        await onRefreshTasks();

      }

    } catch (err) {

      console.error('Failed to delete task:', err);

    } finally {

      setDeletingTask(null);

    }

  };



  const handleOpenTaskProgressModal = (taskItem, memberObj) => {

    const isCompleted = ['done', 'completed', 'delivered', 'closed'].includes(String(taskItem?.status || taskItem?.task_status || '').toLowerCase().trim());
    const currentProg = isCompleted ? 100 : getTaskProgressPercentage(taskItem);

    setTaskProgressModal({

      task: taskItem,

      member: memberObj,

      progress: currentProg,

    });

  };



  const handleSaveTaskProgress = async () => {

    if (!taskProgressModal) return;

    const { task: targetTask, member: targetMember, progress: newProgress } = taskProgressModal;

    const taskAssignee = targetTask?.assignee || targetTask?.employee || targetTask?.assigned_employee || targetMember?.name || '';
    const taskAssigneeId = targetTask?.assigneeId || targetTask?.assignee_id || targetTask?.assignedToId || targetMember?.id || targetMember?.empId || '';

    const isTaskAssignedPerson = Boolean(
      isUserMatchingMember(taskAssignee, effectiveUser) ||
      (taskAssigneeId && effectiveUser && (
        String(effectiveUser.id) === String(taskAssigneeId) ||
        String(effectiveUser.empId) === String(taskAssigneeId) ||
        String(effectiveUser.employee_id) === String(taskAssigneeId)
      ))
    );

    const canEditThisTask = Boolean(isTaskAssignedPerson);

    if (!canEditThisTask) {
      alert(`Permission Denied: Only the task assigned person (${taskAssignee || 'Assignee'}) can update the progress percentage.`);
      return;
    }



    setSavingTaskProgress(true);



    try {

      const taskId = targetTask.id || targetTask.task_id || targetTask.rawId;



      let newStatus = targetTask.status || 'todo';

      if (newProgress === 100) {

        newStatus = 'done';

      } else if (newProgress === 0) {

        newStatus = 'todo';

      } else if (newProgress >= 90) {

        newStatus = targetTask.status === 'review' ? 'review' : 'testing';

      } else if (newProgress > 0) {

        newStatus = 'in_progress';

      }



      const keysToSave = [taskId, targetTask.id, targetTask.task_id, targetTask.rawId].filter(Boolean);

      for (const k of keysToSave) {

        try {

          localStorage.setItem(`task_progress_${k}`, String(newProgress));

        } catch { }

      }



      const updatedTaskData = {

        ...targetTask,

        progress: newProgress,

        task_progress: newProgress,

        efficiency_status: `${newProgress}%`,

        status: newStatus,

        task_status: toBackendStatus(newStatus),

      };



      let updatedTaskObj;

      if (taskId) {

        try {

          updatedTaskObj = await taskService.updateTask(taskId, updatedTaskData);

        } catch (err) {

          console.warn('Backend updateTask failed, using local update:', err.message);

          updatedTaskObj = updatedTaskData;

        }

      } else {

        updatedTaskObj = updatedTaskData;

      }



      dispatch(updateTask({

        ...updatedTaskObj,

        id: taskId,

        rawId: targetTask.rawId || taskId,

        progress: newProgress,

        task_progress: newProgress,

        efficiency_status: `${newProgress}%`,

        status: newStatus,

      }));



      // Calculate member's overall progress strictly from assigned tasks

      const memberTasks = (projectTasks || []).filter((tsk) => isTaskMatchingMember(tsk, targetMember.name));



      const updatedMemberTasks = memberTasks.map((t) => {

        const tId = String(t.id || t.task_id || t.rawId);

        const sId = String(taskId);

        if (tId === sId) {

          return { ...t, progress: newProgress, status: newStatus };

        }

        return t;

      });



      const taskAlreadyIncluded = updatedMemberTasks.some(

        (t) => String(t.id || t.task_id || t.rawId) === String(taskId)

      );

      if (!taskAlreadyIncluded) {

        updatedMemberTasks.push({ ...targetTask, progress: newProgress, status: newStatus });

      }



      const totalSum = updatedMemberTasks.reduce((acc, t) => {

        return acc + getTaskProgressPercentage(t);

      }, 0);



      const memberOverallPercentage = updatedMemberTasks.length > 0

        ? Math.round(totalSum / updatedMemberTasks.length)

        : newProgress;



      const finalUpdatedTask = {
        ...targetTask,
        ...updatedTaskObj,
        id: taskId,
        task_id: taskId,
        rawId: targetTask.rawId || taskId,
        progress: newProgress,
        task_progress: newProgress,
        efficiency_status: `${newProgress}%`,
        efficiencyStatus: `${newProgress}%`,
        status: newStatus,
        task_status: toBackendStatus(newStatus),
      };

      // Sync progress & status into local project storage caches immediately
      try {
        const pDigits = String(projectId || '').replace(/[^0-9]/g, '');
        const targetKeys = [
          pDigits ? `mpx_project_tasks_prj_${pDigits}` : null,
          projectId ? `mpx_project_tasks_${String(projectId).toLowerCase()}` : null,
        ].filter(Boolean);

        for (let i = 0; i < localStorage.length; i++) {
          const lk = localStorage.key(i);
          if (lk && /^mpx_project_tasks_/i.test(lk)) {
            if (!targetKeys.includes(lk)) targetKeys.push(lk);
          }
        }

        for (const tk of targetKeys) {
          const stored = localStorage.getItem(tk);
          if (stored) {
            const list = JSON.parse(stored);
            if (Array.isArray(list)) {
              let modified = false;
              const newList = list.map((t) => {
                if (String(t.id || t.task_id || t.rawId) === String(taskId)) {
                  modified = true;
                  return { ...t, ...finalUpdatedTask };
                }
                return t;
              });
              if (modified) {
                localStorage.setItem(tk, JSON.stringify(newList));
              }
            }
          }
        }
      } catch {}

      try {
        window.dispatchEvent(new CustomEvent('mpx_tasks_updated', { detail: finalUpdatedTask }));
        localStorage.setItem('mpx_tasks_last_updated', String(Date.now()));
      } catch {}

      if (onMemberProgressUpdate) {
        await onMemberProgressUpdate(targetMember.name, memberOverallPercentage);
      }

      if (onRefreshTasks) {
        await onRefreshTasks(finalUpdatedTask);
      }

      setTaskProgressModal(null);

    } catch (err) {

      console.error('Failed to update task progress:', err);

      alert(err.message || 'Failed to update task progress');

    } finally {

      setSavingTaskProgress(false);

    }

  };



  return (

    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm space-y-4">

      <div className="flex items-center justify-between gap-2 flex-wrap">

        <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">Assigned Team Members</h3>

        <div className="flex items-center gap-2">

          <button

            type="button"

            onClick={() => setIsHelpCenterOpen(true)}

            className="p-1 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900/80 border border-sky-200/80 dark:border-sky-800/80 transition-all shadow-2xs hover:scale-105"

            title="Help Center - Progress Percentage Calculation"

          >

            <HelpCircle className="w-3.5 h-3.5" />

          </button>

        </div>

      </div>



      <div className="space-y-3">

        {memberList.length === 0 ? (

          <p className="text-xs text-slate-400">No team members assigned.</p>

        ) : (

          memberList.map((member, idx) => {

            const matchesUser = isUserMatchingMember(member.name, effectiveUser);

            const canEditThisMember = Boolean(matchesUser);

            const isEditing = editingMember === member.name;



            const rawMemberTasks = deduplicateTasks(
              (projectTasks || []).filter((tsk) => !isTaskDeleted(tsk.id || tsk.task_id || tsk.rawId) && isTaskMatchingMember(tsk, member.name))
            );



            const savedProgress = Number(member.progress || 0);

            const taskProgressSum = rawMemberTasks.reduce((acc, t) => {

              return acc + getTaskProgressPercentage(t);

            }, 0);



            const calculatedFromTasks = rawMemberTasks.length > 0 ? Math.round(taskProgressSum / rawMemberTasks.length) : 0;

            // When member has assigned tasks, member progress is strictly calculated from the tasks.

            // When no tasks are assigned yet, fallback to savedProgress.

            const memberProgressPercent = rawMemberTasks.length > 0 ? calculatedFromTasks : savedProgress;



            const memberTasks = rawMemberTasks;



            return (

              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2.5">

                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-3 min-w-0">

                    <Avatar name={member.name} size="sm" />

                    <div className="min-w-0">

                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{member.name}</p>



                    </div>

                  </div>

                  <div className="flex items-center gap-2">

                    <button
                      type="button"
                      disabled={!canEditThisMember || rawMemberTasks.length === 0}
                      onClick={() => {
                        if (!canEditThisMember || rawMemberTasks.length === 0) return;
                        const target = rawMemberTasks.find(t => !['done', 'completed'].includes(String(t.status || t.task_status || '').toLowerCase().trim())) || rawMemberTasks[0];
                        if (target) handleOpenTaskProgressModal(target, member);
                      }}
                      title={canEditThisMember && rawMemberTasks.length > 0 ? `Click to update task progress for ${member.name}` : undefined}
                      className={`text-xs font-bold transition-colors ${
                        canEditThisMember && rawMemberTasks.length > 0 ? 'cursor-pointer hover:underline' : 'cursor-default'
                      } text-slate-500 dark:text-slate-400`}
                    >
                      {memberProgressPercent}%
                    </button>

                    {/* Plus Icon to Assign Task (Admins / Leads / Managers only) */}

                    {canAssignTaskToMember && (

                      <button

                        type="button"

                        onClick={() => handleOpenAssignTaskModal(member.name)}

                        className="p-1 rounded-lg bg-primary-500/10 hover:bg-primary-500/20 text-primary-600 dark:text-cyan-400 transition-colors flex items-center gap-1 text-[11px] font-bold"

                        title={`Assign task to ${member.name}`}

                      >

                        <Plus className="w-3.5 h-3.5" />

                      </button>

                    )}

                  </div>

                </div>

                {/* Individual Progress Input Form */}

                {isEditing && (

                  <div className="pt-2 space-y-2 border-t border-slate-200 dark:border-slate-700">

                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">

                      <span>Set individual progress:</span>

                      <span className="font-extrabold text-sky-600">{tempProgress}%</span>

                    </div>

                    <input

                      type="range"

                      min="0"

                      max="100"

                      value={tempProgress}

                      onChange={(e) => setTempProgress(Number(e.target.value))}

                      className="w-full accent-sky-500"

                    />

                    <div className="flex justify-end gap-2">

                      <button

                        type="button"

                        onClick={() => setEditingMember(null)}

                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-700"

                      >

                        Cancel

                      </button>

                      <button

                        type="button"

                        onClick={() => handleSaveMemberProgress(member.name)}

                        className="px-3 py-1 rounded-lg bg-primary-600 text-white text-[11px] font-bold hover:bg-primary-500 transition-colors"

                      >

                        Save Progress

                      </button>

                    </div>

                  </div>

                )}



                {/* Tasks for Member */}

                <div className="pt-1 space-y-1.5">

                  {memberTasks.length === 0 ? (

                    <p className="text-[10px] text-slate-400 italic">No specific tasks assigned yet in this project.</p>

                  ) : (

                    <div className="space-y-1.5 pt-1">

                      {memberTasks.map((t) => {
                        const isTaskCompleted = ['done', 'completed', 'delivered', 'closed'].includes(
                          String(t.status || t.task_status || '').toLowerCase().trim()
                        );
                        const tProgress = isTaskCompleted ? 100 : getTaskProgressPercentage(t);

                        return (

                          <div

                            key={t.id || t.task_id}

                            className="group flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 hover:bg-sky-50/20 dark:hover:bg-sky-950/20 transition-all text-[11px] shadow-2xs"

                          >

                            {/* ONLY Task Name is shown initially, clicking opens the percentage updating modal */}

                            <button

                              type="button"

                              onClick={() => handleOpenTaskProgressModal(t, member)}

                              className="min-w-0 flex-1 text-left flex items-center gap-2 cursor-pointer group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors"

                              title="Click to update task completion percentage"

                            >



                              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">

                                {t.title}
                              </span>
                              {tProgress === 100 && (
                                <span className="text-[10px] font-bold shrink-0 text-slate-500 dark:text-slate-400">
                                  100%
                                </span>
                              )}

                            </button>



                            {/* Trash Icon for Deleting Task (Admins / Leads / Managers) */}

                            {canAssignTaskToMember && (

                              <button

                                type="button"

                                onClick={(e) => {

                                  e.stopPropagation();

                                  handleDeleteTask(t);

                                }}

                                className="p-1 rounded-md text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"

                                title="Delete Task (Removes from Kanban Board)"

                              >

                                <Trash2 className="w-3.5 h-3.5" />

                              </button>

                            )}

                          </div>

                        );

                      })}

                    </div>

                  )}

                </div>

              </div>

            );

          })

        )}

      </div>



      {/* Modal for Assigning Task to Member */}

      {taskModalMember && (

        <Modal

          isOpen={!!taskModalMember}

          onClose={() => setTaskModalMember(null)}

          title={`Assign Task to ${taskModalMember}`}

        >

          <form onSubmit={handleCreateTaskSubmit} className="space-y-4">
            <Input
              id="member-task-title"
              label="Task Title"
              placeholder="e.g. Develop login API / UI component"
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              required
            />

            <Input

              id="member-task-desc"

              label="Task Description"

              placeholder="Task instructions and requirements..."

              value={taskForm.description}

              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}

            />



            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

              <Select

                id="member-task-priority"

                placeholder="Select Priority"

                label="Priority"

                value={taskForm.priority}

                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}

                options={[

                  { value: 'low', label: 'Low' },

                  { value: 'medium', label: 'Medium' },

                  { value: 'high', label: 'High' },

                ]}

              />



              <Input
                id="member-task-duedate"
                label="Due Date"
                type="date"
                value={taskForm.dueDate || resolvedProjectDueDate || ''}
                max={resolvedProjectDueDate || undefined}
                onChange={(e) => {
                  const val = e.target.value;
                  if (resolvedProjectDueDate && val && val > resolvedProjectDueDate) {
                    setTaskForm({ ...taskForm, dueDate: resolvedProjectDueDate });
                  } else {
                    setTaskForm({ ...taskForm, dueDate: val });
                  }
                }}
              />

            </div>



            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">

              <Button variant="outline" type="button" onClick={() => setTaskModalMember(null)} disabled={creatingTask}>

                Cancel

              </Button>

              <Button type="submit" loading={creatingTask} icon={Plus} className="bg-blue-600 hover:bg-blue-700 text-white font-bold">

                Create & Assign Task

              </Button>

            </div>

          </form>

        </Modal>

      )}



      {/* Modal for Updating Individual Task Progress Percentage */}

      {taskProgressModal && (() => {

        const modalTask = taskProgressModal.task || {};

        const modalMember = taskProgressModal.member || {};

        const taskAssignee = modalTask?.assignee || modalTask?.employee || modalTask?.assigned_employee || modalTask?.assignee_name || modalTask?.assigned_to || modalMember?.name || '';

        const taskAssigneeId = modalTask?.assigneeId || modalTask?.assignee_id || modalTask?.assignedToId || modalMember?.id || modalMember?.empId || '';

        const isTaskAssignedPerson = Boolean(
          isUserMatchingMember(taskAssignee, effectiveUser) ||
          (taskAssigneeId && effectiveUser && (String(effectiveUser.id) === String(taskAssigneeId) || String(effectiveUser.empId) === String(taskAssigneeId) || String(effectiveUser.employee_id) === String(taskAssigneeId)))
        );

        const canEditThisTask = Boolean(isTaskAssignedPerson);

        const isCompletedStage = ['done', 'completed', 'delivered'].includes(String(modalTask?.status || modalTask?.task_status || '').toLowerCase().trim());

        const taskTitle = modalTask.title || modalTask.task_title || 'Task';

        return (
          <Modal
            isOpen={Boolean(taskProgressModal)}
            onClose={() => setTaskProgressModal(null)}
            title={canEditThisTask ? 'Update Task Progress' : 'Task Progress Details'}
            subtitle={canEditThisTask ? `Set completion percentage for "${taskTitle}"` : undefined}
          >
            <div className="space-y-5">
              {/* Task Info Card */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                  {taskTitle}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1.5 border-t border-slate-200 dark:border-slate-700">
                  <span>Assigned to: <strong className="text-slate-800 dark:text-slate-200">{taskAssignee}</strong></span>
                  <span className="font-mono text-[10px] bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300">
                    {getKanbanTaskId(modalTask, projectTasks) || modalTask.id || modalTask.task_id}
                  </span>
                </div>
              </div>

              {isCompletedStage && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>This task has reached <strong>Completed</strong> status (100%).</span>
                </div>
              )}

              {/* Live Spinning Circular Gauge */}
              <div className="flex items-center justify-center py-1">
                <SpinningProgressGauge value={taskProgressModal.progress} label="COMPLETED" size="md" />
              </div>

              {/* Progress Value Header */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Task Completion Percentage
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={taskProgressModal.progress}
                    disabled={!canEditThisTask}
                    onChange={(e) => {
                      if (!canEditThisTask) return;
                      const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                      setTaskProgressModal((prev) => ({ ...prev, progress: val }));
                    }}
                    className={`w-16 px-2 py-1 text-center font-extrabold text-sm rounded-lg border ${!canEditThisTask
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700 cursor-not-allowed opacity-80'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500'
                      }`}
                  />
                  <span className="font-extrabold text-sky-600 dark:text-sky-400 text-sm">%</span>
                </div>
              </div>

              {/* Quick Preset Selector Buttons */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  Quick Presets
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: '0%', val: 0 },
                    { label: '25%', val: 25 },
                    { label: '50%', val: 50 },
                    { label: '75%', val: 75 },
                    { label: '100%', val: 100 },
                  ].map((preset) => {
                    const isSelected = taskProgressModal.progress === preset.val;
                    return (
                      <button
                        key={preset.val}
                        type="button"
                        disabled={!canEditThisTask}
                        onClick={() => {
                          if (!canEditThisTask) return;
                          setTaskProgressModal((prev) => ({ ...prev, progress: preset.val }));
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border ${!canEditThisTask
                            ? isSelected
                              ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600 cursor-not-allowed opacity-75'
                              : 'bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700/60 cursor-not-allowed opacity-60'
                            : isSelected
                              ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-sky-950/40'
                          }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Status Indicator */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Kanban Board Status:</span>
                <span className="font-bold px-2 py-0.5 rounded-md text-[11px] uppercase bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                  {taskProgressModal.progress === 100
                    ? 'Completed'
                    : taskProgressModal.progress >= 90
                      ? 'Testing / QA'
                      : taskProgressModal.progress > 0
                        ? 'In Progress'
                        : 'To Do / Backlog'}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                {canEditThisTask ? (
                  <>
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setTaskProgressModal(null)}
                      disabled={savingTaskProgress}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSaveTaskProgress}
                      loading={savingTaskProgress}
                      className="bg-sky-600 hover:bg-sky-700 text-white font-bold"
                    >
                      Save Percentage
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => setTaskProgressModal(null)}
                  >
                    Close
                  </Button>
                )}
              </div>
            </div>
          </Modal>
        );

      })()}



      {/* Help Center: Progress Percentage Calculation Modal */}

      {isHelpCenterOpen && (

        <Modal

          isOpen={isHelpCenterOpen}

          onClose={() => setIsHelpCenterOpen(false)}

          title="Help Center — Progress Percentage Calculation"

          subtitle="Guide to Team & Overall Project Progress Calculation Rules"

          maxWidth="max-w-2xl"

        >

          <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300">

            {/* 1. Overview Banner */}

            <div className="p-3.5 rounded-xl bg-gradient-to-r from-sky-50 via-sky-50/60 to-indigo-50/70 dark:from-sky-950/40 dark:via-sky-950/30 dark:to-indigo-950/30 border border-sky-200 dark:border-sky-800/60 space-y-2.5">

              <div className="flex items-center gap-2.5">

                <div className="w-8 h-8 rounded-lg bg-sky-600 dark:bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm">

                  <Calculator className="w-4 h-4" />

                </div>

                <div>

                  <h4 className="font-medium text-sky-950 dark:text-sky-100 text-xs">

                    Standard 2-Tier Progress Calculation

                  </h4>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300">

                    Project completion is calculated automatically in two straightforward tiers:

                  </p>

                </div>

              </div>



              {/* Visual Flow diagram */}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-medium text-[11px]">

                <div className="p-2 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-sky-100 dark:border-sky-900/60 flex items-center gap-2 shadow-2xs">

                  <CheckSquare className="w-4 h-4 text-sky-500 shrink-0" />

                  <div className="min-w-0">

                    <p className="font-bold text-slate-800 dark:text-slate-200 text-[10px] uppercase tracking-wide">Input</p>

                    <p className="text-slate-600 dark:text-slate-400 text-[10.5px] truncate">Assigned Tasks (0–100%)</p>

                  </div>

                </div>

                <div className="p-2 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-sky-100 dark:border-sky-900/60 flex items-center gap-2 shadow-2xs">

                  <span className="w-4 h-4 rounded-full bg-sky-600 text-white flex items-center justify-center text-[9px] font-bold shrink-0">1</span>

                  <div className="min-w-0">

                    <p className="font-bold text-sky-700 dark:text-sky-300 text-[10px] uppercase tracking-wide">Tier 1</p>

                    <p className="text-slate-600 dark:text-slate-400 text-[10.5px] truncate">Member Progress (Average)</p>

                  </div>

                </div>

                <div className="p-2 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-indigo-100 dark:border-indigo-900/60 flex items-center gap-2 shadow-2xs">

                  <span className="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[9px] font-bold shrink-0">2</span>

                  <div className="min-w-0">

                    <p className="font-bold text-indigo-700 dark:text-indigo-300 text-[10px] uppercase tracking-wide">Tier 2</p>

                    <p className="text-slate-600 dark:text-slate-400 text-[10.5px] truncate">Project Progress (Average)</p>

                  </div>

                </div>

              </div>

            </div>



            {/* 2. Step 1: Member Progress */}

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-2.5">

              <div className="flex items-center justify-between">

                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-2">

                  <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px] font-extrabold shadow-2xs">1</span>

                  Step 1: Individual Team Member Progress Calculation

                </span>

                <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/80 px-2 py-0.5 rounded border border-sky-200/60 dark:border-sky-800/60">

                  Per Employee

                </span>

              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">

                Each assigned team member's overall progress is automatically calculated as the <strong>equal average</strong> of all tasks assigned to them:

              </p>



              {/* Formula */}

              <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-200/70 dark:border-sky-900 font-mono text-[11px] text-center font-bold text-sky-600 dark:text-sky-400 shadow-2xs">

                Member Progress (%) = (Sum of Task Progress Percentages) ÷ (Total Assigned Tasks)

              </div>



              {/* Concrete Example */}

              <div className="p-2.5 rounded-lg bg-sky-50/50 dark:bg-sky-950/20 border border-dashed border-sky-200 dark:border-sky-900/60 space-y-1.5 text-[11px]">

                <span className="font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1 text-[10px] uppercase tracking-wide">

                  <Info className="w-3 h-3 text-sky-600 dark:text-sky-400" />

                  Quick Example

                </span>

                <div className="text-slate-600 dark:text-slate-300 space-y-1">

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">

                    <span>If <strong>John</strong> is assigned 2 tasks:</span>

                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-medium">Task 1: 100% (Done)</span>

                    <span>+</span>

                    <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 font-medium">Task 2: 50% (In Progress)</span>

                  </div>

                  <div className="pt-0.5 flex flex-wrap items-center gap-2">

                    <span className="text-slate-500">Calculation:</span>

                    <span className="font-mono text-slate-700 dark:text-slate-200 font-medium">(100% + 50%) ÷ 2 = 150 ÷ 2 =</span>

                    <span className="font-bold text-sky-600 dark:text-sky-400 bg-sky-100/70 dark:bg-sky-950 px-1.5 py-0.5 rounded">75% Member Progress</span>

                  </div>

                </div>

              </div>

            </div>



            {/* 3. Step 2: Project Progress */}

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-2.5">

              <div className="flex items-center justify-between">

                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-2">

                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-extrabold shadow-2xs">2</span>

                  Step 2: Overall Project Progress Calculation

                </span>

                <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-200/60 dark:border-indigo-800/60">

                  Project Level

                </span>

              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">

                The overall project progress is automatically evaluated as the <strong>equal average</strong> across all assigned team members:

              </p>



              {/* Formula */}

              <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200/70 dark:border-indigo-900 font-mono text-[11px] text-center font-bold text-indigo-600 dark:text-indigo-400 shadow-2xs">

                Project Progress (%) = (Sum of All Team Members' Progress) ÷ (Total Team Members)

              </div>



              {/* Concrete Example */}

              <div className="p-2.5 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-dashed border-indigo-200 dark:border-indigo-900/60 space-y-1.5 text-[11px]">

                <span className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1 text-[10px] uppercase tracking-wide">

                  <Info className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />

                  Quick Example

                </span>

                <div className="text-slate-600 dark:text-slate-300 space-y-1">

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">

                    <span>If a project team has 3 members:</span>

                    <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 font-medium">Alex: 75%</span>

                    <span>+</span>

                    <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 font-medium">Sarah: 85%</span>

                    <span>+</span>

                    <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 font-medium">David: 50%</span>

                  </div>

                  <div className="pt-0.5 flex flex-wrap items-center gap-2">

                    <span className="text-slate-500">Calculation:</span>

                    <span className="font-mono text-slate-700 dark:text-slate-200 font-medium">(75% + 85% + 50%) ÷ 3 = 210 ÷ 3 =</span>

                    <span className="font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100/70 dark:bg-indigo-950 px-1.5 py-0.5 rounded">70% Total Project Completion</span>

                  </div>

                </div>

              </div>

            </div>



            {/* 4. Task Status & Real-Time Sync Guide */}

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-2">

              <span className="font-bold text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1.5">

                <RefreshCw className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />

                Key Rules & Real-Time Synchronization

              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">

                <div className="flex items-start gap-2">

                  <span className="text-emerald-500 font-bold shrink-0">✓</span>

                  <span><strong>Automatic Cascade:</strong> Updating a task's progress immediately recalculates the assigned member's progress and the overall project progress.</span>

                </div>

                <div className="flex items-start gap-2">

                  <span className="text-emerald-500 font-bold shrink-0">✓</span>

                  <span><strong>Equal Weight:</strong> Every task assigned to a member has equal weight in that member's progress; all team members contribute equally to the project.</span>

                </div>

                <div className="flex items-start gap-2">

                  <span className="text-emerald-500 font-bold shrink-0">✓</span>

                  <span><strong>Status Mapping:</strong> 0% = To Do, 1%–89% = In Progress, 90%–99% = In Review / Testing, 100% = Done.</span>

                </div>

                <div className="flex items-start gap-2">

                  <span className="text-emerald-500 font-bold shrink-0">✓</span>

                  <span><strong>Unassigned / Zero Tasks:</strong> If a team member has no assigned tasks yet, their baseline progress starts at 0% until tasks are added.</span>

                </div>

              </div>

            </div>



            {/* Modal Actions */}

            <div className="flex justify-end pt-1">

              <Button variant="secondary" size="sm" onClick={() => setIsHelpCenterOpen(false)}>

                Close

              </Button>

            </div>

          </div>

        </Modal>

      )}



      {/* Confirm Delete Task */}

      <ConfirmDialog

        isOpen={!!deletingTask}

        onClose={() => setDeletingTask(null)}

        onConfirm={handleConfirmDeleteTask}

        title="Delete Task"

        message={`Are you sure you want to delete task "${deletingTask?.title || deletingTask?.name || ''}"? This action cannot be reverted.`}

        confirmText="Yes, Delete"

        variant="danger"

      />

    </div>

  );

};



export default ProjectTeam;


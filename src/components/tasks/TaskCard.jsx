import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Calendar,
  MessageSquare,
  Paperclip,
  Clock,
  MoreVertical,
  Edit2,
  Trash2,
  Eye,
  ShieldCheck,
  FolderKanban,
  Percent,
  UserPlus,
  Minimize2,
} from '@/icons/pageIcons';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import Dropdown from '../common/Dropdown';
import { PRIORITY_COLORS } from '../../utils/constants';
import {
  getKanbanTaskId,
  getTaskProgressPercentage,
  isUserMatchingMember,
  resolveMemberEmails,
  getKanbanBoardColumns,
  normalizeTaskStatusId,
  canUserManageKanbanStatuses,
} from '../../utils/helpers';
import { useAuth } from '../../hooks/useAuth';
import TaskProgressModal from './TaskProgressModal';
import ReviewerSearchSelect from '../projects/ReviewerSearchSelect';
import SendKanbanMailModal from './SendKanbanMailModal';
import { updateTask } from '../../store/slices/taskSlice';
import { taskService } from '../../services/taskService';
import { projectService } from '../../services/projectService';

export const TaskCard = ({
  task,
  allTasks = [],
  projectsList = [],
  columns = [],
  columnId = null,
  onView,
  onViewTask,
  onEdit,
  onEditTask,
  onDelete,
  onDeleteTask,
  onStatusChange,
  onReview,
  onViewProject,
  canChangeStatus = true,
  isMinimized = true,
}) => {
  const dispatch = useDispatch();
  const reduxEmployees = useSelector((state) => state.employees?.employees || []);
  const { user } = useAuth();
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignRole, setAssignRole] = useState('reviewer');
  const [isUpdatingAssignments, setIsUpdatingAssignments] = useState(false);
  const [kanbanMailData, setKanbanMailData] = useState(null);

  // Local card expand / minimize override
  const [isExpandedLocally, setIsExpandedLocally] = useState(null);

  useEffect(() => {
    setIsExpandedLocally(null);
  }, [isMinimized]);

  const isCardMinimized = isExpandedLocally !== null ? !isExpandedLocally : isMinimized;

  // Resolve full employee name from database to display official full name
  const getAssigneesList = () => {
    const raw = task?.assignee || task?.employee || task?.assigned_employee || task?.assignee_name || task?.assigned_to || '';
    if (!raw || raw === 'Unassigned') {
      return [{ name: 'Unassigned', avatar: null }];
    }

    const parts = String(raw).split(',').map((p) => p.trim()).filter(Boolean);
    return parts.map((namePart) => {
      const clean = namePart.replace(/\[.*?\]/g, '').trim().toLowerCase();
      const matched = (reduxEmployees || []).find((e) => {
        const eName = String(e.name || e.full_name || '').toLowerCase().trim();
        const eId = String(e.empId || e.id || e.employee_id || '').toLowerCase().trim();
        const eEmail = String(e.email || e.corporate_email || e.loginEmail || '').toLowerCase().trim();
        return (
          (eName && (eName === clean || eName.includes(clean) || clean.includes(eName))) ||
          (eId && eId === clean) ||
          (eEmail && eEmail.includes(clean))
        );
      });
      return {
        name: matched?.name || matched?.full_name || namePart,
        avatar: matched?.avatar || matched?.profile_picture || null,
      };
    });
  };

  const assigneesList = getAssigneesList();
  const primaryAssigneeFullName = assigneesList[0]?.name || task?.assignee || task?.employee || 'Unassigned';

  const taskAssignee = task?.assignee || task?.employee || task?.assigned_employee || task?.assignee_name || task?.assigned_to || '';
  const taskAssigneeId = task?.assigneeId || task?.assignee_id || task?.assignedToId || '';
  const isTaskAssignedPerson = Boolean(
    isUserMatchingMember(taskAssignee, user) ||
    (taskAssigneeId && user && (String(user.id) === String(taskAssigneeId) || String(user.empId) === String(taskAssigneeId) || String(user.employee_id) === String(taskAssigneeId)))
  );

  const pName = task.projectName || task.project_association || task.project || task.project_name;
  const isProj = pName && String(pName).trim() !== '' && String(pName).toLowerCase() !== 'general';

  const matchingProject = (projectsList || []).find((p) => {
    const pTitle = (p.title || p.name || '').toLowerCase().trim();
    const pId = String(p.id || p.rawId || '').toLowerCase().trim();
    const taskProj = (task.projectName || task.project_association || task.project || '').toLowerCase().trim();
    const taskProjId = String(task.projectId || task.project_id || '').toLowerCase().trim();
    return (pTitle && pTitle === taskProj) || (pId && pId === taskProjId) || (taskProj && (pTitle.includes(taskProj) || taskProj.includes(pTitle)));
  });



  const activeBoardColumns = columns && columns.length > 0 ? columns : getKanbanBoardColumns();
  const currentTaskNormStatus = columnId || normalizeTaskStatusId(task, activeBoardColumns);

  const currentStatusNorm = String(task.status || task.task_status || currentTaskNormStatus || 'todo').toLowerCase().trim();
  const currentNormColId = String(currentTaskNormStatus || '').toLowerCase().trim();
  const isCompletedStage =
    currentStatusNorm === 'done' ||
    currentStatusNorm === 'completed' ||
    currentStatusNorm === 'delivered' ||
    currentStatusNorm === 'closed' ||
    currentNormColId === 'done' ||
    currentNormColId === 'completed' ||
    currentNormColId === 'delivered' ||
    currentNormColId === 'closed';
  const isReviewStage = !isCompletedStage && (currentStatusNorm === 'review' || currentStatusNorm === 'code_review' || currentStatusNorm === 'code review' || currentStatusNorm === 'code review & qa' || currentStatusNorm.includes('review') || currentStatusNorm.includes('code') || currentNormColId === 'review');
  const isTestingStage = !isCompletedStage && !isReviewStage && (currentStatusNorm === 'testing' || currentStatusNorm === 'qa' || currentStatusNorm === 'test' || currentStatusNorm.includes('testing') || currentStatusNorm.includes('qa') || currentNormColId === 'testing');
  const isTodoStage = !isCompletedStage && !isReviewStage && !isTestingStage && (currentStatusNorm === 'todo' || currentStatusNorm === 'backlog' || currentStatusNorm === 'to_do' || currentStatusNorm === 'open' || currentStatusNorm === 'pending' || !task.status || currentNormColId === 'todo');
  const isInProgressStage = !isCompletedStage && !isReviewStage && !isTestingStage && !isTodoStage;
  const taskProgress = isCompletedStage ? 100 : getTaskProgressPercentage(task);

  const rawDueDate = task.dueDate || task.due_date;
  const formatCardDueDate = (dateStr) => {
    if (!dateStr || dateStr === 'Unscheduled' || dateStr === '-') return null;
    try {
      const cleanStr = String(dateStr).trim();
      const parts = cleanStr.split(/[-/]/);
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        if (year > 1900 && month >= 0 && month < 12) {
          const d = new Date(year, month, day);
          return d.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric', year: 'numeric' });
        }
      }
      const d = new Date(cleanStr);
      if (isNaN(d.getTime())) return cleanStr;
      return d.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return String(dateStr);
    }
  };

  const displayDueDate = formatCardDueDate(rawDueDate);

  const isTaskOverdue = Boolean(
    rawDueDate &&
    !isCompletedStage &&
    (() => {
      try {
        const cleanStr = String(rawDueDate).trim();
        const parts = cleanStr.split(/[-/]/);
        let d;
        if (parts.length === 3 && parseInt(parts[0], 10) > 1900) {
          d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59);
        } else {
          d = new Date(cleanStr);
        }
        if (isNaN(d.getTime())) return false;
        return d < new Date();
      } catch {
        return false;
      }
    })()
  );

  const isCurrentColumnStatus = (col) => {
    const targetId = String(col.id || '').toLowerCase().trim();
    const targetTitle = String(col.title || '').toLowerCase().trim();
    const curr = String(currentTaskNormStatus || '').toLowerCase().trim();
    const taskSt = String(task.status || task.task_status || '').toLowerCase().trim();
    return (
      targetId === curr ||
      targetTitle === curr ||
      targetId === taskSt ||
      targetTitle === taskSt ||
      normalizeTaskStatusId(targetId, activeBoardColumns) === normalizeTaskStatusId(curr, activeBoardColumns)
    );
  };

  const moveSubItems = activeBoardColumns
    .filter((col) => !isCurrentColumnStatus(col))
    .map((col) => ({
      label: col.title,
      onClick: () => onStatusChange && onStatusChange(task.id, col.id),
    }));

  const userRole = String(user?.role || user?.job_role || user?.role_name || user?.designation || '').toUpperCase().trim();
  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'SUPERADMIN'].includes(userRole) || userRole.includes('ADMIN');
  const isManager = userRole === 'MANAGER' || userRole.includes('MANAGER');
  const isTeamLead = userRole === 'TL' || userRole === 'TEAM_LEAD' || userRole === 'TEAM LEAD' || userRole.includes('LEAD');
  const isLeadOrManagerOrAdmin = isAdmin || isManager || isTeamLead || Boolean(user?.is_admin || user?.is_lead || user?.is_manager || user?.is_project_lead || user?.is_project_manager);
  const isProjectLeadOrManager = Boolean(
    (matchingProject?.lead && isUserMatchingMember(matchingProject.lead, user)) ||
    (matchingProject?.manager && isUserMatchingMember(matchingProject.manager, user))
  );
  const canAssign = Boolean(isLeadOrManagerOrAdmin || isProjectLeadOrManager);
  const canEditOrDelete = Boolean(
    user && (
      canUserManageKanbanStatuses(user) ||
      isLeadOrManagerOrAdmin ||
      isProjectLeadOrManager
    )
  );

  const handleOpenAssign = (role = 'reviewer') => {
    if (!canAssign) {
      alert('Access Restricted — Only Team Leads, Managers, and Administrators can assign Reviewers and Testers.');
      return;
    }
    setAssignRole(role);
    setIsAssignModalOpen(true);
  };

  const handleAssignReviewerAndTester = async (newRev, newTester) => {
    setIsUpdatingAssignments(true);
    try {
      const updated = await taskService.updateTask(task.id, {
        ...task,
        reviewerName: newRev,
        reviewer_name: newRev,
        testerName: newTester,
        tester_name: newTester,
      });

      const updatedPayload = updated || {
        ...task,
        reviewerName: newRev,
        reviewer_name: newRev,
        testerName: newTester,
        tester_name: newTester,
      };

      dispatch(updateTask(updatedPayload));

      const activeEmployeesList = reduxEmployees && reduxEmployees.length > 0 ? reduxEmployees : [];
      const reviewerEmail = resolveMemberEmails(newRev, activeEmployeesList);
      const testerEmail = resolveMemberEmails(newTester, activeEmployeesList);
      const assignerName = user?.name || user?.full_name || user?.username || 'Lead / Manager';
      const assignerEmail = user?.email || user?.corporate_email || '';

      const hasRevOrTest = (newRev && newRev !== 'Unassigned') || (newTester && newTester !== 'Unassigned');

      if (hasRevOrTest) {
        projectService.notifyReviewerAssignment({
          task: updatedPayload,
          reviewerName: newRev,
          reviewerEmail,
          testerName: newTester,
          testerEmail,
          assignerName,
          assignerEmail,
        }).catch((err) => console.warn('Reviewer/Tester assignment email notification notice:', err));

        setKanbanMailData({
          task: updatedPayload,
          type: 'assignment',
          reviewerName: newRev,
          reviewerEmail,
          testerName: newTester,
          testerEmail,
        });
      }

      taskService.createTaskComment(task.id, {
        author_name: assignerName,
        message: `👥 Reviewer & Tester assignments submitted by ${assignerName}.${newRev !== 'Unassigned' ? ` Reviewer: ${newRev}.` : ''}${newTester !== 'Unassigned' ? ` Tester: ${newTester}.` : ''}`,
        comment_type: 'system',
      }).catch((err) => console.warn('Create task comment notice:', err));

      setIsAssignModalOpen(false);
    } catch (err) {
      console.error('Failed to assign reviewer and tester:', err);
      alert(err.message || 'Failed to assign reviewer/tester.');
    } finally {
      setIsUpdatingAssignments(false);
    }
  };

  const handleUpdateTaskProgress = async (newPercent, commentText) => {
    const updated = await taskService.updateTaskProgress(task.id, newPercent, commentText, user?.name || user?.username || 'Team Member');
    const updatedTaskPayload = updated || {
      ...task,
      progress: newPercent,
      task_progress: newPercent,
      efficiency_status: `${newPercent}%`,
      efficiencyStatus: `${newPercent}%`,
    };
    dispatch(updateTask(updatedTaskPayload));

    if (newPercent === 100 && onStatusChange) {
      onStatusChange(task.id, 'done');
    }
  };

  const handleEditAction = onEdit || onEditTask;
  const handleDeleteAction = onDelete || onDeleteTask;

  const dropdownItems = [
    { label: 'View Details', icon: Eye, onClick: () => (onView || onViewTask)?.(task) },
    ...(canAssign && !isTodoStage && !isInProgressStage ? [
      { label: 'Assign Reviewer / Tester', icon: UserPlus, onClick: () => handleOpenAssign('reviewer') }
    ] : []),
    ...(canEditOrDelete && handleEditAction ? [{ label: 'Edit Task', icon: Edit2, onClick: () => handleEditAction(task) }] : []),
    ...(moveSubItems.length > 0 ? [
      {
        label: 'Move To',
        subItems: moveSubItems,
      }
    ] : []),
    ...(canEditOrDelete && handleDeleteAction ? [{ label: 'Delete Task', icon: Trash2, onClick: () => handleDeleteAction(task.id), danger: true }] : []),
  ];

  const handleDragStart = (e) => {
    e.dataTransfer.setData('text/plain', String(task.id || task.rawId));
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      draggable={canChangeStatus}
      onDragStart={handleDragStart}
      className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-xs hover:shadow-md transition-all duration-200 group ${
        isCardMinimized ? 'rounded-xl p-2 space-y-1' : 'rounded-2xl p-4 space-y-3'
      } ${
        canChangeStatus ? 'cursor-grab active:cursor-grabbing hover:border-primary-400' : 'cursor-default'
      }`}
    >
      {isCardMinimized ? (
        /* MINIMIZED KANBAN BOARD VIEW (Compact, sleek & all details retained) */
        <div className="space-y-1">
          {/* Header Row: Title, Task ID, and Actions */}
          <div className="flex items-center justify-between gap-1">
            <h4
              onClick={() => (onView || onViewTask)?.(task)}
              className="text-[11px] font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 cursor-pointer transition-colors truncate flex-1 leading-tight"
              title={task.title}
            >
              {task.title}
            </h4>
            <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono font-medium shrink-0">
              {getKanbanTaskId(task, allTasks, projectsList)}
            </span>
            <div className="flex items-center shrink-0">
              <Dropdown
                trigger={
                  <button className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <MoreVertical className="w-3 h-3" />
                  </button>
                }
                items={dropdownItems}
              />
            </div>
          </div>

          {/* Project Name (Replaces task description in minimized view) */}
          {pName && (
            <p
              onClick={(e) => {
                if (onViewProject) {
                  e.stopPropagation();
                  onViewProject(task);
                }
              }}
              className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate leading-tight cursor-pointer hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              title={`Project: ${pName}`}
            >
              {pName}
            </p>
          )}

          {/* Progress Bar Line */}
          <div
            onClick={isTaskAssignedPerson ? (e) => {
              e.stopPropagation();
              setIsProgressModalOpen(true);
            } : undefined}
            className={`w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden my-1 ${
              isTaskAssignedPerson && !isCompletedStage ? 'cursor-pointer hover:ring-1 hover:ring-sky-400' : ''
            }`}
            title={isTaskAssignedPerson ? `Task Progress: ${taskProgress}% (Click to update)` : `Task Progress: ${taskProgress}%`}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                taskProgress === 100
                  ? 'bg-emerald-500'
                  : taskProgress > 50
                  ? 'bg-primary-600'
                  : taskProgress > 0
                  ? 'bg-amber-500'
                  : 'bg-slate-300 dark:bg-slate-600'
              }`}
              style={{ width: `${taskProgress}%` }}
            />
          </div>

          {/* Bottom Row: Assigned Member Avatar with Full Name (NO overlapping icons!) */}
          <div className="flex items-center justify-between pt-0.5 gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {assigneesList.map((person, idx) => (
                <div key={idx} className="flex items-center gap-1 min-w-0">
                  <Avatar
                    src={person.avatar || (idx === 0 ? task.assigneeAvatar : null)}
                    name={person.name}
                    size="2xs"
                  />
                  <span
                    className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 truncate leading-none"
                    title={person.name}
                  >
                    {person.name}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {displayDueDate && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[9px] font-medium ${
                    isTaskOverdue
                      ? 'text-rose-600 dark:text-rose-400 font-bold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                  title={isTaskOverdue ? `Overdue! Due Date: ${displayDueDate}` : `Due Date: ${displayDueDate}`}
                >
                  <Calendar className={`w-2.5 h-2.5 shrink-0 ${isTaskOverdue ? 'text-rose-500' : 'text-slate-400'}`} />
                  <span>{displayDueDate}</span>
                </span>
              )}

              {/* Task Progress Percentage */}
              <span className="text-[9px] font-bold font-mono text-slate-400 dark:text-slate-500">
                {taskProgress}%
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* EXPANDED MAXIMIZED KANBAN BOARD VIEW */
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge
                variant={
                  task.priority === 'urgent'
                    ? 'danger'
                    : task.priority === 'high'
                    ? 'warning'
                    : task.priority === 'medium'
                    ? 'primary'
                    : 'neutral'
                }
                size="sm"
              >
                {task.priority}
              </Badge>
              <span className="text-[10px] text-slate-400 font-mono font-medium">{getKanbanTaskId(task, allTasks, projectsList)}</span>
            </div>

            <div className="flex items-center gap-0.5">
              
              <Dropdown
                trigger={
                  <button className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <MoreVertical className="w-3.5 h-3.5" />
                  </button>
                }
                items={dropdownItems}
              />
            </div>
          </div>

          <div>
            <h4
              onClick={() => (onView || onViewTask)?.(task)}
              className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 cursor-pointer transition-colors leading-snug"
            >
              {task.title}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
              {task.description}
            </p>
          </div>

          {/* Project Badge & Due Date Row in Expanded View */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {isProj ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewProject?.(task);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 text-[10px] font-bold border border-primary-200/80 dark:border-primary-800/80 hover:bg-primary-100 dark:hover:bg-primary-900 transition-colors"
              >
                <FolderKanban className="w-3 h-3 text-primary-500" />
                <span className="truncate max-w-[150px]">{pName}</span>
              </button>
            ) : <span />}

            <div
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium border ml-auto ${
                isTaskOverdue
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-900/60 font-bold'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80'
              }`}
              title={isTaskOverdue ? `Overdue! Due Date: ${displayDueDate || 'Unscheduled'}` : `Due Date: ${displayDueDate || 'Unscheduled'}`}
            >
              <Calendar className={`w-3 h-3 shrink-0 ${isTaskOverdue ? 'text-rose-500' : 'text-indigo-500'}`} />
              <span>
                Due: <strong className="font-bold text-slate-800 dark:text-slate-100">{displayDueDate || 'Unscheduled'}</strong>
              </span>
            </div>
          </div>

          {/* Task Progress Percentage */}
          <div
            onClick={isTaskAssignedPerson ? (e) => {
              e.stopPropagation();
              setIsProgressModalOpen(true);
            } : undefined}
            className={`space-y-1 bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800/60 transition-all ${
              isTaskAssignedPerson ? 'cursor-pointer hover:border-sky-400 dark:hover:border-sky-600 group/cardprog' : ''
            }`}
            title={isTaskAssignedPerson ? (isCompletedStage ? 'Task is Completed (100%)' : 'Click to view/update task progress percentage') : undefined}
          >
            <div className="flex items-center justify-between text-[10px]">
              <span className={`text-slate-500 dark:text-slate-400 font-medium ${isTaskAssignedPerson ? 'group-hover/cardprog:text-sky-600 dark:group-hover/cardprog:text-sky-400 transition-colors' : ''}`}>
                Task Progress
              </span>
              <span className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                <span>{taskProgress}%</span>
                {isTaskAssignedPerson && !isCompletedStage && (
                  <span className="text-[9px] text-sky-500 opacity-0 group-hover/cardprog:opacity-100 transition-opacity">✎</span>
                )}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  taskProgress === 100
                    ? 'bg-emerald-500'
                    : taskProgress > 50
                    ? 'bg-primary-600'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${taskProgress}%` }}
              />
            </div>
          </div>

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {task.tags.map((tag, i) => (
                <span
                  key={i}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Assigned Reviewer & Tester Names with Quick Assign Symbol
              Requirement:
              - Testing stage: ONLY Tester shows
              - Review stage: ONLY Reviewer shows
              - Completed stage: BOTH Tester and Reviewer show
              - To Do & In Progress: Neither shows
          */}
          {(isTestingStage || isReviewStage || isCompletedStage) && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 space-y-1.5 text-[10px]">
              {/* Reviewer Row: shown in Review and Completed stages */}
              {(isReviewStage || isCompletedStage) && (
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="font-medium flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-amber-500 shrink-0" /> Reviewer:
                  </span>
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAssign('reviewer');
                      }}
                      className="font-extrabold text-amber-600 dark:text-amber-400 truncate max-w-[110px] cursor-pointer hover:underline"
                      title="Click to assign / change Reviewer"
                    >
                      {task.reviewerName || task.reviewer || task.reviewer_name || task.assigned_reviewer || 'Unassigned'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAssign('reviewer');
                      }}
                      className="p-0.5 rounded hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-600 dark:text-amber-400 transition-colors cursor-pointer shrink-0"
                      title="Assign / Change Reviewer"
                    >
                      <UserPlus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              {/* Tester Row: shown in Testing and Completed stages */}
              {(isTestingStage || isCompletedStage) && (
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="font-medium flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-purple-500 shrink-0" /> Tester:
                  </span>
                  <div className="flex items-center gap-1 min-w-0">
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAssign('tester');
                      }}
                      className="font-extrabold text-purple-600 dark:text-purple-400 truncate max-w-[110px] cursor-pointer hover:underline"
                      title="Click to assign / change Tester"
                    >
                      {task.testerName || task.tester || task.tester_name || task.assigned_tester || 'Unassigned'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAssign('tester');
                      }}
                      className="p-0.5 rounded hover:bg-purple-100 dark:hover:bg-purple-900/40 text-purple-600 dark:text-purple-400 transition-colors cursor-pointer shrink-0"
                      title="Assign / Change Tester"
                    >
                      <UserPlus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer & Stage Comment Action */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 min-w-0">
              <Avatar src={task.assigneeAvatar} name={primaryAssigneeFullName} size="xs" />
              <span className="truncate max-w-[150px] font-semibold text-slate-700 dark:text-slate-300" title={primaryAssigneeFullName}>
                {primaryAssigneeFullName}
              </span>
            </div>

            <button
              type="button"
              onClick={() => (onView || onViewTask)?.(task)}
              className="text-[10px] px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1 shrink-0"
              title="Add or view stage comments"
            >
              <MessageSquare className="w-3 h-3 text-primary-500" />
              Comment
            </button>
          </div>
        </div>
      )}

      {isProgressModalOpen && (
        <TaskProgressModal
          isOpen={isProgressModalOpen}
          onClose={() => setIsProgressModalOpen(false)}
          task={task}
          allTasks={allTasks}
          projectsList={projectsList}
          onProgressSaved={async (newProgress, updatedTask) => {
            if (onStatusChange && updatedTask.status && updatedTask.status !== task.status) {
              onStatusChange(updatedTask.id, updatedTask.status);
            }
          }}
        />
      )}

      {isAssignModalOpen && (
        <ReviewerSearchSelect
          isOpen={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          initialRole={assignRole}
          hideTrigger={true}
          currentReviewer={task.reviewerName || task.reviewer || task.reviewer_name || task.assigned_reviewer || 'Unassigned'}
          currentTester={task.testerName || task.tester || task.tester_name || task.assigned_tester || 'Unassigned'}
          onSubmitAssignments={handleAssignReviewerAndTester}
          employees={reduxEmployees}
          disabled={isUpdatingAssignments}
        />
      )}

      <SendKanbanMailModal
        isOpen={Boolean(kanbanMailData)}
        onClose={() => setKanbanMailData(null)}
        task={kanbanMailData?.task}
        type={kanbanMailData?.type || 'assignment'}
        reviewerName={kanbanMailData?.reviewerName}
        reviewerEmail={kanbanMailData?.reviewerEmail}
        testerName={kanbanMailData?.testerName}
        testerEmail={kanbanMailData?.testerEmail}
        assigneeName={kanbanMailData?.assigneeName || task.assignee || task.employee}
        assigneeEmail={kanbanMailData?.assigneeEmail}
        decisionType={kanbanMailData?.decisionType}
        reviewComment={kanbanMailData?.reviewComment}
        reviewerOrTesterName={kanbanMailData?.reviewerOrTesterName}
        reviewerOrTesterRole={kanbanMailData?.reviewerOrTesterRole}
      />
    </div>
  );
};

export default TaskCard;

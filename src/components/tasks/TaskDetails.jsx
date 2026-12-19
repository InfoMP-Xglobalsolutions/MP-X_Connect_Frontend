import React, { useState, useEffect, useRef } from 'react';

import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

import { Calendar, Clock, User, Tag, FolderKanban, ShieldCheck, MessageSquare, TrendingUp, CheckCircle2, RotateCcw, Building2, ArrowRight, Eye, ChevronDown } from '@/icons/pageIcons';

import Avatar from '../common/Avatar';

import Badge from '../common/Badge';

import Button from '../common/Button';

import TaskCommentSection from './TaskCommentSection';

import ReviewerSearchSelect from '../projects/ReviewerSearchSelect';

import SendKanbanMailModal from './SendKanbanMailModal';

import Modal from '../common/Modal';

import ConfirmDialog from '../common/ConfirmDialog';

import { projectService } from '../../services/projectService';

import { taskService } from '../../services/taskService';

import { employeeService } from '../../services/employeeService';

import { useAuth } from '../../hooks/useAuth';

import {

  getKanbanTaskId,

  getTaskProgressPercentage,

  isUserMatchingMember,

  canUserMoveToTestingOrReview,

  resolveCompletedTaskRecipients,

  isProjectTeamMember,

  isDesignatedProjectLead,

  canUserCommentOnProject,

  getKanbanBoardColumns,

  normalizeTaskStatusId,

  canUserManageKanbanStatuses,

} from '../../utils/helpers';

import AssignStageModal from './AssignStageModal';

import TaskProgressModal from './TaskProgressModal';

import SpinningProgressGauge from './SpinningProgressGauge';



export const TaskDetails = ({

  task,

  columns = [],

  onEdit,

  onClose,

  onStatusChange,

  onViewProject,

  projectsList = [],

  allTasks = [],

  onUpdateTask,

}) => {

  const { user } = useAuth();

  const [currentTask, setCurrentTask] = useState(task);

  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);

  const [kanbanMailData, setKanbanMailData] = useState(null);

  const [stageAssignModalConfig, setStageAssignModalConfig] = useState(null);

  const [isMoveToOpen, setIsMoveToOpen] = useState(false);

  const [deletingCommentId, setDeletingCommentId] = useState(null);

  const moveToRef = useRef(null);



  useEffect(() => {

    const handleClickOutside = (e) => {

      if (moveToRef.current && !moveToRef.current.contains(e.target)) {

        setIsMoveToOpen(false);

      }

    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => document.removeEventListener('mousedown', handleClickOutside);

  }, []);



  const boardColumns = columns && columns.length > 0 ? columns : getKanbanBoardColumns();

  const normalizedCurrentStatus = normalizeTaskStatusId(currentTask || task, boardColumns);



  useEffect(() => {

    setCurrentTask(task);

  }, [task]);

  if (!task) return null;



  const taskAssignee = currentTask?.assignee || task.assignee ||

    currentTask?.assignee_name || task.assignee_name ||

    currentTask?.assigned_to || task.assigned_to ||

    currentTask?.assigned_employee || task.assigned_employee ||

    currentTask?.employee || task.employee ||

    currentTask?.employee_name || task.employee_name ||

    currentTask?.assigneeEmail || task.assigneeEmail ||

    currentTask?.assignee_email || task.assignee_email ||

    '';



  const taskAssigneeId = currentTask?.assigneeId || task.assigneeId ||

    currentTask?.assignee_id || task.assignee_id ||

    currentTask?.assignedToId || task.assignedToId ||

    '';



  const isTaskAssignedPerson = Boolean(

    isUserMatchingMember(taskAssignee, user) ||

    (taskAssigneeId && user && (String(user.id) === String(taskAssigneeId) || String(user.empId) === String(taskAssigneeId) || String(user.employee_id) === String(taskAssigneeId)))

  );



  const userRole = String(user?.role || user?.job_role || user?.role_name || '').toUpperCase().trim();

  const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'SUPERADMIN'].includes(userRole);

  const isManager = userRole === 'MANAGER' || userRole.includes('MANAGER');

  const isTeamLead = userRole === 'TL' || userRole === 'TEAM_LEAD' || userRole === 'TEAM LEAD' || userRole.includes('LEAD');

  const isLeadOrManagerOrAdmin = isAdmin || isManager || isTeamLead;



  const pName = task.projectName || task.project_association || task.project || task.project_name || 'General';

  const isProj = pName && String(pName).trim() !== '' && String(pName).toLowerCase() !== 'general';



  const [comments, setComments] = useState([]);

  const [isPosting, setIsPosting] = useState(false);

  const [reviewerName, setReviewerName] = useState(task.reviewerName || task.reviewer || 'Unassigned');

  const [testerName, setTesterName] = useState(task.testerName || task.tester || 'Unassigned');

  const [isUpdatingReviewer, setIsUpdatingReviewer] = useState(false);

  const [reviewRemark, setReviewRemark] = useState('');

  const [reviewModalConfig, setReviewModalConfig] = useState(null); // { approved, targetStatus, stage }

  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const [employeesList, setEmployeesList] = useState([]);



  const uName = String(user?.name || user?.full_name || user?.username || '').toLowerCase().trim();

  const uEmail = String(user?.email || '').toLowerCase().trim();

  const revNameStr = String(reviewerName || task.reviewerName || task.reviewer || '').toLowerCase().trim();

  const testerNameStr = String(testerName || task.testerName || task.tester || '').toLowerCase().trim();



  const taskStatusNorm = String(currentTask?.status || task?.status || 'todo').toLowerCase().trim();

  const isCompletedStage = taskStatusNorm === 'done' || taskStatusNorm === 'completed' || taskStatusNorm === 'delivered' || taskStatusNorm === 'closed';

  const isReviewStage = !isCompletedStage && (taskStatusNorm === 'review' || taskStatusNorm === 'code_review' || taskStatusNorm === 'code review' || taskStatusNorm === 'code review & qa' || taskStatusNorm.includes('review') || taskStatusNorm.includes('code'));

  const isTestingStage = !isCompletedStage && !isReviewStage && (taskStatusNorm === 'testing' || taskStatusNorm === 'qa' || taskStatusNorm === 'test' || taskStatusNorm.includes('testing') || taskStatusNorm.includes('qa'));

  const isTodoOrInProgress = !isCompletedStage && !isReviewStage && !isTestingStage;



  // Is current logged in user the assigned Reviewer or Admin?

  const isAssignedReviewer = Boolean(

    isAdmin || (

      revNameStr &&

      revNameStr !== 'unassigned' &&

      (revNameStr === uName || revNameStr.includes(uName) || uName.includes(revNameStr) || (uEmail && revNameStr.includes(uEmail)))

    )

  );



  const isAssignedTester = Boolean(

    isAdmin || (

      testerNameStr &&

      testerNameStr !== 'unassigned' &&

      (testerNameStr === uName || testerNameStr.includes(uName) || uName.includes(testerNameStr) || (uEmail && testerNameStr.includes(uEmail)))

    )

  );



  const navigate = useNavigate();



  const matchingProject = (projectsList || []).find((p) => {

    const pTitle = (p.title || p.name || p.project_title || '').toLowerCase().trim();

    const pId = String(p.id || p.rawId || p.project_id || '').toLowerCase().trim();

    const taskProj = (task.projectName || task.project_association || task.project || task.project_name || '').toLowerCase().trim();

    const taskProjId = String(task.projectId || task.project_id || '').toLowerCase().trim();

    return (pTitle && pTitle === taskProj) || (pId && pId === taskProjId) || (taskProj && (pTitle.includes(taskProj) || taskProj.includes(pTitle)));

  });

  const isProjectLeadOrManager = Boolean(
    (matchingProject?.lead && isUserMatchingMember(matchingProject.lead, user)) ||
    (matchingProject?.manager && isUserMatchingMember(matchingProject.manager, user))
  );

  const canEditTask = Boolean(
    user && (
      canUserManageKanbanStatuses(user) ||
      isLeadOrManagerOrAdmin ||
      isProjectLeadOrManager
    )
  );



  const handleGoToProject = () => {

    if (onClose) onClose();

    if (onViewProject) {

      onViewProject(task);

      return;

    }

    const targetPId =

      matchingProject?.project_id ||

      matchingProject?.rawId ||

      matchingProject?.id ||

      task.projectId ||

      task.project_id ||

      (matchingProject?.title ? encodeURIComponent(matchingProject.title) : (pName ? encodeURIComponent(pName) : ''));

    if (targetPId) {

      navigate(`/projects/${targetPId}`);

    } else {

      navigate('/projects');

    }

  };



  const reduxEmployees = useSelector((state) => state.employees?.employees || []);

  useEffect(() => {
    if (reduxEmployees && reduxEmployees.length > 0) {
      setEmployeesList(reduxEmployees);
      return;
    }
    employeeService.getEmployees()
      .then((data) => setEmployeesList(Array.isArray(data) ? data : []))
      .catch(() => setEmployeesList([]));
  }, [reduxEmployees]);



  const taskProgress = (() => {

    const activeTask = currentTask || task;

    const st = String(activeTask?.status || activeTask?.task_status || '').toLowerCase().trim();
    if (['done', 'completed', 'delivered', 'closed'].includes(st)) return 100;
    return getTaskProgressPercentage(activeTask);

  })();



  const taskId = task.rawId || task.id;



  useEffect(() => {

    if (!taskId) return;

    taskService.getTaskComments(taskId)

      .then((res) => setComments(Array.isArray(res) ? res : []))

      .catch(() => setComments([]));

  }, [taskId]);



  const handlePostComment = async ({ message, author, image_url }) => {

    setIsPosting(true);

    try {

      const created = await taskService.createTaskComment(taskId, {

        author_name: author,

        message,

        comment_type: 'status',

        image_url,

      });

      setComments((prev) => [created || { id: Date.now(), author_name: author, message, image_url, created_at: new Date().toISOString() }, ...prev]);

    } catch (err) {

      setComments((prev) => [{ id: Date.now(), author_name: author, message, image_url, created_at: new Date().toISOString() }, ...prev]);

    } finally {

      setIsPosting(false);

    }

  };



  const handleEditComment = async (commentId, updatedData) => {

    try {

      const nowIso = new Date().toISOString();

      const payload = {

        ...(typeof updatedData === 'string' ? { message: updatedData } : updatedData),

        is_edited: true,

        updated_at: (updatedData && updatedData.updated_at) || nowIso,

      };

      await taskService.updateTaskComment(taskId, commentId, payload);

      setComments((prev) =>

        prev.map((c) => {

          if (String(c.id || c.created_at) === String(commentId)) {

            return {

              ...c,

              ...payload,

              updated_at: payload.updated_at,

              is_edited: true,

            };

          }

          return c;

        })

      );

    } catch (err) {

      console.error('Failed to edit comment:', err);

      alert('Failed to edit comment');

      throw err;

    }

  };



  const handleDeleteComment = (commentId) => {

    setDeletingCommentId(commentId);

  };



  const handleConfirmDeleteComment = async () => {

    if (!deletingCommentId) return;

    try {

      await taskService.deleteTaskComment(taskId, deletingCommentId);

      setComments((prev) => prev.filter((c) => String(c.id || c.created_at) !== String(deletingCommentId)));

    } catch (err) {

      console.error('Failed to delete comment:', err);

      alert('Failed to delete comment');

    } finally {

      setDeletingCommentId(null);

    }

  };



  const resolveMemberEmails = (nameStr, list = []) => {

    if (!nameStr || nameStr === 'Unassigned') return '';

    const names = String(nameStr).split(',').map((n) => n.trim()).filter((n) => n && n !== 'Unassigned');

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



  const handleSubmitAssignments = async (newRev, newTester) => {

    setIsUpdatingReviewer(true);

    try {

      const updated = await taskService.updateTask(taskId, {

        ...task,

        reviewerName: newRev,

        reviewer_name: newRev,

        testerName: newTester,

        tester_name: newTester,

      });

      setReviewerName(newRev);

      setTesterName(newTester);

      if (onUpdateTask) onUpdateTask(updated);



      const reviewerEmail = resolveMemberEmails(newRev, employeesList);

      const testerEmail = resolveMemberEmails(newTester, employeesList);

      const assignerName = user?.name || user?.full_name || user?.username || 'Lead / Manager';

      const assignerEmail = user?.email || user?.corporate_email || '';



      const hasRevOrTest = (newRev && newRev !== 'Unassigned') || (newTester && newTester !== 'Unassigned');



      if (hasRevOrTest) {

        projectService.notifyReviewerAssignment({

          task,

          reviewerName: newRev,

          reviewerEmail,

          testerName: newTester,

          testerEmail,

          assignerName,

          assignerEmail,

        }).catch((err) => console.warn('Reviewer/Tester assignment email notification notice:', err));



        setKanbanMailData({

          task: updated || task,

          type: 'assignment',

          reviewerName: newRev,

          reviewerEmail,

          testerName: newTester,

          testerEmail,

        });

      }



      await taskService.createTaskComment(taskId, {

        author_name: assignerName,

        message: `👥 Reviewer & Tester assignments submitted by ${assignerName}.${newRev !== 'Unassigned' ? ` Reviewer: ${newRev}.` : ''}${newTester !== 'Unassigned' ? ` Tester: ${newTester}.` : ''}`,

        comment_type: 'system',

      });

      const freshComments = await taskService.getTaskComments(taskId);

      setComments(freshComments);

    } catch (err) {

      console.error('Failed to update task reviewer & tester:', err);

      alert('Failed to update task reviewer & tester assignments');

    } finally {

      setIsUpdatingReviewer(false);

    }

  };



  const handleSelectReviewer = async (newRev) => {

    handleSubmitAssignments(newRev, testerName);

  };



  const handleSelectTester = async (newTester) => {

    handleSubmitAssignments(reviewerName, newTester);

  };



  const handleInitiateStageAssign = (targetStage) => {

    const currentStatus = String(currentTask?.status || task?.status || '').toLowerCase().trim();

    if ((currentStatus === 'done' || currentStatus === 'completed') && !isLeadOrManagerOrAdmin) {
      alert('Access Restricted — Only Admin, Manager, or Project Lead can move or change completed tasks.');
      return;
    }



    const allowed = canUserMoveToTestingOrReview(currentTask || task, projectsList, user);

    if (!allowed) {

      alert('Access Restricted — Only Admin, Project Manager, Project Lead, or Task Assigned Member can move this task to Testing / Review.');

      return;

    }



    setStageAssignModalConfig({ targetStage });

  };



  const handleConfirmStageAssign = ({ assignedPerson, remarks, targetStage }) => {

    const isTesting = targetStage === 'testing';

    const newStatus = isTesting ? 'testing' : 'review';

    const targetTask = currentTask || task;



    const updatedPayload = {

      ...targetTask,

      status: newStatus,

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



    if (isTesting) {

      setTesterName(assignedPerson.name);

    } else {

      setReviewerName(assignedPerson.name);

    }

    setCurrentTask(updatedPayload);



    if (onUpdateTask) {

      onUpdateTask(updatedPayload);

    }

    if (onStatusChange) {

      onStatusChange(targetTask.id, newStatus, { skipModal: true, skipEmail: true });

    }



    setStageAssignModalConfig(null);



    const targetEmail = assignedPerson.email || resolveMemberEmails(assignedPerson.name, employeesList);



    // Open SendKanbanMailModal immediately with 0 delay

    setKanbanMailData({

      task: updatedPayload,

      type: isTesting ? 'tester_assignment' : 'reviewer_assignment',

      testerName: isTesting ? assignedPerson.name : (targetTask.testerName || ''),

      testerEmail: isTesting ? targetEmail : (targetTask.testerEmail || ''),

      reviewerName: !isTesting ? assignedPerson.name : (targetTask.reviewerName || ''),

      reviewerEmail: !isTesting ? targetEmail : (targetTask.reviewerEmail || ''),

      reviewComment: remarks,

      reviewerOrTesterName: assignedPerson.name,

      reviewerOrTesterRole: isTesting ? 'Tester' : 'Reviewer',

      assigneeName: assignedPerson.name,

      assigneeEmail: targetEmail,

    });



    // Background asynchronous network persistence

    Promise.allSettled([

      taskService.updateTask(targetTask.id, updatedPayload),

      taskService.updateTaskStatus(targetTask.id, newStatus, {

        reviewer_name: !isTesting ? assignedPerson.name : (targetTask.reviewerName || targetTask.reviewer_name),

        tester_name: isTesting ? assignedPerson.name : (targetTask.testerName || targetTask.tester_name),

        remarks,

      }),

      taskService.createTaskComment(targetTask.id, {

        author_name: user?.name || user?.full_name || user?.username || 'Team Member',

        message: isTesting

          ? `🔬 Task moved to Testing. Assigned Tester: ${assignedPerson.name}.${remarks ? ` Notes: "${remarks}"` : ''}`

          : `📋 Task moved to Review. Assigned Reviewer: ${assignedPerson.name}.${remarks ? ` Notes: "${remarks}"` : ''}`,

        comment_type: 'review',

      }),

      projectService.notifyTaskReviewDecision({

        task: updatedPayload,

        decision: isTesting ? 'Assigned for Testing' : 'Assigned for Review',

        reviewComment: remarks || (isTesting ? 'Task assigned for Testing.' : 'Task assigned for Review.'),

        reviewerName: user?.name || user?.full_name || 'Project Lead',

        reviewerRole: isTesting ? 'Assigned Tester' : 'Assigned Reviewer',

        assigneeEmail: targetEmail,

        leadEmail: '',

      }),

    ]).catch(() => {});

  };



  const handleOpenRequestChangesModal = (targetOverride = 'in_progress') => {

    const currentStatus = String(task.status || '').toLowerCase().trim();

    if ((currentStatus === 'done' || currentStatus === 'completed') && !isLeadOrManagerOrAdmin) {
      alert('Access Restricted — Only Admin, Manager, or Project Lead can move or change completed tasks.');
      return;
    }

    const isTestingStage = currentStatus === 'testing' || currentStatus === 'qa';



    if (isTestingStage && !isAssignedTester && !isAssignedReviewer && !isLeadOrManagerOrAdmin) {

      alert('Access Restricted — Only the assigned Tester, Lead, Manager, or Admin can change the task status.');

      return;

    }

    if (!isTestingStage && currentStatus === 'review' && !isAssignedReviewer && !isLeadOrManagerOrAdmin) {

      alert('Access Restricted — Only the assigned Reviewer, Lead, Manager, or Admin can change the task status.');

      return;

    }



    const defaultRemark = targetOverride === 'testing'

      ? 'Returned to Testing'

      : (targetOverride === 'in_progress' ? 'Request Changes' : 'Feedback');



    setReviewModalConfig({ approved: false, targetStatus: targetOverride, stage: isTestingStage ? 'testing' : 'review' });

    setReviewRemark(defaultRemark);

  };



  const handleMoveToStatus = (targetStatusId) => {

    setIsMoveToOpen(false);

    const currentStatus = String(currentTask?.status || task?.status || '').toLowerCase().trim();

    if ((currentStatus === 'done' || currentStatus === 'completed') && !isLeadOrManagerOrAdmin) {
      alert('Access Restricted — Only Admin, Manager, or Project Lead can move or change completed tasks.');
      return;
    }



    if (currentStatus === targetStatusId) return;



    // Moving to Testing:

    if (targetStatusId === 'testing' || targetStatusId === 'qa' || targetStatusId.includes('test') || targetStatusId.includes('qa')) {

      handleInitiateStageAssign('testing');

      return;

    }



    // Moving to Review:

    if (targetStatusId === 'review' || targetStatusId === 'code_review' || targetStatusId.includes('review') || targetStatusId.includes('code')) {

      handleInitiateStageAssign('review');

      return;

    }



    // Moving back from Review/Testing to In Progress:

    const isReviewStage = currentStatus === 'review' || currentStatus === 'code_review';

    const isTestingStage = currentStatus === 'testing' || currentStatus === 'qa';

    if ((isReviewStage || isTestingStage) && (targetStatusId === 'in_progress' || targetStatusId === 'todo')) {

      handleOpenRequestChangesModal(targetStatusId);

      return;

    }



    // Moving to Done:

    if (targetStatusId === 'done' || targetStatusId === 'completed') {

      handleDirectStatusChange('done');

      return;

    }



    // Direct change for other / custom columns:

    if (onStatusChange) {

      onStatusChange(task.id, targetStatusId);

    } else {

      handleDirectStatusChange(targetStatusId);

    }

  };



  const handleDirectStatusChange = async (targetStatus) => {

    const currentStatus = String(task.status || '').toLowerCase().trim();

    if ((currentStatus === 'done' || currentStatus === 'completed') && !isLeadOrManagerOrAdmin) {
      alert('Access Restricted — Only Admin, Manager, or Project Lead can move or change completed tasks.');
      return;
    }

    const isTestingStage = currentStatus === 'testing' || currentStatus === 'qa';



    if (isTestingStage && !isAssignedTester && !isAssignedReviewer && !isLeadOrManagerOrAdmin) {

      alert('Access Restricted — Only the assigned Tester, Lead, Manager, or Admin can change the task status.');

      return;

    }

    if (!isTestingStage && currentStatus === 'review' && !isAssignedReviewer && !isLeadOrManagerOrAdmin) {

      alert('Access Restricted — Only the assigned Reviewer, Lead, Manager, or Admin can change the task status.');

      return;

    }



    const actionLabel = targetStatus === 'review'

      ? 'Approved & Moved to Review'

      : (targetStatus === 'testing' ? 'Moved to Testing' : (targetStatus === 'done' ? 'Approved & Marked Completed' : 'Moved to In Progress'));



    setIsSubmittingReview(true);

    try {

      const isToTestingDirect = targetStatus === 'testing' || targetStatus === 'qa';

      const commentText = isToTestingDirect

        ? 'Task moved to Testing for QA evaluation.'

        : (isTestingStage ? 'Passed cleanly by Tester.' : 'Approved by Reviewer.');



      await taskService.createTaskComment(taskId, {

        author_name: user?.name || user?.full_name || (isTestingStage ? testerName : reviewerName) || 'Reviewer/Tester',

        message: `🔍 ${isTestingStage ? 'Testing' : 'Review'} Feedback [${actionLabel}]: ${commentText}`,

        comment_type: 'review',

      });



      const matchedAssignee = employeesList.find((e) => {

        const name = (e.name || e.full_name || '').toLowerCase().trim();

        const tAssignee = (task.assignee || task.employee || '').toLowerCase().trim();

        return name && tAssignee && (name === tAssignee || name.includes(tAssignee) || tAssignee.includes(name));

      });

      const assigneeEmail = matchedAssignee?.email || matchedAssignee?.corporate_email || task.assigneeEmail || task.email || '';



      const isToCompletedDirect = targetStatus === 'done' || targetStatus === 'completed';

      const tNameDirect = testerName || task.testerName || task.tester_name || task.tester || '';

      const resolvedTesterEmailsDirect = task.testerEmail || task.tester_email || resolveMemberEmails(tNameDirect, employeesList);



      let targetEmailDirect = assigneeEmail;

      let targetAssigneeNameDirect = task.assignee || task.employee || 'Assigned Member';

      let completionMetaDirect = null;



      if (isToTestingDirect) {

        const combinedEmails = Array.from(

          new Set(

            [assigneeEmail, resolvedTesterEmailsDirect]

              .flatMap((e) => (e || '').split(','))

              .map((e) => e.trim())

              .filter(Boolean)

          )

        ).join(', ');

        targetEmailDirect = combinedEmails || assigneeEmail;

        if (tNameDirect && tNameDirect !== 'Unassigned' && !targetAssigneeNameDirect.toLowerCase().includes(tNameDirect.toLowerCase())) {

          targetAssigneeNameDirect = `${targetAssigneeNameDirect} & ${tNameDirect}`;

        }

      } else if (isToCompletedDirect) {

        const resolved = resolveCompletedTaskRecipients(task, projectsList, employeesList, user);

        targetEmailDirect = resolved.recipientsString;

        targetAssigneeNameDirect = 'Admin, Project Lead, Project Manager & Task Team Members';

        completionMetaDirect = resolved;

      }



      projectService.notifyTaskReviewDecision({

        task,

        decision: actionLabel,

        reviewComment: commentText,

        reviewerName: user?.name || user?.full_name || (isTestingStage ? testerName : reviewerName) || 'Assigned Member',

        reviewerRole: isToTestingDirect ? 'Developer' : (isTestingStage ? 'Tester' : 'Reviewer'),

        assigneeEmail: targetEmailDirect,

        leadEmail: matchingProject?.leadEmail || '',

      }).catch((e) => console.warn('Review decision email notification notice:', e));



      try {

        const isToCompleted = targetStatus === 'done' || targetStatus === 'completed';

        const updated = await taskService.updateTaskStatus(taskId, targetStatus, isToCompleted ? { efficiency_status: '100%', progress: 100 } : {});

        if (onUpdateTask) onUpdateTask(updated);

      } catch (stErr) {

        if (onStatusChange) await onStatusChange(taskId, targetStatus);

      }



      setKanbanMailData({

        task,

        type: 'decision',

        decisionType: actionLabel,

        reviewComment: commentText,

        reviewerOrTesterName: user?.name || user?.full_name || (isTestingStage ? testerName : reviewerName),

        reviewerOrTesterRole: isToTestingDirect ? 'Developer' : (isTestingStage ? 'Tester' : 'Reviewer'),

        assigneeName: targetAssigneeNameDirect,

        assigneeEmail: targetEmailDirect,

      });



      const freshComments = await taskService.getTaskComments(taskId);

      setComments(freshComments);

    } catch (err) {

      console.error('Failed to submit status decision:', err);

      alert(err.message || 'Failed to submit decision');

    } finally {

      setIsSubmittingReview(false);

    }

  };



  const handleConfirmModalSubmission = async () => {

    if (!reviewModalConfig) return;

    const { approved, targetStatus, stage } = reviewModalConfig;

    const isTestingStage = stage === 'testing';



    const actionLabel = approved

      ? (targetStatus === 'review' ? 'Approved & Moved to Review' : (targetStatus === 'testing' ? 'Returned to Testing' : 'Approved & Marked Completed'))

      : 'Requested Changes (Returned to In Progress)';



    setIsSubmittingReview(true);

    try {

      const defaultRemark = approved

        ? (isTestingStage ? 'Passed cleanly by Tester.' : 'Approved by Reviewer.')

        : 'Changes requested; task returned to In Progress.';

      const commentText = reviewRemark.trim() || defaultRemark;



      // Always create review comment visible to Lead, Manager, Admin, and team

      await taskService.createTaskComment(taskId, {

        author_name: user?.name || user?.full_name || (isTestingStage ? testerName : reviewerName) || 'Reviewer/Tester',

        message: `🔍 ${isTestingStage ? 'Testing' : 'Review'} Feedback [${actionLabel}]: ${commentText}`,

        comment_type: 'review',

      });



      // Find assigned member email to dispatch notification

      const matchedAssignee = employeesList.find((e) => {

        const name = (e.name || e.full_name || '').toLowerCase().trim();

        const tAssignee = (task.assignee || task.employee || '').toLowerCase().trim();

        return name && tAssignee && (name === tAssignee || name.includes(tAssignee) || tAssignee.includes(name));

      });

      const assigneeEmail = matchedAssignee?.email || matchedAssignee?.corporate_email || task.assigneeEmail || task.email || '';



      const isToTestingModal = targetStatus === 'testing' || targetStatus === 'qa';

      const isToCompletedModal = targetStatus === 'done' || targetStatus === 'completed';

      const tNameModal = testerName || task.testerName || task.tester_name || task.tester || '';

      const resolvedTesterEmailsModal = resolveMemberEmails(tNameModal, employeesList);



      let targetEmailModal = assigneeEmail;

      let targetAssigneeNameModal = task.assignee || task.employee || 'Assigned Member';



      if (isToTestingModal) {

        const combinedEmails = Array.from(

          new Set(

            [assigneeEmail, resolvedTesterEmailsModal]

              .flatMap((e) => (e || '').split(','))

              .map((e) => e.trim())

              .filter(Boolean)

          )

        ).join(', ');

        targetEmailModal = combinedEmails || assigneeEmail;

        if (tNameModal && tNameModal !== 'Unassigned' && !targetAssigneeNameModal.toLowerCase().includes(tNameModal.toLowerCase())) {

          targetAssigneeNameModal = `${targetAssigneeNameModal} & ${tNameModal}`;

        }

      } else if (isToCompletedModal) {

        const leadName = matchingProject?.lead || matchingProject?.project_lead || task.leadName || task.lead || '';

        const leadEmail = matchingProject?.leadEmail || task.leadEmail || resolveMemberEmails(leadName, employeesList);



        const managerName = matchingProject?.manager || matchingProject?.project_manager || matchingProject?.projectManager || task.managerName || task.manager || '';

        const managerEmail = matchingProject?.managerEmail || task.managerEmail || resolveMemberEmails(managerName, employeesList);



        const adminEmp = (employeesList || []).find((e) => String(e.role || '').toLowerCase().includes('admin'));

        const adminEmail = adminEmp?.email || adminEmp?.corporate_email || (user?.role === 'admin' ? user?.email : '') || 'admin@mp-xglobal.com';



        const combinedEmails = Array.from(

          new Set(

            [assigneeEmail, adminEmail, leadEmail, managerEmail]

              .flatMap((e) => (e || '').split(','))

              .map((e) => e.trim())

              .filter(Boolean)

          )

        ).join(', ');

        targetEmailModal = combinedEmails || assigneeEmail;

        targetAssigneeNameModal = `${targetAssigneeNameModal} (Assigned Member, Admin, Lead & Manager)`;

      }



      // Send email notification to assigned member & project lead

      projectService.notifyTaskReviewDecision({

        task,

        decision: actionLabel,

        reviewComment: commentText,

        reviewerName: user?.name || (isTestingStage ? testerName : reviewerName) || 'Reviewer/Tester',

        assigneeEmail: targetEmailModal,

        leadEmail: matchingProject?.leadEmail || '',

      }).catch((e) => console.warn('Review decision email notification notice:', e));



      if (onStatusChange) {

        await onStatusChange(taskId, targetStatus);

      } else {

        await taskService.updateTaskStatus(taskId, targetStatus);

      }



      setKanbanMailData({

        task,

        type: 'decision',

        decisionType: actionLabel,

        reviewComment: commentText,

        reviewerOrTesterName: user?.name || (isTestingStage ? testerName : reviewerName),

        reviewerOrTesterRole: isTestingStage ? 'Tester' : 'Reviewer',

        assigneeName: targetAssigneeNameModal,

        assigneeEmail: targetEmailModal,

      });



      setReviewModalConfig(null);

      setReviewRemark('');

      const freshComments = await taskService.getTaskComments(taskId);

      setComments(freshComments);

    } catch (err) {

      console.error('Failed to submit decision:', err);

      alert(err.message || 'Failed to submit decision');

    } finally {

      setIsSubmittingReview(false);

    }

  };



  return (

    <div className="w-full space-y-6 animate-fade-in">

      {/* Main Unified Header Container */}

      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">

          {/* Left Side: Title, ID, Edit Button, and Task Specifications & Description */}

          <div className="space-y-3 flex-1 min-w-0">

            <div className="flex items-center gap-3 flex-wrap">

              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900 dark:text-slate-100">

                {task.title}

              </h2>

              <span className="text-xs text-slate-400 font-mono">ID: {getKanbanTaskId(task, allTasks, projectsList) || task.id}</span>

              {onEdit && canEditTask && (

                <Button variant="secondary" size="xs" onClick={() => onEdit(task)} className="ml-1">

                  Edit Task

                </Button>

              )}

            </div>



            {/* Task Description */}

            <div className="pt-1">

              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line font-normal">

                {task.description || 'No detailed description provided.'}

              </p>

            </div>

          </div>



          {/* Right Side Corner: Priority, Progress, Project Name, Reviewer, Tester & Dates */}

          <div className="w-full lg:w-auto shrink-0 flex flex-col items-start lg:items-end gap-2 text-xs">

            {/* Priority & Progress (Unboxed, Black Text) */}

            <div className="flex items-center gap-2 flex-wrap text-slate-900 dark:text-slate-100 font-extrabold text-xs">

              <span>{task.priority} priority</span>

              <span className="text-slate-400 font-normal">•</span>

              <span className="capitalize">{(task.status || '').replace('_', ' ')}</span>

            </div>



            {/* Project Name */}

            {isProj && (

              <div

                onClick={handleGoToProject}

                className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5 cursor-pointer hover:text-primary-600 dark:hover:text-primary-400 transition-colors"

                title={`View Project Details: ${pName}`}

              >

                <FolderKanban className="w-3.5 h-3.5 text-primary-500 shrink-0" />

                <span>Project: <strong className="text-slate-900 dark:text-slate-100">{pName}</strong></span>

              </div>

            )}



            {/* Reviewer, Tester & Dates Vertical Stack */}

            <div className="w-full lg:w-auto shrink-0 flex flex-col items-start lg:items-end gap-1.5 pt-1 text-xs">

              {(isTestingStage || isReviewStage || isCompletedStage || (reviewerName && reviewerName !== 'Unassigned') || (testerName && testerName !== 'Unassigned')) && (

                isLeadOrManagerOrAdmin ? (

                  <ReviewerSearchSelect

                    inline={true}

                    currentReviewer={reviewerName}

                    currentTester={testerName}

                    showReviewer={isReviewStage || isCompletedStage || (reviewerName && reviewerName !== 'Unassigned') || isLeadOrManagerOrAdmin}

                    showTester={isTestingStage || isCompletedStage || (testerName && testerName !== 'Unassigned') || isLeadOrManagerOrAdmin}

                    onSelectReviewer={handleSelectReviewer}

                    onSelectTester={handleSelectTester}

                    onSubmitAssignments={handleSubmitAssignments}

                    employees={employeesList}

                    disabled={isUpdatingReviewer}

                  />

                ) : (

                  <div className="flex flex-col items-start lg:items-end gap-1.5 text-xs">

                    {(isReviewStage || isCompletedStage || (reviewerName && reviewerName !== 'Unassigned')) && (

                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">

                        <Avatar name={reviewerName} size="xs" />

                        <span className="text-slate-500">Reviewer:</span>

                        <span className="font-bold text-slate-900 dark:text-slate-100">{reviewerName || 'Unassigned'}</span>

                      </div>

                    )}

                    {(isTestingStage || isCompletedStage || (testerName && testerName !== 'Unassigned')) && (

                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">

                        <Avatar name={testerName} size="xs" />

                        <span className="text-slate-500">Tester:</span>

                        <span className="font-bold text-slate-900 dark:text-slate-100">{testerName || 'Unassigned'}</span>

                      </div>

                    )}

                  </div>

                )

              )}



              {/* Due Date */}

              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">

                <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />

                <span className="text-slate-500">Due Date:</span>

                <span className="font-bold text-slate-900 dark:text-slate-100">{task.dueDate || 'Unscheduled'}</span>

              </div>



              {/* Created Date */}

              {task.created_at && (

                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">

                  <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />

                  <span className="text-slate-500">Created Date:</span>

                  <span className="font-bold text-slate-900 dark:text-slate-100">

                    {(() => {

                      const d = new Date(task.created_at);

                      return isNaN(d.getTime()) ? String(task.created_at).slice(0, 10) : d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });

                    })()}

                  </span>

                </div>

              )}





              {/* Move To Dropdown containing all Kanban board statuses */}

              <div className="flex items-center gap-2 pt-1" ref={moveToRef}>

                  <div className="relative inline-block text-left">

                    <button

                      type="button"

                      onClick={() => setIsMoveToOpen((prev) => !prev)}

                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs transition-all shadow-sm cursor-pointer"

                    >

                      <span>Move To</span>

                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isMoveToOpen ? 'rotate-180' : ''}`} />

                    </button>



                    {isMoveToOpen && (

                      <div className="absolute left-0 mt-1.5 z-50 min-w-[220px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 animate-slide-up">

                        <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">

                          Move Task To Status:

                        </div>

                        <div className="max-h-56 overflow-y-auto space-y-0.5">

                          {boardColumns

                            .filter((col) => {

                              const targetId = String(col.id || '').toLowerCase().trim();

                              const targetTitle = String(col.title || '').toLowerCase().trim();

                              const curr = String(normalizedCurrentStatus || '').toLowerCase().trim();

                              const taskSt = String(currentTask?.status || task?.status || '').toLowerCase().trim();

                              return (

                                targetId !== curr &&

                                targetTitle !== curr &&

                                targetId !== taskSt &&

                                targetTitle !== taskSt &&

                                normalizeTaskStatusId(targetId, boardColumns) !== normalizeTaskStatusId(curr, boardColumns)

                              );

                            })

                            .map((col) => (

                              <button

                                key={col.id}

                                type="button"

                                onClick={() => handleMoveToStatus(col.id)}

                                className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-left transition-colors cursor-pointer text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 hover:text-primary-600 dark:hover:text-primary-400 font-medium"

                              >

                                <span className="truncate">{col.title}</span>

                              </button>

                            ))}

                        </div>

                      </div>

                    )}

                  </div>

                </div>

            </div>

          </div>

        </div>

      </div>



      {/* Main Full-Page Widescreen Horizontal Grid */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left Column: Comments (8 cols on lg) */}

        <div className="lg:col-span-8 space-y-6">





          {/* Task-Specific Comments & Collaboration Section */}

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">

            {(() => {

              const canCommentOnTask = Boolean(

                isAdmin ||

                isManager ||

                isTeamLead ||

                isTaskAssignedPerson ||

                isAssignedReviewer ||

                isAssignedTester ||

                (matchingProject && (

                  isProjectTeamMember(matchingProject, user) ||

                  isDesignatedProjectLead(matchingProject, user) ||

                  canUserCommentOnProject(matchingProject, user)

                )) ||

                !matchingProject

              );



              return (

                <TaskCommentSection

                  task={task}

                  currentUser={user}

                  canComment={canCommentOnTask}

                  comments={comments}

                  onPostComment={handlePostComment}

                  onDeleteComment={handleDeleteComment}

                  onEditComment={handleEditComment}

                  isPosting={isPosting}

                />

              );

            })()}

          </div>

        </div>



        {/* Right Column: Project Info, Reviewer Management, Assignee Progress & Meta (4 cols on lg) */}

        <div className="lg:col-span-4 space-y-6">

          {/* Project Details & Navigation Card */}

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">

            <div className="flex items-center justify-between">

              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Project Context</span>

              <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600">

                <FolderKanban className="w-4 h-4" />

              </div>

            </div>



            <div>

              <h4

                onClick={handleGoToProject}

                className={`text-sm font-medium text-slate-900 dark:text-slate-100 ${isProj ? 'cursor-pointer hover:text-primary-600 dark:hover:text-primary-400 transition-colors' : ''}`}

                title={isProj ? `View Project Details: ${pName}` : undefined}

              >

                {pName}

              </h4>

              {matchingProject?.lead && (

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">

                  Lead: <strong>{matchingProject.lead}</strong>

                </p>

              )}

            </div>



            {isProj && (

              <button

                type="button"

                onClick={handleGoToProject}

                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors border border-primary-200/80 dark:border-primary-800/80"

              >

                <span>View Full Project Details</span>

                <ArrowRight className="w-3.5 h-3.5" />

              </button>

            )}

          </div>



          {/* Task Progress Card with Spinning Orbital Animation */}

          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-4">

            {/* Top Row: Assigned Member & Update Button (Matching Image 1) */}

            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/60">

              <div className="flex items-center gap-2.5">

                <Avatar src={currentTask?.assigneeAvatar || task.assigneeAvatar} name={currentTask?.assignee || task.assignee} size="sm" />

                <div>

                  <span className="text-[10px] text-slate-400 block font-medium">Assigned Member</span>

                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{currentTask?.assignee || task.assignee || 'Unassigned'}</span>

                </div>

              </div>

              <div className="flex items-center gap-2">

                <span className="text-xs font-black text-cyan-600 dark:text-cyan-400">{taskProgress}%</span>

                {isTaskAssignedPerson && !['done', 'completed', 'delivered'].includes(String(currentTask?.status || task?.status || '').toLowerCase().trim()) && (

                  <button

                    type="button"

                    onClick={() => setIsProgressModalOpen(true)}

                    className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900 text-sky-600 dark:text-sky-400 border border-sky-200/80 dark:border-sky-800/80 transition-colors cursor-pointer"

                    title="Update Task Progress Percentage"

                  >

                    Update

                  </button>

                )}

              </div>

            </div>



            {/* Center: Spinning Orbital Circular Gauge (Matching Image 2) */}

            <div

              onClick={isTaskAssignedPerson ? () => setIsProgressModalOpen(true) : undefined}

              className={`flex flex-col items-center justify-center py-2 ${

                isTaskAssignedPerson ? 'cursor-pointer group/gauge' : ''

              }`}

              title={isTaskAssignedPerson ? 'Click to update task progress percentage' : undefined}

            >

              <SpinningProgressGauge

                value={taskProgress}

                label="COMPLETED"

                size="lg"

                className="transition-transform group-hover/gauge:scale-105 duration-300"

              />

            </div>



            

          </div>

        </div>

      </div>



      {stageAssignModalConfig && (

        <AssignStageModal

          isOpen={Boolean(stageAssignModalConfig)}

          onClose={() => setStageAssignModalConfig(null)}

          task={currentTask || task}

          targetStage={stageAssignModalConfig.targetStage}

          employees={employeesList}

          onConfirm={handleConfirmStageAssign}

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



      {/* Review / Testing Feedback Modal Popup */}

      <Modal

        isOpen={Boolean(reviewModalConfig)}

        onClose={() => {

          setReviewModalConfig(null);

          setReviewRemark('');

        }}

        title={`${reviewModalConfig?.stage === 'testing' ? 'Testing' : 'Review'} Action & Feedback`}

        maxWidth="max-w-lg"

      >

        <div className="space-y-4 font-sans text-xs">

          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">

            <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />

            <span className="font-semibold text-slate-800 dark:text-slate-200">

              Task: <strong>{task.title}</strong>

            </span>

          </div>



          <div className="space-y-1.5">

            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">

              Quick Remarks Presets:

            </label>

            <div className="flex flex-wrap gap-1.5">

              {(reviewModalConfig?.approved

                ? ['Testing Passed Cleanly', 'Working Good', 'Approved', 'Review Passed']

                : ['Request Changes', 'Needs Refactoring', 'Fix Bugs', 'Fix Standards']

              ).map((preset) => (

                <button

                  key={preset}

                  type="button"

                  onClick={() => setReviewRemark(preset)}

                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-950/40 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700"

                >

                  + {preset}

                </button>

              ))}

            </div>

          </div>



          <div className="space-y-1.5">

            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">

              Enter {reviewModalConfig?.stage === 'testing' ? 'Testing' : 'Review'} Description / Remarks:

            </label>

            <textarea

              autoFocus

              value={reviewRemark}

              onChange={(e) => setReviewRemark(e.target.value)}

              placeholder="Enter details, feedback, defect notes, or approval remarks..."

              rows={4}

              className="w-full text-xs p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"

            />

          </div>



          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">

            <Button

              variant="outline"

              size="md"

              disabled={isSubmittingReview}

              onClick={() => {

                setReviewModalConfig(null);

                setReviewRemark('');

              }}

            >

              Cancel

            </Button>

            <Button

              variant="primary"

              size="md"

              disabled={isSubmittingReview}

              onClick={handleConfirmModalSubmission}

            >

              {isSubmittingReview ? 'Submitting & Sending Mail...' : 'Submit & Send Mail'}

            </Button>

          </div>

        </div>

      </Modal>



      {isProgressModalOpen && (

        <TaskProgressModal

          isOpen={isProgressModalOpen}

          onClose={() => setIsProgressModalOpen(false)}

          task={currentTask || task}

          allTasks={allTasks}

          projectsList={projectsList}

          onProgressSaved={async (newProgress, updatedTask) => {

            setCurrentTask(updatedTask);

            if (onUpdateTask) {

              onUpdateTask(updatedTask);

            }

            if (onStatusChange && updatedTask.status && updatedTask.status !== task.status) {

              onStatusChange(updatedTask.id, updatedTask.status);

            }

          }}

        />

      )}



      {/* Confirm Delete Comment */}

      <ConfirmDialog

        isOpen={!!deletingCommentId}

        onClose={() => setDeletingCommentId(null)}

        onConfirm={handleConfirmDeleteComment}

        title="Delete Comment"

        message="Are you sure you want to delete this comment? This action cannot be undone."

        confirmText="Yes, Delete"

        variant="danger"

      />

    </div>

  );

};



export default TaskDetails;


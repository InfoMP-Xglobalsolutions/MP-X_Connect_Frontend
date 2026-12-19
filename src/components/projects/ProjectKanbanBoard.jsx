import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Calendar, CheckCircle2, Clock, Eye, Edit2, Trash2, ShieldCheck, FolderKanban, ArrowRight, MessageSquare, AlertTriangle } from '@/icons/pageIcons';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import Modal from '../common/Modal';
import ConfirmDialog from '../common/ConfirmDialog';
import Button from '../common/Button';
import ProjectCommentSection from './ProjectCommentSection';
import { formatCurrency } from '../../utils/formatCurrency';
import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { getPriorityBadgeProps, deduplicateComments, canUserCommentOnProject } from '../../utils/helpers';

export const ProjectKanbanBoard = ({
  projects = [],
  onView,
  onEdit,
  onDelete,
  onStatusChange,
}) => {
  const user = useSelector((state) => state.auth.user);
  const userRole = (user?.role || '').toUpperCase();
  const isLeadOrManager = ['TL', 'TEAM_LEAD', 'TEAM LEAD', 'MANAGER', 'LEAD', 'ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);

  const [restrictionAlert, setRestrictionAlert] = useState(null);
  const [activeCommentProject, setActiveCommentProject] = useState(null);
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [projectComments, setProjectComments] = useState([]);
  const [isPostingComment, setIsPostingComment] = useState(false);

  const columns = [
    { id: 'pending', title: 'Pending / On Hold', color: 'bg-amber-500' },
    { id: 'in_progress', title: 'In Progress', color: 'bg-primary-600' },
    { id: 'review', title: 'Review & Testing', color: 'bg-purple-500' },
    { id: 'completed', title: 'Completed', color: 'bg-emerald-500' },
  ];

  const handleStatusMove = (proj, targetStatus) => {
    const currentStatus = (proj.status || 'in_progress').toLowerCase();
    const uName = (user?.name || '').toLowerCase().trim();
    const uEmail = (user?.email || '').toLowerCase().trim();
    const uLogin = (user?.loginEmail || '').toLowerCase().trim();
    const isSuperAdmin = userRole === 'SUPER_ADMIN' || userRole === 'SUPERADMIN';
    const isAdminOrManager = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN', 'MANAGER', 'TL', 'TEAM_LEAD', 'TEAM LEAD'].includes(userRole);

    const lead = (proj.lead || '').toLowerCase().trim();
    const isProjectLead =
      (uName && lead.includes(uName)) ||
      (uEmail && lead.includes(uEmail)) ||
      (uLogin && lead.includes(uLogin)) ||
      (uName && uName.split(' ').some((t) => t.length > 2 && lead.includes(t)));

    const rev = (proj.reviewerName || proj.reviewer || '').toLowerCase().trim();
    const isProjectReviewer =
      (uName && rev.includes(uName)) ||
      (uEmail && rev.includes(uEmail)) ||
      (uLogin && rev.includes(uLogin)) ||
      (uName && uName.split(' ').some((t) => t.length > 2 && rev.includes(t)));

    // Rule 1: Admin, Manager, Team Lead, or Project Lead can move project from On Hold / In Progress to Review & Testing
    const isMovingToReview = targetStatus === 'review' && (currentStatus === 'in_progress' || currentStatus === 'inprogress' || currentStatus === 'pending' || currentStatus === 'on_hold');
    if (isMovingToReview) {
      const canMoveToReview = isSuperAdmin || isAdminOrManager || isProjectLead;
      if (!canMoveToReview) {
        setRestrictionAlert({
          title: 'Lead / Manager / Admin Permission Required',
          message: `Only Admin, Manager, Team Lead, or the designated Project Lead (${proj.lead || 'Unassigned'}) can move project "${proj.title}" from On Hold / In Progress to Review & Testing.`,
        });
        return;
      }
    }



    // Rule 2: Project can be closed / marked completed ONLY when all its tasks have status Completed
    if (targetStatus === 'completed' || targetStatus === 'done') {
      const pTitle = (proj.title || '').toLowerCase().trim();
      const pId = String(proj.id || proj.rawId || '').toLowerCase().trim();

      taskService.getTasks().then((allTasks) => {
        const projTasks = (allTasks || []).filter((t) => {
          const tProj = (t.projectName || t.project_association || '').toLowerCase().trim();
          const tProjId = String(t.projectId || t.project_id || '').toLowerCase().trim();
          return (pTitle && (tProj === pTitle || tProj.includes(pTitle))) || (pId && tProjId === pId);
        });

        const incomplete = projTasks.filter((t) => {
          const s = (t.status || '').toLowerCase().trim();
          return s !== 'done' && s !== 'completed';
        });

        if (incomplete.length > 0) {
          setRestrictionAlert({
            title: 'Project Closure Restricted',
            message: `Project "${proj.title}" cannot be marked as Completed because ${incomplete.length} associated task(s) are not yet Completed on the Kanban board. All project tasks must reach Completed status before closing the project.`,
          });
          return;
        }

        if (onStatusChange) onStatusChange(proj.id, targetStatus);
      }).catch(() => {
        if (onStatusChange) onStatusChange(proj.id, targetStatus);
      });
      return;
    }

    if (onStatusChange) {
      onStatusChange(proj.id, targetStatus);
    }
  };

  const handleOpenComments = async (proj) => {
    setActiveCommentProject(proj);
    try {
      const res = await projectService.getProjectComments(proj.rawId || proj.id);
      setProjectComments(Array.isArray(res) ? deduplicateComments(res) : []);
    } catch (e) {
      setProjectComments([]);
    }
  };

  const handlePostProjectComment = async ({ message, type, author, image_url }) => {
    if (!activeCommentProject) return;
    setIsPostingComment(true);
    try {
      const newComment = await projectService.createProjectComment(activeCommentProject.rawId || activeCommentProject.id, {
        author_name: author,
        message,
        comment_type: type,
        image_url,
      });
      setProjectComments((prev) => deduplicateComments([newComment || { id: Date.now(), author_name: author, message, comment_type: type, image_url }, ...prev]));
    } catch (err) {
      console.error('Failed to post comment:', err);
      // Fallback local update
      setProjectComments((prev) => deduplicateComments([{ id: Date.now(), author_name: author, message, comment_type: type, image_url }, ...prev]));
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleDeleteProjectComment = (commentId) => {
    setDeletingCommentId(commentId);
  };

  const handleConfirmDeleteComment = async () => {
    if (!activeCommentProject || !deletingCommentId) return;
    try {
      await projectService.deleteProjectComment(activeCommentProject.rawId || activeCommentProject.id, deletingCommentId);
      setProjectComments((prev) =>
        prev.filter(
          (c) => String(c.id || c.created_at || `${c.author_name || c.author}-${c.created_at || c.message}`) !== String(deletingCommentId)
        )
      );
    } catch (err) {
      console.error('Failed to delete comment:', err);
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleEditProjectComment = async (commentId, updatedData) => {
    if (!activeCommentProject) return;
    try {
      const nowIso = new Date().toISOString();
      const payload = {
        ...(typeof updatedData === 'string' ? { message: updatedData } : updatedData),
        is_edited: true,
        updated_at: (updatedData && updatedData.updated_at) || nowIso,
      };
      const res = await projectService.updateProjectComment(activeCommentProject.rawId || activeCommentProject.id, commentId, payload, activeCommentProject);
      setProjectComments((prev) =>
        prev.map((c) => {
          const match = String(c.id || c.created_at || `${c.author_name || c.author}-${c.created_at || c.message}`) === String(commentId);
          if (match) {
            return {
              ...c,
              ...payload,
              ...(res && typeof res === 'object' ? res : {}),
              updated_at: res?.updated_at || payload.updated_at,
              is_edited: true,
            };
          }
          return c;
        })
      );
    } catch (err) {
      console.error('Failed to update comment:', err);
      throw err;
    }
  };

  const getColumnProjects = (colId) => {
    return projects.filter((p) => {
      if (p.isClosed || p.status === 'closed') return false;
      const s = (p.status || 'in_progress').toLowerCase();
      if (colId === 'pending') return s === 'pending' || s === 'on_hold';
      if (colId === 'in_progress') return s === 'in_progress' || s === 'inprogress';
      if (colId === 'review') return s === 'review' || s === 'qa' || s.includes('review') || s.includes('qa');
      if (colId === 'completed') return s === 'completed' || s === 'done';
      return false;
    });
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
      {columns.map((column) => {
        const colProjects = getColumnProjects(column.id);
        return (
          <div
            key={column.id}
            className="rounded-2xl bg-slate-100/70 dark:bg-slate-900/60 p-4 border border-slate-200/80 dark:border-slate-800/80 space-y-4 min-h-[500px]"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-medium uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {column.title}
                </h3>
              </div>
              <span className="px-2 py-0.5 text-xs font-extrabold rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {colProjects.length}
              </span>
            </div>

            {/* Project Cards in Column */}
            <div className="space-y-3">
              {colProjects.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 text-center text-xs text-slate-400">
                  No projects in this stage
                </div>
              ) : (
                colProjects.map((proj) => {
                  const revName = proj.reviewerName || proj.reviewer || 'Unassigned';
                  return (
                    <div
                      key={proj.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 shadow-sm hover:shadow-md transition-all space-y-3 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-slate-400">{proj.id}</span>
                          <h4
                            onClick={() => onView && onView(proj)}
                            className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 cursor-pointer transition-colors"
                          >
                            {proj.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 truncate">{proj.client}</p>
                        </div>
                        {(() => {
                          const pProps = getPriorityBadgeProps(proj.priority);
                          return (
                            <Badge
                              variant={pProps.variant}
                              size="sm"
                              className={pProps.className}
                            >
                              {proj.priority || 'medium'}
                            </Badge>
                          );
                        })()}
                      </div>

                      {/* Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Progress</span>
                          <span className="font-bold text-slate-700 dark:text-slate-200">{proj.progress || 0}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              proj.progress === 100
                                ? 'bg-emerald-500'
                                : proj.progress > 50
                                ? 'bg-primary-600'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${proj.progress || 0}%` }}
                          />
                        </div>
                      </div>

                      {/* Lead & Reviewer Info */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between text-slate-500">
                          <div className="flex items-center gap-1.5">
                            <Avatar name={proj.lead} size="xs" />
                            <span className="truncate max-w-[100px] font-medium">{proj.lead}</span>
                          </div>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{formatCurrency(proj.budget, 'INR', true)}</span>
                        </div>

                      </div>

                      {/* Quick Move Status Actions */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-1">
                        {canUserCommentOnProject(proj, user) && (
                          <button
                            type="button"
                            onClick={() => handleOpenComments(proj)}
                            className="text-[10px] px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1"
                          >
                            <MessageSquare className="w-3 h-3 text-primary-500" />
                            Comment / @Mention
                          </button>
                        )}

                        {column.id !== 'completed' && onStatusChange && (
                          <div className="flex flex-wrap items-center gap-1">
                            {column.id !== 'pending' && (
                              <button
                                type="button"
                                onClick={() => handleStatusMove(proj, 'pending')}
                                className="text-[10px] px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-200"
                              >
                                Hold
                              </button>
                            )}
                            {column.id !== 'in_progress' && (
                              <button
                                type="button"
                                onClick={() => handleStatusMove(proj, 'in_progress')}
                                className="text-[10px] px-2 py-1 rounded bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 font-semibold hover:bg-primary-100"
                              >
                                In Progress
                              </button>
                            )}
                            {column.id !== 'review' && (
                              <button
                                type="button"
                                onClick={() => handleStatusMove(proj, 'review')}
                                className="text-[10px] px-2 py-1 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 font-semibold hover:bg-purple-100"
                              >
                                Review & Testing
                              </button>
                            )}
                            {column.id !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => handleStatusMove(proj, 'completed')}
                                className="text-[10px] px-2 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-100"
                              >
                                Complete
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}

      {/* Restriction Alert Modal */}
      <Modal
        isOpen={!!restrictionAlert}
        onClose={() => setRestrictionAlert(null)}
        title={restrictionAlert?.title || 'Permission Restricted'}
        subtitle="Reviewer approval required for this stage transition"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">{restrictionAlert?.message}</p>
          </div>
          <div className="flex justify-end pt-2">
            <Button variant="primary" size="sm" onClick={() => setRestrictionAlert(null)}>
              Understand
            </Button>
          </div>
        </div>
      </Modal>

      {/* Comments & Mentions Modal */}
      <Modal
        isOpen={!!activeCommentProject}
        onClose={() => setActiveCommentProject(null)}
        title={`Collaboration & @Mentions — ${activeCommentProject?.title}`}
        subtitle={`Reviewer: ${activeCommentProject?.reviewerName || activeCommentProject?.reviewer || 'Unassigned'} • Lead: ${activeCommentProject?.lead || 'Unassigned'}`}
      >
        <ProjectCommentSection
          project={activeCommentProject}
          currentUser={user}
          canComment={canUserCommentOnProject(activeCommentProject, user)}
          comments={deduplicateComments(projectComments)}
          onPostComment={handlePostProjectComment}
          onDeleteComment={handleDeleteProjectComment}
          onEditComment={handleEditProjectComment}
          isPosting={isPostingComment}
        />
      </Modal>

      {/* Confirm Delete Comment */}
      <ConfirmDialog
        isOpen={!!deletingCommentId}
        onClose={() => setDeletingCommentId(null)}
        onConfirm={handleConfirmDeleteComment}
        title="Delete Comment"
        message="Are you sure you want to delete this project comment? This action cannot be undone."
        confirmText="Yes, Delete"
        variant="danger"
      />
    </div>
  );
};

export default ProjectKanbanBoard;

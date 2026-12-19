import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Shield,
  UserPlus,
  UserMinus,
  Trash2,
  LogOut,
  Search,
  Loader2,
  AlertCircle,
  Building,
  Mail,
  Calendar,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import ConfirmDialog from '../common/ConfirmDialog';
import messageService from '../../services/messageService';

export const GroupInfoModal = ({
  isOpen,
  onClose,
  groupId,
  conversation,
  currentUserId,
  currentUserName,
  isSuperAdmin = false,
  onGroupUpdated,
  onExitGroup,
  onDeleteConversation,
  onAddMemberClick,
}) => {
  const [groupDetails, setGroupDetails] = useState(conversation || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchMemberQuery, setSearchMemberQuery] = useState('');

  // Confirmation dialog states
  const [isConfirmExitOpen, setIsConfirmExitOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [isConfirmRemoveOpen, setIsConfirmRemoveOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (isOpen && (groupId || conversation?.id)) {
      const gid = groupId || conversation?.id;
      loadGroupData(gid);
      setSearchMemberQuery('');
      setError(null);
    }
  }, [isOpen, groupId, conversation]);

  const loadGroupData = async (gid) => {
    if (!gid) return;
    setLoading(true);
    setError(null);
    try {
      const data = await messageService.getGroupDetails(gid, currentUserId);
      setGroupDetails(data);
    } catch (err) {
      console.warn('Could not fetch fresh group details, falling back to active conversation:', err);
      // Fallback to existing conversation prop
      if (conversation) {
        setGroupDetails(conversation);
      } else {
        setError(err?.response?.data?.detail || err?.message || 'Failed to load group details.');
      }
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = useMemo(() => {
    if (isSuperAdmin) return true;
    if (groupDetails?.isAdmin || groupDetails?.is_admin) return true;
    if (groupDetails?.myRole === 'admin' || groupDetails?.my_role === 'admin') return true;

    const cid = String(currentUserId || '').toLowerCase();
    const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0'];
    if (adminAliases.includes(cid)) return true;

    if (groupDetails?.createdBy && String(groupDetails.createdBy).toLowerCase() === cid) return true;
    if (groupDetails?.created_by && String(groupDetails.created_by).toLowerCase() === cid) return true;

    const myMember = groupDetails?.members?.find(
      (m) =>
        String(m.id || m.employee_id || m.employeeId || m.userId).toLowerCase() === cid
    );
    if (myMember && myMember.role === 'admin') return true;

    return false;
  }, [groupDetails, currentUserId, isSuperAdmin]);

  const filteredMembers = useMemo(() => {
    const list = groupDetails?.members || [];
    if (!searchMemberQuery.trim()) return list;
    const q = searchMemberQuery.toLowerCase();
    return list.filter((m) => {
      const nameMatch = m.name?.toLowerCase().includes(q) || m.userName?.toLowerCase().includes(q);
      const roleMatch = m.job_role?.toLowerCase().includes(q) || m.jobRole?.toLowerCase().includes(q);
      const deptMatch = m.department?.toLowerCase().includes(q);
      const idMatch = String(m.id || m.employee_id || '').toLowerCase().includes(q);
      return nameMatch || roleMatch || deptMatch || idMatch;
    });
  }, [groupDetails?.members, searchMemberQuery]);

  const handleConfirmRemoveMember = async () => {
    if (!memberToRemove) return;
    setActionLoading(true);
    setError(null);
    try {
      const memberId = memberToRemove.employee_id || memberToRemove.id || memberToRemove.userId;
      const gid = groupDetails?.id || groupId;
      await messageService.removeGroupMember(gid, memberId, currentUserId);
      setIsConfirmRemoveOpen(false);
      setMemberToRemove(null);
      if (onGroupUpdated) await onGroupUpdated();
      await loadGroupData(gid);
    } catch (err) {
      console.error('Failed to remove member:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to remove member from group.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmExit = async () => {
    const gid = groupDetails?.id || groupId;
    if (!gid) return;
    setActionLoading(true);
    try {
      if (onExitGroup) {
        await onExitGroup(gid);
      } else {
        await messageService.exitGroup(gid, currentUserId);
      }
      setIsConfirmExitOpen(false);
      onClose();
    } catch (err) {
      console.error('Failed to exit group:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to exit group.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDeleteConversation = async () => {
    const gid = groupDetails?.id || groupId;
    if (!gid) return;
    setActionLoading(true);
    try {
      if (onDeleteConversation) {
        await onDeleteConversation(gid);
      } else {
        await messageService.deleteConversation(gid, currentUserId);
      }
      setIsConfirmDeleteOpen(false);
      onClose();
    } catch (err) {
      console.error('Failed to delete conversation:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to delete conversation.');
    } finally {
      setActionLoading(false);
    }
  };

  const memberCount = groupDetails?.members?.length || groupDetails?.member_count || 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Group Info"
      size="md"
    >
      <div className="flex flex-col max-h-[80vh] overflow-hidden -mx-6 -my-4">
        {/* Scrollable Container */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center gap-2.5 text-rose-700 dark:text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="flex-1">{error}</span>
            </div>
          )}

          {/* Group Header Profile Card */}
          <div className="flex flex-col items-center text-center p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="w-20 h-20 rounded-full bg-[#EEF4FF] dark:bg-[#1e2d5a] text-[#3155D9] dark:text-blue-400 flex items-center justify-center border-2 border-[#D6E4FF] dark:border-[#2b417c] shadow-sm mb-3">
              <Users className="w-10 h-10" />
            </div>

            <h3 className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 truncate max-w-full">
              {groupDetails?.name || 'Group Chat'}
            </h3>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span className="px-2 py-0.5 rounded-full bg-[#EEF4FF] text-[#3155D9] dark:bg-[#1e2d5a]/80 dark:text-blue-300 font-semibold text-[10px] border border-[#D6E4FF] dark:border-[#2b417c]">
                Group
              </span>
              <span>•</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {memberCount} {memberCount === 1 ? 'member' : 'members'}
              </span>
            </div>

            {groupDetails?.created_at && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Created {new Date(groupDetails.created_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
              </p>
            )}
          </div>

          {/* Members Section Header & Add Action */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Members ({memberCount})
              </span>

              {/* Add member button */}
              <button
                type="button"
                onClick={() => {
                  if (onAddMemberClick) onAddMemberClick(groupDetails);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#EEF4FF] hover:bg-[#D6E4FF] text-[#3155D9] dark:bg-[#1e2d5a] dark:hover:bg-[#2b417c] dark:text-blue-300 transition-colors shadow-2xs"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add member</span>
              </button>
            </div>

            {/* In-modal Member Search */}
            {memberCount > 4 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search members..."
                  value={searchMemberQuery}
                  onChange={(e) => setSearchMemberQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#3155D9]"
                />
              </div>
            )}

            {/* Member List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 shadow-2xs">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin text-[#3155D9] mb-1.5" />
                  <span className="text-xs">Loading members...</span>
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  No members match your search
                </div>
              ) : (
                filteredMembers.map((member) => {
                  const mId = String(member.id || member.employee_id || member.employeeId || member.userId || '');
                  const isCurrent =
                    mId.toLowerCase() === String(currentUserId || '').toLowerCase() ||
                    (isAdmin && ['admin', 'admin_01', '0'].includes(mId.toLowerCase()) && ['admin', 'admin_01', '0'].includes(String(currentUserId || '').toLowerCase()));
                  const isMemberAdmin = member.role === 'admin';

                  return (
                    <div
                      key={mId || member.name}
                      className="flex items-center justify-between p-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar src={member.avatar} name={member.name || member.userName} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {member.name || member.userName || 'Member'}
                            </p>
                            {isCurrent && (
                              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                                (You)
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {member.job_role && <span className="truncate">{member.job_role}</span>}
                            {member.department && (
                              <>
                                <span>•</span>
                                <span className="truncate">{member.department}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isMemberAdmin && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <Shield className="w-2.5 h-2.5" />
                            Admin
                          </span>
                        )}

                        {/* Remove Member button (Admin only, cannot remove self) */}
                        {isAdmin && !isCurrent && (
                          <button
                            type="button"
                            onClick={() => {
                              setMemberToRemove(member);
                              setIsConfirmRemoveOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title={`Remove ${member.name || 'member'} from group`}
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Danger Zone Actions */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            {/* Exit group button */}
            <button
              type="button"
              onClick={() => setIsConfirmExitOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/70 hover:bg-rose-100/80 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 border border-rose-200/60 dark:border-rose-900/40 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit group</span>
            </button>

            {/* Delete conversation button */}
            <button
              type="button"
              onClick={() => setIsConfirmDeleteOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete conversation</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialogs */}
      {/* 1. Remove Member Confirmation */}
      <ConfirmDialog
        isOpen={isConfirmRemoveOpen}
        onClose={() => {
          setIsConfirmRemoveOpen(false);
          setMemberToRemove(null);
        }}
        onConfirm={handleConfirmRemoveMember}
        title="Remove member?"
        message={`Are you sure you want to remove ${memberToRemove?.name || 'this member'} from the group?`}
        confirmText="Remove"
        cancelText="Cancel"
        variant="danger"
      />

      {/* 2. Exit Group Confirmation */}
      <ConfirmDialog
        isOpen={isConfirmExitOpen}
        onClose={() => setIsConfirmExitOpen(false)}
        onConfirm={handleConfirmExit}
        title="Exit group?"
        message="Are you sure you want to exit this group?"
        confirmText="Exit group"
        cancelText="Cancel"
        variant="danger"
      />

      {/* 3. Delete Conversation Confirmation */}
      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        onClose={() => setIsConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDeleteConversation}
        title="Delete conversation?"
        message="Are you sure you want to delete this conversation? This action cannot be revert back."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </Modal>
  );
};

export default GroupInfoModal;

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Users,
  Shield,
  Edit2,
  Trash2,
  LogOut,
  UserPlus,
  X,
  Check,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
  Building,
  Mail,
  Search,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import ConfirmDialog from '../common/ConfirmDialog';
import messageService from '../../services/messageService';

export const CommunityInfoModal = ({
  isOpen,
  onClose,
  communityId,
  currentUserId,
  currentUserName,
  isSuperAdmin = false,
  onCommunityUpdated,
  onCommunityDeleted,
  onCommunityLeft,
}) => {
  const [community, setCommunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit State (Admin only)
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageFile, setEditImageFile] = useState(null);
  const [editImagePreview, setEditImagePreview] = useState(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const fileInputRef = useRef(null);

  // Add Member State (Admin only)
  const [isAddingMembers, setIsAddingMembers] = useState(false);
  const [allEmployees, setAllEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [selectedAddMemberIds, setSelectedAddMemberIds] = useState([]);
  const [addSearchQuery, setAddSearchQuery] = useState('');
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Dialog States
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isConfirmLeaveOpen, setIsConfirmLeaveOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [isConfirmRemoveOpen, setIsConfirmRemoveOpen] = useState(false);

  // Member search in info modal
  const [memberSearchQuery, setMemberSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen && communityId) {
      loadCommunityDetails();
      setIsEditing(false);
      setIsAddingMembers(false);
      setSelectedAddMemberIds([]);
      setMemberSearchQuery('');
      setError(null);
    }
  }, [isOpen, communityId]);

  const loadCommunityDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await messageService.getCommunityDetails(communityId, currentUserId);
      setCommunity(data);
      setEditName(data.name || '');
      setEditDescription(data.description || '');
      setEditImagePreview(data.image || null);
    } catch (err) {
      console.error('Failed to load community details:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to load community information.');
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = useMemo(() => {
    if (!community) return false;
    if (isSuperAdmin) return true;
    if (community.isAdmin || community.is_admin) return true;
    if (community.myRole === 'admin' || community.my_role === 'admin') return true;
    const cid = String(currentUserId || '').toLowerCase();
    const adminAliases = ['admin', 'admin_01', 'super_admin', 'superadmin', '0'];
    if (adminAliases.includes(cid)) return true;
    if (community.createdBy && String(community.createdBy).toLowerCase() === cid) return true;
    return false;
  }, [community, currentUserId, isSuperAdmin]);

  const membersList = useMemo(() => {
    if (!community?.members) return [];
    if (!memberSearchQuery.trim()) return community.members;
    const q = memberSearchQuery.toLowerCase();
    return community.members.filter(
      (m) =>
        m.user_name?.toLowerCase().includes(q) ||
        m.job_role?.toLowerCase().includes(q) ||
        m.department?.toLowerCase().includes(q) ||
        m.user_id?.toLowerCase().includes(q)
    );
  }, [community?.members, memberSearchQuery]);

  const handleStartAddMembers = async () => {
    setIsAddingMembers(true);
    try {
      setLoadingEmployees(true);
      const data = await messageService.getRecipients();
      setAllEmployees(data);
    } catch (err) {
      console.error('Failed to load employees for adding:', err);
    } finally {
      setLoadingEmployees(false);
    }
  };

  const candidateEmployeesToAdd = useMemo(() => {
    if (!allEmployees.length || !community?.members) return [];
    const currentMemberUserIds = new Set(
      community.members.map((m) => String(m.user_id).toLowerCase())
    );
    return allEmployees.filter((emp) => {
      const id = String(emp.id).toLowerCase();
      const empId = String(emp.employeeId || '').toLowerCase();
      if (currentMemberUserIds.has(id) || currentMemberUserIds.has(empId)) {
        return false;
      }
      if (addSearchQuery.trim()) {
        const q = addSearchQuery.toLowerCase();
        return (
          emp.name?.toLowerCase().includes(q) ||
          emp.role?.toLowerCase().includes(q) ||
          emp.department?.toLowerCase().includes(q) ||
          emp.email?.toLowerCase().includes(q) ||
          emp.employeeId?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allEmployees, community?.members, addSearchQuery]);

  const toggleAddMember = (empId) => {
    const strId = String(empId);
    setSelectedAddMemberIds((prev) =>
      prev.includes(strId) ? prev.filter((id) => id !== strId) : [...prev, strId]
    );
  };

  const handleSaveAddMembers = async () => {
    if (selectedAddMemberIds.length === 0) return;
    try {
      setIsSubmittingAdd(true);
      const updated = await messageService.addCommunityMembers(
        communityId,
        selectedAddMemberIds,
        currentUserId
      );
      setCommunity(updated);
      setIsAddingMembers(false);
      setSelectedAddMemberIds([]);
      if (onCommunityUpdated) onCommunityUpdated(updated);
    } catch (err) {
      console.error('Failed to add members:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to add members');
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file.');
        return;
      }
      setEditImageFile(file);
      setEditImagePreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleSaveCommunityEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) {
      setError('Community name cannot be empty.');
      return;
    }
    try {
      setIsSavingEdit(true);
      let uploadedImageUrl = community?.image;

      if (editImageFile) {
        const uploadRes = await messageService.uploadAttachment(editImageFile);
        uploadedImageUrl = uploadRes?.attachment_url || uploadRes?.url || null;
      }

      const updated = await messageService.updateCommunity(communityId, {
        name: editName.trim(),
        description: editDescription.trim() || null,
        image: uploadedImageUrl,
        currentUserId,
      });

      setCommunity(updated);
      setIsEditing(false);
      setEditImageFile(null);
      if (onCommunityUpdated) onCommunityUpdated(updated);
    } catch (err) {
      console.error('Failed to update community:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to update community.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      await messageService.removeCommunityMember(communityId, memberToRemove.user_id, currentUserId);
      setCommunity((prev) => ({
        ...prev,
        member_count: Math.max(0, (prev?.member_count || 1) - 1),
        members: prev?.members?.filter((m) => m.id !== memberToRemove.id) || [],
      }));
      if (onCommunityUpdated) {
        onCommunityUpdated({
          ...community,
          member_count: Math.max(0, (community?.member_count || 1) - 1),
          members: community?.members?.filter((m) => m.id !== memberToRemove.id) || [],
        });
      }
    } catch (err) {
      console.error('Failed to remove member:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to remove member.');
    } finally {
      setIsConfirmRemoveOpen(false);
      setMemberToRemove(null);
    }
  };

  const handleConfirmDeleteCommunity = async () => {
    try {
      setIsConfirmDeleteOpen(false);
      onClose();
      if (onCommunityDeleted) {
        await onCommunityDeleted(communityId);
      } else {
        await messageService.deleteCommunity(communityId, currentUserId);
      }
    } catch (err) {
      console.error('Failed to delete community:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to delete community.');
    }
  };

  const handleConfirmLeaveCommunity = async () => {
    try {
      setIsConfirmLeaveOpen(false);
      onClose();
      if (onCommunityLeft) {
        await onCommunityLeft(communityId);
      } else {
        await messageService.leaveCommunity(communityId, currentUserId);
      }
    } catch (err) {
      console.error('Failed to leave community:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to leave community.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Community Info"
      subtitle={community ? `${community.name} • ${community.member_count || community.members?.length || 0} members` : ''}
      maxWidth="max-w-xl"
    >
      <div className="flex flex-col h-full max-h-[75vh] space-y-4 p-1">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800 animate-fade-in shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError(null)} className="p-0.5 hover:bg-rose-100 rounded">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-600 mb-2" />
            <p className="text-xs">Loading community details...</p>
          </div>
        ) : community ? (
          <>
            {/* Header & Details / Edit View */}
            {isEditing ? (
              <form onSubmit={handleSaveCommunityEdit} className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-xs font-medium text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Edit2 className="w-3.5 h-3.5 text-emerald-600" />
                    Edit Community Settings
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="edit-community-image"
                  />
                  <label
                    htmlFor="edit-community-image"
                    className="relative w-14 h-14 rounded-2xl overflow-hidden border-2 border-dashed border-emerald-500/80 bg-white dark:bg-slate-900 flex flex-col items-center justify-center text-slate-400 cursor-pointer group shrink-0"
                  >
                    {editImagePreview ? (
                      <img src={editImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-emerald-600 group-hover:scale-110 transition-transform" />
                    )}
                  </label>

                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Community name"
                      required
                      maxLength={100}
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100 font-bold"
                    />
                    <input
                      type="text"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Community description"
                      maxLength={250}
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingEdit || !editName.trim()}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isSavingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-start justify-between gap-3 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  {community.image ? (
                    <img
                      src={community.image}
                      alt={community.name}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500/40 shadow-xs shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border-2 border-emerald-500/40 shrink-0 shadow-xs">
                      <Users className="w-7 h-7" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {community.name}
                      </h3>
                      <span className="px-1.5 py-0.2 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800 shrink-0">
                        Community
                      </span>
                    </div>
                    {community.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {community.description}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">
                      {community.member_count || community.members?.length || 0} members
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-600 border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors shrink-0"
                    title="Edit Community Info"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {/* Add Members Section (Admin Only) */}
            {isAdmin && isAddingMembers ? (
              <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-800/60 space-y-2 shrink-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-emerald-600" />
                    Add New Members ({selectedAddMemberIds.length} selected)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingMembers(false);
                      setSelectedAddMemberIds([]);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={addSearchQuery}
                    onChange={(e) => setAddSearchQuery(e.target.value)}
                    placeholder="Search employees to add..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                  {loadingEmployees ? (
                    <div className="p-4 text-center text-xs text-slate-400">Loading directory...</div>
                  ) : candidateEmployeesToAdd.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">No available employees to add</div>
                  ) : (
                    candidateEmployeesToAdd.map((emp) => {
                      const isSel = selectedAddMemberIds.includes(String(emp.id));
                      return (
                        <div
                          key={emp.id}
                          onClick={() => toggleAddMember(emp.id)}
                          className={`p-2 flex items-center justify-between text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                            isSel ? 'bg-emerald-50 dark:bg-emerald-950/40' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar src={emp.avatar} name={emp.name} size="xs" />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{emp.name}</p>
                              <p className="text-[10px] text-slate-400 truncate">{emp.role} • {emp.department}</p>
                            </div>
                          </div>
                          <div className={`w-4 h-4 rounded flex items-center justify-center border ${isSel ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'}`}>
                            {isSel && <Check className="w-3 h-3 stroke-[2.5]" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingMembers(false);
                      setSelectedAddMemberIds([]);
                    }}
                    className="px-3 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-200 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAddMembers}
                    disabled={selectedAddMemberIds.length === 0 || isSubmittingAdd}
                    className="px-3 py-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-2xs flex items-center gap-1.5"
                  >
                    {isSubmittingAdd ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserPlus className="w-3 h-3" />}
                    <span>Add Selected</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* Members List Header & Search */}
            <div className="space-y-2 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between shrink-0">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Members ({community.member_count || community.members?.length || 0})
                </span>

                {isAdmin && !isAddingMembers && (
                  <button
                    type="button"
                    onClick={handleStartAddMembers}
                    className="px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 dark:hover:bg-emerald-900/60 rounded-lg transition-colors flex items-center gap-1 border border-emerald-200 dark:border-emerald-800"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Members</span>
                  </button>
                )}
              </div>

              <div className="relative shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={memberSearchQuery}
                  onChange={(e) => setMemberSearchQuery(e.target.value)}
                  placeholder="Filter community members..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* Members Scrollable Stream */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl min-h-[140px]">
                {membersList.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No members match your filter
                  </div>
                ) : (
                  membersList.map((m) => {
                    const isMemberAdmin = m.role === 'admin';
                    const isSelf = String(m.user_id).toLowerCase() === String(currentUserId || '').toLowerCase();
                    const isCreator = community.createdBy && String(community.createdBy).toLowerCase() === String(m.user_id).toLowerCase();

                    return (
                      <div
                        key={m.id || m.user_id}
                        className="p-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar src={m.avatar} name={m.user_name} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                {m.user_name}
                              </span>
                              {isSelf && (
                                <span className="text-[10px] text-slate-400 font-medium">
                                  (You)
                                </span>
                              )}
                              {isMemberAdmin ? (
                                <span className="px-1.5 py-0.2 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[9px] font-bold border border-emerald-200 dark:border-emerald-800 flex items-center gap-0.5 shrink-0">
                                  <Shield className="w-2.5 h-2.5" />
                                  Admin
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[9px] font-medium shrink-0">
                                  Member
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                              <span className="truncate">{m.job_role || m.role}</span>
                              {m.department && (
                                <>
                                  <span>•</span>
                                  <span className="truncate">{m.department}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Admin Action: Remove Member */}
                        {isAdmin && !isCreator && !isSelf && (
                          <button
                            type="button"
                            onClick={() => {
                              setMemberToRemove(m);
                              setIsConfirmRemoveOpen(true);
                            }}
                            className="p-1 px-2 text-[11px] font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors border border-transparent hover:border-rose-200 shrink-0"
                            title={`Remove ${m.user_name} from community`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Footer / Danger Zone */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => setIsConfirmDeleteOpen(true)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex items-center gap-1.5 border border-rose-200 dark:border-rose-900/60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Community</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmLeaveOpen(true)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors flex items-center gap-1.5 border border-rose-200 dark:border-rose-900/60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Leave Community</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </>
        ) : null}
      </div>

      {/* Remove Member Confirmation */}
      <ConfirmDialog
        isOpen={isConfirmRemoveOpen}
        onClose={() => {
          setIsConfirmRemoveOpen(false);
          setMemberToRemove(null);
        }}
        onConfirm={handleConfirmRemoveMember}
        title="Remove Member from Community?"
        message={`Are you sure you want to remove ${memberToRemove?.user_name || 'this member'} from the community?`}
        confirmText="Remove"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Leave Community Confirmation */}
      <ConfirmDialog
        isOpen={isConfirmLeaveOpen}
        onClose={() => setIsConfirmLeaveOpen(false)}
        onConfirm={handleConfirmLeaveCommunity}
        title="Are you sure you want to leave this community?"
        message="You will no longer receive updates or messages from this community. You will need an administrator to re-add you."
        confirmText="Leave"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Delete Community Confirmation */}
      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        onClose={() => setIsConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDeleteCommunity}
        title="Are you sure you want to delete this community?"
        message="This will permanently delete the community, its discussion channels, and all shared messages and files. This action cannot be revert back."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </Modal>
  );
};

export default CommunityInfoModal;

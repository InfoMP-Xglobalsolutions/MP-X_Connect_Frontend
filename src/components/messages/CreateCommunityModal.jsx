import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Users,
  UsersRound,
  MessageSquare,
  Image as ImageIcon,
  Building,
  Mail,
  AlertCircle,
  Check,
  X,
  Loader2,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import messageService from '../../services/messageService';

export const CreateCommunityModal = ({
  isOpen,
  onClose,
  onCreateCommunity,
  currentUserId,
  currentUserName,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Tab State: 'members' | 'groups'
  const [selectionTab, setSelectionTab] = useState('members');

  // Members State
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');

  // Groups State
  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);

  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setImageFile(null);
      setImagePreview(null);
      setSelectedMemberIds([]);
      setSelectedGroupIds([]);
      setSearchQuery('');
      setSelectedDept('All');
      setSelectionTab('members');
      setError(null);
      setIsSubmitting(false);
      loadEmployees();
      loadGroups();
    }
  }, [isOpen]);

  const loadEmployees = async () => {
    try {
      setLoadingEmployees(true);
      setError(null);
      const data = await messageService.getRecipients();
      setEmployees(data || []);
    } catch (err) {
      console.error('Failed to load employees for community creation:', err);
      setError('Unable to load employee directory. Please try again.');
    } finally {
      setLoadingEmployees(false);
    }
  };

  const loadGroups = async () => {
    try {
      setLoadingGroups(true);
      const data = await messageService.getGroups(currentUserId);
      setGroups(data || []);
    } catch (err) {
      console.error('Failed to load groups for community creation:', err);
      // Non-fatal fallback
      setGroups([]);
    } finally {
      setLoadingGroups(false);
    }
  };

  const departments = useMemo(() => {
    const set = new Set();
    employees.forEach((e) => {
      if (e.department && e.department.trim()) {
        set.add(e.department.trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [employees]);

  // Filtered employees for Members tab
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      // Exclude current user from candidate list (creator is automatically admin)
      if (currentUserId && String(emp.id).toLowerCase() === String(currentUserId).toLowerCase()) {
        return false;
      }
      if (currentUserId && String(emp.employeeId).toLowerCase() === String(currentUserId).toLowerCase()) {
        return false;
      }

      // Department filter
      if (selectedDept !== 'All' && emp.department !== selectedDept) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const nameMatch = emp.name?.toLowerCase().includes(query);
        const roleMatch = emp.role?.toLowerCase().includes(query);
        const deptMatch = emp.department?.toLowerCase().includes(query);
        const emailMatch = emp.email?.toLowerCase().includes(query);
        const idMatch = emp.employeeId?.toLowerCase().includes(query);
        return Boolean(nameMatch || roleMatch || deptMatch || emailMatch || idMatch);
      }

      return true;
    });
  }, [employees, currentUserId, selectedDept, searchQuery]);

  // Filtered groups for Groups tab
  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;
    const query = searchQuery.toLowerCase();
    return groups.filter((g) => {
      const nameMatch = g.name?.toLowerCase().includes(query);
      const memberMatch = Array.isArray(g.members) && g.members.some(
        (m) => (m.employee_name || m.name)?.toLowerCase().includes(query)
      );
      return Boolean(nameMatch || memberMatch);
    });
  }, [groups, searchQuery]);

  const selectedEmployeesList = useMemo(() => {
    return employees.filter((emp) => selectedMemberIds.includes(String(emp.id)));
  }, [employees, selectedMemberIds]);

  const selectedGroupsList = useMemo(() => {
    return groups.filter((g) => selectedGroupIds.includes(String(g.id)));
  }, [groups, selectedGroupIds]);

  const toggleMember = (empId) => {
    const strId = String(empId);
    setSelectedMemberIds((prev) =>
      prev.includes(strId) ? prev.filter((id) => id !== strId) : [...prev, strId]
    );
  };

  const toggleGroup = (groupId) => {
    const strId = String(groupId);
    setSelectedGroupIds((prev) =>
      prev.includes(strId) ? prev.filter((id) => id !== strId) : [...prev, strId]
    );
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file (PNG, JPG, WEBP).');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Community image cannot exceed 5MB.');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Community Name is required.');
      return;
    }

    if (selectedMemberIds.length === 0 && selectedGroupIds.length === 0) {
      setError('Please select at least one member or group for the community.');
      return;
    }

    try {
      setIsSubmitting(true);
      let uploadedImageUrl = null;

      // Upload community image if selected
      if (imageFile) {
        setIsUploadingImage(true);
        const uploadRes = await messageService.uploadAttachment(imageFile);
        uploadedImageUrl = uploadRes?.attachment_url || uploadRes?.url || null;
        setIsUploadingImage(false);
      }

      if (onCreateCommunity) {
        await onCreateCommunity({
          name: trimmedName,
          description: description.trim() || null,
          image: uploadedImageUrl,
          memberIds: selectedMemberIds,
          groupIds: selectedGroupIds,
          createdBy: currentUserId,
          creatorName: currentUserName,
        });
      }
      onClose();
    } catch (err) {
      console.error('Failed to create community:', err);
      setError(err?.response?.data?.detail || err?.message || 'Failed to create community.');
    } finally {
      setIsSubmitting(false);
      setIsUploadingImage(false);
    }
  };

  const hasSelections = selectedMemberIds.length > 0 || selectedGroupIds.length > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Community"
      subtitle="Create a container for members and groups in your organization"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col h-full max-h-[75vh] space-y-4 p-1">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800 animate-fade-in shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Community Info Section */}
        <div className="space-y-3.5 bg-slate-50 dark:bg-slate-800/40 p-3.5 sm:p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-start gap-4">
            {/* Image Picker */}
            <div className="relative shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                id="community-image-upload"
              />
              {imagePreview ? (
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-emerald-500/80 shadow-md group">
                  <img
                    src={imagePreview}
                    alt="Community Preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove image"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="community-image-upload"
                  className="w-16 h-16 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col items-center justify-center text-slate-400 hover:text-emerald-600 hover:border-emerald-500 transition-colors cursor-pointer shadow-xs group"
                  title="Upload Community Image"
                >
                  <ImageIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  <span className="text-[9px] font-semibold mt-1">Photo</span>
                </label>
              )}
            </div>

            {/* Name & Description Inputs */}
            <div className="flex-1 space-y-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Community Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. MP-X Developers, Sales & Marketing"
                  required
                  maxLength={100}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100 placeholder-slate-400 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Description <span className="text-slate-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this community about?"
                  maxLength={250}
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100 placeholder-slate-400 font-normal"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Selected Items Summary & Distinct Chips */}
        <div className="space-y-2 shrink-0">
          <div className="flex items-center justify-between text-xs flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Members ({selectedMemberIds.length} selected)
              </span>
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <UsersRound className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Groups ({selectedGroupIds.length} selected)
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              You will automatically become Community Admin
            </span>
          </div>

          {selectedEmployeesList.length > 0 || selectedGroupsList.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
              {/* Group Chips - Distinctly styled */}
              {selectedGroupsList.map((grp) => (
                <span
                  key={grp.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/60 text-xs font-semibold text-blue-900 dark:text-blue-200 shadow-2xs animate-fade-in"
                >
                  <span className="px-1.5 py-0.2 text-[9px] uppercase font-bold tracking-wider rounded bg-blue-600 text-white">
                    Group
                  </span>
                  <UsersRound className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                  <span className="truncate max-w-[130px]">{grp.name}</span>
                  <span className="text-[10px] text-blue-500 font-normal">
                    ({grp.memberCount} {grp.memberCount === 1 ? 'member' : 'members'})
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleGroup(grp.id)}
                    className="p-0.5 rounded hover:bg-blue-200/60 dark:hover:bg-blue-900 text-blue-400 hover:text-rose-600 transition-colors"
                    title="Remove group"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {/* Member Chips - Distinctly styled */}
              {selectedEmployeesList.map((emp) => (
                <span
                  key={emp.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/60 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-2xs animate-fade-in"
                >
                  <span className="px-1.5 py-0.2 text-[9px] uppercase font-bold tracking-wider rounded bg-emerald-600 text-white">
                    Member
                  </span>
                  <Avatar src={emp.avatar} name={emp.name} size="xs" />
                  <span className="truncate max-w-[120px]">{emp.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleMember(emp.id)}
                    className="p-0.5 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors"
                    title="Remove member"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 italic px-1">
              No members or groups selected yet. Choose members or groups below.
            </p>
          )}
        </div>

        {/* Selection Options Tab Bar (Members vs Groups) */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectionTab('members');
              setSearchQuery('');
            }}
            className={`pb-2 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              selectionTab === 'members'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Select Members</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                selectedMemberIds.length > 0
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {selectedMemberIds.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectionTab('groups');
              setSearchQuery('');
            }}
            className={`pb-2 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              selectionTab === 'groups'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <UsersRound className="w-4 h-4" />
            <span>Select Groups</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                selectedGroupIds.length > 0
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-bold'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {selectedGroupIds.length}
            </span>
          </button>
        </div>

        {/* Tab 1: Member Selection */}
        {selectionTab === 'members' && (
          <>
            {/* Search & Department Filters */}
            <div className="space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, role, department, employee ID, or email..."
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100 placeholder-slate-400"
                />
              </div>

              {/* Department Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
                {departments.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSelectedDept(dept)}
                    className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                      selectedDept === dept
                        ? 'bg-emerald-600 text-white shadow-2xs font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            </div>

            {/* Employee Directory List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl min-h-[160px]">
              {loadingEmployees ? (
                <div className="flex flex-col items-center justify-center p-8 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin mb-2 text-emerald-600" />
                  <p className="text-xs">Loading employee directory...</p>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <Users className="w-6 h-6 text-slate-300 dark:text-slate-600 mb-1.5" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    No matching employees found
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Try refining your search term or department filter
                  </p>
                </div>
              ) : (
                filteredEmployees.map((emp) => {
                  const isSelected = selectedMemberIds.includes(String(emp.id));
                  return (
                    <div
                      key={emp.id}
                      onClick={() => toggleMember(emp.id)}
                      className={`p-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors ${
                        isSelected ? 'bg-emerald-50/60 dark:bg-emerald-950/20' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar src={emp.avatar} name={emp.name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {emp.name}
                            </span>
                            {emp.employeeId && (
                              <span className="text-[10px] font-mono px-1 py-0.2 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded">
                                {emp.employeeId}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                            <span className="truncate">{emp.role}</span>
                            {emp.department && (
                              <>
                                <span>•</span>
                                <span className="truncate flex items-center gap-1">
                                  <Building className="w-3 h-3 shrink-0" />
                                  {emp.department}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                          isSelected
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* Tab 2: Groups Selection */}
        {selectionTab === 'groups' && (
          <>
            {/* Search Groups */}
            <div className="space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search groups by group name or member..."
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100 placeholder-slate-400"
                />
              </div>
            </div>

            {/* Groups Directory List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl min-h-[160px]">
              {loadingGroups ? (
                <div className="flex flex-col items-center justify-center p-8 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin mb-2 text-blue-600" />
                  <p className="text-xs">Loading available groups...</p>
                </div>
              ) : filteredGroups.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <UsersRound className="w-6 h-6 text-slate-300 dark:text-slate-600 mb-1.5" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    No matching groups found
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {groups.length === 0
                      ? 'No groups have been created in your organization yet'
                      : 'Try refining your search query'}
                  </p>
                </div>
              ) : (
                filteredGroups.map((grp) => {
                  const isSelected = selectedGroupIds.includes(String(grp.id));
                  const membersSummary = Array.isArray(grp.members) && grp.members.length > 0
                    ? grp.members.map((m) => m.employee_name || m.name).filter(Boolean).slice(0, 3).join(', ')
                    : null;

                  return (
                    <div
                      key={grp.id}
                      onClick={() => toggleGroup(grp.id)}
                      className={`p-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/60 dark:bg-blue-950/20' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Group Avatar / Icon */}
                        <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200 dark:border-blue-800/60 shadow-2xs font-bold text-xs">
                          {grp.avatar ? (
                            <img src={grp.avatar} alt={grp.name} className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            <UsersRound className="w-4 h-4" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {grp.name}
                            </span>
                            <span className="text-[10px] font-semibold px-1.5 py-0.2 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-md">
                              Group
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                            <span className="font-medium text-slate-500 dark:text-slate-400">
                              {grp.memberCount} {grp.memberCount === 1 ? 'member' : 'members'}
                            </span>
                            {membersSummary && (
                              <>
                                <span>•</span>
                                <span className="truncate max-w-[200px] text-slate-400">
                                  {membersSummary}
                                  {grp.members?.length > 3 ? '...' : ''}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                          isSelected
                            ? 'bg-blue-600 border-blue-600 text-white shadow-2xs'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!name.trim() || !hasSelections || isSubmitting}
            className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{isUploadingImage ? 'Uploading Image...' : 'Creating Community...'}</span>
              </>
            ) : (
              <>
                <Users className="w-3.5 h-3.5" />
                <span>
                  Create Community (
                  {selectedMemberIds.length > 0 && `${selectedMemberIds.length} member${selectedMemberIds.length === 1 ? '' : 's'}`}
                  {selectedMemberIds.length > 0 && selectedGroupIds.length > 0 && ', '}
                  {selectedGroupIds.length > 0 && `${selectedGroupIds.length} group${selectedGroupIds.length === 1 ? '' : 's'}`}
                  )
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateCommunityModal;

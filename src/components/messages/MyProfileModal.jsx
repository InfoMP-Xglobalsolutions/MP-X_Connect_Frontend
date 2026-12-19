import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  Building,
  Briefcase,
  MapPin,
  Camera,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Upload,
  // CHANGES
  Edit3,
  // CHANGES
  Trash2,
  // CHANGES
  MessageSquare,
  // CHANGES
  Clock,
} from '@/icons/pageIcons';
import Modal from '../common/Modal';
import Avatar from '../common/Avatar';
import api from '../../services/api';
import { useDispatch } from 'react-redux';
import { updateUserProfile } from '../../store/slices/authSlice';
// CHANGES
import messageService from '../../services/messageService';
// CHANGES
import realtimeMessageService from '../../services/realtimeMessageService';
// CHANGES
import SetStatusMessageModal from './SetStatusMessageModal';

// Helper to resize/compress images for avatar storage
const processAvatarImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 512;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Keep as webp or jpeg for compact data URL
        const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 0.88);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
};

export const MyProfileModal = ({
  isOpen,
  onClose,
  currentUser,
  currentUserId,
  onProfileUpdated,
}) => {
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState({
    name: '',
    employeeId: '',
    role: '',
    department: '',
    phone: '',
    email: '',
    location: '',
    avatar: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedField, setCopiedField] = useState(null);

  // Avatar edit and preview states
  const [previewAvatar, setPreviewAvatar] = useState(null);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  // CHANGES
  const [statusMessageInfo, setStatusMessageInfo] = useState(null);
  // CHANGES
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  // CHANGES
  const [isClearingStatus, setIsClearingStatus] = useState(false);

  // Sync profile from currentUser or backend
  useEffect(() => {
    if (!isOpen) {
      setPreviewAvatar(null);
      setError(null);
      setSuccessMsg('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const isSuperAdmin =
      String(currentUser?.role || '').toUpperCase() === 'SUPER_ADMIN' ||
      String(currentUserId || '').toLowerCase() === 'admin_01';

    // Initial values from Redux state
    const initialData = {
      name:
        currentUser?.name ||
        currentUser?.full_name ||
        (isSuperAdmin ? 'Super Administrator' : 'Administrator'),
      employeeId:
        currentUser?.empId ||
        currentUser?.employee_id ||
        (isSuperAdmin ? 'admin_01' : currentUserId || ''),
      role:
        currentUser?.job_role ||
        currentUser?.role ||
        currentUser?.jobTitle ||
        currentUser?.title ||
        (isSuperAdmin ? 'Chief Executive & Super Administrator' : 'Administrator'),
      department:
        currentUser?.department ||
        (isSuperAdmin ? 'Executive Administration' : ''),
      phone:
        currentUser?.phone ||
        currentUser?.contact_phone ||
        (isSuperAdmin ? '+1 (555) 019-9000' : ''),
      email:
        currentUser?.email ||
        currentUser?.corporate_email ||
        (isSuperAdmin ? 'admin@mpx.com' : ''),
      location:
        currentUser?.location ||
        (isSuperAdmin ? 'Global HQ' : ''),
      avatar: currentUser?.avatar || '',
    };

    setProfile(initialData);

    // Fetch fresh details from backend
    let isMounted = true;
    const fetchBackendProfile = async () => {
      if (!currentUserId) return;
      setLoading(true);
      try {
        const res = await api.get(`/api/employees/${currentUserId}`);
        const data = res?.data || res;
        if (data && isMounted) {
          // CHANGES
          const fetchedAvatar = data.avatar || data.profile_picture;
          // CHANGES
          setProfile((prev) => {
            // CHANGES
            const currentAv = prev.avatar || currentUser?.avatar || '';
            // CHANGES: Preserve existing versioned/cache-busted avatar if it points to the same base endpoint
            // CHANGES
            const finalAvatar = (currentAv && fetchedAvatar && currentAv.split('?')[0] === fetchedAvatar.split('?')[0])
              // CHANGES
              ? currentAv
              // CHANGES
              : (fetchedAvatar || prev.avatar);
            // CHANGES
            return {
              name: data.full_name || data.name || prev.name,
              employeeId: data.employee_id || data.empId || prev.employeeId,
              role: data.job_role || data.role || data.jobTitle || prev.role,
              department: data.department || prev.department,
              phone: data.contact_phone || data.phone || prev.phone,
              email: data.corporate_email || data.email || prev.email,
              location: data.location || prev.location,
              // CHANGES
              avatar: finalAvatar,
            };
          // CHANGES
          });
        }
      } catch (err) {
        // Fallback to initial values already in place
        console.warn('Could not fetch backend profile for user, using local session:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchBackendProfile();

    // CHANGES
    // Fetch status message for current logged-in user
    // CHANGES
    const fetchStatusMessage = async () => {
      // CHANGES
      if (!currentUserId) return;
      // CHANGES
      try {
        // CHANGES
        const statusRes = await messageService.getStatusMessage(currentUserId);
        // CHANGES
        if (isMounted) {
          // CHANGES
          setStatusMessageInfo(statusRes);
        // CHANGES
        }
      // CHANGES
      } catch (stErr) {
        // CHANGES
        console.warn('Could not load status message:', stErr);
      // CHANGES
      }
    // CHANGES
    };
    // CHANGES
    fetchStatusMessage();

    return () => {
      isMounted = false;
    };
  }, [isOpen, currentUser, currentUserId]);

  // CHANGES
  // Listen for realtime status message updates for current user
  // CHANGES
  useEffect(() => {
    // CHANGES
    if (!isOpen || !currentUserId) return;
    // CHANGES
    const unsub = realtimeMessageService.on('user_status_message_updated', (data) => {
      // CHANGES
      const uid = String(data?.user_id || '').toLowerCase();
      // CHANGES
      const myId = String(currentUserId || '').toLowerCase();
      // CHANGES
      const adminAliases = ['admin', 'admin_01', 'super_admin'];
      // CHANGES
      const isMe = uid === myId || (adminAliases.includes(uid) && adminAliases.includes(myId));
      // CHANGES
      if (isMe) {
        // CHANGES
        setStatusMessageInfo({
          // CHANGES
          user_id: data.user_id,
          // CHANGES
          status_message: data.status_message,
          // CHANGES
          show_when_messaging: Boolean(data.show_when_messaging),
          // CHANGES
          clear_after: data.clear_after,
          // CHANGES
          expires_at: data.expires_at,
          // CHANGES
          is_active: Boolean(data.is_active && data.status_message),
        // CHANGES
        });
      // CHANGES
      }
    // CHANGES
    });
    // CHANGES
    return () => unsub?.();
  // CHANGES
  }, [isOpen, currentUserId]);

  // CHANGES
  const handleClearStatus = async () => {
    // CHANGES
    if (!currentUserId) return;
    // CHANGES
    setIsClearingStatus(true);
    // CHANGES
    setError(null);
    // CHANGES
    try {
      // CHANGES
      await messageService.clearStatusMessage(currentUserId, currentUserId);
      // CHANGES
      setStatusMessageInfo(null);
      // CHANGES
      setSuccessMsg('Status message cleared');
      // CHANGES
      setTimeout(() => setSuccessMsg(''), 3000);
      // CHANGES
      if (onProfileUpdated) {
        // CHANGES
        onProfileUpdated({ status_info: null });
      // CHANGES
      }
    // CHANGES
    } catch (err) {
      // CHANGES
      console.error('Failed to clear status message:', err);
      // CHANGES
      setError('Failed to clear status message.');
    // CHANGES
    } finally {
      // CHANGES
      setIsClearingStatus(false);
    // CHANGES
    }
  // CHANGES
  };

  // CHANGES
  const formatExpiryLabel = (clearAfter, expiresAt) => {
    // CHANGES
    if (!expiresAt) return 'Never clears';
    // CHANGES
    try {
      // CHANGES
      const d = new Date(expiresAt);
      // CHANGES
      if (isNaN(d.getTime())) return 'Never clears';
      // CHANGES
      const isToday = d.toDateString() === new Date().toDateString();
      // CHANGES
      const timeStr = d.toLocaleTimeString([], {  timeZone: 'Asia/Kolkata',hour: 'numeric', minute: '2-digit' });
      // CHANGES
      if (isToday) return `Clears today at ${timeStr}`;
      // CHANGES
      return `Clears on ${d.toLocaleDateString([], {  timeZone: 'Asia/Kolkata',month: 'short', day: 'numeric' })} at ${timeStr}`;
    // CHANGES
    } catch {
      // CHANGES
      return 'Never clears';
    // CHANGES
    }
  // CHANGES
  };

  const handleCopy = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccessMsg('');

    // Allowed formats: JPG, JPEG, PNG, WEBP
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const fileName = file.name.toLowerCase();
    const isAllowedExt = allowedExtensions.some((ext) => fileName.endsWith(ext));
    const isAllowedMime = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
    ].includes(file.type.toLowerCase());

    if (!isAllowedExt && !isAllowedMime) {
      setError('Please select a valid image file (JPG, JPEG, PNG, or WEBP).');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Max 10MB
    if (file.size > 10 * 1024 * 1024) {
      setError('Image file size must not exceed 10MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const dataUrl = await processAvatarImage(file);
      setPreviewAvatar(dataUrl);
    } catch (err) {
      console.error('Failed to process image:', err);
      setError('Failed to process the selected image. Please try another one.');
    }
  };

  const handleCancelPreview = () => {
    setPreviewAvatar(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSaveAvatar = async () => {
    if (!previewAvatar) return;

    setIsSavingAvatar(true);
    setError(null);
    setSuccessMsg('');

    try {
      // 1. Update database/backend
      // CHANGES
      const res = await api.put(`/api/employees/${currentUserId}`, {
        // CHANGES
        avatar: previewAvatar,
      // CHANGES
      });

      // CHANGES: Capture canonical avatar endpoint and add cache-busting timestamp
      // CHANGES
      const updatedEmp = res?.data?.employee || res?.employee;
      // CHANGES
      const baseAvatarUrl = updatedEmp?.avatar && !String(updatedEmp.avatar).startsWith('data:')
        // CHANGES
        ? updatedEmp.avatar
        // CHANGES
        : `/api/employees/${currentUserId}/avatar`;
      // CHANGES
      const versionedAvatar = `${baseAvatarUrl.split('?')[0]}?t=${Date.now()}`;

      // 2. Update Redux store and localStorage
      // CHANGES
      dispatch(updateUserProfile({ avatar: versionedAvatar, profile_picture: versionedAvatar }));

      // 3. Update local state
      // CHANGES
      setProfile((prev) => ({ ...prev, avatar: versionedAvatar }));

      // 4. Notify parent so Messages component & chats update immediately
      if (onProfileUpdated) {
        // CHANGES
        onProfileUpdated({ avatar: versionedAvatar, profile_picture: versionedAvatar });
      // CHANGES
      }

      setPreviewAvatar(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSuccessMsg('Profile picture updated successfully!');
      setTimeout(() => {
        setSuccessMsg('');
      }, 3500);
    } catch (err) {
      console.error('Failed to save profile picture:', err);
      setError(
        err?.response?.data?.detail ||
          'Failed to save profile picture. Please try again.'
      );
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const activeAvatarSrc = previewAvatar || profile.avatar;
  const isPreviewing = Boolean(previewAvatar);

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="My Profile"
      maxWidth="max-w-md"
    >
      <div className="flex flex-col -mx-6 -my-4 max-h-[85vh] overflow-hidden">
        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center gap-2.5 text-rose-700 dark:text-rose-400 text-xs animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="p-1 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400 text-xs animate-fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="flex-1 font-medium">{successMsg}</span>
            </div>
          )}

          {loading && !profile.name ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <Loader2 className="w-8 h-8 text-[#3155D9] dark:text-blue-400 animate-spin" />
              <p className="text-xs text-slate-400">Loading your profile...</p>
            </div>
          ) : (
            <>
              {/* Profile Card Header */}
              <div className="flex flex-col items-center text-center p-5 bg-gradient-to-b from-slate-50 to-white dark:from-slate-800/50 dark:to-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-2xs">
                {/* Avatar with Camera Button Overlay */}
                <div className="relative mb-3 group">
                  <Avatar
                    src={activeAvatarSrc}
                    name={profile.name || 'User'}
                    size="2xl"
                    className="ring-4 ring-white dark:ring-slate-800 shadow-sm"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSavingAvatar}
                    className="absolute bottom-0 right-0 p-2 rounded-full bg-[#3155D9] hover:bg-[#2544b8] text-white shadow-md transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                    title="Edit Profile Picture"
                    aria-label="Edit Profile Picture"
                  >
                    <Camera className="w-4 h-4" />
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>

                {/* Preview Actions Bar */}
                {isPreviewing && (
                  <div className="w-full mb-3 p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 flex flex-col items-center gap-2 animate-fade-in">
                    <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                      Previewing selected photo
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCancelPreview}
                        disabled={isSavingAvatar}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveAvatar}
                        disabled={isSavingAvatar}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#3155D9] hover:bg-[#2544b8] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                      >
                        {isSavingAvatar ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Save Photo</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Name */}
                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 tracking-tight truncate max-w-full">
                  {profile.name || 'User'}
                </h3>

                {/* Role / Job Title */}
                {profile.role && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {profile.role}
                  </p>
                )}

                {/* Employee ID Badge */}
                {profile.employeeId && (
                  <div className="flex items-center gap-1 mt-2.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      <User className="w-3 h-3 text-slate-400" />
                      <span>{profile.employeeId}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(profile.employeeId, 'employeeId')}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      title="Copy Employee ID"
                    >
                      {copiedField === 'employeeId' ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                )}

                {/* // CHANGES */}
                {/* Status Message Section (Microsoft Teams style) */}
                {/* // CHANGES */}
                {statusMessageInfo?.is_active && statusMessageInfo?.status_message ? (
                  // CHANGES
                  <div className="w-full mt-3 p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60 text-left animate-fade-in shadow-2xs">
                    {/* // CHANGES */}
                    <div className="flex items-start justify-between gap-2">
                      {/* // CHANGES */}
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        {/* // CHANGES */}
                        <MessageSquare className="w-4 h-4 text-[#3155D9] dark:text-blue-400 mt-0.5 shrink-0" />
                        {/* // CHANGES */}
                        <div className="min-w-0 flex-1">
                          {/* // CHANGES */}
                          <p className="text-xs text-slate-800 dark:text-slate-200 font-medium whitespace-pre-wrap break-words leading-relaxed">
                            {/* // CHANGES */}
                            "{statusMessageInfo.status_message}"
                          {/* // CHANGES */}
                          </p>
                          {/* // CHANGES */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                            {/* // CHANGES */}
                            <span>{formatExpiryLabel(statusMessageInfo.clear_after, statusMessageInfo.expires_at)}</span>
                            {/* // CHANGES */}
                            {statusMessageInfo.show_when_messaging && (
                              // CHANGES
                              <span>· Visible when messaged</span>
                            // CHANGES
                            )}
                          {/* // CHANGES */}
                          </div>
                        {/* // CHANGES */}
                        </div>
                      {/* // CHANGES */}
                      </div>
                      {/* // CHANGES */}
                      <div className="flex items-center gap-1 shrink-0 ml-1">
                        {/* // CHANGES */}
                        <button
                          // CHANGES
                          type="button"
                          // CHANGES
                          onClick={() => setIsStatusModalOpen(true)}
                          // CHANGES
                          className="p-1 rounded-lg text-slate-500 hover:text-[#3155D9] hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          // CHANGES
                          title="Edit status message"
                          // CHANGES
                          aria-label="Edit status message"
                        // CHANGES
                        >
                          {/* // CHANGES */}
                          <Edit3 className="w-3.5 h-3.5" />
                        {/* // CHANGES */}
                        </button>
                        {/* // CHANGES */}
                        <button
                          // CHANGES
                          type="button"
                          // CHANGES
                          onClick={handleClearStatus}
                          // CHANGES
                          disabled={isClearingStatus}
                          // CHANGES
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                          // CHANGES
                          title="Clear status message"
                          // CHANGES
                          aria-label="Clear status message"
                        // CHANGES
                        >
                          {/* // CHANGES */}
                          <Trash2 className="w-3.5 h-3.5" />
                        {/* // CHANGES */}
                        </button>
                      {/* // CHANGES */}
                      </div>
                    {/* // CHANGES */}
                    </div>
                  {/* // CHANGES */}
                  </div>
                ) : (
                  // CHANGES
                  <button
                    // CHANGES
                    type="button"
                    // CHANGES
                    onClick={() => setIsStatusModalOpen(true)}
                    // CHANGES
                    className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#3155D9] dark:text-blue-400 bg-[#EEF4FF] dark:bg-blue-950/50 hover:bg-[#DCE7FF] dark:hover:bg-blue-900/60 border border-[#D6E4FF] dark:border-blue-900/80 transition-all cursor-pointer shadow-2xs hover:scale-102 active:scale-98"
                  // CHANGES
                  >
                    {/* // CHANGES */}
                    <Edit3 className="w-3.5 h-3.5" />
                    {/* // CHANGES */}
                    <span>Set status message</span>
                  {/* // CHANGES */}
                  </button>
                )}
              </div>

              {/* Information Details List */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-medium uppercase tracking-wider text-slate-400 px-1">
                  Employee Details
                </h4>

                {/* Department */}
                {profile.department && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#3155D9] dark:bg-[#1e2d5a] dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Building className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Department
                        </p>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                          {profile.department}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Designation */}
                {profile.role && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center shrink-0">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Designation
                        </p>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                          {profile.role}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Phone */}
                {profile.phone && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Phone
                        </p>
                        <a
                          href={`tel:${profile.phone}`}
                          className="text-xs font-semibold text-[#3155D9] hover:underline dark:text-blue-400 truncate block mt-0.5"
                          title={`Call ${profile.phone}`}
                        >
                          {profile.phone}
                        </a>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(profile.phone, 'phone')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors shrink-0 cursor-pointer"
                      title="Copy phone number"
                    >
                      {copiedField === 'phone' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {/* Email */}
                {profile.email && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Email
                        </p>
                        <a
                          href={`mailto:${profile.email}`}
                          className="text-xs font-semibold text-[#3155D9] hover:underline dark:text-blue-400 truncate block mt-0.5"
                          title={`Send email to ${profile.email}`}
                        >
                          {profile.email}
                        </a>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(profile.email, 'email')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors shrink-0 cursor-pointer"
                      title="Copy email address"
                    >
                      {copiedField === 'email' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {/* Office / Location */}
                {profile.location && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          Office / Location
                        </p>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate mt-0.5">
                          {profile.location}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>

    {/* // CHANGES */}
    {/* Set Status Message Modal */}
    {/* // CHANGES */}
    <SetStatusMessageModal
      // CHANGES
      isOpen={isStatusModalOpen}
      // CHANGES
      onClose={() => setIsStatusModalOpen(false)}
      // CHANGES
      currentUserId={currentUserId}
      // CHANGES
      existingStatus={statusMessageInfo}
      // CHANGES
      onStatusSaved={(saved) => {
        // CHANGES
        setStatusMessageInfo(saved);
        // CHANGES
        setSuccessMsg('Status message updated successfully!');
        // CHANGES
        setTimeout(() => setSuccessMsg(''), 3000);
        // CHANGES
        if (onProfileUpdated) {
          // CHANGES
          onProfileUpdated({ status_info: saved });
        // CHANGES
        }
      // CHANGES
      }}
      // CHANGES
      onStatusCleared={() => {
        // CHANGES
        setStatusMessageInfo(null);
        // CHANGES
        setSuccessMsg('Status message cleared');
        // CHANGES
        setTimeout(() => setSuccessMsg(''), 3000);
        // CHANGES
        if (onProfileUpdated) {
          // CHANGES
          onProfileUpdated({ status_info: null });
        // CHANGES
        }
      // CHANGES
      }}
    // CHANGES
    />
  </>
  );
};

export default MyProfileModal;

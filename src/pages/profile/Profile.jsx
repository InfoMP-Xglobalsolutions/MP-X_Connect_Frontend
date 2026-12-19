import React, { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Mail, Phone, MapPin, Building, ShieldCheck, Camera, Key, Clock, Upload, Trash2 } from '@/icons/pageIcons';
import Avatar from '../../components/common/Avatar';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import UpdatePasswordModal from '../../components/common/UpdatePasswordModal';
import { updateUserProfile } from '../../store/slices/authSlice';
import { processAndCompressImage } from '../../utils/imageUtils';
import api from '../../services/api';

export const Profile = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const normalizedRole = String(user?.role || '').trim().toUpperCase().replace(/[ -]+/g, '_');
  const isSelfServiceRole = ['EMPLOYEE', 'MANAGER', 'PROJECT_MANAGER'].includes(normalizedRole);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    title: user?.title || '',
    department: user?.department || '',
    phone: user?.phone || '',
    location: user?.location || '',
    bio: user?.bio || '',
    avatar: user?.avatar || '',
  });

  const [saved, setSaved] = useState(false);
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [showUploadOption, setShowUploadOption] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name || prev.name,
        email: user.email || prev.email,
        title: user.title || prev.title,
        department: user.department || prev.department,
        phone: user.phone || prev.phone,
        location: user.location || prev.location,
        bio: user.bio || prev.bio,
        avatar: user.avatar !== undefined ? user.avatar : prev.avatar,
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!isSelfServiceRole) return;
    let active = true;
    api.get('/api/employees/me/profile')
      .then((details) => {
        if (!active || !details) return;
        setFormData((prev) => ({
          ...prev,
          name: details.full_name || details.name || prev.name,
          email: details.corporate_email || details.email || prev.email,
          title: details.job_role || details.position || prev.title,
          department: details.department || prev.department,
          phone: details.contact_phone || prev.phone,
          location: details.location || prev.location,
          avatar: details.avatar || prev.avatar,
        }));
      })
      .catch((error) => console.warn('Unable to load employee profile details:', error));
    return () => { active = false; };
  }, [isSelfServiceRole]);

  const saveSelfAvatar = async (avatar) => {
    const response = await api.put('/api/employees/me/profile/avatar', { avatar });
    const savedAvatar = response?.employee?.avatar ?? avatar;
    setFormData((prev) => ({ ...prev, avatar: savedAvatar || '' }));
    dispatch(updateUserProfile({ avatar: savedAvatar || '' }));
    return savedAvatar;
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');

    try {
      const compressedAvatar = await processAndCompressImage(file);
      if (isSelfServiceRole) {
        await saveSelfAvatar(compressedAvatar);
      } else {
        setFormData((prev) => ({ ...prev, avatar: compressedAvatar }));
      }
      setPhotoError('');
    } catch (err) {
      console.error('Profile photo upload error:', err);
      const errMsg = err?.message || 'Failed to update profile photo';
      setPhotoError(errMsg);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      if (isSelfServiceRole) await saveSelfAvatar('');
      else setFormData((prev) => ({ ...prev, avatar: '' }));
      setPhotoError('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setPhotoError(err?.message || 'Failed to remove profile photo');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (isSelfServiceRole) return;
    dispatch(updateUserProfile(formData));
    try {
      const empId = user?.empId || user?.employee_id || user?.id;
      if (empId) {
        await api.put(`/api/employees/${empId}`, {
          employee_id: empId,
          full_name: formData.name,
          corporate_email: formData.email,
          job_role: formData.title || user?.role || 'Employee',
          department: formData.department || 'Executive Administration',
          contact_phone: formData.phone || '',
          location: formData.location || '',
          avatar: formData.avatar || '',
          personal_email: user?.personal_email || user?.personalEmail || '',
        });
      }
    } catch (apiErr) {
      console.warn('Backend sync notice:', apiErr);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="w-full max-w-5xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          My Profile
        </h1>
      </div>

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <div className="relative">
            <Avatar src={formData.avatar || user?.avatar} name={formData.name || user?.name} size="xl" status="online" />
            <button
              type="button"
              onClick={() => {
                setShowUploadOption(true);
                fileInputRef.current?.click();
              }}
              className="absolute bottom-0 right-0 p-1.5 rounded-full bg-primary-600 text-white shadow-md hover:bg-primary-500 transition-colors cursor-pointer"
              title="Change Profile Photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp"
              className="hidden"
            />
          </div>

          <div className="space-y-1 text-center sm:text-left flex-1">
            <h3 className="text-xl font-medium text-slate-900 dark:text-slate-100">{user?.name}</h3>
            <p className="text-sm font-semibold text-primary-600 dark:text-primary-400">{user?.title || user?.job_role || user?.role}</p>

            {/* Upload Option Controls (revealed on camera click) */}
            {showUploadOption && (
              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Upload}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload from Computer
                </Button>
                {(formData.avatar || user?.avatar) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={handleRemoveAvatar}
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    Remove Photo
                  </Button>
                )}
              </div>
            )}

            {photoError && (
              <div className="text-left text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-lg px-2.5 py-1.5 mt-1 inline-block">
                {photoError}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <Input
              label="Full Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              disabled={isSelfServiceRole}
              placeholder="e.g. Alex Morgan"
              required
            />
            <Input
              label="Corporate Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              disabled={isSelfServiceRole}
              placeholder="e.g. alex@mp-xglobal.com"
              required
            />
            <Input
              label="Executive Title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              disabled={isSelfServiceRole}
              placeholder="e.g. Chief Executive & Super Administrator"
            />
            <Input
              label="Department"
              name="department"
              value={formData.department}
              onChange={handleChange}
              disabled={isSelfServiceRole}
              placeholder="e.g. Executive Administration"
            />
            <Input
              label="Contact Phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              disabled={isSelfServiceRole}
              placeholder="+1 (555) 019-9000"
            />
            <Input
              label="Office Location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              disabled={isSelfServiceRole}
              placeholder="e.g. Global HQ"
            />
          </div>

          {!isSelfServiceRole && <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Executive Bio</label>
            <textarea
              name="bio"
              rows="3"
              value={formData.bio}
              onChange={handleChange}
              disabled={isSelfServiceRole}
              placeholder="Full master control over workforce, finance, client portfolios, security, and credentials provisioning."
              className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
            />
          </div>}

          {!isSelfServiceRole && <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            {saved ? (
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                ✓ Profile changes successfully saved!
              </span>
            ) : <span />}
            <Button variant="primary" size="md" type="submit">
              Save Profile Changes
            </Button>
          </div>}
        </form>
      </div>

      {/* Security & Password Card */}
      {!isSelfServiceRole && <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-primary-600 dark:text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Security & Password Management</h3>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPassModalOpen(true)}
            className="flex items-center gap-2 shrink-0"
          >
            <Key className="w-3.5 h-3.5" />
            Update Password
          </Button>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-cyan-400 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">90-Day Password Renewal Policy</p>
              <p className="text-[11px] text-slate-400">Expiration notice sent at 85 days (5 days before expiry)</p>
            </div>
          </div>
          <span className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Active
          </span>
        </div>
      </div>}

      {!isSelfServiceRole && <UpdatePasswordModal
        isOpen={isPassModalOpen}
        onClose={() => setIsPassModalOpen(false)}
        userEmail={user?.email || user?.username}
      />}
    </div>
  );
};

export default Profile;

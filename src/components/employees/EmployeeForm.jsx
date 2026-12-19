import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import Input from '../common/Input';
import Select from '../common/Select';
import PhoneInput from '../common/PhoneInput';
import Button from '../common/Button';
import Avatar from '../common/Avatar';
import ConfirmDialog from '../common/ConfirmDialog';
import { DEPARTMENTS, POSITIONS, PERMISSION_MODULES, DEFAULT_ROLE_TEMPLATES } from '../../utils/constants';
import { usePermissions } from '../../context/PermissionContext';
import { generateNextEmployeeId } from '../../utils/helpers';
import { processAndCompressImage } from '../../utils/imageUtils';
import { EMPLOYMENT_STATUS_OPTIONS, getEmploymentStatusOptionClass } from '../../utils/employmentStatusStyles';
import api from '../../services/api';
import {
  Upload,
  Image as ImageIcon,
  Trash2,
  Camera,
  ShieldCheck,
  Sliders,
  Check,
  Sparkles,
  X,
  Search,
  Settings2,
} from '@/icons/pageIcons';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
];

const EMPTY_ARRAY = [];
export const EmployeeForm = ({ initialData, onSubmit, onCancel, isLoading }) => {
  const { permissions: systemPermissions, refreshPermissions } = usePermissions();
  const reduxEmployees = useSelector((state) => state.employees?.employees) || EMPTY_ARRAY;
  const currentUserRole = useSelector((state) => state.auth?.user?.role || '').toUpperCase();

  const [isEmpIdUserModified, setIsEmpIdUserModified] = useState(false);
  const [phoneValidation, setPhoneValidation] = useState({ isValid: false, countryName: 'India', lengthHint: 'Enter exactly 10 digits' });
  const [statusChangeNotes, setStatusChangeNotes] = useState('');
  const handlePhoneValidationChange = useCallback((validation) => setPhoneValidation(validation), []);

  const [formData, setFormData] = useState(() => ({
    empId: initialData?.empId || initialData?.id || generateNextEmployeeId(reduxEmployees),
    firstName: '',
    surname: '',
    name: '',
    email: '@mp-xglobalsolutions.com',
    personalEmail: '',
    role: '',
    department: '',
    position: '',
    phone: '',
    location: '',
    country: '',
    salary: '',
    status: 'Active',
    avatar: '',
  }));
  const [otherDepartment, setOtherDepartment] = useState('');
  const [otherPosition, setOtherPosition] = useState('');
  const [otherRole, setOtherRole] = useState('');
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [moduleFilterQuery, setModuleFilterQuery] = useState('');
  const [customPermissions, setCustomPermissions] = useState(() => ({
    ...DEFAULT_ROLE_TEMPLATES.EMPLOYEE,
  }));
  const [photoError, setPhotoError] = useState('');
  const [validationAlert, setValidationAlert] = useState(null);

  const fileInputRef = useRef(null);

  // Identify any custom roles already stored in system permissions
  const registeredCustomRoles = useMemo(() => {
    if (!systemPermissions || typeof systemPermissions !== 'object') return [];
    const standard = ['SUPERADMIN', 'SUPERADMINISTRATOR', 'ADMIN', 'ADMINISTRATOR', 'LEADERSHIP', 'EXECUTIVE', 'MANAGER', 'HR', 'TL', 'TEAMLEAD', 'EMPLOYEE'];
    return Object.keys(systemPermissions)
      .map((r) => r.trim())
      .filter((r) => r && !standard.includes(r.toUpperCase().replace(/[\s_-]/g, '')));
  }, [systemPermissions]);

  const isPrivilegedRoleCreator = ['SUPER_ADMIN', 'ADMIN'].includes(currentUserRole);
  const isSuperAdminCreatingAdmin = currentUserRole === 'SUPER_ADMIN' && formData.role.toUpperCase() === 'ADMIN';
  const accountRoleOptions = isPrivilegedRoleCreator
    ? [
        ...(currentUserRole === 'SUPER_ADMIN' ? [{ label: 'Admin', value: 'Admin' }] : []),
        { label: 'Manager', value: 'Manager' },
        { label: 'HR', value: 'HR' },
        { label: 'Team Lead', value: 'TL' },
        { label: 'Employee', value: 'Employee' },
      ]
    : currentUserRole === 'MANAGER'
        ? [{ label: 'Employee', value: 'Employee' }]
        : [
            { label: 'Employee', value: 'Employee' },
            { label: 'Manager', value: 'Manager' },
            { label: 'HR', value: 'HR' },
            { label: 'TL', value: 'TL' },
          ];

  useEffect(() => {
    if (initialData) {
      const legacyDepartment = initialData.department || '';
      const legacyPosition = !initialData.position && POSITIONS.includes(legacyDepartment);
      const savedDepartment = legacyPosition ? '' : legacyDepartment;
      const isCustomDepartment = Boolean(savedDepartment) && !DEPARTMENTS.includes(savedDepartment);
      const savedPosition = initialData.position || (legacyPosition ? legacyDepartment : '');
      const isCustomPosition = Boolean(savedPosition) && !POSITIONS.includes(savedPosition);

      const standardRoles = ['Employee', 'Admin', 'Manager', 'HR', 'TL'];
      const rawRole = initialData.role || initialData.jobTitle || initialData.job_role || 'Employee';
      const isCustomRole = !standardRoles.some((r) => r.toLowerCase() === String(rawRole).toLowerCase());

      const rawFullName = initialData.name || initialData.full_name || '';
      let initialFirst = initialData.firstName || initialData.first_name || '';
      let initialSurname = initialData.surname || initialData.lastName || initialData.last_name || '';
      if (!initialFirst && !initialSurname && rawFullName) {
        const parts = rawFullName.trim().split(/\s+/);
        initialFirst = parts[0] || '';
        initialSurname = parts.slice(1).join(' ') || '';
      }

      setFormData({
        empId: initialData.empId || initialData.id || generateNextEmployeeId(reduxEmployees),
        firstName: initialFirst,
        surname: initialSurname,
        name: rawFullName || `${initialFirst} ${initialSurname}`.trim(),
        email: initialData.email || initialData.corporateEmail || initialData.corporate_email || '@mp-xglobalsolutions.com',
        personalEmail: initialData.personalEmail || initialData.personal_email || '',
        role: isCustomRole ? 'Other' : rawRole,
        department: isCustomDepartment ? 'Other' : savedDepartment,
        position: isCustomPosition ? 'Other' : savedPosition,
        phone: initialData.phone || initialData.contact_phone || '',
        location: initialData.location || '',
        country: initialData.country || '',
        salary: initialData.salary !== undefined && initialData.salary !== null && initialData.salary !== '' ? initialData.salary : (initialData.annual_salary !== undefined ? initialData.annual_salary : ''),
        status: (() => {
          const rawStatus = String(initialData.status || initialData.employment_status || 'Active').trim().toLowerCase();
          if (rawStatus === 'inactive') return 'Relieved';
          const savedStatus = EMPLOYMENT_STATUS_OPTIONS.find((status) => status.toLowerCase() === rawStatus);
          if (savedStatus) return savedStatus;
          return 'Active';
        })(),
        avatar: initialData.avatar || '',
      });
      setStatusChangeNotes('');
      setOtherDepartment(isCustomDepartment ? savedDepartment : '');
      setOtherPosition(isCustomPosition ? savedPosition : '');
      setOtherRole(isCustomRole ? rawRole : '');

      if (isCustomRole && systemPermissions && systemPermissions[rawRole.toUpperCase()]) {
        setCustomPermissions({ ...systemPermissions[rawRole.toUpperCase()] });
      }
    } else {
      // For new employee provisioning, fetch real-time next ID from backend
      let isMounted = true;
      api.get('/api/employees/next-id')
        .then((res) => {
          if (isMounted && res?.next_employee_id) {
            setFormData((prev) => {
              if (isEmpIdUserModified) return prev;
              return { ...prev, empId: res.next_employee_id };
            });
          }
        })
        .catch(() => {
          // Fallback to local computation
          setFormData((prev) => {
            if (isEmpIdUserModified) return prev;
            return { ...prev, empId: generateNextEmployeeId(reduxEmployees) };
          });
        });
      return () => {
        isMounted = false;
      };
    }
  }, [initialData, systemPermissions]);

  const handleChange = (e) => {
    let { name, value } = e.target;

    if (name === 'empId') {
      setIsEmpIdUserModified(true);
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = (e) => {
    const val = e.target.value;
    if (currentUserRole === 'SUPER_ADMIN' && val.toUpperCase() === 'ADMIN') {
      setFormData((prev) => ({ ...prev, role: val, department: 'Administration', position: 'Administrator' }));
    } else if (currentUserRole === 'SUPER_ADMIN') {
      setFormData((prev) => ({
        ...prev,
        role: val,
        department: prev.department === 'Administration' ? '' : prev.department,
        position: prev.position === 'Administrator' ? '' : prev.position,
      }));
    } else {
      setFormData((prev) => ({ ...prev, role: val }));
    }

    if (val === 'Other') {
      setShowPermissionsModal(true);
    } else if (DEFAULT_ROLE_TEMPLATES[val.toUpperCase()]) {
      setCustomPermissions({ ...DEFAULT_ROLE_TEMPLATES[val.toUpperCase()] });
    } else if (systemPermissions && systemPermissions[val.toUpperCase()]) {
      setCustomPermissions({ ...systemPermissions[val.toUpperCase()] });
    }
  };

  const applyTemplate = (templateKey) => {
    if (DEFAULT_ROLE_TEMPLATES[templateKey]) {
      setCustomPermissions({ ...DEFAULT_ROLE_TEMPLATES[templateKey] });
    }
  };

  const toggleAllPermissions = (enable) => {
    const next = {};
    PERMISSION_MODULES.forEach((m) => {
      next[m.key] = enable;
    });
    setCustomPermissions(next);
  };

  const toggleModulePermission = (moduleKey) => {
    setCustomPermissions((prev) => ({
      ...prev,
      [moduleKey]: !prev[moduleKey],
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');

    try {
      const compressedAvatar = await processAndCompressImage(file);
      setFormData((prev) => ({ ...prev, avatar: compressedAvatar }));
      setPhotoError('');
    } catch (err) {
      console.error('Photo upload error:', err);
      const errMsg = err?.message || 'Failed to process selected image';
      setPhotoError(errMsg);
      setValidationAlert({
        title: 'Photo Upload Error',
        subtitle: 'Unable to process image',
        message: errMsg,
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectPreset = (url) => {
    setFormData(prev => ({ ...prev, avatar: url }));
    setPhotoError('');
  };

  const handleRemoveAvatar = () => {
    setFormData(prev => ({ ...prev, avatar: '' }));
    setPhotoError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatCorporateEmail = (inputEmail) => {
    if (!inputEmail || !inputEmail.trim()) return '';
    const trimmed = inputEmail.trim();
    if (trimmed === '@mp-xglobalsolutions.com') return '';
    if (trimmed.includes('@')) {
      return trimmed;
    }
    return `${trimmed}@mp-xglobalsolutions.com`;
  };

  const filteredModules = useMemo(() => {
    if (!moduleFilterQuery.trim()) return PERMISSION_MODULES;
    const q = moduleFilterQuery.toLowerCase();
    return PERMISSION_MODULES.filter(
      (m) => m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)
    );
  }, [moduleFilterQuery]);

  const allowedCount = useMemo(() => {
    return Object.values(customPermissions || {}).filter(Boolean).length;
  }, [customPermissions]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!phoneValidation.isValid) {
      setValidationAlert({
        title: 'Contact Phone Is Incomplete',
        subtitle: 'Check the phone number length',
        message: `${phoneValidation.countryName} phone numbers: ${phoneValidation.lengthHint.toLowerCase()}.`,
      });
      return;
    }

    const isOtherRole = formData.role === 'Other';
    const finalRole = isOtherRole ? otherRole.trim() : formData.role;

    if (!finalRole) {
      setValidationAlert({
        title: 'Job Role Required',
        subtitle: 'Incomplete employee details',
        message: 'Please select or specify a job role for this employee.',
      });
      return;
    }

    const normalizedFinalRole = finalRole.toUpperCase().replace(/[\s_-]/g, '');
    if (currentUserRole === 'ADMIN' && ['ADMIN', 'ADMINISTRATOR', 'SUPERADMIN', 'SUPERADMINISTRATOR'].includes(normalizedFinalRole)) {
      setValidationAlert({
        title: 'Role Not Allowed',
        subtitle: 'Admin accounts cannot create another Admin account',
        message: 'Choose a different role. Only Super Admin can create Admin accounts.',
      });
      return;
    }

    const finalDepartment = formData.department === 'Other' ? otherDepartment.trim() : formData.department;
    const finalPosition = formData.position === 'Other' ? otherPosition.trim() : formData.position;
    if (!isSuperAdminCreatingAdmin && (!finalDepartment || !finalPosition)) {
      setValidationAlert({
        title: 'Department and Position Required',
        subtitle: 'Incomplete employee details',
        message: 'Please select the employee department and position.',
      });
      return;
    }

    const finalId = formData.empId?.trim() || generateNextEmployeeId(reduxEmployees);
    const finalEmail = formatCorporateEmail(formData.email);
    if (!finalEmail) {
      setValidationAlert({
        title: 'Corporate Email Required',
        subtitle: 'Invalid email address',
        message: 'Please enter a valid corporate email prefix before @mp-xglobalsolutions.com.',
      });
      return;
    }

    // If it's a custom role or user configured custom permissions, save to backend RBAC matrix
    if (isOtherRole || registeredCustomRoles.includes(formData.role)) {
      try {
        const roleKey = finalRole.toUpperCase();
        await api.put('/api/settings/permissions/matrix', {
          permissions: {
            [roleKey]: customPermissions,
          },
        });
        if (refreshPermissions) {
          refreshPermissions();
        }
      } catch (err) {
        console.warn('Failed to save permission matrix in backend:', err);
      }
    }

    const combinedFullName =
      `${formData.firstName?.trim() || ''} ${formData.surname?.trim() || ''}`.trim() ||
      formData.name?.trim() ||
      '';

    onSubmit({
      ...formData,
      name: combinedFullName,
      fullName: combinedFullName,
      full_name: combinedFullName,
      firstName: formData.firstName?.trim(),
      surname: formData.surname?.trim(),
      role: finalRole,
      department: finalDepartment.replace(/\s*Department$/i, '').trim(),
      position: finalPosition,
      id: finalId,
      empId: finalId,
      email: finalEmail,
      salary: Number(formData.salary) || 0,
      loginEmail: finalEmail,
      personalEmail: formData.personalEmail,
      avatar: formData.avatar,
      statusChangeNotes: statusChangeNotes.trim(),
      permissions: (isOtherRole || registeredCustomRoles.includes(formData.role)) ? customPermissions : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 1. Profile Photo Upload Section */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Employee Profile Picture
          </label>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Avatar Preview */}
          <div className="relative group shrink-0">
            <Avatar
              src={formData.avatar}
              name={`${formData.firstName} ${formData.surname}`.trim() || formData.name || 'New Employee'}
              size="lg"
              className="w-14 h-14 text-base rounded-full"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
              title="Upload New Photo"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* Upload Controls & Presets */}
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp"
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Upload}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload from Computer
              </Button>

              {formData.avatar && (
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

            {photoError && (
              <div className="text-left text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-lg px-2.5 py-1.5 mt-1">
                {photoError}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. General Employee Information */}
      <div className="space-y-2.5">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          General Employee Information
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Employee ID Field */}
          <div className="space-y-1">
            <label className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
              Employee ID <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="empId"
              value={formData.empId}
              onChange={handleChange}
              placeholder="MPX-EMP-0101"
              required
              className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-0 focus:border-primary-500 transition-all uppercase font-semibold text-primary-600 dark:text-primary-400"
            />
          </div>

          <Input
            label="First Name"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            required
            placeholder="Michael"
          />

          <Input
            label="Surname"
            name="surname"
            value={formData.surname}
            onChange={handleChange}
            required
            placeholder="Anderson"
          />

          <Input
            label="Corporate Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            onFocus={(e) => {
              if (e.target.value === '@mp-xglobalsolutions.com') {
                e.target.setSelectionRange(0, 0);
              }
            }}
            onClick={(e) => {
              if (e.target.value === '@mp-xglobalsolutions.com') {
                e.target.setSelectionRange(0, 0);
              }
            }}
            required
            placeholder="prefix@mp-xglobalsolutions.com"
          />

          <Input
            label="Personal Email"
            name="personalEmail"
            type="email"
            value={formData.personalEmail}
            onChange={handleChange}
            placeholder="e.g. user@gmail.com"
            required

          />

          <div className="space-y-1.5">
            <Select
              label="Role"
              name="role"
              value={formData.role}
              onChange={handleRoleChange}
              options={[
                { label: 'Select Role', value: '', disabled: true },
                ...accountRoleOptions,
                ...((isPrivilegedRoleCreator || !['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(currentUserRole)) ? registeredCustomRoles.map((r) => ({
                  label: `${r} (Custom Role)`,
                  value: r,
                })) : []),
                ...(['SUPER_ADMIN', 'ADMIN'].includes(currentUserRole) || !['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(currentUserRole) ? [{ label: 'Other (Create Custom Role & Permissions)', value: 'Other' }] : []),
              ]}
              required
            />
          </div>

          {formData.role === 'Other' && (
            <div className="col-span-full p-3 rounded-xl border border-primary-200 dark:border-primary-900/60 bg-primary-50/30 dark:bg-primary-950/20 flex flex-col md:flex-row md:items-end justify-between gap-3 animate-fade-in">
              <div className="flex-1 max-w-sm">
                <Input
                  label="Specify Custom Role Name"
                  name="otherRole"
                  value={otherRole}
                  onChange={(event) => setOtherRole(event.target.value)}
                  placeholder="e.g. Quality Analyst, DevOps, Accountant"
                  required
                />
              </div>

              <div className="pb-0.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Sliders}
                  onClick={() => setShowPermissionsModal(true)}
                  className="h-9 text-xs font-semibold border-primary-300 dark:border-primary-700 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/50 shadow-xs shrink-0"
                >
                  Configure Permissions
                </Button>
              </div>
            </div>
          )}
          {!isSuperAdminCreatingAdmin && (
            <>
              <Select
                label="Department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                options={[
                  { label: 'Select Department', value: '', disabled: true },
                  ...DEPARTMENTS,
                ]}
                required
              />

              {formData.department === 'Other' && (
                <Input
                  label="Other Department"
                  name="otherDepartment"
                  value={otherDepartment}
                  onChange={(event) => setOtherDepartment(event.target.value)}
                  placeholder="Enter department"
                  required
                />
              )}

              <Select
                label="Position"
                name="position"
                value={formData.position}
                onChange={handleChange}
                options={[
                  { label: 'Select Position', value: '', disabled: true },
                  ...POSITIONS,
                ]}
                required
              />

              {formData.position === 'Other' && (
                <Input
                  label="Other Position"
                  name="otherPosition"
                  value={otherPosition}
                  onChange={(event) => setOtherPosition(event.target.value)}
                  placeholder="Enter position"
                  required
                />
              )}
            </>
          )}

          <PhoneInput
            label="Contact Phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            onValidationChange={handlePhoneValidationChange}
            required
          />

          <Input
            label="Location / Office"
            name="location"
            value={formData.location}
            onChange={handleChange}
            placeholder="e.g. Theni"
            required
          />

          <Input
            label="Country"
            name="country"
            value={formData.country}
            onChange={handleChange}
            placeholder="e.g. India"
            required
          />

          {initialData && (
            <>
              <Select
                label="Employment Status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                menuPlacement="top"
                options={EMPLOYMENT_STATUS_OPTIONS.map((status) => ({
                  label: status,
                  value: status,
                  className: getEmploymentStatusOptionClass(status),
                }))}
              />
              {formData.status.trim().toLowerCase() !== String(initialData.status || initialData.employment_status || 'Active').trim().toLowerCase() && (
                <label className="block space-y-1">
                  <span className="block text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                    Status Change Note <span className="text-slate-400">(optional)</span>
                  </span>
                  <textarea
                    value={statusChangeNotes}
                    onChange={(event) => setStatusChangeNotes(event.target.value)}
                    maxLength={500}
                    rows={2}
                    placeholder="Add the reason for this status change"
                    className="w-full resize-y rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary-500"
                  />
                </label>
              )}
            </>
          )}


        </div>
      </div>

      {/* Form Submission Actions */}
      <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="primary" size="sm" type="submit" isLoading={isLoading}>
          {initialData ? 'Save Employee Changes' : 'Create'}
        </Button>
      </div>

      {/* Pop-in Role Permissions Configuration Modal */}
      {showPermissionsModal && typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[10001] flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
              onClick={() => setShowPermissionsModal(false)}
            />

            {/* Modal Dialog */}
            <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col my-auto max-h-[88vh] animate-slide-up">
              {/* Header */}
              <div className="flex items-start justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                      Configure Permissions for {otherRole.trim() || 'Custom Role'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPermissionsModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Template Controls & Search Bar */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Quick Role Templates:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyTemplate('EMPLOYEE')}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-950/40 text-slate-700 dark:text-slate-300 hover:text-primary-600 transition-colors"
                    >
                      Employee
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTemplate('TL')}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-950/40 text-slate-700 dark:text-slate-300 hover:text-primary-600 transition-colors"
                    >
                      Team Lead (TL)
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTemplate('MANAGER')}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-950/40 text-slate-700 dark:text-slate-300 hover:text-primary-600 transition-colors"
                    >
                      Manager
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTemplate('HR')}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-950/40 text-slate-700 dark:text-slate-300 hover:text-primary-600 transition-colors"
                    >
                      HR
                    </button>
                    <span className="text-slate-300 dark:text-slate-700">|</span>
                    <button
                      type="button"
                      onClick={() => toggleAllPermissions(true)}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 hover:bg-primary-100 transition-colors"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAllPermissions(false)}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={moduleFilterQuery}
                    onChange={(e) => setModuleFilterQuery(e.target.value)}
                    placeholder="Search permissions by module name or description..."
                    className="w-full pl-9 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  {moduleFilterQuery && (
                    <button
                      type="button"
                      onClick={() => setModuleFilterQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Modules Grid */}
              <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-2 max-h-[50vh]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredModules.map((module) => {
                    const isChecked = Boolean(customPermissions[module.key]);
                    return (
                      <label
                        key={module.key}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isChecked
                          ? 'bg-primary-50/50 dark:bg-primary-950/30 border-primary-300 dark:border-primary-800'
                          : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleModulePermission(module.key)}
                          className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {module.name}
                            </span>
                            {isChecked && (
                              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                                Granted
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                            {module.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between shrink-0">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {allowedCount} of {PERMISSION_MODULES.length} modules granted
                </span>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={Check}
                  onClick={() => setShowPermissionsModal(false)}
                >
                  Apply & Close
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
      <ConfirmDialog
        isOpen={Boolean(validationAlert)}
        onClose={() => setValidationAlert(null)}
        onConfirm={() => setValidationAlert(null)}
        title={validationAlert?.title || 'Validation Required'}
        subtitle={validationAlert?.subtitle || 'Please review the form details'}
        message={validationAlert?.message || ''}
        confirmText="OK"
        showCancel={false}
        variant="warning"
      />
    </form>
  );
};

export default EmployeeForm;

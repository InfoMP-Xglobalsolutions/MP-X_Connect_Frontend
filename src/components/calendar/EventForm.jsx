import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Users,
  Repeat,
  MapPin,
  ChevronDown,
  Check,
  Plus,
  X,
  Lock,
  Globe,
  Plane,
  Building,
  Mail,
  Search,
  Trash2,
  UserCheck,
  Shield,
  Layers,
} from '@/icons/pageIcons';
import Button from '../common/Button';
import { employeeService } from '../../services/employeeService';
import { openProviderMailCompose } from '../../utils/projectMailTemplates';

const COLOR_OPTIONS = [
  { name: 'Sage Green', value: '#10B981', bgClass: 'bg-emerald-500' },
  { name: 'Peacock Blue', value: '#0284C7', bgClass: 'bg-sky-500' },
  { name: 'Indigo', value: '#6366F1', bgClass: 'bg-indigo-500' },
  { name: 'Lavender Purple', value: '#8B5CF6', bgClass: 'bg-purple-500' },
  { name: 'Flamingo Coral', value: '#F43F5E', bgClass: 'bg-rose-500' },
  { name: 'Amber Yellow', value: '#F59E0B', bgClass: 'bg-amber-500' },
  { name: 'Tangerine Orange', value: '#EA580C', bgClass: 'bg-orange-500' },
  { name: 'Graphite Slate', value: '#64748B', bgClass: 'bg-slate-500' },
];

export const EventForm = ({ onSubmit, onCancel, isLoading, initialData }) => {
  const user = useSelector((state) => state.auth?.user);

  // Tabs: 'event' | 'out_of_office'
  const [activeTab, setActiveTab] = useState('event');

  // Form State
  const [title, setTitle] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);

  // Date and Time
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('10:30');
  const [endTime, setEndTime] = useState('11:00');
  const [isAllDay, setIsAllDay] = useState(false);

  // Host / Organizer
  const defaultHost =
    user?.corporate_email ||
    user?.email ||
    (user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'admin@mpx.com' : 'admin@mpx.com');
  const [hostEmail, setHostEmail] = useState(defaultHost);
  const [isHostDropdownOpen, setIsHostDropdownOpen] = useState(false);
  const hostRef = useRef(null);

  // Attendees / Participants
  const [attendeesList, setAttendeesList] = useState([]);
  const [inviteInput, setInviteInput] = useState('');
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [allowForward, setAllowForward] = useState(true);
  const [participantPermission, setParticipantPermission] = useState('View participants');
  const [isPermissionMenuOpen, setIsPermissionMenuOpen] = useState(false);
  const permissionRef = useRef(null);
  const suggestRef = useRef(null);
  const manageRef = useRef(null);
  const inviteInputRef = useRef(null);

  // Corporate Employees Directory
  const [employees, setEmployees] = useState([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);

  // Associate with Zoho Mail ToDo
  const [associateZohoMail, setAssociateZohoMail] = useState(false);

  // Recurrence
  const [repeatOption, setRepeatOption] = useState('Does not repeat');
  const [isRepeatMenuOpen, setIsRepeatMenuOpen] = useState(false);
  const repeatRef = useRef(null);

  // Location and Room
  const [location, setLocation] = useState('');
  const [showRoomInput, setShowRoomInput] = useState(false);
  const [roomName, setRoomName] = useState('');

  // Calendar & Privacy / Status
  const [isPrivate, setIsPrivate] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState('Busy');
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const statusRef = useRef(null);

  // Description / Agenda
  const [description, setDescription] = useState('');

  // Fetch Employees for Corporate Directory
  useEffect(() => {
    let isMounted = true;
    const fetchDirectory = async () => {
      setIsLoadingEmployees(true);
      try {
        const list = await employeeService.getEmployees();
        if (isMounted && Array.isArray(list)) {
          const valid = list.filter((e) => e && (e.email || e.corporate_email || e.name));
          setEmployees(valid);
        }
      } catch (err) {
        console.error('Failed to load corporate employees:', err);
      } finally {
        if (isMounted) setIsLoadingEmployees(false);
      }
    };
    fetchDirectory();
    return () => {
      isMounted = false;
    };
  }, []);

  // Dynamic Corporate Groups
  const corporateGroups = useMemo(() => {
    const allEmails = employees
      .map((e) => (e.email || e.corporate_email || '').trim().toLowerCase())
      .filter((em) => em.includes('@'));

    const groups = [
      {
        id: 'all',
        name: 'All Employees',
        badge: 'All Employees',
        description: `Company-wide (${allEmails.length} corporate emails)`,
        emails: Array.from(new Set(allEmails)),
      },
    ];

    // Department-based groups
    const depts = {};
    employees.forEach((e) => {
      const dept = (e.department || '').trim();
      const mail = (e.email || e.corporate_email || '').trim().toLowerCase();
      if (dept && mail && mail.includes('@')) {
        if (!depts[dept]) depts[dept] = [];
        depts[dept].push(mail);
      }
    });

    Object.entries(depts).forEach(([deptName, mails]) => {
      const uniqueMails = Array.from(new Set(mails));
      if (uniqueMails.length > 0) {
        groups.push({
          id: `dept-${deptName}`,
          name: `${deptName} Team`,
          badge: deptName,
          description: `Department (${uniqueMails.length} members)`,
          emails: uniqueMails,
        });
      }
    });

    // Leadership / TL / Manager group
    const leads = employees
      .filter((e) => {
        const r = (e.role || e.job_role || '').toLowerCase();
        return r.includes('manager') || r.includes('tl') || r.includes('lead') || r.includes('admin');
      })
      .map((e) => (e.email || e.corporate_email || '').trim().toLowerCase())
      .filter((em) => em.includes('@'));

    if (leads.length > 0) {
      groups.push({
        id: 'leads',
        name: 'Managers & Team Leads',
        badge: 'Leadership',
        description: `Management (${Array.from(new Set(leads)).length} members)`,
        emails: Array.from(new Set(leads)),
      });
    }

    return groups;
  }, [employees]);

  // Filtered Colleagues Suggestions
  const filteredEmployees = useMemo(() => {
    const q = inviteInput.trim().toLowerCase();
    if (!q) {
      return employees.slice(0, 6);
    }
    return employees.filter((emp) => {
      const name = (emp.name || emp.full_name || '').toLowerCase();
      const email = (emp.email || emp.corporate_email || '').toLowerCase();
      const dept = (emp.department || '').toLowerCase();
      const role = (emp.role || emp.job_role || '').toLowerCase();
      const id = String(emp.empId || emp.id || '').toLowerCase();
      return (
        name.includes(q) ||
        email.includes(q) ||
        dept.includes(q) ||
        role.includes(q) ||
        id.includes(q)
      );
    });
  }, [employees, inviteInput]);

  // Filtered Corporate Groups
  const filteredGroups = useMemo(() => {
    const q = inviteInput.trim().toLowerCase();
    if (!q) return corporateGroups;
    return corporateGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.badge.toLowerCase().includes(q)
    );
  }, [corporateGroups, inviteInput]);

  // Lookup employee details by email
  const getEmployeeByEmail = (email) => {
    if (!email) return null;
    const clean = email.trim().toLowerCase();
    return employees.find(
      (e) => (e.email || e.corporate_email || '').trim().toLowerCase() === clean
    );
  };

  // Close menus on click outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (permissionRef.current && !permissionRef.current.contains(e.target)) {
        setIsPermissionMenuOpen(false);
      }
      if (repeatRef.current && !repeatRef.current.contains(e.target)) {
        setIsRepeatMenuOpen(false);
      }
      if (statusRef.current && !statusRef.current.contains(e.target)) {
        setIsStatusMenuOpen(false);
      }
      if (hostRef.current && !hostRef.current.contains(e.target)) {
        setIsHostDropdownOpen(false);
      }
      if (
        suggestRef.current &&
        !suggestRef.current.contains(e.target) &&
        inviteInputRef.current &&
        !inviteInputRef.current.contains(e.target)
      ) {
        setIsSuggestOpen(false);
      }
      if (manageRef.current && !manageRef.current.contains(e.target)) {
        setIsManageOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Format Helpers
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    const parts = String(dateStr).slice(0, 10).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
    const [year, monthNumber, dayNumber] = parts;
    const d = new Date(Date.UTC(year, monthNumber - 1, dayNumber));
    const day = String(dayNumber).padStart(2, '0');
    const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'Asia/Kolkata' });
    return `${day} ${month} ${year}`;
  };

  const formatTime12h = (time24) => {
    if (!time24) return '';
    const parts = String(time24).split(':');
    let h = parseInt(parts[0], 10);
    if (isNaN(h)) return time24;
    const m = parts[1] || '00';
    const ampm = h >= 12 ? 'pm' : 'am';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
  };

  // Initialize data
  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const initialDate = initialData?.date || todayStr;
    setStartDate(initialDate);
    setEndDate(initialDate);

    const initialStart =
      initialData?.start_time?.slice(0, 5) ||
      (initialData?.time?.includes('-') ? initialData.time.split('-')[0].trim() : '') ||
      '10:30';
    const initialEnd =
      initialData?.end_time?.slice(0, 5) ||
      (initialData?.time?.includes('-') ? initialData.time.split('-')[1].trim() : '') ||
      '11:00';
    setStartTime(initialStart.includes(':') ? initialStart : '10:30');
    setEndTime(initialEnd.includes(':') ? initialEnd : '11:00');

    if (initialData?.associate_zoho !== undefined) {
      setAssociateZohoMail(Boolean(initialData.associate_zoho));
    }
    setTitle(initialData?.title || '');
    setLocation(initialData?.location || '');
    setDescription(initialData?.description || '');

    if (Array.isArray(initialData?.attendees)) {
      setAttendeesList(initialData.attendees);
    } else if (typeof initialData?.attendees === 'string' && initialData.attendees.trim()) {
      setAttendeesList(initialData.attendees.split(',').map((s) => s.trim()).filter(Boolean));
    }
  }, [initialData]);

  // Add individual email to attendees
  const handleAddEmail = (email) => {
    if (!email) return;
    const clean = email.trim().toLowerCase();
    if (clean && !attendeesList.includes(clean)) {
      setAttendeesList((prev) => [...prev, clean]);
    }
    setInviteInput('');
    setIsSuggestOpen(false);
  };

  // Add a group of corporate emails
  const handleAddGroup = (group) => {
    if (!group || !Array.isArray(group.emails) || group.emails.length === 0) return;
    setAttendeesList((prev) => {
      const next = [...prev];
      group.emails.forEach((em) => {
        const clean = em.trim().toLowerCase();
        if (clean && !next.includes(clean)) {
          next.push(clean);
        }
      });
      return next;
    });
    setInviteInput('');
    setIsSuggestOpen(false);
  };

  // Remove attendee
  const handleRemoveAttendee = (target) => {
    setAttendeesList((prev) => prev.filter((a) => a !== target));
  };

  // Handle keydown in invite input
  const handleKeyDownInvite = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = inviteInput.trim().replace(/,/g, '');
      if (!val) return;

      // If user typed something that matches an employee
      const matched = employees.find(
        (emp) =>
          (emp.name || '').toLowerCase() === val.toLowerCase() ||
          (emp.email || emp.corporate_email || '').toLowerCase() === val.toLowerCase()
      );

      if (matched && (matched.email || matched.corporate_email)) {
        handleAddEmail(matched.email || matched.corporate_email);
      } else if (val.includes('@')) {
        handleAddEmail(val);
      } else if (filteredEmployees.length > 0) {
        const first = filteredEmployees[0];
        const email = first.email || first.corporate_email;
        if (email) handleAddEmail(email);
      }
    }
  };

  // Submit Handler
  const handleSubmit = (e) => {
    e.preventDefault();

    const formattedTime = isAllDay
      ? 'All Day (09:00 AM - 06:00 PM)'
      : `${formatTime12h(startTime)} - ${formatTime12h(endTime)}`;

    const fullLocation = roomName ? `${location ? location + ' • ' : ''}${roomName}` : location;

    const payload = {
      title: title.trim() || (activeTab === 'out_of_office' ? 'Out of office' : 'Untitled Event'),
      date: startDate,
      start_date: startDate,
      end_date: endDate || startDate,
      start_time: isAllDay ? '09:00:00' : `${startTime}:00`,
      end_time: isAllDay ? '18:00:00' : `${endTime}:00`,
      time: formattedTime,
      type: activeTab === 'out_of_office' ? 'out_of_office' : 'event',
      location: fullLocation || 'Virtual / Online',
      attendees: attendeesList,
      host_email: hostEmail,
      allow_forward: allowForward,
      participant_permission: participantPermission,
      associate_zoho: associateZohoMail,
      send_zoho_mail: associateZohoMail,
      description: [
        description,
        hostEmail ? `Host: ${hostEmail}` : null,
        repeatOption !== 'Does not repeat' ? `Recurrence: ${repeatOption}` : null,
        associateZohoMail ? 'Associated with: Zoho Mail ToDo' : null,
        isPrivate ? 'Status: Private event' : null,
        availabilityStatus ? `Availability: ${availabilityStatus}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
      color: selectedColor.value,
      is_all_day: isAllDay,
      recurrence: repeatOption,
      is_private: isPrivate,
      availability: availabilityStatus,
    };

    onSubmit(payload);
  };

  const organizerEmail = hostEmail || user?.email || 'admin@mpx.com';

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans text-slate-800 dark:text-slate-100">
      {/* 1. TITLE ROW */}
      <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a title"
          required
          autoFocus
          className="w-full text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 bg-transparent border-none focus:outline-none focus:ring-0 px-0"
        />
      </div>

      {/* 2. TAB SWITCHER (Event vs Out of office) */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => setActiveTab('event')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'event'
              ? 'border border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>Event</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('out_of_office')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'out_of_office'
              ? 'border border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Plane className="w-3.5 h-3.5" />
          <span>Out of office</span>
        </button>
      </div>

      {/* 3. PARTICIPANTS / CORPORATE INVITE ROW */}
      <div className="flex items-start gap-3 pt-1">
        <User className="w-4 h-4 text-slate-400 shrink-0 mt-2.5" />
        <div className="flex-1 space-y-2.5 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
          
          {/* Host badge / selector matching screenshot: [ (s) admin@mpx.com ▾ ] */}
          <div className="flex items-center gap-2">
            <div ref={hostRef} className="relative">
              <button
                type="button"
                onClick={() => setIsHostDropdownOpen(!isHostDropdownOpen)}
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">
                  {(hostEmail.trim().split('@')[0][0] || 'a').toLowerCase()}
                </span>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[220px] sm:max-w-xs">
                  {hostEmail}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {/* Host dropdown options */}
              {isHostDropdownOpen && (
                <div className="absolute left-0 top-full mt-1 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1 z-50">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    Host / Organizer Identity
                  </div>
                  {Array.from(
                    new Set([
                      'admin@mpx.com',
                      user?.corporate_email,
                      user?.email,
                      'thanusreeakshaya.su@mp-xglobalsolutions.com',
                    ].filter(Boolean))
                  ).map((emailOption) => (
                    <button
                      key={emailOption}
                      type="button"
                      onClick={() => {
                        setHostEmail(emailOption);
                        setIsHostDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                        hostEmail === emailOption ? 'bg-blue-50/60 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-semibold' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">{emailOption}</span>
                      {hostEmail === emailOption && <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Invite Input with Corporate Email Auto-complete */}
          <div className="relative">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500/20 transition-all">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                ref={inviteInputRef}
                type="text"
                value={inviteInput}
                onChange={(e) => {
                  setInviteInput(e.target.value);
                  setIsSuggestOpen(true);
                }}
                onFocus={() => setIsSuggestOpen(true)}
                onKeyDown={handleKeyDownInvite}
                placeholder="Invite individual participants or your groups"
                className="w-full bg-transparent border-none focus:outline-none text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 p-0"
              />
              {isLoadingEmployees && (
                <span className="text-[10px] text-slate-400 italic shrink-0">Loading...</span>
              )}
            </div>

            {/* Suggestions Popover */}
            {isSuggestOpen && (
              <div
                ref={suggestRef}
                className="absolute left-0 right-0 top-full mt-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden z-50 max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800"
              >
                {/* 1. Corporate Groups Section */}
                {filteredGroups.length > 0 && (
                  <div className="p-1.5 bg-slate-50/50 dark:bg-slate-900/50">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-blue-500" /> Corporate Groups
                      </span>
                      <span>Click to add group</span>
                    </div>
                    <div className="space-y-0.5">
                      {filteredGroups.map((grp) => (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => handleAddGroup(grp)}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors flex items-center justify-between group cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-bold text-xs flex items-center justify-center shrink-0">
                              <Users className="w-3.5 h-3.5" />
                            </span>
                            <div className="truncate">
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                {grp.name}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {grp.description}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800 shrink-0">
                            + Add All
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. Colleagues with Corporate Mail IDs Section */}
                <div className="p-1.5">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-500" /> Colleagues (Corporate Mail IDs)
                    </span>
                    <span>{filteredEmployees.length} matching</span>
                  </div>

                  {filteredEmployees.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-400 italic">
                      No matching corporate emails found in directory.
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {filteredEmployees.map((emp) => {
                        const corpEmail = (emp.email || emp.corporate_email || '').trim().toLowerCase();
                        const isInvited = attendeesList.includes(corpEmail);

                        return (
                          <button
                            key={emp.id || emp.empId || corpEmail}
                            type="button"
                            onClick={() => {
                              if (isInvited) {
                                handleRemoveAttendee(corpEmail);
                              } else if (corpEmail) {
                                handleAddEmail(corpEmail);
                              }
                            }}
                            className={`w-full text-left px-2 py-1.5 rounded-lg transition-colors flex items-center justify-between group cursor-pointer ${
                              isInvited
                                ? 'bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">
                                {(emp.name || corpEmail || 'E')[0]?.toUpperCase()}
                              </span>
                              <div className="truncate">
                                <p className="text-xs font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                  {emp.name}
                                </p>
                                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                                  {corpEmail || 'No corporate email'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-2">
                              {emp.department && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hidden sm:inline-block">
                                  {emp.department}
                                </span>
                              )}
                              {isInvited ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950 px-1.5 py-0.5 rounded">
                                  <Check className="w-3 h-3" /> Invited
                                </span>
                              ) : (
                                <span className="text-[10px] font-medium text-slate-400 group-hover:text-blue-500">
                                  + Invite
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Custom Email Option */}
                {inviteInput.trim() && inviteInput.includes('@') && !attendeesList.includes(inviteInput.trim().toLowerCase()) && (
                  <div className="p-1.5 bg-blue-50/40 dark:bg-blue-950/20">
                    <button
                      type="button"
                      onClick={() => handleAddEmail(inviteInput)}
                      className="w-full text-left px-2.5 py-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-medium flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">
                        + Invite "<strong>{inviteInput.trim()}</strong>"
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-600 text-white px-1.5 py-0.5 rounded">
                        Add Email
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Invited Participants Chips Display */}
          {attendeesList.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                <span>Invited Corporate Participants ({attendeesList.length})</span>
                <button
                  type="button"
                  onClick={() => setAttendeesList([])}
                  className="text-rose-500 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 max-h-36 overflow-y-auto p-1 rounded-lg bg-white/50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800">
                {attendeesList.map((attEmail) => {
                  const emp = getEmployeeByEmail(attEmail);
                  return (
                    <span
                      key={attEmail}
                      className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 border border-blue-200 dark:border-blue-900/60 text-[11px] shadow-2xs group"
                    >
                      <span className="w-4 h-4 rounded-full bg-blue-600 text-white font-black text-[9px] flex items-center justify-center shrink-0">
                        {(emp?.name || attEmail)[0]?.toUpperCase()}
                      </span>
                      <span className="font-medium max-w-[170px] truncate" title={attEmail}>
                        {emp?.name ? `${emp.name} (${attEmail})` : attEmail}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttendee(attEmail)}
                        className="hover:text-rose-500 text-blue-400 dark:text-blue-300 transition-colors cursor-pointer ml-0.5"
                        title="Remove attendee"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Options Row matching reference image:
              [x] Allow Forward • Manage • Permission : View participants ▾ */}
          <div className="flex flex-wrap items-center gap-3 pt-1.5 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/50 dark:border-slate-700/50">
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 select-none">
              <input
                type="checkbox"
                checked={allowForward}
                onChange={(e) => setAllowForward(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
              />
              <span className="font-medium">Allow Forward</span>
            </label>

            <span>•</span>

            {/* Permission Dropdown */}
            <div ref={permissionRef} className="relative">
              <button
                type="button"
                onClick={() => setIsPermissionMenuOpen(!isPermissionMenuOpen)}
                className="flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <span>
                  Permission : <strong className="text-slate-700 dark:text-slate-200">{participantPermission}</strong>
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isPermissionMenuOpen && (
                <div className="absolute left-0 bottom-full mb-1 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1 z-50">
                  {['View participants', 'Modify event', 'Invite others'].map((perm) => (
                    <button
                      key={perm}
                      type="button"
                      onClick={() => {
                        setParticipantPermission(perm);
                        setIsPermissionMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {perm}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. DATE AND TIME ROW */}
      <div className="flex items-start gap-3 pt-1">
        <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-2.5" />
        <div className="flex-1 space-y-2">
          {/* Start -> End Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Start Pill */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="bg-transparent border-none focus:outline-none text-xs font-semibold cursor-pointer text-slate-800 dark:text-slate-200 p-0"
              />
              {!isAllDay && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">|</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="bg-transparent border-none focus:outline-none text-xs font-medium cursor-pointer text-slate-700 dark:text-slate-300 p-0"
                  />
                </>
              )}
            </div>

            <span className="text-slate-400 text-xs font-bold">→</span>

            {/* End Pill */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200">
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-xs font-semibold cursor-pointer text-slate-800 dark:text-slate-200 p-0"
              />
              {!isAllDay && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">|</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="bg-transparent border-none focus:outline-none text-xs font-medium cursor-pointer text-slate-700 dark:text-slate-300 p-0"
                  />
                </>
              )}
            </div>
          </div>

          {/* Sub-row: All day • Asia/Kolkata */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200">
              <input
                type="checkbox"
                checked={isAllDay}
                onChange={(e) => setIsAllDay(e.target.checked)}
                className="rounded border-slate-300 text-primary-600 focus:ring-0"
              />
              <span>All day</span>
            </label>
            <span>•</span>
            <span className="text-slate-600 dark:text-slate-400">Asia/Kolkata</span>
          </div>
        </div>
      </div>

      {/* 5. RECURRENCE ROW */}
      <div className="flex items-start gap-3 pt-1">
        <Repeat className="w-4 h-4 text-slate-400 shrink-0 mt-2.5" />
        <div className="flex-1 relative" ref={repeatRef}>
          <button
            type="button"
            onClick={() => setIsRepeatMenuOpen(!isRepeatMenuOpen)}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span>{repeatOption}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {isRepeatMenuOpen && (
            <div className="absolute left-0 top-full mt-1 w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1 z-50">
              {['Does not repeat', 'Daily', 'Weekly', 'Monthly', 'Every weekday (Mon - Fri)'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setRepeatOption(opt);
                    setIsRepeatMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between ${
                    repeatOption === opt ? 'bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-semibold' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{opt}</span>
                  {repeatOption === opt && <Check className="w-3.5 h-3.5 text-blue-500" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 6. LOCATION & ADD ROOM */}
      <div className="flex items-start gap-3 pt-1">
        <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-2.5" />
        <div className="flex-1 space-y-2">
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location"
            className="w-full p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />

          {!showRoomInput ? (
            <button
              type="button"
              onClick={() => setShowRoomInput(true)}
              className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer font-medium"
            >
              Add room
            </button>
          ) : (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name (e.g. Conference Room A, Bridge 1)"
                className="w-full bg-transparent border-none focus:outline-none text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 p-0"
              />
              <button
                type="button"
                onClick={() => {
                  setRoomName('');
                  setShowRoomInput(false);
                }}
                className="p-1 hover:text-rose-500 text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 8. CALENDAR, PRIVACY & AVAILABILITY SECTION */}
      <div className="flex items-start gap-3 pt-1">
        <CalendarIcon className="w-4 h-4 text-slate-400 shrink-0 mt-2.5" />
        <div className="flex-1 space-y-2">
          {/* Calendar selector */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200">
            <span className="truncate">{user?.name || 'Corporate Calendar'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Sub-row: Private • Busy */}
          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="rounded border-slate-300 text-primary-600 focus:ring-0"
              />
              <span>Private</span>
            </label>
            <span>•</span>
            <div ref={statusRef} className="relative">
              <button
                type="button"
                onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                <span
                  className={`w-1.5 h-3 rounded-full ${
                    availabilityStatus === 'Busy'
                      ? 'bg-emerald-500'
                      : availabilityStatus === 'Free'
                      ? 'bg-blue-500'
                      : 'bg-amber-500'
                  }`}
                />
                <span>{availabilityStatus}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isStatusMenuOpen && (
                <div className="absolute left-0 top-full mt-1 w-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1 z-50">
                  {['Busy', 'Free', 'Tentative'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setAvailabilityStatus(st);
                        setIsStatusMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 9. DESCRIPTION / AGENDA SECTION */}
      <div className="pt-1">
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add description or agenda..."
          className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
      </div>

      {/* 10. BOTTOM ACTIONS */}
      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <Button variant="secondary" size="md" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="primary" size="md" type="submit" isLoading={isLoading}>
          Save
        </Button>
      </div>
    </form>
  );
};

export default EventForm;

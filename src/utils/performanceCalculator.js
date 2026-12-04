/**
 * Performance Calculator Utility
 * Accurately calculates:
 * 1. Leave & Attendance Score
 * 2. Project Completion Score
 * 3. Sprint Plan Velocity Score
 * 4. Overall Workforce / Employee Performance
 * 5. Period-over-period trend analysis & deltas
 */

/**
 * Normalizes text for loose matching
 */
const normalizeText = (text) => (text ? String(text).toLowerCase().trim() : '');

/**
 * Checks if an employee reference (ID, name, email) matches a target employee object
 */
/**
 * Checks if a task belongs to Sprint Plan
 */
export const isSprintTask = (task) => {
  if (!task) return false;
  if (task.isSprintTask === true || task.is_sprint_task === true) return true;
  if (task.isSprintTask === false) return false;

  const hasSprintProps = Boolean(
    task.sprint || task.sprint_duration || task.sprintDuration ||
    task.sprintStartDate || task.sprint_start_date ||
    task.sprintClosingDate || task.sprint_closing_date ||
    task.sprintWeek || task.sprint_week ||
    task.sprintMonth || task.sprint_month ||
    (task.taskType && String(task.taskType).trim() !== '') ||
    (task.task_type && String(task.task_type).trim() !== '')
  );

  if (hasSprintProps) return true;
  if (String(task.category || task.type || '').toLowerCase() === 'sprint') return true;

  return false;
};

/**
 * Checks if a task is associated with a specific project
 */
export const isProjectTask = (task) => {
  if (!task) return false;
  const pName = task.projectName || task.project_association || task.project || task.project_name;
  if (pName && String(pName).trim() !== '' && String(pName).toLowerCase() !== 'general') {
    return true;
  }
  if (task.projectId || task.project_id) {
    return true;
  }
  return false;
};

/**
 * Returns completion score for a given task status (0 - 100)
 */
export const getTaskProgressScore = (task) => {
  if (!task) return 0;
  const st = normalizeText(task.status || task.task_status);
  if (st === 'done' || st === 'completed' || st === 'delivered' || st === '100%') return 100;

  if (task.progress !== undefined && task.progress !== null && task.progress !== '') {
    const num = Number(task.progress);
    if (!isNaN(num)) return Math.min(100, Math.max(0, num));
  }
  if (task.task_progress !== undefined && task.task_progress !== null && task.task_progress !== '') {
    const num = Number(task.task_progress);
    if (!isNaN(num)) return Math.min(100, Math.max(0, num));
  }
  if (task.efficiency_status && String(task.efficiency_status).includes('%')) {
    const p = parseFloat(task.efficiency_status);
    if (!isNaN(p)) return Math.min(100, Math.max(0, p));
  }
  if (task.efficiencyStatus && String(task.efficiencyStatus).includes('%')) {
    const p = parseFloat(task.efficiencyStatus);
    if (!isNaN(p)) return Math.min(100, Math.max(0, p));
  }

  return 0; // Only show what percentage has actually updated
};

/**
 * Checks if a task matches a specific project
 */
export const isTaskForProject = (task, project) => {
  if (!task || !project) return false;
  const tProject = normalizeText(task.projectName || task.project_association || task.project || task.project_name);
  const tProjectId = normalizeText(task.projectId || task.project_id);
  const pTitle = normalizeText(project.title || project.project_title);
  const pId = normalizeText(project.id || project.rawId);
  const cleanPId = pId.replace(/^prj[-_]?/i, '');

  if (tProject && (tProject === pTitle || tProject === pId || tProject === cleanPId || tProject === `prj-${cleanPId}`)) {
    return true;
  }
  if (tProjectId && (tProjectId === pId || tProjectId === cleanPId || tProjectId === `prj-${cleanPId}` || tProjectId === pTitle)) {
    return true;
  }
  return false;
};

/**
 * Checks if an employee reference (ID, name, email) matches a target employee object strictly
 */
export const isMatchEmployee = (employee, ref) => {
  if (!employee || !ref) return false;

  // If ref is an object
  if (typeof ref === 'object') {
    const candidateId = ref.employeeId || ref.employee_id || ref.id || ref.empId;
    const candidateName = ref.employeeName || ref.employee_name || ref.name || ref.full_name;
    const candidateEmail = ref.employeeEmail || ref.employee_email || ref.email || ref.corporate_email;
    if (candidateId) {
      return isMatchEmployee(employee, candidateId);
    }
    if (candidateEmail) {
      return isMatchEmployee(employee, candidateEmail);
    }
    if (candidateName) {
      return isMatchEmployee(employee, candidateName);
    }
    return false;
  }

  const refStr = normalizeText(ref);
  if (!refStr) return false;

  // 1. Check ID matching
  const empId = normalizeText(employee.employee_id || employee.empId || employee.id);
  if (empId) {
    if (empId === refStr) return true;
    const cleanEmpId = empId.replace(/^mpx[-_]?emp[-_]?/i, '').replace(/^emp[-_]?/i, '').replace(/^mpx[-_]?/i, '');
    const cleanRef = refStr.replace(/^mpx[-_]?emp[-_]?/i, '').replace(/^emp[-_]?/i, '').replace(/^mpx[-_]?/i, '');
    if (cleanEmpId && cleanRef && cleanEmpId === cleanRef) {
      return true;
    }
  }

  // 2. Check Name matching - EXACT match (whitespace and punctuation normalized)
  const empName = normalizeText(employee.full_name || employee.name);
  if (empName) {
    if (empName === refStr) return true;
    const cleanEmpName = empName.replace(/[\s._-]+/g, ' ').trim();
    const cleanRefName = refStr.replace(/[\s._-]+/g, ' ').trim();
    if (cleanEmpName === cleanRefName) return true;
  }

  // 3. Check Email matching
  const empEmail = normalizeText(employee.corporate_email || employee.email || employee.personal_email);
  if (empEmail) {
    if (empEmail === refStr) return true;
    const empUser = empEmail.split('@')[0];
    const refUser = refStr.includes('@') ? refStr.split('@')[0] : refStr;
    if (empUser && refUser && empUser === refUser) {
      return true;
    }
  }

  return false;
};

/**
 * Checks whether a given date is a weekend (Saturday or Sunday)
 */
export const isWeekend = (dateObj) => {
  const d = new Date(dateObj);
  const day = d.getDay();
  return day === 0 || day === 6;
};

/**
 * Formats date object or date string to YYYY-MM-DD using local time
 */
export const toDateString = (dateObj) => {
  if (!dateObj) return '';
  if (typeof dateObj === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateObj)) {
    return dateObj.slice(0, 10);
  }
  const d = new Date(dateObj);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Get date boundaries and historical intervals for a timeframe
 */
export const getTimeframeBounds = (timeframe = 'Quarterly', baseDate = new Date()) => {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth(); // 0-indexed

  let start;
  let end;
  let prevStart;
  let prevEnd;
  let unitLabel = 'quarter';
  let intervals = [];

  switch (timeframe) {
    case 'Monthly': {
      unitLabel = 'month';
      start = new Date(year, month, 1);
      end = new Date(year, month + 1, 0, 23, 59, 59);

      prevStart = new Date(year, month - 1, 1);
      prevEnd = new Date(year, month, 0, 23, 59, 59);

      // 4 Weekly intervals for current month
      const daysInMonth = end.getDate();
      intervals = [
        { name: 'Week 1', start: new Date(year, month, 1), end: new Date(year, month, 7, 23, 59, 59) },
        { name: 'Week 2', start: new Date(year, month, 8), end: new Date(year, month, 14, 23, 59, 59) },
        { name: 'Week 3', start: new Date(year, month, 15), end: new Date(year, month, 21, 23, 59, 59) },
        { name: 'Week 4', start: new Date(year, month, 22), end: new Date(year, month, daysInMonth, 23, 59, 59) },
      ];
      break;
    }

    case '6 Months': {
      unitLabel = '6 months';
      start = new Date(year, month - 5, 1);
      end = new Date(year, month + 1, 0, 23, 59, 59);

      prevStart = new Date(year, month - 11, 1);
      prevEnd = new Date(year, month - 5, 0, 23, 59, 59);

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      intervals = [];
      for (let i = 5; i >= 0; i -= 1) {
        const d = new Date(year, month - i, 1);
        const m = d.getMonth();
        const y = d.getFullYear();
        intervals.push({
          name: monthNames[m],
          start: new Date(y, m, 1),
          end: new Date(y, m + 1, 0, 23, 59, 59),
        });
      }
      break;
    }

    case 'Annually': {
      unitLabel = 'year';
      start = new Date(year, 0, 1);
      end = new Date(year, 11, 31, 23, 59, 59);

      prevStart = new Date(year - 1, 0, 1);
      prevEnd = new Date(year - 1, 11, 31, 23, 59, 59);

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      intervals = monthNames.map((name, idx) => ({
        name,
        start: new Date(year, idx, 1),
        end: new Date(year, idx + 1, 0, 23, 59, 59),
      }));
      break;
    }

    case 'Quarterly':
    default: {
      unitLabel = 'quarter';
      const quarterIndex = Math.floor(month / 3); // 0, 1, 2, 3
      const qStartMonth = quarterIndex * 3;
      start = new Date(year, qStartMonth, 1);
      end = new Date(year, qStartMonth + 3, 0, 23, 59, 59);

      prevStart = new Date(year, qStartMonth - 3, 1);
      prevEnd = new Date(year, qStartMonth, 0, 23, 59, 59);

      intervals = [
        { name: 'Q1', start: new Date(year, 0, 1), end: new Date(year, 3, 0, 23, 59, 59) },
        { name: 'Q2', start: new Date(year, 3, 1), end: new Date(year, 6, 0, 23, 59, 59) },
        { name: 'Q3', start: new Date(year, 6, 1), end: new Date(year, 9, 0, 23, 59, 59) },
        { name: 'Q4', start: new Date(year, 9, 1), end: new Date(year, 12, 0, 23, 59, 59) },
      ];
      break;
    }
  }

  return { start, end, prevStart, prevEnd, unitLabel, intervals };
};

/**
 * Standard daily work constants:
 * - Total working hours for a day: 8 hours
 * - Lunch break: 1 hour
 * - Total required shift per day: 9 hours (8 hours work + 1 hour lunch)
 * - A leave day calculates as: 8 hours per day
 */
export const STANDARD_WORK_HOURS_PER_DAY = 8.0;
export const LUNCH_BREAK_HOURS = 1.0;
export const STANDARD_SHIFT_HOURS_PER_DAY = 9.0;
export const LEAVE_DAY_HOURS = 8.0;

/**
 * Parses a time string (e.g. "09:00:00", "09:30", "18:00", "06:30 PM", or seconds/decimal) into decimal hours (e.g. 9.5).
 */
export const parseTimeStringToHours = (timeVal) => {
  if (timeVal === null || timeVal === undefined || timeVal === '') return null;
  if (typeof timeVal === 'number') {
    if (timeVal > 24) return timeVal / 3600; // seconds to hours
    return timeVal;
  }
  const str = String(timeVal).trim();
  if (!str || str === '-') return null;

  // Handle 12-hour AM/PM format (e.g. "09:30 AM", "06:15 PM")
  const ampmMatch = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const seconds = ampmMatch[3] ? parseInt(ampmMatch[3], 10) : 0;
    const ampm = ampmMatch[4].toUpperCase();
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    return hours + minutes / 60 + seconds / 3600;
  }

  // Handle 24-hour format (e.g. "09:30:00", "18:00", "15:38:36")
  const match24 = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);
    const seconds = match24[3] ? parseInt(match24[3], 10) : 0;
    return hours + minutes / 60 + seconds / 3600;
  }

  const num = parseFloat(str);
  return isNaN(num) ? null : num;
};

/**
 * Calculates net working hours for an attendance record:
 * - Calculated by check-in and checkout time:
 *   Total shift = checkout - checkin
 *   1 hour lunch break is deducted: net hours = (total shift - 1 hour)
 * - If check-in / check-out is not recorded, falls back to hoursWorked / hours_logged / regularHours
 * - If marked present/active without checkout, gives standard 8.0 hours
 */
export const calculateAttendanceRecordHours = (record) => {
  if (!record) return 0;
  const st = normalizeText(record.status);
  if (st === 'absent') return 0;
  if (st === 'half day' || st === 'half_day') return 4.0;

  const inHours = parseTimeStringToHours(record.checkIn || record.check_in);
  const outHours = parseTimeStringToHours(record.checkOut || record.check_out);

  let shiftHours = 0;
  if (inHours !== null && outHours !== null) {
    let shiftDuration = outHours - inHours;
    if (shiftDuration < 0) shiftDuration += 24; // overnight shift

    // Total working hours = total shift - 1 hour lunch (if shift > 1h)
    shiftHours = shiftDuration > LUNCH_BREAK_HOURS
      ? shiftDuration - LUNCH_BREAK_HOURS
      : shiftDuration;
  }

  // Fallback to logged hours
  const logged = Number(
    record.hoursWorked !== undefined
      ? record.hoursWorked
      : (record.hours_logged || record.regularHours || record.regular_hours || 0)
  );
  let loggedHours = 0;
  if (logged > 0) {
    loggedHours = logged >= STANDARD_SHIFT_HOURS_PER_DAY ? logged - LUNCH_BREAK_HOURS : logged;
  }

  const netWorkingHours = Math.max(shiftHours, loggedHours);

  // If marked present, active, checked out, on break, away, or has a recorded check-in:
  // The employee attended the day. They receive full daily standard credit (at least 8.0 hours).
  // If they worked longer (e.g. approved overtime), credit the higher hours.
  const isPresent =
    Boolean(record.checkIn || record.check_in) ||
    ['present', 'active', 'checked out', 'on break', 'away', 'late'].includes(st);

  if (isPresent) {
    return Math.max(STANDARD_WORK_HOURS_PER_DAY, Math.round(netWorkingHours * 100) / 100);
  }

  return Math.round(netWorkingHours * 100) / 100;
};

/**
 * Calculate Leave & Attendance score for an employee:
 * - Performance is calculated by check-in / check-out time, total working hours per day, and leave days.
 * - Total working hours for a day: 8 hours work + 1 hour lunch = 9 hours total shift per day.
 * - A leave day calculates as 8 hours per day.
 * - Score = (Total Earned Hours / Total Expected Hours) * 100
 */
export const calculateEmployeeAttendanceScore = (
  employee,
  attendanceList = [],
  leavesList = [],
  holidaysList = [],
  bounds = null
) => {
  const holidaySet = new Set(
    (holidaysList || []).map((h) => (typeof h === 'string' ? h : h.holiday_date || h.date)).filter(Boolean)
  );

  const computeForBounds = (activeBounds) => {
    // 1. Filter attendance records for this employee
    const empRecords = (attendanceList || []).filter((r) => {
      const recEmpRef = r.employeeId || r.employee_id || r.name || r.employeeName || r.employee_name;
      if (!isMatchEmployee(employee, recEmpRef)) {
        return false;
      }
      if (activeBounds) {
        const dStr = toDateString(r.date || r.attendance_date);
        if (!dStr) return false;
        const recDate = new Date(`${dStr}T00:00:00`);
        if (recDate < activeBounds.start || recDate > activeBounds.end) return false;
      }
      return true;
    });

    let attendedEarnedHours = 0;
    const presentDates = new Set();
    const absentDates = new Set();

    empRecords.forEach((r) => {
      const dStr = toDateString(r.date || r.attendance_date);
      if (!dStr) return;

      const st = normalizeText(r.status);
      const isAbsent = st === 'absent';

      if (isAbsent) {
        absentDates.add(dStr);
      } else {
        const netHours = calculateAttendanceRecordHours(r);
        // Each attended day can earn up to standard working hours (or more if overtime)
        const earned = Math.min(STANDARD_WORK_HOURS_PER_DAY, netHours);
        attendedEarnedHours += earned;
        presentDates.add(dStr);
      }
    });

    // 2. Filter approved leaves for this employee
    const empLeaves = (leavesList || []).filter((l) => {
      const isApproved = normalizeText(l.status) === 'approved';
      if (!isApproved) return false;
      const leaveEmpRef = l.employee_id || l.employeeId || l.employee_name || l.employeeName;
      return isMatchEmployee(employee, leaveEmpRef);
    });

    const approvedLeaveDates = new Set();
    empLeaves.forEach((l) => {
      const sStr = toDateString(l.start_date || l.startDate);
      const eStr = toDateString(l.end_date || l.endDate);
      if (!sStr || !eStr) return;
      const sDate = new Date(`${sStr}T00:00:00`);
      const eDate = new Date(`${eStr}T00:00:00`);
      if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) return;

      const cur = new Date(sDate);
      while (cur <= eDate) {
        const dStr = toDateString(cur);
        const inBounds = !activeBounds || (cur >= activeBounds.start && cur <= activeBounds.end);
        // Leave is counted on working days (non-weekend, non-holiday) and not already attended
        if (inBounds && !isWeekend(cur) && !holidaySet.has(dStr) && !presentDates.has(dStr)) {
          approvedLeaveDates.add(dStr);
        }
        cur.setDate(cur.getDate() + 1);
      }
    });

    const presentCount = presentDates.size;
    const leaveCount = approvedLeaveDates.size;
    const absentCount = absentDates.size;
    const totalAccountableDays = presentCount + leaveCount + absentCount;

    // A leave day calculates as 8 hours per day
    const leaveEarnedHours = leaveCount * LEAVE_DAY_HOURS;
    const totalEarnedHours = attendedEarnedHours + leaveEarnedHours;
    const totalExpectedHours = totalAccountableDays * STANDARD_WORK_HOURS_PER_DAY;

    let score = 0;
    if (totalExpectedHours > 0) {
      score = Math.min(100, Math.round((totalEarnedHours / totalExpectedHours) * 100));
    }

    return {
      score,
      totalEarnedHours: Math.round(totalEarnedHours * 10) / 10,
      totalExpectedHours,
      presentCount,
      leaveCount,
      absentCount,
      totalAccountable: totalAccountableDays,
      hasActivity: totalAccountableDays > 0,
    };
  };

  // Run calculation within timeframe bounds
  let result = computeForBounds(bounds);

  // Fallback: If timeframe bounds have 0 records, evaluate all available records for this employee
  if (!result.hasActivity && bounds) {
    const allTimeResult = computeForBounds(null);
    if (allTimeResult.hasActivity) {
      result = allTimeResult;
    }
  }

  // Baseline fallback for active employees with zero recorded infractions:
  // If an active employee has no attendance/leave records recorded yet in the system,
  // their baseline attendance performance is 100% in good standing instead of an artificial 0%.
  if (!result.hasActivity) {
    const empStatus = normalizeText(employee?.employment_status || employee?.status || 'active');
    const isActive = empStatus === 'active' || empStatus === '';
    if (isActive) {
      return {
        score: 100,
        totalEarnedHours: STANDARD_WORK_HOURS_PER_DAY,
        totalExpectedHours: STANDARD_WORK_HOURS_PER_DAY,
        presentCount: 0,
        leaveCount: 0,
        absentCount: 0,
        totalAccountable: 0,
        hasActivity: false,
        isBaseline: true,
      };
    }
  }

  return result;
};

/**
 * Calculate Workforce Leave & Attendance score
 * Aggregates across all active employees or workforce records using check-in/out,
 * 8h work + 1h lunch (9h shift), and 8 hours per leave day.
 */
export const calculateWorkforceAttendanceScore = (
  employees = [],
  attendanceList = [],
  leavesList = [],
  holidaysList = [],
  bounds = null
) => {
  if (!employees.length) {
    // If no employee list provided, calculate across raw attendance and leaves lists
    const holidaySet = new Set(
      (holidaysList || []).map((h) => (typeof h === 'string' ? h : h.holiday_date || h.date)).filter(Boolean)
    );

    const filterInBounds = (list, dateKey) => {
      if (!bounds) return list;
      return (list || []).filter((item) => {
        const d = new Date(item[dateKey] || item.date || item.attendance_date);
        return d >= bounds.start && d <= bounds.end;
      });
    };

    let targetAtt = filterInBounds(attendanceList, 'attendance_date');
    let targetLeaves = filterInBounds(leavesList, 'start_date');

    if (!targetAtt.length && !targetLeaves.length && bounds) {
      targetAtt = attendanceList || [];
      targetLeaves = leavesList || [];
    }

    let earnedHours = 0;
    let expectedHours = 0;

    targetAtt.forEach((r) => {
      const st = normalizeText(r.status);
      if (st === 'absent') {
        expectedHours += STANDARD_WORK_HOURS_PER_DAY;
      } else {
        const net = calculateAttendanceRecordHours(r);
        earnedHours += Math.min(STANDARD_WORK_HOURS_PER_DAY, net);
        expectedHours += STANDARD_WORK_HOURS_PER_DAY;
      }
    });

    targetLeaves
      .filter((l) => normalizeText(l.status) === 'approved')
      .forEach((l) => {
        const sDate = new Date(`${l.start_date || l.startDate}T00:00:00`);
        const eDate = new Date(`${l.end_date || l.endDate}T00:00:00`);
        if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
          earnedHours += LEAVE_DAY_HOURS;
          expectedHours += STANDARD_WORK_HOURS_PER_DAY;
          return;
        }
        const cur = new Date(sDate);
        while (cur <= eDate) {
          const dStr = toDateString(cur);
          if (!isWeekend(cur) && !holidaySet.has(dStr)) {
            earnedHours += LEAVE_DAY_HOURS;
            expectedHours += STANDARD_WORK_HOURS_PER_DAY;
          }
          cur.setDate(cur.getDate() + 1);
        }
      });

    if (expectedHours > 0) {
      return Math.min(100, Math.round((earnedHours / expectedHours) * 1000) / 10);
    }
    return 100; // Default active baseline
  }

  const results = employees.map((emp) =>
    calculateEmployeeAttendanceScore(emp, attendanceList, leavesList, holidaysList, bounds)
  );

  const activeResults = results.filter((r) => r.hasActivity);
  if (!activeResults.length) {
    return 100;
  }

  const sumScores = activeResults.reduce((acc, r) => acc + r.score, 0);
  return Math.round((sumScores / activeResults.length) * 10) / 10;
};

/**
 * Calculates effective project progress (0 - 100)
 * Uses max of project.progress and the average progress of all tasks under this project (including sprint tasks choosing this project)
 */
export const getProjectEffectiveProgress = (project, tasksList = []) => {
  if (!project) return 0;
  const isCompleted = normalizeText(project.status || project.project_status) === 'completed' || Boolean(project.isClosed || project.is_closed);
  if (isCompleted) return 100;

  const directProg = Number(project.progress !== undefined ? project.progress : project.progress_percentage || 0);

  // Find all tasks associated with this project (both direct project tasks and sprint tasks choosing this project)
  const pTasks = (tasksList || []).filter((t) => isProjectTask(t) && isTaskForProject(t, project));

  if (pTasks.length > 0) {
    const taskProgressAvg = pTasks.reduce((sum, t) => sum + getTaskProgressScore(t), 0) / pTasks.length;
    return Math.round(Math.max(directProg, taskProgressAvg));
  }

  return Math.min(100, Math.max(0, directProg));
};

/**
 * Calculate Project Completion score for an employee
 */
export const calculateEmployeeProjectScore = (
  employee,
  projectsList = [],
  tasksList = []
) => {
  // 1. Project tasks assigned directly to this employee (whether created in Projects or in Sprint Plan with project chosen)
  const empProjectTasks = (tasksList || []).filter(
    (t) => isProjectTask(t) && isMatchEmployee(employee, t.assignee || t.assigned_employee || t.employee)
  );

  // 2. Projects where the employee is Lead / Manager or listed in team
  const empProjects = (projectsList || []).filter((p) => {
    const isLead = isMatchEmployee(employee, p.lead || p.project_lead || p.project_manager || p.manager || p.projectManager);
    const isTeam =
      p.teamMembers || p.team_members
        ? (p.team && Array.isArray(p.team)
            ? p.team.some((m) => isMatchEmployee(employee, m.name || m.employeeName || m))
            : normalizeText(p.teamMembers || p.team_members).includes(normalizeText(employee.full_name || employee.name)))
        : false;
    const hasAssignedTasks = empProjectTasks.some((t) => isTaskForProject(t, p));
    return isLead || isTeam || hasAssignedTasks;
  });

  // If employee has no project tasks and no project involvement, score is 0
  if (!empProjectTasks.length && !empProjects.length) {
    return 0;
  }

  // Task-level progress for this employee
  let taskAvg = 0;
  if (empProjectTasks.length > 0) {
    const sumTaskProgress = empProjectTasks.reduce((acc, t) => acc + getTaskProgressScore(t), 0);
    taskAvg = Math.round(sumTaskProgress / empProjectTasks.length);
  }

  // Project-level progress for projects this employee is involved in
  let projectAvg = 0;
  if (empProjects.length > 0) {
    const sumProjectProgress = empProjects.reduce((acc, p) => acc + getProjectEffectiveProgress(p, tasksList), 0);
    projectAvg = Math.round(sumProjectProgress / empProjects.length);
  }

  const isLeadOfAny = empProjects.some((p) =>
    isMatchEmployee(employee, p.lead || p.project_lead || p.project_manager || p.manager || p.projectManager)
  );

  if (isLeadOfAny && empProjectTasks.length > 0) {
    return Math.round(0.6 * projectAvg + 0.4 * taskAvg);
  }
  if (isLeadOfAny) {
    return projectAvg;
  }
  if (empProjectTasks.length > 0) {
    return taskAvg;
  }

  return projectAvg;
};

/**
 * Calculate Workforce Project Completion score
 */
export const calculateWorkforceProjectScore = (projectsList = [], tasksList = []) => {
  if (!projectsList.length) {
    const projTasks = (tasksList || []).filter(isProjectTask);
    if (!projTasks.length) return 0;
    const sum = projTasks.reduce((acc, t) => acc + getTaskProgressScore(t), 0);
    return Math.round(sum / projTasks.length);
  }

  const sumProgress = projectsList.reduce((acc, p) => {
    return acc + getProjectEffectiveProgress(p, tasksList);
  }, 0);

  return Math.round((sumProgress / projectsList.length) * 10) / 10;
};

/**
 * Parses numeric hours from numbers, strings, or mixed text (e.g., "8", "8.5", "8 hrs")
 */
export const parseTaskHours = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[^0-9.]/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

/**
 * Checks if a task is past its due date or sprint closing date
 */
export const isTaskOverdue = (task) => {
  if (!task) return false;
  const dDate = task.dueDate || task.due_date || task.sprintClosingDate || task.sprint_closing_date;
  if (!dDate) return false;
  try {
    const d = new Date(dDate);
    if (isNaN(d.getTime())) return false;
    d.setHours(23, 59, 59, 999);
    return d < new Date();
  } catch {
    return false;
  }
};

/**
 * Calculates Sprint Task Velocity Score (0 - 100) based on:
 * 1. Task Status (Completed, Delivered, In Progress, Review, Testing, Delayed, To Do)
 * 2. Actual Hours vs Estimated Hours (Completed on/under estimated vs Overrun)
 * 3. Whether the task was completed on time or delayed
 */
export const calculateSprintTaskVelocityScore = (task) => {
  if (!task) return { score: 0, weight: 1, isCompleted: false, isDelayed: false, estHours: 0, actHours: 0 };

  const rawStatus = task.status || task.task_status || '';
  const st = normalizeText(rawStatus);

  const estHours = parseTaskHours(task.estimatedHours !== undefined ? task.estimatedHours : task.estimated_hours);
  const actHours = parseTaskHours(task.actualHours !== undefined ? task.actualHours : task.actual_hours);

  const isCompleted =
    st === 'completed' ||
    st === 'delivered' ||
    st === 'done' ||
    st === 'closed' ||
    st === '100%' ||
    task.efficiencyStatus === '100%';

  const isReview =
    st === 'review' ||
    st.includes('review') ||
    st === 'testing' ||
    st.includes('qa') ||
    st.includes('test');

  const isInProgress =
    st === 'in_progress' ||
    st === 'in progress' ||
    st.includes('progress');

  const isExplicitDelayed =
    st === 'delayed' ||
    st.includes('delay') ||
    st === 'needs improvement';

  const isOverdue = isTaskOverdue(task);

  // A task is delayed if:
  // - status is explicitly marked Delayed / Needs Improvement
  // - past its due date / sprint closing date without completion
  // - actual hours logged exceeded estimated hours (when estimated hours > 0)
  const isDelayed = isExplicitDelayed || (isOverdue && !isCompleted) || (estHours > 0 && actHours > estHours);

  let score = 0;

  if (isCompleted) {
    if (estHours > 0 && actHours > 0) {
      if (actHours <= estHours) {
        // Task completed equal to or under estimated hours -> 100% velocity (on-time & efficient)
        score = 100;
      } else {
        // Task was completed, but actual hours exceeded estimated hours (delayed completion)
        // Velocity score is proportionally reduced by the delay/overrun: (estimated / actual) * 100
        score = Math.max(10, Math.min(100, Math.round((estHours / actHours) * 100)));
      }
    } else {
      // Completed with normal completion
      score = 100;
    }
  } else if (isDelayed) {
    // Task is delayed and NOT completed
    if (isReview) {
      // Review/testing stage but delayed past deadline or exceeded hours
      score = 40;
    } else if (isInProgress) {
      // In progress but delayed / hours overrun
      if (estHours > 0 && actHours > 0) {
        const ratio = estHours / actHours;
        score = Math.max(10, Math.min(35, Math.round(35 * ratio)));
      } else {
        score = 25;
      }
    } else {
      // Delayed and not started / to-do
      score = 0;
    }
  } else if (isReview) {
    // On-track Review / Testing
    score = 80;
  } else if (isInProgress) {
    // On-track In Progress: scaled by actual hours spent towards estimated hours (up to 60%)
    if (estHours > 0 && actHours > 0) {
      const progressRatio = Math.min(1, actHours / estHours);
      score = Math.max(30, Math.round(progressRatio * 60));
    } else {
      score = 50;
    }
  } else {
    // To Do / Pending / Backlog
    score = 0;
  }

  // Task weighting: weight by task scope (estimated hours or actual hours if present, minimum 1)
  const weight = estHours > 0 ? estHours : (actHours > 0 ? actHours : 1);

  return {
    score,
    weight,
    isCompleted,
    isDelayed,
    estHours,
    actHours,
  };
};

/**
 * Calculate Sprint Plan Velocity score for an employee
 * Calculated by sprint task status, actual hours vs estimated hours, and on-time vs delayed completion
 */
export const calculateEmployeeSprintScore = (employee, tasksList = []) => {
  const empSprintTasks = (tasksList || []).filter((t) =>
    isSprintTask(t) && isMatchEmployee(employee, t.assignee || t.assigned_employee || t.employee)
  );

  if (!empSprintTasks.length) return 100; // Baseline good standing when no sprint tasks are assigned

  let totalWeight = 0;
  let earnedPoints = 0;

  empSprintTasks.forEach((t) => {
    const { score, weight } = calculateSprintTaskVelocityScore(t);
    earnedPoints += score * weight;
    totalWeight += weight;
  });

  return totalWeight > 0 ? Math.round(earnedPoints / totalWeight) : 100;
};

/**
 * Calculate Workforce Sprint Plan Velocity score
 * Calculated across all workforce sprint tasks using task status, actual hours vs estimated hours, and on-time vs delayed completion
 */
export const calculateWorkforceSprintScore = (tasksList = []) => {
  const sprintTasks = (tasksList || []).filter(isSprintTask);
  if (!sprintTasks.length) return 100; // Baseline 100% when no sprint tasks are defined yet

  let totalWeight = 0;
  let earnedPoints = 0;

  sprintTasks.forEach((t) => {
    const { score, weight } = calculateSprintTaskVelocityScore(t);
    earnedPoints += score * weight;
    totalWeight += weight;
  });

  return totalWeight > 0 ? Math.round((earnedPoints / totalWeight) * 10) / 10 : 100;
};

/**
 * Computes all performance metrics and trends for the Performance Command Center
 */
export const computeAllPerformanceMetrics = ({
  employees = [],
  attendance = [],
  leaves = [],
  projects = [],
  tasks = [],
  holidays = [],
  timeframe = 'Quarterly',
  selectedEmployeeIds = [],
  comparisonMode = 'all',
}) => {
  const bounds = getTimeframeBounds(timeframe);

  // 1. Calculate scores for each employee
  const employeeScores = employees.map((emp) => {
    const attObj = calculateEmployeeAttendanceScore(emp, attendance, leaves, holidays, bounds);
    const projScore = calculateEmployeeProjectScore(emp, projects, tasks);
    const sprintScore = calculateEmployeeSprintScore(emp, tasks);

    const empSprintTasks = (tasks || []).filter((t) =>
      isSprintTask(t) && isMatchEmployee(emp, t.assignee || t.assigned_employee || t.employee)
    );

    // If employee has sprint tasks assigned, evaluate overall across Attendance & Sprint Velocity.
    // If employee has no sprint tasks assigned, overall score reflects their Attendance & Leave performance.
    const overall = empSprintTasks.length > 0
      ? Math.round((attObj.score + sprintScore) / 2)
      : attObj.score;

    return {
      employee: emp,
      id: emp.id || emp.empId || emp.employee_id,
      name: emp.name ? emp.name.split(' ')[0] : 'Staff',
      fullName: emp.name || emp.full_name || 'Staff Member',
      department: emp.department || 'General',
      attendance: attObj.score,
      projects: projScore,
      sprint: sprintScore,
      overall,
      hasActivity: attObj.hasActivity || projScore > 0 || empSprintTasks.length > 0,
    };
  });

  // Selected employees filter
  const selectedScores = employeeScores.filter((row) =>
    selectedEmployeeIds.includes(row.id) || selectedEmployeeIds.includes(row.employee.employee_id)
  );

  const activeRows = comparisonMode === 'selected' && selectedScores.length > 0 ? selectedScores : employeeScores;

  // 2. Workforce / Top-level Cards Calculation
  let workforceAttendance;
  let workforceProjects;
  let workforceSprint;

  if (comparisonMode === 'selected' && selectedScores.length > 0) {
    const sumAtt = selectedScores.reduce((acc, r) => acc + r.attendance, 0);
    const sumProj = selectedScores.reduce((acc, r) => acc + r.projects, 0);
    const sumSprint = selectedScores.reduce((acc, r) => acc + r.sprint, 0);
    workforceAttendance = Math.round((sumAtt / selectedScores.length) * 10) / 10;
    workforceProjects = Math.round((sumProj / selectedScores.length) * 10) / 10;
    workforceSprint = Math.round((sumSprint / selectedScores.length) * 10) / 10;
  } else {
    workforceAttendance = calculateWorkforceAttendanceScore(employees, attendance, leaves, holidays, bounds);
    workforceProjects = calculateWorkforceProjectScore(projects, tasks);
    workforceSprint = calculateWorkforceSprintScore(tasks);
  }

  const workforceOverall = Math.round(((workforceAttendance + workforceSprint) / 2) * 10) / 10;

  // 3. Historical / Previous Period Calculation for Comparison Deltas
  const prevBounds = { start: bounds.prevStart, end: bounds.prevEnd };
  const prevAttendance = calculateWorkforceAttendanceScore(employees, attendance, leaves, holidays, prevBounds);
  const prevProjects = workforceProjects;
  const prevSprint = workforceSprint;
  const prevOverall = Math.round(((prevAttendance + prevSprint) / 2) * 10) / 10;

  const formatDelta = (current, previous, label) => {
    if (previous === 0 && current > 0) return { text: `Active (${current}%)`, positive: true, delta: current };
    const diff = Math.round((current - previous) * 10) / 10;
    if (diff > 0) return { text: `▲ +${diff}% vs last ${label}`, positive: true, delta: diff };
    if (diff < 0) return { text: `▼ ${diff}% vs last ${label}`, positive: false, delta: diff };
    return { text: `0.0% vs last ${label}`, positive: true, delta: 0 };
  };

  const deltas = {
    attendance: formatDelta(workforceAttendance, prevAttendance, bounds.unitLabel),
    projects: formatDelta(workforceProjects, prevProjects, bounds.unitLabel),
    sprint: formatDelta(workforceSprint, prevSprint, bounds.unitLabel),
    overall: formatDelta(workforceOverall, prevOverall, bounds.unitLabel),
  };

  // 4. Trend Data Generation for LineChart
  const trendData = bounds.intervals.map((interval) => {
    const intBounds = { start: interval.start, end: interval.end };
    const intAtt = calculateWorkforceAttendanceScore(employees, attendance, leaves, holidays, intBounds);

    const isFuture = interval.start > new Date();
    const attVal = isFuture ? null : intAtt || workforceAttendance;
    const projVal = isFuture ? null : workforceProjects;
    const sprintVal = isFuture ? null : workforceSprint;

    return {
      name: interval.name,
      attendance: attVal,
      projects: projVal,
      sprint: sprintVal,
    };
  });

  // 5. Department Breakdown
  const departmentMap = {};
  activeRows.forEach((row) => {
    const dept = row.department || 'Unassigned';
    if (!departmentMap[dept]) {
      departmentMap[dept] = { name: dept, totalScore: 0, count: 0 };
    }
    departmentMap[dept].totalScore += row.overall;
    departmentMap[dept].count += 1;
  });

  const departmentData = Object.values(departmentMap).map((d) => ({
    name: d.name,
    score: Math.round(d.totalScore / d.count),
  }));

  // 6. Ranking: Higher overall score first; if tied, employee with real activity ranks above baseline
  const rankingRows = [...activeRows].sort((a, b) => {
    if (b.overall !== a.overall) return b.overall - a.overall;
    if (b.hasActivity !== a.hasActivity) return (b.hasActivity ? 1 : 0) - (a.hasActivity ? 1 : 0);
    return (a.fullName || '').localeCompare(b.fullName || '');
  });

  return {
    workforceAttendance,
    workforceProjects,
    workforceSprint,
    workforceOverall,
    deltas,
    trendData,
    scoreRows: activeRows,
    rankingRows,
    departmentData,
    bounds,
  };
};
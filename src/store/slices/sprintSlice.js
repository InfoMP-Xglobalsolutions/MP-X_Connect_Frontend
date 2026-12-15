import { createSlice } from '@reduxjs/toolkit';

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isWorkday = (date, holidays) => (
  date.getDay() !== 0 &&
  date.getDay() !== 6 &&
  !holidays.has(toDateKey(date))
);

const nextWorkday = (date, holidays) => {
  const result = new Date(date);
  do {
    result.setDate(result.getDate() + 1);
  } while (!isWorkday(result, holidays));
  return result;
};

const getFirstMonday = (year) => {
  const date = new Date(year, 0, 1);
  while (date.getDay() !== 1) date.setDate(date.getDate() + 1);
  return date;
};

const createSprint = (start, index, holidays) => {
  const sprintStart = new Date(start);
  let sprintEnd = new Date(sprintStart);
  let workingDays = 0;

  while (workingDays < 10) {
    if (isWorkday(sprintEnd, holidays)) workingDays += 1;
    if (workingDays < 10) sprintEnd.setDate(sprintEnd.getDate() + 1);
  }

  const formatDate = (date, includeYear = false) => date.toLocaleDateString('en-US', {
 timeZone: 'Asia/Kolkata',    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
  const crossesYear = sprintStart.getFullYear() !== sprintEnd.getFullYear();

  return {
    id: toDateKey(sprintStart),
    name: `Sprint ${index + 1} (${formatDate(sprintStart)} - ${formatDate(sprintEnd, crossesYear)})`,
    active: false,
    dates: `${formatDate(sprintStart, true)} - ${formatDate(sprintEnd, true)}`,
    startDate: toDateKey(sprintStart),
    endDate: toDateKey(sprintEnd),
    nextStartDate: toDateKey(nextWorkday(sprintEnd, holidays)),
  };
};

export const buildTwoWeekSprints = (governmentHolidays = []) => {
  const today = new Date();
  const year = today.getFullYear();
  const holidays = new Set(governmentHolidays.map((holiday) => (
    typeof holiday === 'string' ? holiday : holiday.holiday_date
  )).filter(Boolean));
  const sprints = [];
  let start = getFirstMonday(year);

  for (let index = 0; index < 27; index += 1) {
    const sprint = createSprint(start, index, holidays);
    const startDate = new Date(`${sprint.startDate}T00:00:00`);
    const endDate = new Date(`${sprint.endDate}T00:00:00`);
    sprint.active = today >= startDate && today <= endDate;
    sprints.push(sprint);
    start = new Date(`${sprint.nextStartDate}T00:00:00`);
  }

  return sprints;
};

const initialSprints = [];
const initialSelectedSprint = '';

const sprintSlice = createSlice({
  name: 'sprint',
  initialState: {
    sprints: initialSprints,
    selectedSprint: initialSelectedSprint,
    sprintTasks: [],
    filterEmployee: 'All',
    filterTaskType: 'All',
    filterPriority: 'All',
    searchQuery: '',
    loading: false,
    error: null,
    governmentHolidays: [],
    closedSprintIds: [],
  },
  reducers: {
    setSelectedSprint: (state, action) => {
      state.selectedSprint = action.payload;
    },
    setFilterEmployee: (state, action) => {
      state.filterEmployee = action.payload;
    },
    setFilterTaskType: (state, action) => {
      state.filterTaskType = action.payload;
    },
    setFilterPriority: (state, action) => {
      state.filterPriority = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    addSprintTask: (state, action) => {
      const newTask = {
        ...action.payload,
        id: action.payload.id,
        status: action.payload.status || 'In Progress',
        planningHours: (Number(action.payload.totalHours) || 80) - (Number(action.payload.leaveHours) || 0),
        bugs: action.payload.bugs || '-',
        remarks: (action.payload.remarks && String(action.payload.remarks).trim().toLowerCase() !== 'added to sprint' && action.payload.remarks !== '-') ? action.payload.remarks : '',
      };
      const idx = state.sprintTasks.findIndex((t) => t.id === newTask.id);
      if (idx !== -1) {
        state.sprintTasks[idx] = { ...state.sprintTasks[idx], ...newTask };
      } else {
        state.sprintTasks.push(newTask);
      }
    },
    updateSprintTask: (state, action) => {
      if (!action.payload) return;
      const p = action.payload;
      const pId = String(p.id || '').trim().toLowerCase();
      const pRawId = String(p.rawId || '').trim().toLowerCase();
      const cleanPId = pId.replace(/^sprint-/i, '');

      const index = state.sprintTasks.findIndex((t) => {
        if (!t) return false;
        const tid = String(t.id || '').trim().toLowerCase();
        const traw = String(t.rawId || '').trim().toLowerCase();
        const cleanTid = tid.replace(/^sprint-/i, '');
        const cleanTraw = traw.replace(/^sprint-/i, '');

        return (
          (pId && (tid === pId || traw === pId)) ||
          (pRawId && (traw === pRawId || tid === pRawId)) ||
          (cleanPId && (cleanTid === cleanPId || cleanTraw === cleanPId))
        );
      });

      if (index !== -1) {
        state.sprintTasks[index] = {
          ...state.sprintTasks[index],
          ...p,
          planningHours: (Number(p.totalHours) || state.sprintTasks[index].totalHours) - 
                         (Number(p.leaveHours) !== undefined ? Number(p.leaveHours) : state.sprintTasks[index].leaveHours),
        };
      } else {
        state.sprintTasks.push(p);
      }
    },
    setSprintTasks: (state, action) => {
      state.sprintTasks = action.payload || [];
    },
    deleteSprintTask: (state, action) => {
      const targetStr = String(action.payload || '').trim().toLowerCase();
      const cleanTarget = targetStr.replace(/^sprint-/i, '');
      state.sprintTasks = state.sprintTasks.filter((t) => {
        if (!t) return false;
        const tid = String(t.id || '').trim().toLowerCase();
        const traw = String(t.rawId || '').trim().toLowerCase();
        const cleanTid = tid.replace(/^sprint-/i, '');
        const cleanTraw = traw.replace(/^sprint-/i, '');
        if (tid === targetStr || traw === targetStr) return false;
        if (cleanTarget && (cleanTid === cleanTarget || cleanTraw === cleanTarget)) return false;
        return true;
      });
    },
    addSprint: (state, action) => {
      state.sprints.unshift(action.payload);
      state.selectedSprint = action.payload.name;
    },
    setGovernmentHolidays: (state, action) => {
      state.governmentHolidays = action.payload;
    },
    closeSelectedSprint: (state) => {
      const currentIndex = state.sprints.findIndex((sprint) => sprint.name === state.selectedSprint);
      if (currentIndex === -1) return;
      const currentSprint = state.sprints[currentIndex];
      state.closedSprintIds.push(currentSprint.id);
      const nextSprint = state.sprints[currentIndex + 1];
      if (nextSprint) state.selectedSprint = nextSprint.name;
    },
  },
});

export const {
  setSelectedSprint,
  setFilterEmployee,
  setFilterTaskType,
  setFilterPriority,
  setSearchQuery,
  addSprintTask,
  setSprintTasks,
  updateSprintTask,
  deleteSprintTask,
  addSprint,
  setGovernmentHolidays,
  closeSelectedSprint,
} = sprintSlice.actions;

export default sprintSlice.reducer;

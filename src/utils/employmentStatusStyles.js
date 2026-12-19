const STATUS_STYLES = {
  active: {
    option: 'text-emerald-700 dark:text-emerald-300',
    text: 'text-emerald-600 dark:text-emerald-400',
    badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  },
  probation: {
    option: 'text-amber-700 dark:text-amber-300',
    text: 'text-amber-600 dark:text-amber-400',
    badge: 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/20',
  },
  'notice period': {
    option: 'text-orange-700 dark:text-orange-300',
    text: 'text-orange-600 dark:text-orange-400',
    badge: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20',
  },
  'on hold': {
    option: 'text-slate-600 dark:text-slate-300',
    text: 'text-slate-600 dark:text-slate-400',
    badge: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20',
  },
  resigned: {
    option: 'text-rose-700 dark:text-rose-300',
    text: 'text-rose-600 dark:text-rose-400',
    badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
  },
  terminated: {
    option: 'text-red-700 dark:text-red-300',
    text: 'text-red-600 dark:text-red-400',
    badge: 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20',
  },
  'on leave': {
    option: 'text-sky-700 dark:text-sky-300',
    text: 'text-sky-600 dark:text-sky-400',
    badge: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  },
  retired: {
    option: 'text-violet-700 dark:text-violet-300',
    text: 'text-violet-600 dark:text-violet-400',
    badge: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
  },
  relieved: {
    option: 'text-gray-600 dark:text-gray-300',
    text: 'text-gray-600 dark:text-gray-400',
    badge: 'bg-gray-500/10 text-gray-700 dark:text-gray-300 border-gray-500/20',
  },
};

export const EMPLOYMENT_STATUS_OPTIONS = [
  'Active',
  'Probation',
  'Notice Period',
  'On Hold',
  'Resigned',
  'Terminated',
  'On Leave',
  'Retired',
  'Relieved',
];

const getStyles = (status) => STATUS_STYLES[String(status || 'Active').trim().toLowerCase()] || STATUS_STYLES.active;

export const getEmploymentStatusOptionClass = (status) => getStyles(status).option;
export const getEmploymentStatusTextClass = (status) => getStyles(status).text;
export const getEmploymentStatusBadgeClass = (status) => getStyles(status).badge;

import React from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Coffee,
  FileClock,
  LogIn,
  LogOut,
  Users,
  Utensils,
} from '@/icons/pageIcons';
import StatCard from '../dashboard/StatCard';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';

const statusLabel = (record) => {
  if (record.status === 'Away' || (record.breakStatus && record.breakStatus !== 'None')) return 'On Break';
  if (record.checkOut) return 'Checked Out';
  if (record.checkIn) return 'Present';
  return 'Absent';
};

export const AttendanceDashboardView = ({
  authUser,
  attendance,
  monthlySummary,
  monthlyEmployees,
  selectedMonth,
  setSelectedMonth,
  selectedEmployeeId,
  setSelectedEmployeeId,
  isAdmin,
  myTodayRecord,
  loading,
  actionMessage,
  handleAction,
  overtimeRequests,
  overtimeDate,
  setOvertimeDate,
  overtimeReason,
  setOvertimeReason,
  overtimeMessage,
  submitOvertimeRequest,
  isAdminReviewer,
  updateOvertimeStatus,
}) => {
  const monthStart = new Date(`${selectedMonth}-01T00:00:00`);
  const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
  const firstDay = monthStart.getDay();
  const monthLabel = monthStart.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',month: 'short', year: 'numeric' });
  const today = new Date().toISOString().slice(0, 10);
  const monthRecords = attendance.filter((record) => record.date?.startsWith(selectedMonth));
  const presentCount = monthRecords.filter((record) => record.checkIn).length;
  const breakCount = monthRecords.filter((record) => record.breakStatus && record.breakStatus !== 'None').length;
  const checkedOutCount = monthRecords.filter((record) => record.checkOut).length;
  const absentCount = Math.max(0, monthlySummary.reduce((total, item) => total + item.workingDays, 0) - presentCount);
  const monthHours = monthRecords.reduce((total, record) => total + Number(record.hoursWorked || 0), 0);
  const overtimeHours = monthRecords.reduce((total, record) => total + Number(record.overtimeHours || 0), 0);
  const canRequestOvertime = ['EMPLOYEE', 'MANAGER', 'HR', 'TL'].includes((authUser?.role || '').toUpperCase());
  const dayCells = Array.from({ length: firstDay + daysInMonth }, (_, index) => {
    if (index < firstDay) return null;
    return `${selectedMonth}-${String(index - firstDay + 1).padStart(2, '0')}`;
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-primary-600 dark:text-primary-400">Good morning, {authUser?.name || 'there'} 👋</p>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight mt-1">Workforce Attendance</h1>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-primary-500" />
          <input type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold" aria-label="Select attendance month" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        <StatCard title="Total Employees" value={monthlyEmployees.length} change={0} icon={Users} color="primary" />
        <StatCard title="Working Days" value={monthlySummary[0]?.workingDays || 0} change={0} icon={CalendarDays} color="emerald" />
        <StatCard title="On Duty" value={presentCount} change={0} icon={CheckCircle2} color="amber" />
        <StatCard title="On Break" value={breakCount} change={0} icon={Coffee} color="purple" />
        <StatCard title="Overtime" value={`${overtimeHours.toFixed(1)} hrs`} change={0} icon={FileClock} color="rose" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <section className="xl:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2"><CalendarDays className="w-4 h-4 text-primary-500" /> Attendance overview</h2>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-slate-500"><span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-emerald-500" /> Present</span><span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-amber-400" /> Break</span><span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-rose-400" /> Absent</span></div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day} className="py-1 font-semibold text-slate-400">{day}</span>)}
            {dayCells.map((date, index) => {
              const record = date ? monthRecords.find((item) => item.date === date) : null;
              const state = record?.breakStatus && record.breakStatus !== 'None' ? 'bg-amber-100 text-amber-700' : record?.checkIn ? 'bg-emerald-100 text-emerald-700' : date && date <= today ? 'bg-rose-50 text-rose-500' : 'bg-slate-50 text-slate-400';
              return <span key={`${date || 'blank'}-${index}`} className={`min-h-8 flex items-center justify-center rounded-lg font-semibold ${date ? state : ''}`}>{date ? Number(date.slice(-2)) : ''}</span>;
            })}
          </div>
          <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div><p className="text-[10px] text-slate-400">Present days</p><p className="text-lg font-extrabold text-emerald-600">{presentCount}</p></div>
            <div><p className="text-[10px] text-slate-400">Completed shifts</p><p className="text-lg font-extrabold text-primary-600">{checkedOutCount}</p></div>
            <div><p className="text-[10px] text-slate-400">Hours logged</p><p className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{monthHours.toFixed(1)}h</p></div>
          </div>
        </section>

        <section className="xl:col-span-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2"><p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Shift status</p><span className={`w-2 h-2 rounded-full ${myTodayRecord?.checkIn && !myTodayRecord?.checkOut ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} /></div>
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2">{myTodayRecord?.checkIn ? 'Active shift' : 'Not checked in'}</p>
          <div className="flex flex-wrap gap-1.5">
            <button title="Check in" onClick={() => handleAction('check-in', 'Check-In')} disabled={loading || (myTodayRecord && myTodayRecord.checkIn && !myTodayRecord.checkOut)} className="flex items-center justify-center gap-1 rounded-md bg-emerald-500 px-2 py-1.5 text-[10px] font-bold text-white disabled:opacity-40"><LogIn className="w-3 h-3" /> In</button>
            <button title="Start or end 15-minute break" onClick={() => handleAction('short-break', 'Short Break')} disabled={loading || !myTodayRecord?.checkIn || myTodayRecord?.checkOut} className="flex items-center justify-center gap-1 rounded-md bg-amber-500 px-2 py-1.5 text-[10px] font-bold text-white disabled:opacity-40"><Coffee className="w-3 h-3" /> 15m</button>
            <button title="Start or end 60-minute meal break" onClick={() => handleAction('meal-break', 'Meal Break')} disabled={loading || !myTodayRecord?.checkIn || myTodayRecord?.checkOut} className="flex items-center justify-center gap-1 rounded-md bg-indigo-500 px-2 py-1.5 text-[10px] font-bold text-white disabled:opacity-40"><Utensils className="w-3 h-3" /> 60m</button>
            <button title="Check out" onClick={() => handleAction('check-out', 'Check-Out')} disabled={loading || !myTodayRecord?.checkIn || myTodayRecord?.checkOut} className="flex items-center justify-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10px] font-bold text-rose-600 disabled:opacity-40"><LogOut className="w-3 h-3" /> Out</button>
          </div>
          {actionMessage && <p className="mt-2 text-[10px] text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {actionMessage}</p>}
        </section>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <section className="xl:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><h2 className="text-sm font-medium text-slate-900 dark:text-slate-100">Employee attendance details</h2></div>{isAdmin && <select value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-[11px]"><option value="all">All employees</option>{monthlyEmployees.map((employee) => <option key={employee.employee_id || employee.employeeId || employee.id} value={employee.employee_id || employee.employeeId || employee.id}>{employee.full_name || employee.name}</option>)}</select>}</div>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-50 dark:bg-slate-800/50 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="px-4 py-3">Employee</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Working</th><th className="px-3 py-3">Break</th><th className="px-3 py-3">Hours</th><th className="px-3 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{attendance.slice(0, 10).map((record) => <tr key={record.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"><td className="px-4 py-3"><div className="flex items-center gap-2"><Avatar name={record.name} size="xs" /><div><p className="font-bold text-slate-800 dark:text-slate-200">{record.name}</p><p className="text-[10px] text-slate-400">{record.employeeId}</p></div></div></td><td className="px-3 py-3 text-slate-500">{record.date}</td><td className="px-3 py-3 font-mono text-slate-600">{record.checkIn || '-'}</td><td className="px-3 py-3 text-amber-600">{record.shortBreakTime || '-'}</td><td className="px-3 py-3 font-bold">{record.hoursWorked ? `${record.hoursWorked}h` : '-'}</td><td className="px-3 py-3"><Badge variant={statusLabel(record) === 'Present' ? 'success' : statusLabel(record) === 'On Break' ? 'warning' : 'neutral'} size="sm" dot>{statusLabel(record)}</Badge></td></tr>)}</tbody></table></div>
        </section>

        {canRequestOvertime && <section className="rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-5 text-white shadow-sm"><div className="flex items-center justify-between"><div><p className="text-[10px] uppercase tracking-wider text-indigo-100 font-bold">Overtime request</p><h2 className="text-lg font-medium mt-1">Need extra hours?</h2></div><FileClock className="w-5 h-5 text-indigo-100" /></div><p className="text-xs text-indigo-100 mt-2 mb-4">Request approval before working overtime.</p><form onSubmit={submitOvertimeRequest} className="space-y-2.5"><input type="date" min={new Date().toISOString().split('T')[0]} value={overtimeDate} onChange={(event) => setOvertimeDate(event.target.value)} required className="w-full rounded-lg border-0 bg-white/95 px-3 py-2 text-xs text-slate-800" /><input value={overtimeReason} onChange={(event) => setOvertimeReason(event.target.value)} required minLength={3} placeholder="Reason for overtime" className="w-full rounded-lg border-0 bg-white/95 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400" /><button type="submit" className="w-full rounded-lg bg-white px-3 py-2.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50">Send for approval</button></form>{overtimeMessage && <p className="mt-3 text-[11px] text-indigo-100">{overtimeMessage}</p>}<div className="mt-5 pt-4 border-t border-white/20 flex items-center justify-between"><span className="text-xs text-indigo-100">Pending requests</span><span className="text-xl font-extrabold">{overtimeRequests.filter((request) => request.status === 'Pending').length}</span></div></section>}
      </div>

      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden"><div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between"><div><h2 className="text-sm font-medium text-slate-900 dark:text-slate-100">Overtime requests</h2></div><span className="text-[11px] text-slate-400">{overtimeRequests.length} request(s)</span></div><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-slate-50 dark:bg-slate-800/50 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="px-4 py-3">Employee</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Reason</th><th className="px-3 py-3">Status</th>{isAdminReviewer && <th className="px-3 py-3">Review</th>}</tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{overtimeRequests.map((request) => <tr key={request.id}><td className="px-4 py-3 font-semibold">{request.employee_name}</td><td className="px-3 py-3">{request.work_date}</td><td className="px-3 py-3 text-slate-500">{request.reason}</td><td className="px-3 py-3"><Badge variant={request.status === 'Approved' ? 'success' : request.status === 'Rejected' ? 'danger' : 'warning'} size="sm" dot>{request.status}</Badge></td>{isAdminReviewer && <td className="px-3 py-3">{request.status === 'Pending' && <div className="flex gap-2"><button onClick={() => updateOvertimeStatus(request.id, 'Approved')} className="font-bold text-emerald-600">Approve</button><button onClick={() => updateOvertimeStatus(request.id, 'Rejected')} className="font-bold text-rose-600">Reject</button></div>}</td>}</tr>)}</tbody></table></div></section>
    </div>
  );
};

export default AttendanceDashboardView;

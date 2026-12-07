import React from 'react';
import {
  Award,
  BarChart3,
  CalendarCheck,
  Lightbulb,
  ShieldCheck,
  Target,
  TrendingUp,
  TrendingDown,
  Users,
  Zap,
  PieChart as PieChartIcon,
  CircleDot,
  ChevronDown,
  X,
  Search,
  Download,
  CheckCircle2,
  FileText,
  Loader2,
} from 'lucide-react';
import BarChart from '../charts/BarChart';
import PerformanceChart from './PerformanceChart';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';
import { performanceService } from '../../services/performanceService';
import { exportPerformancePDF } from '../../utils/exportPerformancePDF';

export const PerformanceCommandCenter = ({
  employees = [],
  attendance = [],
  leaves = [],
  projects = [],
  tasks = [],
  holidays = [],
  loading = false,
  currentUser,
  timeframe = 'Quarterly',
  setTimeframe,
  selectedEmployeeIds = [],
  setSelectedEmployeeIds,
  isSuperAdmin,
}) => {
  const [chartType, setChartType] = React.useState('bar');
  const [comparisonMode, setComparisonMode] = React.useState('all'); // 'all', 'selected'
  const [showEmployeeSelector, setShowEmployeeSelector] = React.useState(false);
  const [employeeSearchQuery, setEmployeeSearchQuery] = React.useState('');

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (showEmployeeSelector && !event.target.closest('.employee-selector-dropdown')) {
        setShowEmployeeSelector(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmployeeSelector]);

  // Reset search query when dropdown closes
  React.useEffect(() => {
    if (!showEmployeeSelector) {
      setEmployeeSearchQuery('');
    }
  }, [showEmployeeSelector]);

  const isSuperAdminRow = (item) => {
    if (!item) return false;
    const eid = String(item.id || item.empId || item.employee_id || '').trim().toLowerCase();
    const role = String(item.jobRole || item.role || item.job_role || '').toUpperCase();
    const name = String(item.fullName || item.name || item.full_name || '').trim().toLowerCase();
    const email = String(item.email || item.corporate_email || '').trim().toLowerCase();
    return (
      ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator', 'super administrator'].includes(eid) ||
      role.includes('SUPER') ||
      email === 'admin@mpx.com' ||
      name === 'super administrator'
    );
  };

  const filteredEmployees = React.useMemo(() => {
    if (!employees || !Array.isArray(employees)) return [];
    const query = employeeSearchQuery.trim().toLowerCase();
    const sorted = [...employees]
      .filter((emp) => !isSuperAdminRow(emp))
      .sort((a, b) => {
      const nameA = (a.name || a.full_name || '').toLowerCase();
      const nameB = (b.name || b.full_name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
    if (!query) return sorted;
    return sorted.filter((emp) => {
      const name = (emp.name || emp.full_name || '').toLowerCase();
      const id = String(emp.id || emp.empId || emp.employee_id || '').toLowerCase();
      const role = String(emp.role || emp.designation || emp.department || '').toLowerCase();
      return name.includes(query) || id.includes(query) || role.includes(query);
    });
  }, [employees, employeeSearchQuery]);

  const selectedEmployees = selectedEmployeeIds
    .filter(Boolean)
    .map((selectedId) =>
      employees.find(
        (employee) =>
          employee.id === selectedId ||
          employee.empId === selectedId ||
          employee.employee_id === selectedId
      )
    )
    .filter(Boolean);

  const [backendAnalytics, setBackendAnalytics] = React.useState(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;
    const fetchAnalytics = async () => {
      try {
        setIsLoadingAnalytics(true);
        const data = await performanceService.getAnalytics(timeframe);
        if (isMounted && data) {
          setBackendAnalytics(data);
        }
      } catch (err) {
        console.warn('Failed to load performance analytics from server:', err);
      } finally {
        if (isMounted) setIsLoadingAnalytics(false);
      }
    };
    fetchAnalytics();
    return () => {
      isMounted = false;
    };
  }, [timeframe]);

  // Read pre-computed analytics from backend (Zero client-side math loop load)
  const metrics = React.useMemo(() => {
    if (backendAnalytics && comparisonMode !== 'selected') {
      return backendAnalytics;
    }
    if (backendAnalytics && comparisonMode === 'selected' && selectedEmployeeIds.length > 0) {
      const selectedScores = (backendAnalytics.scoreRows || []).filter((r) =>
        selectedEmployeeIds.includes(r.id) || selectedEmployeeIds.includes(r.employee_id)
      );
      const count = selectedScores.length || 1;
      const sumAtt = selectedScores.reduce((acc, r) => acc + (Number(r.attendance) || 0), 0);
      const sumProj = selectedScores.reduce((acc, r) => acc + (Number(r.projects) || 0), 0);
      const sumSprint = selectedScores.reduce((acc, r) => acc + (Number(r.sprint) || 0), 0);
      const workforceAttendance = Math.round((sumAtt / count) * 10) / 10;
      const workforceProjects = Math.round((sumProj / count) * 10) / 10;
      const workforceSprint = Math.round((sumSprint / count) * 10) / 10;
      const workforceOverall = Math.round(((workforceAttendance + workforceSprint) / 2) * 10) / 10;
      return {
        ...backendAnalytics,
        workforceAttendance,
        workforceProjects,
        workforceSprint,
        workforceOverall,
        scoreRows: selectedScores,
        rankingRows: [...selectedScores].sort((a, b) => b.overall - a.overall),
      };
    }
    return backendAnalytics || {
      workforceAttendance: 0,
      workforceProjects: 0,
      workforceSprint: 0,
      workforceOverall: 0,
      deltas: {
        attendance: { text: '0.0%', positive: true, delta: 0 },
        projects: { text: '0.0%', positive: true, delta: 0 },
        sprint: { text: '0.0%', positive: true, delta: 0 },
        overall: { text: '0.0%', positive: true, delta: 0 },
      },
      scoreRows: [],
      rankingRows: [],
      departmentData: [],
    };
  }, [backendAnalytics, comparisonMode, selectedEmployeeIds]);

  const {
    workforceAttendance = 0,
    workforceProjects = 0,
    workforceSprint = 0,
    workforceOverall = 0,
    deltas = {
      attendance: { text: '0.0%', positive: true, delta: 0 },
      projects: { text: '0.0%', positive: true, delta: 0 },
      sprint: { text: '0.0%', positive: true, delta: 0 },
      overall: { text: '0.0%', positive: true, delta: 0 },
    },
    scoreRows: rawScoreRows = [],
    rankingRows: rawRankingRows = [],
    departmentData = [],
  } = metrics;

  const scoreRows = rawScoreRows.filter((r) => !isSuperAdminRow(r));
  const rankingRows = rawRankingRows.filter((r) => !isSuperAdminRow(r));

  const METRICS = [
    {
      key: 'attendance',
      label: 'Leave & Attendance',
      color: '#10b981',
      icon: CalendarCheck,
      card: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600',
      value: workforceAttendance,
      delta: deltas.attendance,
    },
    {
      key: 'sprint',
      label: 'Sprint Plan Velocity',
      color: '#f59e0b',
      icon: Zap,
      card: 'bg-amber-500/10 border-amber-500/20 text-amber-600',
      value: workforceSprint,
      delta: deltas.sprint,
    },
  ];

  const topScore = rankingRows.reduce((max, r) => Math.max(max, Number(r.overall || 0)), 0);
  const topPerformers = topScore > 0 ? rankingRows.filter((r) => Number(r.overall || 0) === topScore) : [];
  const topPerformer = topPerformers[0] || null;
  const [isExportingPDF, setIsExportingPDF] = React.useState(false);

  // Download functionality - Generates letter pad formatted PDF with charts & scorecard
  const downloadPerformanceData = async (type = 'all') => {
    try {
      setIsExportingPDF(true);

      const isMatch = (row) => {
        if (type !== 'selected') return true;
        if (!selectedEmployeeIds || selectedEmployeeIds.length === 0) return true;
        return selectedEmployeeIds.some((selId) => {
          const s = String(selId).trim().toLowerCase();
          return (
            String(row.id || '').trim().toLowerCase() === s ||
            String(row.employee_id || '').trim().toLowerCase() === s ||
            String(row.empId || '').trim().toLowerCase() === s ||
            String(row.employee?.employee_id || '').trim().toLowerCase() === s ||
            String(row.employee?.id || '').trim().toLowerCase() === s ||
            String(row.fullName || row.name || '').trim().toLowerCase() === s
          );
        });
      };

      const baseRows = (scoreRows && scoreRows.length > 0)
        ? scoreRows
        : (employees || []).map((emp, idx) => ({
            id: emp.id || emp.empId || emp.employee_id || `EMP-${idx + 1}`,
            fullName: emp.name || emp.full_name || 'Staff Member',
            department: emp.department || 'General',
            attendance: emp.attendanceRate ?? 0,
            sprint: 0,
            overall: emp.kpiScore ?? 0,
          }));

      let dataToExport = type === 'selected' && selectedEmployees.length > 0
        ? baseRows.filter(isMatch)
        : baseRows;

      if (!dataToExport || dataToExport.length === 0) {
        dataToExport = baseRows;
      }

      let rankedDataToExport = (rankingRows && rankingRows.length > 0)
        ? rankingRows.filter(isMatch)
        : [...dataToExport].sort((a, b) => (b.overall || 0) - (a.overall || 0));

      if (!rankedDataToExport || rankedDataToExport.length === 0) {
        rankedDataToExport = dataToExport;
      }

      await exportPerformancePDF({
        scoreRows: dataToExport,
        rankingRows: rankedDataToExport,
        departmentData: departmentData || [],
        metrics: metrics || {},
        timeframe,
        filterType: type,
        selectedCount: type === 'selected' ? dataToExport.length : (scoreRows?.length || baseRows.length),
      });
    } catch (err) {
      console.error('Error generating performance PDF:', err);
      alert('Unable to generate PDF report: ' + (err?.message || 'Unknown error occurred.'));
    } finally {
      setIsExportingPDF(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      {/* Header Bar */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Performance Nexus
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chart View Toggle for the Performance Chart */}
          <div
            className="flex items-center gap-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1"
            aria-label="Chart view"
          >
            <button
              title="Bar chart view"
              onClick={() => setChartType('bar')}
              className={`rounded-lg p-2 ${chartType === 'bar' ? 'bg-primary-500/10 text-primary-600 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <BarChart3 className="w-4 h-4" />
            </button>
            <button
              title="Pie chart view"
              onClick={() => setChartType('pie')}
              className={`rounded-lg p-2 ${chartType === 'pie' ? 'bg-primary-500/10 text-primary-600 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <PieChartIcon className="w-4 h-4" />
            </button>
            <button
              title="Donut chart view"
              onClick={() => setChartType('donut')}
              className={`rounded-lg p-2 ${chartType === 'donut' ? 'bg-primary-500/10 text-primary-600 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <CircleDot className="w-4 h-4" />
            </button>
          </div>

          {/* Download PDF Buttons */}
          {isSuperAdmin && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => downloadPerformanceData('all')}
                disabled={isExportingPDF}
                className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                title="Download MP-X Performance Audit PDF Document (with Letterhead & Charts)"
              >
                {isExportingPDF ? (
                  <Loader2 className="w-3.5 h-3.5 text-primary-500 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-primary-500" />
                )}
                {isExportingPDF ? 'Generating PDF...' : 'Download PDF (All)'}
              </button>
              {selectedEmployees.length > 0 && (
                <button
                  onClick={() => downloadPerformanceData('selected')}
                  disabled={isExportingPDF}
                  className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary-400 hover:text-primary-600 transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  title="Download MP-X Performance Audit PDF for Selected Employees"
                >
                  {isExportingPDF ? (
                    <Loader2 className="w-3.5 h-3.5 text-primary-500 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-primary-500" />
                  )}
                  {isExportingPDF ? 'Generating...' : `Download PDF (${selectedEmployees.length})`}
                </button>
              )}
            </div>
          )}

          {/* Employee Selector */}
          {isSuperAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative employee-selector-dropdown">
                <button
                  onClick={() => setShowEmployeeSelector(!showEmployeeSelector)}
                  className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-primary-300 transition-colors"
                >
                  <Users className="w-3.5 h-3.5 text-primary-500" />
                  {comparisonMode === 'all' ? 'All Employees' : `${selectedEmployees.length} Selected`}
                  <ChevronDown className="w-4 h-4" />
                </button>

                {showEmployeeSelector && (
                  <div className="absolute top-full right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 p-3">
                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          setComparisonMode('all');
                          setSelectedEmployeeIds([]);
                          setShowEmployeeSelector(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          comparisonMode === 'all'
                            ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        All Employees
                      </button>
                      <button
                        onClick={() => {
                          setComparisonMode('selected');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          comparisonMode === 'selected'
                            ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Select Specific Employees
                      </button>

                      {comparisonMode === 'selected' && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                          {/* Search Input */}
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <input
                              type="text"
                              value={employeeSearchQuery}
                              onChange={(e) => setEmployeeSearchQuery(e.target.value)}
                              placeholder="Search by name, ID or role..."
                              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                              autoFocus
                            />
                            {employeeSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setEmployeeSearchQuery('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Header Count & Actions */}
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-0.5">
                            <span>
                              {employeeSearchQuery
                                ? `Found ${filteredEmployees.length} of ${employees.length}`
                                : `Select employees (${employees.length}):`}
                            </span>
                            {selectedEmployeeIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setSelectedEmployeeIds([])}
                                className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-semibold transition-colors"
                              >
                                Clear ({selectedEmployeeIds.length})
                              </button>
                            )}
                          </div>

                          {/* Employees List */}
                          <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
                            {filteredEmployees.length === 0 ? (
                              <div className="py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                                No employees found
                              </div>
                            ) : (
                              filteredEmployees.map((employee) => {
                                const empId = employee.id || employee.empId || employee.employee_id;
                                const isChecked = selectedEmployeeIds.includes(empId);
                                const empName = employee.name || employee.full_name || 'Unknown';
                                const empRole = employee.role || employee.designation || employee.department;

                                return (
                                  <label
                                    key={empId}
                                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                                      isChecked
                                        ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-medium'
                                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedEmployeeIds([...selectedEmployeeIds, empId]);
                                          } else {
                                            setSelectedEmployeeIds(
                                              selectedEmployeeIds.filter((id) => id !== empId)
                                            );
                                          }
                                        }}
                                        className="rounded border-slate-300 dark:border-slate-700 text-primary-600 focus:ring-primary-500"
                                      />
                                      <span className="text-xs truncate">
                                        {empName}
                                      </span>
                                    </div>
                                    {empRole && (
                                      <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[90px] text-right">
                                        {empRole}
                                      </span>
                                    )}
                                  </label>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {comparisonMode === 'selected' && selectedEmployees.length > 0 && (
                <div className="flex items-center gap-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2 py-1">
                  {selectedEmployees.slice(0, 3).map((emp, idx) => (
                    <div
                      key={emp.id || emp.empId || emp.employee_id || idx}
                      className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-full px-2 py-1"
                    >
                      <Avatar name={emp.name || emp.full_name} size="xs" />
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                        {(emp.name || emp.full_name)?.split(' ')[0] || 'Emp'}
                      </span>
                      <button
                        onClick={() => {
                          const targetId = emp.id || emp.empId || emp.employee_id;
                          setSelectedEmployeeIds(selectedEmployeeIds.filter((id) => id !== targetId));
                        }}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {selectedEmployees.length > 3 && (
                    <span className="text-[10px] text-slate-500">+{selectedEmployees.length - 3} more</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Timeframe Selector */}
          <label className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <CalendarCheck className="w-3.5 h-3.5 text-primary-500" />
            <select
              value={timeframe}
              onChange={(event) => setTimeframe(event.target.value)}
              className="bg-transparent font-bold text-primary-600 focus:outline-none"
            >
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="6 Months">6 Months</option>
              <option value="Annually">Annually</option>
            </select>
          </label>
        </div>
      </div>

      {/* Top Banner: Overall Workforce Performance */}
      <section className="rounded-2xl border border-primary-200/60 dark:border-primary-900/50 bg-gradient-to-r from-primary-50 via-indigo-50 to-fuchsia-50 dark:from-primary-950/30 dark:via-indigo-950/30 dark:to-fuchsia-950/30 p-5 sm:p-6 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-20 w-20 items-center justify-center rounded-full bg-primary-500/15 text-primary-600">
              <Target className="h-11 w-11" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {comparisonMode === 'selected' && selectedEmployees.length > 0
                  ? `Selected Team Performance (${selectedEmployees.length})`
                  : 'Overall Workforce Performance'}
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-4xl font-black text-slate-900 dark:text-slate-100">{workforceOverall}</span>
                <span className="text-sm font-bold text-slate-400">/ 100</span>
              </div>
              <p className={`mt-1 text-xs font-bold ${deltas.overall.positive ? 'text-emerald-600' : 'text-rose-500'}`}>
                {deltas.overall.positive ? (
                  <TrendingUp className="inline h-3.5 w-3.5 mr-1" />
                ) : (
                  <TrendingDown className="inline h-3.5 w-3.5 mr-1" />
                )}
                {deltas.overall.text}
              </p>
            </div>
          </div>

          <div className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              {workforceOverall >= 80
                ? 'Workforce is delivering strong overall performance.'
                : workforceOverall >= 60
                ? 'Workforce performance is stable across core operations.'
                : 'Workforce performance is actively tracked across active pillars.'}
            </p>
            <p className="mt-2">
              Calculated dynamically from attendance check-ins, approved leaves, sprint task statuses, and actual vs estimated completion hours.
            </p>
          </div>

          {/* Clean 2-Pillar Summary Snapshot (replacing redundant line chart) */}
          <div className="hidden lg:flex flex-col justify-center gap-2 bg-white/70 dark:bg-slate-900/70 backdrop-blur rounded-2xl p-4 border border-primary-200/50 dark:border-primary-800/40 w-64 shrink-0 shadow-sm">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Leave & Attendance</span>
              <span className="font-extrabold text-emerald-600">{workforceAttendance}%</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, workforceAttendance)}%` }} />
            </div>

            <div className="flex items-center justify-between text-xs mt-1">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Sprint Velocity</span>
              <span className="font-extrabold text-amber-600">{workforceSprint}%</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, workforceSprint)}%` }} />
            </div>
          </div>
        </div>
      </section>

      {/* 2 Metric Cards: Leave & Attendance, Sprint Plan Velocity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {METRICS.map((metric) => {
          const Icon = metric.icon;
          const value = metric.value;
          return (
            <div key={metric.key} className={`rounded-2xl border p-4 ${metric.card}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white/60 dark:bg-slate-800/60 p-2.5">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold">{metric.label}</p>
                    <p className="mt-1 text-2xl font-black text-slate-900 dark:text-slate-100">{value}%</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{metric.delta.text}</p>
                  </div>
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-current text-xs font-black">
                  {value}%
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Top Performer & Employee Performance Scorecard (Values directly written, no chart format) */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="h-5 w-5 text-primary-500" />
              {comparisonMode === 'all' ? 'Employee Performance Scorecard' : 'Selected Employees Scorecard'}
            </h2>
          </div>

          {topPerformers.length > 0 && (
            <div className="flex items-center gap-2.5 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-xl px-3.5 py-2">
              <Award className="h-5 w-5 text-amber-500 shrink-0" />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {topPerformers.length > 1 ? 'Top Performers' : 'Top Performer'}
                </span>
                <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                  {topPerformers.map((p) => p.fullName).join(', ')}{' '}
                  <span className="text-amber-600 font-extrabold ml-1">({topScore}/100)</span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Clean numerical values table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                <th className="pb-3 pl-2">Employee</th>
                <th className="pb-3 text-center">Leave & Attendance</th>
                <th className="pb-3 text-center">Sprint Velocity</th>
                <th className="pb-3 pr-2 text-center">Overall Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
              {rankingRows.map((row, idx) => {
                const isTop = topScore > 0 && Number(row.overall || 0) === topScore;
                return (
                  <tr
                    key={row.id || idx}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pl-2">
                      <div className="flex items-center gap-3">
                        <Avatar name={row.fullName} size="sm" />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {row.fullName}
                            </span>
                            {isTop && (
                              <span className="inline-flex items-center text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-full">
                                ★ Top
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {row.department || 'Workforce'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-center">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                        {row.attendance}%
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className="text-amber-600 dark:text-amber-400 font-bold text-xs">
                        {row.sprint}%
                      </span>
                    </td>
                    <td className="py-3 pr-2 text-center">
                      <span className="text-sm font-black text-slate-900 dark:text-slate-100">
                        {row.overall}
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal"> / 100</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* The ONE Performance Chart & Quick Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <section className="xl:col-span-2">
          <PerformanceChart employees={scoreRows} timeframe={timeframe} chartType={chartType} />
        </section>

        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm">
          <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-500" /> Quick Insights
          </h2>
          <div className="mt-4 space-y-3">
            <p className="rounded-xl bg-emerald-500/10 p-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold text-emerald-600">
                {workforceAttendance >= 85 ? 'Attendance is strong' : 'Attendance tracking'}
              </span>
              <br />
              Workforce attendance & approved leave compliance is currently at {workforceAttendance}%.
            </p>
            <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold text-amber-600">Sprint velocity</span>
              <br />
              Sprint execution velocity is measured at {workforceSprint}% based on actual vs estimated hours, completion punctuality, and delay analysis.
            </p>
            <p className="rounded-xl bg-purple-500/10 p-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold text-purple-600">
                {workforceAttendance < 60 || workforceSprint < 60
                  ? 'Area requiring review'
                  : 'Balanced performance'}
              </span>
              <br />
              {workforceOverall >= 70
                ? 'All primary KPIs remain within acceptable operating thresholds.'
                : 'Review individual employee scores above for targeted support.'}
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-primary-500/10 p-3 text-xs font-semibold text-primary-700 dark:text-primary-300">
            <Award className="h-5 w-5" /> Live performance telemetry active
          </div>
        </section>
      </div>

      {/* Performance by Department */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary-500" /> Performance by Department
            </h2>
          </div>
        </div>
        <BarChart
          data={departmentData}
          xAxisKey="name"
          height={240}
          bars={[{ key: 'score', color: '#6366f1', name: 'Average score' }]}
        />
      </section>
    </div>
  );
};

export default PerformanceCommandCenter;

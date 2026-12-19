import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  Users, 
  UserCheck, 
  RefreshCw, 
  Search, 
  Filter, 
  ArrowRight, 
  Clock, 
  FileText,
  IndianRupee,
  UserX
} from '@/icons/pageIcons';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { adminService } from '../../services/adminService';

export const LeadEmployeeChanges = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterEntity, setFilterEntity] = useState('ALL');

  useEffect(() => {
    loadChangeLogs();
  }, []);

  const loadChangeLogs = async () => {
    setIsLoading(true);
    try {
      const data = await adminService.getAssignmentChanges();
      setLogs(data);
    } catch (error) {
      console.error('Failed to load assignment change logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter logs based on search and selected tabs
  const filteredLogs = logs.filter((log) => {
    const matchesSearch = 
      !searchTerm ||
      log.entity_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.old_value?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.new_value?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.changed_by?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = filterType === 'ALL' || log.change_type === filterType;
    const matchesEntity = filterEntity === 'ALL' || log.entity_type === filterEntity;

    return matchesSearch && matchesType && matchesEntity;
  });

  const leadChangesCount = logs.filter((l) => l.change_type === 'LEAD_CHANGE').length;
  const employeeChangesCount = logs.filter((l) => l.change_type === 'EMPLOYEE_CHANGE').length;

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-US', {
 timeZone: 'Asia/Kolkata',      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Admin Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
              <Shield className="w-6 h-6" />
            </span>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Admin Details: Lead & Employee Change History
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Toggle Tab Buttons between Admin Pages */}
          <div className="flex bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <button
              onClick={() => navigate('/admin/assignment-changes')}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm"
            >
              Lead & Employee Changes
            </button>
            <button
              onClick={() => navigate('/admin/budget-updates')}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors flex items-center gap-1.5"
            >
              <IndianRupee className="w-3.5 h-3.5" />
              Lead Budget Updates
            </button>
          </div>

          <Button variant="outline" size="sm" icon={RefreshCw} onClick={loadChangeLogs} isLoading={isLoading}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Change Events</span>
            <Shield className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {logs.length}
          </p>
          <p className="text-[11px] text-slate-500">Recorded across all projects & tasks</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Leads Changed by Admin</span>
            <UserCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
            {leadChangesCount}
          </p>
          <p className="text-[11px] text-slate-500">Project Lead reassignments</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Employees Changed by Lead</span>
            <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {employeeChangesCount}
          </p>
          <p className="text-[11px] text-slate-500">Task & team reassignments</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Last Recorded</span>
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
            {logs.length > 0 ? formatDate(logs[0].created_at) : 'No entries'}
          </p>
          <p className="text-[11px] text-slate-500">Real-time audit sync active</p>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {[
            { label: 'All Changes', value: 'ALL' },
            { label: 'Lead Changes (by Admin)', value: 'LEAD_CHANGE' },
            { label: 'Employee Changes (by Lead)', value: 'EMPLOYEE_CHANGE' },
          ].map((type) => (
            <button
              key={type.value}
              onClick={() => setFilterType(type.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterType === type.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by project, task, or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
          />
        </div>
      </div>

      {/* Change Details Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-primary-600" />
            <p className="text-sm font-medium">Loading change log details...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <UserX className="w-10 h-10 mx-auto text-slate-400" />
            <p className="text-base font-bold text-slate-800 dark:text-slate-200">No Change Logs Found</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              When an Admin changes a project lead, or when a Lead reassigns an employee or task, details will automatically be recorded and displayed here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/60">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Change Type & Entity
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Project / Task Title
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Previous Lead / Employee
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    New Lead / Employee
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Changed By
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Audit Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredLogs.map((log) => {
                  const isLeadChange = log.change_type === 'LEAD_CHANGE';

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                      {/* Change Type & Entity */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={isLeadChange ? 'warning' : 'primary'}
                            size="sm"
                          >
                            {isLeadChange ? 'Lead Changed by Admin' : 'Employee Changed by Lead'}
                          </Badge>
                        </div>
                      </td>

                      {/* Title & Entity ID */}
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {log.entity_title || 'Untitled'}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                        </div>
                      </td>

                      {/* Old Value */}
                      <td className="px-6 py-4">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-medium text-xs">
                          <span className="line-through">{log.old_value || 'Unassigned'}</span>
                        </div>
                      </td>

                      {/* New Value */}
                      <td className="px-6 py-4">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                          <ArrowRight className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{log.new_value || 'Unassigned'}</span>
                        </div>
                      </td>

                      {/* Changed By */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {log.changed_by || 'Admin'}
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          Role: {log.changed_by_role || (isLeadChange ? 'ADMIN' : 'TL')}
                        </div>
                      </td>

                      {/* Timestamp */}
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(log.created_at)}
                      </td>

                      {/* Details */}
                      <td className="px-6 py-4">
                        <div className="text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate" title={log.details}>
                          {log.details || 'Assignment change recorded.'}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadEmployeeChanges;

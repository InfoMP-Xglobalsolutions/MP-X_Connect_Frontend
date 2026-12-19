import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { IndianRupee, Calendar, User, TrendingUp, Filter, Shield, Users } from '@/icons/pageIcons';
import { projectService } from '../../services/projectService';
import { setProjects } from '../../store/slices/projectSlice';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { formatCurrency } from '../../utils/formatCurrency';

export const BudgetUpdates = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const projects = useSelector((state) => state.projects.projects);
  const [budgetUpdates, setBudgetUpdates] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadBudgetUpdates();
  }, []);

  const loadBudgetUpdates = async () => {
    setIsLoading(true);
    try {
      const projectsData = await projectService.getProjects();
      dispatch(setProjects(projectsData));
      
      // Filter projects that have budget updates
      const updates = projectsData
        .filter(project => project.weeklyBudget !== undefined && project.weeklyBudget !== null)
        .map(project => ({
          id: project.id,
          projectId: project.rawId || project.id,
          projectTitle: project.title,
          projectLead: project.lead,
          weeklyBudget: project.weeklyBudget,
          budgetPeriod: project.budgetPeriod || 'Weekly',
          totalBudget: project.budget,
          budgetReason: project.budgetReason || 'No reason provided',
          updatedBy: project.budgetUpdatedBy || 'Unknown',
          updatedAt: project.budgetUpdatedAt || project.updatedAt,
          status: project.status,
        }))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      
      setBudgetUpdates(updates);
    } catch (error) {
      console.error('Failed to load budget updates:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUpdates = filterStatus === 'all' 
    ? budgetUpdates 
    : budgetUpdates.filter(update => update.status === filterStatus);

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
              <Shield className="w-6 h-6" />
            </span>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Lead Budget Updates
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <button
              onClick={() => navigate('/admin/assignment-changes')}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              Lead & Employee Changes
            </button>
            <button
              onClick={() => navigate('/admin/budget-updates')}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm flex items-center gap-1.5"
            >
              <IndianRupee className="w-3.5 h-3.5" />
              Lead Budget Updates
            </button>
          </div>

          <Button variant="outline" size="sm" icon={Filter} onClick={loadBudgetUpdates}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Updates</span>
            <IndianRupee className="w-4 h-4 text-primary-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {budgetUpdates.length}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Budget Updates</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {formatCurrency(budgetUpdates.reduce((sum, u) => sum + (u.weeklyBudget || 0), 0))}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Active Projects</span>
            <Calendar className="w-4 h-4 text-primary-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {budgetUpdates.filter(u => u.status === 'in_progress').length}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Project Leads</span>
            <User className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {new Set(budgetUpdates.map(u => u.updatedBy)).size}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Filter by Status:</span>
        <div className="flex gap-2">
          {['all', 'in_progress', 'completed', 'pending', 'on_hold'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filterStatus === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Budget Updates Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-slate-500">
            <p>Loading budget updates...</p>
          </div>
        ) : filteredUpdates.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <p>No budget updates found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Project
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Project Lead
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Budget Updates & Period
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Total Budget
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Updated By
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Updated At
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUpdates.map((update) => (
                  <tr key={update.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {update.projectTitle}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {update.projectId}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700 dark:text-slate-300">
                        {update.projectLead || 'Unassigned'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-primary-600 dark:text-primary-400">
                        {formatCurrency(update.weeklyBudget)}{update.budgetPeriod ? ` / ${update.budgetPeriod}` : ''}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700 dark:text-slate-300">
                        {formatCurrency(update.totalBudget)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700 dark:text-slate-300 max-w-xs truncate">
                        {update.budgetReason}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700 dark:text-slate-300">
                        {update.updatedBy}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-slate-700 dark:text-slate-300">
                        {formatDate(update.updatedAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge 
                        variant={update.status === 'completed' ? 'success' : update.status === 'in_progress' ? 'primary' : 'warning'} 
                        size="sm"
                      >
                        {update.status.replace('_', ' ')}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default BudgetUpdates;
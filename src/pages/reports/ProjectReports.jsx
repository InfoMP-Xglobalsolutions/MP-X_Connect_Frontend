import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Calendar, Users, IndianRupee, Target, Clock, AlertCircle, BarChart3, LineChart as LineChartIcon, AreaChart as AreaChartIcon, Download, CheckCircle2, Loader2 } from '@/icons/pageIcons';
import downloadFeedbackManager from '../../utils/downloadFeedbackManager';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import ExportButtons from '../../components/reports/ExportButtons';
import BarChart from '../../components/charts/BarChart';
import LineChart from '../../components/charts/LineChart';
import AreaChart from '../../components/charts/AreaChart';
import PieChart from '../../components/charts/PieChart';
import DeliveryProgress from '../../components/projects/DeliveryProgress';
import { formatCurrency } from '../../utils/formatCurrency';
import { setProjects, setLoading, updateProject } from '../../store/slices/projectSlice';
import { setTasks } from '../../store/slices/taskSlice';
import projectService from '../../services/projectService';
import { taskService, toFrontendStatus } from '../../services/taskService';
import MPXLetterheadPad from '../../components/reports/MPXLetterheadPad';

import {
  getUserAssignedProjectContext,
  isUserAssignedToProject,
  ensureValidDownloadUrl,
  getKanbanTaskId,
  parseAssignedTeam,
  calculateProjectOverallProgress,
  getKanbanBoardColumns,
  normalizeTaskStatusId,
  getKanbanColumnCardStyle,
} from '../../utils/helpers';

export const ProjectReports = () => {
  const dispatch = useDispatch();
  const projects = useSelector((state) => state.projects.projects);
  const reduxTasks = useSelector((state) => state.tasks?.tasks || []);
  const user = useSelector((state) => state.auth?.user);
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'SUPERADMIN'].includes(userRole);
  const isHR = ['HR', 'HR_MANAGER', 'HR MANAGER', 'HR_EXECUTIVE', 'HR EXECUTIVE'].includes(userRole);
  const canViewAllReports = isAdmin || isHR;

  // Pre-indexed role context for fast O(1) project matching
  const userProjectContext = React.useMemo(() => {
    return getUserAssignedProjectContext(user, projects, reduxTasks);
  }, [user, projects, reduxTasks]);

  // Scoped projects based on roles & permissions
  const allowedProjects = React.useMemo(() => {
    if (canViewAllReports) return projects || [];
    return (projects || []).filter((p) => {
      const pId = String(p.project_id || p.id || p.rawId || '').toLowerCase().trim();
      const cleanId = pId.replace(/^mpx-prj-/i, '').replace(/^prj-/i, '');
      const pTitle = String(p.title || p.project_title || '').toLowerCase().trim();

      if (userProjectContext?.assignedProjectIds?.has(pId) || (cleanId && userProjectContext?.assignedProjectIds?.has(cleanId))) {
        return true;
      }
      if (pTitle && userProjectContext?.assignedProjectNames) {
        if (userProjectContext.assignedProjectNames.has(pTitle)) return true;
        for (const apn of userProjectContext.assignedProjectNames) {
          if (pTitle.includes(apn) || apn.includes(pTitle)) return true;
        }
      }
      return isUserAssignedToProject(p, user, reduxTasks);
    });
  }, [projects, canViewAllReports, userProjectContext, user, reduxTasks]);

  const [selectedProjectId, setSelectedProjectId] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [modalComments, setModalComments] = useState([]);
  const [modalDocuments, setModalDocuments] = useState([]);
  const [isLoadingModalData, setIsLoadingModalData] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [chartType, setChartType] = useState('bar'); // 'bar' | 'line' | 'area' | 'pie'
  const [timePeriod, setTimePeriod] = useState('all'); // 'all' | '1month' | '6months' | '1year'
  const chartContainerRef = useRef(null);

  const fetchProjects = async () => {
    try {
      dispatch(setLoading(true));
      const data = await projectService.getProjects();
      dispatch(setProjects(data || []));
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    fetchProjects();
    taskService.getTasks().then((t) => {
      if (t && Array.isArray(t)) dispatch(setTasks(t));
    }).catch((e) => console.error('Error fetching tasks for reports:', e));

    let timer = null;
    const handleSync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        taskService.getTasks().then((t) => {
          if (t && Array.isArray(t)) dispatch(setTasks(t));
        }).catch((e) => console.error('Error syncing tasks for reports:', e));
      }, 50);
    };

    window.addEventListener('mpx_tasks_updated', handleSync);
    window.addEventListener('focus', handleSync);
    const handleStorage = (e) => {
      if (e.key === 'mpx_tasks_last_updated') handleSync();
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('mpx_tasks_updated', handleSync);
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [dispatch]);

  const modalTasks = React.useMemo(() => {
    if (!selectedProject) return [];
    const pTitle = String(selectedProject.title || selectedProject.project_title || '').toLowerCase().trim();
    const pId = String(selectedProject.id || '').toLowerCase().trim();

    return reduxTasks.filter((t) => {
      const tProj = String(t.projectName || t.project_association || t.projectId || t.project_id || '').toLowerCase().trim();
      return tProj && (tProj === pTitle || tProj === pId || pTitle.includes(tProj) || tProj.includes(pTitle));
    });
  }, [selectedProject, reduxTasks]);

  // Filter projects by time period and status selection
  const getFilteredProjectsByPeriod = () => {
    const now = new Date();
    return allowedProjects.filter((p) => {
      if (!isAdmin && !isUserAssignedToProject(p, user)) {
        return false;
      }
      const isCompleted = p.status === 'completed' || p.status === 'closed' || Boolean(p.isClosed);

      if (selectedProjectId === 'IN_PROGRESS') {
        if (isCompleted) return false;
      } else if (selectedProjectId === 'COMPLETED') {
        if (!isCompleted) return false;
      } else if (selectedProjectId !== 'ALL') {
        const pId = String(p.rawId || p.id || p.project_id || '').toLowerCase().trim();
        const selId = String(selectedProjectId).toLowerCase().trim();
        const pTitle = String(p.title || p.project_title || '').toLowerCase().trim();
        if (pId !== selId && pTitle !== selId && !pId.includes(selId) && !selId.includes(pId)) return false;
      }

      // Filter by project search query (name, id, client)
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchTitle = String(p.title || p.project_title || '').toLowerCase().includes(q);
        const matchId = String(p.id || '').toLowerCase().includes(q);
        const matchClient = String(p.client || '').toLowerCase().includes(q);
        if (!matchTitle && !matchId && !matchClient) return false;
      }

      const isSingleProjectSelected = !['ALL', 'IN_PROGRESS', 'COMPLETED'].includes(selectedProjectId);
      if (isSingleProjectSelected || timePeriod === 'all') return true;

      const projectDate = new Date(p.startDate || p.dueDate || now);
      if (isNaN(projectDate.getTime())) return true;

      if (timePeriod === '1month') {
        const oneMonthAgo = new Date();
        oneMonthAgo.setDate(now.getDate() - 30);
        return projectDate >= oneMonthAgo;
      }
      if (timePeriod === '6months') {
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setDate(now.getDate() - 180);
        return projectDate >= sixMonthsAgo;
      }
      if (timePeriod === '1year') {
        const oneYearAgo = new Date();
        oneYearAgo.setDate(now.getDate() - 365);
        return projectDate >= oneYearAgo;
      }
      return true;
    });
  };

  const projectSelectOptions = [
    { label: 'All Projects', value: 'ALL' },
    { label: 'In Progress Projects', value: 'IN_PROGRESS' },
    { label: 'Completed Projects', value: 'COMPLETED' },
  ];

  const timePeriodOptions = [
    { label: 'All Time', value: 'all' },
    { label: '1 Month', value: '1month' },
    { label: '6 Months', value: '6months' },
    { label: '1 Year', value: '1year' },
  ];

  const periodProjects = getFilteredProjectsByPeriod();

  const budgetComparisonData = periodProjects.map((p) => ({
    name: p.title && p.title.length > 18 ? `${p.title.substring(0, 18)}...` : (p.title || 'Project'),
    budget: Number(p.budget) || 0,
    spent: Number(p.spent) || 0,
  }));

  const SummaryCards = ({ data }) => {
    const totalBudget = data.reduce((sum, d) => sum + d.budget, 0);
    const totalSpent = data.reduce((sum, d) => sum + d.spent, 0);
    const remaining = Math.max(0, totalBudget - totalSpent);
    const utilization = totalBudget > 0 ? ((totalSpent / totalBudget) * 100).toFixed(1) : 0;

    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
          <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Total Budget</p>
          <p className="text-sm font-bold text-indigo-900 dark:text-indigo-100 mt-1">{formatCurrency(totalBudget, 'INR', false)}</p>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
          <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Total Spent</p>
          <p className="text-sm font-bold text-emerald-900 dark:text-emerald-100 mt-1">{formatCurrency(totalSpent, 'INR', false)}</p>
        </div>
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
          <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Remaining</p>
          <p className="text-sm font-bold text-amber-900 dark:text-amber-100 mt-1">{formatCurrency(remaining, 'INR', false)}</p>
        </div>
        <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800">
          <p className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">Capital Burn Rate</p>
          <p className="text-sm font-bold text-cyan-900 dark:text-cyan-100 mt-1">{utilization}%</p>
        </div>
      </div>
    );
  };

  const completedProjects = periodProjects.filter((p) => p.status === 'completed' || p.status === 'closed' || p.isClosed);
  const inProgressProjects = periodProjects.filter((p) => p.status === 'in_progress' && !p.isClosed);
  const upcomingProjects = periodProjects.filter((p) => (p.status === 'on_hold' || p.status === 'pending') && !p.isClosed);

  const handleViewProject = async (project) => {
    setSelectedProject(project);
    setIsModalOpen(true);
    setIsLoadingModalData(true);
    try {
      const projId = project.rawId || project.id || '';
      const [freshProject, freshDocs, freshComments, allTasks] = await Promise.all([
        projectService.getProject(projId).catch(() => project),
        projectService.getProjectDocuments(projId, project).catch(() => []),
        projectService.getProjectComments(projId, project).catch(() => []),
        taskService.getTasks().catch(() => []),
      ]);

      if (allTasks && Array.isArray(allTasks)) {
        dispatch(setTasks(allTasks));
      }

      if (freshProject) {
        setSelectedProject(freshProject);
        dispatch(updateProject(freshProject));
      }
      setModalDocuments(freshDocs || []);
      setModalComments(freshComments || []);
    } catch (err) {
      console.error('Error fetching modal project details:', err);
    } finally {
      setIsLoadingModalData(false);
    }
  };

  const handleExportSingleProjectPDF = async (project) => {
    if (!project) return;
    try {
      const projId = project.rawId || project.id || '';
      const [freshProject, freshDocs, freshComments, allTasks] = await Promise.all([
        projectService.getProject(projId).catch(() => project),
        projectService.getProjectDocuments(projId, project).catch(() => []),
        projectService.getProjectComments(projId, project).catch(() => []),
        taskService.getTasks().catch(() => []),
      ]);

      const pTitle = String(project.title || project.project_title || '').toLowerCase().trim();
      const pId = String(project.id || '').toLowerCase().trim();

      const projTasks = (allTasks || []).filter((t) => {
        const tProj = String(t.projectName || t.project_association || '').toLowerCase().trim();
        return tProj && (tProj === pTitle || tProj === pId || pTitle.includes(tProj) || tProj.includes(pTitle));
      });

      let chartImage = null;
      if (chartContainerRef.current) {
        try {
          const { default: html2canvas } = await import('html2canvas');
          const canvas = await html2canvas(chartContainerRef.current, {
            scale: 2,
            backgroundColor: '#0f172a',
            useCORS: true,
            logging: false,
          });
          chartImage = canvas.toDataURL('image/png');
        } catch (err) {
          console.error('Failed to capture chart canvas:', err);
        }
      }

      const { exportProjectPDF } = await import('../../utils/exportProjectPDF');
      exportProjectPDF(
        freshProject || project,
        freshComments || [],
        freshDocs || [],
        projTasks || [],
        chartImage
      );
    } catch (err) {
      console.error('Failed to export project PDF:', err);
      const { exportProjectPDF } = await import('../../utils/exportProjectPDF');
      exportProjectPDF(project);
    }
  };

  const handleExportOverallPDF = async () => {
    if (periodProjects.length === 0) {
      alert('No projects available in current filter selection to export PDF report');
      return;
    }
    let chartImage = null;
    if (chartContainerRef.current) {
      try {
        const { default: html2canvas } = await import('html2canvas');
        const canvas = await html2canvas(chartContainerRef.current, {
          scale: 2,
          backgroundColor: '#0f172a',
          useCORS: true,
          logging: false,
        });
        chartImage = canvas.toDataURL('image/png');
      } catch (err) {
        console.error('Failed to capture chart canvas:', err);
      }
    }

    const categoryTitle = selectedProjectId === 'ALL'
      ? 'All Portfolio Projects'
      : selectedProjectId === 'IN_PROGRESS'
        ? 'In-Progress Projects'
        : selectedProjectId === 'COMPLETED'
          ? 'Completed Projects'
          : 'Filtered Portfolio Projects';

    const { exportOverallReportPDF } = await import('../../utils/exportProjectPDF');
    exportOverallReportPDF(periodProjects, categoryTitle, timePeriod, chartImage);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProject(null);
    setModalComments([]);
    setModalDocuments([]);
    fetchProjects();
  };

  const handleExportPDF = async (period) => {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new jsPDF();
    const now = new Date();
    let filteredProjects = projects;
    let periodText = '';

    // Filter projects based on time period
    if (period === '1month') {
      const oneMonthAgo = new Date(now.setMonth(now.getMonth() - 1));
      filteredProjects = projects.filter(p => {
        const projectDate = new Date(p.startDate || p.dueDate || now);
        return projectDate >= oneMonthAgo;
      });
      periodText = 'Last 1 Month';
    } else if (period === '6months') {
      const sixMonthsAgo = new Date(now.setMonth(now.getMonth() - 6));
      filteredProjects = projects.filter(p => {
        const projectDate = new Date(p.startDate || p.dueDate || now);
        return projectDate >= sixMonthsAgo;
      });
      periodText = 'Last 6 Months';
    } else if (period === '1year') {
      const oneYearAgo = new Date(now.setFullYear(now.getFullYear() - 1));
      filteredProjects = projects.filter(p => {
        const projectDate = new Date(p.startDate || p.dueDate || now);
        return projectDate >= oneYearAgo;
      });
      periodText = 'Last 1 Year';
    }

    // Calculate totals
    const totalBudget = filteredProjects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
    const totalSpent = filteredProjects.reduce((sum, p) => sum + (Number(p.spent) || 0), 0);
    const remaining = totalBudget - totalSpent;
    const utilization = totalBudget > 0 ? ((totalSpent / totalBudget) * 100).toFixed(1) : 0;

    // Add title
    doc.setFontSize(20);
    doc.setTextColor(40, 40, 40);
    doc.text('Project Delivery & Capital Burn Report', 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Period: ${periodText}`, 14, 28);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}`, 14, 34);

    // Add summary section
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 40);
    doc.text('Financial Summary', 14, 48);

    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    doc.text(`Total Budget: ${formatCurrency(totalBudget, 'INR', false)}`, 14, 56);
    doc.text(`Total Spent: ${formatCurrency(totalSpent, 'INR', false)}`, 14, 62);
    doc.text(`Remaining: ${formatCurrency(remaining, 'INR', false)}`, 14, 68);
    doc.text(`Utilization: ${utilization}%`, 14, 74);

    // Add project table
    doc.setFontSize(14);
    doc.setTextColor(40, 40, 40);
    doc.text('Project Details', 14, 88);

    const tableData = filteredProjects.map(project => [
      project.id,
      project.title,
      project.client,
      project.status.replace('_', ' '),
      `${project.progress}%`,
      formatCurrency(project.budget, 'INR', false),
      formatCurrency(project.spent, 'INR', false),
      project.dueDate || 'Not set'
    ]);

    autoTable(doc, {
      startY: 94,
      head: [['ID', 'Title', 'Client', 'Status', 'Progress', 'Budget', 'Spent', 'Due Date']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [99, 102, 241],
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [60, 60, 60]
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245]
      },
      margin: { top: 10, right: 10, bottom: 10, left: 10 }
    });

    // Save the PDF
    const filename = `project-report-${period}-${new Date().toISOString().split('T')[0]}.pdf`;
    const retryFn = () => exportPDF(period);
    const downloadId = downloadFeedbackManager.startDownload({ filename, retryFn });

    try {
      doc.save(filename);
      downloadFeedbackManager.completeDownload(downloadId, filename);
    } catch (err) {
      console.error('Failed to export Project Report PDF:', err);
      downloadFeedbackManager.failDownload(downloadId, err, filename, retryFn);
      throw err;
    }
  };

  const ProjectListItem = ({ project }) => {
    const pProgress = React.useMemo(() => {
      const pTitle = String(project.title || project.project_title || '').toLowerCase().trim();
      const pId = String(project.id || '').toLowerCase().trim();
      const projTasks = (reduxTasks || []).filter((t) => {
        const tProj = String(t.projectName || t.project_association || '').toLowerCase().trim();
        return tProj && (tProj === pTitle || tProj === pId || pTitle.includes(tProj) || tProj.includes(pTitle));
      });
      return calculateProjectOverallProgress(project, projTasks);
    }, [project, reduxTasks]);

    return (
      <div className="w-full flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md transition-all group">
        <button
          onClick={() => handleViewProject(project)}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold text-slate-400">{project.id}</span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 truncate mt-0.5">
            {project.title}
          </p>
          <p className="text-xs text-slate-500 truncate">{project.client || 'General Account'}</p>
        </button>

        <div className="flex items-center gap-3 shrink-0 ml-3">
          <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">{pProgress}%</span>
          <button
            type="button"
            onClick={() => handleExportSingleProjectPDF(project)}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-600 hover:text-white text-slate-600 dark:text-slate-300 transition-colors"
            title="Download PDF Single Project Report"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const ProjectDetails = ({ project }) => {
    const statusVariant = project.status === 'completed' ? 'success' : project.status === 'in_progress' ? 'primary' : 'warning';
    const priorityVariant = project.priority === 'urgent' ? 'danger' : project.priority === 'high' ? 'warning' : 'neutral';

    const handleSaveProgress = async (projectId, newProgress) => {
      try {
        await projectService.updateProject(projectId, { progress: newProgress });
        const updated = await projectService.getProjects();
        dispatch(setProjects(updated));
        if (selectedProject) {
          setSelectedProject(prev => ({ ...prev, progress: newProgress }));
        }
      } catch (err) {
        console.error('Failed to update progress:', err);
      }
    };

    return (
      <div className="space-y-6">
        {/* Delivery Progress Card */}
        <DeliveryProgress project={project} onSaveProgress={handleSaveProgress} />

        {/* Status and Priority */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusVariant} size="sm">
            {project.status.replace('_', ' ')}
          </Badge>
          {project.status !== 'completed' && (
            <Badge variant={priorityVariant} size="sm">
              {project.priority} priority
            </Badge>
          )}
        </div>

        {/* Description */}
        <div>
          <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Description</h4>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{project.description}</p>
        </div>

        {/* Key Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 mb-2">
              <IndianRupee className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Budget</span>
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {formatCurrency(project.budget, 'INR', true)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Client</span>
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{project.client}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Project Lead</span>
            </div>
            <div className="flex items-center gap-2">
              <Avatar src={project.leadAvatar} name={project.lead || 'Lead'} size="xs" />
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{project.lead || 'Unassigned'}</p>
            </div>
          </div>

          {project.spent && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2 mb-2">
                <IndianRupee className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amount Spent</span>
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {formatCurrency(project.spent, 'INR', true)}
              </p>
            </div>
          )}
        </div>

        {/* Team Members */}
        {project.team && project.team.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-3">Team Members</h4>
            <div className="flex flex-wrap gap-2">
              {project.team.map((member, index) => (
                <div key={index} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <Avatar src={member.avatar} name={member.name} size="xs" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{member.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes/Remarks */}
        {project.notes && (
          <div>
            <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Notes</h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{project.notes}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Project Delivery & Structured Reports
          </h1>
        </div>
      </div>

      {/* Filter Toolbar: Select Category, Search Project by Name, Time Period & Export PDF */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="w-full sm:w-60 shrink-0">
            <SearchBar
              size="sm"
              value={searchQuery}
              onChange={(val) => setSearchQuery(val)}
              placeholder="Search project by name..."
              className="w-full"
            />
          </div>

          <div className="w-full sm:w-56 shrink-0">
            <Select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              options={projectSelectOptions}
              className="rounded-xl py-1.5 text-xs h-9"
            />
          </div>

          {['ALL', 'IN_PROGRESS', 'COMPLETED'].includes(selectedProjectId) && (
            <div className="w-full sm:w-36 shrink-0">
              <Select
                value={timePeriod}
                onChange={(e) => setTimePeriod(e.target.value)}
                options={timePeriodOptions}
                className="rounded-xl py-1.5 text-xs h-9"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExportOverallPDF}
            title="Export PDF"
            aria-label="Export PDF"
            className="rounded-xl h-9 px-2.5 active:scale-95 transition-all shadow-xs"
          />
        </div>
      </div>

      {/* Chart Section */}
      <div ref={chartContainerRef} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">Budget vs Capital Spent Burn</h3>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
              <button
                onClick={() => setChartType('bar')}
                className={`p-1.5 rounded-md transition-colors ${chartType === 'bar' ? 'bg-white dark:bg-slate-700 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                title="Bar Chart"
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setChartType('line')}
                className={`p-1.5 rounded-md transition-colors ${chartType === 'line' ? 'bg-white dark:bg-slate-700 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                title="Line Chart"
              >
                <LineChartIcon className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setChartType('area')}
                className={`p-1.5 rounded-md transition-colors ${chartType === 'area' ? 'bg-white dark:bg-slate-700 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                title="Area Chart"
              >
                <AreaChartIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <SummaryCards data={budgetComparisonData} />

        {chartType === 'bar' && (
          <BarChart
            data={budgetComparisonData}
            xAxisKey="name"
            height={200}
            bars={[
              { key: 'budget', color: '#6366f1', name: 'Budget (₹)' },
              { key: 'spent', color: '#10b981', name: 'Spent (₹)' },
            ]}
          />
        )}

        {chartType === 'line' && (
          <LineChart
            data={budgetComparisonData}
            xAxisKey="name"
            height={200}
            lines={[
              { key: 'budget', color: '#6366f1', name: 'Budget (₹)' },
              { key: 'spent', color: '#10b981', name: 'Spent (₹)' },
            ]}
          />
        )}

        {chartType === 'area' && (
          <AreaChart
            data={budgetComparisonData}
            xAxisKey="name"
            height={200}
            areas={[
              { key: 'budget', color: '#6366f1', name: 'Budget (₹)' },
              { key: 'spent', color: '#10b981', name: 'Spent (₹)' },
            ]}
          />
        )}
      </div>

      {/* Projects Categorized List: Completed (Includes Closed), In-Progress, Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Completed Projects Column */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Completed & Closed
            </h3>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
              {completedProjects.length}
            </span>
          </div>
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
            {completedProjects.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">No completed projects</div>
            ) : (
              completedProjects.map((project) => (
                <ProjectListItem key={project.id} project={project} />
              ))
            )}
          </div>
        </div>

        {/* In-Progress Projects Column */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">In-Progress</h3>
            <span className="text-[10px] font-bold text-primary-600 bg-primary-50 dark:bg-primary-950/40 px-2 py-0.5 rounded-full">
              {inProgressProjects.length}
            </span>
          </div>
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
            {inProgressProjects.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">No in-progress projects</div>
            ) : (
              inProgressProjects.map((project) => (
                <ProjectListItem key={project.id} project={project} />
              ))
            )}
          </div>
        </div>

        {/* Upcoming / On Hold Projects Column */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">Upcoming & On Hold</h3>
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">
              {upcomingProjects.length}
            </span>
          </div>
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
            {upcomingProjects.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">No upcoming projects</div>
            ) : (
              upcomingProjects.map((project) => (
                <ProjectListItem key={project.id} project={project} />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal View for Single Project Report */}
      {isModalOpen && selectedProject && (
        <Modal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          maxWidth="max-w-4xl"
        >
          {isLoadingModalData ? (
            <div className="py-16 text-center space-y-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-500" />
              <p className="text-xs font-semibold">Fetching latest project details, team members, tasks & documents...</p>
            </div>
          ) : (
            <div className="max-h-[80vh] overflow-y-auto pr-1">
              {(() => {
                const modalTeam = parseAssignedTeam(selectedProject.team, selectedProject.teamMembers || selectedProject.team_members);
                const modalProjectProgress = calculateProjectOverallProgress(selectedProject, modalTasks);

                return (
              <MPXLetterheadPad
                title={`SINGLE PROJECT AUDIT REPORT: ${selectedProject.title}`}
                subtitle={`Project Code: ${selectedProject.id}`}
              >
                {/* 1. Project Overview */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 space-y-2.5 shadow-xs">
                  <span className="text-xs font-bold text-primary-600 dark:text-cyan-400 uppercase tracking-wider">1. Project Overview</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div><span className="text-[10px] text-slate-400 font-semibold block">ID:</span> <p className="font-bold font-mono">{selectedProject.id}</p></div>
                    <div><span className="text-[10px] text-slate-400 font-semibold block">Client:</span> <p className="font-bold truncate">{selectedProject.client || 'General'}</p></div>
                    <div><span className="text-[10px] text-slate-400 font-semibold block">Lead:</span> <p className="font-bold truncate">{selectedProject.lead || 'Unassigned'}</p></div>
                    <div><span className="text-[10px] text-slate-400 font-semibold block">Progress:</span> <p className="font-bold text-primary-600 dark:text-cyan-400">{modalProjectProgress}%</p></div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                    <strong>Executive Statement:</strong> Project <strong className="font-mono">{selectedProject.id}</strong> ({selectedProject.title}) is assigned under project lead <strong>{selectedProject.lead || 'Unassigned'}</strong> for client <strong>{selectedProject.client || 'General'}</strong> with an overall completion status of <strong>{modalProjectProgress}%</strong>.
                  </p>
                </div>

                {/* 2. Delivery & Capital Burn */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2.5">
                  <span className="text-xs font-bold text-primary-600 dark:text-cyan-400 uppercase tracking-wider">2. Delivery & Capital Burn</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div><span className="text-[10px] text-slate-400 font-bold uppercase block">Total Budget:</span> <p className="font-extrabold text-slate-900 dark:text-slate-100">{formatCurrency(selectedProject.budget || 0)}</p></div>
                    <div><span className="text-[10px] text-slate-400 font-bold uppercase block">Capital Spent:</span> <p className="font-extrabold text-slate-900 dark:text-slate-100">{formatCurrency(selectedProject.spent || 0)}</p></div>
                    <div><span className="text-[10px] text-slate-400 font-bold uppercase block">Duration:</span> <p className="font-extrabold text-slate-900 dark:text-slate-100">{selectedProject.timeTaken || '—'}</p></div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <strong>Financial Statement:</strong> Capital burn stands at {formatCurrency(selectedProject.spent || 0)} out of total budget {formatCurrency(selectedProject.budget || 0)}. {Number(selectedProject.spent) > Number(selectedProject.budget) && Number(selectedProject.budget) > 0 ? 'Budget overrun detected: expenditure exceeds initial allocation.' : `Available remaining capital balance is ${formatCurrency(Math.max(0, (Number(selectedProject.budget) || 0) - (Number(selectedProject.spent) || 0)))}.`}
                  </p>
                </div>

                {/* 3. Task Performance & Kanban Board Sync */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-2.5">
                  <span className="text-xs font-bold text-primary-600 dark:text-cyan-400 uppercase tracking-wider">3. Task Performance & Kanban Board Sync</span>
                  {(() => {
                    const totalKanbanTasks = modalTasks.length;
                    const currentKanbanCols = getKanbanBoardColumns();
                    const columnCounts = currentKanbanCols.map((col) => {
                      const tasksInCol = modalTasks.filter(t => normalizeTaskStatusId(t, currentKanbanCols) === col.id);
                      const style = getKanbanColumnCardStyle(col);
                      return {
                        ...col,
                        count: tasksInCol.length,
                        style,
                      };
                    });

                    const doneColId = currentKanbanCols.find(c => c.id === 'done' || c.title?.toLowerCase().includes('complet'))?.id || 'done';
                    const completedTasks = modalTasks.filter(t => normalizeTaskStatusId(t, currentKanbanCols) === doneColId);
                    const kanbanCompletionRate = totalKanbanTasks > 0 ? Math.round((completedTasks.length / totalKanbanTasks) * 100) : (selectedProject.progress || 0);

                    return (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-slate-700 dark:text-slate-200">
                            Kanban Task Completion: <strong className="text-primary-600 dark:text-cyan-400 font-extrabold">{kanbanCompletionRate}% Completed</strong> ({totalKanbanTasks} total Kanban tasks linked)
                          </p>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            Kanban Board Synced
                          </span>
                        </div>
                        {/* Dynamic Kanban Stage Breakdown */}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {columnCounts.map((col) => (
                            <div key={col.id} className={`p-2 rounded-lg border text-center flex-1 min-w-[90px] ${col.style.bg} ${col.style.border || 'border-slate-200 dark:border-slate-700'}`}>
                              <span className={`text-[10px] font-bold ${col.style.labelColor} uppercase block truncate`} title={col.title}>
                                {col.style.label}
                              </span>
                              <span className={`text-sm font-extrabold ${col.style.countColor}`}>{col.count}</span>
                            </div>
                          ))}
                        </div>

                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                          <strong>Velocity Statement:</strong> Task performance fetched directly from Kanban board tracks at <strong>{kanbanCompletionRate}%</strong> overall completion across {totalKanbanTasks} total sprint & milestone tasks ({completedTasks.length} completed).
                        </p>

                        {/* Task Breakdown Details Table / List */}
                        {modalTasks.length > 0 && (
                          <div className="mt-3 space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <h5 className="text-[11px] font-medium text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                              Project Task Breakdown Details ({modalTasks.length})
                            </h5>
                            <div className="max-h-[220px] overflow-y-auto pr-1 space-y-1.5">
                              {modalTasks.map((t, idx) => {
                                const colId = normalizeTaskStatusId(t, currentKanbanCols);
                                const colObj = currentKanbanCols.find(c => c.id === colId) || { id: colId, title: colId };
                                const colStyle = getKanbanColumnCardStyle(colObj);
                                const statusBadgeClass = `${colStyle.bg} ${colStyle.labelColor} ${colStyle.border || 'border-slate-200 dark:border-slate-700'}`;
                                const statusLabel = colStyle.label;

                                return (
                                  <div key={t.id || idx} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2 text-xs">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-[10px] font-bold text-slate-400">{getKanbanTaskId(t, reduxTasks, projects) || t.task_id || t.id}</span>
                                        <span className="font-bold text-slate-900 dark:text-slate-100 truncate">{t.title}</span>
                                      </div>
                                      <div className="flex items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                        <span>Assignee: <strong className="text-slate-700 dark:text-slate-300">{t.assignee || t.employee || 'Unassigned'}</strong></span>
                                        {t.priority && <span>Priority: <strong className="capitalize">{t.priority}</strong></span>}
                                      </div>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${statusBadgeClass}`}>
                                      {statusLabel}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* 4. RESOURCE ALLOCATION */}
                <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                  {(() => {
                    const teamList = modalTeam;

                    return (
                      <div className="space-y-2">
                        <h4 className="text-xs font-medium text-primary-600 dark:text-cyan-400 uppercase tracking-wider">
                          4. Resource Allocation ({teamList.length} Assigned Members)
                        </h4>
                        {teamList.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No team members assigned.</p>
                        ) : (
                          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                            {teamList.map((m, idx) => (
                              <div key={idx} className="p-2.5 flex items-center justify-between bg-white dark:bg-slate-900">
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{m.name}</span>
                                {m.role && (
                                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{m.role}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                          <strong>Resource Statement:</strong> {teamList.length} assigned team member(s) are allocated to this project lifecycle.
                        </p>
                      </div>
                    );
                  })()}
                </div>

                {/* Project Documents Section */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-2.5">
                  <span className="text-xs font-bold text-primary-600 dark:text-cyan-400 uppercase tracking-wider">Project Documents & Technical Assets ({modalDocuments.length})</span>
                  {modalDocuments.length === 0 ? (
                    <p className="text-slate-400 italic">No project documents attached yet for this initiative.</p>
                  ) : (
                    <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                      {modalDocuments.map((doc, idx) => {
                        const docName = doc.file_name || doc.name || doc.filename || `Document_${idx + 1}.zip`;
                        const docCategory = doc.category || doc.type || (String(docName).endsWith('.zip') ? 'ZIP Release Archive' : 'Specification Asset');
                        const docAuthor = doc.uploaded_by || doc.author || selectedProject.lead || 'Project Lead';
                        const docDate = doc.created_at || doc.uploaded_at ? new Date(doc.created_at || doc.uploaded_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—';
                        const docDesc = doc.description || doc.purpose || (String(docName).endsWith('.zip') ? 'Release artifact containing technical assets and source package.' : 'Technical architecture specification & deliverable asset.');
                        const validUrl = ensureValidDownloadUrl(doc);
                        return (
                          <div key={idx} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">{docName}</span>
                                <span className="text-[10px] text-slate-400 block">{docCategory} • Uploaded by {docAuthor} ({docDate})</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (validUrl && validUrl !== '#') {
                                    const link = document.createElement('a');
                                    link.href = validUrl;
                                    link.download = docName;
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                  }
                                }}
                                className="px-2.5 py-1 bg-primary-600 hover:bg-primary-700 text-white rounded text-[10px] font-bold shrink-0 flex items-center gap-1"
                              >
                                <Download className="w-3 h-3" /> Download
                              </button>
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 italic">
                              <strong>Scope & Purpose:</strong> {docDesc}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 5. Risk & Issues */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-2.5">
                  <span className="text-xs font-bold text-primary-600 dark:text-cyan-400 uppercase tracking-wider">5. Risk & Issues</span>
                  <p className="text-xs">
                    Budget Risk Level: {Number(selectedProject.spent) > Number(selectedProject.budget) && Number(selectedProject.budget) > 0 ? (
                      <span className="text-rose-600 font-bold">HIGH RISK (Spent exceeds budget)</span>
                    ) : (
                      <span className="text-emerald-600 font-bold">LOW (Within budget)</span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                    <strong>Risk Assessment Statement:</strong> {Number(selectedProject.spent) > Number(selectedProject.budget) && Number(selectedProject.budget) > 0 ? 'High budget overrun risk identified due to capital spent exceeding approved limits.' : 'Project risk is low and financial burn is within target bounds.'}
                  </p>
                </div>

                {/* 6. Quality Analysis */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2.5">
                  <span className="text-xs font-bold text-primary-600 dark:text-cyan-400 uppercase tracking-wider">6. Quality Analysis</span>
                  <p className="text-xs">Quality Audit Certification: <strong className="text-emerald-600 dark:text-emerald-400">{selectedProject.status === 'completed' || selectedProject.status === 'closed' || selectedProject.isClosed ? 'Passed & Certified' : 'In-Progress Verification'}</strong></p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <strong>Quality Statement:</strong> Quality assurance audit verification status is <strong>{selectedProject.status === 'completed' || selectedProject.status === 'closed' || selectedProject.isClosed ? 'Passed & Certified' : 'In-Progress Verification'}</strong>.
                  </p>
                </div>

                {/* 7. Project Closure */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-2.5">
                  <span className="text-xs font-bold text-primary-600 dark:text-cyan-400 uppercase tracking-wider">7. Project Closure</span>
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-[10px] text-slate-400 font-bold uppercase">Status:</span> <p className="font-extrabold">{selectedProject.status === 'completed' || selectedProject.status === 'closed' || selectedProject.isClosed ? 'Closed & Completed' : 'Active'}</p></div>
                    <div><span className="text-[10px] text-slate-400 font-bold uppercase">Final Capital Spent:</span> <p className="font-extrabold">{formatCurrency(selectedProject.spent || 0)}</p></div>
                    {selectedProject.closeComments && (
                      <div className="col-span-2"><span className="text-[10px] text-slate-400 font-bold uppercase">Comments:</span> <p className="whitespace-pre-wrap">{selectedProject.closeComments}</p></div>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                    <strong>Closure Statement:</strong> Project lifecycle state is <strong>{selectedProject.status === 'completed' || selectedProject.status === 'closed' || selectedProject.isClosed ? 'Closed & Completed' : 'Active'}</strong>.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                  <Button
                    variant="primary"
                    size="md"
                    icon={Download}
                    onClick={() => handleExportSingleProjectPDF(selectedProject)}
                  >
                    Download PDF Structured Report
                  </Button>
                  <Button variant="secondary" size="md" onClick={handleCloseModal}>
                    Close
                  </Button>
                </div>
              </MPXLetterheadPad>
                );
              })()}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default ProjectReports;

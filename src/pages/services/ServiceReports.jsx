import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Wrench,
  RefreshCw,
  Search,
  CheckCircle2,
  Activity,
  IndianRupee,
  Eye,
  Building2,
  Calendar,
  Tag,
  Info,
  Menu,
} from '@/icons/pageIcons';
import ExportButtons from '../../components/reports/ExportButtons';
import PieChart from '../../components/charts/PieChart';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { serviceService } from '../../services/serviceService';
import { setServices } from '../../store/slices/serviceSlice';
import { downloadCSV } from '../../utils/helpers';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/formatCurrency';
import { useSidebar } from '../../context/SidebarContext';

const SERVICE_STATUS_CONFIG = [
  {
    name: 'Active',
    color: '#10b981',
    badgeVariant: 'success',
  },
  {
    name: 'Inactive',
    color: '#94a3b8',
    badgeVariant: 'neutral',
  },
];

const EMPTY_ARRAY = [];

export const ServiceReports = () => {
  const { toggleMobileMenu } = useSidebar();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const services = useSelector((state) => state.services.services) || EMPTY_ARRAY;

  const [isLoading, setIsLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const data = await serviceService.getServices();
      dispatch(setServices(data));
    } catch (err) {
      console.error('Failed to load services for report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  // 1. Summary Cards Metrics (Calculated dynamically from service records)
  const summaryMetrics = useMemo(() => {
    let totalServices = 0;
    let activeServices = 0;
    let inactiveServices = 0;
    let totalValue = 0;

    services.forEach((s) => {
      const isService = (s.type || '').toLowerCase() === 'service';
      if (isService) {
        totalServices++;
        totalValue += Number(s.value !== undefined ? s.value : s.price) || 0;
        const raw = (s.status || '').trim().toLowerCase();
        if (raw === 'inactive' || raw === 'planning' || raw === 'on hold' || raw === 'onhold' || raw === 'on-hold') {
          inactiveServices++;
        } else {
          activeServices++;
        }
      }
    });

    return {
      totalServices,
      activeServices,
      inactiveServices,
      totalValue,
    };
  }, [services]);

  // 2. Service Status Breakdown across Active and Inactive (dynamic, never hardcoded)
  const serviceStatusData = useMemo(() => {
    const counts = {
      Active: summaryMetrics.activeServices,
      Inactive: summaryMetrics.inactiveServices,
    };

    const totalServicesCount = summaryMetrics.totalServices;

    const statusList = SERVICE_STATUS_CONFIG.map((cfg) => {
      const val = counts[cfg.name] || 0;
      const pct = totalServicesCount > 0 ? Math.round((val / totalServicesCount) * 100) : 0;
      return {
        ...cfg,
        value: val,
        percentage: pct,
      };
    });

    const chartData = statusList
      .filter((item) => item.value > 0)
      .map((item) => ({
        name: item.name,
        value: item.value,
        color: item.color,
      }));

    return {
      statusList,
      chartData,
      totalCount: totalServicesCount,
    };
  }, [summaryMetrics]);

  // Status Badge Helper
  const getStatusBadgeVariant = (status) => {
    const s = (status || '').trim().toLowerCase();
    if (s === 'active') return 'success';
    if (s === 'inactive') return 'neutral';
    return 'default';
  };

  // Date Formatting Helper
  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return !isNaN(d.getTime())
        ? d.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',year: 'numeric', month: 'short', day: 'numeric' })
        : String(dateStr);
    } catch {
      return String(dateStr);
    }
  };

  // Category Options for filter dropdown
  const categoryOptions = useMemo(() => {
    const cats = new Set();
    services.forEach((s) => {
      if (s.category) cats.add(s.category);
    });
    return ['All', ...Array.from(cats)];
  }, [services]);

  // 2. Filtered Services for Services Overview Table
  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const isService = (s.type || '').toLowerCase() === 'service';
      if (!isService) return false;

      if (filterCategory !== 'All' && s.category !== filterCategory) {
        return false;
      }

      if (filterStatus !== 'All') {
        const itemStatus = (s.status || '').trim().toLowerCase();
        const selectedStatus = filterStatus.trim().toLowerCase();
        const norm = (val) => (val === 'inactive' || val === 'planning' || val === 'on hold' || val === 'onhold' || val === 'on-hold' ? 'inactive' : 'active');
        if (norm(itemStatus) !== norm(selectedStatus)) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const match =
          s.name?.toLowerCase().includes(q) ||
          s.code?.toLowerCase().includes(q) ||
          s.sku?.toLowerCase().includes(q) ||
          s.client?.toLowerCase().includes(q) ||
          s.category?.toLowerCase().includes(q) ||
          s.status?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [services, filterCategory, filterStatus, searchQuery]);


  // CSV Export Handler
  const handleExportCSV = () => {
    if (!filteredServices.length) return;

    const exportData = filteredServices.map((item) => ({
      Type: 'Service',
      Name: item.name || '',
      Code: item.code || item.sku || '',
      Client: item.client || '',
      Category: item.category || '',
      'Price / Value': item.value !== undefined ? item.value : item.price,
      Status: ((item.status || '').trim().toLowerCase() === 'inactive' || (item.status || '').trim().toLowerCase() === 'planning' || (item.status || '').trim().toLowerCase() === 'on hold' || (item.status || '').trim().toLowerCase() === 'onhold' || (item.status || '').trim().toLowerCase() === 'on-hold') ? 'Inactive' : 'Active',
      'Created Date': formatDate(item.createdAt || item.created_at),
      Description: item.description || '',
    }));
    downloadCSV(exportData, 'mpx-services-report.csv');
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* Header & Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="lg:hidden p-2 -ml-1 mt-0.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Service Reports
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={fetchServices}
            isLoading={isLoading}
            className="bg-white/90 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-slate-100 hover:shadow-xs hover:-translate-y-1 active:translate-y-0 transition-all duration-200 ease-out"
          >
            Refresh
          </Button>

          <ExportButtons
            onExportCSV={handleExportCSV}
            onExportPDF={() => window.print()}
            onPrint={() => window.print()}
          />
        </div>
      </div>

      {/* 1. SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Services */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-50/60 via-slate-50/40 to-white dark:from-purple-950/20 dark:via-slate-900/60 dark:to-slate-900 border border-purple-100/90 dark:border-purple-900/40 shadow-sm flex flex-col justify-between h-full hover:border-purple-300 dark:hover:border-purple-700/60 hover:shadow-md hover:shadow-purple-500/5 hover:-translate-y-1 hover:from-purple-50/80 transition-all duration-200 ease-out group">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Services</span>
              <div className="text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <Wrench className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                {summaryMetrics.totalServices}
              </div>
              <div className="flex items-center">
                <Badge variant="info" size="sm">
                  Services
                </Badge>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">Registered client services</p>
        </div>

        {/* Active Services */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/60 via-slate-50/40 to-white dark:from-emerald-950/20 dark:via-slate-900/60 dark:to-slate-900 border border-emerald-100/90 dark:border-emerald-900/40 shadow-sm flex flex-col justify-between h-full hover:border-emerald-300 dark:hover:border-emerald-700/60 hover:shadow-md hover:shadow-emerald-500/5 hover:-translate-y-1 hover:from-emerald-50/80 transition-all duration-200 ease-out group">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active Services</span>
              <div className="text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
                {summaryMetrics.activeServices}
              </div>
              <div className="flex items-center">
                <Badge variant="success" size="sm">
                  Active
                </Badge>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">Number of services with status Active</p>
        </div>

        {/* Inactive Services */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-100/70 via-slate-50/40 to-white dark:from-slate-800/30 dark:via-slate-900/60 dark:to-slate-900 border border-slate-200/90 dark:border-slate-800/80 shadow-sm flex flex-col justify-between h-full hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md hover:shadow-slate-500/5 hover:-translate-y-1 hover:from-slate-100/90 transition-all duration-200 ease-out group">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Inactive Services</span>
              <div className="text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-2xl font-extrabold text-slate-700 dark:text-slate-300 tracking-tight">
                {summaryMetrics.inactiveServices}
              </div>
              <div className="flex items-center">
                <Badge variant="neutral" size="sm">
                  Inactive
                </Badge>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">Number of services with status Inactive</p>
        </div>

        {/* Total Service Value */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/60 via-slate-50/40 to-white dark:from-indigo-950/20 dark:via-slate-900/60 dark:to-slate-900 border border-indigo-100/90 dark:border-indigo-900/40 shadow-sm flex flex-col justify-between h-full hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:shadow-md hover:shadow-indigo-500/5 hover:-translate-y-1 hover:from-indigo-50/80 transition-all duration-200 ease-out group">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Contract Value</span>
              <div className="text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <IndianRupee className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div
                className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 tracking-tight break-words"
                title={formatCurrency(summaryMetrics.totalValue)}
              >
                {formatCurrency(summaryMetrics.totalValue)}
              </div>
              <div className="flex items-center">
                <Badge variant="neutral" size="sm">
                  Cumulative
                </Badge>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">Total value of all services</p>
        </div>
      </div>

      {/* 2. SEARCH AND FILTER TOOLBAR */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 flex-wrap">
          {/* Search by name / code */}
          <div className="relative max-w-xs w-full group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-hover:text-slate-500 dark:group-hover:text-slate-300 transition-colors" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or code..."
              className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl bg-white/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 shadow-2xs"
            />
          </div>

          {/* Category Filter */}
          <div className="w-full sm:w-52">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-white/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 shadow-2xs"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="w-full sm:w-36">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-white/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 shadow-2xs"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. SERVICE STATUS BREAKDOWN */}
      <div className="rounded-2xl bg-gradient-to-b from-slate-50/80 via-white to-slate-50/50 dark:from-slate-900/90 dark:via-slate-900 dark:to-slate-900/80 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5 transition-all duration-200">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-100/70 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold shadow-2xs">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                Service Status Breakdown
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {summaryMetrics.totalServices} Total Services
            </span>
          </div>
        </div>

        {/* 2 Status Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {serviceStatusData.statusList.map((item) => {
            const isSelected = filterStatus === item.name;
            const isActive = item.name === 'Active';
            return (
              <button
                type="button"
                key={item.name}
                onClick={() => setFilterStatus(isSelected ? 'All' : item.name)}
                className={cn(
                  'flex flex-col justify-between p-4 rounded-xl border text-left transition-all duration-200 ease-out group',
                  isSelected
                    ? isActive
                      ? 'ring-2 ring-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-500 shadow-sm'
                      : 'ring-2 ring-slate-500 bg-slate-100/90 dark:bg-slate-800/80 border-slate-500 shadow-sm'
                    : isActive
                    ? 'bg-gradient-to-br from-emerald-50/70 via-emerald-50/30 to-white dark:from-emerald-950/25 dark:via-slate-900/60 dark:to-slate-900 border-emerald-200/70 dark:border-emerald-900/50 hover:border-emerald-400 dark:hover:border-emerald-700 hover:shadow-md hover:shadow-emerald-500/5 hover:-translate-y-1'
                    : 'bg-gradient-to-br from-slate-100/70 via-slate-50/40 to-white dark:from-slate-800/30 dark:via-slate-900/60 dark:to-slate-900 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-400 dark:hover:border-slate-600 hover:shadow-md hover:shadow-slate-500/5 hover:-translate-y-1'
                )}
                title={`Filter table by ${item.name} status`}
              >
                <div className="flex items-center justify-between gap-1 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                      {item.name}
                    </span>
                  </div>
                  <Badge variant={item.badgeVariant} size="sm">
                    {item.percentage}%
                  </Badge>
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                    {item.value}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {item.value === 1 ? 'Service' : 'Services'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Status Distribution Chart */}
        {serviceStatusData.chartData.length === 0 ? (
          <div className="h-44 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5">
            <Info className="w-5 h-5 text-slate-300 dark:text-slate-600" />
            <p>No services recorded yet.</p>
          </div>
        ) : (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60">
            <PieChart
              data={serviceStatusData.chartData}
              nameKey="name"
              dataKey="value"
              height={220}
              innerRadius={45}
              formatter={(value) => [`${value} ${value === 1 ? 'Service' : 'Services'}`, 'Count']}
            />
          </div>
        )}
      </div>

      {/* 4. SERVICES OVERVIEW TABLE */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-gradient-to-b from-slate-50/60 via-white to-slate-50/40 dark:from-slate-900/90 dark:via-slate-900 dark:to-slate-900/80 shadow-sm overflow-hidden space-y-0 transition-all duration-200">
        <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-100/70 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold shadow-2xs">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                Services Overview
              </h3>
            </div>
          </div>
          <Badge variant="info" size="sm">
            {filteredServices.length} {filteredServices.length === 1 ? 'Service' : 'Services'}
          </Badge>
        </div>

        {summaryMetrics.totalServices === 0 ? (
          <div className="p-8 text-center">
            <EmptyState
              icon={Wrench}
              title="No services registered yet."
              description="Use the Add Service page to register your first service engagement."
              actionLabel="Add Service"
              onAction={() => navigate('/services/add')}
            />
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
            <p>No services match your filter criteria.</p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Service Name</th>
                  <th className="py-3.5 px-4">Service Code</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Pricing / Value</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Created Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredServices.map((svc) => {
                  const code = svc.code || svc.sku || '-';
                  const priceVal = svc.value !== undefined ? svc.value : svc.price;

                  return (
                    <tr
                      key={svc.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* Service Name */}
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                        <span
                          onClick={() => setSelectedItem(svc)}
                          className="cursor-pointer hover:text-purple-600 dark:hover:text-purple-400 transition-colors block truncate max-w-xs"
                          title={svc.name}
                        >
                          {svc.name}
                        </span>
                      </td>

                      {/* Service Code */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60">
                          {code}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 font-medium">
                        {svc.category}
                      </td>

                      {/* Pricing / Value */}
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(priceVal)}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <Badge variant={getStatusBadgeVariant(svc.status)} size="sm" dot>
                          {svc.status === 'Inactive' ? 'Inactive' : 'Active'}
                        </Badge>
                      </td>

                      {/* Created Date */}
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                        {formatDate(svc.createdAt || svc.created_at)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(svc)}
                          title="View Service Details"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50/80 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-150"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. DETAILS MODAL */}
      <Modal
        isOpen={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.name || 'Details'}
        subtitle="Service Specification"
        maxWidth="max-w-xl"
      >
        {selectedItem && (
          <div className="space-y-5 text-xs">
            {/* Header info */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Service Code
                </span>
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                  {selectedItem.code || selectedItem.sku || '-'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant="info"
                  size="sm"
                >
                  Service
                </Badge>
                <Badge
                  variant={getStatusBadgeVariant(selectedItem.status)}
                  size="sm"
                  dot
                >
                  {selectedItem.status === 'Inactive' ? 'Inactive' : 'Active'}
                </Badge>
              </div>
            </div>

            {/* Stored Attributes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Category */}
              <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-0.5">
                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-slate-400" /> Category
                </span>
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {selectedItem.category || '-'}
                </p>
              </div>

              {/* Price / Value */}
              <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-0.5">
                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
                  Service Value
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  {formatCurrency(
                    selectedItem.value !== undefined ? selectedItem.value : selectedItem.price
                  )}
                </p>
              </div>

              {/* Client */}
              {selectedItem.client && (
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-0.5">
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" /> Client
                  </span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                    {selectedItem.client}
                  </p>
                </div>
              )}

              {/* Created Date */}
              <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-0.5">
                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Registered Date
                </span>
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  {formatDate(selectedItem.createdAt || selectedItem.created_at)}
                </p>
              </div>
            </div>

            {/* Description */}
            {selectedItem.description && (
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">
                  Description
                </span>
                <p className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap text-xs">
                  {selectedItem.description}
                </p>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedItem(null)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ServiceReports;

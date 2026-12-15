import React, { useState, useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Building2,
  IndianRupee,
  Search,
  PieChart as PieIcon,
  BarChart3,
  FileSpreadsheet,
  Menu,
  Download,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart as RechartsBar,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import CustomerTable from '../../components/customers/CustomerTable';
import CustomerProfile from '../../components/customers/CustomerProfile';
import ExportButtons from '../../components/reports/ExportButtons';
import PieChart from '../../components/charts/PieChart';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import PageSkeleton from '../../components/common/PageSkeleton';
import { customerService } from '../../services/customerService';
import { setCustomers } from '../../store/slices/customerSlice';
import { downloadExcel } from '../../utils/helpers';
import { formatCurrency } from '../../utils/formatCurrency';
import { useSidebar } from '../../context/SidebarContext';
import { usePagination } from '../../hooks/usePagination';

const CustomerChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const customerName = payload[0]?.payload?.fullName || payload[0]?.payload?.fullLabel || payload[0]?.payload?.name || label;

  return (
    <div className="rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-700/80 p-3 shadow-xl space-y-2 min-w-[200px]">
      <p className="text-xs font-bold text-slate-200 border-b border-slate-700/60 pb-1.5">
        {customerName}
      </p>
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const val = Number(entry.value) || 0;
          const formattedVal = val < 0
            ? `-₹${Math.abs(val).toLocaleString('en-IN')}`
            : `₹${val.toLocaleString('en-IN')}`;

          return (
            <div key={idx} className="flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="font-semibold text-slate-300">
                  {entry.name}:
                </span>
              </div>
              <span className="font-extrabold text-slate-100 font-mono">
                {formattedVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const CustomerValuationChart = ({ data, height = 290 }) => {
  if (!data || data.length === 0) {
    return (
      <div
        style={{ width: '100%', height }}
        className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl"
      >
        <p>No client accounts recorded yet</p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <RechartsBar
          data={data}
          barGap={6}
          barCategoryGap="22%"
          margin={{ top: 12, right: 12, left: -5, bottom: 0 }}
        >
          <defs>
            <linearGradient id="spend-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#0284c7" stopOpacity={0.95} />
            </linearGradient>
            <linearGradient id="mrr-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#818cf8" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.95} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.12} vertical={false} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={{ stroke: '#94a3b8', opacity: 0.2 }}
            tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
            dy={4}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickFormatter={(val) => {
              if (Math.abs(val) >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
              if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
              if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
              return `₹${val}`;
            }}
            tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
            dx={-4}
          />
          <Tooltip
            cursor={{ fill: 'rgba(99, 102, 241, 0.05)', radius: 8 }}
            content={<CustomerChartTooltip />}
          />
          <Legend
            wrapperStyle={{ fontSize: '11px', paddingTop: '12px', fontWeight: 600 }}
            iconType="circle"
          />
          <Bar
            dataKey="spent"
            name="Lifetime Spend (₹)"
            fill="url(#spend-gradient)"
            barSize={14}
            radius={[6, 6, 2, 2]}
          />
          <Bar
            dataKey="mrr"
            name="Monthly MRR (₹)"
            fill="url(#mrr-gradient)"
            barSize={14}
            radius={[6, 6, 2, 2]}
          />
        </RechartsBar>
      </ResponsiveContainer>
    </div>
  );
};

const EMPTY_CUSTOMERS = [];

export const CustomerReports = () => {
  const { toggleMobileMenu } = useSidebar();
  const dispatch = useDispatch();
  const rawCustomers = useSelector((state) => state.customers?.customers);
  const customers = useMemo(() => (Array.isArray(rawCustomers) ? rawCustomers : EMPTY_CUSTOMERS), [rawCustomers]);

  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlan, setFilterPlan] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  const fetchCustomers = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await customerService.getCustomers();
      dispatch(setCustomers(Array.isArray(data) ? data : []));
    } catch (err) {
      console.error('Failed to load customers for report:', err);
      setLoadError(err.message || 'Failed to load client report data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Aggregated Portfolio Metrics
  const metrics = useMemo(() => {
    const totalAccounts = customers.length;
    const activeAccounts = customers.filter((c) => c && c.status === 'active').length;
    const activeRate = totalAccounts > 0 ? Math.round((activeAccounts / totalAccounts) * 100) : 0;
    const totalMRR = customers.reduce((acc, c) => acc + (Number(c?.mrr) || 0), 0);
    const totalSpend = customers.reduce((acc, c) => acc + (Number(c?.spent) || 0), 0);
    const arpa = totalAccounts > 0 ? Math.round(totalMRR / totalAccounts) : 0;

    return {
      totalAccounts,
      activeAccounts,
      activeRate,
      totalMRR,
      totalSpend,
      arpa,
    };
  }, [customers]);

  // Chart 1: Top Accounts Valuation (Spend & MRR)
  const topAccountsChartData = useMemo(() => {
    if (!customers || !customers.length) return [];
    return [...customers]
      .filter(Boolean)
      .sort((a, b) => (Number(b?.spent) || 0) - (Number(a?.spent) || 0))
      .slice(0, 7)
      .map((c) => ({
        name: c.name && c.name.length > 14 ? `${c.name.slice(0, 14)}...` : (c.name || 'Unnamed Client'),
        fullName: c.name || 'Unnamed Client',
        spent: Number(c.spent) || 0,
        mrr: Number(c.mrr) || 0,
      }));
  }, [customers]);

  // Chart 2: Plan Tier Distribution
  const planDistributionData = useMemo(() => {
    if (!customers || !customers.length) return [];
    const counts = {};
    customers.filter(Boolean).forEach((c) => {
      const plan = c?.plan?.trim() || 'Enterprise Tier';
      counts[plan] = (counts[plan] || 0) + 1;
    });

    const colors = {
      'Enterprise Tier': '#6366f1',
      Professional: '#06b6d4',
      Starter: '#10b981',
      'Custom Enterprise': '#f59e0b',
    };

    return Object.entries(counts).map(([name, value], idx) => ({
      name,
      value,
      color: colors[name] || ['#8b5cf6', '#ec4899', '#f97316'][idx % 3],
    }));
  }, [customers]);

  // Filtered customer list for report table
  const filteredCustomers = useMemo(() => {
    if (!customers || !customers.length) return [];
    return customers.filter((cust) => {
      if (!cust) return false;
      const matchesPlan = filterPlan === 'All' || cust.plan === filterPlan;
      const matchesStatus = filterStatus === 'All' || cust.status === filterStatus;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (cust.name || '').toLowerCase().includes(q) ||
        (cust.contactPerson || '').toLowerCase().includes(q) ||
        (cust.email || '').toLowerCase().includes(q) ||
        (cust.industry || '').toLowerCase().includes(q) ||
        (cust.location || '').toLowerCase().includes(q);

      return matchesPlan && matchesStatus && matchesSearch;
    });
  }, [customers, filterPlan, filterStatus, searchQuery]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(filteredCustomers, 10);

  // Export handler
  const handleExportExcel = () => {
    if (!filteredCustomers.length) return;
    const reportData = filteredCustomers.map((c) => ({
      'Account ID': c.id || '',
      'Account / Company': c.name || '',
      'Primary Contact': c.contactPerson || c.contact_person || '',
      Email: c.email || '',
      Phone: c.phone || '',
      Location: c.location || '',
      'Subscription Plan': c.plan || 'Enterprise Tier',
      'Account Status': c.status || 'active',
      'Monthly Recurring Revenue (₹)': Number(c.mrr || 0),
      'Annualized ARR (₹)': (Number(c.mrr) || 0) * 12,
      'Lifetime Spend (₹)': Number(c.spent || c.revenue || 0),
      Industry: c.industry || '',
      'Client Since': c.joinDate || '',
    }));
    downloadExcel(reportData, 'mpx-client-reports.xlsx', 'Client Revenue Report');
  };

  if (isLoading && customers.length === 0) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* Header & Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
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
                Client Reports
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExportExcel}
            disabled={filteredCustomers.length === 0}
            title="Export Excel"
          >
            Export Excel
          </Button>
          <ExportButtons
            onExportPDF={() => window.print()}
          />
        </div>
      </div>

      {loadError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{loadError}</span>
          </div>
          <Button variant="outline" size="xs" icon={RefreshCw} onClick={fetchCustomers}>
            Retry
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Accounts */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Accounts</span>
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {metrics.totalAccounts}
            </span>
            <Badge variant="success" size="sm">
              {metrics.activeRate}% Active
            </Badge>
          </div>
          <p className="text-[11px] text-slate-400">
            {metrics.activeAccounts} active corporate accounts
          </p>
        </div>

        {/* Monthly Recurring Revenue (MRR) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Monthly Recurring Revenue (MRR)</span>
            <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(metrics.totalMRR)}
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
              / month
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {metrics.totalAccounts > 0 ? `Avg ${formatCurrency(metrics.arpa)} per account` : 'No active recurring revenue'}
          </p>
        </div>

        {/* Total Lifetime Spend */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Lifetime Spend</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(metrics.totalSpend)}
            </span>
            <span className="text-[11px] text-slate-400">Cumulative</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Total revenue realized from accounts
          </p>
        </div>
      </div>

      {/* Analytics Visuals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Accounts Valuation Bar Chart */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                Top Client Valuation Matrix
              </h3>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 font-semibold bg-primary-50 dark:bg-primary-950/40 px-3 py-1 rounded-lg">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Top Accounts</span>
            </div>
          </div>

          <CustomerValuationChart data={topAccountsChartData} height={290} />
        </div>

        {/* Subscription Tier Distribution Donut/Pie Chart */}
        <div className="lg:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
                Subscription Tier Distribution
              </h3>
            </div>
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <PieIcon className="w-3.5 h-3.5" />
            </div>
          </div>

          {planDistributionData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[240px] text-slate-400 dark:text-slate-500 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <p>No subscription plan data recorded yet</p>
            </div>
          ) : (
            <>
              <PieChart
                data={planDistributionData}
                nameKey="name"
                dataKey="value"
                height={240}
                innerRadius={45}
                formatter={(value) => [
                  `${value} ${value === 1 ? 'client' : 'clients'} (${metrics.totalAccounts > 0 ? Math.round((value / metrics.totalAccounts) * 100) : 0}%)`,
                  'Clients',
                ]}
              />

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-xs">
                {planDistributionData.map((item) => {
                  const pct = metrics.totalAccounts > 0 ? Math.round((item.value / metrics.totalAccounts) * 100) : 0;
                  return (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-slate-600 dark:text-slate-300 font-medium">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {item.value} {item.value === 1 ? 'client' : 'clients'} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Filter Toolbar for Table */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by client, contact, email..."
              className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          <div className="sm:w-44">
            <select
              value={filterPlan}
              onChange={(e) => setFilterPlan(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            >
              <option value="All">All Plans</option>
              <option value="Enterprise Tier">Enterprise Tier</option>
              <option value="Professional">Professional</option>
              <option value="Starter">Starter</option>
              <option value="Custom Enterprise">Custom Enterprise</option>
            </select>
          </div>

          <div className="sm:w-36">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            >
              <option value="All">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="on_hold">On Hold</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium self-end sm:self-center">
          Showing {filteredCustomers.length} of {customers.length} accounts
        </div>
      </div>

      {/* Customer Audit Table */}
      {filteredCustomers.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-8">
          <EmptyState
            icon={Building2}
            title="No matching clients"
            description="Adjust your search query or filter parameters to view client revenue records."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery('');
              setFilterPlan('All');
              setFilterStatus('All');
            }}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <CustomerTable
            customers={paginatedData}
            onView={(cust) => setSelectedCustomer(cust)}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={goToPage}
          />
        </div>
      )}

      {/* Customer Detail Profile Modal */}
      <Modal
        isOpen={!!selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        title="Client Intelligence View"
        maxWidth="max-w-2xl"
      >
        <CustomerProfile
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
        />
      </Modal>
    </div>
  );
};

export default CustomerReports;

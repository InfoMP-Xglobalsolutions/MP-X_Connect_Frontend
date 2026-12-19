import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PublicRoute from './PublicRoute';
import Loading from '../components/common/Loading';
import Login from '../pages/auth/Login';

const ProtectedRoute = lazy(() => import('./ProtectedRoute'));

// Public & Auth Pages (Forgot/Reset/Unauthorized stay lazy)
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'));
const Unauthorized = lazy(() => import('../pages/auth/Unauthorized'));

// Dashboard Pages
const Dashboard = lazy(() => import('../pages/dashboard/Dashboard'));
const Analytics = lazy(() => import('../pages/dashboard/Analytics'));
const AIInsights = lazy(() => import('../pages/dashboard/AIInsights'));

// Employee Pages
const Employees = lazy(() => import('../pages/employees/Employees'));
const AdminPanel = lazy(() => import('../pages/employees/AdminPanel'));
const AddEmployee = lazy(() => import('../pages/employees/AddEmployee'));
const EmployeeRequests = lazy(() => import('../pages/employees/EmployeeRequests'));
const EmployeeDetails = lazy(() => import('../pages/employees/EmployeeDetails'));
const Attendance = lazy(() => import('../pages/employees/Attendance'));
const AuditLog = lazy(() => import('../pages/admin/AuditLog'));
const LeaveManagement = lazy(() => import('../pages/employees/LeaveManagement'));
const EmployeePerformance = lazy(() => import('../pages/employees/EmployeePerformance'));
const EmployeeHistory = lazy(() => import('../pages/employees/EmployeeHistory'));

// Customer Pages
const Customers = lazy(() => import('../pages/customers/Customers'));
const AddCustomer = lazy(() => import('../pages/customers/AddCustomer'));
const CustomerDetails = lazy(() => import('../pages/customers/CustomerDetails'));

// Project Pages
const Projects = lazy(() => import('../pages/projects/Projects'));
const CreateProject = lazy(() => import('../pages/projects/CreateProject'));
const ProjectDetails = lazy(() => import('../pages/projects/ProjectDetails'));
const CompletedProjects = lazy(() => import('../pages/projects/CompletedProjects'));
const ProjectBoard = lazy(() => import('../pages/projects/ProjectBoard'));

// Task & Sprint Pages
const SprintPlan = lazy(() => import('../pages/tasks/SprintPlan'));
const AddSprint = lazy(() => import('../pages/tasks/AddSprint'));
const SprintClose = lazy(() => import('../pages/tasks/SprintClose'));
const SprintClosingPage = lazy(() => import('../pages/tasks/SprintClosingPage'));
const Tasks = lazy(() => import('../pages/tasks/Tasks'));
const TaskBoard = lazy(() => import('../pages/tasks/TaskBoard'));
const TaskDetailsPage = lazy(() => import('../pages/tasks/TaskDetails'));

// Finance Pages
const Finance = lazy(() => import('../pages/finance/Finance'));
const Revenue = lazy(() => import('../pages/finance/Revenue'));
const Expenses = lazy(() => import('../pages/finance/Expenses'));
const Transactions = lazy(() => import('../pages/finance/Transactions'));

// Product Pages
const Products = lazy(() => import('../pages/products/Products'));
const AddProduct = lazy(() => import('../pages/products/AddProduct'));
const Inventory = lazy(() => import('../pages/products/Inventory'));

// Service Pages
const Services = lazy(() => import('../pages/services/Services'));
const AddService = lazy(() => import('../pages/services/AddService'));
const ServiceReports = lazy(() => import('../pages/services/ServiceReports'));

// Report Pages
const Reports = lazy(() => import('../pages/reports/Reports'));
const FinancialReports = lazy(() => import('../pages/reports/FinancialReports'));
const EmployeeReports = lazy(() => import('../pages/reports/EmployeeReports'));
const ProjectReports = lazy(() => import('../pages/reports/ProjectReports'));
const CustomerReports = lazy(() => import('../pages/reports/CustomerReports'));
const ProductReports = lazy(() => import('../pages/reports/ProductReports'));

// Operations Pages
const Calendar = lazy(() => import('../pages/calendar/Calendar'));
const Messages = lazy(() => import('../pages/messages/Messages'));
const Notifications = lazy(() => import('../pages/notifications/Notifications'));
const Profile = lazy(() => import('../pages/profile/Profile'));

// Settings Pages
const Settings = lazy(() => import('../pages/settings/Settings'));
const GeneralSettings = lazy(() => import('../pages/settings/GeneralSettings'));
const AppearanceSettings = lazy(() => import('../pages/settings/AppearanceSettings'));
const SecuritySettings = lazy(() => import('../pages/settings/SecuritySettings'));
const NotificationSettings = lazy(() => import('../pages/settings/NotificationSettings'));
const RolesPermissions = lazy(() => import('../pages/settings/RolesPermissions'));
const IntegrationSettings = lazy(() => import('../pages/settings/IntegrationSettings'));
const AboutSettings = lazy(() => import('../pages/settings/AboutSettings'));

// Admin Pages
const BudgetUpdates = lazy(() => import('../pages/admin/BudgetUpdates'));
const LeadEmployeeChanges = lazy(() => import('../pages/admin/LeadEmployeeChanges'));

const RootRedirect = () => {
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
};

export const AppRoutes = () => {
  return (
    <Suspense fallback={<Loading fullScreen message="Connect" />}>
      <Routes>

      {/* =====================================================
          PUBLIC AUTHENTICATION
      ===================================================== */}

      <Route path="/" element={<RootRedirect />} />

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      <Route
        path="/unauthorized"
        element={<Unauthorized />}
      />


      {/* =====================================================
          1. COMMON STAFF ROUTES
          SUPER_ADMIN + ADMIN + MANAGER + HR + TL + EMPLOYEE
      ===================================================== */}

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE', 'VIEWER']} moduleKey="dashboard" />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="attendance" />}>
        <Route path="/employees/attendance" element={<Attendance />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'PROJECT_MANAGER', 'HR', 'TL', 'TEAM_LEAD', 'TEAM LEAD', 'PROJECT_LEAD', 'LEAD', 'EMPLOYEE']} moduleKey="leave" />}>
        <Route path="/employees/leave" element={<LeaveManagement />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="tasks" />}>
        <Route path="/tasks" element={<SprintPlan />} />
        <Route path="/tasks/sprint" element={<SprintPlan />} />
        <Route path="/tasks/sprint/add" element={<AddSprint />} />
        <Route path="/tasks/add-sprint" element={<AddSprint />} />
        <Route path="/tasks/sprint-closing/:sprintKey" element={<SprintClosingPage />} />
        <Route path="/tasks/sprint-closing" element={<SprintClosingPage />} />
        <Route path="/tasks/sprint-close/:sprintName" element={<SprintClosingPage />} />
        <Route path="/tasks/sprint-close" element={<SprintClose />} />
        <Route path="/tasks/closed-sprint" element={<SprintClose />} />
        <Route path="/tasks/closed-sprints" element={<SprintClose />} />
        <Route path="/tasks/timeline" element={<SprintPlan />} />
        <Route path="/tasks/grid" element={<TaskBoard />} />
        <Route path="/tasks/board" element={<TaskBoard />} />
        <Route path="/tasks/kanban" element={<TaskBoard />} />
        <Route path="/tasks/list" element={<Navigate to="/tasks/sprint-close" replace />} />
        <Route path="/tasks/:id" element={<TaskDetailsPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="projects" />}>
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/board" element={<ProjectBoard />} />
        <Route path="/projects/completed" element={<CompletedProjects />} />
        <Route path="/projects/reports" element={<ProjectReports />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="projects" />}>
        <Route path="/projects/:id" element={<ProjectDetails />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="products" />}>
        <Route path="/products" element={<Products />} />
        <Route path="/products/inventory" element={<Inventory />} />
        <Route path="/products/reports" element={<ProductReports />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="services" />}>
        <Route path="/services" element={<Services />} />
        <Route path="/services/reports" element={<ServiceReports />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE', 'VIEWER']} moduleKey="calendar" />}>
        <Route path="/calendar" element={<Calendar />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="messages" noLayout />}>
        <Route path="/messages" element={<Messages />} />
        <Route path="/messages/*" element={<Messages />} />
        <Route path="/chat" element={<Navigate to="/messages" replace />} />
        <Route path="/chat/*" element={<Navigate to="/messages" replace />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE']} moduleKey="notifications" />}>
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'EMPLOYEE', 'VIEWER']} moduleKey="profile" />}>
        <Route path="/profile" element={<Profile />} />
      </Route>


      {/* =====================================================
          2. MANAGER + HR + SUPER ADMIN
      ===================================================== */}

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL', 'TEAM_LEAD', 'TEAM LEAD']} moduleKey="employees" />}>
        <Route path="/employees/add" element={<AddEmployee />} />
        <Route path="/employees/performance" element={<EmployeePerformance />} />
        <Route path="/employees/history" element={<EmployeeHistory />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/employees/:id" element={<EmployeeDetails />} />
        <Route path="/employees/:id/edit" element={<Employees />} />
        <Route path="/employees/edit/:id" element={<Employees />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} moduleKey="employees" superAdminOnly />}>
        <Route path="/employees/admin-panel" element={<AdminPanel />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']} moduleKey="employees" />}>
        <Route path="/employees/requests" element={<EmployeeRequests />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR']} moduleKey="customers" />}>
        <Route path="/customers" element={<Customers />} />
        <Route path="/customers/add" element={<AddCustomer />} />
        <Route path="/customers/reports" element={<CustomerReports />} />
        <Route path="/customers/:id" element={<CustomerDetails />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']} moduleKey="reports" superAdminOnly />}>
        <Route path="/analytics" element={<Analytics />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'HR', 'TL']} moduleKey="reports" />}>
        <Route path="/reports/projects" element={<ProjectReports />} />
        <Route path="/reports/customers" element={<CustomerReports />} />
        <Route path="/reports/products" element={<ProductReports />} />
        <Route path="/reports/services" element={<ServiceReports />} />
      </Route>


      {/* =====================================================
          3. HR + SUPER ADMIN
      ===================================================== */}

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'HR']} moduleKey="finance" />}>
        <Route path="/finance" element={<Finance />} />
        <Route path="/finance/revenue" element={<Revenue />} />
        <Route path="/finance/expenses" element={<Expenses />} />
        <Route path="/finance/transactions" element={<Transactions />} />
        <Route path="/reports/financial" element={<FinancialReports />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'HR', 'MANAGER', 'TL']} moduleKey="reports" />}>
        <Route path="/reports" element={<Reports />} />
        <Route path="/reports/employees" element={<EmployeeReports />} />
      </Route>


      {/* =====================================================
          4. ADMIN & SUPER ADMIN ONLY
      ===================================================== */}

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']} moduleKey="settings" />}>
        <Route path="/admin" element={<Navigate to="/admin/assignment-changes" replace />} />
        <Route path="/admin/assignment-changes" element={<LeadEmployeeChanges />} />
        <Route path="/admin/budget-updates" element={<BudgetUpdates />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']} moduleKey="settings" superAdminOnly />}>
        <Route path="/audit-log" element={<AuditLog />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']} moduleKey="settings" />}>
        <Route path="/ai-insights" element={<AIInsights />} />
        <Route path="/projects/create" element={<CreateProject />} />
        <Route path="/products/add" element={<AddProduct />} />
        <Route path="/services/add" element={<AddService />} />

        <Route path="/settings" element={<Settings />}>
          <Route index element={<Navigate to="/settings/general" replace />} />
          <Route path="general" element={<GeneralSettings />} />
          <Route path="appearance" element={<AppearanceSettings />} />
          <Route path="security" element={<SecuritySettings />} />
          <Route path="notifications" element={<NotificationSettings />} />
          <Route path="roles" element={<RolesPermissions />} />
          <Route path="integrations" element={<IntegrationSettings />} />
          <Route path="about" element={<AboutSettings />} />
          <Route path="*" element={<Navigate to="/settings/general" replace />} />
        </Route>
      </Route>


      {/* =====================================================
          FALLBACK / REDIRECT (NO 404 PAGE)
      ===================================================== */}

      <Route path="/404" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />

      </Routes>
    </Suspense>
  );
};

export default AppRoutes;

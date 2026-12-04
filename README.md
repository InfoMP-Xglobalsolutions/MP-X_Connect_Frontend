# MP-X Dashboard

> **Next-Gen Enterprise Management, Analytics, HR, Finance, and Operations Platform**

Built with **React.js + Vite + Tailwind CSS + Redux Toolkit + React Router + Recharts + Lucide Icons**.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

The application will be running at `http://localhost:3000` or the port shown in your terminal.

### 3. Production Build
```bash
npm run build
npm run preview
```

---

## 🏛️ Project Architecture & File Tree

```
mp-x-dashboard/
│
├── public/
│   ├── logo.svg
│   └── images/
│
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/           # Button, Input, Select, Modal, Badge, Avatar, etc.
│   │   ├── layout/           # Sidebar, Navbar, Footer, MobileMenu, DashboardLayout
│   │   ├── dashboard/        # StatCard, RevenueChart, SalesChart, QuickActions, etc.
│   │   ├── employees/        # EmployeeCard, EmployeeTable, EmployeeForm, etc.
│   │   ├── customers/        # CustomerCard, CustomerTable, CustomerForm, etc.
│   │   ├── projects/         # ProjectCard, ProjectTable, Milestones, Progress
│   │   ├── tasks/            # TaskCard, KanbanBoard, KanbanColumn, TaskTable
│   │   ├── finance/          # FinanceCard, ProfitChart, TransactionTable, ExpenseForm
│   │   ├── products/         # ProductCard, ProductTable, InventoryTable, StockStatus
│   │   ├── reports/          # ReportCard, ReportFilters, ReportChart, ExportButtons
│   │   ├── notifications/    # NotificationItem, NotificationList, NotificationDropdown
│   │   ├── calendar/         # CalendarView, EventCard, EventForm
│   │   ├── messages/         # ChatWindow, ConversationList, MessageBubble, MessageInput
│   │   └── charts/           # LineChart, BarChart, AreaChart, PieChart, DonutChart
│   │
│   ├── pages/
│   │   ├── auth/             # Login, ForgotPassword, ResetPassword, Unauthorized
│   │   ├── dashboard/        # Dashboard, Analytics, AIInsights
│   │   ├── employees/        # Employees, AddEmployee, Details, Attendance, Leave, Performance
│   │   ├── customers/        # Customers, AddCustomer, CustomerDetails
│   │   ├── projects/         # Projects, CreateProject, ProjectDetails
│   │   ├── tasks/            # Tasks, TaskBoard, TaskDetails
│   │   ├── finance/          # Finance, Revenue, Expenses, Transactions
│   │   ├── products/         # Products, AddProduct, Inventory
│   │   ├── reports/          # Reports, Financial, Employees, Projects, Customers
│   │   ├── calendar/         # Calendar
│   │   ├── messages/         # Messages
│   │   ├── notifications/    # Notifications
│   │   ├── profile/          # Profile
│   │   └── settings/         # General, Appearance, Security, Notifications, Roles, Integrations
│   │
│   ├── routes/               # AppRoutes, ProtectedRoute, PublicRoute
│   ├── context/              # ThemeContext, SidebarContext
│   ├── store/                # Redux store & 10 domain slices
│   ├── services/             # Axios API client & 9 service endpoints
│   ├── hooks/                # useAuth, useTheme, useDebounce, usePagination
│   ├── utils/                # Currency, Date, Validators, Helpers, Constants
│   ├── constants/            # Navigation, Roles, Permissions
│   └── styles/               # index.css, variables.css, responsive.css
```

---

## 🎨 Features & Highlights

- **Dynamic Theme Engine**: Smooth dark/light mode toggle with persistent local storage.
- **Enterprise Redux Store**: 10 domain slices (Auth, Dashboard, Employees, Customers, Projects, Tasks, Finance, Products, Notifications, User Preferences) with full CRUD operations.
- **Interactive Kanban & Table Views**: Seamless view toggles, status drag/transitions, multi-filtering, search debouncing, and pagination.
- **Real-Time Data Visualization**: High-performance Recharts with area gradients, line trends, donut slices, and responsive resizing.
- **Micro-Animations & Glassmorphism**: Tailored backdrop blurs, soft glows, and refined card elevations.

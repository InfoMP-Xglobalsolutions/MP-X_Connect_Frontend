import api from './api';
import { generateNextEmployeeId } from '../utils/helpers';

export const normalizeEmployee = (employee) => ({
  id: employee.employee_id || String(employee.id),
  empId: employee.employee_id || String(employee.id),
  numericId: employee.id,
  name: employee.full_name || employee.name || 'Unnamed Employee',
  email: employee.corporate_email || employee.email || '',
  loginEmail: employee.corporate_email || employee.email || '',
  personalEmail: employee.personal_email || employee.personalEmail || '',
  role: employee.job_role || employee.role || 'Team Member',
  jobTitle: employee.job_role || employee.role || 'Team Member',
  department: employee.department || '',
  phone: employee.contact_phone || employee.phone || '',
  location: employee.location || '',
  salary: Number(employee.annual_salary || employee.salary) || 0,
  // CHANGES
  avatar: (employee.avatar && String(employee.avatar).startsWith('data:') && (employee.employee_id || employee.id))
    // CHANGES
    ? `/api/employees/${employee.employee_id || employee.id}/avatar`
    // CHANGES
    : (employee.avatar || null),
  joinDate: employee.join_date || (employee.created_at ? String(employee.created_at).split('T')[0] : ''),
  createdAt: employee.created_at || '',
  attendanceRate: employee.attendance_rate !== undefined ? employee.attendance_rate : 0,
  totalAttendanceDays: employee.total_attendance_days || 0,
  presentDays: employee.present_days || 0,
  performanceScore: employee.performance_score !== undefined ? employee.performance_score : 0,
  kpiScore: employee.kpi_score !== undefined ? employee.kpi_score : 0,
  performanceRating: employee.performance_rating || '',
  allowedModules: employee.allowedModules || employee.allowed_modules || null,
});


// Global in-memory cache and in-flight request deduplication
let employeesCache = null;
let employeesCacheTime = 0;
let employeesInFlight = null;
const employeeDetailCache = new Map();
const EMPLOYEES_CACHE_TTL = 30000; // 30 seconds

export const invalidateEmployeeCache = () => {
  employeesCache = null;
  employeesCacheTime = 0;
  employeesInFlight = null;
  employeeDetailCache.clear();
};

export const employeeService = {
  getPaginatedEmployees: async ({ page = 1, limit = 8, department = '', search = '' } = {}) => {
    try {
      const params = { page, limit };
      if (department && department !== 'All' && department !== 'All Departments') {
        params.department = department;
      }
      if (search && search.trim()) {
        params.search = search.trim();
      }
      const res = await api.get('/api/employees/', { params });
      if (res && res.items) {
        return {
          items: res.items.map(normalizeEmployee),
          total: res.total,
          page: res.page,
          limit: res.limit,
          totalPages: res.totalPages,
        };
      }
      const list = Array.isArray(res) ? res : (res?.data || []);
      return {
        items: list.map(normalizeEmployee),
        total: list.length,
        page: 1,
        limit: list.length,
        totalPages: 1,
      };
    } catch (error) {
      console.error('Failed to fetch paginated employees:', error);
      return { items: [], total: 0, page: 1, limit, totalPages: 1 };
    }
  },
  getEmployees: async () => {
    try {
      const data = await api.get('/api/employees/');
      const list = Array.isArray(data) ? data : (data?.data || []);
      const ADMIN_IDS = ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator'];
      return list
        .filter((emp) => {
          const eid = String(emp.employee_id || emp.id || '').trim().toLowerCase();
          const role = String(emp.job_role || emp.role || '').toUpperCase();
          const email = String(emp.corporate_email || emp.email || '').trim().toLowerCase();
          return !ADMIN_IDS.includes(eid) && !role.includes('SUPER') && email !== 'admin@mpx.com';
        })
        .map(normalizeEmployee);
    } catch (error) {
      console.error('Failed to fetch employees from backend:', error);
      return [];
    }

    // 2. Return in-flight request promise if already fetching to prevent duplicate network calls
    if (!forceRefresh && employeesInFlight) {
      return employeesInFlight;
    }

    // 3. Initiate request with promise deduplication
    employeesInFlight = (async () => {
      try {
        const data = await api.get('/api/employees/');
        const list = Array.isArray(data) ? data : (data?.data || []);
        const normalized = list.map(normalizeEmployee);
        employeesCache = normalized;
        employeesCacheTime = Date.now();

        // Populate detail cache
        normalized.forEach((emp) => {
          if (emp.id) employeeDetailCache.set(String(emp.id).toLowerCase(), emp);
          if (emp.empId) employeeDetailCache.set(String(emp.empId).toLowerCase(), emp);
        });

        return normalized;
      } catch (error) {
        console.error('Failed to fetch employees from backend:', error);
        return employeesCache || [];
      } finally {
        employeesInFlight = null;
      }
    })();

    return employeesInFlight;
  },
  getEmployeeById: async (id, options = {}) => {
    if (!id) return null;
    const cleanId = String(id).trim().toLowerCase();

    // Check detail cache or directory cache first
    if (!options.forceRefresh) {
      if (employeeDetailCache.has(cleanId)) {
        return employeeDetailCache.get(cleanId);
      }
      if (employeesCache && employeesCache.length > 0) {
        const found = employeesCache.find(
          (emp) =>
            String(emp.id || '').toLowerCase() === cleanId ||
            String(emp.empId || '').toLowerCase() === cleanId ||
            String(emp.numericId || '').toLowerCase() === cleanId
        );
        if (found) {
          employeeDetailCache.set(cleanId, found);
          return found;
        }
      }
    }

    try {
      const res = await api.get(`/api/employees/${encodeURIComponent(id)}`);
      const norm = normalizeEmployee(res);
      employeeDetailCache.set(cleanId, norm);
      return norm;
    } catch {
      const employees = await employeeService.getEmployees(options);
      const match = employees.find((emp) => emp.id === id || emp.empId === id || emp.numericId === id) || { id };
      if (match && match.id) employeeDetailCache.set(cleanId, match);
      return match;
    }
  },
  getNextEmployeeId: async () => {
    try {
      const res = await api.get('/api/employees/next-id');
      return res?.next_employee_id || 'MPX-EMP-0101';
    } catch {
      return 'MPX-EMP-0101';
    }
  },
  createEmployee: async (data) => {
    let finalId = data.empId?.trim() || data.employee_id?.trim() || data.id || '';
    if (!finalId || finalId === 'MPX-EMP-0') {
      try {
        const nextRes = await api.get('/api/employees/next-id');
        finalId = nextRes?.next_employee_id || 'MPX-EMP-0101';
      } catch {
        finalId = 'MPX-EMP-0101';
      }
    }
    const payload = {
      employee_id: finalId,
      full_name: data.name?.trim() || data.full_name?.trim() || '',
      corporate_email: (data.email || data.corporate_email || '').trim().toLowerCase(),
      personal_email: (data.personalEmail || data.personal_email || '').trim(),
      job_role: data.role || data.job_role || 'Employee',
      department: data.department || '',
      contact_phone: data.phone || data.contact_phone || '',
      location: data.location || '',
      annual_salary: Number(data.salary || data.annual_salary) || 0,
      employment_status: data.status || data.employment_status || 'Active',
      avatar: data.avatar || '',
    };
    try {
      invalidateEmployeeCache();
      const res = await api.post('/api/employees/', payload);
      const createdObj = res.employee || res;
      return normalizeEmployee({ ...payload, ...createdObj, temporary_password: res.login_credentials?.temporary_password });
    } catch (err) {
      console.error('Create employee API error:', err);
      throw err;
    }
  },
  updateEmployee: async (id, data) => {
    const finalId = data.empId?.trim() || data.employee_id?.trim() || id;
    const payload = {
      employee_id: finalId,
      full_name: data.name?.trim() || data.full_name?.trim() || '',
      corporate_email: (data.email || data.corporate_email || '').trim().toLowerCase(),
      personal_email: (data.personalEmail || data.personal_email || '').trim(),
      job_role: data.role || data.job_role || 'Employee',
      department: data.department || '',
      contact_phone: data.phone || data.contact_phone || '',
      location: data.location || '',
      annual_salary: Number(data.salary || data.annual_salary) || 0,
      employment_status: data.status || data.employment_status || 'Active',
      avatar: data.avatar || '',
    };
    try {
      invalidateEmployeeCache();
      const res = await api.put(`/api/employees/${encodeURIComponent(finalId)}`, payload);
      const updatedObj = res.employee || res;
      return normalizeEmployee({ ...payload, ...updatedObj });
    } catch (err) {
      console.error('Update employee API error:', err);
      throw err;
    }
  },
  deleteEmployee: async (id) => {
    try {
      invalidateEmployeeCache();
      await api.delete(`/api/employees/${encodeURIComponent(id)}`);
      try {
        const targetId = String(id).trim().toLowerCase();
        const saved = JSON.parse(localStorage.getItem('mpx_employee_leaves') || '[]');
        const filtered = saved.filter((l) => {
          const lId = String(l.employeeId || l.employee_id || '').trim().toLowerCase();
          return lId !== targetId;
        });
        localStorage.setItem('mpx_employee_leaves', JSON.stringify(filtered));
      } catch (e) { }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mpx_attendance_updated'));
        window.dispatchEvent(new CustomEvent('mpx_leaves_updated'));
      }
      return { success: true, id };
    } catch (err) {
      console.error('Delete employee API error:', err);
      throw err;
    }
  },
  getLeaves: async () => {
    try {
      const data = await api.get('/api/employees/leave/');
      if (Array.isArray(data)) {
        const apiLeaves = data.map((item) => ({
          id: item.id,
          employeeId: item.employee_id || item.employeeId || '',
          employeeName: item.employee_name || item.employeeName || 'Staff Member',
          employeeEmail: item.employee_email || item.employeeEmail || '',
          type: item.leave_type || item.type || 'Annual Leave',
          startDate: item.start_date ? String(item.start_date).slice(0, 10) : (item.startDate ? String(item.startDate).slice(0, 10) : ''),
          endDate: item.end_date ? String(item.end_date).slice(0, 10) : (item.endDate ? String(item.endDate).slice(0, 10) : ''),
          days: item.duration || item.days || 1,
          reason: item.reason || '',
          status: (item.status || 'Pending').toLowerCase(),
        }));
        try {
          localStorage.setItem('mpx_employee_leaves', JSON.stringify(apiLeaves));
        } catch (e) { }
        return apiLeaves;
      }
    } catch (err) {
      console.warn('getLeaves API error, using local storage fallback:', err.message);
    }

    try {
      const savedLocal = localStorage.getItem('mpx_employee_leaves');
      if (savedLocal) {
        const parsed = JSON.parse(savedLocal);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) { }

    return [];
  },
};

export default employeeService;

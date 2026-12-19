import { createSlice } from '@reduxjs/toolkit';


// =====================================================
// PASSWORD GENERATOR
// =====================================================

const generateSecurePassword = () => {

    const characters =
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ' +
        'abcdefghijklmnopqrstuvwxyz' +
        '0123456789' +
        '!@#$%';

    let password = '';

    for (let i = 0; i < 12; i++) {

        password += characters.charAt(
            Math.floor(Math.random() * characters.length)
        );

    }

    return password;
};

export { generateSecurePassword };

// =====================================================
// INITIAL STATE
// =====================================================

const initialState = {
    employees: [],
    attendance: [],
    leaves: [],
    selectedEmployee: null,

    filterDepartment: 'All',
    filterRole: 'All',
    filterPosition: 'All',
    searchQuery: '',

    loading: false,
    error: null,
};


// =====================================================
// EMPLOYEE SLICE
// =====================================================

const employeeSlice = createSlice({

    name: 'employees',

    initialState,

    reducers: {

        // =================================================
        // EMPLOYEES
        // =================================================

        setEmployees: (state, action) => {
            const ADMIN_IDS = ['admin', 'admin_01', 'super_admin', 'superadmin', '0', 'administrator', 'super administrator'];
            const list = Array.isArray(action.payload) ? action.payload : [];
            state.employees = list.filter((emp) => {
                const eid = String(emp.id || emp.empId || emp.employee_id || '').trim().toLowerCase();
                const role = String(emp.role || emp.job_role || emp.jobTitle || '').toUpperCase();
                const email = String(emp.email || emp.corporate_email || '').trim().toLowerCase();
                return !ADMIN_IDS.includes(eid) && !role.includes('SUPER') && email !== 'admin@mpx.com';
            });
            state.loading = false;
            state.error = null;

        },


        setLoading: (state, action) => {

            state.loading = action.payload;

        },


        setError: (state, action) => {

            state.error = action.payload;
            state.loading = false;

        },


        addEmployee: (state, action) => {

            state.employees.unshift(action.payload);

        },


        updateEmployee: (state, action) => {

            const updatedEmployee = action.payload;

            const index = state.employees.findIndex(
                employee =>
                    employee.id === updatedEmployee.id ||
                    employee.empId === updatedEmployee.id ||
                    employee.employee_id === updatedEmployee.id
            );

            if (index !== -1) {

                state.employees[index] = {
                    ...state.employees[index],
                    ...updatedEmployee,
                };

            }

        },


        deleteEmployee: (state, action) => {

            const employeeId = String(action.payload || '').trim().toLowerCase();

            state.employees = state.employees.filter(
                employee => {
                    const eId = String(employee.id || employee.empId || employee.employee_id || '').trim().toLowerCase();
                    return eId !== employeeId;
                }
            );

            state.attendance = state.attendance.filter(
                record => {
                    const rId = String(record.employeeId || record.employee_id || '').trim().toLowerCase();
                    return rId !== employeeId;
                }
            );

            state.leaves = state.leaves.filter(
                leave => {
                    const lId = String(leave.employeeId || leave.employee_id || '').trim().toLowerCase();
                    return lId !== employeeId;
                }
            );

        },


        setSelectedEmployee: (state, action) => {

            state.selectedEmployee = action.payload;

        },


        setFilterDepartment: (state, action) => {

            state.filterDepartment = action.payload;

        },

        setFilterRole: (state, action) => {
            state.filterRole = action.payload;
        },

        setFilterPosition: (state, action) => {
            state.filterPosition = action.payload;
        },


        setSearchQuery: (state, action) => {

            state.searchQuery = action.payload;

        },


        // =================================================
        // PASSWORD
        // =================================================

        resetEmployeePassword: (state, action) => {

            const {
                id,
                newPassword
            } = action.payload;

            const index = state.employees.findIndex(
                employee =>
                    employee.id === id ||
                    employee.empId === id ||
                    employee.employee_id === id
            );

            if (index !== -1) {

                state.employees[index].password =
                    newPassword;
                state.employees[index].passwordChanged = false;

            }

        },


        // =================================================
        // EMPLOYEE PERMISSIONS
        // =================================================

        updateEmployeePermissions: (state, action) => {

            const {
                id,
                allowedModules,
                role
            } = action.payload;

            const index = state.employees.findIndex(
                employee =>
                    employee.id === id ||
                    employee.empId === id ||
                    employee.employee_id === id
            );

            if (index !== -1) {

                if (allowedModules) {

                    state.employees[index].allowedModules =
                        allowedModules;

                }

                if (role) {

                    state.employees[index].role =
                        role;

                }

            }

        },


        // =================================================
        // LEAVE
        // =================================================

        setLeaves: (state, action) => {

            state.leaves = action.payload;

        },


        addLeaveRequest: (state, action) => {

            state.leaves.unshift(action.payload);

        },


        updateLeaveStatus: (state, action) => {

            const {
                id,
                status,
                rejectionReason
            } = action.payload;

            const index = state.leaves.findIndex(
                leave => leave.id === id
            );

            if (index !== -1) {

                state.leaves[index] = {
                    ...state.leaves[index],
                    status: status,
                    rejectionReason: rejectionReason !== undefined ? rejectionReason : state.leaves[index].rejectionReason,
                };

            }

        },


        deleteLeave: (state, action) => {

            state.leaves = state.leaves.filter(
                leave => leave.id !== action.payload
            );

        },


        // =================================================
        // ATTENDANCE
        // =================================================

        setAttendance: (state, action) => {

            state.attendance = action.payload;

        },


        addAttendance: (state, action) => {

            state.attendance.unshift(
                action.payload
            );

        },


        updateAttendance: (state, action) => {

            const updatedAttendance =
                action.payload;

            const index =
                state.attendance.findIndex(
                    attendance =>
                        attendance.id ===
                        updatedAttendance.id
                );

            if (index !== -1) {

                state.attendance[index] = {
                    ...state.attendance[index],
                    ...updatedAttendance,
                };

            }

        },


        // =================================================
        // DASHBOARD ATTENDANCE
        // Existing Dashboard.jsx expects this
        // =================================================

        markAttendance: (state, action) => {

            const attendanceData =
                action.payload;

            const index =
                state.attendance.findIndex(
                    attendance =>
                        attendance.id ===
                        attendanceData.id
                );

            if (index !== -1) {

                state.attendance[index] = {
                    ...state.attendance[index],
                    ...attendanceData,
                };

            } else {

                state.attendance.unshift(
                    attendanceData
                );

            }

        },

    },

});


// =====================================================
// EXPORT ACTIONS
// =====================================================

export const {

    // Employee
    setEmployees,
    setLoading,
    setError,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    setSelectedEmployee,
    setFilterDepartment,
    setFilterRole,
    setFilterPosition,
    setSearchQuery,

    // Password
    resetEmployeePassword,

    // Permissions
    updateEmployeePermissions,

    // Leave
    setLeaves,
    addLeaveRequest,
    updateLeaveStatus,
    deleteLeave,

    // Attendance
    setAttendance,
    addAttendance,
    updateAttendance,
    markAttendance,

} = employeeSlice.actions;


// =====================================================
// EXPORT REDUCER
// =====================================================

export default employeeSlice.reducer;

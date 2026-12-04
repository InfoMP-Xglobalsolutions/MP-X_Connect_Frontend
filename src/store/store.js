import { combineReducers, configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';

const staticReducers = {
  auth: authReducer,
};

const asyncReducers = {};
let domainReducersPromise = null;

function createRootReducer() {
  return combineReducers({
    ...staticReducers,
    ...asyncReducers,
  });
}

export const store = configureStore({
  reducer: createRootReducer(),
  devTools: import.meta.env.DEV,
});

/**
 * Dynamically load and register all authenticated domain slices on first
 * transition into protected routes, keeping initial /login evaluation minimal.
 */
export function ensureDomainReducers() {
  if (!domainReducersPromise) {
    domainReducersPromise = Promise.all([
      import('./slices/dashboardSlice'),
      import('./slices/employeeSlice'),
      import('./slices/customerSlice'),
      import('./slices/projectSlice'),
      import('./slices/taskSlice'),
      import('./slices/sprintSlice'),
      import('./slices/financeSlice'),
      import('./slices/productSlice'),
      import('./slices/serviceSlice'),
      import('./slices/notificationSlice'),
      import('./slices/userSlice'),
      import('./slices/messageSlice'),
    ]).then(([
      dashboard,
      employees,
      customers,
      projects,
      tasks,
      sprint,
      finance,
      products,
      services,
      notifications,
      user,
      messages,
    ]) => {
      Object.assign(asyncReducers, {
        dashboard: dashboard.default,
        employees: employees.default,
        customers: customers.default,
        projects: projects.default,
        tasks: tasks.default,
        sprint: sprint.default,
        finance: finance.default,
        products: products.default,
        services: services.default,
        notifications: notifications.default,
        user: user.default,
        messages: messages.default,
      });
      store.replaceReducer(createRootReducer());
    });
  }
  return domainReducersPromise;
}

export default store;

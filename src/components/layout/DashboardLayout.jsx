import React, { useEffect, useState, lazy, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import MobileMenu from './MobileMenu';
import { realtimeMessageService } from '../../services/realtimeMessageService';
import ErrorBoundary from '../common/ErrorBoundary';
import { useSidebar } from '../../context/SidebarContext';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { DASHBOARD_WINDOW_NAME, NAV_BROADCAST_CHANNEL } from '../../utils/navigation';

const GlobalAddEmployeeModal = lazy(() => import('../employees/GlobalAddEmployeeModal'));
const RequiredPasswordModal = lazy(() => import('../common/RequiredPasswordModal'));

export const DashboardLayout = ({ children }) => {
  const { user } = useAuth();
  const { collapsed, activeSubmenu, hasSubmenu, isAddEmployeeModalOpen } = useSidebar();
  const [hasOpenedAddEmployee, setHasOpenedAddEmployee] = useState(false);

  useEffect(() => {
    if (isAddEmployeeModalOpen) {
      setHasOpenedAddEmployee(true);
    }
  }, [isAddEmployeeModalOpen]);
  const location = useLocation();
  const isMessagesPage = location.pathname.startsWith('/messages');
  const shouldHideNavbar = isMessagesPage;

  useEffect(() => {
    if (user) {
      const currentUserId = user.employee_id || user.empId || user.id || user.username || user.email;
      if (currentUserId) {
        realtimeMessageService.connect(currentUserId);
      }
    }
  }, [user]);

  useEffect(() => {
    if (!isMessagesPage) {
      try {
        window.name = DASHBOARD_WINDOW_NAME;
      } catch (err) {
        // Ignore
      }

      let channel = null;
      try {
        if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
          channel = new BroadcastChannel(NAV_BROADCAST_CHANNEL);
          channel.onmessage = (event) => {
            if (event?.data?.type === 'ACTIVATE_DASHBOARD') {
              window.focus();
            }
          };
        }
      } catch (err) {
        // Ignore
      }

      return () => {
        if (channel) {
          try {
            channel.close();
          } catch (err) {
            // Ignore
          }
        }
      };
    }
  }, [isMessagesPage]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-primary-500 selection:text-white transition-colors duration-200">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Drawer Menu */}
      <MobileMenu />

      {/* Global Add Employee Modal */}
      {hasOpenedAddEmployee && (
        <Suspense fallback={null}>
          <GlobalAddEmployeeModal />
        </Suspense>
      )}

      {/* Mandatory First-Time Password Reset Modal */}
      {Boolean(user?.must_change_password) && (
        <Suspense fallback={null}>
          <RequiredPasswordModal isOpen={true} />
        </Suspense>
      )}

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 max-w-full transition-[margin,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
          hasSubmenu ? 'lg:ml-[278px]' : 'lg:ml-[68px]',
          !shouldHideNavbar && (hasSubmenu ? 'pt-16 bg-[#433C68]' : 'pt-16 bg-[#2E2657]')
        )}
      >
        {/* Top Sticky Navbar - Hidden on full-screen /messages page */}
        {!shouldHideNavbar && <Navbar />}

        {/* Page Main Content Container */}
        <main
          className={cn(
            'w-full max-w-full mx-auto bg-white dark:bg-slate-950 min-w-0',
            !shouldHideNavbar && 'lg:rounded-tl-[20px]',
            isMessagesPage
              ? 'p-0 flex flex-col flex-1 h-screen supports-[height:100dvh]:h-[100dvh] overflow-hidden'
              : 'flex-1 p-3 sm:p-5 lg:p-6 flex flex-col min-w-0'
          )}
        >
          <div key={location.pathname} className="animate-page-enter flex-1 flex flex-col min-w-0">
            <ErrorBoundary resetKey={location.pathname}>
              {children || <Outlet />}
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;

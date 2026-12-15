import React, { lazy, Suspense } from 'react';
import { SidebarProvider } from '../context/SidebarContext';
import { PermissionProvider } from '../context/PermissionContext';
import { DownloadFeedbackProvider } from '../context/DownloadFeedbackContext';

const NotificationToast = lazy(() => import('../components/notifications/NotificationToast'));

/**
 * Authenticated-only context shell and live notifications overlay.
 * Loaded lazily alongside domain Redux slices after login.
 */
export default function AuthenticatedProviders({ children }) {
  return (
    <PermissionProvider>
      <SidebarProvider>
        <DownloadFeedbackProvider>
          {children}
          <Suspense fallback={null}>
            <NotificationToast />
          </Suspense>
        </DownloadFeedbackProvider>
      </SidebarProvider>
    </PermissionProvider>
  );
}

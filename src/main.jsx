import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/common/ErrorBoundary';
import './styles/index.css';
import { reportClientError } from './utils/errorReporter';

window.addEventListener('error', (event) => {
  reportClientError({
    message: event.message || event.error?.message || 'Uncaught browser error',
    stack: event.error?.stack,
    source: 'Browser Error',
  });
}, true);

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  reportClientError({
    message: reason?.message || String(reason || 'Unhandled promise rejection'),
    stack: reason?.stack,
    source: 'Promise Error',
  });
});

// Handle stale Vite chunk loads upon new production deployments
window.addEventListener('vite:preloadError', (event) => {
  console.warn('New production asset version detected. Reloading page...', event);
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Spin } from 'antd';

import { TOKEN_STORAGE_KEY } from './api/axiosInstance';
import { useUIStore } from './store/useUIStore';
import ErrorBoundary from './components/common/ErrorBoundary';
import PageLoader from './components/common/PageLoader';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));

export default function App() {
  const [authed, setAuthed] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const globalLoading = useUIStore((s) => s.globalLoading);

  useEffect(() => {
    const handler = () => setAuthed(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
    window.addEventListener('spa-auth-success', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('spa-auth-success', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      <Suspense
        fallback={
          <div style={{ padding: 24 }}>
            <PageLoader />
          </div>
        }
      >
        {!authed ? (
          <LoginPage />
        ) : (
          <ErrorBoundary>
            <CalendarPage />
          </ErrorBoundary>
        )}
      </Suspense>
      {globalLoading ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(255,255,255,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <Spin />
        </div>
      ) : null}
    </div>
  );
}

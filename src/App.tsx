// 📁 src/App.tsx

import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './lib/auth';
import { ThemeProvider } from './lib/theme';
import { I18nProvider } from './lib/i18n';
import { Landing } from './pages/Landing';
import { Portal } from './pages/Portal';
import { ensureSchema } from './lib/db-init';
import { supabase } from './lib/supabase';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const SCHEMA_INIT_KEY = 'sd_schema_initialized_v2';

function SchemaInitializer({ children }: { children: React.ReactNode }) {
  const initialized = useRef(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const alreadyDone = localStorage.getItem(SCHEMA_INIT_KEY) === 'true';
    if (alreadyDone) { setReady(true); return; }

    ensureSchema(supabase).then((result) => {
      if (result.success) {
        localStorage.setItem(SCHEMA_INIT_KEY, 'true');
        setReady(true);
      } else {
        console.warn('[schema] Non-critical init error:', result.error);
        // Still proceed — tables might already exist
        setReady(true);
      }
    }).catch((err) => {
      console.warn('[schema] Init failed, proceeding anyway:', err);
      setReady(true);
    });
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-theme-base flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-theme-secondary text-sm">Initializing...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function AuthGuard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/', { replace: true });
    }
  }, [user, loading, navigate]);

  return null;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/portal" element={<Portal />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <AuthProvider>
              <SchemaInitializer>
                <AppRoutes />
              </SchemaInitializer>
            </AuthProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

export default App;

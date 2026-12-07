import { useEffect, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { Loader2, ShieldCheck } from 'lucide-react';
import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/auth';
import { AppShell } from '@/components/layout/AppShell';
import { Logo } from '@/components/layout/Logo';
import { DashboardPage } from '@/pages/DashboardPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { ShipmentsPage } from '@/pages/ShipmentsPage';
import { SitesPage } from '@/pages/SitesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { NordFreightPage } from '@/pages/NordFreightPage';

function BootSplash() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#edf4fd] px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,#ffffff_0%,#eef7ff_40%,#e3effa_75%,#d9e9f5_100%)]" />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" />
      <div className="pointer-events-none absolute -left-20 top-1/3 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-1/4 h-64 w-64 rounded-full bg-brand-200/30 blur-3xl" />

      <div className="relative flex flex-col items-center text-center">
        <div className="pointer-events-none">
          <Logo />
        </div>
        <div className="mt-8 flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3 py-1.5 text-[10px] font-semibold text-ink-500 shadow-sm backdrop-blur">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" />
          Restoring secure session…
        </div>
        <div className="mt-3 h-1 w-52 overflow-hidden rounded-full bg-white/80 shadow-inner">
          <div className="h-full w-1/2 animate-pulse-soft rounded-full bg-gradient-to-r from-brand-400 to-brand-600" />
        </div>
        <p className="mt-6 flex items-center gap-1.5 text-[8.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
          <ShieldCheck className="h-3 w-3" />
          JWT protected operations console
        </p>
      </div>
    </div>
  );
}

function AuthBootstrap({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const isLanding = useLocation().pathname === '/';

  useEffect(() => {
    if (!isLanding && status === 'idle') void bootstrap();
  }, [isLanding, status, bootstrap]);

  useEffect(() => {
    const handleExpired = () => {
      const state = useAuthStore.getState();
      if (state.status !== 'authenticated') return;
      state.sessionExpired();
      toast.error('Session expired', {
        description: 'Please sign in again to continue where you left off.',
      });
    };

    window.addEventListener('waretrack:session-expired', handleExpired);
    return () => window.removeEventListener('waretrack:session-expired', handleExpired);
  }, []);

  if (!isLanding && (status === 'idle' || status === 'loading')) return <BootSplash />;
  return <>{children}</>;
}

function ProtectedRoute() {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const location = useLocation();

  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

function PublicOnlyRoute() {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/app';

  if (status === 'authenticated' && user) {
    return <Navigate to={from} replace />;
  }

  return <Outlet />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<NordFreightPage />} />
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="shipments" element={<ShipmentsPage />} />
          <Route path="sites" element={<SitesPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="/inventory" element={<Navigate to="/app/inventory" replace />} />
      <Route path="/shipments" element={<Navigate to="/app/shipments" replace />} />
      <Route path="/sites" element={<Navigate to="/app/sites" replace />} />
      <Route path="/settings" element={<Navigate to="/app/settings" replace />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthBootstrap>
          <AppRoutes />
        </AuthBootstrap>
        <Toaster
          position="top-center"
          richColors
          closeButton
          theme="light"
          offset={72}
          mobileOffset={{ top: 72 }}
          toastOptions={{
            style: { fontSize: '12px' },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

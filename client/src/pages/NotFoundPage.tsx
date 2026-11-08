import { Link } from 'react-router-dom';
import { ArrowRight, Boxes, LayoutDashboard, PackageCheck, Warehouse } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { WarehouseIllustration } from '@/components/illustrations/WarehouseIllustration';
import { useAuthStore } from '@/stores/auth';

export function NotFoundPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#edf4fd]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,#ffffff_0%,#edf6ff_38%,#e1eef9_72%,#d9e9f5_100%)]" />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-brand-200/35 blur-3xl" />
      <span className="pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 select-none text-[180px] font-bold leading-none tracking-[-0.08em] text-white/50 sm:text-[240px]">
        404
      </span>

      <header className="relative z-10 mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Logo />
        {user ? (
          <div className="flex items-center gap-2 rounded-xl border border-white/80 bg-white/75 px-2 py-1.5 shadow-sm backdrop-blur">
            <Avatar name={user.name} color={user.avatarColor} size="sm" />
            <div className="hidden min-w-0 leading-tight sm:block">
              <p className="max-w-[140px] truncate text-[10.5px] font-semibold text-ink-800">
                {user.name}
              </p>
              <p className="max-w-[140px] truncate text-[8.5px] font-medium text-ink-400">
                {user.title}
              </p>
            </div>
          </div>
        ) : (
          <span className="rounded-full border border-white/80 bg-white/70 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400 backdrop-blur">
            Warehouse operations
          </span>
        )}
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-[1120px] flex-col items-center justify-center gap-7 px-4 pb-12 pt-4 sm:px-6 lg:flex-row lg:gap-14">
        <div className="relative order-2 w-full max-w-[390px] shrink-0 lg:order-1 lg:max-w-[480px]">
          <WarehouseIllustration className="h-auto w-full drop-shadow-sm" />
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/90 bg-white/85 px-3 py-1.5 text-[9px] font-semibold text-ink-500 shadow-panel backdrop-blur-xl">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-amber-400" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
            </span>
            Yard location unavailable
          </div>
        </div>

        <div className="order-1 max-w-lg text-center lg:order-2 lg:text-left">
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-brand-600">
            404 · Location not found
          </p>
          <h1 className="mt-2 text-[32px] font-semibold leading-[1.08] tracking-[-0.045em] text-ink-900 sm:text-[40px]">
            This aisle isn’t on the floor plan.
          </h1>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ink-500">
            The page you followed may have moved, been archived, or never existed. Let’s get you
            back to the warehouse floor.
          </p>

          <div className="mt-6 flex flex-col items-center gap-2 sm:flex-row lg:justify-start">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link to={user ? '/' : '/login'}>
                <LayoutDashboard className="h-4 w-4" />
                {user ? 'Back to operations' : 'Sign in to WareTrack'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
              <Link to={user ? '/sites' : '/register'}>
                <Warehouse className="h-4 w-4" />
                {user ? 'Browse sites' : 'Create an account'}
              </Link>
            </Button>
          </div>

          {user ? (
            <div className="mt-7 border-t border-ink-200/70 pt-4">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.15em] text-ink-400">
                Jump back in
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5 lg:justify-start">
                {[
                  { to: '/inventory', label: 'Inventory', icon: Boxes },
                  { to: '/shipments', label: 'Shipments', icon: PackageCheck },
                  { to: '/settings', label: 'Settings', icon: LayoutDashboard },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink-200/80 bg-white/75 px-2.5 py-1.5 text-[9.5px] font-semibold text-ink-500 shadow-sm backdrop-blur transition-colors hover:border-brand-200 hover:text-brand-700"
                  >
                    <item.icon className="h-3 w-3" />
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/60 px-4 py-3 text-center text-[8.5px] font-medium text-ink-400">
        © {new Date().getFullYear()} WareTrack · Warehouse operations in three dimensions
      </footer>
    </div>
  );
}

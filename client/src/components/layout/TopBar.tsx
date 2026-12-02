import { useLocation, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  Boxes,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Search,
  Settings,
  Warehouse,
} from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from './Logo';
import { SiteSwitcher } from './SiteSwitcher';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';
import { useClock } from '@/hooks/useClock';
import { useUiStore } from '@/stores/ui';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const NAV = [
  { to: '/', label: 'Operations', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/shipments', label: 'Shipments', icon: PackageCheck },
  { to: '/sites', label: 'Sites', icon: Warehouse },
];

export function TopBar() {
  const now = useClock();
  const setCommandOpen = useUiStore((state) => state.setCommandOpen);
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <header className="relative z-40 h-16 shrink-0 border-b border-white/80 bg-white/80 text-ink-900 backdrop-blur-2xl">
      <div className="mx-auto flex h-full max-w-[1920px] items-center gap-2 px-3 sm:px-4 lg:px-5">
        <Logo compactOnMobile />

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="group ml-3 hidden h-10 w-[260px] items-center gap-2.5 rounded-xl border border-ink-200/80 bg-white/90 px-3.5 text-left shadow-sm transition-colors hover:border-brand-300 hover:bg-white md:flex lg:w-[340px] xl:w-[440px]"
        >
          <Search className="h-4 w-4 shrink-0 text-ink-400 transition-colors group-hover:text-brand-600" />
          <span className="flex-1 truncate text-[12px] text-ink-400">
            Search sites, trucks, forklifts, pallets, shipments…
          </span>
          <kbd className="hidden rounded-md border border-ink-200 bg-ink-50 px-1.5 py-0.5 text-[10px] font-semibold text-ink-400 lg:block">
            /
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200 bg-white/90 text-ink-500 shadow-sm transition-colors hover:text-ink-900 md:hidden"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>

          <SiteSwitcher />

          <div className="hidden items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3 py-1.5 lg:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-emerald-400" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-[11px] font-semibold text-emerald-700">Live</span>
            <span className="tabular text-[11px] font-semibold text-emerald-600/85">
              {format(now, 'HH:mm')}
            </span>
          </div>

          <NotificationBell />
          <UserMenu />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200/80 bg-white/90 text-ink-600 shadow-sm transition-colors hover:border-ink-300 hover:bg-white hover:text-ink-900"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[230px]">
              <DropdownMenuLabel>Navigation</DropdownMenuLabel>
              {NAV.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <DropdownMenuItem
                    key={item.to}
                    onSelect={() => navigate(item.to)}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 py-2',
                      active && 'bg-brand-50/80 font-semibold text-brand-700'
                    )}
                  >
                    <Icon className={cn('h-4 w-4', active ? 'text-brand-600' : 'text-ink-400')} />
                    <span className="text-[13px] font-medium">{item.label}</span>
                  </DropdownMenuItem>
                );
              })}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => navigate('/settings')}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 py-2',
                  location.pathname === '/settings' && 'bg-brand-50/80 font-semibold text-brand-700'
                )}
              >
                <Settings className="h-4 w-4 text-ink-400" />
                <span className="text-[13px] font-medium">Settings</span>
              </DropdownMenuItem>
              {user ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={async () => {
                      await logout();
                      navigate('/login');
                      toast.success('Signed out');
                    }}
                    className="flex cursor-pointer items-center gap-2.5 py-2 text-rose-600 data-[highlighted]:bg-rose-50 data-[highlighted]:text-rose-700"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="text-[13px] font-medium">Sign out</span>
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

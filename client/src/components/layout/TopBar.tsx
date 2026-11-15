import { useNavigate } from 'react-router-dom';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const NAV = [
  { to: '/', label: 'Operations', icon: LayoutDashboard, end: true },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/shipments', label: 'Shipments', icon: PackageCheck },
  { to: '/sites', label: 'Sites', icon: Warehouse },
];

export function TopBar() {
  const now = useClock();
  const setCommandOpen = useUiStore((state) => state.setCommandOpen);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <header className="relative z-40 h-16 shrink-0 border-b border-ink-100 bg-white">
      <div className="mx-auto flex h-full max-w-[1920px] items-center gap-2 px-4 sm:px-5 lg:px-6">
        <Logo compactOnMobile />

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="group ml-4 hidden h-10 w-[300px] items-center gap-2.5 rounded-xl border border-ink-200/80 bg-white px-3.5 text-left transition-colors hover:border-ink-300 md:flex xl:w-[420px]"
        >
          <Search className="h-4 w-4 shrink-0 text-ink-400" />
          <span className="flex-1 truncate text-[12px] text-ink-400">
            Search sites, trucks, forklifts, pallets, shipments…
          </span>
          <kbd className="hidden rounded-md border border-ink-200 bg-ink-50 px-1.5 py-0.5 text-[10px] font-semibold text-ink-400 lg:block">
            /
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-500 transition-colors hover:text-ink-800 md:hidden"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>

          <SiteSwitcher />

          <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 xl:flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-emerald-400" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            <span className="text-[11px] font-semibold text-emerald-600">Live</span>
            <span className="tabular text-[11px] font-medium text-emerald-600/80">
              {format(now, 'HH:mm')}
            </span>
          </div>

          <NotificationBell />
          <UserMenu />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-500 transition-colors hover:text-ink-800"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[230px]">
              <DropdownMenuLabel>Navigation</DropdownMenuLabel>
              {NAV.map((item) => (
                <DropdownMenuItem key={item.to} onSelect={() => navigate(item.to)}>
                  <item.icon className="h-3.5 w-3.5" />
                  {item.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => navigate('/settings')}>
                <Settings className="h-3.5 w-3.5" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-rose-600 data-[highlighted]:bg-rose-50"
                onSelect={async () => {
                  await logout();
                  navigate('/login');
                  toast.success('Signed out');
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
                {user ? <span className="ml-auto text-[9px] text-ink-300">{user.role}</span> : null}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

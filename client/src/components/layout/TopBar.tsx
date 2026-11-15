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
    <header className="relative z-40 h-16 shrink-0 border-b border-zinc-800 bg-[#090e1a]/95 text-zinc-100 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1920px] items-center gap-2 px-4 sm:px-5 lg:px-6">
        <Logo compactOnMobile />

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="group ml-4 hidden h-10 w-[300px] items-center gap-2.5 rounded-xl border border-zinc-800 bg-[#0f172a] px-3.5 text-left transition-colors hover:border-amber-500/50 md:flex xl:w-[420px]"
        >
          <Search className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-amber-400" />
          <span className="flex-1 truncate text-[12px] text-zinc-400">
            Search sites, trucks, forklifts, pallets, shipments…
          </span>
          <kbd className="hidden rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-400 lg:block">
            /
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-[#0f172a] text-zinc-400 transition-colors hover:text-white md:hidden"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>

          <SiteSwitcher />

          <div className="hidden items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 xl:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Live Yard</span>
            <span className="font-mono text-[11px] font-bold text-amber-300">
              {format(now, 'HH:mm:ss')}
            </span>
          </div>

          <NotificationBell />
          <UserMenu />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-[#0f172a] text-zinc-400 transition-colors hover:text-white"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[230px] border border-zinc-800 bg-[#0b1120] text-zinc-100">
              <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-wider text-amber-500">
                Navigation
              </DropdownMenuLabel>
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuItem
                    key={item.to}
                    onSelect={() => navigate(item.to)}
                    className="flex items-center gap-2.5 py-2 cursor-pointer hover:bg-zinc-900"
                  >
                    <Icon className="h-4 w-4 text-amber-500" />
                    <span className="text-[13px] font-medium">{item.label}</span>
                  </DropdownMenuItem>
                );
              })}
              <DropdownMenuSeparator className="bg-zinc-800" />
              <DropdownMenuItem
                onSelect={() => navigate('/settings')}
                className="flex items-center gap-2.5 py-2 cursor-pointer hover:bg-zinc-900"
              >
                <Settings className="h-4 w-4 text-zinc-400" />
                <span className="text-[13px] font-medium">Settings</span>
              </DropdownMenuItem>
              {user ? (
                <>
                  <DropdownMenuSeparator className="bg-zinc-800" />
                  <DropdownMenuItem
                    onSelect={() => {
                      logout();
                      toast.success('Signed out');
                    }}
                    className="flex items-center gap-2.5 py-2 text-rose-400 cursor-pointer hover:bg-zinc-900"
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

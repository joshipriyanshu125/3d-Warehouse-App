import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ChevronDown, LogOut, Settings, ShieldCheck, UserRound } from 'lucide-react';
import { useAuthStore } from '@/stores/auth';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const ROLE_LABEL = {
  admin: 'Administrator',
  manager: 'Manager',
  operator: 'Operator',
};

export function UserMenu() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-10 items-center gap-2 rounded-xl border border-transparent px-1.5 text-left transition-colors hover:border-ink-200 hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          aria-label="Open account menu"
        >
          <Avatar name={user.name} color={user.avatarColor} size="md" />
          <span className="hidden min-w-0 flex-col leading-tight lg:flex">
            <span className="max-w-[120px] truncate text-[12px] font-semibold text-ink-900">{user.name}</span>
            <span className="max-w-[120px] truncate text-[9.5px] font-medium text-ink-400">{user.title}</span>
          </span>
          <ChevronDown className="hidden h-3.5 w-3.5 text-ink-400 lg:block" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[230px]">
        <DropdownMenuLabel>Signed in as</DropdownMenuLabel>
        <div className="flex items-center gap-3 px-2.5 pb-2.5 pt-1">
          <Avatar name={user.name} color={user.avatarColor} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink-900">{user.name}</p>
            <p className="truncate text-[10.5px] text-ink-400">{user.email}</p>
            <Badge variant="brand" className="mt-1.5 h-5 px-2 text-[9px]">
              <ShieldCheck className="h-2.5 w-2.5" />
              {ROLE_LABEL[user.role]}
            </Badge>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/settings')}>
          <UserRound className="h-3.5 w-3.5" />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/settings')}>
          <Settings className="h-3.5 w-3.5" />
          Preferences
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-rose-600 data-[highlighted]:bg-rose-50 data-[highlighted]:text-rose-700"
          onSelect={async () => {
            await logout();
            navigate('/login');
            toast.success('Signed out');
          }}
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Tags,
  UserRound,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { Role } from '@/types';
import { api, setAccessToken } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { useSceneStore } from '@/stores/scene';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Panel, PanelHeading } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn, formatDate, formatSmartDate } from '@/lib/utils';

const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrator',
  manager: 'Operations manager',
  operator: 'Warehouse operator',
};

const AVATAR_COLORS = [
  '#2563EB',
  '#0EA5E9',
  '#0F766E',
  '#7C3AED',
  '#E11D48',
  '#F59E0B',
  '#059669',
  '#334155',
];

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-ink-100/80 py-1.5 last:border-0">
      <span className="shrink-0 text-[9.5px] font-medium text-ink-400">{label}</span>
      <span className="min-w-0 truncate text-right text-[10px] font-semibold text-ink-800">
        {value}
      </span>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2',
        checked ? 'bg-brand-600' : 'bg-ink-200'
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[18px]' : 'translate-x-0.5'
        )}
      />
    </button>
  );
}

export function SettingsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const labelsVisible = useSceneStore((state) => state.labelsVisible);
  const toggleLabels = useSceneStore((state) => state.toggleLabels);
  const requestReset = useSceneStore((state) => state.requestReset);

  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [color, setColor] = useState('#2563EB');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setTitle(user.title);
    setColor(user.avatarColor);
  }, [user]);

  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: api.health,
    retry: false,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const profileMutation = useMutation({
    mutationFn: (input: { name?: string; title?: string; avatarColor?: string }) =>
      api.auth.updateMe(input),
    onSuccess: ({ user: nextUser }) => {
      setUser(nextUser);
      toast.success('Profile updated', {
        description: 'Your teammate details are now up to date.',
      });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Unable to update your profile.');
    },
  });

  const passwordMutation = useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      api.auth.changePassword(input),
    onSuccess: (session) => {
      setAccessToken(session.accessToken);
      setUser(session.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswords(false);
      toast.success('Password updated', {
        description: 'A fresh JWT session was issued for this device.',
      });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Unable to update your password.');
    },
  });

  if (!user) return null;

  const dirty = name.trim() !== user.name || title.trim() !== user.title || color !== user.avatarColor;
  const apiOnline = healthQuery.data?.status === 'ok';
  const apiChecking = healthQuery.isLoading;

  function handleProfile(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedTitle = title.trim();
    if (trimmedName.length < 2) {
      toast.error('Your name must be at least 2 characters.');
      return;
    }
    if (trimmedTitle.length < 2) {
      toast.error('Add a job title so teammates know your role.');
      return;
    }
    profileMutation.mutate({ name: trimmedName, title: trimmedTitle, avatarColor: color });
  }

  function handlePassword(event: FormEvent) {
    event.preventDefault();
    if (!currentPassword) {
      toast.error('Enter your current password.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      toast.error('New password must be 8+ characters with a letter and a number.');
      return;
    }
    if (newPassword === currentPassword) {
      toast.error('Choose a new password that differs from your current one.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    passwordMutation.mutate({ currentPassword, newPassword });
  }

  async function handleSignOut() {
    await logout();
    toast.success('Signed out');
    navigate('/login', { replace: true });
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-[1280px]">
        <PageHeader
          eyebrow="Workspace settings"
          title="Settings"
          description="Manage your profile, secure your account, and tune the live yard experience."
          actions={
            <Button variant="secondary" size="sm" onClick={() => navigate('/')}>
              Open operations
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          }
        />

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            <Panel className="rounded-2xl p-4 sm:p-5">
              <PanelHeading
                icon={<UserRound className="h-3.5 w-3.5" />}
                title="Your profile"
                subtitle="The name and role teammates see across the network"
              />

              <div className="mt-4 grid gap-4 sm:grid-cols-[132px_minmax(0,1fr)]">
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-ink-100 bg-ink-50/45 px-3 py-4">
                  <Avatar name={name || user.name} color={color} size="xl" />
                  <div className="w-full text-center">
                    <p className="truncate text-[11.5px] font-semibold text-ink-800">
                      {name || user.name}
                    </p>
                    <p className="mt-0.5 truncate text-[9px] font-medium text-ink-400">
                      {title || user.title}
                    </p>
                  </div>
                  <Badge variant="brand" className="h-5 px-2 text-[8.5px]">
                    <ShieldCheck className="h-2.5 w-2.5" />
                    {ROLE_LABEL[user.role]}
                  </Badge>
                  <p className="text-center text-[8px] leading-relaxed text-ink-400">
                    Member since
                    <br />
                    {formatDate(user.createdAt)}
                  </p>
                </div>

                <form onSubmit={handleProfile} className="min-w-0 space-y-3" noValidate>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="settings-name">Full name</Label>
                      <Input
                        id="settings-name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Your name"
                        className="h-10"
                        autoComplete="name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="settings-title">Job title</Label>
                      <Input
                        id="settings-title"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Operations Manager"
                        className="h-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="settings-email">Sign-in email</Label>
                    <div className="flex h-10 items-center gap-2 rounded-xl border border-ink-200 bg-ink-50/70 px-3 text-[12px] font-medium text-ink-500">
                      <Mail className="h-3.5 w-3.5 text-ink-400" />
                      <span className="min-w-0 flex-1 truncate">{user.email}</span>
                      <span className="rounded-md border border-ink-200 bg-white px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                        Read only
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Avatar color</Label>
                    <div className="flex flex-wrap items-center gap-2">
                      {AVATAR_COLORS.map((swatch) => {
                        const selected = color === swatch;
                        return (
                          <button
                            key={swatch}
                            type="button"
                            onClick={() => setColor(swatch)}
                            aria-label={`Use ${swatch} as avatar color`}
                            aria-pressed={selected}
                            className={cn(
                              'flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-offset-2 transition-transform hover:scale-105',
                              selected ? 'ring-brand-500' : 'ring-transparent'
                            )}
                            style={{ backgroundColor: swatch }}
                          >
                            {selected ? <Check className="h-3.5 w-3.5 text-white" /> : null}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[9px] text-ink-400">
                      Used for your avatar in the top bar, activity, and teammate cards.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100/80 pt-3">
                    <span
                      className={cn(
                        'text-[9.5px] font-medium',
                        dirty ? 'text-amber-600' : 'text-ink-400'
                      )}
                    >
                      {dirty ? 'You have unsaved profile changes.' : 'Profile is up to date.'}
                    </span>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!dirty || profileMutation.isPending}
                    >
                      {profileMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      {profileMutation.isPending ? 'Saving…' : 'Save profile'}
                    </Button>
                  </div>
                </form>
              </div>
            </Panel>

            <Panel className="rounded-2xl p-4 sm:p-5">
              <PanelHeading
                icon={<KeyRound className="h-3.5 w-3.5" />}
                title="Password & security"
                subtitle="Change your password and rotate the refresh session"
                actions={
                  <Badge variant="outline" className="h-5 px-2 text-[8.5px]">
                    JWT secured
                  </Badge>
                }
              />

              <form onSubmit={handlePassword} className="mt-4 space-y-3" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="current-password">Current password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                    <Input
                      id="current-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      placeholder="Enter your current password"
                      className="h-10 pl-9"
                      autoComplete="current-password"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="new-password">New password</Label>
                    <Input
                      id="new-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="8+ chars, letter & number"
                      className="h-10"
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-password">Confirm new password</Label>
                    <Input
                      id="confirm-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Re-enter new password"
                      className="h-10"
                      autoComplete="new-password"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPasswords((value) => !value)}
                    className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-ink-500 transition-colors hover:text-ink-800"
                  >
                    {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showPasswords ? 'Hide passwords' : 'Show passwords'}
                  </button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      passwordMutation.isPending ||
                      !currentPassword ||
                      !newPassword ||
                      !confirmPassword
                    }
                  >
                    {passwordMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <KeyRound className="h-3.5 w-3.5" />
                    )}
                    {passwordMutation.isPending ? 'Updating…' : 'Update password'}
                  </Button>
                </div>
              </form>

              <div className="mt-4 grid gap-2 rounded-xl border border-ink-100 bg-ink-50/55 px-3 py-2.5 text-[9px] leading-relaxed text-ink-500 sm:grid-cols-3">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-500" />
                  Access token kept in memory
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-500" />
                  Refresh cookie is HttpOnly
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-500" />
                  Refresh tokens rotate on every use
                </span>
              </div>
            </Panel>
          </div>

          <div className="space-y-3">
            <Panel className="rounded-2xl p-4">
              <PanelHeading
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                title="Current session"
                subtitle="This browser · protected route"
              />
              <div className="mt-3 rounded-xl border border-ink-100 bg-white/70 px-2.5 py-1.5">
                <InfoRow label="Signed in as" value={user.email} />
                <InfoRow label="Role" value={ROLE_LABEL[user.role]} />
                <InfoRow label="Last login" value={formatSmartDate(user.lastLoginAt)} />
                <InfoRow label="Access token" value="In-memory JWT" />
                <InfoRow label="Refresh token" value="HttpOnly cookie" />
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3 w-full"
                onClick={handleSignOut}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out of this device
              </Button>
            </Panel>

            <Panel className="rounded-2xl p-4">
              <PanelHeading
                icon={<Sparkles className="h-3.5 w-3.5" />}
                title="Yard experience"
                subtitle="Personalise the live 3D operations view"
              />

              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 bg-white/70 px-2.5 py-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-brand-100 bg-brand-50 text-brand-600">
                      <Tags className="h-3 w-3" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-ink-800">3D yard labels</p>
                      <p className="text-[8.5px] leading-relaxed text-ink-400">
                        Dock, truck, and forklift callouts in the scene.
                      </p>
                    </div>
                  </div>
                  <Toggle
                    checked={labelsVisible}
                    onChange={toggleLabels}
                    label="Toggle 3D yard labels"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 bg-white/70 px-2.5 py-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-violet-100 bg-violet-50 text-violet-600">
                      <RefreshCw className="h-3 w-3" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-ink-800">Yard camera</p>
                      <p className="text-[8.5px] leading-relaxed text-ink-400">
                        Return the 3D view to its home framing.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    onClick={() => {
                      requestReset();
                      toast.success('Yard camera reset');
                    }}
                    aria-label="Reset yard camera"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 bg-white/70 px-2.5 py-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <span
                      className={cn(
                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border',
                        apiOnline
                          ? 'border-emerald-100 bg-emerald-50 text-emerald-600'
                          : 'border-ink-200 bg-ink-50 text-ink-400'
                      )}
                    >
                      {apiOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-ink-800">API connection</p>
                      <p className="text-[8.5px] leading-relaxed text-ink-400">
                        Express API and Socket.IO gateway.
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Badge
                      variant={apiOnline ? 'success' : apiChecking ? 'warning' : 'danger'}
                      className="h-5 px-2 text-[8px] font-semibold"
                    >
                      {apiOnline ? 'Connected' : apiChecking ? 'Checking' : 'Offline'}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => healthQuery.refetch()}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
                      aria-label="Refresh API status"
                    >
                      <RefreshCw
                        className={cn('h-3 w-3', healthQuery.isFetching && 'animate-spin')}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </Panel>

            <Panel className="rounded-2xl p-4">
              <PanelHeading
                icon={<Sparkles className="h-3.5 w-3.5" />}
                title="About WareTrack"
                subtitle="Warehouse operations in three dimensions"
              />
              <p className="mt-3 text-[9.5px] leading-relaxed text-ink-500">
                A live MERN warehouse console with a procedural 3D yard, shipment timelines,
                inventory health, and realtime operations telemetry.
              </p>
              <div className="mt-3 flex flex-wrap gap-1">
                {['MongoDB', 'Express', 'React', 'Node.js', 'Three.js', 'Socket.IO'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-ink-200 bg-white px-2 py-0.5 text-[8.5px] font-semibold text-ink-500"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-100/80 pt-2.5">
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                  v1.0.0
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-brand-600 transition-colors hover:text-brand-700"
                >
                  Open dashboard
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
              <p className="mt-2 rounded-lg border border-amber-200/70 bg-amber-50/70 px-2 py-1.5 text-[8.5px] leading-relaxed text-amber-700">
                If <span className="font-semibold">MONGO_URI</span> is blank in development, the API
                falls back to an in-memory MongoDB and data resets on restart. Set it to your Atlas
                connection string to persist changes.
              </p>
            </Panel>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

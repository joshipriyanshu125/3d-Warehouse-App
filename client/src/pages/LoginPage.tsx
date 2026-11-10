import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { useAuthStore } from '@/stores/auth';

const DEMO_ACCOUNTS = [
  {
    name: 'Alex Chen',
    role: 'Operations Manager',
    email: 'manager@waretrack.demo',
    password: 'Demo1234!',
    color: '#0EA5E9',
  },
  {
    name: 'Maya Chen',
    role: 'Platform Admin',
    email: 'admin@waretrack.demo',
    password: 'Admin123!',
    color: '#1D4ED8',
  },
];

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((state) => state.login);
  const error = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);

  const [email, setEmail] = useState('manager@waretrack.demo');
  const [password, setPassword] = useState('Demo1234!');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

  async function signIn(nextEmail: string, nextPassword: string, label?: string) {
    const user = await login(nextEmail, nextPassword);
    toast.success(`Welcome back, ${user.name.split(' ')[0]}`, {
      description: label ? `Signed in with the ${label} demo account.` : undefined,
    });
    navigate(from, { replace: true });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    clearError();
    if (!email.trim() || !password) {
      toast.error('Enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo(account: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(account.email);
    setPassword(account.password);
    clearError();
    setDemoLoading(account.email);
    try {
      await signIn(account.email, account.password, account.role);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setDemoLoading(null);
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="animate-fade-up">
        <div className="mb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-600">
            Operations console
          </p>
          <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.045em] text-ink-900">
            Welcome back
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
            Sign in to see your live yard, shipments, and inventory.
          </p>
        </div>

        <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/90 to-white p-3.5 shadow-sm">
          <div className="flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-brand-700">
              <ShieldCheck className="h-3 w-3" />
              Demo access
            </span>
            <span className="text-[9px] font-medium text-ink-400">One click sign in</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => handleDemo(account)}
                disabled={Boolean(demoLoading) || loading}
                className="flex items-center gap-2 rounded-xl border border-white bg-white/80 p-2 text-left shadow-sm transition-all hover:border-brand-200 hover:bg-white hover:shadow-panel disabled:opacity-60"
              >
                <Avatar name={account.name} color={account.color} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[10.5px] font-semibold text-ink-800">
                    {account.name}
                  </span>
                  <span className="block truncate text-[8.5px] font-medium text-ink-400">
                    {account.role}
                  </span>
                </span>
                {demoLoading === account.email ? (
                  <Loader2 className="h-3 w-3 animate-spin text-brand-500" />
                ) : (
                  <ArrowRight className="h-3 w-3 text-ink-300" />
                )}
              </button>
            ))}
          </div>
          <p className="mt-2 px-1 text-[8.5px] leading-relaxed text-ink-400">
            Manager: manager@waretrack.demo · Demo1234! &nbsp;|&nbsp; Admin: admin@waretrack.demo ·
            Admin123! &nbsp;|&nbsp; Operator: operator@waretrack.demo · Demo1234!
          </p>
        </div>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-ink-100" />
          <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-300">
            or use your account
          </span>
          <div className="h-px flex-1 bg-ink-100" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] leading-relaxed text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="email">Work email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearError();
                }}
                placeholder="you@company.com"
                className="h-11 pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <span className="text-[9.5px] font-medium text-ink-400">JWT secured session</span>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearError();
                }}
                placeholder="Enter your password"
                className="h-11 pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-400 transition-colors hover:text-ink-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={loading || Boolean(demoLoading)}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? 'Signing in…' : 'Sign in to WareTrack'}
            {!loading ? <ArrowRight className="h-4 w-4" /> : null}
          </Button>
        </form>

        <p className="mt-6 text-center text-[11.5px] text-ink-500">
          New to WareTrack?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </p>

        <p className="mt-8 text-center text-[9px] leading-relaxed text-ink-400">
          Protected by JWT access and rotating refresh tokens. By continuing you agree to the
          internal use policy for your warehouse network.
        </p>
      </div>
    </AuthLayout>
  );
}

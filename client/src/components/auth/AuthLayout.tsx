import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { WarehouseIllustration } from '@/components/illustrations/WarehouseIllustration';

interface AuthLayoutProps {
  children: ReactNode;
  mode: 'login' | 'register';
}

export function AuthLayout({ children, mode }: AuthLayoutProps) {
  return (
    <div className="min-h-dvh bg-[#edf4fd] lg:grid lg:grid-cols-[1.06fr_0.94fr]">
      <aside className="relative hidden overflow-hidden bg-[#0B1F4B] lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(96,165,250,0.35),transparent_42%),radial-gradient(circle_at_85%_30%,rgba(14,165,233,0.22),transparent_38%),linear-gradient(145deg,#0B1F4B_20%,#123B86_62%,#1D4ED8_120%)]" />
        <div className="bg-grid absolute inset-0 opacity-20" />
        <div className="absolute -left-20 top-1/3 h-64 w-64 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="absolute -right-10 bottom-0 h-80 w-80 rounded-full bg-brand-500/25 blur-3xl" />

        <div className="relative z-10 flex h-full flex-col p-10 xl:p-14">
          <Link to="/" className="inline-flex w-fit items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white/50">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <svg width="24" height="24" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path d="M14 36.5L32 26L50 36.5L32 47L14 36.5Z" fill="white" />
                <path d="M14 36.5V43L32 53.5V47L14 36.5Z" fill="white" fillOpacity="0.55" />
                <path d="M50 36.5V43L32 53.5V47L50 36.5Z" fill="white" fillOpacity="0.75" />
                <path d="M32 12L46 20V31L32 39L18 31V20L32 12Z" fill="white" />
                <path d="M32 18.5L39.5 22.8V27.4L32 31.7L24.5 27.4V22.8L32 18.5Z" fill="#1D4ED8" />
              </svg>
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-lg font-semibold tracking-[-0.04em] text-white">WareTrack</span>
              <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.2em] text-sky-200/70">
                Warehouse operations
              </span>
            </span>
          </Link>

          <div className="mt-14 max-w-lg xl:mt-20">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-100 backdrop-blur">
              <Sparkles className="h-3 w-3 text-sky-300" />
              Live 3D yard intelligence
            </div>
            <h1 className="mt-5 text-[40px] font-semibold leading-[1.04] tracking-[-0.045em] text-white xl:text-[48px]">
              Your warehouse,
              <br />
              finally in three
              <br />
              dimensions.
            </h1>
            <p className="mt-5 max-w-md text-[14px] leading-relaxed text-sky-100/75">
              See every dock, truck, forklift, pallet, and shipment in one living view.
              WareTrack turns operations data into a place your team can actually read.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              {['Real-time yard view', 'Shipment timelines', 'Dock intelligence'].map((feature) => (
                <span
                  key={feature}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[10.5px] font-medium text-sky-50/90 backdrop-blur"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                  {feature}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mt-auto pt-8">
            <div className="absolute right-0 top-[-130px] w-[520px] max-w-full opacity-95 xl:top-[-160px] xl:w-[560px]">
              <WarehouseIllustration className="h-auto w-full" />
            </div>

            <div className="relative z-10 mt-24 grid max-w-sm grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-sky-200/70">
                  On-time delivery
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">96.6%</p>
                <p className="mt-1 flex items-center gap-1 text-[9.5px] font-medium text-emerald-300">
                  <ArrowUpRight className="h-3 w-3" /> +0.4% this month
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-sky-200/70">
                  Yard visibility
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">Live</p>
                <p className="mt-1 flex items-center gap-1 text-[9.5px] font-medium text-sky-200">
                  <ShieldCheck className="h-3 w-3" /> 5 sites connected
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="relative flex min-h-dvh flex-col">
        <div className="flex items-center justify-between border-b border-white/70 bg-white/70 px-5 py-4 backdrop-blur-xl lg:hidden">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-md">
              <svg width="20" height="20" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path d="M14 36.5L32 26L50 36.5L32 47L14 36.5Z" fill="white" />
                <path d="M14 36.5V43L32 53.5V47L14 36.5Z" fill="white" fillOpacity="0.55" />
                <path d="M50 36.5V43L32 53.5V47L50 36.5Z" fill="white" fillOpacity="0.75" />
                <path d="M32 12L46 20V31L32 39L18 31V20L32 12Z" fill="white" />
                <path d="M32 18.5L39.5 22.8V27.4L32 31.7L24.5 27.4V22.8L32 18.5Z" fill="#1D4ED8" />
              </svg>
            </span>
            <span className="text-[16px] font-semibold tracking-[-0.04em] text-ink-900">
              Ware<span className="text-brand-600">Track</span>
            </span>
          </Link>
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400">
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>

        <div className="px-6 pb-6 text-center text-[9.5px] text-ink-400">
          © {new Date().getFullYear()} WareTrack · Built for warehouse teams
        </div>
      </main>
    </div>
  );
}

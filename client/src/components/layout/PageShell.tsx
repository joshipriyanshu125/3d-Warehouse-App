import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageShellProps {
  children: ReactNode;
  className?: string;
}

export function PageShell({ children, className }: PageShellProps) {
  return (
    <div
      className={cn(
        'scrollbar-thin h-[calc(100dvh-4rem)] overflow-y-auto bg-[radial-gradient(circle_at_50%_-10%,#fbfdff_0%,#edf4fd_46%,#e6f0f9_100%)]',
        className
      )}
    >
      <div className="mx-auto w-full max-w-[1500px] px-3 pb-10 pt-4 sm:px-5 sm:pt-5 lg:px-7">
        {children}
      </div>
    </div>
  );
}

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-[9px] font-semibold uppercase tracking-[0.17em] text-brand-600">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-[24px] font-semibold leading-tight tracking-[-0.04em] text-ink-900 sm:text-[28px]">
          {title}
        </h1>
        {description ? (
          <div className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-ink-500">
            {description}
          </div>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: 'brand' | 'sky' | 'emerald' | 'amber' | 'rose' | 'violet';
  className?: string;
}

const STAT_TONES = {
  brand: 'border-brand-100 bg-brand-50 text-brand-600',
  sky: 'border-sky-100 bg-sky-50 text-sky-600',
  emerald: 'border-emerald-100 bg-emerald-50 text-emerald-600',
  amber: 'border-amber-100 bg-amber-50 text-amber-600',
  rose: 'border-rose-100 bg-rose-50 text-rose-600',
  violet: 'border-violet-100 bg-violet-50 text-violet-600',
} as const;

export function StatCard({ icon, label, value, hint, tone = 'brand', className }: StatCardProps) {
  return (
    <div className={cn('panel min-w-0 rounded-2xl px-3.5 py-3', className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[8.5px] font-semibold uppercase tracking-[0.14em] text-ink-400">
            {label}
          </p>
          <p className="tabular mt-1.5 text-[22px] font-semibold leading-none tracking-[-0.045em] text-ink-900">
            {value}
          </p>
          {hint ? (
            <p className="mt-1.5 truncate text-[9px] font-medium text-ink-400">{hint}</p>
          ) : null}
        </div>
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
            STAT_TONES[tone]
          )}
        >
          {icon}
        </span>
      </div>
    </div>
  );
}

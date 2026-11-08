import { cn } from '@/lib/utils';

const TONES = {
  brand: 'bg-brand-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  violet: 'bg-violet-500',
  sky: 'bg-sky-500',
  slate: 'bg-ink-400',
} as const;

export type ProgressTone = keyof typeof TONES;

interface ProgressProps {
  value: number;
  tone?: ProgressTone;
  className?: string;
  barClassName?: string;
}

export function Progress({ value, tone = 'brand', className, barClassName }: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-ink-100', className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full transition-all duration-700 ease-out', TONES[tone], barClassName)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

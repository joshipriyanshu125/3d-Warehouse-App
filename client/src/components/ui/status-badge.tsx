import { cn } from '@/lib/utils';
import { statusMeta } from '@/lib/status';

interface StatusBadgeProps {
  status?: string | null;
  className?: string;
  dot?: boolean;
}

export function StatusBadge({ status, className, dot = true }: StatusBadgeProps) {
  const meta = statusMeta(status);
  const isLive = status === 'loading' || status === 'unloading' || status === 'en_route' || status === 'in_transit' || status === 'active';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold leading-5',
        meta.className,
        className
      )}
    >
      {dot ? (
        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClassName, isLive && 'animate-pulse-soft')} />
      ) : null}
      {meta.label}
    </span>
  );
}

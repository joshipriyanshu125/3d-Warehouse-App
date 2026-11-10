import { Link } from 'react-router-dom';
import { useId } from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  markOnly?: boolean;
  compactOnMobile?: boolean;
  to?: string;
}

export function Logo({ className, markOnly = false, compactOnMobile = false, to = '/' }: LogoProps) {
  const id = useId().replace(/[:]/g, '');
  const content = (
    <>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-md shadow-brand-600/25">
        <svg width="22" height="22" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`logo-${id}`} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="white" />
              <stop offset="1" stopColor="white" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <path d="M14 36.5L32 26L50 36.5L32 47L14 36.5Z" fill={`url(#logo-${id})`} />
          <path d="M14 36.5V43L32 53.5V47L14 36.5Z" fill="white" fillOpacity="0.55" />
          <path d="M50 36.5V43L32 53.5V47L50 36.5Z" fill="white" fillOpacity="0.75" />
          <path d="M32 12L46 20V31L32 39L18 31V20L32 12Z" fill={`url(#logo-${id})`} />
          <path d="M32 18.5L39.5 22.8V27.4L32 31.7L24.5 27.4V22.8L32 18.5Z" fill="#1D4ED8" />
        </svg>
      </span>
      {!markOnly ? (
        <span className={cn('min-w-0 flex-col leading-none', compactOnMobile ? 'hidden sm:flex' : 'flex')}>
          <span className="text-[17px] font-semibold tracking-[-0.04em] text-ink-900">
            Ware<span className="text-brand-600">Track</span>
          </span>
          <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-ink-400">
            Warehouse ops
          </span>
        </span>
      ) : null}
    </>
  );

  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-2.5 rounded-xl outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand-500/40',
        className
      )}
      aria-label="WareTrack home"
    >
      {content}
    </Link>
  );
}

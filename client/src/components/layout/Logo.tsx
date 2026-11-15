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
      <svg width="34" height="34" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={`cube-top-${id}`} x1="32" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6E9BFF" />
            <stop offset="1" stopColor="#4C7DF8" />
          </linearGradient>
          <linearGradient id={`cube-left-${id}`} x1="12" y1="20" x2="32" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2F63E8" />
            <stop offset="1" stopColor="#1D4BC4" />
          </linearGradient>
          <linearGradient id={`cube-right-${id}`} x1="52" y1="20" x2="32" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3B74F6" />
            <stop offset="1" stopColor="#2452C9" />
          </linearGradient>
        </defs>
        <path d="M32 7L53 19.5L32 32L11 19.5L32 7Z" fill={`url(#cube-top-${id})`} />
        <path d="M11 19.5L32 32V57L11 44.5V19.5Z" fill={`url(#cube-left-${id})`} />
        <path d="M53 19.5L32 32V57L53 44.5V19.5Z" fill={`url(#cube-right-${id})`} />
        <path d="M32 15.5L43.5 22L32 28.5L20.5 22L32 15.5Z" fill="white" fillOpacity="0.22" />
      </svg>
      {!markOnly ? (
        <span className={cn('min-w-0 flex-col leading-none', compactOnMobile ? 'hidden sm:flex' : 'flex')}>
          <span className="text-[20px] font-bold tracking-[-0.045em] text-ink-900">WareTrack</span>
        </span>
      ) : null}
    </>
  );

  return (
    <Link
      to={to}
      className={cn(
        'group inline-flex items-center gap-2 rounded-xl outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand-500/40',
        className
      )}
      aria-label="WareTrack home"
    >
      {content}
    </Link>
  );
}

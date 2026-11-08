import { cn, initials } from '@/lib/utils';

const SIZES = {
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
  xl: 'h-14 w-14 text-base',
} as const;

interface AvatarProps {
  name: string;
  color?: string;
  size?: keyof typeof SIZES;
  className?: string;
  ring?: boolean;
}

export function Avatar({ name, color = '#2563EB', size = 'md', className, ring = true }: AvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-sm',
        ring && 'ring-2 ring-white',
        SIZES[size],
        className
      )}
      style={{ background: `linear-gradient(135deg, ${color}, ${color}cc)` }}
      title={name}
    >
      {initials(name)}
    </span>
  );
}

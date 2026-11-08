import * as React from 'react';
import { cn } from '@/lib/utils';

const Panel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('panel', className)} {...props} />
  )
);
Panel.displayName = 'Panel';

interface PanelHeadingProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

function PanelHeading({ icon, title, subtitle, actions, className, ...props }: PanelHeadingProps) {
  return (
    <div className={cn('flex items-center gap-3', className)} {...props}>
      {icon ? (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-100 bg-ink-50/80 text-ink-600">
          {icon}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[13px] font-semibold tracking-[-0.01em] text-ink-900">
          {title}
        </h2>
        {subtitle ? <p className="truncate text-[11px] text-ink-400">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
    </div>
  );
}

export { Panel, PanelHeading };

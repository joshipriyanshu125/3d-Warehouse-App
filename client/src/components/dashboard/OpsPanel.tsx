import { useState } from 'react';
import { ChevronRight, DoorOpen } from 'lucide-react';
import type { Overview, SelectionKind } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { capitalize, cn } from '@/lib/utils';

interface OpsPanelProps {
  overview: Overview;
  className?: string;
}

type Tab = 'docks' | 'forklifts' | 'trucks';

const STATUS_TEXT: Record<string, string> = {
  available: 'text-ink-400',
  loading: 'text-emerald-600',
  unloading: 'text-emerald-600',
  en_route: 'text-sky-600',
  in_transit: 'text-sky-600',
  on_site: 'text-violet-600',
  delayed: 'text-rose-600',
  maintenance: 'text-rose-600',
  idle: 'text-ink-400',
  charging: 'text-violet-600',
  moving: 'text-sky-600',
  scheduled: 'text-ink-400',
  departed: 'text-emerald-600',
};

const DOT: Record<string, string> = {
  available: 'bg-emerald-500',
  loading: 'bg-emerald-500',
  unloading: 'bg-emerald-500',
  en_route: 'bg-sky-500',
  in_transit: 'bg-sky-500',
  on_site: 'bg-violet-500',
  delayed: 'bg-rose-500',
  maintenance: 'bg-rose-500',
  idle: 'bg-ink-300',
  charging: 'bg-violet-500',
  moving: 'bg-sky-500',
  scheduled: 'bg-ink-300',
  departed: 'bg-emerald-500',
};

function Row({
  label,
  sub,
  dot,
  text,
  status,
  progress,
  progressTone = 'bg-brand-500',
  trailing,
  onClick,
}: {
  label: string;
  sub: string;
  dot: string;
  text: string;
  status?: string;
  progress?: number;
  progressTone?: string;
  trailing?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-50"
    >
      <span className="w-10 shrink-0">
        <span className="block truncate text-[11px] font-semibold leading-tight text-ink-800">{label}</span>
        <span className="block truncate text-[8.5px] leading-tight text-ink-400">{sub}</span>
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dot)} />
        <span className="truncate text-[10.5px] font-medium text-ink-600">{text}</span>
      </span>
      {status ? (
        <span className={cn('shrink-0 text-[9.5px] font-semibold capitalize', STATUS_TEXT[status] ?? 'text-ink-400')}>
          {status.replace('_', ' ')}
        </span>
      ) : null}
      {progress != null ? (
        <span className="hidden h-1 w-12 shrink-0 overflow-hidden rounded-full bg-ink-100 sm:block">
          <span className={cn('block h-full rounded-full', progressTone)} style={{ width: `${Math.min(100, progress)}%` }} />
        </span>
      ) : null}
      {trailing ? (
        <span className="tabular w-8 shrink-0 text-right text-[9px] text-ink-400">{trailing}</span>
      ) : null}
      <ChevronRight className="h-3 w-3 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

export function OpsPanel({ overview, className }: OpsPanelProps) {
  const focusSelection = useSceneStore((state) => state.focusSelection);
  const [tab, setTab] = useState<Tab>('docks');

  const activeTrucks = overview.trucks.filter((truck) =>
    ['on_site', 'loading', 'unloading', 'en_route', 'delayed'].includes(truck.status)
  );

  function focus(kind: SelectionKind, id: string) {
    focusSelection({ kind, id });
  }

  const tabs: Array<{ key: Tab; label: string; count: string }> = [
    {
      key: 'docks',
      label: 'Docks',
      count: `${overview.summary.docksAvailable}/${overview.summary.docksTotal}`,
    },
    {
      key: 'forklifts',
      label: 'Forklifts',
      count: `${overview.summary.forkliftsActive}/${overview.summary.forkliftsTotal}`,
    },
    { key: 'trucks', label: 'Trucks', count: `${activeTrucks.length}` },
  ];

  return (
    <div
      className={cn(
        'rounded-2xl bg-white p-2 shadow-[0_18px_40px_-24px_rgba(15,42,80,0.45)] ring-1 ring-white/70',
        className
      )}
    >
      <div className="flex items-center gap-1.5 px-1 pt-0.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#eef4ff] text-brand-600">
          <DoorOpen className="h-3.5 w-3.5" />
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-0.5">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors',
                tab === item.key
                  ? 'bg-white text-ink-900 shadow-sm ring-1 ring-ink-200/80'
                  : 'text-ink-500 hover:bg-ink-100/70'
              )}
            >
              {item.label}{' '}
              <span className={cn('tabular font-medium', tab === item.key ? 'text-brand-600' : 'text-ink-400')}>
                {item.count}
              </span>
            </button>
          ))}
        </div>
        <span className="hidden shrink-0 pr-1 text-[8.5px] font-medium text-ink-400 sm:block">
          {overview.site.name}
        </span>
      </div>

      <div className="mt-1">
        {tab === 'docks'
          ? overview.docks.slice(0, 3).map((dock) => (
              <Row
                key={dock.id}
                label={dock.label}
                sub={overview.site.code}
                dot={DOT[dock.status] ?? 'bg-ink-300'}
                text={dock.truck ? `${dock.truck.code} · ${dock.truck.carrier}` : 'No truck assigned'}
                status={dock.status}
                progress={dock.truck?.progress}
                progressTone="bg-emerald-500"
                trailing={dock.truck ? `${dock.truck.progress}%` : undefined}
                onClick={() => focus('dock', dock.id)}
              />
            ))
          : null}

        {tab === 'forklifts'
          ? overview.forklifts.slice(0, 3).map((forklift) => (
              <Row
                key={forklift.id}
                label={forklift.code}
                sub={overview.site.code}
                dot={DOT[forklift.status] ?? 'bg-ink-300'}
                text={forklift.operator}
                status={forklift.status}
                progress={forklift.battery}
                progressTone={
                  forklift.battery < 30
                    ? 'bg-rose-500'
                    : forklift.battery < 50
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }
                trailing={`${Math.round(forklift.battery)}%`}
                onClick={() => focus('forklift', forklift.id)}
              />
            ))
          : null}

        {tab === 'trucks'
          ? activeTrucks.slice(0, 3).map((truck) => (
              <Row
                key={truck.id}
                label={capitalize(truck.type)}
                sub={overview.site.code}
                dot={DOT[truck.status] ?? 'bg-ink-300'}
                text={`${truck.code} · ${truck.carrier}`}
                status={truck.status}
                progress={truck.status === 'loading' || truck.status === 'unloading' ? truck.progress : undefined}
                progressTone="bg-emerald-500"
                trailing={truck.etaMinutes > 0 ? `${truck.etaMinutes} min` : undefined}
                onClick={() => focus('truck', truck.id)}
              />
            ))
          : null}
      </div>
    </div>
  );
}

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
  available: 'text-zinc-400',
  loading: 'text-amber-400',
  unloading: 'text-amber-400',
  en_route: 'text-sky-400',
  in_transit: 'text-sky-400',
  on_site: 'text-violet-400',
  delayed: 'text-rose-400',
  maintenance: 'text-rose-400',
  idle: 'text-zinc-500',
  charging: 'text-emerald-400',
  moving: 'text-sky-400',
  scheduled: 'text-zinc-500',
  departed: 'text-emerald-400',
};

const DOT: Record<string, string> = {
  available: 'bg-emerald-500',
  loading: 'bg-amber-400',
  unloading: 'bg-amber-400',
  en_route: 'bg-sky-400',
  in_transit: 'bg-sky-400',
  on_site: 'bg-violet-400',
  delayed: 'bg-rose-500',
  maintenance: 'bg-rose-500',
  idle: 'bg-zinc-600',
  charging: 'bg-emerald-400',
  moving: 'bg-sky-400',
  scheduled: 'bg-zinc-600',
  departed: 'bg-emerald-500',
};

function Row({
  label,
  sub,
  dot,
  text,
  status,
  progress,
  progressTone = 'bg-amber-500',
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
      className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-zinc-900/80"
    >
      <span className="w-12 shrink-0">
        <span className="block truncate font-mono text-[11px] font-bold leading-tight text-zinc-100">{label}</span>
        <span className="block truncate text-[8.5px] font-medium leading-tight text-zinc-500">{sub}</span>
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dot)} />
        <span className="truncate text-[10.5px] font-medium text-zinc-300">{text}</span>
      </span>
      {typeof progress === 'number' ? (
        <span className="h-1 w-12 shrink-0 overflow-hidden rounded-full bg-zinc-800">
          <span className={cn('block h-full rounded-full', progressTone)} style={{ width: `${progress}%` }} />
        </span>
      ) : null}
      {trailing ? (
        <span className="font-mono tabular w-8 shrink-0 text-right text-[9px] text-zinc-500">{trailing}</span>
      ) : null}
      <ChevronRight className="h-3 w-3 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-400" />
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
        'rounded-2xl border border-zinc-800 bg-[#0b1120]/95 p-2 text-zinc-100 shadow-2xl backdrop-blur-xl',
        className
      )}
    >
      <div className="flex items-center gap-1.5 px-1 pt-0.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
          <DoorOpen className="h-3.5 w-3.5" />
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-all',
                tab === item.key
                  ? 'bg-amber-500 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
              )}
            >
              <span>{item.label}</span>
              <span className={cn('font-mono text-[9px]', tab === item.key ? 'text-zinc-950 font-black' : 'text-zinc-400')}>
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 space-y-0.5 border-t border-zinc-800/80 pt-1.5 max-h-[170px] overflow-y-auto scrollbar-thin">
        {tab === 'docks' &&
          overview.docks.map((dock) => {
            const dot = DOT[dock.status] || 'bg-zinc-600';
            const text = dock.truck
              ? `${dock.truck.code} · ${capitalize(dock.status)}`
              : capitalize(dock.status);
            return (
              <Row
                key={dock.id}
                label={dock.code}
                sub={dock.label}
                dot={dot}
                text={text}
                progress={dock.truck?.progress}
                onClick={() => focus('dock', dock.id)}
              />
            );
          })}

        {tab === 'forklifts' &&
          overview.forklifts.map((forklift) => {
            const dot = DOT[forklift.status] || 'bg-zinc-600';
            const text = `${forklift.operator} · ${capitalize(forklift.status)}`;
            return (
              <Row
                key={forklift.id}
                label={forklift.code}
                sub={`${Math.round(forklift.battery)}% batt`}
                dot={dot}
                text={text}
                trailing={`${forklift.movesToday}m`}
                onClick={() => focus('forklift', forklift.id)}
              />
            );
          })}

        {tab === 'trucks' &&
          activeTrucks.map((truck) => {
            const dot = DOT[truck.status] || 'bg-zinc-600';
            const text = `${truck.carrier} · ${capitalize(truck.status.replace('_', ' '))}`;
            return (
              <Row
                key={truck.id}
                label={truck.code}
                sub={truck.dock ? truck.dock.code : 'Yard'}
                dot={dot}
                text={text}
                progress={truck.progress}
                onClick={() => focus('truck', truck.id)}
              />
            );
          })}
      </div>
    </div>
  );
}

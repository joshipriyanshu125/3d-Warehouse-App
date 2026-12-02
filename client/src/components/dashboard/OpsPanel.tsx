import { useState } from 'react';
import {
  Activity,
  BatteryCharging,
  ChevronRight,
  DoorOpen,
  Forklift,
  PackageCheck,
  Radio,
  Truck,
} from 'lucide-react';
import type { ActivityItem, Overview, SelectionKind } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { StatusBadge } from '@/components/ui/status-badge';
import { Progress } from '@/components/ui/progress';
import { cn, formatRelative } from '@/lib/utils';

interface OpsPanelProps {
  overview: Overview;
  className?: string;
}

type Tab = 'docks' | 'forklifts' | 'trucks' | 'activity';

const ACTIVITY_ICON: Record<ActivityItem['type'], typeof Truck> = {
  truck: Truck,
  forklift: Forklift,
  shipment: PackageCheck,
  dock: DoorOpen,
  inventory: PackageCheck,
  system: Radio,
};

export function OpsPanel({ overview, className }: OpsPanelProps) {
  const focusSelection = useSceneStore((state) => state.focusSelection);
  const [tab, setTab] = useState<Tab>('docks');

  const activeTrucks = overview.trucks.filter((truck) =>
    ['on_site', 'docking', 'loading', 'unloading', 'en_route', 'delayed'].includes(truck.status)
  );
  const docksBusy = overview.docks.filter((d) => ['loading', 'unloading', 'reserved'].includes(d.status)).length;

  function focus(kind: SelectionKind, id: string) {
    focusSelection({ kind, id });
  }

  const tabs: Array<{ key: Tab; label: string; count?: string }> = [
    { key: 'docks', label: 'Docks', count: `${docksBusy}/${overview.docks.length}` },
    { key: 'forklifts', label: 'Forklifts', count: `${overview.summary.forkliftsActive}/${overview.forklifts.length}` },
    { key: 'trucks', label: 'Trucks', count: `${activeTrucks.length}` },
    { key: 'activity', label: 'Feed' },
  ];

  return (
    <div className={cn('panel flex flex-col overflow-hidden rounded-2xl p-2.5 text-ink-900', className)}>
      <div className="flex items-center gap-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl bg-ink-100/75 p-0.5">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold transition-all',
                tab === item.key
                  ? 'bg-white text-ink-900 shadow-sm'
                  : 'text-ink-500 hover:text-ink-800'
              )}
            >
              <span>{item.label}</span>
              {item.count ? (
                <span className={cn('tabular text-[9px]', tab === item.key ? 'text-brand-600' : 'text-ink-400')}>
                  {item.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <span className="hidden shrink-0 items-center gap-1 rounded-lg border border-ink-100 bg-ink-50/80 px-2 py-1 text-[9px] font-semibold text-ink-500 sm:inline-flex">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: overview.site.accent || '#2563EB' }}
          />
          {overview.site.name}
        </span>
      </div>

      <div className="scrollbar-thin mt-2 h-[156px] space-y-0.5 overflow-y-auto pr-0.5">
        {tab === 'docks' &&
          overview.docks.map((dock) => (
            <button
              key={dock.id}
              type="button"
              onClick={() => focus('dock', dock.id)}
              className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-50/90"
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border',
                  dock.status === 'available'
                    ? 'border-emerald-100 bg-emerald-50 text-emerald-600'
                    : dock.status === 'maintenance'
                      ? 'border-rose-100 bg-rose-50 text-rose-600'
                      : dock.status === 'reserved'
                        ? 'border-sky-100 bg-sky-50 text-sky-600'
                        : 'border-amber-100 bg-amber-50 text-amber-600'
                )}
              >
                <DoorOpen className="h-3 w-3" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold text-ink-900">{dock.label}</span>
                  <span className="text-[8.5px] font-medium text-ink-400">{dock.code}</span>
                </span>
                <span className="block truncate text-[9px] text-ink-400">
                  {dock.truck
                    ? `${dock.truck.code} · ${dock.truck.carrier}`
                    : dock.status === 'maintenance'
                      ? 'Out of service'
                      : 'No truck assigned'}
                </span>
              </span>
              {dock.truck ? (
                <div className="hidden w-14 shrink-0 items-center gap-1 sm:flex">
                  <Progress value={dock.truck.progress} className="h-1" tone="brand" />
                  <span className="tabular text-[8px] text-ink-400">{dock.truck.progress}%</span>
                </div>
              ) : null}
              <StatusBadge status={dock.status} className="shrink-0 px-1.5 text-[8px]" />
              <ChevronRight className="h-3 w-3 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </button>
          ))}

        {tab === 'forklifts' &&
          overview.forklifts.map((forklift) => (
            <button
              key={forklift.id}
              type="button"
              onClick={() => focus('forklift', forklift.id)}
              className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-50/90"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-amber-100 bg-amber-50 text-amber-600">
                <Forklift className="h-3 w-3" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold text-ink-900">{forklift.code}</span>
                  <span className="truncate text-[8.5px] font-medium text-ink-400">{forklift.name}</span>
                </span>
                <span className="block truncate text-[9px] text-ink-400">
                  {forklift.assignedTruck
                    ? `${forklift.status} ${forklift.assignedTruck.code} at ${forklift.dock?.label ?? 'yard'}`
                    : forklift.status === 'charging'
                      ? 'Charging at bay C1'
                      : forklift.operator}
                </span>
              </span>
              <span className="hidden shrink-0 items-center gap-1 sm:flex">
                <BatteryCharging
                  className={cn(
                    'h-3 w-3',
                    forklift.battery < 30
                      ? 'text-rose-500'
                      : forklift.battery < 50
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                  )}
                />
                <span className="tabular text-[8.5px] font-medium text-ink-500">
                  {Math.round(forklift.battery)}%
                </span>
              </span>
              <StatusBadge status={forklift.status} className="shrink-0 px-1.5 text-[8px]" />
              <ChevronRight className="h-3 w-3 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </button>
          ))}

        {tab === 'trucks' &&
          activeTrucks.map((truck) => (
            <button
              key={truck.id}
              type="button"
              onClick={() => focus('truck', truck.id)}
              className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-50/90"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                style={{
                  borderColor: `${truck.carrierColor}33`,
                  backgroundColor: `${truck.carrierColor}14`,
                  color: truck.carrierColor,
                }}
              >
                <Truck className="h-3 w-3" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold text-ink-900">{truck.code}</span>
                  <span className="truncate text-[8.5px] font-medium text-ink-400">{truck.carrier}</span>
                </span>
                <span className="block truncate text-[9px] text-ink-400">
                  {truck.dock ? `${truck.dock.label} · ` : ''}
                  {truck.destination}
                </span>
              </span>
              <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <span className="tabular text-[8.5px] font-medium text-ink-500">{truck.progress}%</span>
                <Progress value={truck.progress} className="h-1 w-10" tone="brand" />
              </span>
              <StatusBadge status={truck.status} className="shrink-0 px-1.5 text-[8px]" />
              <ChevronRight className="h-3 w-3 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </button>
          ))}

        {tab === 'activity' &&
          (overview.activity.length ? (
            overview.activity.slice(0, 7).map((item) => {
              const Icon = ACTIVITY_ICON[item.type] ?? Activity;
              return (
                <div key={item.id} className="flex items-start gap-2 rounded-lg px-2 py-1.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-brand-100 bg-brand-50 text-brand-600">
                    <Icon className="h-2.5 w-2.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[10px] font-semibold text-ink-800">
                      {item.title}
                    </span>
                    <span className="block truncate text-[8.5px] text-ink-400">{item.message}</span>
                  </span>
                  <span className="shrink-0 text-[8px] font-medium text-ink-400">
                    {formatRelative(item.createdAt)}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="flex h-full items-center justify-center text-[10px] text-ink-400">
              No recent activity for this site.
            </div>
          ))}
      </div>
    </div>
  );
}

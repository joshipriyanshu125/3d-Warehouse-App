import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BatteryCharging,
  Boxes,
  ChevronRight,
  DoorOpen,
  Forklift,
  PackageCheck,
  Radio,
  Truck,
} from 'lucide-react';
import type { ActivityItem, Overview, SelectionKind } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { Panel } from '@/components/ui/panel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/ui/status-badge';
import { Progress } from '@/components/ui/progress';
import { cn, formatRelative } from '@/lib/utils';

interface OpsPanelProps {
  overview: Overview;
  className?: string;
}

const ACTIVITY_ICON: Record<ActivityItem['type'], typeof Truck> = {
  truck: Truck,
  forklift: Forklift,
  shipment: PackageCheck,
  dock: DoorOpen,
  inventory: Boxes,
  system: Radio,
};

const ACTIVITY_TONE: Record<ActivityItem['type'], string> = {
  truck: 'border-sky-100 bg-sky-50 text-sky-600',
  forklift: 'border-amber-100 bg-amber-50 text-amber-600',
  shipment: 'border-brand-100 bg-brand-50 text-brand-600',
  dock: 'border-violet-100 bg-violet-50 text-violet-600',
  inventory: 'border-emerald-100 bg-emerald-50 text-emerald-600',
  system: 'border-ink-200 bg-ink-50 text-ink-500',
};

export function OpsPanel({ overview, className }: OpsPanelProps) {
  const navigate = useNavigate();
  const focusSelection = useSceneStore((state) => state.focusSelection);

  function focus(kind: SelectionKind, id: string) {
    focusSelection({ kind, id });
  }

  const activeTrucks = overview.trucks.filter((truck) =>
    ['on_site', 'loading', 'unloading', 'en_route', 'delayed'].includes(truck.status)
  );

  return (
    <Panel className={cn('flex flex-col overflow-hidden rounded-2xl', className)}>
      <div className="flex items-center gap-2.5 px-3.5 pb-1 pt-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-ink-100 bg-ink-50/80 text-ink-600">
          <Activity className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[12px] font-semibold tracking-[-0.01em] text-ink-900">Yard operations</h2>
          <p className="truncate text-[9px] font-medium text-ink-400">
            {overview.docks.length} docks · {overview.forklifts.length} forklifts ·{' '}
            {overview.trucks.length} trucks
          </p>
        </div>
        <span className="flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-emerald-700">
          <span className="h-1 w-1 animate-pulse-soft rounded-full bg-emerald-500" />
          Live
        </span>
        <button
          type="button"
          onClick={() => navigate('/sites')}
          className="flex h-6 w-6 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800"
          aria-label="Open sites"
        >
          <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>

      <Tabs defaultValue="docks" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-3 mt-2 grid h-7 grid-cols-4 bg-ink-100/70 p-0.5">
          <TabsTrigger value="docks" className="h-6 gap-1 rounded-md px-1 text-[9px]">
            Docks
            <span className="tabular rounded bg-white/70 px-1 text-[7.5px] text-ink-400">
              {overview.docks.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="forklifts" className="h-6 gap-1 rounded-md px-1 text-[9px]">
            Forklifts
            <span className="tabular rounded bg-white/70 px-1 text-[7.5px] text-ink-400">
              {overview.forklifts.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="trucks" className="h-6 gap-1 rounded-md px-1 text-[9px]">
            Trucks
            <span className="tabular rounded bg-white/70 px-1 text-[7.5px] text-ink-400">
              {activeTrucks.length}
            </span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="h-6 gap-1 rounded-md px-1 text-[9px]">
            Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="docks" className="scrollbar-thin mt-0 h-[168px] overflow-y-auto px-1.5 py-1.5">
          {overview.docks.map((dock) => (
            <button
              key={dock.id}
              type="button"
              onClick={() => focus('dock', dock.id)}
              className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-50"
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border',
                  dock.status === 'available'
                    ? 'border-emerald-100 bg-emerald-50 text-emerald-600'
                    : dock.status === 'maintenance'
                      ? 'border-rose-100 bg-rose-50 text-rose-600'
                      : 'border-amber-100 bg-amber-50 text-amber-600'
                )}
              >
                <DoorOpen className="h-3 w-3" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold text-ink-800">{dock.label}</span>
                  <span className="text-[8.5px] font-medium text-ink-300">{dock.code}</span>
                </span>
                <span className="block truncate text-[8.5px] text-ink-400">
                  {dock.truck
                    ? `${dock.truck.code} · ${dock.truck.carrier}`
                    : dock.status === 'maintenance'
                      ? 'Out of service'
                      : 'Ready for next trailer'}
                </span>
              </span>
              {dock.truck ? (
                <div className="hidden w-16 shrink-0 items-center gap-1 sm:flex">
                  <Progress value={dock.truck.progress} className="h-1" tone="amber" />
                  <span className="tabular text-[7.5px] text-ink-400">{dock.truck.progress}%</span>
                </div>
              ) : null}
              <StatusBadge status={dock.status} className="shrink-0 px-1.5 text-[8px]" />
              <ChevronRight className="h-3 w-3 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </TabsContent>

        <TabsContent value="forklifts" className="scrollbar-thin mt-0 h-[168px] overflow-y-auto px-1.5 py-1.5">
          {overview.forklifts.map((forklift) => (
            <button
              key={forklift.id}
              type="button"
              onClick={() => focus('forklift', forklift.id)}
              className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-50"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-amber-100 bg-amber-50 text-amber-600">
                <Forklift className="h-3 w-3" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold text-ink-800">{forklift.code}</span>
                  <span className="truncate text-[8.5px] font-medium text-ink-300">
                    {forklift.name}
                  </span>
                </span>
                <span className="block truncate text-[8.5px] text-ink-400">
                  {forklift.operator}
                  {forklift.dock ? ` · ${forklift.dock.label}` : ''}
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
                <span className="tabular text-[8.5px] font-medium text-ink-400">
                  {Math.round(forklift.battery)}%
                </span>
              </span>
              <StatusBadge status={forklift.status} className="shrink-0 px-1.5 text-[8px]" />
              <ChevronRight className="h-3 w-3 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </TabsContent>

        <TabsContent value="trucks" className="scrollbar-thin mt-0 h-[168px] overflow-y-auto px-1.5 py-1.5">
          {activeTrucks.map((truck) => (
            <button
              key={truck.id}
              type="button"
              onClick={() => focus('truck', truck.id)}
              className="group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-50"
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
                  <span className="text-[10.5px] font-semibold text-ink-800">{truck.code}</span>
                  <span className="truncate text-[8.5px] font-medium text-ink-300">
                    {truck.carrier}
                  </span>
                </span>
                <span className="block truncate text-[8.5px] text-ink-400">
                  {truck.dock ? `${truck.dock.label} · ` : ''}
                  {truck.destination}
                </span>
              </span>
              <span className="hidden shrink-0 items-center gap-1 sm:flex">
                <span className="tabular text-[8.5px] font-medium text-ink-400">
                  {truck.progress}%
                </span>
                <Progress value={truck.progress} className="h-1 w-10" tone="brand" />
              </span>
              <StatusBadge status={truck.status} className="shrink-0 px-1.5 text-[8px]" />
              <ChevronRight className="h-3 w-3 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </TabsContent>

        <TabsContent value="activity" className="scrollbar-thin mt-0 h-[168px] overflow-y-auto px-2 py-1.5">
          {overview.activity.length ? (
            overview.activity.slice(0, 7).map((item) => {
              const Icon = ACTIVITY_ICON[item.type] ?? Radio;
              return (
                <div key={item.id} className="flex items-start gap-2 rounded-lg px-1 py-1.5">
                  <span
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                      ACTIVITY_TONE[item.type]
                    )}
                  >
                    <Icon className="h-2.5 w-2.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[9.5px] font-semibold text-ink-700">
                      {item.title}
                    </span>
                    <span className="block truncate text-[8.5px] text-ink-400">{item.message}</span>
                  </span>
                  <span className="shrink-0 text-[7.5px] font-medium text-ink-300">
                    {formatRelative(item.createdAt)}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="flex h-full items-center justify-center text-[9.5px] text-ink-400">
              No recent activity for this site.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </Panel>
  );
}

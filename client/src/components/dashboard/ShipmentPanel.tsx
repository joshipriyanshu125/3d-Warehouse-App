import { useMemo } from 'react';
import {
  Check,
  ChevronRight,
  ClipboardCheck,
  Package,
  PackageOpen,
  Truck,
} from 'lucide-react';
import type { Overview, ShipmentStage } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { cn, formatEta, formatTime } from '@/lib/utils';

interface ShipmentPanelProps {
  overview: Overview;
  className?: string;
}

const STAGE_ICON: Record<string, typeof Truck> = {
  confirmed: ClipboardCheck,
  picked: Package,
  loading: PackageOpen,
  in_transit: Truck,
  delivered: Check,
};

const FALLBACK_STAGES: ShipmentStage[] = [
  { key: 'confirmed', label: 'Order Confirmed', status: 'done', at: null, eta: null },
  { key: 'picked', label: 'Picked', status: 'upcoming', at: null, eta: null },
  { key: 'loading', label: 'Loading', status: 'upcoming', at: null, eta: null },
  { key: 'in_transit', label: 'In Transit', status: 'upcoming', at: null, eta: null },
  { key: 'delivered', label: 'Delivered', status: 'upcoming', at: null, eta: null },
];

export function ShipmentPanel({ overview, className }: ShipmentPanelProps) {
  const focusSelection = useSceneStore((state) => state.focusSelection);

  const shipment = useMemo(
    () => overview.shipments.find((item) => item.status !== 'delivered') ?? overview.shipments[0],
    [overview.shipments]
  );

  if (!shipment) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,42,80,0.45)] ring-1 ring-white/70',
          className
        )}
      >
        <div className="text-center">
          <PackageOpen className="mx-auto h-5 w-5 text-ink-300" />
          <p className="mt-2 text-[12px] font-semibold text-ink-600">No shipments in motion</p>
          <p className="mt-0.5 text-[10px] text-ink-400">New freight will appear here as it is booked.</p>
        </div>
      </div>
    );
  }

  const stages = shipment.stages?.length ? shipment.stages : FALLBACK_STAGES;
  const truck = shipment.truck
    ? overview.trucks.find((item) => item.id === shipment.truck?.id)
    : undefined;
  const etaMinutes = shipment.eta
    ? Math.max(0, Math.round((new Date(shipment.eta).getTime() - Date.now()) / 60_000))
    : null;
  const statusLabel = shipment.status.replace('_', ' ');
  const statusClass =
    shipment.status === 'delayed'
      ? 'text-rose-600'
      : shipment.status === 'in_transit'
        ? 'text-sky-600'
        : 'text-emerald-600';

  return (
    <div
      className={cn(
        'rounded-2xl bg-white p-4 shadow-[0_18px_40px_-24px_rgba(15,42,80,0.45)] ring-1 ring-white/70',
        className
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eef4ff] text-brand-600">
                <Truck className="h-4 w-4" />
              </span>
              <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink-900">
                Shipment Tracking
              </h2>
            </div>
            <span className="truncate text-[10px] font-medium text-ink-400">
              {truck ? `${truck.code} · ${truck.carrier}` : shipment.carrier}
            </span>
          </div>

          <div className="mt-3.5 flex">
            {stages.map((stage, index) => {
              const Icon = STAGE_ICON[stage.key] ?? ClipboardCheck;
              const done = stage.status === 'done';
              const active = stage.status === 'active';
              const late = stage.status === 'late';
              return (
                <div key={`${stage.key}-${index}`} className="relative flex flex-1 flex-col items-center">
                  {index < stages.length - 1 ? (
                    <span
                      className={cn(
                        'absolute left-1/2 top-[13px] h-[2px] w-full',
                        done ? 'bg-brand-500' : 'bg-ink-100'
                      )}
                    />
                  ) : null}
                  <span
                    className={cn(
                      'relative z-10 flex h-[27px] w-[27px] items-center justify-center rounded-full',
                      done && 'bg-brand-600 text-white',
                      active && 'border-2 border-brand-500 bg-white text-brand-600 ring-4 ring-brand-100',
                      late && 'bg-rose-500 text-white',
                      !done && !active && !late && 'bg-ink-100 text-ink-400'
                    )}
                  >
                    <Icon className="h-3 w-3" strokeWidth={2.4} />
                  </span>
                  <span
                    className={cn(
                      'mt-1.5 max-w-full truncate whitespace-nowrap text-[10px] leading-tight',
                      active
                        ? 'font-semibold text-brand-700'
                        : late
                          ? 'font-semibold text-rose-600'
                          : done
                            ? 'font-medium text-ink-700'
                            : 'font-medium text-ink-400'
                    )}
                  >
                    {stage.label}
                  </span>
                  <span className="mt-0.5 text-[9px] text-ink-400">
                    {stage.at
                      ? formatTime(stage.at)
                      : stage.eta
                        ? `ETA ${formatTime(stage.eta)}`
                        : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => focusSelection({ kind: 'shipment', id: shipment.id })}
          className="group flex shrink-0 flex-col justify-between gap-2 rounded-xl bg-[#f4f7fc] p-3 text-left transition-colors hover:bg-[#edf2fa] lg:w-[262px]"
        >
          <span className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
              <Truck className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-ink-900">
                {shipment.code}
              </span>
              <span className="block truncate text-[10px] text-ink-500">
                To: {shipment.destination}
              </span>
              <span className={cn('block text-[10px] font-semibold capitalize', statusClass)}>
                {statusLabel}
              </span>
            </span>
            <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="truncate text-[9.5px] font-medium text-ink-400">
            {overview.site.code}
            {truck?.dock ? ` · ${truck.dock.label}` : ''}
            {etaMinutes != null ? ` · ${formatEta(etaMinutes)} left` : ''}
          </span>
        </button>
      </div>
    </div>
  );
}

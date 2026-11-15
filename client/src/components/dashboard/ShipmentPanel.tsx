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
          'flex items-center justify-center rounded-2xl border border-zinc-800 bg-[#0b1120]/95 p-6 shadow-2xl backdrop-blur-xl',
          className
        )}
      >
        <div className="text-center">
          <PackageOpen className="mx-auto h-5 w-5 text-zinc-500" />
          <p className="mt-2 text-[12px] font-semibold text-zinc-300">No shipments in motion</p>
          <p className="mt-0.5 text-[10px] text-zinc-500">New freight will appear here as it is booked.</p>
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
      ? 'text-rose-400 bg-rose-500/10 border-rose-500/30'
      : shipment.status === 'in_transit'
        ? 'text-sky-400 bg-sky-500/10 border-sky-500/30'
        : 'text-amber-400 bg-amber-500/10 border-amber-500/30';

  return (
    <div
      className={cn(
        'rounded-2xl border border-zinc-800 bg-[#0b1120]/95 p-4 text-zinc-100 shadow-2xl backdrop-blur-xl',
        className
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <Truck className="h-4 w-4" />
              </span>
              <h2 className="text-[13px] font-bold tracking-tight text-white">
                Shipment Tracking
              </h2>
            </div>
            <span className="truncate font-mono text-[10.5px] text-zinc-400">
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
                        done ? 'bg-amber-500' : 'bg-zinc-800'
                      )}
                    />
                  ) : null}
                  <span
                    className={cn(
                      'relative z-10 flex h-[27px] w-[27px] items-center justify-center rounded-full transition-transform',
                      done && 'bg-amber-500 text-zinc-950 font-bold shadow-[0_0_10px_#f59e0b]',
                      active && 'border-2 border-amber-400 bg-zinc-950 text-amber-400 ring-4 ring-amber-500/20',
                      late && 'bg-rose-500 text-white',
                      !done && !active && !late && 'bg-zinc-800 text-zinc-500'
                    )}
                  >
                    <Icon className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span
                    className={cn(
                      'mt-1.5 truncate text-[9.5px] font-semibold',
                      done || active ? 'text-zinc-200' : 'text-zinc-500'
                    )}
                  >
                    {stage.label}
                  </span>
                  <span className="font-mono text-[8.5px] text-zinc-400">
                    {stage.at ? formatTime(stage.at) : stage.eta ? formatTime(stage.eta) : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-zinc-800/80 pt-3 lg:w-[220px] lg:flex-col lg:items-start lg:justify-center lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
          <div className="min-w-0">
            <span className={cn('inline-flex items-center rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider', statusClass)}>
              {statusLabel}
            </span>
            <p className="mt-1 font-mono text-[15px] font-black tracking-tight text-white">
              {shipment.code}
            </p>
            <p className="truncate text-[10px] text-zinc-400">
              {shipment.destination} · {formatEta(etaMinutes)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => focusSelection({ kind: 'shipment', id: shipment.id })}
            className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-[11px] font-semibold text-amber-400 transition-colors hover:border-amber-500/50 hover:bg-zinc-900"
          >
            Locate
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

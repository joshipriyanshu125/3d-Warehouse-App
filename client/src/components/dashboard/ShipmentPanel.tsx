import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Crosshair,
  Package,
  PackageOpen,
  Truck,
} from 'lucide-react';
import type { Overview, ShipmentStage } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { StatusBadge } from '@/components/ui/status-badge';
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
  { key: 'picked', label: 'Picked', status: 'done', at: null, eta: null },
  { key: 'loading', label: 'Loading', status: 'active', at: null, eta: null },
  { key: 'in_transit', label: 'In Transit', status: 'upcoming', at: null, eta: null },
  { key: 'delivered', label: 'Delivered', status: 'upcoming', at: null, eta: null },
];

export function ShipmentPanel({ overview, className }: ShipmentPanelProps) {
  const navigate = useNavigate();
  const focusSelection = useSceneStore((state) => state.focusSelection);
  const [index, setIndex] = useState(0);

  const shipments = useMemo(() => {
    const active = overview.shipments.filter((item) => item.status !== 'delivered');
    return active.length ? active : overview.shipments;
  }, [overview.shipments]);

  useEffect(() => {
    if (index > shipments.length - 1) setIndex(0);
  }, [index, shipments.length]);

  if (!shipments.length) {
    return (
      <div className={cn('panel flex items-center justify-center rounded-2xl p-6', className)}>
        <div className="text-center">
          <PackageOpen className="mx-auto h-5 w-5 text-ink-300" />
          <p className="mt-2 text-[12px] font-semibold text-ink-700">No shipments in motion</p>
          <p className="mt-0.5 text-[10px] text-ink-400">New freight will appear here as it is booked.</p>
        </div>
      </div>
    );
  }

  const shipment = shipments[Math.min(index, shipments.length - 1)];
  const stages = shipment.stages?.length ? shipment.stages : FALLBACK_STAGES;
  const truck = shipment.truck
    ? overview.trucks.find((item) => item.id === shipment.truck?.id)
    : undefined;
  const etaMinutes = shipment.eta
    ? Math.max(0, Math.round((new Date(shipment.eta).getTime() - Date.now()) / 60_000))
    : null;

  return (
    <div className={cn('panel rounded-2xl p-3.5 text-ink-900', className)}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
                <Truck className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-[12.5px] font-semibold tracking-[-0.015em] text-ink-900">
                Shipment Tracking
              </h2>
              {shipments.length > 1 ? (
                <div className="ml-1 flex items-center gap-0.5 rounded-lg border border-ink-100 bg-ink-50/80 px-0.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => setIndex((v) => (v - 1 + shipments.length) % shipments.length)}
                    className="flex h-5 w-5 items-center justify-center rounded text-ink-400 transition-colors hover:bg-white hover:text-ink-800"
                    aria-label="Previous shipment"
                  >
                    <ChevronLeft className="h-3 w-3" />
                  </button>
                  <span className="tabular px-1 text-[8.5px] font-semibold text-ink-500">
                    {Math.min(index, shipments.length - 1) + 1}/{shipments.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIndex((v) => (v + 1) % shipments.length)}
                    className="flex h-5 w-5 items-center justify-center rounded text-ink-400 transition-colors hover:bg-white hover:text-ink-800"
                    aria-label="Next shipment"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => navigate('/shipments')}
              className="truncate text-[10.5px] font-medium text-ink-400 transition-colors hover:text-brand-600"
              title="Open shipments queue"
            >
              {truck ? `${truck.code} · ${truck.carrier}` : shipment.carrier}
            </button>
          </div>

          <div className="mt-3.5 flex">
            {stages.map((stage, stageIdx) => {
              const Icon = STAGE_ICON[stage.key] ?? ClipboardCheck;
              const done = stage.status === 'done';
              const active = stage.status === 'active';
              const late = stage.status === 'late';
              return (
                <div key={`${stage.key}-${stageIdx}`} className="relative flex flex-1 flex-col items-center">
                  {stageIdx < stages.length - 1 ? (
                    <span
                      className={cn(
                        'absolute left-1/2 top-[13px] h-[2px] w-full',
                        done ? 'bg-brand-500' : late ? 'bg-rose-300' : 'bg-ink-200/80'
                      )}
                    />
                  ) : null}
                  <span
                    className={cn(
                      'relative z-10 flex h-[27px] w-[27px] items-center justify-center rounded-full transition-transform',
                      done && 'bg-brand-600 text-white shadow-sm shadow-brand-600/30',
                      active && 'border-2 border-brand-500 bg-white text-brand-600 ring-4 ring-brand-100',
                      late && 'bg-rose-500 text-white ring-4 ring-rose-100',
                      !done && !active && !late && 'border border-ink-200 bg-ink-50 text-ink-400'
                    )}
                  >
                    <Icon className="h-3 w-3" strokeWidth={2.3} />
                  </span>
                  <span
                    className={cn(
                      'mt-1.5 max-w-full truncate px-0.5 text-[9.5px]',
                      done || active ? 'font-semibold text-ink-800' : late ? 'font-semibold text-rose-600' : 'font-medium text-ink-400'
                    )}
                  >
                    {stage.label}
                  </span>
                  <span className="tabular text-[8.5px] text-ink-400">
                    {stage.at ? formatTime(stage.at) : stage.eta ? `ETA ${formatTime(stage.eta)}` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => focusSelection({ kind: 'shipment', id: shipment.id })}
          className="group flex shrink-0 flex-row items-center justify-between gap-3 rounded-xl border border-ink-100/90 bg-ink-50/75 p-2.5 text-left transition-all hover:border-brand-200 hover:bg-white lg:w-[218px] lg:flex-col lg:items-stretch lg:justify-between"
          title="Locate shipment in 3D yard"
        >
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="tabular text-[13px] font-semibold tracking-tight text-ink-900">
                #{shipment.code}
              </span>
              <StatusBadge status={shipment.status} className="h-4 px-1.5 text-[8px]" />
            </div>
            <p className="mt-0.5 truncate text-[10px] font-medium text-ink-500">
              To: {shipment.destination}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 border-ink-200/70 lg:border-t lg:pt-2">
            <span className="flex items-center gap-1.5 text-[9.5px] font-medium text-ink-500">
              <span className="flex h-5 w-5 items-center justify-center rounded-md border border-brand-100 bg-brand-50 text-brand-600">
                <Crosshair className="h-3 w-3" />
              </span>
              <span className="truncate">
                {truck?.dock?.label ? `${overview.site.code} · ${truck.dock.label}` : overview.site.code}
                {etaMinutes != null ? ` · ${formatEta(etaMinutes)}` : ''}
              </span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
          </div>
        </button>
      </div>
    </div>
  );
}

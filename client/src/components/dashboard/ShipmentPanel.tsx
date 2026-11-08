import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crosshair,
  MapPin,
  PackageCheck,
  Truck,
} from 'lucide-react';
import type { Overview } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { StatusBadge } from '@/components/ui/status-badge';
import { Progress } from '@/components/ui/progress';
import { cn, formatCurrency, formatEta, formatNumber } from '@/lib/utils';

interface ShipmentPanelProps {
  overview: Overview;
  className?: string;
}

const STAGE_TONE: Record<string, { dot: string; text: string; line: string }> = {
  done: { dot: 'bg-emerald-500', text: 'text-ink-500', line: 'bg-emerald-300' },
  active: { dot: 'bg-brand-500', text: 'text-brand-700 font-semibold', line: 'bg-brand-200' },
  upcoming: { dot: 'bg-white border border-ink-300', text: 'text-ink-400', line: 'bg-ink-200' },
  late: { dot: 'bg-rose-500', text: 'text-rose-600 font-semibold', line: 'bg-rose-200' },
};

function shortStageLabel(label: string) {
  return label.replace('Order ', '').replace('In ', '');
}

export function ShipmentPanel({ overview, className }: ShipmentPanelProps) {
  const navigate = useNavigate();
  const focusSelection = useSceneStore((state) => state.focusSelection);
  const [index, setIndex] = useState(0);

  const shipments = useMemo(() => {
    const active = overview.shipments.filter((shipment) => shipment.status !== 'delivered');
    return active.length ? active : overview.shipments.slice(0, 3);
  }, [overview.shipments]);

  useEffect(() => {
    if (index > shipments.length - 1) setIndex(0);
  }, [index, shipments.length]);

  if (!shipments.length) {
    return (
      <div className={cn('panel flex items-center justify-center rounded-2xl p-6', className)}>
        <div className="text-center">
          <PackageCheck className="mx-auto h-5 w-5 text-ink-300" />
          <p className="mt-2 text-[11px] font-semibold text-ink-600">No shipments in motion</p>
          <p className="mt-0.5 text-[9.5px] text-ink-400">New freight will appear here as it is booked.</p>
        </div>
      </div>
    );
  }

  const shipment = shipments[Math.min(index, shipments.length - 1)];
  const activeStages = shipment.stages?.length
    ? shipment.stages
    : [
        { key: 'confirmed', label: 'Order Confirmed', status: 'done' as const, at: null, eta: null },
        { key: 'picked', label: 'Picked', status: 'upcoming' as const, at: null, eta: null },
        { key: 'loading', label: 'Loading', status: 'upcoming' as const, at: null, eta: null },
        { key: 'in_transit', label: 'In Transit', status: 'upcoming' as const, at: null, eta: null },
        { key: 'delivered', label: 'Delivered', status: 'upcoming' as const, at: null, eta: null },
      ];

  return (
    <div className={cn('panel flex flex-col rounded-2xl p-3.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
            <PackageCheck className="h-3.5 w-3.5" />
          </span>
          <div>
            <h2 className="text-[12px] font-semibold tracking-[-0.01em] text-ink-900">
              Active shipments
            </h2>
            <p className="text-[9px] font-medium text-ink-400">
              {shipments.length} in motion · {formatNumber(overview.summary.activeShipments)} open orders
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => navigate('/shipments')}
            className="flex h-7 items-center gap-1 rounded-lg border border-ink-200 bg-white px-2 text-[9px] font-semibold text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800"
          >
            All shipments
            <ArrowUpRight className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13px] font-semibold tracking-[-0.015em] text-ink-900">
              {shipment.code}
            </span>
            <StatusBadge status={shipment.status} className="h-4 px-1.5 text-[8px]" />
            <span
              className={cn(
                'rounded-full border px-1.5 py-px text-[8px] font-semibold capitalize',
                shipment.priority === 'critical'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : shipment.priority === 'high'
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-ink-200 bg-ink-50 text-ink-500'
              )}
            >
              {shipment.priority}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[10px] font-medium text-ink-500">{shipment.customer}</p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            className="flex h-6 w-6 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800 disabled:opacity-30"
            onClick={() => setIndex((value) => (value - 1 + shipments.length) % shipments.length)}
            disabled={shipments.length < 2}
            aria-label="Previous shipment"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="tabular min-w-7 text-center text-[8.5px] font-semibold text-ink-400">
            {Math.min(index, shipments.length - 1) + 1}/{shipments.length}
          </span>
          <button
            type="button"
            className="flex h-6 w-6 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800 disabled:opacity-30"
            onClick={() => setIndex((value) => (value + 1) % shipments.length)}
            disabled={shipments.length < 2}
            aria-label="Next shipment"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[9px] font-medium text-ink-400">
        <MapPin className="h-2.5 w-2.5 shrink-0" />
        <span className="truncate">{shipment.origin}</span>
        <span className="shrink-0 text-ink-300">→</span>
        <span className="truncate font-semibold text-ink-600">{shipment.destination}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-ink-50 px-1.5 py-0.5 text-[8.5px] text-ink-500">
          <Clock3 className="h-2.5 w-2.5" />
          {formatEta(
            shipment.eta
              ? Math.max(0, Math.round((new Date(shipment.eta).getTime() - Date.now()) / 60_000))
              : null
          )}
        </span>
      </div>

      <div className="mt-2.5">
        <div className="flex items-center gap-2">
          <Progress
            value={shipment.progress}
            tone={
              shipment.status === 'delayed'
                ? 'rose'
                : shipment.status === 'delivered'
                  ? 'emerald'
                  : 'brand'
            }
            className="h-1.5"
          />
          <span className="tabular w-7 shrink-0 text-right text-[9px] font-semibold text-ink-500">
            {shipment.progress}%
          </span>
          <span className="shrink-0 text-[8.5px] font-medium text-ink-400">
            {formatCurrency(shipment.value)}
          </span>
        </div>

        <div className="mt-2.5 flex">
          {activeStages.map((stage, stageIndex) => {
            const tone = STAGE_TONE[stage.status] ?? STAGE_TONE.upcoming;
            return (
              <div key={`${stage.key}-${stageIndex}`} className="relative flex flex-1 flex-col items-center">
                {stageIndex < activeStages.length - 1 ? (
                  <span
                    className={cn(
                      'absolute left-1/2 top-[3.5px] h-px w-full',
                      tone.line
                    )}
                  />
                ) : null}
                <span
                  className={cn(
                    'relative z-10 h-[8px] w-[8px] rounded-full',
                    tone.dot,
                    stage.status === 'active' && 'ring-2 ring-brand-100'
                  )}
                />
                <span className={cn('mt-1 whitespace-nowrap text-[7.5px]', tone.text)}>
                  {shortStageLabel(stage.label)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-ink-100/80 pt-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex items-center gap-1 rounded-md border border-ink-200/80 bg-ink-50/60 px-1.5 py-0.5 text-[8.5px] font-semibold text-ink-500">
            <Truck className="h-2.5 w-2.5" />
            {shipment.truck?.code ?? 'No truck'}
          </span>
          <span className="truncate text-[8.5px] font-medium text-ink-400">{shipment.carrier}</span>
        </div>
        <button
          type="button"
          onClick={() =>
            focusSelection({ kind: 'shipment', id: shipment.id })
          }
          className="flex shrink-0 items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 text-[8.5px] font-semibold text-brand-700 transition-colors hover:bg-brand-100"
        >
          <Crosshair className="h-2.5 w-2.5" />
          Locate
        </button>
      </div>
    </div>
  );
}

import { useMemo } from 'react';
import {
  Boxes,
  Clock,
  Crosshair,
  DoorOpen,
  Forklift,
  PackageCheck,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import type { Overview, SelectionKind } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { useWarehouseStore } from '@/stores/warehouse';
import { cn } from '@/lib/utils';

interface InspectorPanelProps {
  overview?: Overview;
  className?: string;
}

const KIND_META: Record<
  SelectionKind,
  { label: string; icon: typeof Warehouse; accentClass: string }
> = {
  warehouse: { label: 'Warehouse Site', icon: Warehouse, accentClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  dock: { label: 'Dock Bay', icon: DoorOpen, accentClass: 'text-sky-400 bg-sky-500/10 border-sky-500/30' },
  truck: { label: 'Fleet Truck', icon: Truck, accentClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  forklift: { label: 'Industrial Forklift', icon: Forklift, accentClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  shipment: { label: 'Active Shipment', icon: PackageCheck, accentClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  inventory: { label: 'Inventory Pallet', icon: Boxes, accentClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
};

function formatTimeOnly(isoString: string) {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return isoString;
  }
}

export function InspectorPanel({ className }: InspectorPanelProps) {
  const selection = useSceneStore((state) => state.selection);
  const closeInspector = useSceneStore((state) => state.closeInspector);
  const focusSelection = useSceneStore((state) => state.focusSelection);

  // Subscribe to live simulation tick in Zustand
  useWarehouseStore((state) => state.lastTick);
  const getItemLiveStatus = useWarehouseStore((state) => state.getItemLiveStatus);

  const liveStatus = useMemo(() => {
    if (!selection) return null;
    return getItemLiveStatus(selection.kind, selection.id);
  }, [selection, getItemLiveStatus]);

  if (!selection || !liveStatus) {
    return (
      <div
        className={cn(
          'rounded-2xl border border-zinc-800 bg-[#0f172a]/95 p-4 shadow-2xl backdrop-blur-xl',
          className
        )}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/80 text-amber-500">
            <Crosshair className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-500">
              Live Inspector
            </p>
            <h2 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-zinc-100">
              Select an object
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
              Click any truck, forklift, bay, pallet, or building to inspect live telemetry.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const meta = KIND_META[selection.kind] || KIND_META.truck;
  const Icon = meta.icon;

  return (
    <div
      className={cn(
        'rounded-2xl border border-amber-500/20 bg-[#0b1120]/95 p-4 text-zinc-100 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-2xl',
        className
      )}
    >
      {/* Top Header */}
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            meta.accentClass
          )}
        >
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-500">
              {meta.label}
            </span>
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
            </span>
          </div>
          <h2 className="mt-0.5 truncate text-[16px] font-bold tracking-tight text-white">
            {liveStatus.name}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => focusSelection(selection)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/80 text-zinc-400 transition-colors hover:border-amber-500/50 hover:text-amber-400"
            aria-label="Locate in yard"
            title="Locate object in yard"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={closeInspector}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/80 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-white"
            aria-label="Close inspector"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Status Banner (Name, State, Current Shipment, Last Update) */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-2.5">
        <div>
          <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
            Live State
          </span>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
            <span className="text-[12px] font-bold tracking-wide text-amber-400">
              {liveStatus.state}
            </span>
          </div>
        </div>

        <div>
          <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
            Last Update
          </span>
          <div className="mt-0.5 flex items-center gap-1 text-[11px] font-mono text-zinc-300">
            <Clock className="h-3 w-3 text-zinc-400" />
            <span>{formatTimeOnly(liveStatus.lastUpdate)}</span>
          </div>
        </div>

        <div className="col-span-2 border-t border-zinc-800/60 pt-2">
          <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
            Current Shipment
          </span>
          <p className="mt-0.5 truncate text-[11.5px] font-medium text-zinc-200">
            {liveStatus.currentShipment || 'No shipment assigned'}
          </p>
        </div>
      </div>

      {/* Telemetry Detail Rows */}
      {liveStatus.details ? (
        <div className="mt-3 space-y-1.5 border-t border-zinc-800/80 pt-2.5">
          {Object.entries(liveStatus.details).map(([key, val]) => (
            <div
              key={key}
              className="flex items-center justify-between text-[11px] py-0.5"
            >
              <span className="text-zinc-400">{key}</span>
              <span className="font-semibold text-zinc-200 font-mono">{String(val)}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

import { AlertTriangle, Filter, Truck } from 'lucide-react';
import { useWarehouseStore, type TruckFilter } from '@/stores/warehouse';
import { cn } from '@/lib/utils';
import type { TruckStatus } from '@/data';

const TRUCK_STATUSES: Array<{ value: TruckFilter; label: string }> = [
  { value: 'all', label: 'All Trucks' },
  { value: 'loading', label: 'Loading' },
  { value: 'unloading', label: 'Unloading' },
  { value: 'en_route', label: 'En Route' },
  { value: 'on_site', label: 'On Site' },
  { value: 'delayed', label: 'Delayed' },
];

export function FilterBar({ className }: { className?: string }) {
  const delayedOnly = useWarehouseStore((state) => state.delayedOnly);
  const setDelayedOnly = useWarehouseStore((state) => state.setDelayedOnly);
  const truckStatusFilter = useWarehouseStore((state) => state.truckStatusFilter);
  const setTruckStatusFilter = useWarehouseStore((state) => state.setTruckStatusFilter);

  return (
    <div
      className={cn(
        'pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-[#0b1120]/90 p-1.5 shadow-xl backdrop-blur-xl',
        className
      )}
    >
      <div className="flex items-center gap-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-amber-500">
        <Filter className="h-3 w-3" />
        <span>Filters</span>
      </div>

      <div className="h-4 w-px bg-zinc-800" />

      {/* Delayed shipments toggle */}
      <button
        type="button"
        onClick={() => setDelayedOnly(!delayedOnly)}
        className={cn(
          'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all',
          delayedOnly
            ? 'border-amber-500 bg-amber-500/20 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
            : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
        )}
      >
        <AlertTriangle className={cn('h-3.5 w-3.5', delayedOnly ? 'text-amber-400' : 'text-zinc-500')} />
        <span>Delayed Shipments Only</span>
      </button>

      <div className="h-4 w-px bg-zinc-800" />

      {/* Truck status filter pills */}
      <div className="flex items-center gap-1">
        <Truck className="ml-1 h-3.5 w-3.5 text-zinc-500" />
        {TRUCK_STATUSES.map((status) => {
          const active = truckStatusFilter === status.value;
          return (
            <button
              key={status.value}
              type="button"
              onClick={() => setTruckStatusFilter(status.value as TruckFilter)}
              className={cn(
                'rounded-lg px-2 py-0.5 text-[10.5px] font-medium transition-all',
                active
                  ? 'bg-amber-500 font-bold text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200'
              )}
            >
              {status.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

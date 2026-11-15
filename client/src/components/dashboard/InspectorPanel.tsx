import type { ReactNode } from 'react';
import {
  Boxes,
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
import {
  cn,
  formatCurrency,
  formatDateTime,
  formatEta,
  formatNumber,
  formatPercent,
  capitalize,
} from '@/lib/utils';

interface InspectorPanelProps {
  overview: Overview;
  className?: string;
}

const KIND_META: Record<
  SelectionKind,
  { label: string; icon: typeof Warehouse; className: string }
> = {
  warehouse: { label: 'Site', icon: Warehouse, className: 'bg-brand-50 text-brand-600' },
  dock: { label: 'Dock', icon: DoorOpen, className: 'bg-violet-50 text-violet-600' },
  truck: { label: 'Truck', icon: Truck, className: 'bg-sky-50 text-sky-600' },
  forklift: { label: 'Forklift', icon: Forklift, className: 'bg-amber-50 text-amber-500' },
  shipment: { label: 'Shipment', icon: PackageCheck, className: 'bg-brand-50 text-brand-600' },
  inventory: { label: 'Pallet', icon: Boxes, className: 'bg-amber-50 text-amber-500' },
};

const GREEN = new Set(['available', 'delivered', 'on_site', 'active', 'staged', 'idle']);
const BLUE = new Set(['en_route', 'in_transit', 'picking', 'moving', 'picked']);
const RED = new Set(['delayed', 'maintenance', 'critical']);

function statusTone(status: string) {
  if (GREEN.has(status)) return 'bg-emerald-50 text-emerald-600';
  if (BLUE.has(status)) return 'bg-sky-50 text-sky-600';
  if (RED.has(status)) return 'bg-rose-50 text-rose-600';
  return 'bg-ink-100 text-ink-500';
}

interface Row {
  label: string;
  value: ReactNode;
}

export function InspectorPanel({ overview, className }: InspectorPanelProps) {
  const selection = useSceneStore((state) => state.selection);
  const closeInspector = useSceneStore((state) => state.closeInspector);
  const focusSelection = useSceneStore((state) => state.focusSelection);

  const forklift =
    selection?.kind === 'forklift'
      ? overview.forklifts.find((item) => item.id === selection.id)
      : undefined;
  const truck =
    selection?.kind === 'truck'
      ? overview.trucks.find((item) => item.id === selection.id)
      : undefined;
  const dock =
    selection?.kind === 'dock'
      ? overview.docks.find((item) => item.id === selection.id)
      : undefined;
  const shipment =
    selection?.kind === 'shipment'
      ? overview.shipments.find((item) => item.id === selection.id)
      : undefined;
  const inventory =
    selection?.kind === 'inventory'
      ? overview.inventory.find((item) => item.id === selection.id)
      : undefined;
  const site = overview.site;

  if (!selection) {
    return (
      <div
        className={cn(
          'rounded-2xl bg-white p-4 shadow-[0_18px_40px_-24px_rgba(15,42,80,0.45)] ring-1 ring-white/70',
          className
        )}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-ink-400">
            <Crosshair className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-brand-600">Inspector</p>
            <h2 className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-ink-900">
              Nothing selected
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
              Click a pallet, truck, forklift, dock, or the warehouse to inspect it.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const meta = KIND_META[selection.kind];
  const Icon = meta.icon;

  let kicker = meta.label.toUpperCase();
  let title = site.name;
  let subtitle = `${site.code} · ${site.city}, ${site.region}`;
  let status: string = site.status;
  let statusLabel = capitalize(site.status);
  let location = `${site.code} · ${site.city}`;
  let rows: Row[] = [
    { label: 'Capacity', value: formatPercent(site.capacityPercent) },
    { label: 'Pallets', value: `${formatNumber(overview.summary.stockPallets)} / ${formatNumber(overview.summary.capacityPallets)}` },
    { label: 'Docks free', value: `${overview.summary.docksAvailable} / ${overview.summary.docksTotal}` },
    { label: 'Forklifts', value: `${overview.summary.forkliftsActive} / ${overview.summary.forkliftsTotal}` },
    { label: 'Active shipments', value: formatNumber(overview.summary.activeShipments) },
    { label: 'Low stock SKUs', value: formatNumber(overview.summary.lowStockCount) },
  ];

  if (inventory) {
    kicker = `PALLET · ${inventory.category.toUpperCase()}`;
    title = inventory.name;
    subtitle = `${inventory.sku} · ${inventory.pallets} pallets`;
    status = inventory.lowStock ? 'critical' : 'staged';
    statusLabel = inventory.lowStock ? 'Low stock' : 'Staged';
    location = `${site.code} · ${inventory.location}`;
    rows = [
      { label: 'Quantity', value: `${formatNumber(inventory.quantity)} units` },
      { label: 'Gross units', value: `${formatNumber(inventory.pallets * inventory.unitsPerPallet)} units` },
      { label: 'Location', value: inventory.location },
      { label: 'Fill rate', value: formatPercent(inventory.fillPercent, 0) },
      { label: 'Reorder point', value: `${formatNumber(inventory.reorderPoint)} units` },
      { label: 'Last counted', value: formatDateTime(inventory.lastCountedAt) },
    ];
  } else if (truck) {
    kicker = `TRUCK · ${truck.type.toUpperCase()}`;
    title = truck.code;
    subtitle = `${truck.carrier} · ${truck.plate}`;
    status = truck.status;
    statusLabel = capitalize(truck.status.replace('_', ' '));
    location = truck.dock ? `${truck.dock.label} · ${truck.dock.code}` : 'In yard';
    rows = [
      { label: 'Driver', value: truck.driver },
      { label: 'Carrier', value: truck.carrier },
      { label: 'Trailer', value: truck.trailer },
      { label: 'Dock', value: truck.dock?.label ?? 'Unassigned' },
      { label: 'Shipment', value: truck.shipment?.code ?? 'Unassigned' },
      { label: 'ETA', value: formatEta(truck.etaMinutes) },
    ];
  } else if (forklift) {
    kicker = `FORKLIFT · ${forklift.status.toUpperCase()}`;
    title = forklift.code;
    subtitle = `${forklift.name} · ${forklift.operator}`;
    status = forklift.status;
    statusLabel = capitalize(forklift.status);
    location = forklift.dock ? `${forklift.dock.label} · ${forklift.dock.code}` : 'Yard fleet';
    rows = [
      { label: 'Operator', value: forklift.operator },
      { label: 'Battery', value: `${Math.round(forklift.battery)}%` },
      { label: 'Speed', value: `${forklift.speed.toFixed(1)} m/s` },
      { label: 'Moves today', value: formatNumber(forklift.movesToday) },
      { label: 'Dock', value: forklift.dock?.label ?? 'Unassigned' },
      { label: 'Truck', value: forklift.assignedTruck?.code ?? 'None' },
    ];
  } else if (dock) {
    kicker = `DOCK · ${dock.code}`;
    title = dock.label;
    subtitle = dock.truck ? `${dock.truck.code} · ${dock.truck.carrier}` : 'Ready for next trailer';
    status = dock.status;
    statusLabel = capitalize(dock.status);
    location = `${site.code} · ${dock.truck ? dock.truck.code : 'Vacant bay'}`;
    rows = [
      { label: 'Status', value: capitalize(dock.status) },
      { label: 'Assigned truck', value: dock.truck?.code ?? 'None' },
      { label: 'Carrier', value: dock.truck?.carrier ?? '—' },
      { label: 'Shipment', value: dock.shipment?.code ?? '—' },
      { label: 'Site', value: site.name },
    ];
  } else if (shipment) {
    kicker = `SHIPMENT · ${shipment.priority.toUpperCase()}`;
    title = shipment.code;
    subtitle = `${shipment.customer} · ${shipment.carrier}`;
    status = shipment.status;
    statusLabel = capitalize(shipment.status.replace('_', ' '));
    location = `${shipment.origin} → ${shipment.destination}`;
    rows = [
      { label: 'Customer', value: shipment.customer },
      { label: 'Truck', value: shipment.truck?.code ?? 'Not assigned' },
      { label: 'Carrier', value: shipment.carrier },
      {
        label: 'ETA',
        value: formatEta(
          shipment.eta
            ? Math.max(0, Math.round((new Date(shipment.eta).getTime() - Date.now()) / 60_000))
            : null
        ),
      },
      { label: 'Value', value: formatCurrency(shipment.value) },
      { label: 'Lines', value: `${shipment.lines.length} SKU${shipment.lines.length === 1 ? '' : 's'}` },
    ];
  }

  return (
    <div
      className={cn(
        'rounded-2xl bg-white p-4 shadow-[0_18px_40px_-24px_rgba(15,42,80,0.45)] ring-1 ring-white/70',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', meta.className)}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[9px] font-bold uppercase tracking-[0.12em] text-brand-600">
            {kicker}
          </p>
          <h2 className="mt-0.5 truncate text-[17px] font-semibold leading-tight tracking-[-0.025em] text-ink-900">
            {title}
          </h2>
          <p className="mt-0.5 truncate text-[11px] text-ink-400">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => focusSelection(selection)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-500 transition-colors hover:bg-ink-50 hover:text-ink-800"
            aria-label="Locate in yard"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={closeInspector}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-500 transition-colors hover:bg-ink-50 hover:text-ink-800"
            aria-label="Close inspector"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 border-t border-ink-100 pt-2.5">
        <span
          className={cn(
            'shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold',
            statusTone(status)
          )}
        >
          {statusLabel}
        </span>
        <span className="min-w-0 truncate text-[11px] font-medium text-ink-600">{location}</span>
      </div>

      <div className="mt-0.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3 border-b border-ink-100/80 py-[7px] last:border-0"
          >
            <span className="shrink-0 text-[11px] text-ink-500">{row.label}</span>
            <span className="min-w-0 truncate text-right text-[11px] font-semibold text-ink-800">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

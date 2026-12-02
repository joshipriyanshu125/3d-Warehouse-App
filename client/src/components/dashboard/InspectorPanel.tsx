import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  Boxes,
  CircleAlert,
  Clock3,
  Crosshair,
  DoorOpen,
  Forklift,
  Gauge,
  Package,
  PackageCheck,
  Truck,
  UserRound,
  Warehouse,
  X,
  Zap,
} from 'lucide-react';
import type { Overview, SelectionKind } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { Panel } from '@/components/ui/panel';
import { StatusBadge } from '@/components/ui/status-badge';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import {
  cn,
  formatCurrency,
  formatEta,
  formatNumber,
  formatPercent,
  formatRelative,
  formatTime,
} from '@/lib/utils';

interface InspectorPanelProps {
  overview: Overview;
  className?: string;
}

const KIND_META: Record<
  SelectionKind,
  { label: string; icon: typeof Warehouse; className: string }
> = {
  warehouse: { label: 'Warehouse', icon: Warehouse, className: 'border-brand-100 bg-brand-50 text-brand-600' },
  dock: { label: 'Dock Bay', icon: DoorOpen, className: 'border-violet-100 bg-violet-50 text-violet-600' },
  truck: { label: 'Fleet Truck', icon: Truck, className: 'border-sky-100 bg-sky-50 text-sky-600' },
  forklift: { label: 'Forklift', icon: Forklift, className: 'border-amber-100 bg-amber-50 text-amber-600' },
  shipment: { label: 'Shipment', icon: PackageCheck, className: 'border-brand-100 bg-brand-50 text-brand-600' },
  inventory: { label: 'Pallet', icon: Boxes, className: 'border-emerald-100 bg-emerald-50 text-emerald-600' },
  charger: { label: 'Charger', icon: Zap, className: 'border-emerald-100 bg-emerald-50 text-emerald-600' },
};

function InfoRow({
  label,
  value,
  className,
}: {
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between gap-3 border-b border-ink-100/80 py-1.5 last:border-0', className)}>
      <span className="shrink-0 text-[10px] font-medium text-ink-400">{label}</span>
      <span className="min-w-0 truncate text-right text-[10.5px] font-semibold text-ink-800">{value}</span>
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  hint,
  className,
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn('rounded-xl border border-ink-100 bg-ink-50/55 px-2.5 py-2', className)}>
      <div className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        <Icon className="h-2.5 w-2.5" />
        {label}
      </div>
      <p className="tabular mt-1 text-[13px] font-semibold leading-none tracking-[-0.02em] text-ink-900">
        {value}
      </p>
      {hint ? <p className="mt-1 truncate text-[8.5px] font-medium text-ink-400">{hint}</p> : null}
    </div>
  );
}

function RouteBlock({
  origin,
  destination,
  progress,
  eta,
  status,
}: {
  origin: string;
  destination: string;
  progress: number;
  eta?: string | null;
  status?: string;
}) {
  return (
    <div className="rounded-xl border border-ink-100 bg-white/80 p-2.5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[7.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">From</p>
          <p className="mt-0.5 truncate text-[10px] font-semibold text-ink-700">{origin}</p>
        </div>
        <span className="mt-3 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-brand-100 bg-brand-50 text-brand-600">
          <ArrowRight className="h-2.5 w-2.5" />
        </span>
        <div className="min-w-0 flex-1 text-right">
          <p className="text-[7.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">To</p>
          <p className="mt-0.5 truncate text-[10px] font-semibold text-ink-700">{destination}</p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Progress
          value={progress}
          tone={status === 'delayed' ? 'rose' : status === 'delivered' ? 'emerald' : 'brand'}
          className="h-1.5"
        />
        <span className="tabular shrink-0 text-[8.5px] font-semibold text-ink-500">{progress}%</span>
        {eta ? (
          <span className="flex shrink-0 items-center gap-0.5 text-[8.5px] font-medium text-ink-400">
            <Clock3 className="h-2.5 w-2.5" />
            {eta}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function InspectorPanel({ overview, className }: InspectorPanelProps) {
  const selection = useSceneStore((state) => state.selection);
  const setSelection = useSceneStore((state) => state.setSelection);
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
  const isCharger = selection?.kind === 'charger';

  const chargingForklift = overview.forklifts.find((f) => f.status === 'charging');
  const nextForklift = chargingForklift ?? overview.forklifts.find((f) => f.status !== 'idle') ?? overview.forklifts[0];

  const meta = selection ? KIND_META[selection.kind] : null;

  const headerEyebrow = selection
    ? `${meta?.label.toUpperCase()} · ${overview.site.code}`
    : 'OBJECT INSPECTOR';

  const headerTitle = forklift
    ? forklift.code
    : truck
      ? truck.code
      : dock
        ? dock.label
        : shipment
          ? `#${shipment.code}`
          : inventory
            ? inventory.name
            : isCharger
              ? 'C1'
              : overview.site.name;

  const headerSubtitle = forklift
    ? `${forklift.operator} · ${forklift.name}`
    : truck
      ? `${truck.driver} · ${truck.plate}`
      : dock
        ? dock.truck
          ? `${dock.truck.code} · ${dock.truck.carrier}`
          : `Dock with leveler · ${dock.code}`
        : shipment
          ? `${shipment.customer} · ${shipment.carrier}`
          : inventory
            ? `${inventory.sku} · ${inventory.unitsPerPallet} units / pallet`
            : isCharger
              ? '48 V lithium-ion forklift charger'
              : `${overview.site.city}, ${overview.site.region} · ${overview.site.address}`;

  const status =
    forklift?.status ??
    truck?.status ??
    dock?.status ??
    shipment?.status ??
    (inventory ? (inventory.lowStock ? 'critical' : 'available') : isCharger ? (chargingForklift ? 'charging' : 'available') : 'active_site');

  const docksInUse = overview.summary.docksInUse ?? Math.max(0, overview.summary.docksTotal - overview.summary.docksAvailable);
  const activeForklift = overview.forklifts.find((f) => f.status === 'loading' || f.status === 'unloading') ?? overview.forklifts[0];

  return (
    <Panel className={cn('flex max-h-[calc(100dvh-16rem)] flex-col overflow-hidden rounded-2xl', className)}>
      <div className="shrink-0 border-b border-ink-100/80 px-3.5 pb-2.5 pt-3">
        {selection && meta ? (
          <div className="flex items-start gap-2.5">
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', meta.className)}>
              <meta.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                {headerEyebrow}
              </p>
              <h2 className="truncate text-[14.5px] font-semibold leading-tight tracking-[-0.02em] text-ink-900">
                {headerTitle}
              </h2>
              <p className="mt-0.5 truncate text-[9.5px] font-medium text-ink-400">{headerSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={closeInspector}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800"
              aria-label="Close inspector"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                Object inspector
              </p>
              <h2 className="mt-0.5 text-[13.5px] font-semibold tracking-[-0.015em] text-ink-900">
                Select an object
              </h2>
              <p className="mt-0.5 text-[9.5px] leading-relaxed text-ink-400">
                Click any truck, forklift, dock, charger, or pallet in the 3D yard.
              </p>
            </div>
            <button
              type="button"
              onClick={closeInspector}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800"
              aria-label="Close inspector"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {selection ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {status ? (
              <StatusBadge
                status={status}
                className="px-2 text-[9px]"
              />
            ) : null}
            {selection.kind === 'warehouse' ? (
              <span className="text-[9.5px] font-medium text-ink-500">
                {docksInUse} docked · {overview.summary.inboundTrucks} arriving · {overview.summary.activeShipments} active
              </span>
            ) : null}
            {truck ? (
              <Badge variant="outline" className="h-5 px-1.5 text-[8.5px] font-semibold capitalize">
                {truck.type}
              </Badge>
            ) : null}
            {shipment ? (
              <Badge
                variant={shipment.priority === 'critical' ? 'danger' : shipment.priority === 'high' ? 'warning' : 'secondary'}
                className="h-5 px-1.5 text-[8.5px] font-semibold capitalize"
              >
                {shipment.priority}
              </Badge>
            ) : null}
            {inventory?.lowStock ? (
              <Badge variant="danger" className="h-5 px-1.5 text-[8.5px] font-semibold">
                <CircleAlert className="h-2.5 w-2.5" />
                Low stock
              </Badge>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
        {!selection ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-ink-100 bg-ink-50 text-ink-400">
              <Crosshair className="h-4 w-4" />
            </div>
            <p className="mt-2.5 text-[11px] font-semibold text-ink-700">Explore the yard</p>
            <p className="mt-1 max-w-[220px] text-[9.5px] leading-relaxed text-ink-400">
              Click any vehicle, bay, charger, or pallet to view live operational telemetry.
            </p>
          </div>
        ) : null}

        {forklift ? (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between pb-1">
                <span className="text-[9px] font-semibold text-ink-500">Battery</span>
                <span className="tabular text-[9.5px] font-semibold text-ink-700">
                  {Math.round(forklift.battery)}%
                </span>
              </div>
              <Progress
                value={forklift.battery}
                tone={forklift.battery < 30 ? 'rose' : forklift.battery < 50 ? 'amber' : 'emerald'}
                className="h-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                icon={BatteryCharging}
                label="Battery"
                value={`${Math.round(forklift.battery)}%`}
                hint={forklift.battery < 30 ? 'Charge soon' : 'Healthy reserve'}
              />
              <MiniStat
                icon={Gauge}
                label="Speed"
                value={`${forklift.speed.toFixed(1)} m/s`}
                hint={`${forklift.movesToday} moves today`}
              />
            </div>

            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-1">
              <div className="flex items-center gap-2 border-b border-ink-100/80 py-1.5">
                <Avatar name={forklift.operator} color="#F59E0B" size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10.5px] font-semibold text-ink-800">{forklift.operator}</p>
                  <p className="text-[8.5px] text-ink-400">Assigned operator</p>
                </div>
                <UserRound className="h-3 w-3 text-ink-300" />
              </div>
              <InfoRow
                label="Carrying"
                value={
                  ['loading', 'unloading', 'moving'].includes(forklift.status)
                    ? `Pallet · ${forklift.assignedTruck?.code ?? 'Staged cargo'}`
                    : 'Empty'
                }
              />
              <InfoRow label="Moves today" value={`${forklift.movesToday}`} />
              <InfoRow label="Dock" value={forklift.dock ? `${forklift.dock.label} · ${forklift.dock.code}` : 'Yard apron'} />
              <InfoRow label="Charger" value="C1" />
              <InfoRow label="Site" value={overview.site.name} />
            </div>
          </div>
        ) : null}

        {truck ? (
          <div className="space-y-3">
            <RouteBlock
              origin={truck.origin}
              destination={truck.destination}
              progress={truck.progress}
              eta={formatEta(truck.etaMinutes)}
              status={truck.status}
            />
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                icon={Clock3}
                label="ETA"
                value={formatEta(truck.etaMinutes)}
                hint={truck.dock?.label ?? 'In yard / approach'}
              />
              <MiniStat
                icon={Gauge}
                label="Progress"
                value={`${truck.progress}%`}
                hint={truck.type === 'inbound' ? 'Inbound freight' : 'Outbound freight'}
              />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-1">
              <InfoRow label="Shipment" value={truck.shipment ? `#${truck.shipment.code}` : 'Unassigned'} />
              <InfoRow label="Carrier" value={truck.carrier} />
              <InfoRow label="Driver" value={truck.driver} />
              <InfoRow label="Bay" value={truck.dock ? `${truck.dock.label} · ${truck.dock.code}` : 'Approach lane'} />
              <InfoRow label="Trailer" value={truck.trailer} />
              <InfoRow label="Site" value={overview.site.name} />
            </div>
            {truck.notes ? (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-2.5 py-2">
                <p className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-amber-700">
                  <CircleAlert className="h-2.5 w-2.5" />
                  Dispatch note
                </p>
                <p className="mt-1 text-[9.5px] leading-relaxed text-amber-900/80">{truck.notes}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {dock ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat icon={DoorOpen} label="Bay" value={dock.label} hint={dock.code} />
              <MiniStat
                icon={Clock3}
                label={dock.truck ? 'Progress' : 'Status'}
                value={dock.truck ? `${dock.truck.progress}%` : dock.status === 'available' ? 'Ready' : 'Maintenance'}
                hint={dock.truck ? dock.truck.code : dock.status}
              />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-1">
              <InfoRow label="Dock status" value={<StatusBadge status={dock.status} className="px-1.5 text-[8px]" />} />
              <InfoRow label="Truck" value={dock.truck?.code ?? 'None'} />
              <InfoRow label="Carrier" value={dock.truck?.carrier ?? '—'} />
              <InfoRow label="Shipment" value={dock.shipment ? `#${dock.shipment.code}` : '—'} />
              <InfoRow label="Site" value={overview.site.name} />
            </div>
            {dock.truck ? (
              <div>
                <div className="flex items-center justify-between pb-1">
                  <span className="text-[9px] font-semibold text-ink-500">Operation progress</span>
                  <span className="tabular text-[9.5px] font-semibold text-ink-700">{dock.truck.progress}%</span>
                </div>
                <Progress
                  value={dock.truck.progress}
                  tone={dock.truck.type === 'inbound' ? 'sky' : 'brand'}
                  className="h-1.5"
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {isCharger ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-ink-500">
                  {chargingForklift
                    ? `Charging ${chargingForklift.code} (${Math.round(chargingForklift.battery)}%)`
                    : nextForklift
                      ? `${nextForklift.code} is active · ${nextForklift.status}`
                      : 'Charger bay ready'}
                </span>
                <span className="tabular text-[10px] font-semibold text-emerald-600">
                  {chargingForklift ? `${Math.round(chargingForklift.battery)}%` : 'Free'}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-1">
              <InfoRow
                label="Forklift"
                value={
                  nextForklift ? (
                    <button
                      type="button"
                      onClick={() => focusSelection({ kind: 'forklift', id: nextForklift.id })}
                      className="text-brand-600 hover:underline"
                    >
                      {nextForklift.code} · battery {Math.round(nextForklift.battery)}%
                    </button>
                  ) : (
                    'None'
                  )
                }
              />
              <InfoRow label="Sessions today" value="6" />
              <InfoRow label="Energy today" value="61.1 kWh" />
              <InfoRow label="Charge rate" value="8% / min · 48V" />
              <InfoRow label="Site" value={overview.site.name} />
            </div>
          </div>
        ) : null}

        {shipment ? (
          <div className="space-y-3">
            <RouteBlock
              origin={shipment.origin}
              destination={shipment.destination}
              progress={shipment.progress}
              eta={formatEta(
                shipment.eta
                  ? Math.max(0, Math.round((new Date(shipment.eta).getTime() - Date.now()) / 60_000))
                  : null
              )}
              status={shipment.status}
            />
            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-2">
              {shipment.stages.map((stage, index) => (
                <div key={`${stage.key}-${index}`} className="relative flex gap-2 pb-2 last:pb-0">
                  {index < shipment.stages.length - 1 ? (
                    <span className="absolute left-[3.5px] top-2.5 h-full w-px bg-ink-100" />
                  ) : null}
                  <span
                    className={cn(
                      'relative z-10 mt-0.5 h-[8px] w-[8px] shrink-0 rounded-full',
                      stage.status === 'done'
                        ? 'bg-emerald-500'
                        : stage.status === 'active'
                          ? 'bg-brand-500 ring-2 ring-brand-100'
                          : stage.status === 'late'
                            ? 'bg-rose-500'
                            : 'border border-ink-300 bg-white'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9.5px] font-medium text-ink-700">{stage.label}</span>
                      <span className="tabular shrink-0 text-[8.5px] text-ink-400">
                        {stage.status === 'upcoming' && stage.eta
                          ? `ETA ${formatTime(stage.eta)}`
                          : stage.at
                            ? formatTime(stage.at)
                            : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-1">
              <InfoRow label="Truck" value={shipment.truck?.code ?? 'Not assigned'} />
              <InfoRow label="Carrier" value={shipment.carrier} />
              <InfoRow label="Value" value={formatCurrency(shipment.value)} />
              <InfoRow label="Site" value={overview.site.name} />
            </div>
          </div>
        ) : null}

        {inventory ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat icon={Package} label="Quantity" value={`${formatNumber(inventory.quantity)} units`} />
              <MiniStat
                icon={Boxes}
                label="Pallets"
                value={`${formatNumber(inventory.pallets)} pallets`}
                hint={`${inventory.unitsPerPallet} / pallet`}
              />
            </div>
            <div>
              <div className="flex items-center justify-between pb-1">
                <span className="text-[9px] font-semibold text-ink-500">Stock health</span>
                <span className="tabular text-[9.5px] font-semibold text-ink-700">
                  {formatPercent(inventory.fillPercent, 0)}
                </span>
              </div>
              <Progress
                value={inventory.fillPercent}
                tone={inventory.lowStock ? 'rose' : inventory.fillPercent < 40 ? 'amber' : 'emerald'}
                className="h-1.5"
              />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-1">
              <InfoRow label="SKU" value={inventory.sku} />
              <InfoRow label="Category" value={inventory.category} />
              <InfoRow label="Location" value={`${overview.site.code} · ${inventory.location}`} />
              <InfoRow label="Reorder point" value={`${formatNumber(inventory.reorderPoint)} units`} />
              <InfoRow label="Last counted" value={formatRelative(inventory.lastCountedAt)} />
              <InfoRow label="Site" value={overview.site.name} />
            </div>
            <Link
              to="/inventory"
              className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-ink-200 bg-white text-[10px] font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              Open inventory ledger
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        ) : null}

        {selection?.kind === 'warehouse' ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-2.5">
                <p className="text-[9px] font-medium text-ink-400">Stock on hand</p>
                <p className="tabular mt-1 text-[13px] font-semibold text-ink-900">
                  {formatNumber(overview.summary.stockPallets)} / {formatNumber(overview.summary.capacityPallets)}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Progress
                    value={overview.site.capacityPercent}
                    tone={overview.site.capacityPercent > 88 ? 'amber' : 'brand'}
                    className="h-1.5 flex-1"
                  />
                  <span className="tabular text-[8.5px] font-semibold text-ink-500">
                    {Math.round(overview.site.capacityPercent)}%
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-2.5">
                <p className="text-[9px] font-medium text-ink-400">Truck bays</p>
                <p className="tabular mt-1 text-[15px] font-semibold text-ink-900">
                  {docksInUse}/{overview.summary.docksTotal}
                </p>
                <p className="mt-1 text-[8.5px] font-medium text-ink-400">
                  {overview.summary.docksAvailable} available
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-2">
                <p className="text-[8.5px] font-medium text-ink-400">Outbound today</p>
                <p className="tabular mt-0.5 text-[12px] font-semibold text-ink-900">
                  {overview.summary.outboundToday ?? 18} trucks
                </p>
              </div>
              <div className="rounded-xl border border-ink-100 bg-white/80 px-2.5 py-2">
                <p className="text-[8.5px] font-medium text-ink-400">Put-aways today</p>
                <p className="tabular mt-0.5 text-[12px] font-semibold text-ink-900">
                  {overview.summary.putawaysToday ?? 19} pallets
                </p>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-ink-700">Inventory</span>
                <Link to="/inventory" className="text-[9px] font-semibold text-brand-600 hover:underline">
                  View all
                </Link>
              </div>
              <div className="space-y-1 rounded-xl border border-ink-100 bg-white/80 p-1.5">
                {[...overview.inventory]
                  .sort((a, b) => Number(b.lowStock) - Number(a.lowStock))
                  .slice(0, 4)
                  .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => focusSelection({ kind: 'inventory', id: item.id })}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors hover:bg-ink-50"
                  >
                    <span className="min-w-0 flex-1 truncate text-[10px] font-medium text-ink-800">
                      {item.name}
                    </span>
                    <span className="tabular text-[10px] font-semibold text-ink-700">
                      {formatNumber(item.quantity)}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[8px] font-semibold',
                        item.lowStock
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      )}
                    >
                      {item.lowStock ? 'Low Stock' : 'In Stock'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {activeForklift ? (
              <button
                type="button"
                onClick={() => focusSelection({ kind: 'forklift', id: activeForklift.id })}
                className="flex w-full items-center gap-2 rounded-xl border border-ink-100 bg-ink-50/70 px-2.5 py-2 text-left transition-colors hover:border-brand-200 hover:bg-white"
              >
                <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold text-brand-700">
                  {activeForklift.code}
                </span>
                <span className="min-w-0 flex-1 truncate text-[9.5px] font-medium text-ink-600">
                  {activeForklift.assignedTruck
                    ? `${activeForklift.status} ${activeForklift.assignedTruck.code} at ${activeForklift.dock?.label ?? 'yard'}`
                    : `${activeForklift.operator} · ${activeForklift.status}`}
                </span>
                <Progress
                  value={activeForklift.battery}
                  tone={activeForklift.battery < 30 ? 'rose' : 'emerald'}
                  className="h-1 w-10 shrink-0"
                />
                <span className="tabular text-[8.5px] font-semibold text-ink-600">
                  {Math.round(activeForklift.battery)}%
                </span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {selection ? (
        <div className="shrink-0 border-t border-ink-100/80 px-3.5 py-2">
          <button
            type="button"
            onClick={() => focusSelection(selection)}
            className="flex h-7 w-full items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 text-[9.5px] font-semibold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-100"
          >
            <Crosshair className="h-3 w-3" />
            Center in yard
          </button>
        </div>
      ) : null}
    </Panel>
  );
}

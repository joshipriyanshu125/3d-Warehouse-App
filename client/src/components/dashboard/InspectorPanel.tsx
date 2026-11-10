import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  Boxes,
  CalendarClock,
  CircleAlert,
  Clock3,
  Crosshair,
  DoorOpen,
  Forklift,
  Gauge,
  MapPin,
  Package,
  PackageCheck,
  Route,
  Truck,
  UserRound,
  Warehouse,
  X,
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
  warehouse: { label: 'Warehouse site', icon: Warehouse, className: 'border-brand-100 bg-brand-50 text-brand-600' },
  dock: { label: 'Dock', icon: DoorOpen, className: 'border-violet-100 bg-violet-50 text-violet-600' },
  truck: { label: 'Truck', icon: Truck, className: 'border-sky-100 bg-sky-50 text-sky-600' },
  forklift: { label: 'Forklift', icon: Forklift, className: 'border-amber-100 bg-amber-50 text-amber-600' },
  shipment: { label: 'Shipment', icon: PackageCheck, className: 'border-brand-100 bg-brand-50 text-brand-600' },
  inventory: { label: 'Inventory item', icon: Boxes, className: 'border-emerald-100 bg-emerald-50 text-emerald-600' },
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
      <span className="shrink-0 text-[9.5px] font-medium text-ink-400">{label}</span>
      <span className="min-w-0 truncate text-right text-[10px] font-semibold text-ink-800">{value}</span>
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
    <div className={cn('rounded-xl border border-ink-100 bg-ink-50/50 px-2.5 py-2', className)}>
      <div className="flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        <Icon className="h-2.5 w-2.5" />
        {label}
      </div>
      <p className="mt-1 text-[13px] font-semibold leading-none tracking-[-0.02em] text-ink-900">
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-[8px] font-medium text-ink-400">{hint}</p> : null}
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
    <div className="rounded-xl border border-ink-100 bg-white/70 p-2.5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[7.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">From</p>
          <p className="mt-0.5 truncate text-[9.5px] font-semibold text-ink-700">{origin}</p>
        </div>
        <span className="mt-3 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-brand-100 bg-brand-50 text-brand-600">
          <ArrowRight className="h-2.5 w-2.5" />
        </span>
        <div className="min-w-0 flex-1 text-right">
          <p className="text-[7.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">To</p>
          <p className="mt-0.5 truncate text-[9.5px] font-semibold text-ink-700">{destination}</p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Progress
          value={progress}
          tone={status === 'delayed' ? 'rose' : status === 'delivered' ? 'emerald' : 'brand'}
          className="h-1"
        />
        <span className="tabular shrink-0 text-[8px] font-semibold text-ink-400">{progress}%</span>
        {eta ? (
          <span className="flex shrink-0 items-center gap-0.5 text-[8px] font-medium text-ink-400">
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

  const meta = selection ? KIND_META[selection.kind] : null;

  const headerTitle = forklift
    ? `${forklift.code} · ${forklift.name}`
    : truck
      ? `${truck.code} · ${truck.carrier}`
      : dock
        ? dock.label
        : shipment
          ? `${shipment.code} · ${shipment.customer}`
          : inventory
            ? `${inventory.sku} · ${inventory.name}`
            : overview.site.name;

  const headerSubtitle = forklift
    ? forklift.operator
    : truck
      ? `${truck.plate} · ${truck.type} freight`
      : dock
        ? dock.truck
          ? `${dock.truck.code} · ${dock.truck.carrier}`
          : `${dock.code} · ${dock.status}`
        : shipment
          ? `${shipment.carrier} · ${shipment.origin} → ${shipment.destination}`
          : inventory
            ? `${inventory.category} · ${inventory.location}`
            : `${overview.site.code} · ${overview.site.city}, ${overview.site.region}`;

  const status =
    forklift?.status ??
    truck?.status ??
    dock?.status ??
    shipment?.status ??
    (inventory ? (inventory.lowStock ? 'critical' : undefined) : overview.site.status);

  return (
    <Panel className={cn('flex h-full flex-col overflow-hidden', className)}>
      <div className="shrink-0 border-b border-ink-100/80 px-3.5 pb-2.5 pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-ink-400">
            Object inspector
          </p>
          <div className="flex items-center gap-1">
            <span className="flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 text-[7.5px] font-semibold uppercase tracking-[0.08em] text-emerald-700">
              <span className="h-1 w-1 rounded-full bg-emerald-500" />
              Linked
            </span>
            <button
              type="button"
              onClick={closeInspector}
              className="flex h-6 w-6 items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800"
              aria-label="Close inspector"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {selection && meta ? (
          <div className="mt-2 flex items-start gap-2.5">
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', meta.className)}>
              <meta.icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                {meta.label}
              </p>
              <h2 className="truncate text-[13px] font-semibold leading-tight tracking-[-0.015em] text-ink-900">
                {headerTitle}
              </h2>
              <p className="mt-0.5 truncate text-[9px] font-medium text-ink-400">{headerSubtitle}</p>
            </div>
          </div>
        ) : (
          <div className="mt-2.5">
            <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink-900">
              Nothing selected
            </h2>
            <p className="mt-0.5 text-[9px] leading-relaxed text-ink-400">
              Pick a truck, forklift, dock, or the warehouse in the yard to inspect live details.
            </p>
          </div>
        )}

        {selection ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {status ? <StatusBadge status={status} className="px-2 text-[9px]" /> : null}
            {truck ? (
              <Badge variant="outline" className="h-5 px-1.5 text-[8px] font-semibold capitalize">
                {truck.type}
              </Badge>
            ) : null}
            {shipment ? (
              <Badge
                variant={shipment.priority === 'critical' ? 'danger' : shipment.priority === 'high' ? 'warning' : 'secondary'}
                className="h-5 px-1.5 text-[8px] font-semibold capitalize"
              >
                {shipment.priority}
              </Badge>
            ) : null}
            {inventory?.lowStock ? (
              <Badge variant="danger" className="h-5 px-1.5 text-[8px] font-semibold">
                <CircleAlert className="h-2 w-2" />
                Below reorder
              </Badge>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
        {!selection ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-100 bg-ink-50 text-ink-400">
              <Crosshair className="h-5 w-5" />
            </div>
            <p className="mt-3 text-[11px] font-semibold text-ink-700">Explore the yard</p>
            <p className="mt-1 max-w-[220px] text-[9.5px] leading-relaxed text-ink-400">
              Click any object to see its status, telemetry, and current assignment. Use ⌘K to search
              across the whole network.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1">
              {['Docks', 'Trucks', 'Forklifts', 'Shipments'].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-ink-200 bg-white px-2 py-0.5 text-[8.5px] font-medium text-ink-500"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {forklift ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                icon={BatteryCharging}
                label="Battery"
                value={`${Math.round(forklift.battery)}%`}
                hint={forklift.battery < 30 ? 'Charge soon' : 'Healthy reserve'}
              />
              <MiniStat icon={Gauge} label="Speed" value={`${forklift.speed.toFixed(1)} m/s`} hint={`${forklift.movesToday} moves today`} />
            </div>
            <div>
              <div className="flex items-center justify-between pb-1">
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  Battery level
                </span>
                <span className="tabular text-[9px] font-semibold text-ink-600">{Math.round(forklift.battery)}%</span>
              </div>
              <Progress
                value={forklift.battery}
                tone={forklift.battery < 30 ? 'rose' : forklift.battery < 50 ? 'amber' : 'emerald'}
                className="h-1.5"
              />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-1.5">
              <div className="flex items-center gap-2 border-b border-ink-100/80 py-1.5">
                <Avatar name={forklift.operator} color="#F59E0B" size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-semibold text-ink-800">{forklift.operator}</p>
                  <p className="text-[8px] text-ink-400">Assigned operator</p>
                </div>
                <UserRound className="h-3 w-3 text-ink-300" />
              </div>
              <InfoRow
                label="Dock"
                value={forklift.dock ? `${forklift.dock.label} · ${forklift.dock.code}` : 'Unassigned'}
              />
              <InfoRow
                label="Assigned truck"
                value={forklift.assignedTruck?.code ?? 'None'}
              />
              <InfoRow label="Moves today" value={`${forklift.movesToday} moves`} />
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
              <MiniStat icon={Clock3} label="ETA" value={formatEta(truck.etaMinutes)} hint={`${truck.dock?.label ?? 'No dock'}`} />
              <MiniStat icon={Gauge} label="Load" value={`${truck.progress}%`} hint={truck.type === 'inbound' ? 'Unload progress' : 'Load progress'} />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-1.5">
              <InfoRow label="Driver" value={truck.driver} />
              <InfoRow label="Dock" value={truck.dock ? `${truck.dock.label} · ${truck.dock.code}` : 'In yard / en route'} />
              <InfoRow label="Shipment" value={truck.shipment?.code ?? 'Unassigned'} />
              <InfoRow label="Trailer" value={truck.trailer} />
              <InfoRow label="Plate" value={truck.plate} />
            </div>
            {truck.notes ? (
              <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 px-2.5 py-2">
                <p className="flex items-center gap-1 text-[8px] font-semibold uppercase tracking-[0.08em] text-amber-700">
                  <CircleAlert className="h-2.5 w-2.5" />
                  Dispatch note
                </p>
                <p className="mt-1 text-[9.5px] leading-relaxed text-amber-800/80">{truck.notes}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        {dock ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                icon={DoorOpen}
                label="Bay"
                value={dock.label}
                hint={dock.code}
              />
              <MiniStat
                icon={Clock3}
                label={dock.truck ? 'Load progress' : 'Availability'}
                value={dock.truck ? `${dock.truck.progress}%` : dock.status === 'available' ? 'Ready' : 'Down'}
                hint={dock.truck ? dock.truck.code : dock.status}
              />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-1.5">
              <InfoRow label="Dock status" value={<StatusBadge status={dock.status} className="px-1.5 text-[8px]" />} />
              <InfoRow label="Assigned truck" value={dock.truck?.code ?? 'None'} />
              <InfoRow label="Carrier" value={dock.truck?.carrier ?? '—'} />
              <InfoRow label="Shipment" value={dock.shipment?.code ?? '—'} />
            </div>
            {dock.truck ? (
              <div>
                <div className="flex items-center justify-between pb-1">
                  <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                    Truck progress
                  </span>
                  <span className="tabular text-[9px] font-semibold text-ink-600">
                    {dock.truck.progress}%
                  </span>
                </div>
                <Progress
                  value={dock.truck.progress}
                  tone={dock.truck.type === 'inbound' ? 'sky' : 'amber'}
                  className="h-1.5"
                />
              </div>
            ) : null}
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
            <div>
              <p className="pb-1.5 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                Shipment timeline
              </p>
              <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-2">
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
                        <span
                          className={cn(
                            'text-[9.5px]',
                            stage.status === 'active' || stage.status === 'late'
                              ? 'font-semibold text-ink-800'
                              : 'font-medium text-ink-600'
                          )}
                        >
                          {stage.label}
                        </span>
                        <span className="tabular shrink-0 text-[8px] text-ink-400">
                          {stage.status === 'upcoming' && stage.eta
                            ? `ETA ${formatTime(stage.eta)}`
                            : stage.at
                              ? formatTime(stage.at)
                              : '—'}
                        </span>
                      </div>
                      {stage.status === 'active' ? (
                        <p className="mt-0.5 text-[8px] font-medium text-brand-600">
                          In progress now
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-1.5">
              <InfoRow label="Truck" value={shipment.truck?.code ?? 'Not assigned'} />
              <InfoRow label="Carrier" value={shipment.carrier} />
              <InfoRow label="Value" value={formatCurrency(shipment.value)} />
              <InfoRow label="Lines" value={`${shipment.lines.length} SKU${shipment.lines.length === 1 ? '' : 's'}`} />
            </div>
            {shipment.lines.length ? (
              <div className="space-y-1">
                {shipment.lines.slice(0, 4).map((line) => (
                  <div
                    key={line.sku}
                    className="flex items-center justify-between gap-2 rounded-lg border border-ink-100 bg-white/60 px-2 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[9px] font-semibold text-ink-700">{line.name}</p>
                      <p className="text-[8px] font-medium text-ink-400">{line.sku}</p>
                    </div>
                    <span className="tabular shrink-0 text-[9px] font-semibold text-ink-600">
                      ×{formatNumber(line.qty)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {inventory ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                icon={Package}
                label="On hand"
                value={formatNumber(inventory.quantity)}
                hint="units"
              />
              <MiniStat
                icon={Boxes}
                label="Pallets"
                value={formatNumber(inventory.pallets)}
                hint={`${inventory.unitsPerPallet} units / pallet`}
              />
            </div>
            <div>
              <div className="flex items-center justify-between pb-1">
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  Stock health
                </span>
                <span className="tabular text-[9px] font-semibold text-ink-600">
                  {formatPercent(inventory.fillPercent, 0)}
                </span>
              </div>
              <Progress
                value={inventory.fillPercent}
                tone={inventory.lowStock ? 'rose' : inventory.fillPercent < 40 ? 'amber' : 'emerald'}
                className="h-1.5"
              />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-1.5">
              <InfoRow label="SKU" value={inventory.sku} />
              <InfoRow label="Category" value={inventory.category} />
              <InfoRow label="Location" value={inventory.location} />
              <InfoRow label="Reorder point" value={`${formatNumber(inventory.reorderPoint)} units`} />
              <InfoRow label="Last counted" value={formatRelative(inventory.lastCountedAt)} />
            </div>
            <Link
              to="/inventory"
              className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-ink-200 bg-white text-[9.5px] font-semibold text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-900"
            >
              Open inventory
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        ) : null}

        {selection?.kind === 'warehouse' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                icon={Gauge}
                label="Capacity"
                value={formatPercent(overview.site.capacityPercent)}
                hint={`${formatNumber(overview.summary.stockPallets)} pallets`}
              />
              <MiniStat
                icon={DoorOpen}
                label="Docks free"
                value={`${overview.summary.docksAvailable} / ${overview.summary.docksTotal}`}
                hint="Ready bays"
              />
            </div>
            <div>
              <div className="flex items-center justify-between pb-1">
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  Yard utilisation
                </span>
                <span className="tabular text-[9px] font-semibold text-ink-600">
                  {formatPercent(overview.site.capacityPercent)}
                </span>
              </div>
              <Progress
                value={overview.site.capacityPercent}
                tone={overview.site.capacityPercent > 88 ? 'amber' : 'brand'}
                className="h-1.5"
              />
            </div>
            <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-1.5">
              <InfoRow label="Site code" value={overview.site.code} />
              <InfoRow label="Address" value={overview.site.address} />
              <InfoRow label="City" value={`${overview.site.city}, ${overview.site.region}`} />
              <InfoRow label="Forklifts" value={`${overview.summary.forkliftsActive} active / ${overview.summary.forkliftsTotal}`} />
              <InfoRow label="Active shipments" value={formatNumber(overview.summary.activeShipments)} />
              <InfoRow label="Low stock SKUs" value={formatNumber(overview.summary.lowStockCount)} />
            </div>
            <Link
              to="/sites"
              className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-ink-200 bg-white text-[9.5px] font-semibold text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-900"
            >
              View site network
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        ) : null}
      </div>

      {selection ? (
        <div className="shrink-0 border-t border-ink-100/80 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => focusSelection(selection)}
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 text-[9.5px] font-semibold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-100"
          >
            <Crosshair className="h-3 w-3" />
            Center in yard
          </button>
        </div>
      ) : null}

      <div className="shrink-0 border-t border-ink-100/80 px-3.5 py-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-ink-400">
            <Activity className="h-2.5 w-2.5" />
            Site pulse
          </p>
          <Link to="/shipments" className="text-[8px] font-semibold text-brand-600 hover:text-brand-700">
            View logs
          </Link>
        </div>
        <div className="space-y-1">
          {overview.activity.slice(0, 3).map((item) => (
            <div key={item.id} className="flex items-start gap-1.5">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
              <p className="min-w-0 flex-1 truncate text-[8.5px] font-medium text-ink-500">
                <span className="font-semibold text-ink-700">{item.title}</span>
                <span className="text-ink-300"> · {formatRelative(item.createdAt)}</span>
              </p>
            </div>
          ))}
          {overview.activity.length === 0 ? (
            <p className="text-[8.5px] text-ink-400">No activity recorded yet.</p>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}

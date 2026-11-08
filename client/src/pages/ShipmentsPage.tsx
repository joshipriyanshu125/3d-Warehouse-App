import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  Crosshair,
  Download,
  MapPin,
  Package,
  PackageCheck,
  RefreshCw,
  Route,
  Search,
  Truck,
  X,
} from 'lucide-react';
import type { Shipment, ShipmentStatus } from '@/types';
import { api } from '@/lib/api';
import { downloadCsv } from '@/lib/csv';
import { useSiteStore } from '@/stores/site';
import { useSceneStore } from '@/stores/scene';
import { useCurrentSite } from '@/hooks/useCurrentSite';
import { useDebounce } from '@/hooks/useDebounce';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { PageHeader, PageShell, StatCard } from '@/components/layout/PageShell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress, type ProgressTone } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/status-badge';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  cn,
  formatCurrency,
  formatEta,
  formatNumber,
  formatSmartDate,
  formatTime,
} from '@/lib/utils';

type QueueFilter = 'all' | 'queued' | 'loading' | 'in_transit' | 'delayed' | 'delivered';

const FILTERS: { value: QueueFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'queued', label: 'Queued' },
  { value: 'loading', label: 'At dock' },
  { value: 'in_transit', label: 'In transit' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'delivered', label: 'Delivered' },
];

const STATUS_ORDER: Record<ShipmentStatus, number> = {
  loading: 0,
  in_transit: 1,
  delayed: 2,
  confirmed: 3,
  picked: 4,
  delivered: 5,
};

function matchesFilter(status: ShipmentStatus, filter: QueueFilter) {
  switch (filter) {
    case 'all':
      return true;
    case 'queued':
      return status === 'confirmed' || status === 'picked';
    case 'loading':
      return status === 'loading';
    case 'in_transit':
      return status === 'in_transit';
    case 'delayed':
      return status === 'delayed';
    case 'delivered':
      return status === 'delivered';
    default:
      return true;
  }
}

function priorityVariant(priority: Shipment['priority']) {
  if (priority === 'critical') return 'danger' as const;
  if (priority === 'high') return 'warning' as const;
  return 'secondary' as const;
}

function shipmentTone(status: ShipmentStatus): ProgressTone {
  if (status === 'delayed') return 'rose';
  if (status === 'delivered') return 'emerald';
  if (status === 'in_transit') return 'sky';
  if (status === 'loading') return 'amber';
  return 'brand';
}

function etaMinutes(shipment: Shipment) {
  if (!shipment.eta) return null;
  const diff = new Date(shipment.eta).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  return Math.max(0, Math.round(diff / 60_000));
}

function etaShort(shipment: Shipment) {
  if (shipment.status === 'delivered') return 'Delivered';
  const minutes = etaMinutes(shipment);
  return minutes == null ? 'Awaiting ETA' : formatEta(minutes);
}

function MetaCell({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-2">
      <div className="flex items-center gap-1 text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-400">
        <span className="[&>svg]:h-2.5 [&>svg]:w-2.5">{icon}</span>
        {label}
      </div>
      <p className="mt-1 truncate text-[11px] font-semibold text-ink-800">{value}</p>
      {hint ? <p className="mt-0.5 truncate text-[8.5px] font-medium text-ink-400">{hint}</p> : null}
    </div>
  );
}

function ShipmentDetail({
  shipment,
  onTrack,
  className,
}: {
  shipment: Shipment;
  onTrack: (shipment: Shipment) => void;
  className?: string;
}) {
  const minutes = etaMinutes(shipment);
  const totalUnits = shipment.lines.reduce((sum, line) => sum + line.qty, 0);

  return (
    <Panel className={cn('flex flex-col overflow-hidden', className)}>
      <div className="flex items-start gap-2.5 border-b border-ink-100/80 px-4 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
          <PackageCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[8px] font-semibold uppercase tracking-[0.15em] text-ink-400">
            Shipment record
          </p>
          <h2 className="mt-0.5 truncate text-[14px] font-semibold tracking-[-0.02em] text-ink-900">
            {shipment.code}
          </h2>
          <p className="truncate text-[10px] font-medium text-ink-400">{shipment.customer}</p>
        </div>
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={shipment.status} className="px-2 text-[9.5px]" />
          <Badge
            variant={priorityVariant(shipment.priority)}
            className="h-5 px-2 text-[9px] font-semibold capitalize"
          >
            {shipment.priority} priority
          </Badge>
          {shipment.status === 'delivered' && shipment.onTime != null ? (
            <Badge
              variant={shipment.onTime ? 'success' : 'danger'}
              className="h-5 px-2 text-[9px] font-semibold"
            >
              {shipment.onTime ? <CheckCircle2 className="h-2.5 w-2.5" /> : <Clock3 className="h-2.5 w-2.5" />}
              {shipment.onTime ? 'On time' : 'Late'}
            </Badge>
          ) : null}
        </div>

        <div className="mt-3 rounded-2xl border border-ink-100 bg-gradient-to-br from-ink-50/80 to-white p-3">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[7.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                <MapPin className="h-2.5 w-2.5" />
                Origin
              </p>
              <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink-800">
                {shipment.origin}
              </p>
            </div>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand-100 bg-white text-brand-600 shadow-sm">
              <ArrowRight className="h-3 w-3" />
            </span>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-[7.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                Destination
              </p>
              <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink-800">
                {shipment.destination}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <Progress
              value={shipment.progress}
              tone={shipmentTone(shipment.status)}
              className="h-1.5"
            />
            <span className="tabular shrink-0 text-[9px] font-semibold text-ink-500">
              {shipment.progress}%
            </span>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <MetaCell
            icon={<Route />}
            label="ETA"
            value={
              shipment.status === 'delivered'
                ? shipment.deliveredAt
                  ? formatSmartDate(shipment.deliveredAt)
                  : 'Delivered'
                : minutes == null
                  ? 'Awaiting dispatch'
                  : formatEta(minutes)
            }
            hint={
              shipment.status === 'delivered'
                ? 'Delivery complete'
                : shipment.eta
                  ? `Target ${formatTime(shipment.eta)}`
                  : undefined
            }
          />
          <MetaCell
            icon={<Truck />}
            label="Truck"
            value={shipment.truck?.code ?? 'Not assigned'}
            hint={shipment.truck?.carrier ?? shipment.carrier}
          />
          <MetaCell
            icon={<Package />}
            label="Freight value"
            value={formatCurrency(shipment.value)}
            hint={`${shipment.lines.length} manifest line${shipment.lines.length === 1 ? '' : 's'}`}
          />
          <MetaCell
            icon={<CalendarClock />}
            label="Carrier"
            value={shipment.carrier}
            hint={`${formatNumber(totalUnits)} units in this load`}
          />
        </div>

        {shipment.status === 'delivered' && shipment.deliveredAt ? (
          <div
            className={cn(
              'mt-2.5 flex items-center gap-2 rounded-xl border px-3 py-2',
              shipment.onTime === false
                ? 'border-rose-200/80 bg-rose-50 text-rose-700'
                : 'border-emerald-200/80 bg-emerald-50 text-emerald-700'
            )}
          >
            {shipment.onTime === false ? (
              <Clock3 className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-semibold">
                {shipment.onTime === false ? 'Delivered late' : 'Delivered on time'}
              </p>
              <p className="truncate text-[9px] font-medium opacity-75">
                {formatSmartDate(shipment.deliveredAt)} · signed at destination
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-3">
          <div className="flex items-center justify-between pb-1.5">
            <p className="text-[8px] font-semibold uppercase tracking-[0.13em] text-ink-400">
              Shipment timeline
            </p>
            <span className="text-[8.5px] font-medium text-ink-400">
              {shipment.stages.filter((stage) => stage.status === 'done').length}/
              {shipment.stages.length} complete
            </span>
          </div>
          <div className="rounded-xl border border-ink-100 bg-white/70 px-2.5 py-2">
            {shipment.stages.map((stage, index) => (
              <div key={`${stage.key}-${index}`} className="relative flex gap-2 pb-2.5 last:pb-0">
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
                    <span className="tabular shrink-0 text-[8px] font-medium text-ink-400">
                      {stage.status === 'upcoming' && stage.eta
                        ? `ETA ${formatTime(stage.eta)}`
                        : stage.at
                          ? formatTime(stage.at)
                          : '—'}
                    </span>
                  </div>
                  {stage.status === 'active' ? (
                    <p className="mt-0.5 text-[8px] font-medium text-brand-600">In progress now</p>
                  ) : stage.status === 'late' ? (
                    <p className="mt-0.5 text-[8px] font-medium text-rose-600">Running late</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between pb-1.5">
            <p className="text-[8px] font-semibold uppercase tracking-[0.13em] text-ink-400">
              Manifest
            </p>
            <span className="text-[8.5px] font-medium text-ink-400">
              {formatNumber(totalUnits)} units
            </span>
          </div>
          <div className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-white/70">
            {shipment.lines.map((line) => (
              <div key={line.sku} className="flex items-center gap-2 px-2.5 py-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-ink-100 bg-ink-50 text-ink-400">
                  <Package className="h-3 w-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[9.5px] font-semibold text-ink-700">{line.name}</p>
                  <p className="text-[8px] font-medium text-ink-400">{line.sku}</p>
                </div>
                <span className="tabular shrink-0 text-[9.5px] font-semibold text-ink-600">
                  ×{formatNumber(line.qty)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-ink-100/80 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => onTrack(shipment)}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 text-[10px] font-semibold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-100"
        >
          <Crosshair className="h-3.5 w-3.5" />
          {shipment.truck ? 'Locate truck in the live yard' : 'Open the live yard'}
        </button>
      </div>
    </Panel>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-1.5 p-2">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="rounded-xl border border-ink-100 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1.5">
              <div className="h-3 w-28 animate-pulse rounded bg-ink-100" />
              <div className="h-2.5 w-40 animate-pulse rounded bg-ink-100" />
            </div>
            <div className="h-5 w-16 animate-pulse rounded-full bg-ink-100" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="h-2.5 flex-1 animate-pulse rounded bg-ink-100" />
            <div className="h-2.5 w-12 animate-pulse rounded bg-ink-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShipmentsPage() {
  const navigate = useNavigate();
  const siteId = useSiteStore((state) => state.siteId);
  const { site } = useCurrentSite();
  const setPendingFocus = useSceneStore((state) => state.setPendingFocus);
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const debouncedSearch = useDebounce(search.trim().toLowerCase(), 200);

  const shipmentsQuery = useQuery({
    queryKey: ['shipments', siteId],
    queryFn: () => api.shipments.list(siteId as string),
    enabled: Boolean(siteId),
    staleTime: 20_000,
    refetchInterval: 120_000,
  });

  const shipments = useMemo(() => shipmentsQuery.data?.shipments ?? [], [shipmentsQuery.data]);

  const filtered = useMemo(() => {
    return shipments
      .filter((shipment) => matchesFilter(shipment.status, filter))
      .filter((shipment) => {
        if (!debouncedSearch) return true;
        const haystack = [
          shipment.code,
          shipment.customer,
          shipment.origin,
          shipment.destination,
          shipment.carrier,
          shipment.truck?.code ?? '',
          ...shipment.lines.map((line) => `${line.sku} ${line.name}`),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(debouncedSearch);
      })
      .sort((a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9));
  }, [shipments, filter, debouncedSearch]);

  const selected = useMemo(
    () => filtered.find((shipment) => shipment.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId]
  );

  useEffect(() => {
    if (!selected) setDetailOpen(false);
  }, [selected]);

  const activeShipments = shipments.filter((shipment) => shipment.status !== 'delivered');
  const atDock = shipments.filter((shipment) => shipment.status === 'loading').length;
  const inTransit = shipments.filter((shipment) => shipment.status === 'in_transit').length;
  const delayed = shipments.filter((shipment) => shipment.status === 'delayed').length;
  const activeValue = activeShipments.reduce((sum, shipment) => sum + shipment.value, 0);
  const hasFilters = Boolean(search.trim()) || filter !== 'all';

  function countFor(nextFilter: QueueFilter) {
    return shipments.filter((shipment) => matchesFilter(shipment.status, nextFilter)).length;
  }

  function choose(shipment: Shipment) {
    setSelectedId(shipment.id);
    if (!isDesktop) setDetailOpen(true);
  }

  function trackInYard(shipment: Shipment) {
    setPendingFocus({ kind: 'shipment', id: shipment.id });
    setDetailOpen(false);
    navigate('/');
    toast.success(`Locating ${shipment.code} in the yard`, {
      description: shipment.truck
        ? `${shipment.truck.code} · ${shipment.destination}`
        : `${site?.name ?? 'Warehouse'} · live operations view`,
    });
  }

  function exportCsv() {
    if (!filtered.length) {
      toast.error('There are no shipments to export.');
      return;
    }
    downloadCsv(
      `waretrack-shipments-${site?.code ?? 'site'}.csv`,
      [
        'Code',
        'Customer',
        'Status',
        'Priority',
        'Carrier',
        'Truck',
        'Origin',
        'Destination',
        'Value',
        'ETA',
        'Progress',
      ],
      filtered.map((shipment) => [
        shipment.code,
        shipment.customer,
        shipment.status,
        shipment.priority,
        shipment.carrier,
        shipment.truck?.code ?? '',
        shipment.origin,
        shipment.destination,
        shipment.value,
        shipment.eta ?? '',
        shipment.progress,
      ])
    );
    toast.success('Shipment queue exported', {
      description: `${filtered.length} shipments included in the CSV.`,
    });
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Shipment tracking"
        title="Shipments in motion"
        description={
          site ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: site.accent }} />
              <span className="font-semibold text-ink-700">{site.name}</span>
              <span className="text-ink-300">·</span>
              <span>{site.code}</span>
              <span className="text-ink-300">·</span>
              <span className="inline-flex items-center gap-1">
                <RefreshCw className="h-3 w-3" />
                Live status with 30-second yard sync
              </span>
            </span>
          ) : (
            'Every inbound and outbound shipment across the selected warehouse.'
          )
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => shipmentsQuery.refetch()}
              disabled={shipmentsQuery.isFetching}
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', shipmentsQuery.isFetching && 'animate-spin')}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!filtered.length}>
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <StatCard
          icon={<PackageCheck className="h-3.5 w-3.5" />}
          label="Active shipments"
          value={formatNumber(activeShipments.length)}
          hint={`${countFor('delivered')} delivered today`}
          tone="brand"
        />
        <StatCard
          icon={<Truck className="h-3.5 w-3.5" />}
          label="At the dock"
          value={formatNumber(atDock)}
          hint={atDock ? 'Loading or unloading now' : 'No trailers at dock'}
          tone="amber"
        />
        <StatCard
          icon={<Route className="h-3.5 w-3.5" />}
          label="In transit"
          value={formatNumber(inTransit)}
          hint={delayed ? `${delayed} delayed · needs attention` : 'All legs running on schedule'}
          tone={delayed ? 'rose' : 'sky'}
        />
        <StatCard
          icon={<CircleDollarSign className="h-3.5 w-3.5" />}
          label="Active freight value"
          value={formatCurrency(activeValue)}
          hint={`${shipments.length} records in this site ledger`}
          tone="emerald"
        />
      </div>

      <Panel className="mb-3 rounded-2xl px-3 py-2.5">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:max-w-[320px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search code, customer, destination, SKU…"
                className="h-9 pl-9 pr-8 text-[12px]"
                aria-label="Search shipments"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 transition-colors hover:text-ink-700"
                  aria-label="Clear shipment search"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>
            <span className="hidden shrink-0 text-[10px] font-medium text-ink-400 sm:block">
              {filtered.length} result{filtered.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1">
            {FILTERS.map((item) => {
              const active = item.value === filter;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[10.5px] font-semibold transition-all',
                    active
                      ? 'border-ink-900 bg-ink-900 text-white shadow-sm'
                      : 'border-ink-200 bg-white text-ink-500 hover:border-ink-300 hover:text-ink-800'
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      'tabular rounded px-1 py-0.5 text-[8px] font-bold leading-none',
                      active ? 'bg-white/20 text-white' : 'bg-ink-100 text-ink-400'
                    )}
                  >
                    {countFor(item.value)}
                  </span>
                </button>
              );
            })}
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilter('all');
                }}
                className="ml-1 shrink-0 text-[10px] font-semibold text-brand-600 hover:text-brand-700"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
      </Panel>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_430px]">
        <Panel className="overflow-hidden rounded-2xl">
          <div className="flex items-center gap-2.5 border-b border-ink-100/80 px-3.5 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
              <PackageCheck className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink-900">
                Shipment queue
              </h2>
              <p className="truncate text-[10px] font-medium text-ink-400">
                {shipmentsQuery.isFetching
                  ? 'Syncing live shipment status…'
                  : `${filtered.length} of ${shipments.length} shipments shown`}
              </p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50 px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.08em] text-emerald-700 sm:inline-flex">
              <span className="h-1 w-1 animate-pulse-soft rounded-full bg-emerald-500" />
              Live
            </span>
          </div>

          {shipmentsQuery.isError ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
                <CircleAlert className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[13px] font-semibold text-ink-800">
                Could not load shipments
              </p>
              <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-400">
                {shipmentsQuery.error instanceof Error
                  ? shipmentsQuery.error.message
                  : 'The shipment API is unavailable right now.'}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => shipmentsQuery.refetch()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
              </Button>
            </div>
          ) : shipmentsQuery.isLoading ? (
            <ListSkeleton />
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-100 bg-ink-50 text-ink-400">
                <Search className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[13px] font-semibold text-ink-800">No shipments match</p>
              <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-400">
                Try a different status, customer, destination, or SKU.
              </p>
              {hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setSearch('');
                    setFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="scrollbar-thin space-y-1.5 p-2">
              {filtered.map((shipment) => {
                const active = selected?.id === shipment.id;
                return (
                  <button
                    key={shipment.id}
                    type="button"
                    onClick={() => choose(shipment)}
                    className={cn(
                      'group w-full rounded-xl border p-2.5 text-left transition-all',
                      active
                        ? 'border-brand-200 bg-brand-50/45 shadow-sm'
                        : 'border-ink-100/90 bg-white/55 hover:border-ink-200 hover:bg-white'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[12px] font-semibold tracking-[-0.01em] text-ink-900">
                            {shipment.code}
                          </span>
                          <Badge
                            variant={priorityVariant(shipment.priority)}
                            className="h-[18px] px-1.5 text-[8px] font-semibold capitalize"
                          >
                            {shipment.priority}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-ink-500">
                          {shipment.customer}
                        </p>
                      </div>
                      <StatusBadge status={shipment.status} className="shrink-0 px-1.5 text-[9px]" />
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 text-[9.5px] font-medium text-ink-400">
                      <MapPin className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{shipment.origin}</span>
                      <ArrowRight className="h-2.5 w-2.5 shrink-0 text-ink-300" />
                      <span className="truncate">{shipment.destination}</span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <span className="hidden shrink-0 items-center gap-1 text-[8.5px] font-medium text-ink-400 sm:flex">
                        <Truck className="h-2.5 w-2.5" />
                        {shipment.truck?.code ?? 'No truck'}
                      </span>
                      <span className="hidden h-3 w-px bg-ink-200 sm:block" />
                      <Progress
                        value={shipment.progress}
                        tone={shipmentTone(shipment.status)}
                        className="h-1 flex-1"
                      />
                      <span className="tabular w-7 shrink-0 text-right text-[8.5px] font-semibold text-ink-400">
                        {shipment.progress}%
                      </span>
                      <span className="shrink-0 text-[8.5px] font-semibold text-ink-500">
                        {etaShort(shipment)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Panel>

        <div className="hidden lg:block">
          {selected ? (
            <ShipmentDetail
              shipment={selected}
              onTrack={trackInYard}
              className="sticky top-4 max-h-[calc(100dvh-6rem)]"
            />
          ) : (
            <Panel className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl px-6 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-100 bg-ink-50 text-ink-400">
                <PackageCheck className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[12px] font-semibold text-ink-700">No shipment selected</p>
              <p className="mt-1 max-w-[240px] text-[10px] leading-relaxed text-ink-400">
                Choose a shipment from the queue to inspect its route, timeline, and manifest.
              </p>
            </Panel>
          )}
        </div>
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[88dvh] max-w-xl overflow-hidden p-0" showClose>
          <DialogTitle className="sr-only">Shipment details</DialogTitle>
          {selected ? (
            <ShipmentDetail
              shipment={selected}
              onTrack={trackInYard}
              className="max-h-[88dvh] rounded-none border-0 shadow-none"
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}

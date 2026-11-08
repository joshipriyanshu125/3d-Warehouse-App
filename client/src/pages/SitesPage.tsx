import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CircleAlert,
  CircleGauge,
  Clock3,
  MapPin,
  PackageCheck,
  RefreshCw,
  Sparkles,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { Site } from '@/types';
import { queryClient } from '@/lib/queryClient';
import { useSiteStore } from '@/stores/site';
import { useCurrentSite } from '@/hooks/useCurrentSite';
import { PageHeader, PageShell, StatCard } from '@/components/layout/PageShell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/ui/status-badge';
import { Sparkline } from '@/components/ui/sparkline';
import { cn, formatNumber, formatPercent } from '@/lib/utils';

function siteStatusPill(site: Site) {
  if (site.status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-emerald-400" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
        </span>
        Live
      </span>
    );
  }
  return <StatusBadge status={site.status} className="px-2 text-[9px]" />;
}

function SiteMetric({
  icon,
  label,
  value,
  tone = 'text-ink-500',
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border border-ink-100/90 bg-white/65 px-2 py-1.5">
      <p className="flex items-center gap-1 text-[7.5px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        <span className={cn('[&>svg]:h-2.5 [&>svg]:w-2.5', tone)}>{icon}</span>
        <span className="truncate">{label}</span>
      </p>
      <p className="tabular mt-0.5 text-[12px] font-semibold leading-none text-ink-800">{value}</p>
    </div>
  );
}

export function SitesPage() {
  const navigate = useNavigate();
  const setSiteId = useSiteStore((state) => state.setSiteId);
  const { sites, siteId, sitesQuery } = useCurrentSite();

  const totalCapacity = sites.reduce((sum, site) => sum + site.capacityPallets, 0);
  const totalPallets = sites.reduce((sum, site) => sum + site.usedPallets, 0);
  const totalTrucks = sites.reduce((sum, site) => sum + (site.trucksOnSite ?? 0), 0);
  const totalActiveShipments = sites.reduce((sum, site) => sum + (site.activeShipments ?? 0), 0);
  const totalLowStock = sites.reduce((sum, site) => sum + (site.lowStockCount ?? 0), 0);
  const totalUnits = sites.reduce((sum, site) => sum + (site.stockUnits ?? 0), 0);
  const networkCapacity = totalCapacity ? (totalPallets / totalCapacity) * 100 : 0;
  const totalDeliveries = sites.reduce((sum, site) => sum + (site.stats?.totalDeliveries ?? 0), 0);
  const onTimeDeliveries = sites.reduce(
    (sum, site) => sum + (site.stats?.onTimeDeliveries ?? 0),
    0
  );
  const networkOtd = totalDeliveries ? (onTimeDeliveries / totalDeliveries) * 100 : 0;

  function openSite(site: Site) {
    setSiteId(site.id);
    queryClient.invalidateQueries({ queryKey: ['overview'] });
    navigate('/');
    toast.success(`Opening ${site.name}`, {
      description: `${site.code} · ${site.city}, ${site.region}`,
    });
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Site network"
        title="Warehouse network"
        description={
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink-700">{sites.length} connected facilities</span>
            <span className="text-ink-300">·</span>
            <span>{formatNumber(totalPallets)} pallets under management</span>
            <span className="text-ink-300">·</span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-brand-500" />
              Live yard intelligence across the network
            </span>
          </span>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => sitesQuery.refetch()}
              disabled={sitesQuery.isFetching}
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', sitesQuery.isFetching && 'animate-spin')}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                const current = sites.find((site) => site.id === siteId) ?? sites[0];
                if (current) openSite(current);
              }}
              disabled={!sites.length}
            >
              <Warehouse className="h-3.5 w-3.5" />
              Open current yard
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <StatCard
          icon={<Warehouse className="h-3.5 w-3.5" />}
          label="Sites online"
          value={formatNumber(sites.length)}
          hint={`${formatNumber(totalTrucks)} trucks on site right now`}
          tone="brand"
        />
        <StatCard
          icon={<Boxes className="h-3.5 w-3.5" />}
          label="Network stock"
          value={formatNumber(totalPallets)}
          hint={`${formatNumber(totalUnits)} units across the network`}
          tone="sky"
        />
        <StatCard
          icon={<CircleGauge className="h-3.5 w-3.5" />}
          label="Capacity used"
          value={formatPercent(networkCapacity)}
          hint={`${formatNumber(totalCapacity)} pallet positions available`}
          tone={networkCapacity > 88 ? 'amber' : 'violet'}
        />
        <StatCard
          icon={<PackageCheck className="h-3.5 w-3.5" />}
          label="Active shipments"
          value={formatNumber(totalActiveShipments)}
          hint={`${formatPercent(networkOtd)} on-time delivery · ${totalLowStock} low stock`}
          tone={totalLowStock ? 'rose' : 'emerald'}
        />
      </div>

      {sitesQuery.isError ? (
        <Panel className="flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
            <CircleAlert className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-ink-800">
            Could not load the site network
          </p>
          <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-400">
            {sitesQuery.error instanceof Error
              ? sitesQuery.error.message
              : 'The sites API is unavailable right now.'}
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => sitesQuery.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </Button>
        </Panel>
      ) : sitesQuery.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Panel key={index} className="rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <span className="h-10 w-10 animate-pulse rounded-xl bg-ink-100" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-40 animate-pulse rounded bg-ink-100" />
                  <div className="h-2.5 w-28 animate-pulse rounded bg-ink-100" />
                </div>
              </div>
              <div className="mt-4 h-16 animate-pulse rounded-xl bg-ink-100" />
              <div className="mt-3 grid grid-cols-2 gap-2">
                {Array.from({ length: 4 }).map((__, cell) => (
                  <div key={cell} className="h-10 animate-pulse rounded-lg bg-ink-100" />
                ))}
              </div>
            </Panel>
          ))}
        </div>
      ) : sites.length === 0 ? (
        <Panel className="flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-100 bg-ink-50 text-ink-400">
            <Warehouse className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-ink-800">No sites yet</p>
          <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-400">
            Run the seed script or add a warehouse to start tracking operations.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sites.map((site) => {
            const current = site.id === siteId;
            const capacityTone = site.capacityPercent > 88 ? 'amber' : 'brand';
            return (
              <Panel
                key={site.id}
                className={cn(
                  'group relative flex flex-col overflow-hidden rounded-2xl transition-shadow hover:shadow-panel',
                  current && 'ring-1 ring-brand-200/80'
                )}
              >
                <span
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: site.accent }}
                />

                <div className="flex items-start justify-between gap-2 p-3.5 pb-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: site.accent }}
                    >
                      <Warehouse className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[8.5px] font-bold uppercase tracking-[0.1em]"
                          style={{ color: site.accent }}
                        >
                          {site.code}
                        </span>
                        {current ? (
                          <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[7.5px] font-semibold uppercase tracking-[0.08em] text-brand-600">
                            Current
                          </span>
                        ) : null}
                      </div>
                      <h2 className="truncate text-[14px] font-semibold leading-tight tracking-[-0.02em] text-ink-900">
                        {site.name}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[9.5px] font-medium text-ink-400">
                        <MapPin className="h-2.5 w-2.5" />
                        {site.city}, {site.region}
                      </p>
                    </div>
                  </div>
                  {siteStatusPill(site)}
                </div>

                <div className="px-3.5">
                  <p className="truncate text-[9px] font-medium text-ink-400">{site.address}</p>

                  <div className="mt-2.5 rounded-xl border border-ink-100/90 bg-ink-50/55 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                        Yard capacity
                      </span>
                      <span className="tabular text-[10px] font-semibold text-ink-700">
                        {formatPercent(site.capacityPercent)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Progress
                        value={site.capacityPercent}
                        tone={capacityTone}
                        className="h-1.5 flex-1"
                      />
                      <Sparkline
                        data={site.stats?.capacityTrend ?? []}
                        stroke={site.accent}
                        fill={site.accent}
                        height={24}
                        className="h-[22px] w-[64px] shrink-0"
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[8.5px] font-medium text-ink-400">
                      <span>
                        {formatNumber(site.usedPallets)} / {formatNumber(site.capacityPallets)} pallets
                      </span>
                      <span>{formatNumber(site.stockUnits ?? 0)} units</span>
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <SiteMetric
                      icon={<Truck />}
                      label="Trucks on site"
                      value={formatNumber(site.trucksOnSite ?? 0)}
                      tone="text-sky-500"
                    />
                    <SiteMetric
                      icon={<PackageCheck />}
                      label="Active shipments"
                      value={formatNumber(site.activeShipments ?? 0)}
                      tone="text-brand-500"
                    />
                    <SiteMetric
                      icon={<Clock3 />}
                      label="On-time 30d"
                      value={formatPercent(site.stats?.otd30d ?? 0)}
                      tone="text-emerald-500"
                    />
                    <SiteMetric
                      icon={<CircleAlert />}
                      label="Low stock"
                      value={formatNumber(site.lowStockCount ?? 0)}
                      tone={(site.lowStockCount ?? 0) > 0 ? 'text-rose-500' : 'text-emerald-500'}
                    />
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-1.5 p-3.5 pt-3">
                  <button
                    type="button"
                    onClick={() => openSite(site)}
                    className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 text-[10px] font-semibold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-100"
                  >
                    Open live yard
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSiteId(site.id);
                      queryClient.invalidateQueries({ queryKey: ['inventory'] });
                      navigate('/inventory');
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800"
                    title="Open inventory"
                    aria-label={`Open inventory for ${site.name}`}
                  >
                    <Boxes className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSiteId(site.id);
                      queryClient.invalidateQueries({ queryKey: ['shipments'] });
                      navigate('/shipments');
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-800"
                    title="Open shipments"
                    aria-label={`Open shipments for ${site.name}`}
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {sites.length > 1 ? (
        <Panel className="mt-4 hidden overflow-hidden rounded-2xl md:block">
          <div className="flex items-center justify-between gap-2 border-b border-ink-100/80 px-3.5 py-3">
            <div>
              <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink-900">
                Network at a glance
              </h2>
              <p className="mt-0.5 text-[9.5px] font-medium text-ink-400">
                Capacity, throughput, and delivery health side by side
              </p>
            </div>
            <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-ink-300">
              {formatPercent(networkOtd)} network OTD
            </span>
          </div>
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-ink-100/80 bg-ink-50/45 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  <th className="px-4 py-2.5">Facility</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Capacity</th>
                  <th className="px-3 py-2.5 text-right">Stock</th>
                  <th className="px-3 py-2.5 text-right">Trucks</th>
                  <th className="px-3 py-2.5 text-right">Shipments</th>
                  <th className="px-3 py-2.5 text-right">OTD 30d</th>
                  <th className="px-3 py-2.5 text-right">Low stock</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => (
                  <tr
                    key={site.id}
                    className="border-b border-ink-100/70 text-[11px] last:border-0 hover:bg-brand-50/30"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-md text-white"
                          style={{ backgroundColor: site.accent }}
                        >
                          <Warehouse className="h-3 w-3" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink-800">{site.name}</p>
                          <p className="text-[8.5px] font-medium text-ink-400">
                            {site.code} · {site.city}, {site.region}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">{siteStatusPill(site)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex w-[130px] items-center gap-2">
                        <Progress
                          value={site.capacityPercent}
                          tone={site.capacityPercent > 88 ? 'amber' : 'brand'}
                          className="h-1.5"
                        />
                        <span className="tabular w-9 shrink-0 text-[9.5px] font-semibold text-ink-500">
                          {formatPercent(site.capacityPercent)}
                        </span>
                      </div>
                    </td>
                    <td className="tabular px-3 py-2.5 text-right font-semibold text-ink-700">
                      {formatNumber(site.usedPallets)}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right font-semibold text-ink-700">
                      {formatNumber(site.trucksOnSite ?? 0)}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right font-semibold text-ink-700">
                      {formatNumber(site.activeShipments ?? 0)}
                    </td>
                    <td className="tabular px-3 py-2.5 text-right font-semibold text-emerald-600">
                      {formatPercent(site.stats?.otd30d ?? 0)}
                    </td>
                    <td
                      className={cn(
                        'tabular px-3 py-2.5 text-right font-semibold',
                        (site.lowStockCount ?? 0) > 0 ? 'text-rose-600' : 'text-ink-700'
                      )}
                    >
                      {formatNumber(site.lowStockCount ?? 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => openSite(site)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-ink-200 bg-white px-2 text-[9.5px] font-semibold text-ink-500 transition-colors hover:border-brand-200 hover:text-brand-700"
                      >
                        Open
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}
    </PageShell>
  );
}

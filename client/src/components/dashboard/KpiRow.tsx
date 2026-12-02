import { Boxes, PackageCheck, TrendingDown, TrendingUp, Truck } from 'lucide-react';
import type { Overview } from '@/types';
import { Sparkline } from '@/components/ui/sparkline';
import { cn, formatNumber, formatPercent, formatSigned } from '@/lib/utils';

interface KpiRowProps {
  overview: Overview;
  className?: string;
}

function percentChange(data: number[], fallback = 0) {
  if (!data || data.length < 2) return fallback;
  const previous = data[data.length - 2];
  const latest = data[data.length - 1];
  if (!previous) return fallback;
  return ((latest - previous) / previous) * 100;
}

export function KpiRow({ overview, className }: KpiRowProps) {
  const { summary, trends } = overview;
  const stockDelta = percentChange(trends.stock, 1.8);
  const stockDiff =
    trends.stock.length >= 2
      ? trends.stock[trends.stock.length - 1] - trends.stock[trends.stock.length - 2]
      : 12;
  const truckDiff =
    trends.trucks.length >= 2
      ? summary.trucksOnSite - trends.trucks[trends.trucks.length - 2]
      : 1;
  const docksDocked = summary.docksInUse ?? Math.max(0, summary.docksTotal - summary.docksAvailable);

  const cards = [
    {
      key: 'stock',
      label: 'Stock on hand',
      value: formatNumber(summary.stockPallets),
      badge: `${stockDiff >= 0 ? '+' : ''}${formatNumber(stockDiff)}`,
      badgePositive: stockDiff >= 0,
      sub: `${Math.max(1, Math.round(summary.stockUnits / 1000))}k units · ${overview.inventory.length} SKUs`,
      trendText: `${formatSigned(stockDelta)} vs last wk`,
      trendPositive: stockDelta >= 0,
      icon: Boxes,
      iconClass: 'border-brand-100 bg-brand-50 text-brand-600',
      spark: trends.stock,
      stroke: '#2563EB',
      fill: '#2563EB',
    },
    {
      key: 'trucks',
      label: 'Trucks on site',
      value: formatNumber(summary.trucksOnSite),
      badge: `${truckDiff >= 0 ? '+' : ''}${truckDiff}`,
      badgePositive: truckDiff >= 0,
      sub: `${formatNumber(summary.inboundTrucks)} inbound · ${formatNumber(docksDocked)} docked`,
      trendText: `${formatNumber(summary.totalTrucks)} assigned to hub`,
      trendPositive: true,
      icon: Truck,
      iconClass: 'border-sky-100 bg-sky-50 text-sky-600',
      spark: trends.trucks,
      stroke: '#0EA5E9',
      fill: '#0EA5E9',
    },
    {
      key: 'otd',
      label: 'On-time delivery',
      value: formatPercent(summary.onTimeDelivery),
      badge: formatSigned(summary.otdDelta),
      badgePositive: summary.otdDelta >= 0,
      sub: `${formatNumber(overview.site.stats?.onTimeDeliveries ?? 0)}/${formatNumber(
        overview.site.stats?.totalDeliveries ?? 0
      )} on time`,
      trendText: `${formatSigned(summary.otdDelta)} vs 30d avg`,
      trendPositive: summary.otdDelta >= 0,
      icon: PackageCheck,
      iconClass: 'border-emerald-100 bg-emerald-50 text-emerald-600',
      spark: trends.otd,
      stroke: '#059669',
      fill: '#059669',
    },
  ];

  return (
    <div className={cn('grid grid-cols-1 gap-2.5 sm:grid-cols-3', className)}>
      {cards.map((card) => {
        const Icon = card.icon;
        const Trend = card.trendPositive ? TrendingUp : TrendingDown;
        return (
          <div
            key={card.key}
            className="panel group relative min-w-0 overflow-hidden rounded-2xl px-3.5 py-2.5 transition-shadow hover:shadow-panel"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[9.5px] font-semibold text-ink-500">
                  <span className={cn('flex h-4 w-4 items-center justify-center rounded-[5px] border', card.iconClass)}>
                    <Icon className="h-2.5 w-2.5" />
                  </span>
                  <span className="truncate">{card.label}</span>
                </p>

                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="tabular text-[24px] font-semibold leading-none tracking-[-0.045em] text-ink-900">
                    {card.value}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[9px] font-semibold',
                      card.badgePositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    )}
                  >
                    {card.badge}
                  </span>
                </div>
              </div>

              <Sparkline
                data={card.spark}
                stroke={card.stroke}
                fill={card.fill}
                height={34}
                className="mt-1 h-[32px] w-[76px] shrink-0 opacity-90"
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 text-[9px]">
              <span className="truncate font-medium text-ink-400">{card.sub}</span>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-0.5 font-semibold',
                  card.trendPositive ? 'text-emerald-600' : 'text-rose-600'
                )}
              >
                <Trend className="h-2.5 w-2.5" />
                {card.trendText}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

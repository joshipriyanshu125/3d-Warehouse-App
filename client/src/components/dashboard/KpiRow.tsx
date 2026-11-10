import { Boxes, Gauge, PackageCheck, Truck, TrendingDown, TrendingUp } from 'lucide-react';
import type { Overview } from '@/types';
import { Sparkline } from '@/components/ui/sparkline';
import { Progress } from '@/components/ui/progress';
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
  const stockDelta = percentChange(trends.stock, 1.4);
  const truckDelta = summary.trucksOnSite - (trends.trucks[trends.trucks.length - 2] ?? summary.trucksOnSite);

  const cards = [
    {
      key: 'stock',
      label: 'Stock on hand',
      value: formatNumber(summary.stockPallets),
      unit: 'pallets',
      hint: `${formatNumber(summary.stockUnits)} units across ${overview.inventory.length} SKUs`,
      delta: stockDelta,
      deltaText: `${formatSigned(stockDelta)} vs last week`,
      icon: Boxes,
      iconClass: 'border-brand-100 bg-brand-50 text-brand-600',
      spark: trends.stock,
      stroke: '#2563EB',
      fill: '#2563EB',
      progress: null,
    },
    {
      key: 'trucks',
      label: 'Trucks on site',
      value: formatNumber(summary.trucksOnSite),
      unit: 'right now',
      hint: `${formatNumber(summary.inboundTrucks)} inbound approaching`,
      delta: truckDelta,
      deltaText: `${truckDelta >= 0 ? '+' : ''}${truckDelta} vs yesterday`,
      icon: Truck,
      iconClass: 'border-sky-100 bg-sky-50 text-sky-600',
      spark: trends.trucks,
      stroke: '#0EA5E9',
      fill: '#0EA5E9',
      progress: null,
    },
    {
      key: 'otd',
      label: 'On-time delivery',
      value: formatPercent(summary.onTimeDelivery),
      unit: '30-day',
      hint: `${formatNumber(overview.site.stats?.onTimeDeliveries ?? 0)} of ${formatNumber(
        overview.site.stats?.totalDeliveries ?? 0
      )} deliveries on time`,
      delta: summary.otdDelta,
      deltaText: `${formatSigned(summary.otdDelta)} vs 30-day avg`,
      icon: PackageCheck,
      iconClass: 'border-emerald-100 bg-emerald-50 text-emerald-600',
      spark: trends.otd,
      stroke: '#059669',
      fill: '#059669',
      progress: null,
    },
    {
      key: 'capacity',
      label: 'Capacity used',
      value: formatPercent(summary.capacityPercent),
      unit: 'of yard',
      hint: `${formatNumber(summary.stockPallets)} of ${formatNumber(summary.capacityPallets)} pallets`,
      delta: percentChange(trends.capacity, 0),
      deltaText: `${formatNumber(summary.docksAvailable)} of ${summary.docksTotal} docks free`,
      icon: Gauge,
      iconClass:
        summary.capacityPercent > 88
          ? 'border-amber-100 bg-amber-50 text-amber-600'
          : 'border-violet-100 bg-violet-50 text-violet-600',
      spark: trends.capacity,
      stroke: summary.capacityPercent > 88 ? '#D97706' : '#7C3AED',
      fill: summary.capacityPercent > 88 ? '#D97706' : '#7C3AED',
      progress: summary.capacityPercent,
    },
  ];

  return (
    <div className={cn('grid grid-cols-2 gap-2.5 xl:grid-cols-4', className)}>
      {cards.map((card) => {
        const Icon = card.icon;
        const positive = card.delta >= 0;
        const Trend = positive ? TrendingUp : TrendingDown;
        return (
          <div
            key={card.key}
            className="panel group relative min-w-0 overflow-hidden rounded-2xl px-3 py-2.5 transition-shadow hover:shadow-panel"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                  <span className={cn('flex h-4 w-4 items-center justify-center rounded-[5px] border', card.iconClass)}>
                    <Icon className="h-2.5 w-2.5" />
                  </span>
                  <span className="truncate">{card.label}</span>
                </p>
                <p className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="tabular text-[23px] font-semibold leading-none tracking-[-0.045em] text-ink-900">
                    {card.value}
                  </span>
                  <span className="truncate text-[9px] font-medium text-ink-400">{card.unit}</span>
                </p>
              </div>
              <Sparkline
                data={card.spark}
                stroke={card.stroke}
                fill={card.fill}
                height={34}
                className="mt-0.5 hidden h-[30px] w-[82px] shrink-0 opacity-90 sm:block"
              />
            </div>

            <div className="mt-1.5 flex items-center gap-1.5 text-[8.5px]">
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-0.5 rounded-full border px-1.5 py-0.5 font-semibold',
                  positive
                    ? 'border-emerald-200/70 bg-emerald-50 text-emerald-700'
                    : 'border-rose-200/70 bg-rose-50 text-rose-700'
                )}
              >
                <Trend className="h-2.5 w-2.5" />
                {formatSigned(card.delta)}
              </span>
              <span className="truncate text-[8.5px] font-medium text-ink-400">{card.deltaText}</span>
            </div>

            {card.progress != null ? (
              <Progress
                value={card.progress}
                tone={card.progress > 88 ? 'amber' : 'violet'}
                className="absolute inset-x-3 bottom-1.5 h-1 bg-ink-100/70"
              />
            ) : (
              <p className="mt-1 truncate text-[8.5px] text-ink-300">{card.hint}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

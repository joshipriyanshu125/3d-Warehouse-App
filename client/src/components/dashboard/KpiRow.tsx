import { ArrowDown, ArrowUp, Boxes, Clock3, Truck } from 'lucide-react';
import type { Overview } from '@/types';
import { cn, formatNumber, formatPercent } from '@/lib/utils';

interface KpiRowProps {
  overview: Overview;
  className?: string;
}

function trendDelta(data: number[], latest: number) {
  if (!data || data.length < 2) return 0;
  return latest - data[data.length - 2];
}

export function KpiRow({ overview, className }: KpiRowProps) {
  const { summary, trends, site } = overview;
  const stockDelta = trendDelta(trends.stock, summary.stockPallets);
  const truckDelta = trendDelta(trends.trucks, summary.trucksOnSite);

  const cards = [
    {
      key: 'stock',
      label: 'Stock on hand',
      value: formatNumber(summary.stockPallets),
      delta: `${stockDelta > 0 ? '+' : ''}${formatNumber(Math.round(stockDelta))}`,
      positive: stockDelta >= 0,
      hint: `pallets · ${site.code}`,
      icon: Boxes,
    },
    {
      key: 'trucks',
      label: 'Trucks on site',
      value: formatNumber(summary.trucksOnSite),
      delta: `${truckDelta > 0 ? '+' : ''}${formatNumber(Math.round(truckDelta))}`,
      positive: truckDelta >= 0,
      hint: `${formatNumber(summary.inboundTrucks)} inbound · ${site.code}`,
      icon: Truck,
    },
    {
      key: 'otd',
      label: 'On-time delivery',
      value: formatPercent(summary.onTimeDelivery),
      delta: `${summary.otdDelta > 0 ? '+' : ''}${summary.otdDelta.toFixed(1)}%`,
      positive: summary.otdDelta >= 0,
      hint: `last 30 days · ${site.code}`,
      icon: Clock3,
    },
  ];

  return (
    <div className={cn('grid gap-2.5 sm:grid-cols-3', className)}>
      {cards.map((card) => {
        const Icon = card.icon;
        const Trend = card.positive ? ArrowUp : ArrowDown;
        return (
          <div
            key={card.key}
            className="flex items-center gap-3 rounded-xl bg-white px-3.5 py-3 shadow-[0_12px_30px_-20px_rgba(15,42,80,0.45)] ring-1 ring-white/70"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eef4ff] text-brand-600">
              <Icon className="h-5 w-5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium leading-tight text-ink-700">{card.label}</p>
              <p className="mt-0.5 flex items-baseline gap-1.5">
                <span className="tabular text-[22px] font-bold leading-none tracking-[-0.045em] text-ink-900">
                  {card.value}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 text-[10px] font-semibold',
                    card.positive ? 'text-emerald-600' : 'text-rose-600'
                  )}
                >
                  <Trend className="h-2.5 w-2.5" strokeWidth={3} />
                  {card.delta}
                </span>
              </p>
              <p className="mt-0.5 truncate text-[10.5px] text-ink-400">{card.hint}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

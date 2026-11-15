import { AlertTriangle, Clock3, DoorClosed, Truck } from 'lucide-react';
import type { Overview } from '@/types';
import { useWarehouseStore } from '@/stores/warehouse';
import { cn } from '@/lib/utils';

interface KpiRowProps {
  overview?: Overview;
  className?: string;
}

export function KpiRow({ className }: KpiRowProps) {
  // Subscribe to warehouse store and tick updates
  useWarehouseStore((state) => state.lastTick);
  const currentSiteId = useWarehouseStore((state) => state.currentSiteId);
  const docks = useWarehouseStore((state) => state.docks);
  const trucks = useWarehouseStore((state) => state.trucks);
  const inventory = useWarehouseStore((state) => state.inventory);
  const shipments = useWarehouseStore((state) => state.shipments);

  // Filter items for current site
  const siteDocks = docks.filter((d) => d.siteId === currentSiteId);
  const siteTrucks = trucks.filter((t) => t.siteId === currentSiteId);
  const siteInventory = inventory.filter((i) => i.siteId === currentSiteId);
  const siteShipments = shipments.filter((s) => s.siteId === currentSiteId);

  // 1. On-time delivery rate
  const delivered = siteShipments.filter((s) => s.status === 'delivered');
  const onTimeCount = delivered.filter((s) => s.onTime !== false).length;
  const otdRate = delivered.length > 0 ? Math.round((onTimeCount / delivered.length) * 100) : 96.2;

  // 2. Docks in use
  const docksInUse = siteDocks.filter((d) => d.status === 'loading' || d.status === 'unloading').length;
  const totalDocks = siteDocks.length || 6;

  // 3. Active trucks
  const activeTrucks = siteTrucks.filter((t) =>
    ['loading', 'unloading', 'on_site', 'en_route'].includes(t.status)
  ).length;

  // 4. Low-stock alerts
  const lowStockAlerts = siteInventory.filter((i) => i.quantity <= i.reorderPoint).length;

  const kpis = [
    {
      key: 'otd',
      label: 'On-Time Delivery',
      value: `${otdRate}%`,
      sub: '30-day baseline',
      icon: Clock3,
      accent: 'text-emerald-400',
      badge: '+1.4% vs target',
    },
    {
      key: 'docks',
      label: 'Docks In Use',
      value: `${docksInUse} / ${totalDocks}`,
      sub: `${totalDocks - docksInUse} bays available`,
      icon: DoorClosed,
      accent: 'text-amber-400',
      badge: 'Active turnover',
    },
    {
      key: 'trucks',
      label: 'Active Trucks',
      value: `${activeTrucks}`,
      sub: `${siteTrucks.length} assigned to hub`,
      icon: Truck,
      accent: 'text-amber-400',
      badge: 'Yard fleet',
    },
    {
      key: 'alerts',
      label: 'Low-Stock Alerts',
      value: `${lowStockAlerts}`,
      sub: `${siteInventory.length} monitored SKUs`,
      icon: AlertTriangle,
      accent: lowStockAlerts > 0 ? 'text-rose-400' : 'text-zinc-400',
      badge: lowStockAlerts > 0 ? 'Requires reorder' : 'Optimal',
    },
  ];

  return (
    <div className={cn('grid grid-cols-2 gap-2 sm:grid-cols-4', className)}>
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.key}
            className="group relative overflow-hidden rounded-xl border border-zinc-800/90 bg-[#0f172a]/90 p-3 shadow-lg backdrop-blur-xl transition-all duration-200 hover:border-amber-500/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                {kpi.label}
              </span>
              <span className={cn('flex h-6 w-6 items-center justify-center rounded-lg bg-zinc-900', kpi.accent)}>
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-black tracking-tight text-white">
                {kpi.value}
              </span>
              <span className="text-[9px] font-semibold text-amber-400/90 font-mono">
                {kpi.badge}
              </span>
            </div>

            <p className="mt-1 text-[10px] text-zinc-400 font-medium">{kpi.sub}</p>

            {/* Amber bottom highlight */}
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500/30 to-transparent group-hover:via-amber-500/70" />
          </div>
        );
      })}
    </div>
  );
}

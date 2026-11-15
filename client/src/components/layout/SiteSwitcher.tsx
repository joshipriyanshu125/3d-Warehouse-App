import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, ChevronDown, Warehouse } from 'lucide-react';
import { useSites } from '@/hooks/useSites';
import { useSiteStore } from '@/stores/site';
import { useWarehouseStore } from '@/stores/warehouse';
import { queryClient } from '@/lib/queryClient';
import { cn, formatPercent } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function SiteSwitcher() {
  const navigate = useNavigate();
  const { data } = useSites();
  const siteId = useSiteStore((state) => state.siteId);
  const setSiteId = useSiteStore((state) => state.setSiteId);
  const setWarehouseSiteId = useWarehouseStore((state) => state.setSiteId);
  const warehouseSites = useWarehouseStore((state) => state.sites);

  // Combine query data with local seed data as reliable source of truth
  const sites = data?.sites?.length
    ? data.sites
    : warehouseSites.map((s) => ({
        id: s.id,
        code: s.code,
        name: s.name,
        city: s.city,
        region: s.region,
        accent: s.accent,
        capacityPercent: 78,
        dockCount: 6,
      }));

  const current = sites.find((site) => site.id === siteId) ?? sites[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="group flex h-10 max-w-[270px] items-center gap-2.5 rounded-xl border border-zinc-800 bg-[#0f172a] px-2 pr-2.5 text-left transition-colors hover:border-amber-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
          aria-label="Switch warehouse site"
        >
          <span className="flex h-7 min-w-12 items-center justify-center rounded-lg bg-amber-500 px-2 text-[10px] font-black tracking-wider text-zinc-950 font-mono">
            {current.code}
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-[12px] font-bold text-zinc-100">{current.name}</span>
            <span className="truncate text-[9.5px] font-mono text-amber-400/80">
              {current.city}, {current.region} · 6 Docks
            </span>
          </span>
          <ChevronDown className="ml-1 h-4 w-4 shrink-0 text-zinc-400 transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[320px] border border-zinc-800 bg-[#0b1120] text-zinc-100 shadow-2xl">
        <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-wider text-amber-500">
          Switch Warehouse Site
        </DropdownMenuLabel>
        {sites.map((site) => {
          const selected = site.id === current.id;
          return (
            <DropdownMenuItem
              key={site.id}
              className="items-start gap-3 py-2.5 hover:bg-zinc-900/80 focus:bg-zinc-900/90 cursor-pointer"
              onSelect={() => {
                setSiteId(site.id);
                setWarehouseSiteId(site.id);
                queryClient.invalidateQueries({ queryKey: ['overview'] });
                navigate('/');
                toast.success(`Switched to ${site.name}`, {
                  description: `${site.code} · ${site.city}, ${site.region}`,
                });
              }}
            >
              <span
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-950 font-bold"
                style={{ backgroundColor: site.accent || '#f59e0b' }}
              >
                <Warehouse className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-bold text-zinc-100">{site.name}</span>
                  {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" /> : null}
                </span>
                <span className="mt-0.5 block text-[10.5px] font-mono text-zinc-400">
                  {site.code} · {site.city}, {site.region}
                </span>
                <span className="mt-1.5 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-zinc-800">
                    <span
                      className="block h-full rounded-full bg-amber-500"
                      style={{ width: `${Math.min(100, site.capacityPercent || 75)}%` }}
                    />
                  </span>
                  <span className="w-8 text-right font-mono text-[9.5px] font-medium text-amber-400">
                    {formatPercent(site.capacityPercent || 75, 0)}
                  </span>
                </span>
              </span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

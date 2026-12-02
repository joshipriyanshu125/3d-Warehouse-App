import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, ChevronDown, Globe2, Warehouse } from 'lucide-react';
import { useSites } from '@/hooks/useSites';
import { useSiteStore } from '@/stores/site';
import { cn, formatPercent } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function SiteSwitcher() {
  const navigate = useNavigate();
  const { data } = useSites();
  const siteId = useSiteStore((state) => state.siteId);
  const setSiteId = useSiteStore((state) => state.setSiteId);

  const sites = data?.sites ?? [];
  const current = sites.find((site) => site.id === siteId) ?? sites[0];

  if (!current) {
    return (
      <div className="flex h-10 w-[180px] items-center gap-2 rounded-xl border border-ink-200/80 bg-white/90 px-3">
        <span className="h-6 w-6 animate-pulse rounded-lg bg-ink-100" />
        <span className="h-3 w-24 animate-pulse rounded bg-ink-100" />
      </div>
    );
  }

  const occupied = current.docksOccupied ?? current.trucksOnSite ?? 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="group flex h-10 max-w-[260px] items-center gap-2.5 rounded-xl border border-ink-200/80 bg-white/95 px-2 pr-2.5 text-left shadow-sm transition-colors hover:border-brand-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          aria-label="Switch warehouse site"
        >
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
            style={{ backgroundColor: current.accent || '#2563EB' }}
          >
            <Warehouse className="h-3.5 w-3.5" />
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-[12px] font-semibold text-ink-900">{current.name}</span>
            <span className="truncate text-[9.5px] font-medium text-ink-400">
              {current.code} · {occupied}/{current.dockCount} docked
            </span>
          </span>
          <ChevronDown className="ml-0.5 h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[330px]">
        <DropdownMenuItem
          className="items-center gap-3 py-2.5 cursor-pointer"
          onSelect={() => navigate('/sites')}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-[9.5px] font-bold text-ink-700">
            ALL
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-semibold text-ink-900">Network overview</span>
            <span className="block text-[10px] text-ink-400">
              All {sites.length} active facilities
            </span>
          </span>
          <Globe2 className="h-3.5 w-3.5 text-ink-400" />
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuLabel>Switch warehouse site</DropdownMenuLabel>

        {sites.map((site) => {
          const selected = site.id === current.id;
          const siteOccupied = site.docksOccupied ?? site.trucksOnSite ?? 0;
          const arriving = site.inboundTrucks ?? 0;
          return (
            <DropdownMenuItem
              key={site.id}
              className="items-start gap-3 py-2.5 cursor-pointer"
              onSelect={() => {
                setSiteId(site.id);
                navigate('/');
                toast.success(`Switched to ${site.name}`, {
                  description: `${site.code} · ${site.city}, ${site.region}`,
                });
              }}
            >
              <span
                className="mt-0.5 flex h-7 min-w-11 shrink-0 items-center justify-center rounded-lg px-1.5 text-[9.5px] font-bold tracking-wider text-white"
                style={{ backgroundColor: site.accent || '#2563EB' }}
              >
                {site.code}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-semibold text-ink-900">{site.name}</span>
                  {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-brand-600" /> : null}
                </span>
                <span className="mt-0.5 block text-[10px] text-ink-400">
                  {siteOccupied}/{site.dockCount} docked · {arriving} arriving · {site.city}, {site.region}
                </span>
                <span className="mt-1.5 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-ink-100">
                    <span
                      className={cn(
                        'block h-full rounded-full',
                        site.capacityPercent > 88 ? 'bg-amber-500' : 'bg-brand-500'
                      )}
                      style={{ width: `${Math.min(100, site.capacityPercent)}%` }}
                    />
                  </span>
                  <span className="tabular w-8 text-right text-[9.5px] font-medium text-ink-500">
                    {formatPercent(site.capacityPercent, 0)}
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

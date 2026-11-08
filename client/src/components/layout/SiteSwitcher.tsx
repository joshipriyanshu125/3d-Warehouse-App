import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, ChevronDown, Plus, Warehouse } from 'lucide-react';
import { useSites } from '@/hooks/useSites';
import { useSiteStore } from '@/stores/site';
import { queryClient } from '@/lib/queryClient';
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
  const { data, isLoading } = useSites();
  const siteId = useSiteStore((state) => state.siteId);
  const setSiteId = useSiteStore((state) => state.setSiteId);

  const sites = data?.sites ?? [];
  const current = sites.find((site) => site.id === siteId) ?? sites[0];

  if (isLoading || !current) {
    return (
      <div className="flex h-10 items-center gap-2 rounded-xl border border-ink-200 bg-white px-3">
        <span className="h-6 w-10 animate-pulse rounded-md bg-ink-100" />
        <span className="hidden h-3 w-24 animate-pulse rounded bg-ink-100 sm:block" />
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="group flex h-10 max-w-[260px] items-center gap-2 rounded-xl border border-ink-200 bg-white/90 px-2 pr-2.5 text-left shadow-sm transition-colors hover:border-ink-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          aria-label="Switch warehouse site"
        >
          <span className="flex h-6 min-w-10 items-center justify-center rounded-md bg-brand-600 px-1.5 text-[10px] font-bold tracking-wide text-white">
            {current.code}
          </span>
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="truncate text-[12px] font-semibold text-ink-900">{current.name}</span>
            <span className="truncate text-[9.5px] font-medium text-ink-400">
              {formatPercent(current.capacityPercent)} full · {current.trucksOnSite ?? 0} on site
            </span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[320px]">
        <DropdownMenuLabel>Switch warehouse</DropdownMenuLabel>
        {sites.map((site) => {
          const selected = site.id === current.id;
          return (
            <DropdownMenuItem
              key={site.id}
              className="items-start gap-3 py-2.5"
              onSelect={() => {
                setSiteId(site.id);
                queryClient.invalidateQueries({ queryKey: ['overview'] });
                navigate('/');
                toast.success(`Switched to ${site.name}`, {
                  description: `${site.code} · ${site.city}, ${site.region}`,
                });
              }}
            >
              <span
                className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: site.accent }}
              >
                <Warehouse className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-semibold text-ink-900">{site.name}</span>
                  {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-brand-600" /> : null}
                </span>
                <span className="mt-0.5 block text-[10.5px] text-ink-400">
                  {site.code} · {site.city}, {site.region}
                </span>
                <span className="mt-1.5 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-ink-100">
                    <span
                      className={cn('block h-full rounded-full', site.capacityPercent > 88 ? 'bg-amber-500' : 'bg-brand-500')}
                      style={{ width: `${Math.min(100, site.capacityPercent)}%` }}
                    />
                  </span>
                  <span className="w-8 text-right text-[9.5px] font-medium text-ink-400">
                    {formatPercent(site.capacityPercent, 0)}
                  </span>
                </span>
              </span>
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/sites')} className="text-brand-700">
          <Plus className="h-3.5 w-3.5" />
          Manage all sites
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

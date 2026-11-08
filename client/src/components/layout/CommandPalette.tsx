import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Boxes,
  CornerDownLeft,
  Forklift,
  LayoutDashboard,
  Loader2,
  PackageCheck,
  Search,
  Settings,
  Truck,
  Warehouse,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useSites } from '@/hooks/useSites';
import { useSiteStore } from '@/stores/site';
import { useSceneStore } from '@/stores/scene';
import { useUiStore } from '@/stores/ui';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { SearchResult, SelectionKind } from '@/types';

const NAV_ITEMS = [
  { label: 'Operations dashboard', to: '/', icon: LayoutDashboard, hint: 'G O' },
  { label: 'Inventory', to: '/inventory', icon: Boxes, hint: 'G I' },
  { label: 'Shipments', to: '/shipments', icon: PackageCheck, hint: 'G S' },
  { label: 'Warehouse sites', to: '/sites', icon: Warehouse, hint: 'G W' },
  { label: 'Settings', to: '/settings', icon: Settings, hint: 'G ,' },
];

const KIND_META: Record<string, { label: string; icon: typeof Truck }> = {
  site: { label: 'Sites', icon: Warehouse },
  truck: { label: 'Trucks', icon: Truck },
  forklift: { label: 'Forklifts', icon: Forklift },
  shipment: { label: 'Shipments', icon: PackageCheck },
  inventory: { label: 'Inventory', icon: Boxes },
  dock: { label: 'Docks', icon: Warehouse },
};

const KIND_ORDER: SearchResult['kind'][] = ['site', 'truck', 'forklift', 'shipment', 'inventory', 'dock'];

export function CommandPalette() {
  const open = useUiStore((state) => state.commandOpen);
  const setOpen = useUiStore((state) => state.setCommandOpen);
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query.trim(), 200);
  const navigate = useNavigate();
  const sitesQuery = useSites();
  const siteId = useSiteStore((state) => state.siteId);
  const setSiteId = useSiteStore((state) => state.setSiteId);
  const setSelection = useSceneStore((state) => state.setSelection);
  const setPendingFocus = useSceneStore((state) => state.setPendingFocus);

  const searchQuery = useQuery({
    queryKey: ['search', debounced, siteId],
    queryFn: () => api.search(debounced, siteId ?? undefined),
    enabled: open && debounced.length >= 2,
    staleTime: 15_000,
  });

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(!open);
        return;
      }
      if (event.key === '/' && !typing && !open) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const sites = sitesQuery.data?.sites ?? [];
  const results = searchQuery.data?.results ?? [];

  const grouped = KIND_ORDER.map((kind) => ({
    kind,
    items: results.filter((result) => result.kind === kind),
  })).filter((group) => group.items.length > 0);

  function close() {
    setOpen(false);
  }

  function goTo(to: string) {
    close();
    navigate(to);
  }

  function openResult(result: SearchResult) {
    if (result.kind === 'site') {
      setSiteId(result.id);
      close();
      navigate('/');
      toast.success(`Switched to ${result.title}`);
      return;
    }
    if (result.siteId && result.siteId !== siteId) setSiteId(result.siteId);
    setSelection({ kind: result.kind as SelectionKind, id: result.id });
    setPendingFocus({ kind: result.kind as SelectionKind, id: result.id });
    close();
    navigate('/');
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl overflow-hidden p-0" showClose={false}>
        <DialogTitle className="sr-only">Search WareTrack</DialogTitle>
        <Command shouldFilter={false} loop className="flex max-h-[min(640px,85vh)] flex-col">
          <div className="flex items-center gap-3 border-b border-ink-100 px-4">
            <Search className="h-4 w-4 shrink-0 text-ink-400" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Search sites, trucks, forklifts, shipments, SKUs…"
              className="h-14 w-full bg-transparent text-[14px] text-ink-900 outline-none placeholder:text-ink-400"
              autoFocus
            />
            {searchQuery.isFetching ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-500" /> : null}
            <kbd className="hidden rounded-md border border-ink-200 bg-ink-50 px-1.5 py-0.5 text-[9px] font-semibold text-ink-400 sm:block">
              ESC
            </kbd>
          </div>

          <Command.List className="scrollbar-thin flex-1 overflow-y-auto p-2">
            <Command.Empty className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-50 text-ink-400">
                <Search className="h-5 w-5" />
              </div>
              <p className="mt-3 text-[13px] font-semibold text-ink-700">No matches for “{query}”</p>
              <p className="mt-1 max-w-xs text-[11px] text-ink-400">
                Try a site code, truck number, SKU, carrier, or destination.
              </p>
            </Command.Empty>

            {debounced.length < 2 ? (
              <>
                <Command.Group
                  heading="Navigate"
                  className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[9px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-ink-400"
                >
                  {NAV_ITEMS.map((item) => (
                    <Command.Item
                      key={item.to}
                      value={`page-${item.label}`}
                      onSelect={() => goTo(item.to)}
                      className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-[12.5px] font-medium text-ink-600 data-[selected=true]:bg-ink-100/80 data-[selected=true]:text-ink-900"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-ink-100 bg-white text-ink-500">
                        <item.icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="flex-1">{item.label}</span>
                      <span className="text-[9px] font-medium uppercase tracking-wider text-ink-300">{item.hint}</span>
                    </Command.Item>
                  ))}
                </Command.Group>

                {sites.length > 0 ? (
                  <Command.Group
                    heading="Warehouse sites"
                    className="mt-2 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[9px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-ink-400"
                  >
                    {sites.map((site) => (
                      <Command.Item
                        key={site.id}
                        value={`site-${site.code}-${site.name}`}
                        onSelect={() => {
                          setSiteId(site.id);
                          close();
                          navigate('/');
                          toast.success(`Switched to ${site.name}`);
                        }}
                        className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-[12.5px] font-medium text-ink-600 data-[selected=true]:bg-ink-100/80 data-[selected=true]:text-ink-900"
                      >
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: site.accent }}
                        >
                          <Warehouse className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex-1">
                          <span className="block font-semibold text-ink-800">{site.name}</span>
                          <span className="block text-[10px] font-normal text-ink-400">
                            {site.code} · {site.city}, {site.region}
                          </span>
                        </span>
                        {site.id === siteId ? (
                          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[9px] font-semibold text-brand-600">
                            Current
                          </span>
                        ) : null}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ) : null}
              </>
            ) : null}

            {debounced.length >= 2 && !searchQuery.isLoading && results.length > 0
              ? grouped.map((group) => {
                  const meta = KIND_META[group.kind] ?? KIND_META.site;
                  const Icon = meta.icon;
                  return (
                    <Command.Group
                      key={group.kind}
                      heading={meta.label}
                      className="mt-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[9px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-ink-400"
                    >
                      {group.items.map((result) => (
                        <Command.Item
                          key={`${result.kind}-${result.id}`}
                          value={`${result.kind}-${result.id}-${result.title}`}
                          onSelect={() => openResult(result)}
                          className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-[12.5px] text-ink-600 data-[selected=true]:bg-ink-100/80 data-[selected=true]:text-ink-900"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-100 bg-white text-ink-500">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold text-ink-800">{result.title}</span>
                            <span className="block truncate text-[10px] text-ink-400">{result.subtitle}</span>
                          </span>
                          <span className="hidden shrink-0 text-[9.5px] font-medium text-ink-400 sm:block">{result.meta}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-300" />
                        </Command.Item>
                      ))}
                    </Command.Group>
                  );
                })
              : null}

            {debounced.length >= 2 && searchQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-[11px] text-ink-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Searching your network…
              </div>
            ) : null}
          </Command.List>

          <div className="flex items-center justify-between border-t border-ink-100 bg-ink-50/50 px-4 py-2.5">
            <div className="flex items-center gap-3 text-[9.5px] font-medium text-ink-400">
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-ink-200 bg-white px-1 py-0.5 text-[8px]">↑</kbd>
                <kbd className="rounded border border-ink-200 bg-white px-1 py-0.5 text-[8px]">↓</kbd>
                to navigate
              </span>
              <span className="flex items-center gap-1">
                <CornerDownLeft className="h-3 w-3" />
                to open
              </span>
            </div>
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-300">
              WareTrack Search
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

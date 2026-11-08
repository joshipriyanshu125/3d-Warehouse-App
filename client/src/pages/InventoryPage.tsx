import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Boxes,
  CircleAlert,
  Download,
  Loader2,
  MapPin,
  Package,
  PackageSearch,
  Pencil,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { InventoryItem } from '@/types';
import { api } from '@/lib/api';
import { downloadCsv } from '@/lib/csv';
import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/auth';
import { useSiteStore } from '@/stores/site';
import { useCurrentSite } from '@/hooks/useCurrentSite';
import { useDebounce } from '@/hooks/useDebounce';
import { PageHeader, PageShell, StatCard } from '@/components/layout/PageShell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn, formatNumber, formatPercent, formatRelative } from '@/lib/utils';

const CATEGORY_META: Record<string, { dot: string; className: string }> = {
  Electronics: { dot: '#2563EB', className: 'border-brand-200 bg-brand-50 text-brand-700' },
  Apparel: { dot: '#7C3AED', className: 'border-violet-200 bg-violet-50 text-violet-700' },
  'Home Goods': { dot: '#0F766E', className: 'border-teal-200 bg-teal-50 text-teal-700' },
  Industrial: { dot: '#F59E0B', className: 'border-amber-200 bg-amber-50 text-amber-700' },
  'Food & Bev': { dot: '#E11D48', className: 'border-rose-200 bg-rose-50 text-rose-700' },
  Default: { dot: '#64748B', className: 'border-ink-200 bg-ink-50 text-ink-600' },
};

function categoryMeta(category: string) {
  return CATEGORY_META[category] ?? CATEGORY_META.Default;
}

function healthTone(item: InventoryItem): 'emerald' | 'amber' | 'rose' {
  if (item.lowStock) return 'rose';
  if (item.fillPercent < 40) return 'amber';
  return 'emerald';
}

function InventoryTableSkeleton() {
  return (
    <>
      {Array.from({ length: 7 }).map((_, index) => (
        <tr key={index} className="border-b border-ink-100/70 last:border-0">
          <td className="px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 animate-pulse rounded-lg bg-ink-100" />
              <span className="space-y-1.5">
                <span className="block h-2.5 w-40 animate-pulse rounded bg-ink-100" />
                <span className="block h-2 w-20 animate-pulse rounded bg-ink-100" />
              </span>
            </div>
          </td>
          {Array.from({ length: 6 }).map((__, cell) => (
            <td key={cell} className="px-4 py-3">
              <span className="block h-2.5 w-16 animate-pulse rounded bg-ink-100" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function InventoryPage() {
  const siteId = useSiteStore((state) => state.siteId);
  const { site } = useCurrentSite();
  const user = useAuthStore((state) => state.user);
  const canEdit = user?.role === 'admin' || user?.role === 'manager';

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState('');
  const [reorderPoint, setReorderPoint] = useState('');

  const debouncedQuery = useDebounce(query.trim(), 250);

  const inventoryQuery = useQuery({
    queryKey: ['inventory', siteId, debouncedQuery, category, lowStockOnly],
    queryFn: () =>
      api.inventory.list(siteId as string, {
        q: debouncedQuery || undefined,
        category: category === 'all' ? undefined : category,
        lowStock: lowStockOnly || undefined,
      }),
    enabled: Boolean(siteId),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });

  const categoryQuery = useQuery({
    queryKey: ['inventory-categories', siteId],
    queryFn: () => api.inventory.list(siteId as string),
    enabled: Boolean(siteId),
    staleTime: 120_000,
  });

  const categories = useMemo(
    () =>
      Array.from(new Set((categoryQuery.data?.items ?? []).map((item) => item.category))).sort(),
    [categoryQuery.data]
  );

  const items = inventoryQuery.data?.items ?? [];
  const summary = inventoryQuery.data?.summary ?? { pallets: 0, units: 0, lowStock: 0, skus: 0 };
  const hasFilters = Boolean(query.trim()) || category !== 'all' || lowStockOnly;

  useEffect(() => {
    if (!editing) return;
    setQuantity(String(editing.quantity));
    setReorderPoint(String(editing.reorderPoint));
  }, [editing]);

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; quantity: number; reorderPoint: number }) =>
      api.inventory.update(input.id, {
        quantity: input.quantity,
        reorderPoint: input.reorderPoint,
      }),
    onSuccess: (_data, variables) => {
      toast.success('Stock level updated', {
        description: `${editing?.sku ?? 'Inventory item'} now shows ${formatNumber(
          variables.quantity
        )} units on hand.`,
      });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-categories'] });
      queryClient.invalidateQueries({ queryKey: ['overview'] });
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      setEditing(null);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Unable to update this item.');
    },
  });

  function openEditor(item: InventoryItem) {
    if (!canEdit) {
      toast.error('Manager access required', {
        description: 'Ask an administrator to grant you inventory edit permissions.',
      });
      return;
    }
    setEditing(item);
  }

  function clearFilters() {
    setQuery('');
    setCategory('all');
    setLowStockOnly(false);
  }

  function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!editing || !canEdit) return;

    const nextQuantity = Number(quantity);
    const nextReorder = Number(reorderPoint);
    if (!Number.isInteger(nextQuantity) || nextQuantity < 0) {
      toast.error('On-hand quantity must be a whole number of 0 or more.');
      return;
    }
    if (!Number.isInteger(nextReorder) || nextReorder < 0) {
      toast.error('Reorder point must be a whole number of 0 or more.');
      return;
    }
    if (nextQuantity === editing.quantity && nextReorder === editing.reorderPoint) {
      setEditing(null);
      return;
    }

    updateMutation.mutate({ id: editing.id, quantity: nextQuantity, reorderPoint: nextReorder });
  }

  function exportCsv() {
    if (!items.length) {
      toast.error('There are no inventory rows to export.');
      return;
    }
    const headers = [
      'SKU',
      'Name',
      'Category',
      'Location',
      'On hand',
      'Pallets',
      'Units per pallet',
      'Reorder point',
      'Low stock',
      'Last counted',
    ];
    downloadCsv(
      `waretrack-inventory-${site?.code ?? 'site'}.csv`,
      headers,
      items.map((item) => [
        item.sku,
        item.name,
        item.category,
        item.location,
        item.quantity,
        item.pallets,
        item.unitsPerPallet,
        item.reorderPoint,
        item.lowStock ? 'yes' : 'no',
        item.lastCountedAt,
      ])
    );
    toast.success('Inventory exported', {
      description: `${items.length} SKUs included in the CSV.`,
    });
  }

  const computedPallets = editing
    ? Math.ceil(Math.max(0, Number(quantity) || 0) / (editing.unitsPerPallet || 1))
    : 0;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Inventory control"
        title="Stock & pallets"
        description={
          site ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: site.accent }}
              />
              <span className="font-semibold text-ink-700">{site.name}</span>
              <span className="text-ink-300">·</span>
              <span>{site.code}</span>
              <span className="text-ink-300">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {site.city}, {site.region}
              </span>
            </span>
          ) : (
            'Live stock positions across the selected warehouse.'
          )
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => inventoryQuery.refetch()}
              disabled={inventoryQuery.isFetching}
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', inventoryQuery.isFetching && 'animate-spin')}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        <StatCard
          icon={<Package className="h-3.5 w-3.5" />}
          label="SKUs in view"
          value={formatNumber(summary.skus)}
          hint={hasFilters ? 'Matching the current filters' : 'Across all storage zones'}
          tone="brand"
        />
        <StatCard
          icon={<Boxes className="h-3.5 w-3.5" />}
          label="Units on hand"
          value={formatNumber(summary.units)}
          hint={`${formatNumber(summary.pallets)} pallets stored`}
          tone="sky"
        />
        <StatCard
          icon={<PackageSearch className="h-3.5 w-3.5" />}
          label="Pallet positions"
          value={formatNumber(summary.pallets)}
          hint={
            site
              ? `${formatPercent(site.capacityPercent)} of ${formatNumber(site.capacityPallets)} capacity`
              : 'Live pallet count'
          }
          tone="violet"
        />
        <StatCard
          icon={<CircleAlert className="h-3.5 w-3.5" />}
          label="Below reorder"
          value={formatNumber(summary.lowStock)}
          hint={summary.lowStock ? 'Needs replenishment attention' : 'All items above reorder points'}
          tone={summary.lowStock ? 'rose' : 'emerald'}
        />
      </div>

      <Panel className="overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-3 border-b border-ink-100/80 px-3.5 py-3 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2.5 lg:mr-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
              <PackageSearch className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-ink-900">
                Stock ledger
              </h2>
              <p className="truncate text-[10px] font-medium text-ink-400">
                {inventoryQuery.isFetching ? 'Syncing live counts…' : `${items.length} SKUs shown`}
                {hasFilters ? ' · filtered' : ' · full catalogue'}
              </p>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center lg:justify-end">
            <div className="relative min-w-0 flex-1 sm:max-w-[280px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search SKU, name, or location…"
                className="h-9 pl-9 pr-8 text-[12px]"
                aria-label="Search inventory"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 transition-colors hover:text-ink-700"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>

            <Select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="h-9 text-[12px] sm:w-[150px]"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categories.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>

            <button
              type="button"
              onClick={() => setLowStockOnly((value) => !value)}
              aria-pressed={lowStockOnly}
              className={cn(
                'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold transition-colors',
                lowStockOnly
                  ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-ink-200 bg-white text-ink-600 shadow-sm hover:border-ink-300 hover:text-ink-900'
              )}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Low stock
              {lowStockOnly ? <X className="h-3 w-3" /> : null}
            </button>

            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[10.5px] font-semibold text-brand-600 hover:text-brand-700"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {inventoryQuery.isError ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
              <CircleAlert className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[13px] font-semibold text-ink-800">
              Could not load the stock ledger
            </p>
            <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-400">
              {inventoryQuery.error instanceof Error
                ? inventoryQuery.error.message
                : 'The inventory API is unavailable right now.'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => inventoryQuery.refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </Button>
          </div>
        ) : items.length === 0 && !inventoryQuery.isLoading ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-ink-100 bg-ink-50 text-ink-400">
              <PackageSearch className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[13px] font-semibold text-ink-800">No stock matches</p>
            <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-400">
              Try a different search, category, or turn off the low stock filter.
            </p>
            {hasFilters ? (
              <Button variant="secondary" size="sm" className="mt-4" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="scrollbar-thin hidden overflow-x-auto md:block">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-ink-100/80 bg-ink-50/45 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                    <th className="px-4 py-2.5">Item</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5">Location</th>
                    <th className="px-3 py-2.5 text-right">On hand</th>
                    <th className="px-3 py-2.5 text-right">Pallets</th>
                    <th className="px-3 py-2.5 text-right">Reorder</th>
                    <th className="px-3 py-2.5">Stock health</th>
                    <th className="px-3 py-2.5">Last count</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryQuery.isLoading ? (
                    <InventoryTableSkeleton />
                  ) : (
                    items.map((item) => {
                      const meta = categoryMeta(item.category);
                      return (
                        <tr
                          key={item.id}
                          className={cn(
                            'border-b border-ink-100/70 text-[11.5px] transition-colors last:border-0 hover:bg-brand-50/30',
                            item.lowStock && 'bg-rose-50/25'
                          )}
                        >
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-100 bg-white text-ink-500 shadow-sm"
                                style={{ color: meta.dot }}
                              >
                                <Package className="h-3.5 w-3.5" />
                              </span>
                              <span className="min-w-0">
                                <span className="flex items-center gap-1.5">
                                  <span className="max-w-[220px] truncate font-semibold text-ink-800">
                                    {item.name}
                                  </span>
                                  {item.lowStock ? (
                                    <Badge variant="danger" className="h-4 px-1.5 text-[8px]">
                                      Low
                                    </Badge>
                                  ) : null}
                                </span>
                                <span className="mt-0.5 block text-[9.5px] font-medium text-ink-400">
                                  {item.sku}
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold',
                                meta.className
                              )}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: meta.dot }}
                              />
                              {item.category}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-1 rounded-md border border-ink-100 bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-ink-600">
                              {item.location}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <span className="tabular font-semibold text-ink-800">
                              {formatNumber(item.quantity)}
                            </span>
                            <span className="ml-1 text-[9px] text-ink-300">units</span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <span className="tabular font-semibold text-ink-700">
                              {formatNumber(item.pallets)}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <span
                              className={cn(
                                'tabular font-semibold',
                                item.lowStock ? 'text-rose-600' : 'text-ink-600'
                              )}
                            >
                              {formatNumber(item.reorderPoint)}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex w-[108px] items-center gap-1.5">
                              <Progress
                                value={item.fillPercent}
                                tone={healthTone(item)}
                                className="h-1.5"
                              />
                              <span className="tabular w-7 shrink-0 text-right text-[9px] font-semibold text-ink-400">
                                {item.fillPercent}%
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-[9.5px] font-medium text-ink-400">
                            {formatRelative(item.lastCountedAt)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => openEditor(item)}
                              disabled={!canEdit}
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-ink-200 bg-white px-2 text-[9.5px] font-semibold text-ink-500 shadow-sm transition-colors hover:border-brand-200 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                              title={canEdit ? 'Adjust stock' : 'Manager access required'}
                            >
                              <Pencil className="h-3 w-3" />
                              Adjust
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-2.5 px-3.5 py-3 md:hidden">
              {inventoryQuery.isLoading
                ? Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="rounded-xl border border-ink-100 p-3">
                      <div className="h-3 w-40 animate-pulse rounded bg-ink-100" />
                      <div className="mt-2 h-2.5 w-24 animate-pulse rounded bg-ink-100" />
                      <div className="mt-3 h-8 animate-pulse rounded-lg bg-ink-100" />
                    </div>
                  ))
                : items.map((item) => {
                    const meta = categoryMeta(item.category);
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'rounded-xl border border-ink-100 bg-white/70 p-3',
                          item.lowStock && 'border-rose-200/80 bg-rose-50/30'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-100 bg-white"
                              style={{ color: meta.dot }}
                            >
                              <Package className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-semibold text-ink-900">
                                {item.name}
                              </p>
                              <p className="mt-0.5 text-[9.5px] font-medium text-ink-400">
                                {item.sku} · {item.location}
                              </p>
                            </div>
                          </div>
                          {item.lowStock ? (
                            <Badge variant="danger" className="h-4 shrink-0 px-1.5 text-[8px]">
                              Low stock
                            </Badge>
                          ) : null}
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <div className="rounded-lg bg-ink-50/70 px-2 py-1.5">
                            <p className="text-[8px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                              On hand
                            </p>
                            <p className="tabular mt-0.5 text-[12px] font-semibold text-ink-800">
                              {formatNumber(item.quantity)}
                            </p>
                          </div>
                          <div className="rounded-lg bg-ink-50/70 px-2 py-1.5">
                            <p className="text-[8px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                              Pallets
                            </p>
                            <p className="tabular mt-0.5 text-[12px] font-semibold text-ink-800">
                              {formatNumber(item.pallets)}
                            </p>
                          </div>
                          <div className="rounded-lg bg-ink-50/70 px-2 py-1.5">
                            <p className="text-[8px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                              Reorder
                            </p>
                            <p
                              className={cn(
                                'tabular mt-0.5 text-[12px] font-semibold',
                                item.lowStock ? 'text-rose-600' : 'text-ink-800'
                              )}
                            >
                              {formatNumber(item.reorderPoint)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          <Progress
                            value={item.fillPercent}
                            tone={healthTone(item)}
                            className="h-1.5"
                          />
                          <span className="tabular text-[9px] font-semibold text-ink-400">
                            {item.fillPercent}%
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[8.5px] font-semibold',
                              meta.className
                            )}
                          >
                            {item.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditor(item)}
                            disabled={!canEdit}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-ink-200 bg-white px-2 text-[9.5px] font-semibold text-ink-500 shadow-sm disabled:opacity-40"
                          >
                            <Pencil className="h-3 w-3" />
                            Adjust stock
                          </button>
                        </div>
                      </div>
                    );
                  })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100/80 bg-ink-50/35 px-3.5 py-2.5 text-[9.5px] font-medium text-ink-400">
              <span>
                Showing {items.length} of {summary.skus} SKUs
                {hasFilters ? ' matching filters' : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Boxes className="h-3 w-3" />
                {formatNumber(summary.units)} units · {formatNumber(summary.pallets)} pallets
              </span>
            </div>
          </>
        )}
      </Panel>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => (!open ? setEditing(null) : null)}>
        <DialogContent className="max-w-md">
          {editing ? (
            <>
              <div className="flex items-start gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600"
                  style={{ color: categoryMeta(editing.category).dot }}
                >
                  <Package className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <DialogTitle>Adjust stock</DialogTitle>
                  <DialogDescription className="mt-0.5 text-[11px] leading-relaxed">
                    {editing.name} · {editing.sku} · {editing.location}
                  </DialogDescription>
                </div>
              </div>

              <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="quantity">On-hand units</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reorder">Reorder point</Label>
                    <Input
                      id="reorder"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      value={reorderPoint}
                      onChange={(event) => setReorderPoint(event.target.value)}
                      className="h-10"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2.5 text-[10px] leading-relaxed text-ink-500">
                  <div className="flex items-center justify-between gap-2">
                    <span>Pallets after update</span>
                    <span className="tabular font-semibold text-ink-800">
                      {formatNumber(computedPallets)} pallets
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span>Units per pallet</span>
                    <span className="tabular font-semibold text-ink-800">
                      {formatNumber(editing.unitsPerPallet)}
                    </span>
                  </div>
                  {Number(quantity) <= Number(reorderPoint) ? (
                    <p className="mt-2 flex items-center gap-1.5 text-[9.5px] font-semibold text-rose-600">
                      <AlertTriangle className="h-3 w-3" />
                      This item will be flagged below its reorder point.
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    {updateMutation.isPending ? 'Saving…' : 'Save changes'}
                  </Button>
                </div>
              </form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}

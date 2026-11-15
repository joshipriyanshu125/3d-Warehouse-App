import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CircleAlert,
  Crosshair,
  Loader2,
  MousePointer2,
  RefreshCw,
} from 'lucide-react';
import type { Overview, Selection } from '@/types';
import { api } from '@/lib/api';
import { useSiteStore } from '@/stores/site';
import { useSceneStore } from '@/stores/scene';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { WarehouseScene } from '@/scene/WarehouseScene';
import { KpiRow } from '@/components/dashboard/KpiRow';
import { ShipmentPanel } from '@/components/dashboard/ShipmentPanel';
import { OpsPanel } from '@/components/dashboard/OpsPanel';
import { InspectorPanel } from '@/components/dashboard/InspectorPanel';
import { SceneToolbar } from '@/components/dashboard/SceneToolbar';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { Button } from '@/components/ui/button';

function isValidSelection(selection: Selection | null, overview: Overview) {
  if (!selection) return false;
  switch (selection.kind) {
    case 'warehouse':
      return selection.id === overview.site.id;
    case 'dock':
      return overview.docks.some((item) => item.id === selection.id);
    case 'truck':
      return overview.trucks.some((item) => item.id === selection.id);
    case 'forklift':
      return overview.forklifts.some((item) => item.id === selection.id);
    case 'shipment':
      return overview.shipments.some((item) => item.id === selection.id);
    case 'inventory':
      return overview.inventory.some((item) => item.id === selection.id);
    default:
      return false;
  }
}

function SceneBackdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_55%_0%,#ffffff_0%,#f0f6ff_38%,#e7f0fb_68%,#dfeaf9_100%)]">
      <div className="pointer-events-none absolute left-[14%] top-[4%] h-64 w-64 rounded-full bg-white/50 blur-3xl" />
      <div className="pointer-events-none absolute right-[16%] top-[16%] h-72 w-72 rounded-full bg-sky-100/40 blur-3xl" />
    </div>
  );
}

export function DashboardPage() {
  const siteId = useSiteStore((state) => state.siteId);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const selection = useSceneStore((state) => state.selection);
  const setSelection = useSceneStore((state) => state.setSelection);
  const inspectorOpen = useSceneStore((state) => state.inspectorOpen);
  const closeInspector = useSceneStore((state) => state.closeInspector);
  const focusSelection = useSceneStore((state) => state.focusSelection);
  const pendingFocus = useSceneStore((state) => state.pendingFocus);
  const setPendingFocus = useSceneStore((state) => state.setPendingFocus);

  const [focusMode, setFocusMode] = useState(false);
  const lastSite = useRef<string | null>(siteId);
  const autoSelectedSite = useRef<string | null>(null);

  const query = useQuery({
    queryKey: ['overview', siteId],
    queryFn: () => api.sites.overview(siteId as string),
    enabled: Boolean(siteId),
    staleTime: 15_000,
    refetchInterval: 120_000,
  });

  const overview = query.data;

  useEffect(() => {
    if (lastSite.current === siteId) return;
    lastSite.current = siteId;
    setSelection(null);
  }, [siteId, setSelection]);

  useEffect(() => {
    if (!overview || !pendingFocus) return;
    focusSelection(pendingFocus);
    setPendingFocus(null);
  }, [overview, pendingFocus, focusSelection, setPendingFocus]);

  useEffect(() => {
    if (!overview || !siteId || overview.site.id !== siteId) return;
    if (!isDesktop) {
      autoSelectedSite.current = overview.site.id;
      return;
    }
    if (autoSelectedSite.current === overview.site.id) return;
    if (pendingFocus) return;
    autoSelectedSite.current = overview.site.id;
    if (!isValidSelection(selection, overview)) {
      const firstItem = overview.inventory[0];
      if (firstItem) {
        setSelection({ kind: 'inventory', id: firstItem.id });
      }
    }
  }, [overview, siteId, isDesktop, selection, pendingFocus, setSelection]);

  useEffect(() => {
    if (!focusMode) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [focusMode]);

  useEffect(() => {
    if (isDesktop || !selection || !inspectorOpen) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeInspector();
    };
    window.addEventListener('keydown', handler);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = previous;
    };
  }, [isDesktop, selection, inspectorOpen, closeInspector]);

  if (!siteId || query.isLoading) {
    return <DashboardSkeleton />;
  }

  if (query.isError || !overview) {
    return (
      <div className="flex h-[calc(100dvh-4rem)] items-center justify-center bg-[radial-gradient(circle_at_50%_20%,#fbfdff,#e7f2fb)] p-6">
        <div className="panel w-full max-w-md rounded-3xl p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
            <CircleAlert className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-[18px] font-semibold tracking-[-0.03em] text-ink-900">
            We could not load this yard
          </h1>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-500">
            {query.error instanceof Error
              ? query.error.message
              : 'The warehouse overview is unavailable right now. Check the API and try again.'}
          </p>
          <Button
            className="mt-5 w-full"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
          >
            {query.isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Reload yard
          </Button>
        </div>
      </div>
    );
  }

  if (!isDesktop) {
    return (
      <div className="scrollbar-thin h-[calc(100dvh-4rem)] overflow-y-auto bg-[#edf2fa]">
        <div className="mx-auto max-w-3xl space-y-3 px-3 pb-8 pt-3 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-brand-600">
                Operations overview
              </p>
              <h1 className="mt-0.5 text-[20px] font-semibold leading-tight tracking-[-0.035em] text-ink-900">
                {overview.site.name}
              </h1>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium text-ink-400">
                {overview.site.code} · {overview.site.city}, {overview.site.region}
                <span className="h-1 w-1 rounded-full bg-ink-300" />
                {overview.summary.capacityPercent.toFixed(1)}% full
              </p>
            </div>
            <span className="mt-1 flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-emerald-700">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping-slow rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Live yard
            </span>
          </div>

          <KpiRow overview={overview} />

          <div className="overflow-hidden rounded-2xl bg-white p-1.5 shadow-panel ring-1 ring-white/70">
            <div className="relative h-[360px] overflow-hidden rounded-xl bg-[#eaf1fb] sm:h-[420px]">
              <WarehouseScene overview={overview} />
              <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-white/90 px-2 py-1 text-[8.5px] font-semibold text-ink-500 shadow-sm">
                <MousePointer2 className="h-2.5 w-2.5 text-brand-500" />
                Tap an object to inspect
              </div>
              <SceneToolbar compact className="absolute bottom-2.5 left-2.5" />
            </div>
            <div className="flex items-center justify-between px-2 py-2 text-[8.5px] font-medium text-ink-400">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                Drag to orbit · pinch to zoom
              </span>
              <span className="flex items-center gap-1 text-ink-500">
                <Crosshair className="h-2.5 w-2.5" />
                {overview.summary.docksAvailable} bays free
              </span>
            </div>
          </div>

          <ShipmentPanel overview={overview} />
          <OpsPanel overview={overview} />
        </div>

        {selection && inspectorOpen ? (
          <div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-950/30 backdrop-blur-[2px]"
            onClick={closeInspector}
            role="presentation"
          >
            <div
              className="h-[78dvh] w-full max-w-2xl animate-fade-up overflow-y-auto rounded-t-3xl bg-white shadow-float sm:mb-3 sm:rounded-3xl"
              onClick={(event) => event.stopPropagation()}
            >
              <InspectorPanel overview={overview} className="rounded-none shadow-none ring-0 sm:rounded-3xl" />
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100dvh-4rem)] overflow-hidden">
      <SceneBackdrop />
      <div className="absolute inset-0">
        <WarehouseScene overview={overview} />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,transparent_52%,rgba(35,68,100,0.05)_100%)]" />

      {focusMode ? (
        <>
          <div className="pointer-events-none absolute left-3 top-3 z-20">
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-white/92 px-3 py-2 shadow-panel backdrop-blur-xl">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: overview.site.accent }}
              />
              <span className="text-[10px] font-bold tracking-[0.08em] text-ink-700">
                {overview.site.code}
              </span>
              <span className="text-[10.5px] font-semibold text-ink-900">{overview.site.name}</span>
              <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-brand-600">
                Focus view
              </span>
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2">
            <SceneToolbar focusMode onToggleFocus={() => setFocusMode(false)} />
          </div>
          <div className="pointer-events-none absolute bottom-4 right-4 z-20 hidden items-center gap-2 rounded-full bg-ink-900/70 px-3 py-1.5 text-[9px] font-medium text-white/80 backdrop-blur lg:flex">
            Drag to orbit · scroll to zoom · Esc to exit
          </div>
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-4">
            <div className="flex items-start gap-3">
              <div className="pointer-events-auto w-full min-w-0 max-w-[600px] animate-fade-up">
                <KpiRow overview={overview} />
              </div>

              <aside className="pointer-events-auto ml-auto flex shrink-0 items-start gap-2">
                <SceneToolbar vertical onToggleFocus={() => setFocusMode(true)} className="mt-1" />
                {inspectorOpen ? (
                  <InspectorPanel overview={overview} className="w-[300px] animate-fade-up" />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (selection) {
                        setSelection(selection);
                      } else if (overview.inventory[0]) {
                        setSelection({ kind: 'inventory', id: overview.inventory[0].id });
                      }
                    }}
                    className="flex h-10 items-center gap-2 rounded-xl bg-white px-3 text-left shadow-[0_12px_30px_-20px_rgba(15,42,80,0.45)] ring-1 ring-white/70 transition-shadow hover:shadow-panel"
                  >
                    <MousePointer2 className="h-4 w-4 text-brand-600" />
                    <span className="text-[11px] font-semibold text-ink-700">Inspector</span>
                  </button>
                )}
              </aside>
            </div>

            <div className="flex-1" />

            <div className="flex items-end gap-4">
              <div className="pointer-events-auto w-full min-w-0 flex-1 max-w-[min(860px,59vw)] animate-fade-up">
                <ShipmentPanel overview={overview} />
              </div>
              <div className="pointer-events-auto ml-auto w-[clamp(330px,29vw,420px)] shrink-0 animate-fade-up">
                <OpsPanel overview={overview} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

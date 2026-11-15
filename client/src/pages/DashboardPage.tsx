import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Crosshair,
  MousePointer2,
} from 'lucide-react';
import type { Overview, Selection } from '@/types';
import { api } from '@/lib/api';
import { useSiteStore } from '@/stores/site';
import { useSceneStore } from '@/stores/scene';
import { useWarehouseStore } from '@/stores/warehouse';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { WarehouseScene } from '@/scene/WarehouseScene';
import { KpiRow } from '@/components/dashboard/KpiRow';
import { FilterBar } from '@/components/dashboard/FilterBar';
import { ShipmentPanel } from '@/components/dashboard/ShipmentPanel';
import { OpsPanel } from '@/components/dashboard/OpsPanel';
import { InspectorPanel } from '@/components/dashboard/InspectorPanel';
import { SceneToolbar } from '@/components/dashboard/SceneToolbar';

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
    <div className="absolute inset-0 overflow-hidden bg-[#070b13]">
      <div className="pointer-events-none absolute left-[15%] top-[5%] h-80 w-80 rounded-full bg-amber-500/[0.04] blur-3xl" />
      <div className="pointer-events-none absolute right-[15%] top-[15%] h-96 w-96 rounded-full bg-sky-500/[0.03] blur-3xl" />
    </div>
  );
}

export function DashboardPage() {
  const siteId = useSiteStore((state) => state.siteId);
  const setSiteId = useSiteStore((state) => state.setSiteId);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const selection = useSceneStore((state) => state.selection);
  const setSelection = useSceneStore((state) => state.setSelection);
  const inspectorOpen = useSceneStore((state) => state.inspectorOpen);
  const closeInspector = useSceneStore((state) => state.closeInspector);
  const focusSelection = useSceneStore((state) => state.focusSelection);
  const pendingFocus = useSceneStore((state) => state.pendingFocus);
  const setPendingFocus = useSceneStore((state) => state.setPendingFocus);

  // Warehouse store simulation and data
  const tickSimulation = useWarehouseStore((state) => state.tickSimulation);
  const getWarehouseOverview = useWarehouseStore((state) => state.getOverview);
  const setWarehouseSiteId = useWarehouseStore((state) => state.setSiteId);
  const currentWarehouseSiteId = useWarehouseStore((state) => state.currentSiteId);
  useWarehouseStore((state) => state.lastTick);

  const [focusMode, setFocusMode] = useState(false);
  const lastSite = useRef<string | null>(siteId);
  const autoSelectedSite = useRef<string | null>(null);

  // Run live simulation every 2 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      tickSimulation();
    }, 2000);
    return () => clearInterval(timer);
  }, [tickSimulation]);

  // Sync siteId between stores
  useEffect(() => {
    if (!siteId) {
      setSiteId(currentWarehouseSiteId);
    } else if (siteId !== currentWarehouseSiteId) {
      setWarehouseSiteId(siteId);
    }
  }, [siteId, currentWarehouseSiteId, setSiteId, setWarehouseSiteId]);

  const query = useQuery({
    queryKey: ['overview', siteId],
    queryFn: () => api.sites.overview(siteId as string),
    enabled: Boolean(siteId),
    staleTime: 15_000,
    refetchInterval: 120_000,
    retry: false,
  });

  // Use query data if available, otherwise use live warehouse store overview
  const overview: Overview = query.data ?? getWarehouseOverview();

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
      const firstTruck = overview.trucks[0];
      if (firstTruck) {
        setSelection({ kind: 'truck', id: firstTruck.id });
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

  if (!isDesktop) {
    return (
      <div className="scrollbar-thin h-[calc(100dvh-4rem)] overflow-y-auto bg-[#070b13] text-zinc-100">
        <div className="mx-auto max-w-3xl space-y-3 px-3 pb-8 pt-3 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-amber-500">
                WareTrack Operations
              </p>
              <h1 className="mt-0.5 text-[20px] font-bold leading-tight tracking-tight text-white">
                {overview.site.name}
              </h1>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-zinc-400">
                {overview.site.code} · {overview.site.city}, {overview.site.region}
                <span className="h-1 w-1 rounded-full bg-amber-500" />
                {overview.summary.capacityPercent.toFixed(0)}% full
              </p>
            </div>
            <span className="mt-1 flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-wider text-amber-400">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
              </span>
              Live 60 FPS
            </span>
          </div>

          <KpiRow overview={overview} />
          <FilterBar />

          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#0b1120] p-1.5 shadow-2xl">
            <div className="relative h-[360px] overflow-hidden rounded-xl bg-[#090d16] sm:h-[420px]">
              <WarehouseScene overview={overview} />
              <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/80 px-2.5 py-1 text-[8.5px] font-bold text-amber-400 shadow-md backdrop-blur">
                <MousePointer2 className="h-2.5 w-2.5 text-amber-400" />
                Tap any 3D object to inspect
              </div>
              <SceneToolbar compact className="absolute bottom-2.5 left-2.5" />
            </div>
            <div className="flex items-center justify-between px-2 py-2 text-[8.5px] font-mono text-zinc-400">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Mouse drag to pan · wheel to zoom
              </span>
              <span className="flex items-center gap-1 text-zinc-400">
                <Crosshair className="h-2.5 w-2.5 text-amber-400" />
                {overview.summary.docksAvailable} bays available
              </span>
            </div>
          </div>

          <ShipmentPanel overview={overview} />
          <OpsPanel overview={overview} />
        </div>

        {selection && inspectorOpen ? (
          <div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-sm"
            onClick={closeInspector}
            role="presentation"
          >
            <div
              className="h-[78dvh] w-full max-w-2xl animate-fade-up overflow-y-auto rounded-t-3xl bg-[#0b1120] border-t border-zinc-800 shadow-2xl sm:mb-3 sm:rounded-3xl"
              onClick={(event) => event.stopPropagation()}
            >
              <InspectorPanel overview={overview} className="rounded-none border-0 shadow-none sm:rounded-3xl" />
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100dvh-4rem)] overflow-hidden bg-[#070b13]">
      <SceneBackdrop />
      <div className="absolute inset-0">
        <WarehouseScene overview={overview} />
      </div>

      {focusMode ? (
        <>
          <div className="pointer-events-none absolute left-4 top-4 z-20">
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-zinc-800 bg-[#0b1120]/90 px-3 py-2 shadow-2xl backdrop-blur-xl">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: overview.site.accent || '#f59e0b' }}
              />
              <span className="font-mono text-[10px] font-black tracking-wider text-amber-400">
                {overview.site.code}
              </span>
              <span className="text-[11px] font-bold text-white">{overview.site.name}</span>
              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider text-amber-400">
                Focus Mode
              </span>
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2">
            <SceneToolbar focusMode onToggleFocus={() => setFocusMode(false)} />
          </div>
          <div className="pointer-events-none absolute bottom-4 right-4 z-20 hidden items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/80 px-3 py-1.5 font-mono text-[9px] text-zinc-400 backdrop-blur lg:flex">
            Drag to pan · wheel to zoom · Esc to exit
          </div>
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-4">
            {/* Top row: KPIs and Live Inspector */}
            <div className="flex items-start gap-3">
              <div className="pointer-events-auto w-full min-w-0 max-w-[740px] space-y-2 animate-fade-up">
                <KpiRow overview={overview} />
                <FilterBar />
              </div>

              <aside className="pointer-events-auto ml-auto flex shrink-0 items-start gap-2">
                <SceneToolbar vertical onToggleFocus={() => setFocusMode(true)} className="mt-0.5" />
                {inspectorOpen ? (
                  <InspectorPanel overview={overview} className="w-[320px] animate-fade-up" />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (selection) {
                        setSelection(selection);
                      } else if (overview.trucks[0]) {
                        setSelection({ kind: 'truck', id: overview.trucks[0].id });
                      }
                    }}
                    className="flex h-10 items-center gap-2 rounded-xl border border-zinc-800 bg-[#0b1120]/95 px-3 text-left text-zinc-200 shadow-xl backdrop-blur-xl transition-all hover:border-amber-500/50 hover:text-amber-400"
                  >
                    <MousePointer2 className="h-4 w-4 text-amber-400" />
                    <span className="text-[11px] font-bold tracking-wide">Live Inspector</span>
                  </button>
                )}
              </aside>
            </div>

            <div className="flex-1" />

            {/* Bottom row: Shipment and Operations telemetry */}
            <div className="flex items-end gap-4">
              <div className="pointer-events-auto w-full min-w-0 flex-1 max-w-[min(880px,58vw)] animate-fade-up">
                <ShipmentPanel overview={overview} />
              </div>
              <div className="pointer-events-auto ml-auto w-[clamp(340px,30vw,440px)] shrink-0 animate-fade-up">
                <OpsPanel overview={overview} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

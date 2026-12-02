import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Html } from '@react-three/drei';
import type { Overview, Selection } from '@/types';
import { useSceneStore } from '@/stores/scene';
import { getYardLayout, selectionPosition, forkliftTransform, truckTransform } from './layout';
import { YardBase } from './Yard';
import { DockBay, ForkliftModel, TruckModel, WarehouseBuilding } from './models';
import { CameraRig } from './CameraRig';

interface WarehouseSceneProps {
  overview: Overview;
}

const STATUS_DOT: Record<string, string> = {
  available: '#22c55e',
  reserved: '#0ea5e9',
  loading: '#f59e0b',
  unloading: '#f59e0b',
  maintenance: '#ef4444',
  idle: '#94a3b8',
  moving: '#3b82f6',
  charging: '#8b5cf6',
  en_route: '#0ea5e9',
  docking: '#2563eb',
  on_site: '#8b5cf6',
  scheduled: '#94a3b8',
  departed: '#22c55e',
  delayed: '#ef4444',
  in_transit: '#0ea5e9',
  delivered: '#22c55e',
  confirmed: '#94a3b8',
  picked: '#3b82f6',
};

function selectionLabel(
  selection: Selection,
  overview: Overview
): { title: string; subtitle: string; color: string } | null {
  if (selection.kind === 'warehouse' || selection.kind === 'truck' || selection.kind === 'forklift') {
    return null;
  }
  if (selection.kind === 'charger') {
    const charging = overview.forklifts.find((f) => f.status === 'charging');
    return {
      title: 'C1 · Charger',
      subtitle: charging ? `Charging ${charging.code}` : 'Free',
      color: charging ? '#8b5cf6' : '#22c55e',
    };
  }
  if (selection.kind === 'dock') {
    const dock = overview.docks.find((item) => item.id === selection.id);
    if (!dock) return null;
    return {
      title: `${dock.label} · ${dock.code}`,
      subtitle: dock.truck ? `${dock.truck.code} ${dock.status}` : dock.status,
      color: STATUS_DOT[dock.status] || '#2563eb',
    };
  }
  if (selection.kind === 'shipment') {
    const shipment = overview.shipments.find((item) => item.id === selection.id);
    if (!shipment) return null;
    return {
      title: `#${shipment.code}`,
      subtitle: `${shipment.status.replace('_', ' ')} · ${shipment.destination}`,
      color: STATUS_DOT[shipment.status] || '#2563eb',
    };
  }
  if (selection.kind === 'inventory') {
    const item = overview.inventory.find((entry) => entry.id === selection.id);
    if (!item) return null;
    return {
      title: item.name,
      subtitle: `${item.pallets} pallets · ${item.location}`,
      color: item.lowStock ? '#ef4444' : '#2563eb',
    };
  }
  return null;
}

export function WarehouseScene({ overview }: WarehouseSceneProps) {
  const selection = useSceneStore((state) => state.selection);
  const labelsVisible = useSceneStore((state) => state.labelsVisible);
  const setSelection = useSceneStore((state) => state.setSelection);
  const layout = useMemo(() => getYardLayout(overview.site), [overview.site]);

  const selectedTruckId = useMemo(() => {
    if (selection?.kind === 'truck') return selection.id;
    if (selection?.kind === 'shipment') {
      const shipment = overview.shipments.find((item) => item.id === selection.id);
      return shipment?.truck?.id ?? null;
    }
    return null;
  }, [selection, overview.shipments]);

  const highlightedDockId = useMemo(() => {
    if (selection?.kind === 'dock') return selection.id;
    if (selectedTruckId) {
      return overview.trucks.find((truck) => truck.id === selectedTruckId)?.dock?.id ?? null;
    }
    return null;
  }, [selection, selectedTruckId, overview.trucks]);

  const label = selection ? selectionLabel(selection, overview) : null;
  const labelPosition = selection ? selectionPosition(selection, overview, layout) : null;

  return (
    <Canvas
      orthographic
      shadows
      flat
      dpr={[1, 1.8]}
      className="scene-canvas"
      camera={{
        position: [18, 24, 28],
        zoom: 25,
        near: 0.1,
        far: 220,
      }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <fog attach="fog" args={['#e8f2fb', 60, 125]} />
      <ambientLight intensity={0.68} />
      <hemisphereLight args={['#ffffff', '#bcd3e4', 0.72]} />
      <directionalLight
        position={[18, 30, 20]}
        intensity={1.45}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-22, 16, -14]} intensity={0.28} color="#dceeff" />

      <YardBase
        layout={layout}
        site={overview.site}
        inventory={overview.inventory}
        selection={selection}
        labelsVisible={labelsVisible}
        onSelect={setSelection}
        onGroundClick={() => setSelection(null)}
      />

      <WarehouseBuilding
        site={overview.site}
        layout={layout}
        selected={selection?.kind === 'warehouse'}
        onSelect={() => setSelection({ kind: 'warehouse', id: overview.site.id })}
      />

      {overview.docks.map((dock, index) => (
        <DockBay
          key={dock.id}
          dock={dock}
          x={layout.bayX[index] ?? 0}
          frontZ={layout.frontZ}
          selected={highlightedDockId === dock.id}
          labelsVisible={labelsVisible}
          onSelect={() => setSelection({ kind: 'dock', id: dock.id })}
        />
      ))}

      {overview.trucks.map((truck, index) => {
        const transform = truckTransform(truck, index, layout, overview.docks);
        return (
          <TruckModel
            key={truck.id}
            truck={truck}
            index={index}
            layout={layout}
            docks={overview.docks}
            position={[transform.x, 0, transform.z]}
            rotation={transform.rotation}
            selected={selectedTruckId === truck.id}
            onSelect={() => setSelection({ kind: 'truck', id: truck.id })}
          />
        );
      })}

      {overview.forklifts.map((forklift, index) => {
        const transform = forkliftTransform(forklift, index, layout, overview.docks);
        return (
          <ForkliftModel
            key={forklift.id}
            forklift={forklift}
            index={index}
            layout={layout}
            docks={overview.docks}
            position={[transform.x, 0, transform.z]}
            rotation={transform.rotation}
            selected={selection?.kind === 'forklift' && selection.id === forklift.id}
            labelsVisible={labelsVisible}
            onSelect={() => setSelection({ kind: 'forklift', id: forklift.id })}
          />
        );
      })}

      {label && labelPosition ? (
        <Html position={labelPosition} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
          <div className="pointer-events-none flex select-none items-center gap-2 whitespace-nowrap rounded-xl border border-white/80 bg-ink-900/90 px-2.5 py-1.5 shadow-float backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: label.color }} />
            <span className="text-[10px] font-semibold text-white">{label.title}</span>
            <span className="h-2.5 w-px bg-white/20" />
            <span className="text-[9px] font-medium capitalize text-white/75">{label.subtitle}</span>
          </div>
        </Html>
      ) : null}

      <ContactShadows
        position={[0, 0.07, 2]}
        opacity={0.26}
        scale={68}
        blur={2.6}
        far={14}
        resolution={768}
        color="#52708d"
      />

      <CameraRig overview={overview} layout={layout} />
    </Canvas>
  );
}

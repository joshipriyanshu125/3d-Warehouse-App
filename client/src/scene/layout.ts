import * as THREE from 'three';
import type { Dock, Forklift, Overview, Selection, Site, Truck } from '@/types';

export type Vec3 = [number, number, number];

export interface YardLayout {
  dockCount: number;
  baySpacing: number;
  buildingWidth: number;
  buildingDepth: number;
  buildingCenterZ: number;
  frontZ: number;
  backZ: number;
  bayX: number[];
  plateWidth: number;
  plateDepth: number;
  roadZ: number;
  gateX: number;
  staging: { x: number; z: number };
  charging: { x: number; z: number };
  parking: { x: number; z: number };
  variant: Site['scene']['variant'];
}

export interface YardTransform {
  x: number;
  z: number;
  rotation: number;
}

export interface SceneAnchor {
  target: Vec3;
  offset: Vec3;
}

export const DOCKED_TRUCK_Z = 0.9;
export const TRUCK_BACK_OFFSET = 2.9;

/**
 * Shared mutable positions updated inside R3F useFrame at 60 FPS so camera
 * fly-to and tracking read the live coordinates of animated vehicles without
 * triggering React re-renders.
 */
const livePositions = new Map<string, THREE.Vector3>();
let lastGateTriggerAt = 0;

export function setLivePosition(key: string, x: number, y: number, z: number) {
  let vec = livePositions.get(key);
  if (!vec) {
    vec = new THREE.Vector3();
    livePositions.set(key, vec);
  }
  vec.set(x, y, z);
}

export function getLivePosition(key: string): THREE.Vector3 | undefined {
  return livePositions.get(key);
}

export function notifyGateActivity(elapsedTime: number) {
  lastGateTriggerAt = elapsedTime;
}

export function isGateOpen(elapsedTime: number): boolean {
  return elapsedTime - lastGateTriggerAt < 2.2;
}

export function getYardLayout(site: Site): YardLayout {
  const dockCount = Math.max(3, site.dockCount || 4);
  const baySpacing = dockCount > 5 ? 3.25 : dockCount > 3 ? 3.65 : 3.9;
  const buildingWidth = Math.max(17, dockCount * baySpacing + 5.4);
  const buildingDepth = 7.4;
  const buildingCenterZ = -7.2;
  const frontZ = buildingCenterZ + buildingDepth / 2;
  const backZ = buildingCenterZ - buildingDepth / 2;
  const bayX = Array.from(
    { length: dockCount },
    (_, index) => (index - (dockCount - 1) / 2) * baySpacing
  );

  return {
    dockCount,
    baySpacing,
    buildingWidth,
    buildingDepth,
    buildingCenterZ,
    frontZ,
    backZ,
    bayX,
    plateWidth: 62,
    plateDepth: 52,
    roadZ: 16.6,
    gateX: -buildingWidth / 2 - 4.2,
    staging: { x: buildingWidth / 2 + 3.4, z: 5.4 },
    charging: { x: -buildingWidth / 2 - 3.2, z: 5.2 },
    parking: { x: buildingWidth / 2 + 6.4, z: 10.8 },
    variant: site.scene?.variant || 'hub',
  };
}

export function stagedPalletSlots(layout: YardLayout): Array<{
  pos: [number, number, number];
  rotation: number;
  variant: number;
  scale: number;
}> {
  return [
    { pos: [layout.staging.x - 2.1, 0, layout.staging.z - 1.4], rotation: 0.08, variant: 0, scale: 1.05 },
    { pos: [layout.staging.x + 1.3, 0, layout.staging.z - 1.9], rotation: -0.12, variant: 1, scale: 1.0 },
    { pos: [layout.staging.x - 0.9, 0, layout.staging.z + 2.2], rotation: 0.16, variant: 2, scale: 0.98 },
    { pos: [layout.staging.x + 2.3, 0, layout.staging.z + 2.4], rotation: -0.04, variant: 3, scale: 1.02 },
    { pos: [-layout.buildingWidth / 2 - 1.3, 0, 6.9], rotation: 0.2, variant: 1, scale: 0.96 },
    { pos: [layout.staging.x - 3.4, 0, layout.staging.z + 0.6], rotation: -0.08, variant: 2, scale: 0.94 },
    { pos: [layout.staging.x + 0.6, 0, layout.staging.z + 4.3], rotation: 0.14, variant: 0, scale: 1.0 },
    { pos: [-layout.buildingWidth / 2 - 4.2, 0, 5.1], rotation: -0.16, variant: 3, scale: 0.92 },
  ];
}

function dockIndexFor(truck: Truck, docks: Dock[]) {
  if (!truck.dock) return -1;
  return docks.findIndex((dock) => dock.code === truck.dock?.code);
}

export function truckTransform(
  truck: Truck,
  index: number,
  layout: YardLayout,
  docks: Dock[]
): YardTransform {
  const dockedIndex = dockIndexFor(truck, docks);
  if (dockedIndex >= 0 && truck.status !== 'docking') {
    return { x: layout.bayX[dockedIndex] ?? 0, z: DOCKED_TRUCK_Z, rotation: 0 };
  }

  if (truck.status === 'docking' && dockedIndex >= 0) {
    return { x: layout.bayX[dockedIndex] ?? 0, z: 6.4, rotation: 0 };
  }

  if (truck.status === 'delayed') {
    return { x: 9.6, z: layout.roadZ - 0.5, rotation: Math.PI / 2 };
  }

  if (truck.status === 'en_route') {
    const slots = [-16.5, -21.5, 16.5, 21.5, -11];
    return { x: slots[index % slots.length], z: layout.roadZ + 1.1, rotation: Math.PI / 2 };
  }

  if (truck.status === 'departed') {
    return { x: 18.5, z: layout.roadZ + 1.1, rotation: Math.PI / 2 };
  }

  if (truck.status === 'scheduled') {
    return {
      x: layout.parking.x + (index % 2) * 3.3,
      z: layout.parking.z + (index % 2) * 1.5,
      rotation: -Math.PI / 2,
    };
  }

  return { x: -layout.buildingWidth / 2 - 2.4, z: 8.2, rotation: Math.PI / 2 };
}

export function forkliftTransform(
  forklift: Forklift,
  index: number,
  layout: YardLayout,
  docks: Dock[]
): YardTransform {
  if (forklift.status === 'charging') {
    return { x: layout.charging.x - 1.1 + (index % 2) * 2.2, z: layout.charging.z + 0.5, rotation: 0 };
  }

  if (forklift.dock) {
    const dockIndex = docks.findIndex((dock) => dock.code === forklift.dock?.code);
    if (dockIndex >= 0) {
      return {
        x: (layout.bayX[dockIndex] ?? 0) + 1.85,
        z: 4.15,
        rotation: Math.PI,
      };
    }
  }

  if (forklift.status === 'moving') {
    return { x: -2.2 + (index % 3) * 2.2, z: 8.6, rotation: Math.PI / 2 };
  }

  return {
    x: layout.staging.x - 2.1 + (index % 2) * 1.7,
    z: layout.staging.z + 3.1 + Math.floor(index / 2) * 1.5,
    rotation: -Math.PI / 2,
  };
}

function anchorFor(position: YardTransform, height = 1.2): SceneAnchor {
  return {
    target: [position.x, height, position.z],
    offset: [9.6, 10.4, 11.6],
  };
}

export function getSceneAnchor(
  selection: Selection,
  overview: Overview,
  layout: YardLayout
): SceneAnchor | null {
  if (selection.kind === 'warehouse') {
    return {
      target: [0, 1.4, layout.buildingCenterZ + 2.4],
      offset: [0, 0, 0],
    };
  }

  if (selection.kind === 'charger') {
    return anchorFor({ x: layout.charging.x, z: layout.charging.z, rotation: 0 }, 1.1);
  }

  if (selection.kind === 'dock') {
    const dockIndex = overview.docks.findIndex((dock) => dock.id === selection.id);
    if (dockIndex < 0) return null;
    return anchorFor({ x: layout.bayX[dockIndex] ?? 0, z: 1.4, rotation: 0 }, 1.1);
  }

  if (selection.kind === 'truck') {
    const live = getLivePosition(`truck:${selection.id}`);
    if (live) return anchorFor({ x: live.x, z: live.z, rotation: 0 }, 1.2);
    const index = overview.trucks.findIndex((truck) => truck.id === selection.id);
    if (index < 0) return null;
    return anchorFor(truckTransform(overview.trucks[index], index, layout, overview.docks), 1.2);
  }

  if (selection.kind === 'forklift') {
    const live = getLivePosition(`forklift:${selection.id}`);
    if (live) return anchorFor({ x: live.x, z: live.z, rotation: 0 }, 0.9);
    const index = overview.forklifts.findIndex((forklift) => forklift.id === selection.id);
    if (index < 0) return null;
    return anchorFor(
      forkliftTransform(overview.forklifts[index], index, layout, overview.docks),
      0.9
    );
  }

  if (selection.kind === 'shipment') {
    const shipment = overview.shipments.find((item) => item.id === selection.id);
    if (!shipment) return null;
    if (shipment.truck?.id) {
      const live = getLivePosition(`truck:${shipment.truck.id}`);
      if (live) return anchorFor({ x: live.x, z: live.z, rotation: 0 }, 1.2);
    }
    const truckIndex = shipment.truck
      ? overview.trucks.findIndex((truck) => truck.id === shipment.truck?.id)
      : -1;
    if (truckIndex >= 0) {
      return anchorFor(
        truckTransform(overview.trucks[truckIndex], truckIndex, layout, overview.docks),
        1.2
      );
    }
    return anchorFor({ x: 0, z: 2.4, rotation: 0 }, 1.3);
  }

  if (selection.kind === 'inventory') {
    const slots = stagedPalletSlots(layout);
    const invIndex = overview.inventory.findIndex((item) => item.id === selection.id);
    const slot = slots[Math.max(0, invIndex) % slots.length];
    return anchorFor({ x: slot.pos[0], z: slot.pos[2], rotation: 0 }, 1.0);
  }

  return null;
}

export function selectionPosition(
  selection: Selection,
  overview: Overview,
  layout: YardLayout
): Vec3 | null {
  if (selection.kind === 'warehouse') return [0, 0, layout.buildingCenterZ];
  if (selection.kind === 'charger') return [layout.charging.x, 3.0, layout.charging.z];
  if (selection.kind === 'dock') {
    const dockIndex = overview.docks.findIndex((dock) => dock.id === selection.id);
    if (dockIndex < 0) return null;
    return [layout.bayX[dockIndex] ?? 0, 4.4, layout.frontZ + 0.6];
  }
  if (selection.kind === 'truck') {
    const index = overview.trucks.findIndex((truck) => truck.id === selection.id);
    if (index < 0) return null;
    const transform = truckTransform(overview.trucks[index], index, layout, overview.docks);
    return [transform.x, 3.6, transform.z];
  }
  if (selection.kind === 'forklift') {
    const index = overview.forklifts.findIndex((forklift) => forklift.id === selection.id);
    if (index < 0) return null;
    const transform = forkliftTransform(overview.forklifts[index], index, layout, overview.docks);
    return [transform.x, 2.8, transform.z];
  }
  if (selection.kind === 'shipment') {
    const shipment = overview.shipments.find((item) => item.id === selection.id);
    if (!shipment) return null;
    const index = shipment.truck
      ? overview.trucks.findIndex((truck) => truck.id === shipment.truck?.id)
      : -1;
    if (index >= 0) {
      const transform = truckTransform(overview.trucks[index], index, layout, overview.docks);
      return [transform.x, 3.6, transform.z];
    }
    return [0, 6.5, layout.buildingCenterZ];
  }
  if (selection.kind === 'inventory') {
    const slots = stagedPalletSlots(layout);
    const invIndex = overview.inventory.findIndex((item) => item.id === selection.id);
    const slot = slots[Math.max(0, invIndex) % slots.length];
    return [slot.pos[0], 2.5, slot.pos[2]];
  }
  return null;
}

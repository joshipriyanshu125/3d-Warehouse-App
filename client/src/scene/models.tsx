import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Edges, Html, Instance, Instances, Outlines, RoundedBox, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import type { Dock, DockStatus, Forklift, Site, Truck } from '@/types';
import { DOCKED_TRUCK_Z, isGateOpen, notifyGateActivity, setLivePosition, type YardLayout } from './layout';
import { SelectionRing } from './SelectionRing';

const GLASS = '#22384c';
const TIRE = '#1f2937';

function useInteractive(onSelect?: () => void) {
  const [hovered, setHovered] = useState(false);
  useCursor(Boolean(onSelect) && hovered);

  if (!onSelect) {
    return { hovered: false, handlers: {} };
  }

  const handlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      setHovered(true);
    },
    onPointerOut: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      setHovered(false);
    },
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onSelect();
    },
  };

  return { hovered, handlers };
}

function shortestAngleDiff(from: number, to: number) {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function evalPolyline(
  points: Array<[number, number]>,
  t: number
): { x: number; z: number; angle: number } {
  const segCount = points.length - 1;
  const scaled = Math.max(0, Math.min(0.9999, t)) * segCount;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;
  const [x1, z1] = points[idx];
  const [x2, z2] = points[idx + 1];
  const dx = x2 - x1;
  const dz = z2 - z1;
  return {
    x: x1 + dx * localT,
    z: z1 + dz * localT,
    angle: Math.atan2(dx, dz),
  };
}

function Beacon({
  color,
  position,
  active = true,
  size = 0.1,
}: {
  color: string;
  position: [number, number, number];
  active?: boolean;
  size?: number;
}) {
  const material = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!material.current) return;
    material.current.emissiveIntensity = active
      ? 1.5 + Math.abs(Math.sin(clock.elapsedTime * 4.2)) * 1.3
      : 0.35;
  });

  return (
    <mesh position={position}>
      <sphereGeometry args={[size, 12, 12]} />
      <meshStandardMaterial
        ref={material}
        color={color}
        emissive={color}
        emissiveIntensity={1.4}
        toneMapped={false}
      />
    </mesh>
  );
}

function Wheel({ position }: { position: [number, number, number] }) {
  const side = position[0] < 0 ? -1 : 1;

  return (
    <group position={position} rotation={[0, 0, side * Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.3, 48]} />
        <meshStandardMaterial color="#111315" roughness={0.94} />
      </mesh>
      <mesh position={[0, -side * 0.107, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.34, 0.045, 10, 40]} />
        <meshStandardMaterial color="#080a0b" roughness={0.9} />
      </mesh>
      <mesh position={[0, -side * 0.128, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.025, 36]} />
        <meshStandardMaterial color="#aebbc5" metalness={0.72} roughness={0.3} />
      </mesh>
      <mesh position={[0, -side * 0.147, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.035, 24]} />
        <meshStandardMaterial color="#647584" metalness={0.68} roughness={0.34} />
      </mesh>
      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 0.215, -side * 0.159, Math.sin(angle) * 0.215]}
          >
            <cylinderGeometry args={[0.025, 0.025, 0.024, 8]} />
            <meshStandardMaterial color="#e2e8ed" metalness={0.76} roughness={0.28} />
          </mesh>
        );
      })}
    </group>
  );
}

function createTrailerDecal(carrier: string, code: string, accent: string) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;

  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = accent;
  context.fillRect(0, 0, 24, canvas.height);
  context.fillRect(24, 218, canvas.width - 24, 38);
  context.fillStyle = '#ffffff';
  context.font = '700 27px Arial, sans-serif';
  context.fillText('FREIGHT  ·  ' + code, 54, 244, 660);
  context.fillStyle = '#20384b';
  context.font = '700 68px Arial, sans-serif';
  context.fillText(carrier.toUpperCase(), 54, 145, 660);
  context.fillStyle = accent;
  context.fillRect(54, 167, Math.min(220, Math.max(110, carrier.length * 16)), 8);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/* -------------------------------------------------------------------------- */
/*                                    Truck                                   */
/* -------------------------------------------------------------------------- */

interface TruckModelProps {
  truck: Truck;
  index: number;
  layout: YardLayout;
  docks: Dock[];
  position: [number, number, number];
  rotation?: number;
  selected: boolean;
  onSelect: () => void;
}

const TRUCK_STATUS_COLOR: Record<string, string> = {
  loading: '#f59e0b',
  unloading: '#f59e0b',
  docking: '#2563eb',
  en_route: '#0ea5e9',
  on_site: '#8b5cf6',
  scheduled: '#94a3b8',
  departed: '#22c55e',
  delayed: '#ef4444',
};

export function TruckModel({
  truck,
  index,
  layout,
  docks,
  position,
  rotation = 0,
  selected,
  onSelect,
}: TruckModelProps) {
  const accent = truck.carrierColor || '#2563eb';
  const active = truck.status === 'loading' || truck.status === 'unloading' || truck.status === 'docking';
  const decalTexture = useMemo(
    () => createTrailerDecal(truck.carrier, truck.code, accent),
    [truck.carrier, truck.code, accent]
  );
  const { hovered, handlers } = useInteractive(onSelect);
  const groupRef = useRef<THREE.Group>(null);
  const initialized = useRef(false);

  const dockedIndex = truck.dock ? docks.findIndex((d) => d.code === truck.dock?.code) : -1;
  const bayX = dockedIndex >= 0 ? (layout.bayX[dockedIndex] ?? 0) : 0;

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    if (!initialized.current) {
      group.position.set(position[0], position[1], position[2]);
      group.rotation.y = rotation;
      initialized.current = true;
    }

    const elapsed = clock.elapsedTime;
    let targetX = position[0];
    let targetZ = position[2];
    let targetRot = rotation;

    if (truck.status === 'docking') {
      // Smooth 14s reversing maneuver into the assigned dock bay
      const cycle = ((elapsed + index * 3.1) % 14) / 14;
      if (cycle < 0.3) {
        const p = cycle / 0.3;
        targetX = THREE.MathUtils.lerp(bayX - 6.2, bayX + 1.2, p);
        targetZ = THREE.MathUtils.lerp(10.8, 9.6, p);
        targetRot = Math.PI / 2;
      } else if (cycle < 0.5) {
        const p = (cycle - 0.3) / 0.2;
        targetX = THREE.MathUtils.lerp(bayX + 1.2, bayX, p);
        targetZ = THREE.MathUtils.lerp(9.6, 6.2, p);
        targetRot = THREE.MathUtils.lerp(Math.PI / 2, 0, p);
      } else if (cycle < 0.84) {
        const p = (cycle - 0.5) / 0.34;
        const ease = p * p * (3 - 2 * p);
        targetX = bayX;
        targetZ = THREE.MathUtils.lerp(6.2, DOCKED_TRUCK_Z, ease);
        targetRot = 0;
      } else {
        targetX = bayX;
        targetZ = DOCKED_TRUCK_Z;
        targetRot = 0;
      }
    } else if (truck.status === 'en_route') {
      // Cruise along west access road, lift Gate A barrier, enter yard staging lane
      const cycle = ((elapsed + index * 4.7) % 18) / 18;
      if (cycle < 0.45) {
        const p = cycle / 0.45;
        targetX = THREE.MathUtils.lerp(-27, layout.gateX, p);
        targetZ = layout.roadZ + 1.3;
        targetRot = Math.PI / 2;
      } else if (cycle < 0.72) {
        const p = (cycle - 0.45) / 0.27;
        targetX = layout.gateX;
        targetZ = THREE.MathUtils.lerp(layout.roadZ + 1.3, 10.6, p);
        targetRot = Math.PI;
      } else {
        const p = (cycle - 0.72) / 0.28;
        targetX = THREE.MathUtils.lerp(layout.gateX, layout.gateX + 4.2, p);
        targetZ = THREE.MathUtils.lerp(10.6, 10.2, p);
        targetRot = Math.PI / 2;
      }
      if (Math.abs(targetX - layout.gateX) < 3.5 && targetZ > 11.5) {
        notifyGateActivity(elapsed);
      }
    } else if (truck.status === 'departed') {
      const cycle = ((elapsed + index * 5.2) % 14) / 14;
      targetX = THREE.MathUtils.lerp(layout.gateX, 28, cycle);
      targetZ = layout.roadZ - 1.35;
      targetRot = Math.PI / 2;
      if (Math.abs(targetX - layout.gateX) < 3.5) {
        notifyGateActivity(elapsed);
      }
    }

    const posEase = 1 - Math.exp(-delta * 6.5);
    group.position.x = THREE.MathUtils.lerp(group.position.x, targetX, posEase);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, posEase);
    const diff = shortestAngleDiff(group.rotation.y, targetRot);
    group.rotation.y += diff * (1 - Math.exp(-delta * 6.5));

    setLivePosition(`truck:${truck.id}`, group.position.x, 0, group.position.z);
  });

  const statusText = truck.status.replace('_', ' ');

  return (
    <group ref={groupRef} position={position} rotation-y={rotation} {...handlers}>
      {selected ? <SelectionRing position={[0, 0.05, 1.35]} radius={3.5} color="#2563eb" /> : null}

      {/* Trailer body */}
      <RoundedBox
        args={[2.42, 2.55, 5.85]}
        radius={0.075}
        smoothness={4}
        position={[0, 1.78, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={hovered ? '#ffffff' : '#f6f9fc'}
          roughness={0.72}
          metalness={0.06}
        >
          {selected ? <Outlines thickness={0.05} color="#2563eb" screenspace={false} /> : null}
        </meshStandardMaterial>
        <Edges color="#aebdc8" threshold={24} />
      </RoundedBox>

      {/* Corrugated aluminum trailer panels */}
      <Instances range={32}>
        <boxGeometry args={[0.025, 1, 0.035]} />
        <meshStandardMaterial color="#d9e1e7" roughness={0.8} />
        {Array.from({ length: 16 }, (_, index) =>
          [-1, 1].map((side) => (
            <Instance
              key={`${side}-${index}`}
              position={[side * 1.218, 1.78, -2.55 + index * 0.34]}
              scale={[1, 2.23, 1]}
            />
          ))
        )}
      </Instances>

      {/* Carrier side stripe and printed trailer livery */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[2.46, 0.34, 5.88]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
      {decalTexture
        ? [-1, 1].map((side) => (
            <mesh
              key={`decal-${side}`}
              position={[side * 1.232, 1.83, 0.18]}
              rotation-y={side * (Math.PI / 2)}
            >
              <planeGeometry args={[3.1, 1.03]} />
              <meshStandardMaterial map={decalTexture} roughness={0.8} metalness={0.02} />
            </mesh>
          ))
        : null}
      {[-1.225, 1.225].map((x) => (
        <mesh key={x} position={[x, 1.92, 0.25]}>
          <boxGeometry args={[0.02, 0.56, 2.6]} />
          <meshStandardMaterial color={accent} roughness={0.45} opacity={0.85} transparent />
        </mesh>
      ))}

      {/* Rear doors */}
      <mesh position={[0, 1.8, -2.94]} castShadow>
        <boxGeometry args={[2.42, 2.44, 0.08]} />
        <meshStandardMaterial color="#e8eff6" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.8, -2.99]}>
        <boxGeometry args={[0.06, 2.35, 0.04]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <group key={x} position={[x, 1.45, -3.01]}>
          <mesh>
            <boxGeometry args={[0.05, 0.9, 0.03]} />
            <meshStandardMaterial color="#64748b" />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.16, 0.08, 0.05]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
        </group>
      ))}

      {/* Rear bumper / underride guard */}
      <mesh position={[0, 0.42, -2.9]} castShadow>
        <boxGeometry args={[2.28, 0.22, 0.16]} />
        <meshStandardMaterial color="#334155" metalness={0.35} roughness={0.5} />
      </mesh>

      {/* Chassis rails and landing legs */}
      <mesh position={[0, 0.42, 0.3]} castShadow>
        <boxGeometry args={[2.2, 0.3, 6.5]} />
        <meshStandardMaterial color="#243447" roughness={0.65} />
      </mesh>
      {[-0.9, 0.9].map((x) => (
        <mesh key={`rail-${x}`} position={[x, 0.56, 0.15]} castShadow>
          <boxGeometry args={[0.12, 0.2, 6.25]} />
          <meshStandardMaterial color="#40515f" metalness={0.42} roughness={0.48} />
        </mesh>
      ))}
      {[-0.72, 0.72].map((x) => (
        <group key={`landing-leg-${x}`} position={[x, 0.32, 2.12]}>
          <mesh castShadow>
            <boxGeometry args={[0.08, 0.63, 0.1]} />
            <meshStandardMaterial color="#687782" metalness={0.55} roughness={0.42} />
          </mesh>
          <mesh position={[0, -0.28, 0.08]}>
            <boxGeometry args={[0.28, 0.08, 0.24]} />
            <meshStandardMaterial color="#85929a" metalness={0.48} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Cab */}
      <RoundedBox
        args={[2.28, 2.1, 2.45]}
        radius={0.17}
        smoothness={5}
        position={[0, 1.72, 3.62]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#f1f5f7" roughness={0.46} metalness={0.08} />
        <Edges color="#6f8798" threshold={28} />
      </RoundedBox>
      <mesh position={[0, 2.02, 4.88]} rotation-x={-0.12}>
        <boxGeometry args={[1.86, 0.82, 0.045]} />
        <meshStandardMaterial color="#173548" roughness={0.18} metalness={0.42} />
      </mesh>
      {[-1.155, 1.155].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.95, 3.78]}>
            <boxGeometry args={[0.04, 0.76, 1.12]} />
            <meshStandardMaterial color="#193448" roughness={0.22} metalness={0.38} />
          </mesh>
          <mesh position={[x * 1.012, 1.96, 3.78]}>
            <boxGeometry args={[0.025, 0.61, 0.94]} />
            <meshStandardMaterial color="#29495a" roughness={0.2} metalness={0.35} />
          </mesh>
          <mesh position={[x * 1.022, 1.16, 3.42]}>
            <boxGeometry args={[0.035, 0.13, 0.82]} />
            <meshStandardMaterial color={accent} roughness={0.55} metalness={0.05} />
          </mesh>
          <mesh position={[x * 1.02, 1.38, 3.58]}>
            <boxGeometry args={[0.035, 0.055, 0.22]} />
            <meshStandardMaterial color="#d9e1e5" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[x * 1.02, 2.12, 4.43]}>
            <boxGeometry args={[0.07, 0.06, 0.48]} />
            <meshStandardMaterial color="#374955" metalness={0.55} roughness={0.42} />
          </mesh>
          <RoundedBox
            args={[0.14, 0.28, 0.36]}
            radius={0.035}
            smoothness={3}
            position={[x * 1.1, 2.18, 4.56]}
            castShadow
          >
            <meshStandardMaterial color="#263944" roughness={0.42} metalness={0.35} />
          </RoundedBox>
        </group>
      ))}

      {/* Cab roof and carrier color accents */}
      <RoundedBox args={[2.14, 0.24, 2.32]} radius={0.1} smoothness={4} position={[0, 2.84, 3.62]} castShadow>
        <meshStandardMaterial color="#f4f7f9" roughness={0.48} metalness={0.08} />
      </RoundedBox>
      <mesh position={[0, 2.73, 3.18]}>
        <boxGeometry args={[2.04, 0.055, 1.1]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
      <RoundedBox args={[1.9, 0.12, 0.18]} radius={0.035} smoothness={3} position={[0, 2.47, 4.78]}>
        <meshStandardMaterial color="#d9e1e5" roughness={0.5} metalness={0.18} />
      </RoundedBox>

      {/* Front grille, bumper, lights and plate */}
      <RoundedBox
        args={[1.58, 0.66, 0.07]}
        radius={0.08}
        smoothness={4}
        position={[0, 0.9, 4.88]}
      >
        <meshStandardMaterial color="#172630" roughness={0.48} metalness={0.38} />
      </RoundedBox>
      {Array.from({ length: 8 }, (_, index) => (
        <mesh key={`grille-${index}`} position={[-0.63 + index * 0.18, 0.9, 4.927]}>
          <boxGeometry args={[0.035, 0.53, 0.018]} />
          <meshStandardMaterial color="#6d7e87" metalness={0.62} roughness={0.34} />
        </mesh>
      ))}
      <RoundedBox
        args={[2.36, 0.38, 0.24]}
        radius={0.09}
        smoothness={4}
        position={[0, 0.36, 4.98]}
        castShadow
      >
        <meshStandardMaterial color="#53636d" roughness={0.55} metalness={0.3} />
      </RoundedBox>
      {[-0.8, 0.8].map((x) => (
        <group key={x}>
          <RoundedBox
            args={[0.43, 0.3, 0.075]}
            radius={0.06}
            smoothness={4}
            position={[x, 1.13, 4.94]}
          >
            <meshStandardMaterial color="#e2eaf0" roughness={0.25} metalness={0.08} />
          </RoundedBox>
          <RoundedBox
            args={[0.31, 0.18, 0.035]}
            radius={0.045}
            smoothness={4}
            position={[x, 1.13, 4.99]}
          >
            <meshStandardMaterial
              color="#fff4ca"
              emissive="#f6d365"
              emissiveIntensity={active ? 0.9 : 0.35}
              toneMapped={false}
            />
          </RoundedBox>
          <mesh position={[x * 1.43, 1.12, 4.97]}>
            <boxGeometry args={[0.12, 0.16, 0.045]} />
            <meshStandardMaterial color="#f28c48" emissive="#e57635" emissiveIntensity={0.26} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.56, 5.108]}>
        <boxGeometry args={[0.48, 0.12, 0.025]} />
        <meshStandardMaterial color="#e8edf0" metalness={0.35} roughness={0.35} />
      </mesh>

      {/* Multi-axle tractor and trailer running gear */}
      {[
        // Steer axle: single tires sit just outside the cab's wheel arches.
        [-1.5, 0.52, 3.92], [1.5, 0.52, 3.92],
        // Tractor tandem and trailer tandem: paired dual tires on both sides.
        ...[2.08, 1.18, -1.95, -2.5].flatMap((z) => [
          [-1.22, 0.52, z] as [number, number, number],
          [1.22, 0.52, z] as [number, number, number],
          [-1.49, 0.52, z] as [number, number, number],
          [1.49, 0.52, z] as [number, number, number],
        ]),
      ].map(([x, y, z], index) => (
        <Wheel key={`wheel-${index}`} position={[x, y, z]} />
      ))}

      {/* Side reflectors and rear lighting */}
      {[-1, 1].map((side) => (
        <group key={`reflectors-${side}`}>
          {[-2.55, -1.15, 0.4, 1.75].map((z) => (
            <mesh key={z} position={[side * 1.235, 0.58, z]}>
              <boxGeometry args={[0.035, 0.11, 0.22]} />
              <meshStandardMaterial color={z < -2 ? '#ef4444' : '#f59e0b'} emissive={z < -2 ? '#b91c1c' : '#c2410c'} emissiveIntensity={0.18} />
            </mesh>
          ))}
        </group>
      ))}
      {[-0.83, 0.83].map((x) => (
        <RoundedBox
          key={`tail-lamp-${x}`}
          args={[0.28, 0.42, 0.07]}
          radius={0.04}
          smoothness={3}
          position={[x, 0.65, -3.006]}
        >
          <meshStandardMaterial color="#bb2d37" emissive="#e11d48" emissiveIntensity={0.3} />
        </RoundedBox>
      ))}

      {truck.status === 'delayed' ? (
        <Beacon color="#ef4444" position={[0, 3.48, 3.6]} size={0.12} />
      ) : active ? (
        <Beacon color="#22c55e" position={[0, 3.48, 3.6]} size={0.11} />
      ) : null}

      {selected ? (
        <Html position={[0, 3.85, 1.0]} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
          <div className="pointer-events-none flex select-none items-center gap-2 whitespace-nowrap rounded-xl border border-white/80 bg-ink-900/90 px-2.5 py-1.5 shadow-float backdrop-blur-md">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: TRUCK_STATUS_COLOR[truck.status] || '#2563eb' }}
            />
            <span className="text-[10px] font-semibold text-white">{truck.code}</span>
            <span className="h-2.5 w-px bg-white/20" />
            <span className="text-[9px] font-medium capitalize text-white/75">{statusText}</span>
          </div>
        </Html>
      ) : null}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Forklift                                  */
/* -------------------------------------------------------------------------- */

interface ForkliftModelProps {
  forklift: Forklift;
  index: number;
  layout: YardLayout;
  docks: Dock[];
  position: [number, number, number];
  rotation?: number;
  selected: boolean;
  labelsVisible: boolean;
  onSelect: () => void;
}

const FORKLIFT_DOT: Record<string, string> = {
  loading: '#f59e0b',
  unloading: '#f59e0b',
  moving: '#2563eb',
  charging: '#8b5cf6',
  idle: '#94a3b8',
  maintenance: '#ef4444',
};

export function ForkliftModel({
  forklift,
  index,
  layout,
  docks,
  position,
  rotation = 0,
  selected,
  labelsVisible,
  onSelect,
}: ForkliftModelProps) {
  const { hovered, handlers } = useInteractive(onSelect);
  const groupRef = useRef<THREE.Group>(null);
  const lift = useRef<THREE.Group>(null);
  const initialized = useRef(false);

  const working = forklift.status === 'loading' || forklift.status === 'unloading';
  const activeMoving = working || forklift.status === 'moving';
  const dockIdx = forklift.dock ? docks.findIndex((d) => d.code === forklift.dock?.code) : -1;
  const dockBayX =
    dockIdx >= 0
      ? (layout.bayX[dockIdx] ?? 0)
      : (layout.bayX[index % layout.bayX.length] ?? 0);

  const waypoints = useMemo<Array<[number, number]>>(
    () => [
      [dockBayX, 6.9],
      [dockBayX, 8.8],
      [layout.staging.x - 3.2, 8.8],
      [layout.staging.x - 1.9, layout.staging.z + 0.4],
    ],
    [dockBayX, layout.staging.x, layout.staging.z]
  );

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    if (!initialized.current) {
      group.position.set(position[0], position[1], position[2]);
      group.rotation.y = rotation;
      initialized.current = true;
    }

    const elapsed = clock.elapsedTime;

    if (activeMoving) {
      // Smooth 14-second back-and-forth path between dock bay and staging
      const period = 14;
      const raw = ((elapsed + index * 3.7) % period) / period;
      const pingPong = raw < 0.5 ? raw * 2 : (1 - raw) * 2;
      // Pause gently at endpoints (0 and 1) so lift animation can raise/lower
      const clamped = THREE.MathUtils.clamp((pingPong - 0.08) / 0.84, 0, 1);
      const sample = evalPolyline(waypoints, clamped);
      const heading = raw < 0.5 ? sample.angle + Math.PI : sample.angle;

      const ease = 1 - Math.exp(-delta * 8);
      group.position.x = THREE.MathUtils.lerp(group.position.x, sample.x, ease);
      group.position.z = THREE.MathUtils.lerp(group.position.z, sample.z, ease);
      group.rotation.y += shortestAngleDiff(group.rotation.y, heading) * (1 - Math.exp(-delta * 7));

      if (lift.current) {
        const atDockOrStaging = pingPong < 0.1 || pingPong > 0.9;
        const targetLift = atDockOrStaging ? 0.55 + Math.sin(elapsed * 3.5) * 0.22 : 0.34;
        lift.current.position.y = THREE.MathUtils.lerp(lift.current.position.y, targetLift, ease);
      }
    } else {
      const ease = 1 - Math.exp(-delta * 5);
      group.position.x = THREE.MathUtils.lerp(group.position.x, position[0], ease);
      group.position.z = THREE.MathUtils.lerp(group.position.z, position[2], ease);
      group.rotation.y += shortestAngleDiff(group.rotation.y, rotation) * ease;
      if (lift.current) {
        lift.current.position.y = THREE.MathUtils.lerp(lift.current.position.y, 0.2, ease);
      }
    }

    setLivePosition(`forklift:${forklift.id}`, group.position.x, 0, group.position.z);
  });

  const hasCargo = ['loading', 'unloading', 'moving'].includes(forklift.status);

  return (
    <group ref={groupRef} position={position} rotation-y={rotation} {...handlers}>
      {selected ? <SelectionRing position={[0, 0.04, 0]} radius={1.2} color="#2563eb" /> : null}

      {/* Wheels */}
      {[ 
        [-0.54, 0.29, 0.5],
        [0.54, 0.29, 0.5],
        [-0.54, 0.29, -0.52],
        [0.54, 0.29, -0.52],
      ].map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.27, 0.27, 0.22, 32]} />
            <meshStandardMaterial color={TIRE} roughness={0.88} />
          </mesh>
          <mesh position={[0, x < 0 ? 0.118 : -0.118, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.025, 24]} />
            <meshStandardMaterial color="#aebbc5" metalness={0.72} roughness={0.3} />
          </mesh>
          <mesh position={[0, x < 0 ? 0.136 : -0.136, 0]}>
            <cylinderGeometry args={[0.082, 0.082, 0.026, 20]} />
            <meshStandardMaterial color="#526575" metalness={0.65} roughness={0.34} />
          </mesh>
        </group>
      ))}

      {/* Counterweight and body */}
      <RoundedBox args={[1.02, 0.66, 1.28]} radius={0.18} smoothness={5} position={[0, 0.68, 0.3]} castShadow receiveShadow>
        <meshStandardMaterial color={hovered ? '#ffd875' : '#e9a92e'} roughness={0.48} metalness={0.14}>
          {selected ? <Outlines thickness={0.05} color="#2563eb" screenspace={false} /> : null}
        </meshStandardMaterial>
        <Edges color="#b98518" threshold={25} />
      </RoundedBox>
      <RoundedBox args={[0.94, 0.78, 0.36]} radius={0.12} smoothness={4} position={[0, 0.72, 0.98]} castShadow>
        <meshStandardMaterial color="#d9931e" roughness={0.55} metalness={0.12} />
      </RoundedBox>
      <mesh position={[0, 0.47, 0.972]}>
        <boxGeometry args={[0.54, 0.16, 0.026]} />
        <meshStandardMaterial color="#202b34" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.49, 1.0]}>
        <boxGeometry args={[0.32, 0.065, 0.018]} />
        <meshStandardMaterial color="#dce4e8" metalness={0.55} roughness={0.36} />
      </mesh>

      {/* Operator seat & steering */}
      <mesh position={[0, 1.08, 0.3]}>
        <boxGeometry args={[0.48, 0.16, 0.5]} />
        <meshStandardMaterial color="#26374a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.28, 0.55]}>
        <boxGeometry args={[0.48, 0.42, 0.12]} />
        <meshStandardMaterial color="#26374a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.18, -0.05]} rotation-x={0.5}>
        <cylinderGeometry args={[0.035, 0.035, 0.5, 8]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <mesh position={[0, 1.38, -0.15]} rotation-x={-0.35}>
        <torusGeometry args={[0.2, 0.035, 8, 20]} />
        <meshStandardMaterial color="#111827" />
      </mesh>

      {/* Overhead guard */}
      {[
        [-0.44, 1.6, 0.62],
        [0.44, 1.6, 0.62],
        [-0.44, 1.6, -0.4],
        [0.44, 1.6, -0.4],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.055, 1.05, 0.055]} />
          <meshStandardMaterial color="#38495c" metalness={0.3} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 2.14, 0.08]} castShadow>
        <boxGeometry args={[1.02, 0.08, 1.2]} />
        <meshStandardMaterial color="#40546b" metalness={0.3} roughness={0.5} />
      </mesh>

      {/* Mast */}
      {[-0.34, 0.34].map((x) => (
        <mesh key={x} position={[x, 1.32, -0.76]} castShadow>
          <boxGeometry args={[0.09, 2, 0.09]} />
          <meshStandardMaterial color="#53677c" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 2.32, -0.76]}>
        <boxGeometry args={[0.8, 0.08, 0.12]} />
        <meshStandardMaterial color="#53677c" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Lifting carriage */}
      <group ref={lift} position={[0, 0.2, 0]}>
        <mesh position={[0, 0.28, -0.76]}>
          <boxGeometry args={[0.78, 0.1, 0.1]} />
          <meshStandardMaterial color="#2f4053" metalness={0.4} />
        </mesh>
        {[-0.24, 0.24].map((x) => (
          <mesh key={x} position={[x, 0.16, -1.42]} castShadow>
            <boxGeometry args={[0.13, 0.06, 1.15]} />
            <meshStandardMaterial color="#64748b" metalness={0.55} roughness={0.35} />
          </mesh>
        ))}
        {hasCargo ? (
          <group position={[0, 0.16, -1.35]}>
            <mesh position={[0, 0.1, 0]} castShadow>
              <boxGeometry args={[0.95, 0.14, 0.85]} />
              <meshStandardMaterial color="#b78857" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.55, 0]} castShadow>
              <boxGeometry args={[0.82, 0.72, 0.72]} />
              <meshStandardMaterial color="#e4c79f" roughness={0.8} />
              <Edges color="#b08f66" threshold={20} />
            </mesh>
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[0.86, 0.76, 0.76]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.14} roughness={0.2} />
            </mesh>
          </group>
        ) : null}
      </group>

      <Beacon
        color={working ? '#22c55e' : '#f59e0b'}
        position={[0, 2.26, 0.68]}
        active={activeMoving}
        size={0.075}
      />

      {selected ? (
        <Html position={[0, 2.9, 0]} center zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}>
          <div className="pointer-events-none flex select-none items-center gap-2 whitespace-nowrap rounded-xl border border-white/80 bg-ink-900/90 px-2.5 py-1.5 shadow-float backdrop-blur-md">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: FORKLIFT_DOT[forklift.status] || '#2563eb' }}
            />
            <span className="text-[10px] font-semibold text-white">{forklift.code}</span>
            <span className="h-2.5 w-px bg-white/20" />
            <span className="text-[9px] font-medium capitalize text-white/75">
              {forklift.status.replace('_', ' ')}
            </span>
          </div>
        </Html>
      ) : labelsVisible ? (
        <Html position={[0, 2.65, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className="pointer-events-none flex select-none items-center gap-1 whitespace-nowrap rounded-md border border-white/80 bg-white/88 px-1.5 py-0.5 text-[7.5px] font-bold tracking-[0.04em] text-ink-600 shadow-sm backdrop-blur">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: FORKLIFT_DOT[forklift.status] || '#94a3b8' }}
            />
            {forklift.code}
          </div>
        </Html>
      ) : null}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Warehouse                                 */
/* -------------------------------------------------------------------------- */

interface WarehouseBuildingProps {
  site: Site;
  layout: YardLayout;
  selected: boolean;
  onSelect: () => void;
}

export function WarehouseBuilding({ site, layout, selected, onSelect }: WarehouseBuildingProps) {
  const accent = site.accent || '#2563eb';
  const { hovered, handlers } = useInteractive(onSelect);
  const { buildingWidth: width, buildingDepth: depth, buildingCenterZ: centerZ, frontZ, backZ, variant } = layout;
  const height = variant === 'robotics' ? 5.8 : variant === 'dc' ? 5.5 : 5.2;
  const roofY = height + 0.18;

  const isCold = variant === 'cold';
  const isRobotics = variant === 'robotics';
  const isCrossdock = variant === 'crossdock';
  const isLightShell = isCold || isRobotics;

  const wallFront = hovered
    ? isLightShell
      ? '#ffffff'
      : '#3d78f8'
    : isLightShell
      ? '#f3f7fc'
      : '#2f6bed';
  const wallSide = hovered
    ? isLightShell
      ? '#f8fbff'
      : '#3d78f8'
    : isLightShell
      ? '#e6eef7'
      : '#2454c9';
  const wallBack = hovered
    ? isLightShell
      ? '#f8fbff'
      : '#3d78f8'
    : isLightShell
      ? '#edf3fa'
      : '#2a5edb';
  const roofColor = hovered
    ? isCold
      ? '#f8fbff'
      : '#3a70ef'
    : isCold
      ? '#eef4fb'
      : '#2b5fe0';

  return (
    <group {...handlers}>
      {/* Foundation slab */}
      <RoundedBox
        args={[width + 1.8, 0.28, depth + 1.6]}
        radius={0.08}
        smoothness={2}
        position={[0, 0.14, centerZ]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color="#dbe6f3" roughness={0.85} />
      </RoundedBox>

      {/* Main shell */}
      <mesh position={[0, height / 2 + 0.2, backZ]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.34]} />
        <meshStandardMaterial color={wallBack} roughness={0.58} metalness={0.05} />
      </mesh>
      {[-width / 2, width / 2].map((x) => (
        <mesh key={x} position={[x, height / 2 + 0.2, centerZ]} castShadow receiveShadow>
          <boxGeometry args={[0.34, height, depth]} />
          <meshStandardMaterial color={wallSide} roughness={0.58} metalness={0.05} />
        </mesh>
      ))}
      <mesh position={[0, height / 2 + 0.2, frontZ]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.3]} />
        <meshStandardMaterial color={wallFront} roughness={0.56} metalness={0.05} />
      </mesh>

      {/* Cladding seams */}
      {Array.from({ length: Math.floor(width / 2.4) }, (_, idx) => (
        <mesh
          key={`seam-${idx}`}
          position={[-width / 2 + 1.2 + idx * 2.4, height / 2 + 0.2, frontZ + 0.16]}
        >
          <boxGeometry args={[0.025, height - 0.3, 0.02]} />
          <meshStandardMaterial color={isLightShell ? '#cbd9ea' : '#4a7cf0'} />
        </mesh>
      ))}

      {/* Header trim band + kick plate */}
      <mesh position={[0, height - 0.32, frontZ + 0.17]} castShadow>
        <boxGeometry args={[width + 0.08, isLightShell ? 0.42 : 0.28, 0.08]} />
        <meshStandardMaterial color={isLightShell ? '#2563eb' : '#f2f7ff'} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.34, frontZ + 0.17]}>
        <boxGeometry args={[width + 0.08, 0.16, 0.06]} />
        <meshStandardMaterial color="#e6eefb" roughness={0.7} />
      </mesh>

      {/* Side windows */}
      {[-width / 2 - 0.02, width / 2 + 0.02].map((x, side) => (
        <group key={side} position={[x, 0, centerZ]}>
          {[-1.5, 0.7].map((offset) => (
            <mesh key={offset} position={[side === 0 ? -0.17 : 0.17, 3.1, offset]}>
              <boxGeometry args={[0.04, 1.05, 1.5]} />
              <meshStandardMaterial color={GLASS} roughness={0.18} metalness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Roof */}
      {isCrossdock ? (
        <group position={[0, roofY, centerZ]}>
          <RoundedBox args={[width + 2, 0.3, depth + 1.8]} radius={0.14} smoothness={2} castShadow receiveShadow>
            <meshStandardMaterial color="#2563eb" roughness={0.62} />
          </RoundedBox>
          <mesh position={[0, 0.65, -depth * 0.23]} rotation-x={-0.18} castShadow receiveShadow>
            <boxGeometry args={[width + 1.9, 0.18, depth * 0.56]} />
            <meshStandardMaterial color={roofColor} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.65, depth * 0.23]} rotation-x={0.18} castShadow receiveShadow>
            <boxGeometry args={[width + 1.9, 0.18, depth * 0.56]} />
            <meshStandardMaterial color="#3b74f6" roughness={0.62} />
          </mesh>
        </group>
      ) : (
        <>
          <RoundedBox
            args={[width + 2, 0.36, depth + 1.8]}
            radius={0.16}
            smoothness={3}
            position={[0, roofY, centerZ]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color={roofColor} roughness={0.66} />
          </RoundedBox>
          <mesh position={[0, roofY + 0.19, frontZ + 0.4]}>
            <boxGeometry args={[width + 2.1, 0.06, 0.24]} />
            <meshStandardMaterial color={isCold ? '#2563eb' : '#eef4ff'} roughness={0.5} />
          </mesh>
        </>
      )}

      {/* Painted roof roundel (hub) */}
      {!isCrossdock ? (
        <>
          <mesh rotation-x={-Math.PI / 2} position={[width * 0.2, roofY + 0.195, centerZ + 0.6]}>
            <ringGeometry args={[0.92, 1.24, 40]} />
            <meshBasicMaterial color={isLightShell ? '#2563eb' : '#f6f9ff'} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[width * 0.2, roofY + 0.195, centerZ + 0.6]}>
            <circleGeometry args={[0.5, 32]} />
            <meshBasicMaterial color={accent} />
          </mesh>
        </>
      ) : null}

      {/* Skylights or solar panels */}
      {[-1, 0, 1].map((slot) => (
        <mesh
          key={slot}
          position={[slot * (width * 0.25), roofY + (isCrossdock ? 0.95 : 0.2), centerZ - 1.1]}
          castShadow
        >
          <boxGeometry args={[width * 0.16, 0.08, 1.1]} />
          <meshStandardMaterial
            color={isRobotics ? '#1e3a8a' : '#78a6ff'}
            emissive={isRobotics ? '#2563eb' : '#5b8dff'}
            emissiveIntensity={0.25}
            roughness={0.25}
            metalness={0.3}
          />
        </mesh>
      ))}

      {/* Rooftop HVAC / chillers */}
      {(isCold ? [-width * 0.28, 0, width * 0.28] : [-width * 0.24, width * 0.26]).map((x, idx) => (
        <group key={idx} position={[x, roofY + (isCrossdock ? 0.95 : 0.46), centerZ + 1.2]}>
          <mesh castShadow>
            <boxGeometry args={[isCold ? 1.85 : 1.45, isCold ? 0.72 : 0.55, 1.05]} />
            <meshStandardMaterial color="#dbe7ff" roughness={0.65} metalness={0.2} />
          </mesh>
          <mesh position={[0, isCold ? 0.38 : 0.3, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.04, 20]} />
            <meshStandardMaterial color="#8fa7c9" roughness={0.5} metalness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Office annex */}
      <group position={[width / 2 + 1.6, 0, centerZ - 0.6]}>
        <mesh position={[0, 1.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 3.4, 4.2]} />
          <meshStandardMaterial color="#f3f8fc" roughness={0.55} />
        </mesh>
        <mesh position={[0, 3.55, 0]} castShadow>
          <boxGeometry args={[3.8, 0.24, 4.6]} />
          <meshStandardMaterial color="#d9e5ef" roughness={0.7} />
        </mesh>
        <mesh position={[0.02, 3.7, 0]}>
          <boxGeometry args={[3.84, 0.06, 4.64]} />
          <meshStandardMaterial color={isLightShell ? '#2563eb' : '#eef4ff'} />
        </mesh>
        {[-1.1, 0.35, 1.4].map((z) => (
          <mesh key={z} position={[1.72, 2.25, z]}>
            <boxGeometry args={[0.04, 0.95, 1.1]} />
            <meshStandardMaterial color={GLASS} roughness={0.16} metalness={0.55} />
          </mesh>
        ))}
        <mesh position={[1.72, 0.85, 0.2]}>
          <boxGeometry args={[0.05, 1.55, 0.9]} />
          <meshStandardMaterial color="#58708a" roughness={0.4} metalness={0.2} />
        </mesh>
      </group>

      {/* Rooftop site marking */}
      <Html
        position={[0, roofY + (isCrossdock ? 1.15 : 0.35), centerZ + 1.4]}
        center
        zIndexRange={[6, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`pointer-events-none flex select-none items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-0.5 shadow-sm backdrop-blur ${
            isLightShell
              ? 'border border-ink-200/80 bg-white/90 text-ink-800'
              : 'bg-ink-950/35 text-white/95'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
          <span className="text-[9.5px] font-bold tracking-[0.14em]">{site.code}</span>
          <span className="h-2.5 w-px bg-current opacity-30" />
          <span className="text-[9.5px] font-semibold">{site.name}</span>
        </div>
      </Html>

      {selected ? <SelectionRing position={[0, 0.05, frontZ + 1.2]} radius={3.2} color="#2563eb" /> : null}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Dock bay                                 */
/* -------------------------------------------------------------------------- */

const DOCK_COLOR: Record<DockStatus, string> = {
  available: '#22c55e',
  reserved: '#0ea5e9',
  loading: '#f59e0b',
  unloading: '#f59e0b',
  maintenance: '#ef4444',
};

interface DockBayProps {
  dock: Dock;
  x: number;
  frontZ: number;
  selected: boolean;
  labelsVisible: boolean;
  onSelect: () => void;
}

export function DockBay({ dock, x, frontZ, selected, labelsVisible, onSelect }: DockBayProps) {
  const { hovered, handlers } = useInteractive(onSelect);
  const color = DOCK_COLOR[dock.status] || '#22c55e';
  const open = dock.status === 'loading' || dock.status === 'unloading' || dock.status === 'reserved';
  const maintenance = dock.status === 'maintenance';

  return (
    <group position={[x, 0, frontZ]} {...handlers}>
      {/* Apron and leveller */}
      <mesh position={[0, 0.05, 1.28]} receiveShadow>
        <boxGeometry args={[3.15, 0.1, 2.7]} />
        <meshStandardMaterial color="#d9e4f3" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.12, 1.1]} receiveShadow>
        <boxGeometry args={[2.6, 0.07, 1.9]} />
        <meshStandardMaterial color="#c2d1e5" roughness={0.7} metalness={0.2} />
      </mesh>
      {[-1.08, 1.08].map((offset) => (
        <mesh key={offset} position={[offset, 0.36, 1.95]}>
          <boxGeometry args={[0.34, 0.5, 0.18]} />
          <meshStandardMaterial color="#26374a" roughness={0.85} />
        </mesh>
      ))}

      {/* Door opening (warm lit interior when open) */}
      <mesh position={[0, 1.72, 0.19]}>
        <boxGeometry args={[2.58, 3.18, 0.05]} />
        <meshStandardMaterial
          color={maintenance ? '#e4edf8' : open ? '#2a3448' : '#f7fafd'}
          emissive={open ? '#f59e0b' : '#000000'}
          emissiveIntensity={open ? 0.14 : 0}
          roughness={open ? 0.85 : 0.55}
          metalness={open ? 0.1 : 0.2}
        >
          {selected ? <Outlines thickness={0.05} color="#2563eb" screenspace={false} /> : null}
        </meshStandardMaterial>
      </mesh>

      {/* Warm interior light strip & cargo crates inside open dock bays */}
      {open ? (
        <group position={[0, 0, 0.23]}>
          <mesh position={[0, 2.76, 0]}>
            <boxGeometry args={[2.2, 0.12, 0.04]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
          <mesh position={[-0.65, 0.55, 0.08]}>
            <boxGeometry args={[0.72, 0.72, 0.36]} />
            <meshStandardMaterial color="#deb887" roughness={0.8} />
          </mesh>
          <mesh position={[0.65, 0.45, 0.08]}>
            <boxGeometry args={[0.62, 0.55, 0.36]} />
            <meshStandardMaterial color="#93c5fd" roughness={0.7} />
          </mesh>
        </group>
      ) : null}

      {/* Roll-up door */}
      {open ? (
        <mesh position={[0, 3.04, 0.24]} castShadow>
          <boxGeometry args={[2.56, 0.48, 0.08]} />
          <meshStandardMaterial color="#eef4fb" roughness={0.5} metalness={0.25} />
        </mesh>
      ) : (
        <group position={[0, 1.7, 0.24]}>
          {Array.from({ length: 7 }, (_, idx) => (
            <mesh key={idx} position={[0, -1.38 + idx * 0.46, 0]}>
              <boxGeometry args={[2.52, 0.035, 0.025]} />
              <meshStandardMaterial color={maintenance ? '#cbd8e8' : '#dbe5f1'} />
            </mesh>
          ))}
        </group>
      )}

      {/* Caution barrier across maintenance bay */}
      {maintenance ? (
        <group position={[0, 0.84, 1.45]}>
          {Array.from({ length: 5 }, (_, idx) => (
            <mesh key={idx} position={[-1 + idx * 0.5, 0, 0]}>
              <boxGeometry args={[0.5, 0.18, 0.06]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#f59e0b' : '#1f2937'} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* Frame and canopy */}
      {[-1.34, 1.34].map((offset) => (
        <mesh key={offset} position={[offset, 1.75, 0.3]} castShadow>
          <boxGeometry args={[0.1, 3.45, 0.16]} />
          <meshStandardMaterial color={hovered ? '#f2f7ff' : '#d7e3f5'} roughness={0.55} metalness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 3.5, 0.3]} castShadow>
        <boxGeometry args={[2.8, 0.14, 0.18]} />
        <meshStandardMaterial color="#d7e3f5" roughness={0.55} metalness={0.35} />
      </mesh>
      <mesh position={[0, 3.73, 1.02]} castShadow>
        <boxGeometry args={[2.95, 0.12, 1.55]} />
        <meshStandardMaterial color="#eff5ff" roughness={0.6} metalness={0.15} />
      </mesh>
      {[-1.25, 1.25].map((offset) => (
        <mesh key={offset} position={[offset, 3.26, 1.68]} rotation-x={-0.35} castShadow>
          <boxGeometry args={[0.06, 0.95, 0.06]} />
          <meshStandardMaterial color="#d7e3f5" metalness={0.35} />
        </mesh>
      ))}

      {/* Safety bollards and beacon */}
      {[-1.48, 1.48].map((offset) => (
        <group key={offset} position={[offset, 0, 2.15]}>
          <mesh position={[0, 0.33, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.1, 0.66, 10]} />
            <meshStandardMaterial color="#f3b73e" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.085, 0.09, 0.08, 10]} />
            <meshStandardMaterial color="#26374a" />
          </mesh>
        </group>
      ))}
      <Beacon color={color} position={[0, 3.92, 0.46]} active={open || maintenance} size={0.085} />

      {maintenance ? (
        <>
          <Cone position={[-1.1, 0, 2.55]} />
          <Cone position={[1.15, 0, 2.4]} />
        </>
      ) : null}

      {labelsVisible ? (
        <Html position={[0, 4.28, 0.55]} center zIndexRange={[7, 0]} style={{ pointerEvents: 'none' }}>
          <div className="pointer-events-none flex select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-white/80 bg-white/90 px-2 py-0.5 shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-[8.5px] font-bold uppercase tracking-[0.08em] text-ink-600">
              {dock.label}
            </span>
          </div>
        </Html>
      ) : null}

      {selected ? <SelectionRing position={[0, 0.06, 1.45]} radius={1.75} color="#2563eb" /> : null}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Yard props                                */
/* -------------------------------------------------------------------------- */

function Cone({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.26, 0]} castShadow>
        <coneGeometry args={[0.14, 0.52, 12]} />
        <meshStandardMaterial color="#f97316" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.3, 0.06, 0.3]} />
        <meshStandardMaterial color="#c2410c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.07, 12]} />
        <meshStandardMaterial color="#f8fafc" />
      </mesh>
    </group>
  );
}

export function PalletStack({
  position,
  rotation = 0,
  scale = 1,
  variant = 0,
  selected = false,
  onSelect,
}: {
  position: [number, number, number];
  rotation?: number;
  scale?: number;
  variant?: number;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { hovered, handlers } = useInteractive(onSelect);
  const palettes = useMemo(
    () => [
      ['#7fa8cc', '#e3b56a', '#8fc4a7', '#d7a5a8'],
      ['#e3b56a', '#9fb6d5', '#c3a3d4', '#7fc0b2'],
      ['#9aafc8', '#e6c47e', '#a7c6a0', '#d4a8a2'],
      ['#86b4d4', '#d9ae62', '#b3a5d6', '#8bc6a6'],
    ],
    []
  );
  const colors = palettes[variant % palettes.length];
  const boxes = [
    { x: -0.44, z: -0.32, h: 0.68, c: 0 },
    { x: 0.44, z: -0.32, h: 0.78, c: 1 },
    { x: -0.44, z: 0.34, h: 0.56, c: 2 },
    { x: 0.44, z: 0.34, h: 0.72, c: 3 },
    { x: -0.15, z: 0, h: 0.52, c: 1, level: 1 },
    { x: 0.36, z: 0.02, h: 0.44, c: 0, level: 1 },
  ];

  return (
    <group position={position} rotation-y={rotation} scale={scale} {...handlers}>
      {selected ? <SelectionRing position={[0, 0.05, 0]} radius={1.65} color="#2563eb" /> : null}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.18, 1.55]} />
        <meshStandardMaterial color="#b98e60" roughness={0.9} />
      </mesh>
      {boxes.map((box, idx) => {
        const base = box.level ? 0.68 : 0.18;
        return (
          <mesh key={idx} position={[box.x, base + box.h / 2, box.z]} castShadow receiveShadow>
            <boxGeometry args={[0.82, box.h, 0.66]} />
            <meshStandardMaterial color={hovered ? '#ffffff' : colors[box.c]} roughness={0.82} flatShading>
              {selected ? <Outlines thickness={0.04} color="#2563eb" screenspace={false} /> : null}
            </meshStandardMaterial>
            <Edges color="#b8c4d4" threshold={30} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.92, 0]}>
        <boxGeometry args={[1.92, 1.72, 1.52]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={hovered ? 0.2 : 0.1} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function ContainerStack({
  position,
  rotation = 0,
  colors = ['#0f766e', '#b3574f'],
}: {
  position: [number, number, number];
  rotation?: number;
  colors?: [string, string];
}) {
  return (
    <group position={position} rotation-y={rotation}>
      <ShippingContainer position={[0, 1.35, 0]} color={colors[0]} rotation={0} />
      <ShippingContainer position={[0.45, 4.02, 0.12]} color={colors[1]} rotation={0.035} />
    </group>
  );
}

function ShippingContainer({
  position,
  color,
  rotation,
}: {
  position: [number, number, number];
  color: string;
  rotation: number;
}) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[5.9, 2.55, 2.45]} />
        <meshStandardMaterial color={color} roughness={0.62} metalness={0.24} />
        <Edges color="#e2e8f0" threshold={25} />
      </mesh>
      {Array.from({ length: 11 }, (_, idx) => (
        <mesh key={idx} position={[-2.55 + idx * 0.51, 0, 1.235]}>
          <boxGeometry args={[0.07, 2.25, 0.03]} />
          <meshStandardMaterial color="#0f172a" transparent opacity={0.09} />
        </mesh>
      ))}
      <mesh position={[2.97, 0, 0]}>
        <boxGeometry args={[0.06, 2.3, 2.28]} />
        <meshStandardMaterial color="#0f172a" transparent opacity={0.14} />
      </mesh>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[2.99, 0, x]}>
          <boxGeometry args={[0.04, 2.1, 0.08]} />
          <meshStandardMaterial color="#e5edf3" metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function YardTree({
  position,
  scale = 1,
  tone = 0,
}: {
  position: [number, number, number];
  scale?: number;
  tone?: number;
}) {
  const greens = ['#7cc79a', '#63b486', '#96d6ab', '#57a97b'];
  const green = greens[tone % greens.length];
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 1.3, 7]} />
        <meshStandardMaterial color="#9b7554" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial color={green} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0.38, 2.32, 0.15]} castShadow>
        <icosahedronGeometry args={[0.65, 0]} />
        <meshStandardMaterial color={greens[(tone + 2) % greens.length]} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[-0.4, 2.05, -0.2]} castShadow>
        <icosahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color={greens[(tone + 1) % greens.length]} roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

export function ChargingStation({
  position,
  rotation = 0,
  selected = false,
  labelsVisible = true,
  onSelect,
}: {
  position: [number, number, number];
  rotation?: number;
  selected?: boolean;
  labelsVisible?: boolean;
  onSelect?: () => void;
}) {
  const { hovered, handlers } = useInteractive(onSelect);
  return (
    <group position={position} rotation-y={rotation} {...handlers}>
      {selected ? <SelectionRing position={[0, 0.05, 0]} radius={3.1} color="#2563eb" /> : null}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[4.8, 0.08, 3]} />
        <meshStandardMaterial color="#c6d5e2" roughness={0.9} />
      </mesh>
      {[-1.9, 0, 1.9].map((x) => (
        <mesh key={x} position={[x, 1.2, -1.25]} castShadow>
          <boxGeometry args={[0.16, 2.4, 0.16]} />
          <meshStandardMaterial color="#8195a9" metalness={0.4} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 2.44, -1.2]} castShadow>
        <boxGeometry args={[4.4, 0.12, 2]} />
        <meshStandardMaterial color={hovered ? '#eef5ff' : '#dbe7f2'} roughness={0.5} metalness={0.15} />
      </mesh>
      {[
        [-1.1, 0.8],
        [1.1, 0.8],
      ].map(([x, z], idx) => (
        <group key={idx} position={[x, 0, z]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[0.5, 1.6, 0.38]} />
            <meshStandardMaterial color="#f7fafc" roughness={0.4} metalness={0.2}>
              {selected ? <Outlines thickness={0.05} color="#2563eb" screenspace={false} /> : null}
            </meshStandardMaterial>
          </mesh>
          <mesh position={[0, 1.25, 0.2]}>
            <boxGeometry args={[0.3, 0.34, 0.03]} />
            <meshStandardMaterial color="#7dd3a8" emissive="#34d399" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0.34, 0.55, 0]}>
            <torusGeometry args={[0.17, 0.025, 6, 18, Math.PI]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
      {labelsVisible ? (
        <Html position={[0, 3.15, -1.35]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span className="pointer-events-none flex items-center gap-1 whitespace-nowrap rounded-full border border-white/80 bg-white/90 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-600 shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            C1 · Charging
          </span>
        </Html>
      ) : null}
    </group>
  );
}

export function Gatehouse({ position }: { position: [number, number, number] }) {
  const armRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (!armRef.current) return;
    const open = isGateOpen(clock.elapsedTime);
    const targetRot = open ? 1.12 : 0;
    armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetRot, 1 - Math.exp(-delta * 6));
  });

  return (
    <group position={position}>
      {/* Booth */}
      <group position={[3.3, 0, 0]}>
        <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 2.5, 2.2]} />
          <meshStandardMaterial color="#f2f7fb" roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.62, 0]} castShadow>
          <boxGeometry args={[2.8, 0.24, 2.7]} />
          <meshStandardMaterial color="#d7e3ee" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.75, 0]}>
          <boxGeometry args={[2.84, 0.06, 2.74]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>
        <mesh position={[-1.16, 1.7, 0]}>
          <boxGeometry args={[0.04, 0.95, 1.5]} />
          <meshStandardMaterial color={GLASS} roughness={0.16} metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.6, 1.11]}>
          <boxGeometry args={[1.4, 0.95, 0.04]} />
          <meshStandardMaterial color={GLASS} roughness={0.16} metalness={0.6} />
        </mesh>
        <mesh position={[0, 2.3, 1.14]}>
          <boxGeometry args={[1.3, 0.16, 0.04]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
      </group>

      {/* Animated barrier arm */}
      <group position={[-1.6, 0, 0]}>
        <mesh position={[0, 0.8, 0]} castShadow>
          <boxGeometry args={[0.24, 1.6, 0.24]} />
          <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.5} />
        </mesh>
        <group ref={armRef} position={[0.1, 1.3, 0]}>
          {Array.from({ length: 7 }, (_, idx) => (
            <mesh key={idx} position={[0.2 + idx * 0.5, 0, 0]}>
              <boxGeometry args={[0.52, 0.14, 0.1]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#f8fafc' : '#ef4444'} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Painted gate marking */}
      <mesh position={[0, 0.04, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[4.6, 3.9]} />
        <meshStandardMaterial color="#26374a" transparent opacity={0.06} />
      </mesh>

      <Html position={[-1.6, 2.6, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span className="pointer-events-none whitespace-nowrap rounded-full border border-white/80 bg-white/90 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-ink-600 shadow-sm backdrop-blur">
          Gate A
        </span>
      </Html>
    </group>
  );
}

export function LampPost({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.7, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 3.4, 8]} />
        <meshStandardMaterial color="#7d92a6" metalness={0.4} roughness={0.45} />
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <boxGeometry args={[0.7, 0.08, 0.1]} />
        <meshStandardMaterial color="#7d92a6" metalness={0.4} roughness={0.45} />
      </mesh>
      <mesh position={[0.3, 3.31, 0]}>
        <boxGeometry args={[0.26, 0.1, 0.3]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.9} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.12, 10]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
    </group>
  );
}

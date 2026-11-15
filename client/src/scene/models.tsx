import { useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Edges, Html, Outlines, RoundedBox, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import type { Dock, DockStatus, Forklift, InventoryItem, Site, Truck } from '@/types';
import type { YardLayout } from './layout';
import { SelectionRing } from './SelectionRing';

const GLASS = '#22384c';
const TIRE = '#1f2937';
const STEEL = '#93a7ba';

function useInteractive(onSelect: () => void) {
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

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
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.3, 18]} />
        <meshStandardMaterial color={TIRE} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.02, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Truck                                   */
/* -------------------------------------------------------------------------- */

interface TruckModelProps {
  truck: Truck;
  position: [number, number, number];
  rotation?: number;
  selected: boolean;
  onSelect: () => void;
}

export function TruckModel({ truck, position, rotation = 0, selected, onSelect }: TruckModelProps) {
  const accent = truck.carrierColor || '#2563eb';
  const active = truck.status === 'loading' || truck.status === 'unloading';
  const { hovered, handlers } = useInteractive(onSelect);

  return (
    <group position={position} rotation-y={rotation} {...handlers}>
      {selected ? <SelectionRing position={[0, 0.05, 1.35]} radius={3.5} /> : null}

      {/* Trailer body */}
      <mesh position={[0, 1.78, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.42, 2.55, 5.85]} />
        <meshStandardMaterial
          color={hovered ? '#ffffff' : '#f6f9fc'}
          roughness={0.48}
          metalness={0.12}
        >
          {selected ? <Outlines thickness={0.06} color="#f59e0b" screenspace={false} /> : null}
        </meshStandardMaterial>
        <Edges color="#b4c4d4" threshold={20} />
      </mesh>

      {/* Carrier accent band */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[2.46, 0.34, 5.88]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>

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
      {[-0.74, 0.74].map((x) => (
        <mesh key={x} position={[x, 0.3, -2.88]}>
          <boxGeometry args={[0.08, 0.3, 0.08]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      ))}

      {/* Chassis */}
      <mesh position={[0, 0.42, 0.3]} castShadow>
        <boxGeometry args={[2.2, 0.3, 6.5]} />
        <meshStandardMaterial color="#243447" roughness={0.65} />
      </mesh>

      {/* Cab */}
      <mesh position={[0, 1.72, 3.62]} castShadow receiveShadow>
        <boxGeometry args={[2.28, 2.1, 2.45]} />
        <meshStandardMaterial color={accent} roughness={0.4} metalness={0.16} />
        <Edges color="#9fb6d4" threshold={20} />
      </mesh>
      <mesh position={[0, 1.64, 4.87]}>
        <boxGeometry args={[2.02, 1.02, 0.04]} />
        <meshStandardMaterial color={GLASS} roughness={0.18} metalness={0.55} />
      </mesh>
      {[-1.155, 1.155].map((x) => (
        <mesh key={x} position={[x, 1.95, 3.78]}>
          <boxGeometry args={[0.04, 0.74, 1.15]} />
          <meshStandardMaterial color={GLASS} roughness={0.22} metalness={0.5} />
        </mesh>
      ))}

      {/* Cab roof fairing */}
      <mesh position={[0, 2.98, 3.2]} castShadow>
        <boxGeometry args={[2.14, 0.44, 2.4]} />
        <meshStandardMaterial color={accent} roughness={0.42} />
      </mesh>
      <mesh position={[0, 2.98, 4.42]} rotation-x={-0.22} castShadow>
        <boxGeometry args={[2.12, 0.4, 0.45]} />
        <meshStandardMaterial color={accent} roughness={0.42} />
      </mesh>

      {/* Grille, bumper, headlights */}
      <mesh position={[0, 0.9, 4.88]}>
        <boxGeometry args={[1.65, 0.6, 0.06]} />
        <meshStandardMaterial color="#1f3447" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.36, 4.98]} castShadow>
        <boxGeometry args={[2.36, 0.36, 0.22]} />
        <meshStandardMaterial color="#36506a" roughness={0.5} />
      </mesh>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.88, 4.95]}>
          <boxGeometry args={[0.38, 0.24, 0.05]} />
          <meshStandardMaterial
            color="#f8e7a3"
            emissive="#f6d365"
            emissiveIntensity={active ? 1.2 : 0.7}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh position={[0, 3.2, 3.62]}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.8} toneMapped={false} />
      </mesh>

      {/* Wheels */}
      <Wheel position={[-1.13, 0.5, 3.9]} />
      <Wheel position={[1.13, 0.5, 3.9]} />
      <Wheel position={[-1.13, 0.5, -1.6]} />
      <Wheel position={[1.13, 0.5, -1.6]} />
      <Wheel position={[-1.13, 0.5, -0.3]} />
      <Wheel position={[1.13, 0.5, -0.3]} />

      {truck.status === 'delayed' ? (
        <Beacon color="#ef4444" position={[0, 3.48, 3.6]} size={0.12} />
      ) : active ? (
        <Beacon color="#22c55e" position={[0, 3.48, 3.6]} size={0.11} />
      ) : null}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Forklift                                  */
/* -------------------------------------------------------------------------- */

interface ForkliftModelProps {
  forklift: Forklift;
  position: [number, number, number];
  rotation?: number;
  selected: boolean;
  onSelect: () => void;
}

export function ForkliftModel({
  forklift,
  position,
  rotation = 0,
  selected,
  onSelect,
}: ForkliftModelProps) {
  const { hovered, handlers } = useInteractive(onSelect);
  const lift = useRef<THREE.Group>(null);
  const hasCargo = ['loading', 'unloading', 'moving'].includes(forklift.status);
  const working = forklift.status === 'loading' || forklift.status === 'unloading';

  useFrame(({ clock }) => {
    if (!lift.current) return;
    if (working) {
      lift.current.position.y = 0.35 + (Math.sin(clock.elapsedTime * 1.3) * 0.5 + 0.5) * 0.85;
    } else {
      lift.current.position.y = 0.2;
    }
  });

  return (
    <group position={position} rotation-y={rotation} {...handlers}>
      {selected ? <SelectionRing position={[0, 0.04, 0]} radius={1.15} color="#f59e0b" /> : null}

      {/* Wheels */}
      {[
        [-0.48, 0.27, 0.5],
        [0.48, 0.27, 0.5],
        [-0.48, 0.24, -0.52],
        [0.48, 0.24, -0.52],
      ].map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.18, 14]} />
          <meshStandardMaterial color={TIRE} roughness={0.9} />
        </mesh>
      ))}

      {/* Counterweight and body */}
      <mesh position={[0, 0.68, 0.3]} castShadow>
        <boxGeometry args={[1.02, 0.66, 1.28]} />
        <meshStandardMaterial
          color={hovered ? '#ffd875' : '#f3b73e'}
          roughness={0.48}
          metalness={0.1}
        >
          {selected ? <Outlines thickness={0.06} color="#f59e0b" screenspace={false} /> : null}
        </meshStandardMaterial>
        <Edges color="#b98518" threshold={25} />
      </mesh>
      <mesh position={[0, 0.72, 0.98]} castShadow>
        <boxGeometry args={[0.94, 0.78, 0.36]} />
        <meshStandardMaterial color="#3b4a5a" roughness={0.65} />
      </mesh>

      {/* Operator seat and steering column */}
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
      ].map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]} castShadow>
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
        active={working || forklift.status === 'moving'}
        size={0.075}
      />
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
  const { buildingWidth: width, buildingDepth: depth, buildingCenterZ: centerZ, frontZ, backZ } = layout;
  const height = 5.2;
  const roofY = height + 0.18;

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

      {/* Cobalt shell */}
      <mesh position={[0, height / 2 + 0.2, backZ]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.34]} />
        <meshStandardMaterial color={hovered ? '#3d78f8' : '#2a5edb'} roughness={0.58} metalness={0.05} />
      </mesh>
      {[-width / 2, width / 2].map((x) => (
        <mesh key={x} position={[x, height / 2 + 0.2, centerZ]} castShadow receiveShadow>
          <boxGeometry args={[0.34, height, depth]} />
          <meshStandardMaterial color={hovered ? '#3d78f8' : '#2454c9'} roughness={0.58} metalness={0.05} />
        </mesh>
      ))}
      <mesh position={[0, height / 2 + 0.2, frontZ]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.3]} />
        <meshStandardMaterial color={hovered ? '#3d78f8' : '#2f6bed'} roughness={0.56} metalness={0.05} />
      </mesh>

      {/* Cladding seams */}
      {Array.from({ length: Math.floor(width / 2.4) }, (_, index) => (
        <mesh
          key={`seam-${index}`}
          position={[-width / 2 + 1.2 + index * 2.4, height / 2 + 0.2, frontZ + 0.16]}
        >
          <boxGeometry args={[0.025, height - 0.3, 0.02]} />
          <meshStandardMaterial color="#4a7cf0" />
        </mesh>
      ))}

      {/* White header band + kick plate */}
      <mesh position={[0, height - 0.32, frontZ + 0.17]} castShadow>
        <boxGeometry args={[width + 0.08, 0.28, 0.08]} />
        <meshStandardMaterial color="#f2f7ff" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.34, frontZ + 0.17]}>
        <boxGeometry args={[width + 0.08, 0.16, 0.06]} />
        <meshStandardMaterial color="#e6eefb" roughness={0.7} />
      </mesh>

      {/* Side windows and doors */}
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

      {/* Blue roof */}
      <RoundedBox
        args={[width + 2, 0.36, depth + 1.8]}
        radius={0.16}
        smoothness={3}
        position={[0, roofY, centerZ]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={hovered ? '#3a70ef' : '#2b5fe0'} roughness={0.66} />
      </RoundedBox>
      <mesh position={[0, roofY + 0.19, frontZ + 0.4]}>
        <boxGeometry args={[width + 2.1, 0.05, 0.24]} />
        <meshStandardMaterial color="#eef4ff" roughness={0.5} />
      </mesh>

      {/* Painted roof roundel */}
      <mesh rotation-x={-Math.PI / 2} position={[width * 0.2, roofY + 0.195, centerZ + 0.6]}>
        <ringGeometry args={[0.92, 1.24, 40]} />
        <meshBasicMaterial color="#f6f9ff" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[width * 0.2, roofY + 0.195, centerZ + 0.6]}>
        <circleGeometry args={[0.5, 32]} />
        <meshBasicMaterial color={accent} />
      </mesh>

      {/* Skylights */}
      {[-1, 0, 1].map((slot) => (
        <mesh
          key={slot}
          position={[slot * (width * 0.25), roofY + 0.2, centerZ - 1.1]}
          castShadow
        >
          <boxGeometry args={[width * 0.16, 0.07, 1.05]} />
          <meshStandardMaterial
            color="#78a6ff"
            emissive="#5b8dff"
            emissiveIntensity={0.28}
            roughness={0.25}
            metalness={0.3}
          />
        </mesh>
      ))}

      {/* Rooftop units */}
      {[-width * 0.24, width * 0.26].map((x, index) => (
        <group key={index} position={[x, roofY + 0.46, centerZ + 1.2]}>
          <mesh castShadow>
            <boxGeometry args={[1.45, 0.55, 1.05]} />
            <meshStandardMaterial color="#dbe7ff" roughness={0.65} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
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
          <meshStandardMaterial color="#eef4ff" />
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
        position={[0, roofY + 0.3, centerZ + 1.4]}
        center
        zIndexRange={[6, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div className="pointer-events-none flex select-none items-center gap-2 whitespace-nowrap text-white/95 drop-shadow-[0_1px_1px_rgba(20,50,120,0.35)]">
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
          <span className="text-[10px] font-bold tracking-[0.16em]">{site.code}</span>
          <span className="h-2.5 w-px bg-white/45" />
          <span className="text-[10px] font-semibold">{site.name}</span>
        </div>
      </Html>

      {selected ? <SelectionRing position={[0, 0.05, frontZ + 1.2]} radius={3.2} /> : null}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Dock bay                                 */
/* -------------------------------------------------------------------------- */

const DOCK_COLOR: Record<DockStatus, string> = {
  available: '#22c55e',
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
  const color = DOCK_COLOR[dock.status];
  const open = dock.status === 'loading' || dock.status === 'unloading';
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

      {/* Door opening */}
      <mesh position={[0, 1.72, 0.19]}>
        <boxGeometry args={[2.58, 3.18, 0.05]} />
        <meshStandardMaterial
          color={maintenance ? '#e4edf8' : open ? '#14274a' : '#f7fafd'}
          roughness={open ? 0.9 : 0.55}
          metalness={open ? 0.1 : 0.2}
        >
          {selected ? <Outlines thickness={0.06} color="#f59e0b" screenspace={false} /> : null}
        </meshStandardMaterial>
      </mesh>

      {/* Roll-up door */}
      {open ? (
        <mesh position={[0, 3.02, 0.24]} castShadow>
          <boxGeometry args={[2.56, 0.55, 0.08]} />
          <meshStandardMaterial color="#eef4fb" roughness={0.5} metalness={0.25} />
        </mesh>
      ) : (
        <group position={[0, 1.7, 0.24]}>
          {Array.from({ length: 7 }, (_, index) => (
            <mesh key={index} position={[0, -1.38 + index * 0.46, 0]}>
              <boxGeometry args={[2.52, 0.035, 0.025]} />
              <meshStandardMaterial color={maintenance ? '#cbd8e8' : '#dbe5f1'} />
            </mesh>
          ))}
        </group>
      )}

      {/* Caution barrier across a maintenance bay */}
      {maintenance ? (
        <group position={[0, 0.84, 1.45]}>
          {Array.from({ length: 5 }, (_, index) => (
            <mesh key={index} position={[-1 + index * 0.5, 0, 0]}>
              <boxGeometry args={[0.5, 0.18, 0.06]} />
              <meshStandardMaterial color={index % 2 === 0 ? '#f59e0b' : '#1f2937'} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* Frame and bumpers */}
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

      {/* Canopy */}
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

      {/* Safety bollards and lamps */}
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
      <mesh position={[0, 3.58, 0.2]}>
        <boxGeometry args={[2.2, 0.08, 0.1]} />
        <meshStandardMaterial color="#dbe6f4" />
      </mesh>

      {maintenance ? (
        <>
          <Cone position={[-1.1, 0, 2.55]} />
          <Cone position={[1.15, 0, 2.4]} />
        </>
      ) : null}

      {labelsVisible ? (
        <Html
          position={[0, 4.28, 0.55]}
          center
          zIndexRange={[7, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="pointer-events-none flex select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-white/80 bg-white/88 px-2 py-0.5 shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-[8.5px] font-bold uppercase tracking-[0.08em] text-ink-600">
              {dock.label}
            </span>
          </div>
        </Html>
      ) : null}

      {selected ? <SelectionRing position={[0, 0.06, 1.45]} radius={1.75} /> : null}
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
}: {
  position: [number, number, number];
  rotation?: number;
  scale?: number;
  variant?: number;
}) {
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
    <group position={position} rotation-y={rotation} scale={scale}>
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.18, 1.55]} />
        <meshStandardMaterial color="#b98e60" roughness={0.9} />
      </mesh>
      {boxes.map((box, index) => {
        const base = box.level ? 0.68 : 0.18;
        return (
          <mesh
            key={index}
            position={[box.x, base + box.h / 2, box.z]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.82, box.h, 0.66]} />
            <meshStandardMaterial color={colors[box.c]} roughness={0.82} flatShading />
            <Edges color="#b8c4d4" threshold={30} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.92, 0]}>
        <boxGeometry args={[1.92, 1.72, 1.52]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.1} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function ContainerStack({
  position,
  rotation = 0,
  colors = ['#3b7c8f', '#b3574f'],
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
      {Array.from({ length: 11 }, (_, index) => (
        <mesh key={index} position={[-2.55 + index * 0.51, 0, 1.235]}>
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

export function ChargingStation({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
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
        <meshStandardMaterial color="#dbe7f2" roughness={0.5} metalness={0.15} />
      </mesh>
      {[[-1.1, 0.8], [1.1, 0.8]].map(([x, z], index) => (
        <group key={index} position={[x, 0, z]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[0.5, 1.6, 0.38]} />
            <meshStandardMaterial color="#f7fafc" roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position={[0, 1.25, 0.2]}>
            <boxGeometry args={[0.3, 0.34, 0.03]} />
            <meshStandardMaterial color="#7dd3a8" emissive="#34d399" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0.34, 0.55, 0]}>
            <torusGeometry args={[0.17, 0.025, 6, 18, Math.PI]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      ))}
      <Html
        position={[0, 2.85, -0.9]}
        center
        zIndexRange={[5, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span className="pointer-events-none rounded-full border border-white/70 bg-white/85 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-500 shadow-sm backdrop-blur">
          Charging
        </span>
      </Html>
    </group>
  );
}

export function Gatehouse({ position }: { position: [number, number, number] }) {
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

      {/* Barrier */}
      <group position={[-1.6, 0, 0]}>
        <mesh position={[0, 0.8, 0]} castShadow>
          <boxGeometry args={[0.24, 1.6, 0.24]} />
          <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.5} />
        </mesh>
        <group position={[1.75, 1.3, 0]}>
          {Array.from({ length: 7 }, (_, index) => (
            <mesh key={index} position={[-1.5 + index * 0.5, 0, 0]}>
              <boxGeometry args={[0.52, 0.14, 0.1]} />
              <meshStandardMaterial color={index % 2 === 0 ? '#f8fafc' : '#ef4444'} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Painted gate marking */}
      <mesh position={[0, 0.04, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[4.6, 3.9]} />
        <meshStandardMaterial color="#26374a" transparent opacity={0.06} />
      </mesh>

      <Html
        position={[-1.6, 2.6, 0]}
        center
        zIndexRange={[5, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span className="pointer-events-none rounded-full border border-white/70 bg-white/88 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-ink-600 shadow-sm backdrop-blur">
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
        <meshStandardMaterial
          color="#fef3c7"
          emissive="#fde68a"
          emissiveIntensity={0.9}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.12, 10]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Shelving Rack                               */
/* -------------------------------------------------------------------------- */

export interface ShelvingRackProps {
  item: InventoryItem;
  position: [number, number, number];
  selected: boolean;
  onSelect: () => void;
}

export function ShelvingRack({ item, position, selected, onSelect }: ShelvingRackProps) {
  const { hovered, handlers } = useInteractive(onSelect);
  const isLow = item.lowStock;

  return (
    <group position={position} {...handlers}>
      {selected ? <SelectionRing position={[0, 0.04, 0]} radius={1.3} color="#f59e0b" /> : null}

      {/* Upright steel posts */}
      {[-0.85, 0.85].map((x) =>
        [-0.42, 0.42].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 1.25, z]} castShadow>
            <boxGeometry args={[0.07, 2.5, 0.07]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.35}>
              {selected ? <Outlines thickness={0.04} color="#f59e0b" screenspace={false} /> : null}
            </meshStandardMaterial>
          </mesh>
        ))
      )}

      {/* Horizontal steel load beams */}
      {[0.08, 1.3, 2.45].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh position={[0, 0, -0.42]} castShadow>
            <boxGeometry args={[1.76, 0.07, 0.04]} />
            <meshStandardMaterial color="#d97706" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.42]} castShadow>
            <boxGeometry args={[1.76, 0.07, 0.04]} />
            <meshStandardMaterial color="#d97706" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[1.7, 0.02, 0.82]} />
            <meshStandardMaterial color="#475569" roughness={0.7} metalness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Wooden pallet */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.09, 0.76]} />
        <meshStandardMaterial color="#a17548" roughness={0.9} />
      </mesh>

      {/* Stacked inventory boxes */}
      <mesh position={[-0.28, 0.45, -0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.46, 0.44]} />
        <meshStandardMaterial
          color={isLow ? '#ef4444' : hovered ? '#fbbf24' : '#f59e0b'}
          roughness={0.65}
        >
          {selected ? <Outlines thickness={0.05} color="#fbbf24" screenspace={false} /> : null}
        </meshStandardMaterial>
        <Edges color="#78350f" threshold={20} />
      </mesh>

      <mesh position={[0.3, 0.41, 0.08]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.38, 0.42]} />
        <meshStandardMaterial
          color={isLow ? '#f87171' : hovered ? '#fef08a' : '#d97706'}
          roughness={0.7}
        >
          {selected ? <Outlines thickness={0.05} color="#fbbf24" screenspace={false} /> : null}
        </meshStandardMaterial>
        <Edges color="#78350f" threshold={20} />
      </mesh>
    </group>
  );
}

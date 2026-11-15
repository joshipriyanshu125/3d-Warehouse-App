import { Html } from '@react-three/drei';
import type { Site } from '@/types';
import type { YardLayout } from './layout';
import { ChargingStation, ContainerStack, Gatehouse, LampPost, PalletStack, YardTree } from './models';

const TREE_SPOTS: Array<{ x: number; z: number; scale: number; tone: number }> = [
  { x: -26, z: -11, scale: 1.1, tone: 0 },
  { x: -24, z: -3, scale: 0.9, tone: 1 },
  { x: -26.5, z: 5, scale: 1, tone: 2 },
  { x: -21, z: 21, scale: 1.05, tone: 3 },
  { x: 20.5, z: 21.5, scale: 0.95, tone: 1 },
  { x: 21.5, z: 8, scale: 1, tone: 2 },
  { x: 22, z: -9, scale: 1.15, tone: 0 },
  { x: 18, z: -20, scale: 1, tone: 3 },
  { x: -18, z: -20, scale: 0.9, tone: 2 },
  { x: -6, z: -21.5, scale: 1.05, tone: 1 },
  { x: 8, z: -21, scale: 0.85, tone: 0 },
  { x: -30, z: 21, scale: 0.85, tone: 3 },
];

const GRASS = '#d9ecd9';
const GROUND = '#e9eef9';
const ROAD = '#f7f9fe';

export function YardBase({ layout, site }: { layout: YardLayout; site: Site }) {
  const accent = site.accent || '#2563eb';

  return (
    <group>
      {/* Full-bleed ground */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color={GROUND} roughness={1} />
      </mesh>

      {/* Grass verges */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, -27]} receiveShadow>
        <planeGeometry args={[120, 12]} />
        <meshStandardMaterial color={GRASS} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-32, 0.012, 0]} receiveShadow>
        <planeGeometry args={[10, 120]} />
        <meshStandardMaterial color={GRASS} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[36, 0.012, 0]} receiveShadow>
        <planeGeometry args={[9, 120]} />
        <meshStandardMaterial color={GRASS} roughness={1} />
      </mesh>

      {/* Yard concrete apron */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 4.2]} receiveShadow>
        <planeGeometry args={[layout.buildingWidth + 22, 22]} />
        <meshStandardMaterial color="#eef2fa" roughness={0.96} />
      </mesh>

      {/* Access road */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, layout.roadZ]} receiveShadow>
        <planeGeometry args={[120, 6.2]} />
        <meshStandardMaterial color={ROAD} roughness={0.92} />
      </mesh>

      {/* Highway along the east edge */}
      <mesh rotation-x={-Math.PI / 2} position={[27.5, 0.03, 0]} receiveShadow>
        <planeGeometry args={[7.5, 120]} />
        <meshStandardMaterial color={ROAD} roughness={0.92} />
      </mesh>

      {/* Drive lane from gate */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[layout.gateX, 0.032, (layout.roadZ + layout.frontZ) / 2 + 1.2]}
        receiveShadow
      >
        <planeGeometry args={[5.6, layout.roadZ - layout.frontZ + 1]} />
        <meshStandardMaterial color={ROAD} roughness={0.94} />
      </mesh>

      {/* Access road centre dashes */}
      {Array.from({ length: 24 }, (_, index) => (
        <mesh
          key={`road-dash-${index}`}
          rotation-x={-Math.PI / 2}
          position={[-34.5 + index * 3, 0.045, layout.roadZ]}
        >
          <planeGeometry args={[1.45, 0.14]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.95} />
        </mesh>
      ))}

      {/* Highway centre dashes */}
      {Array.from({ length: 24 }, (_, index) => (
        <mesh
          key={`highway-dash-${index}`}
          rotation-x={-Math.PI / 2}
          position={[27.5, 0.045, -34.5 + index * 3]}
        >
          <planeGeometry args={[0.14, 1.45]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.95} />
        </mesh>
      ))}

      {/* Drive lane dashes */}
      {Array.from({ length: 6 }, (_, index) => (
        <mesh
          key={`lane-dash-${index}`}
          rotation-x={-Math.PI / 2}
          position={[layout.gateX, 0.046, 2.6 + index * 2.25]}
        >
          <planeGeometry args={[0.16, 1.15]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
      ))}

      {/* Stop line and crosswalk near the gate */}
      <mesh rotation-x={-Math.PI / 2} position={[layout.gateX, 0.048, layout.roadZ - 2.9]}>
        <planeGeometry args={[5.2, 0.3]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </mesh>
      {Array.from({ length: 5 }, (_, index) => (
        <mesh
          key={`crosswalk-${index}`}
          rotation-x={-Math.PI / 2}
          position={[layout.gateX - 2 + index, 0.048, layout.roadZ - 3.75]}
        >
          <planeGeometry args={[0.55, 1.1]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
        </mesh>
      ))}

      {/* Dock apron marking */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.048, layout.frontZ + 4.1]}>
        <planeGeometry args={[layout.buildingWidth + 6, 0.12]} />
        <meshBasicMaterial color="#6f9cf5" transparent opacity={0.5} />
      </mesh>

      {/* Staging outline */}
      <ZoneOutline
        x={layout.staging.x}
        z={layout.staging.z + 0.6}
        width={8.3}
        depth={8.8}
        color={accent}
        label="Staging"
      />
      <ZoneOutline
        x={layout.charging.x}
        z={layout.charging.z + 0.4}
        width={5.6}
        depth={3.8}
        color="#0f766e"
        label="Charging"
      />

      {/* Parking bay lines */}
      {[0, 1, 2].map((index) => (
        <mesh
          key={`parking-${index}`}
          rotation-x={-Math.PI / 2}
          position={[layout.parking.x - 1.4 + index * 3, 0.045, layout.parking.z + 1.4]}
        >
          <planeGeometry args={[0.09, 4.7]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
        </mesh>
      ))}

      {/* Staged pallets */}
      <PalletStack position={[layout.staging.x - 2.1, 0, layout.staging.z - 1.4]} rotation={0.08} variant={0} scale={0.9} />
      <PalletStack position={[layout.staging.x + 1.3, 0, layout.staging.z - 1.9]} rotation={-0.12} variant={1} scale={0.85} />
      <PalletStack position={[layout.staging.x - 0.9, 0, layout.staging.z + 2.2]} rotation={0.16} variant={2} scale={0.8} />
      <PalletStack position={[layout.staging.x + 2.3, 0, layout.staging.z + 2.4]} rotation={-0.04} variant={3} scale={0.92} />
      <PalletStack position={[-layout.buildingWidth / 2 - 1.3, 0, 6.9]} rotation={0.2} variant={1} scale={0.75} />

      {/* Containers parked at the west end */}
      <ContainerStack
        position={[-layout.buildingWidth / 2 - 5.4, 0, 11.6]}
        rotation={0.12}
        colors={['#2fa89a', '#1f8a83']}
      />

      {/* Charging station */}
      <ChargingStation position={[layout.charging.x, 0, layout.charging.z]} rotation={0.1} />

      {/* Gate */}
      <Gatehouse position={[layout.gateX, 0, layout.roadZ]} />

      {/* Perimeter fence */}
      <FenceLine z={-17.5} />

      {/* Trees */}
      {TREE_SPOTS.map((tree, index) => (
        <YardTree key={index} position={[tree.x, 0, tree.z]} scale={tree.scale} tone={tree.tone} />
      ))}

      {/* Lamps */}
      <LampPost position={[layout.buildingWidth / 2 + 6.8, 0, 3.2]} />
      <LampPost position={[-layout.buildingWidth / 2 - 7.8, 0, 8.4]} />
      <LampPost position={[layout.staging.x + 4.6, 0, 12.8]} />
      <LampPost position={[15.5, 0, 21.4]} />

      {/* A few pallets beside the dock apron */}
      <PalletStack position={[-layout.buildingWidth / 2 - 2.2, 0, 3.1]} rotation={-0.18} variant={2} scale={0.72} />
    </group>
  );
}

function FenceLine({ z }: { z: number }) {
  return (
    <group>
      {Array.from({ length: 25 }, (_, index) => (
        <mesh key={index} position={[-30 + index * 2.5, 0.55, z]} castShadow>
          <boxGeometry args={[0.09, 1.1, 0.09]} />
          <meshStandardMaterial color="#f7fafe" roughness={0.8} />
        </mesh>
      ))}
      {[0.45, 0.95].map((y) => (
        <mesh key={y} position={[0, y, z]} castShadow>
          <boxGeometry args={[60, 0.07, 0.06]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function ZoneOutline({
  x,
  z,
  width,
  depth,
  color,
  label,
}: {
  x: number;
  z: number;
  width: number;
  depth: number;
  color: string;
  label: string;
}) {
  const bars: Array<{ position: [number, number, number]; size: [number, number] }> = [
    { position: [x, 0.051, z - depth / 2], size: [width, 0.08] },
    { position: [x, 0.051, z + depth / 2], size: [width, 0.08] },
    { position: [x - width / 2, 0.051, z], size: [0.08, depth] },
    { position: [x + width / 2, 0.051, z], size: [0.08, depth] },
  ];

  return (
    <group>
      {bars.map((bar, index) => (
        <mesh key={index} rotation-x={-Math.PI / 2} position={bar.position}>
          <planeGeometry args={bar.size} />
          <meshBasicMaterial color={color} transparent opacity={0.34} />
        </mesh>
      ))}
      <Html
        position={[x, 0.16, z + depth / 2 - 0.65]}
        center
        zIndexRange={[4, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span
          className="pointer-events-none select-none whitespace-nowrap rounded-sm px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.16em]"
          style={{ color, backgroundColor: `${color}18` }}
        >
          {label}
        </span>
      </Html>
    </group>
  );
}

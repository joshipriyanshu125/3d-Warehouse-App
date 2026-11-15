import { Grid, Html, Instance, Instances } from '@react-three/drei';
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

const GRASS = '#14202e';
const GROUND = '#0d131f';
const ROAD = '#0a0f18';
const APRON = '#162032';

export function YardBase({ layout, site }: { layout: YardLayout; site: Site }) {
  const accent = site.accent || '#f59e0b';

  return (
    <group>
      {/* Full-bleed ground */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color={GROUND} roughness={0.95} />
      </mesh>

      {/* Clean high-performance grid floor */}
      <Grid
        position={[0, 0.015, 0]}
        args={[180, 180]}
        cellSize={2.5}
        cellThickness={0.8}
        cellColor="#1e293b"
        sectionSize={10}
        sectionThickness={1.2}
        sectionColor="#f59e0b"
        fadeDistance={95}
        fadeStrength={1.4}
        infiniteGrid
      />

      {/* Grass verges */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.018, -27]} receiveShadow>
        <planeGeometry args={[120, 12]} />
        <meshStandardMaterial color={GRASS} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-32, 0.018, 0]} receiveShadow>
        <planeGeometry args={[10, 120]} />
        <meshStandardMaterial color={GRASS} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[36, 0.018, 0]} receiveShadow>
        <planeGeometry args={[9, 120]} />
        <meshStandardMaterial color={GRASS} roughness={1} />
      </mesh>

      {/* Yard industrial concrete apron */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.022, 4.2]} receiveShadow>
        <planeGeometry args={[layout.buildingWidth + 22, 22]} />
        <meshStandardMaterial color={APRON} roughness={0.92} metalness={0.1} />
      </mesh>

      {/* Access road */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.026, layout.roadZ]} receiveShadow>
        <planeGeometry args={[120, 6.2]} />
        <meshStandardMaterial color={ROAD} roughness={0.9} />
      </mesh>

      {/* Highway along the east edge */}
      <mesh rotation-x={-Math.PI / 2} position={[27.5, 0.026, 0]} receiveShadow>
        <planeGeometry args={[7.5, 120]} />
        <meshStandardMaterial color={ROAD} roughness={0.9} />
      </mesh>

      {/* Drive lane from gate */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[layout.gateX, 0.028, (layout.roadZ + layout.frontZ) / 2 + 1.2]}
        receiveShadow
      >
        <planeGeometry args={[5.6, layout.roadZ - layout.frontZ + 1]} />
        <meshStandardMaterial color={ROAD} roughness={0.92} />
      </mesh>

      {/* Instanced access road centre dashes */}
      <Instances range={24}>
        <planeGeometry args={[1.45, 0.14]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        {Array.from({ length: 24 }, (_, index) => (
          <Instance
            key={`road-dash-${index}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[-34.5 + index * 3, 0.045, layout.roadZ]}
          />
        ))}
      </Instances>

      {/* Instanced highway centre dashes */}
      <Instances range={24}>
        <planeGeometry args={[0.14, 1.45]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        {Array.from({ length: 24 }, (_, index) => (
          <Instance
            key={`highway-dash-${index}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[27.5, 0.045, -34.5 + index * 3]}
          />
        ))}
      </Instances>

      {/* Instanced drive lane dashes */}
      <Instances range={6}>
        <planeGeometry args={[0.16, 1.15]} />
        <meshBasicMaterial color="#fcd34d" transparent opacity={0.8} />
        {Array.from({ length: 6 }, (_, index) => (
          <Instance
            key={`lane-dash-${index}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[layout.gateX, 0.046, 2.6 + index * 2.25]}
          />
        ))}
      </Instances>

      {/* Stop line and crosswalk near the gate */}
      <mesh rotation-x={-Math.PI / 2} position={[layout.gateX, 0.048, layout.roadZ - 2.9]}>
        <planeGeometry args={[5.2, 0.3]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.9} />
      </mesh>
      {Array.from({ length: 5 }, (_, index) => (
        <mesh
          key={`crosswalk-${index}`}
          rotation-x={-Math.PI / 2}
          position={[layout.gateX - 2 + index, 0.048, layout.roadZ - 3.75]}
        >
          <planeGeometry args={[0.55, 1.1]} />
          <meshBasicMaterial color="#cbd5e1" transparent opacity={0.65} />
        </mesh>
      ))}

      {/* Dock apron safety marking */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.048, layout.frontZ + 4.1]}>
        <planeGeometry args={[layout.buildingWidth + 6, 0.12]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.7} />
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
        color="#0ea5e9"
        label="Charging"
      />

      {/* Parking bay lines */}
      {[0, 1, 2].map((index) => (
        <mesh
          key={`parking-${index}`}
          rotation-x={-Math.PI / 2}
          position={[layout.parking.x - 1.4 + index * 3, 0.045, layout.parking.z + 1.4]}
        >
          <planeGeometry args={[0.1, 4.4]} />
          <meshBasicMaterial color="#64748b" transparent opacity={0.6} />
        </mesh>
      ))}

      {/* Shipping containers in staging */}
      <ContainerStack position={[layout.staging.x + 1.8, 0, layout.staging.z - 1.1]} rotation={0.05} />
      <ContainerStack
        position={[layout.staging.x + 2.2, 0, layout.staging.z + 3.8]}
        rotation={-0.08}
        colors={['#b45309', '#1e293b']}
      />

      {/* Staged pallets */}
      <PalletStack position={[layout.staging.x - 2.1, 0, layout.staging.z - 1.4]} rotation={0.08} variant={0} scale={0.9} />
      <PalletStack position={[layout.staging.x + 1.3, 0, layout.staging.z - 1.9]} rotation={-0.12} variant={1} scale={0.85} />
      <PalletStack position={[layout.staging.x - 0.9, 0, layout.staging.z + 2.2]} rotation={0.16} variant={2} scale={0.8} />
      <PalletStack position={[layout.staging.x + 2.3, 0, layout.staging.z + 2.4]} rotation={-0.04} variant={3} scale={0.92} />
      <PalletStack position={[-layout.buildingWidth / 2 - 1.3, 0, 6.9]} rotation={0.2} variant={1} scale={0.75} />

      {/* Charging station */}
      <ChargingStation position={[layout.charging.x, 0, layout.charging.z]} rotation={0.1} />

      {/* Gate */}
      <Gatehouse position={[layout.gateX, 0, layout.roadZ]} />

      {/* Perimeter fence with instanced posts */}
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
      <Instances range={25}>
        <boxGeometry args={[0.09, 1.1, 0.09]} />
        <meshStandardMaterial color="#475569" roughness={0.7} />
        {Array.from({ length: 25 }, (_, index) => (
          <Instance key={index} position={[-30 + index * 2.5, 0.55, z]} />
        ))}
      </Instances>
      {[0.45, 0.95].map((y) => (
        <mesh key={y} position={[0, y, z]} castShadow>
          <boxGeometry args={[60, 0.07, 0.06]} />
          <meshStandardMaterial color="#64748b" roughness={0.7} />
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
          <meshBasicMaterial color={color} transparent opacity={0.65} />
        </mesh>
      ))}
      <Html
        position={[x, 0.16, z + depth / 2 - 0.65]}
        center
        zIndexRange={[4, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span
          className="pointer-events-none select-none whitespace-nowrap rounded-sm px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.16em] ring-1 ring-amber-500/30"
          style={{ color, backgroundColor: `${color}28` }}
        >
          {label}
        </span>
      </Html>
    </group>
  );
}

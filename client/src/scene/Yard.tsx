import { useMemo } from 'react';
import { Html, Instance, Instances, RoundedBox } from '@react-three/drei';
import { MapPin } from 'lucide-react';
import * as THREE from 'three';
import type { InventoryItem, Selection, Site } from '@/types';
import { stagedPalletSlots, type YardLayout } from './layout';
import { ChargingStation, ContainerStack, Gatehouse, LampPost, PalletStack, YardTree } from './models';

const TREE_SPOTS: Array<{ x: number; z: number; scale: number; tone: number }> = [
  { x: -26, z: -11, scale: 1.1, tone: 0 },
  { x: -24, z: -3, scale: 0.9, tone: 1 },
  { x: -26.5, z: 5, scale: 1, tone: 2 },
  { x: -21, z: 21, scale: 1.05, tone: 3 },
  { x: 20.5, z: 21.5, scale: 0.95, tone: 1 },
  { x: 26, z: 8, scale: 1, tone: 2 },
  { x: 25, z: -9, scale: 1.15, tone: 0 },
  { x: 18, z: -20, scale: 1, tone: 3 },
  { x: -18, z: -20, scale: 0.9, tone: 2 },
  { x: -6, z: -21.5, scale: 1.05, tone: 1 },
  { x: 10, z: -21, scale: 0.85, tone: 0 },
  { x: 27, z: 19, scale: 0.85, tone: 3 },
];

const SHADOW_STOPS: Array<[number, string]> = [
  [0, 'rgba(43, 73, 101, 0.28)'],
  [0.55, 'rgba(43, 73, 101, 0.11)'],
  [1, 'rgba(43, 73, 101, 0)'],
];

interface YardBaseProps {
  layout: YardLayout;
  site: Site;
  inventory: InventoryItem[];
  selection: Selection | null;
  labelsVisible: boolean;
  onSelect: (selection: Selection) => void;
  onGroundClick: () => void;
}

export function YardBase({
  layout,
  site,
  inventory,
  selection,
  labelsVisible,
  onSelect,
  onGroundClick,
}: YardBaseProps) {
  const shadowTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const gradient = context.createRadialGradient(128, 128, 18, 128, 128, 128);
    for (const [offset, color] of SHADOW_STOPS) gradient.addColorStop(offset, color);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  const dotTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#eff5fb';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#b9cbe0';
    ctx.beginPath();
    ctx.arc(32, 32, 3.2, 0, Math.PI * 2);
    ctx.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(68, 68);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  const accent = site.accent || '#2563eb';
  const palletSlots = useMemo(() => stagedPalletSlots(layout), [layout]);

  return (
    <group>
      {/* Click-catcher infinite dotted floor */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, -0.02, 0]}
        receiveShadow
        onClick={(e) => {
          if (e.delta <= 5) onGroundClick();
        }}
      >
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial map={dotTexture ?? undefined} color="#eff5fb" roughness={0.96} />
      </mesh>

      {/* Soft diorama drop shadow */}
      {shadowTexture ? (
        <mesh position={[0, -1.55, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[82, 70]} />
          <meshBasicMaterial map={shadowTexture} transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ) : null}

      {/* Diorama slab */}
      <group
        onClick={(e) => {
          if (e.delta <= 5) onGroundClick();
        }}
      >
        <RoundedBox
          args={[62, 1.4, 52]}
          radius={1.2}
          smoothness={3}
          position={[0, -0.72, 0]}
          receiveShadow
          castShadow
        >
          <meshStandardMaterial color="#c6d8e6" roughness={0.9} />
        </RoundedBox>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.005, 0]} receiveShadow>
          <planeGeometry args={[60.6, 50.6]} />
          <meshStandardMaterial map={dotTexture ?? undefined} color="#f1f6fc" roughness={0.94} />
        </mesh>

        {/* Grass verges */}
        {[-23.6, 23.6].map((z) => (
          <mesh key={`grass-z-${z}`} rotation-x={-Math.PI / 2} position={[0, 0.016, z]} receiveShadow>
            <planeGeometry args={[60.6, 3.4]} />
            <meshStandardMaterial color="#dcefe1" roughness={1} />
          </mesh>
        ))}
        {[-28.4, 28.4].map((x) => (
          <mesh key={`grass-x-${x}`} rotation-x={-Math.PI / 2} position={[x, 0.018, 0]} receiveShadow>
            <planeGeometry args={[3.8, 47.2]} />
            <meshStandardMaterial color="#dcefe1" roughness={1} />
          </mesh>
        ))}

        {/* Yard concrete apron */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.025, 4.2]} receiveShadow>
          <planeGeometry args={[layout.buildingWidth + 20, 19.5]} />
          <meshStandardMaterial color="#dfeaf3" roughness={0.96} />
        </mesh>

        {/* Access road */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, layout.roadZ]} receiveShadow>
          <planeGeometry args={[64, 6.2]} />
          <meshStandardMaterial color="#cbd8e6" roughness={0.92} />
        </mesh>
        <mesh
          rotation-x={-Math.PI / 2}
          position={[layout.gateX, 0.042, (layout.roadZ + layout.frontZ) / 2 + 1.2]}
          receiveShadow
        >
          <planeGeometry args={[5.6, layout.roadZ - layout.frontZ + 1]} />
          <meshStandardMaterial color="#cfdeeb" roughness={0.94} />
        </mesh>

        {/* Instanced road centre dashes */}
        <Instances range={22}>
          <planeGeometry args={[1.4, 0.16]} />
          <meshBasicMaterial color="#f6d36a" transparent opacity={0.95} />
          {Array.from({ length: 22 }, (_, index) => (
            <Instance
              key={`road-dash-${index}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[-31.5 + index * 3, 0.052, layout.roadZ]}
            />
          ))}
        </Instances>

        {/* Instanced drive lane dashes */}
        <Instances range={6}>
          <planeGeometry args={[0.16, 1.15]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
          {Array.from({ length: 6 }, (_, index) => (
            <Instance
              key={`lane-dash-${index}`}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[layout.gateX, 0.052, 2.6 + index * 2.25]}
            />
          ))}
        </Instances>

        {/* Stop line and crosswalk near gate */}
        <mesh rotation-x={-Math.PI / 2} position={[layout.gateX, 0.054, layout.roadZ - 2.9]}>
          <planeGeometry args={[5.2, 0.3]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
        {Array.from({ length: 5 }, (_, index) => (
          <mesh
            key={`crosswalk-${index}`}
            rotation-x={-Math.PI / 2}
            position={[layout.gateX - 2 + index, 0.054, layout.roadZ - 3.75]}
          >
            <planeGeometry args={[0.55, 1.1]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.78} />
          </mesh>
        ))}

        {/* Loading apron safety line */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.054, layout.frontZ + 4.1]}>
          <planeGeometry args={[layout.buildingWidth + 6, 0.12]} />
          <meshBasicMaterial color="#f2c94c" transparent opacity={0.7} />
        </mesh>

        {/* Staging and Charging zone outlines */}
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
            position={[layout.parking.x - 1.4 + index * 3, 0.052, layout.parking.z + 1.4]}
          >
            <planeGeometry args={[0.09, 4.7]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.76} />
          </mesh>
        ))}
      </group>

      {/* Clickable Staged Pallets mapped to real Inventory items */}
      {palletSlots.map((slot, index) => {
        const item = inventory[index % Math.max(1, inventory.length)];
        const isSelected = Boolean(item && selection?.kind === 'inventory' && selection.id === item.id);
        return (
          <group key={index}>
            <PalletStack
              position={slot.pos}
              rotation={slot.rotation}
              variant={slot.variant}
              scale={slot.scale}
              selected={isSelected}
              onSelect={item ? () => onSelect({ kind: 'inventory', id: item.id }) : undefined}
            />
            {labelsVisible && item && index < 2 ? (
              <Html
                position={[slot.pos[0], 2.55, slot.pos[2]]}
                center
                zIndexRange={[6, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <MapPin className="h-4 w-4 fill-brand-600 text-white drop-shadow-md" />
              </Html>
            ) : null}
          </group>
        );
      })}

      {/* Shipping containers at the west end */}
      <ContainerStack
        position={[-layout.buildingWidth / 2 - 5.4, 0, 11.6]}
        rotation={0.12}
        colors={['#0f766e', '#b3574f']}
      />

      {/* Clickable Charging station */}
      <ChargingStation
        position={[layout.charging.x, 0, layout.charging.z]}
        rotation={0.1}
        selected={selection?.kind === 'charger'}
        labelsVisible={labelsVisible}
        onSelect={() => onSelect({ kind: 'charger', id: 'C1' })}
      />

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
    </group>
  );
}

function FenceLine({ z }: { z: number }) {
  return (
    <group>
      <Instances range={25}>
        <boxGeometry args={[0.09, 1.1, 0.09]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.7} />
        {Array.from({ length: 25 }, (_, index) => (
          <Instance key={index} position={[-30 + index * 2.5, 0.55, z]} />
        ))}
      </Instances>
      {[0.45, 0.95].map((y) => (
        <mesh key={y} position={[0, y, z]} castShadow>
          <boxGeometry args={[60, 0.07, 0.06]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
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
      <Html position={[x, 0.16, z + depth / 2 - 0.65]} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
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

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SelectionRingProps {
  position?: [number, number, number];
  radius?: number;
  color?: string;
  opacity?: number;
}

export function SelectionRing({
  position = [0, 0.06, 0],
  radius = 1,
  color = '#2563eb',
  opacity = 0.9,
}: SelectionRingProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    const pulse = 1 + Math.sin(time * 2.4) * 0.09;
    if (ringRef.current) {
      ringRef.current.scale.setScalar(pulse);
      const material = ringRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = opacity * (0.78 + Math.sin(time * 2.4) * 0.14);
    }
    if (pulseRef.current) {
      const wave = (time * 0.7) % 1;
      pulseRef.current.scale.setScalar(1 + wave * 0.55);
      const material = pulseRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = opacity * (1 - wave) * 0.32;
    }
  });

  return (
    <group position={position}>
      <mesh ref={pulseRef} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[radius, radius + 0.14, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.24}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={ringRef} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[radius, radius + 0.15, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <circleGeometry args={[radius - 0.08, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.08} depthWrite={false} />
      </mesh>
    </group>
  );
}

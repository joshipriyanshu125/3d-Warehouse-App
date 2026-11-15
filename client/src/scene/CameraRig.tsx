import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Overview } from '@/types';
import type { YardLayout } from './layout';
import { getSceneAnchor } from './layout';
import { useSceneStore } from '@/stores/scene';
import { registerSceneControls } from './sceneControls';

interface CameraRigProps {
  overview: Overview;
  layout: YardLayout;
}

const HOME_DIRECTION = new THREE.Vector3(0.72, 1.02, 1.24).normalize();
const FOCUS_DIRECTION = new THREE.Vector3(0.7, 1, 1.2).normalize();
const MAX_PAN_X = 38;
const MIN_PAN_X = -38;
const MAX_PAN_Z = 34;
const MIN_PAN_Z = -30;

export function CameraRig({ overview, layout }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const camera = useThree((state) => state.camera) as THREE.OrthographicCamera;
  const size = useThree((state) => state.size);
  const focusTarget = useSceneStore((state) => state.focusTarget);
  const focusNonce = useSceneStore((state) => state.focusNonce);
  const resetNonce = useSceneStore((state) => state.resetNonce);
  const initialised = useRef(false);

  const homeZoom = useMemo(() => {
    if (size.width < 460) return 9.4;
    if (size.width < 760) return 14;
    if (size.width < 1080) return 19;
    if (size.width < 1400) return 24;
    return 27.5;
  }, [size.width]);

  const homeTarget = useMemo(
    () => new THREE.Vector3(0, 0.9, layout.buildingCenterZ + 4.8),
    [layout.buildingCenterZ]
  );

  const desired = useRef({
    target: new THREE.Vector3(0, 0.9, layout.buildingCenterZ + 4.8),
    position: new THREE.Vector3(),
    zoom: homeZoom,
  });
  const travelling = useRef(false);

  function applyHome() {
    desired.current.target.copy(homeTarget);
    desired.current.position.copy(homeTarget).addScaledVector(HOME_DIRECTION, 46);
    desired.current.zoom = homeZoom;
    travelling.current = true;
  }

  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    applyHome();
    camera.zoom = homeZoom;
    camera.position.copy(desired.current.position);
    camera.updateProjectionMatrix();
    const controls = controlsRef.current;
    if (controls) {
      controls.target.copy(homeTarget);
      controls.update();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeZoom, homeTarget]);

  useEffect(() => {
    if (!resetNonce) return;
    applyHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetNonce]);

  useEffect(() => {
    if (!focusNonce || !focusTarget) return;
    if (focusTarget.kind === 'warehouse') {
      applyHome();
      return;
    }
    const anchor = getSceneAnchor(focusTarget, overview, layout);
    if (!anchor) return;
    desired.current.target.set(...anchor.target);
    desired.current.position
      .set(...anchor.target)
      .addScaledVector(FOCUS_DIRECTION, 28);
    desired.current.zoom = homeZoom * 1.58;
    travelling.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNonce]);

  useEffect(() => {
    registerSceneControls({
      zoomBy: (delta) => {
        camera.zoom = THREE.MathUtils.clamp(camera.zoom + delta, 6.5, 70);
        camera.updateProjectionMatrix();
      },
    });
    return () => registerSceneControls(null);
  }, [camera]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cancelTravel = () => {
      travelling.current = false;
    };
    controls.addEventListener('start', cancelTravel);
    return () => controls.removeEventListener('start', cancelTravel);
  }, []);

  useEffect(() => {
    // When site changes, smoothly move the camera to home view of that warehouse
    applyHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview.site.id]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    // Enforce map boundary limits so the user cannot leave the map
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, MIN_PAN_X, MAX_PAN_X);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, MIN_PAN_Z, MAX_PAN_Z);

    if (!travelling.current) return;

    const positionEase = 1 - Math.exp(-delta * 4.2);
    const targetEase = 1 - Math.exp(-delta * 5.2);
    controls.target.lerp(desired.current.target, targetEase);
    camera.position.lerp(desired.current.position, positionEase);
    camera.zoom = THREE.MathUtils.damp(camera.zoom, desired.current.zoom, 4.2, delta);
    camera.updateProjectionMatrix();
    controls.update();

    if (
      camera.position.distanceTo(desired.current.position) < 0.035 &&
      Math.abs(camera.zoom - desired.current.zoom) < 0.08
    ) {
      travelling.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={true}
      panSpeed={0.8}
      screenSpacePanning={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.42}
      zoomSpeed={0.8}
      minZoom={6.5}
      maxZoom={70}
      minPolarAngle={0.55}
      maxPolarAngle={1.2}
      target={[0, 0.9, layout.buildingCenterZ + 4.8]}
    />
  );
}

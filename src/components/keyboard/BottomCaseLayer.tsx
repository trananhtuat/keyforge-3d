import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASE_DIMS } from '../../data/keyboardLayout';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { keyboardRuntime } from '../../runtime/keyboardRuntime';
import {
  createCncCaseFloorGeometry,
  createCncCaseWallGeometry,
} from '../../utils/proceduralGeometries';
import { createBrushedMetalTexture } from '../../utils/proceduralTextures';

interface BottomCaseLayerProps {
  groupRef: React.RefObject<THREE.Group | null>;
  visible: boolean;
}

const STANDOFF_POSITIONS: [number, number][] = [
  [-7.4, -2.1],
  [0.0, -2.1],
  [7.4, -2.1],
  [-7.4, 2.1],
  [0.0, 2.1],
  [7.4, 2.1],
];

// Reusable scratch color to drive frosted polycarbonate RGB light bleed without GC
const _caseGlowColor = new THREE.Color();

export function BottomCaseLayer({ groupRef, visible }: BottomCaseLayerProps) {
  const caseMaterial = useKeyboardStore((s) => s.caseMaterial);
  const standoffsRef = useRef<THREE.InstancedMesh>(null);
  const polyGlowMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

  const geometries = useMemo(() => {
    const wall = createCncCaseWallGeometry();
    const floor = createCncCaseFloorGeometry();
    const blocker = new THREE.BoxGeometry(
      CASE_DIMS.blockerWidth,
      CASE_DIMS.wallTopY - CASE_DIMS.floorTopY,
      CASE_DIMS.blockerDepth
    );
    const footRear = new THREE.BoxGeometry(2.6, 0.36, 0.56);
    const footFront = new THREE.BoxGeometry(1.9, 0.06, 0.34);
    const weightBar = new THREE.BoxGeometry(8.6, 0.04, 1.35);
    const usbBezel = new THREE.BoxGeometry(0.68, 0.24, 0.14);
    const usbPortHole = new THREE.BoxGeometry(0.46, 0.12, 0.16);
    const standoff = new THREE.CylinderGeometry(0.11, 0.11, 0.31, 14);
    // Frosted inner perimeter diffuser strip visible through translucent polycarbonate walls
    const underglowCore = new THREE.BoxGeometry(
      CASE_DIMS.outerWidth - 0.14,
      0.26,
      CASE_DIMS.outerDepth - 0.14
    );
    return {
      wall,
      floor,
      blocker,
      footRear,
      footFront,
      weightBar,
      usbBezel,
      usbPortHole,
      standoff,
      underglowCore,
    };
  }, []);

  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);

  const materials = useMemo(() => {
    const isPoly = caseMaterial === 'polycarbonate';
    const chassis = isPoly
      ? new THREE.MeshPhysicalMaterial({
          color: '#DCE7F5',
          roughness: 0.38,
          metalness: 0.04,
          transmission: 0.68,
          thickness: 0.85,
          ior: 1.54,
          transparent: true,
          opacity: 0.78,
          emissive: new THREE.Color('#10B981'),
          emissiveIntensity: 0.18,
        })
      : new THREE.MeshStandardMaterial({
          color: '#191E28',
          roughness: 0.34,
          metalness: 0.86,
          bumpMap: brushedTex,
          bumpScale: 0.004,
          roughnessMap: brushedTex,
        });

    const polyGlow = new THREE.MeshBasicMaterial({
      color: '#10B981',
      transparent: true,
      opacity: 0.34,
      toneMapped: false,
      depthWrite: false,
    });

    const rubber = new THREE.MeshStandardMaterial({
      color: '#090B0F',
      roughness: 0.92,
      metalness: 0.04,
    });

    const weight = new THREE.MeshStandardMaterial({
      color: '#B89B5E',
      roughness: 0.28,
      metalness: 0.92,
      bumpMap: brushedTex,
      bumpScale: 0.003,
    });

    const usbMetal = new THREE.MeshStandardMaterial({
      color: '#64748B',
      roughness: 0.3,
      metalness: 0.9,
    });

    const usbVoid = new THREE.MeshStandardMaterial({
      color: '#030508',
      roughness: 0.95,
      metalness: 0.1,
    });

    const brass = new THREE.MeshStandardMaterial({
      color: '#C7A052',
      roughness: 0.32,
      metalness: 0.88,
    });

    return { chassis, polyGlow, rubber, weight, usbMetal, usbVoid, brass };
  }, [caseMaterial, brushedTex]);

  useEffect(() => {
    polyGlowMatRef.current = materials.polyGlow;
  }, [materials]);

  // Populate internal brass standoffs once
  useEffect(() => {
    const mesh = standoffsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    STANDOFF_POSITIONS.forEach(([x, z], idx) => {
      dummy.position.set(x, CASE_DIMS.floorTopY + 0.155, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  // Animate translucent Frosted Polycarbonate RGB underglow transmission at 60fps (zero allocations)
  useFrame(({ clock }) => {
    if (!visible) return;
    const { caseMaterial: matMode, rgbMode } = useKeyboardStore.getState();
    if (matMode !== 'polycarbonate') return;

    const now = clock.getElapsedTime();
    // Sample central key RGB state so frosted chassis glows in sync with Wave / Ripple / Reactive
    const intensity = keyboardRuntime.computeRgbColor(34, rgbMode, now, _caseGlowColor);

    if (polyGlowMatRef.current) {
      polyGlowMatRef.current.color.copy(_caseGlowColor);
      polyGlowMatRef.current.opacity = Math.min(0.55, 0.18 + intensity * 0.28);
    }
    if ('emissive' in materials.chassis) {
      materials.chassis.emissive.copy(_caseGlowColor);
      materials.chassis.emissiveIntensity = 0.14 + intensity * 0.3;
    }
  });

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      brushedTex.dispose();
    };
  }, [geometries, brushedTex]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  const blockerY = (CASE_DIMS.wallTopY + CASE_DIMS.floorTopY) / 2;
  const isPoly = caseMaterial === 'polycarbonate';

  return (
    <group ref={groupRef} name="layer-bottom-case" visible={visible}>
      {/* CNC Machined Outer Perimeter Frame */}
      <mesh
        geometry={geometries.wall}
        material={materials.chassis}
        castShadow
        receiveShadow
      />

      {/* CNC Machined Bottom Tray Floor */}
      <mesh
        geometry={geometries.floor}
        material={materials.chassis}
        castShadow
        receiveShadow
      />

      {/* Translucent Frosted Polycarbonate Internal RGB Light-Pipe Glow */}
      {isPoly && (
        <mesh
          geometry={geometries.underglowCore}
          material={materials.polyGlow}
          position={[0, 0.02, 0]}
        />
      )}

      {/* Iconic 0.5u CNC Blocker separating Fn and Arrow Cluster */}
      <mesh
        geometry={geometries.blocker}
        material={materials.chassis}
        position={[CASE_DIMS.blockerX, blockerY, CASE_DIMS.blockerZ + 0.04]}
        castShadow
        receiveShadow
      />

      {/* Underside Brushed Brass Acoustic Weight */}
      <mesh
        geometry={geometries.weightBar}
        material={materials.weight}
        position={[0, CASE_DIMS.floorBottomY - 0.015, 0.25]}
        castShadow
        receiveShadow
      />

      {/* Rear Anti-Slip Riser Feet (Left & Right, establishing 6-degree ergonomic tilt) */}
      <mesh
        geometry={geometries.footRear}
        material={materials.rubber}
        position={[-5.6, CASE_DIMS.floorBottomY - 0.16, -2.05]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={geometries.footRear}
        material={materials.rubber}
        position={[5.6, CASE_DIMS.floorBottomY - 0.16, -2.05]}
        castShadow
        receiveShadow
      />

      {/* Front Anti-Slip Silicone Pads */}
      <mesh
        geometry={geometries.footFront}
        material={materials.rubber}
        position={[-5.8, CASE_DIMS.floorBottomY - 0.03, 2.2]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={geometries.footFront}
        material={materials.rubber}
        position={[5.8, CASE_DIMS.floorBottomY - 0.03, 2.2]}
        castShadow
        receiveShadow
      />

      {/* Rear-Left Recessed USB-C Port Accent */}
      <group position={[-6.1, -0.02, -CASE_DIMS.outerDepth / 2 + 0.02]}>
        <mesh geometry={geometries.usbBezel} material={materials.usbMetal} />
        <mesh
          geometry={geometries.usbPortHole}
          material={materials.usbVoid}
          position={[0, 0, -0.02]}
        />
      </group>

      {/* Internal Brass Mounting Standoffs (InstancedMesh) */}
      <instancedMesh
        ref={standoffsRef}
        args={[undefined, undefined, STANDOFF_POSITIONS.length]}
        geometry={geometries.standoff}
        material={materials.brass}
        castShadow
        receiveShadow
      />
    </group>
  );
}

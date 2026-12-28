import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { HARDWARE_Y } from '../../data/keyboardLayout';
import { createSwitchPlateGeometry } from '../../utils/proceduralGeometries';
import { createBrushedMetalTexture } from '../../utils/proceduralTextures';

interface SwitchPlateLayerProps {
  groupRef: React.RefObject<THREE.Group | null>;
  visible: boolean;
}

const SCREW_POSITIONS: [number, number][] = [
  [-7.4, -2.1],
  [0.0, -2.1],
  [7.4, -2.1],
  [-7.4, 2.1],
  [0.0, 2.1],
  [7.4, 2.1],
];

export function SwitchPlateLayer({ groupRef, visible }: SwitchPlateLayerProps) {
  const screwsRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(() => {
    const plate = createSwitchPlateGeometry();
    const screw = new THREE.CylinderGeometry(0.085, 0.085, 0.025, 12);
    return { plate, screw };
  }, []);

  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);

  const materials = useMemo(() => {
    const plate = new THREE.MeshStandardMaterial({
      color: '#C9D2DF',
      roughness: 0.3,
      metalness: 0.9,
      bumpMap: brushedTex,
      bumpScale: 0.004,
      roughnessMap: brushedTex,
    });

    const screw = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.25,
      metalness: 0.92,
    });

    return { plate, screw };
  }, [brushedTex]);

  useEffect(() => {
    const mesh = screwsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    SCREW_POSITIONS.forEach(([x, z], idx) => {
      dummy.position.set(x, HARDWARE_Y.plateBottomY + HARDWARE_Y.plateHeight + 0.014, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      geometries.plate.dispose();
      geometries.screw.dispose();
      brushedTex.dispose();
      materials.plate.dispose();
      materials.screw.dispose();
    };
  }, [geometries, brushedTex, materials]);

  return (
    <group ref={groupRef} name="layer-switch-plate" visible={visible}>
      {/* Brushed Aluminum CNC Switch Plate with 67 Cutouts */}
      <mesh
        geometry={geometries.plate}
        material={materials.plate}
        castShadow
        receiveShadow
      />

      {/* Precision Mounting Screws (InstancedMesh) */}
      <instancedMesh
        ref={screwsRef}
        args={[geometries.screw, materials.screw, SCREW_POSITIONS.length]}
      />
    </group>
  );
}

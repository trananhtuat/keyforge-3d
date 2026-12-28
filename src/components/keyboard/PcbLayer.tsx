import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HARDWARE_Y, KEY_COUNT, KEYBOARD_KEYS } from '../../data/keyboardLayout';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { keyboardRuntime } from '../../runtime/keyboardRuntime';
import { createPcbTexture } from '../../utils/proceduralTextures';

interface PcbLayerProps {
  groupRef: React.RefObject<THREE.Group | null>;
  visible: boolean;
}

// Reusable scratch color to avoid allocations inside useFrame
const _ledColor = new THREE.Color();

export function PcbLayer({ groupRef, visible }: PcbLayerProps) {
  const ledsRef = useRef<THREE.InstancedMesh>(null);
  const pcbTexture = useMemo(() => createPcbTexture(), []);

  const geometries = useMemo(() => {
    const foam = new THREE.BoxGeometry(15.92, HARDWARE_Y.foamHeight, 4.92);
    const pcb = new THREE.BoxGeometry(15.98, HARDWARE_Y.pcbHeight, 4.98);
    const led = new THREE.BoxGeometry(0.18, 0.05, 0.13);
    const usbReceptacle = new THREE.BoxGeometry(0.46, 0.14, 0.42);
    const mcu = new THREE.BoxGeometry(0.54, 0.05, 0.54);
    return { foam, pcb, led, usbReceptacle, mcu };
  }, []);

  const materials = useMemo(() => {
    const foam = new THREE.MeshStandardMaterial({
      color: '#0C0E13',
      roughness: 0.95,
      metalness: 0.02,
    });

    const pcbEdge = new THREE.MeshStandardMaterial({
      color: '#12171F',
      roughness: 0.72,
      metalness: 0.18,
    });

    const pcbTop = new THREE.MeshStandardMaterial({
      map: pcbTexture,
      roughness: 0.46,
      metalness: 0.32,
    });

    // BoxGeometry material order: [+x, -x, +y (top), -y (bottom), +z, -z]
    const pcbMaterials = [pcbEdge, pcbEdge, pcbTop, pcbEdge, pcbEdge, pcbEdge];

    const led = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      toneMapped: false,
    });

    const metalShield = new THREE.MeshStandardMaterial({
      color: '#94A3B8',
      roughness: 0.25,
      metalness: 0.92,
    });

    const silicon = new THREE.MeshStandardMaterial({
      color: '#181C24',
      roughness: 0.35,
      metalness: 0.2,
    });

    return { foam, pcbEdge, pcbTop, pcbMaterials, led, metalShield, silicon };
  }, [pcbTexture]);

  // Populate 67 south-facing SMD LED positions once
  useEffect(() => {
    const mesh = ledsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    KEYBOARD_KEYS.forEach((key, idx) => {
      dummy.position.set(key.x, HARDWARE_Y.ledCenterY, key.z + 0.21);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  // 60fps per-key RGB SMD LED update synced with active rgbMode (zero allocations)
  useFrame(({ clock }) => {
    const mesh = ledsRef.current;
    if (!mesh) return;

    const { rgbMode } = useKeyboardStore.getState();
    const now = clock.getElapsedTime();

    for (let i = 0; i < KEY_COUNT; i++) {
      const intensity = keyboardRuntime.computeRgbColor(i, rgbMode, now, _ledColor);
      _ledColor.multiplyScalar(0.65 + intensity * 1.15);
      mesh.setColorAt(i, _ledColor);
    }

    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  });

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      pcbTexture.dispose();
      materials.foam.dispose();
      materials.pcbEdge.dispose();
      materials.pcbTop.dispose();
      materials.led.dispose();
      materials.metalShield.dispose();
      materials.silicon.dispose();
    };
  }, [geometries, pcbTexture, materials]);

  return (
    <group ref={groupRef} name="layer-pcb-foam" visible={visible}>
      {/* Acoustic Poron Case Foam */}
      <mesh
        geometry={geometries.foam}
        material={materials.foam}
        position={[0, HARDWARE_Y.foamCenterY, 0]}
        receiveShadow
      />

      {/* Matte Black FR4 Hot-Swap PCB */}
      <mesh
        geometry={geometries.pcb}
        material={materials.pcbMaterials}
        position={[0, HARDWARE_Y.pcbCenterY, 0]}
        castShadow
        receiveShadow
      />

      {/* 67 South-Facing SMD RGB LEDs (InstancedMesh) */}
      <instancedMesh
        ref={ledsRef}
        args={[geometries.led, materials.led, KEY_COUNT]}
      />

      {/* PCB Rear USB-C Receptacle */}
      <mesh
        geometry={geometries.usbReceptacle}
        material={materials.metalShield}
        position={[-6.1, HARDWARE_Y.pcbCenterY + 0.09, -2.35]}
      />

      {/* On-board ARM Controller MCU */}
      <mesh
        geometry={geometries.mcu}
        material={materials.silicon}
        position={[-2.2, HARDWARE_Y.pcbCenterY + 0.06, -0.5]}
      />
    </group>
  );
}

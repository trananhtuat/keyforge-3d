import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HARDWARE_Y, KEY_COUNT, KEYBOARD_KEYS } from '../../data/keyboardLayout';
import { SWITCH_STEM_COLORS, useKeyboardStore } from '../../store/useKeyboardStore';
import { keyboardRuntime } from '../../runtime/keyboardRuntime';
import {
  createCrossStemGeometry,
  createSwitchTopHousingGeometry,
} from '../../utils/proceduralGeometries';

interface SwitchesLayerProps {
  groupRef: React.RefObject<THREE.Group | null>;
  visible: boolean;
}

const STABILIZED_KEYS = KEYBOARD_KEYS.filter((k) => k.stabilizer);
const STEM_BASE_Y = HARDWARE_Y.switchBaseY + 0.22;

// Module-level reusable scratch objects (zero allocations inside useFrame)
const _dummy = new THREE.Object3D();
const _glowColor = new THREE.Color();

export function SwitchesLayer({ groupRef, visible }: SwitchesLayerProps) {
  const switchType = useKeyboardStore((s) => s.switchType);

  const bottomHousingRef = useRef<THREE.InstancedMesh>(null);
  const topHousingRef = useRef<THREE.InstancedMesh>(null);
  const stemRef = useRef<THREE.InstancedMesh>(null);
  const diffuserRef = useRef<THREE.InstancedMesh>(null);
  const stabHousingRef = useRef<THREE.InstancedMesh>(null);
  const stabWireRef = useRef<THREE.InstancedMesh>(null);

  // Track last-applied stem depression per key so we only rewrite changed instances
  const lastStemDepressionRef = useRef(new Float32Array(KEY_COUNT));

  const geometries = useMemo(() => {
    const bottomHousing = new THREE.BoxGeometry(0.7, 0.24, 0.7);
    const topHousing = createSwitchTopHousingGeometry();
    const stem = createCrossStemGeometry();
    // Thin per-key underglow light diffuser pad seated cleanly under each keycap skirt
    const diffuser = new THREE.BoxGeometry(1.0, 0.032, 1.0);
    const stabHousing = new THREE.BoxGeometry(0.24, 0.28, 0.56);
    const stabWire = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 8);
    stabWire.rotateZ(Math.PI / 2);
    return { bottomHousing, topHousing, stem, diffuser, stabHousing, stabWire };
  }, []);

  const materials = useMemo(() => {
    const bottomHousing = new THREE.MeshStandardMaterial({
      color: '#1E2430',
      roughness: 0.62,
      metalness: 0.12,
    });

    const topHousing = new THREE.MeshPhysicalMaterial({
      color: '#DCE6F2',
      roughness: 0.24,
      metalness: 0.05,
      transparent: true,
      opacity: 0.54,
      transmission: 0.35,
      ior: 1.48,
    });

    const stem = new THREE.MeshStandardMaterial({
      color: SWITCH_STEM_COLORS.thocky,
      roughness: 0.35,
      metalness: 0.08,
    });

    // Additive-friendly HDR RGB diffuser visible cleanly through every keycap seam
    const diffuser = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
      depthWrite: false,
    });

    const stabHousing = new THREE.MeshStandardMaterial({
      color: '#141821',
      roughness: 0.55,
      metalness: 0.15,
    });

    const stabWire = new THREE.MeshStandardMaterial({
      color: '#D4AF37',
      roughness: 0.22,
      metalness: 0.94,
    });

    return { bottomHousing, topHousing, stem, diffuser, stabHousing, stabWire };
  }, []);

  // Update MX stem color in-place when switchType changes (zero InstancedMesh rebuilds)
  useEffect(() => {
    materials.stem.color.set(SWITCH_STEM_COLORS[switchType]);
  }, [switchType, materials]);

  // Populate all 67 switch housings, stems, and per-key RGB underglow diffusers once
  useEffect(() => {
    const bottom = bottomHousingRef.current;
    const top = topHousingRef.current;
    const stem = stemRef.current;
    const diffuser = diffuserRef.current;
    if (!bottom || !top || !stem || !diffuser) return;

    KEYBOARD_KEYS.forEach((key, idx) => {
      // Bottom switch housing seated into plate down toward PCB
      _dummy.position.set(key.x, HARDWARE_Y.switchBaseY - 0.11, key.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      bottom.setMatrixAt(idx, _dummy.matrix);

      // Translucent top housing rising above switch plate
      _dummy.position.set(key.x, HARDWARE_Y.switchBaseY, key.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      top.setMatrixAt(idx, _dummy.matrix);

      // MX "+" cross stem protruding from upper housing
      _dummy.position.set(key.x, STEM_BASE_Y, key.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      stem.setMatrixAt(idx, _dummy.matrix);

      // Per-key underglow diffuser matching full key footprint so RGB glows evenly around keycap gaps
      _dummy.position.set(key.x, HARDWARE_Y.keycapBaseY - 0.025, key.z);
      _dummy.scale.set(key.width - 0.02, 1, 0.98);
      _dummy.updateMatrix();
      diffuser.setMatrixAt(idx, _dummy.matrix);
    });

    bottom.instanceMatrix.needsUpdate = true;
    top.instanceMatrix.needsUpdate = true;
    stem.instanceMatrix.needsUpdate = true;
    diffuser.instanceMatrix.needsUpdate = true;
  }, []);

  // Populate plate-mounted stabilizers for >= 2u keys (Backspace, Enter, LShift, Spacebar)
  useEffect(() => {
    const housings = stabHousingRef.current;
    const wires = stabWireRef.current;
    if (!housings || !wires) return;

    let hIdx = 0;

    STABILIZED_KEYS.forEach((key, wIdx) => {
      const span = key.width >= 6 ? 2.62 : 0.62;

      for (const side of [-1, 1]) {
        _dummy.position.set(key.x + side * span, HARDWARE_Y.switchBaseY + 0.1, key.z);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        housings.setMatrixAt(hIdx++, _dummy.matrix);
      }

      // Gold-plated stabilizer balance wire connecting the pair
      _dummy.position.set(key.x, HARDWARE_Y.switchBaseY + 0.04, key.z - 0.24);
      _dummy.scale.set(span * 2, 1, 1);
      _dummy.updateMatrix();
      wires.setMatrixAt(wIdx, _dummy.matrix);
    });

    housings.instanceMatrix.needsUpdate = true;
    wires.instanceMatrix.needsUpdate = true;
  }, []);

  // Synchronize depressed stems and per-key RGB diffuser halos at 60fps (zero allocations)
  useFrame(({ clock }) => {
    const stemMesh = stemRef.current;
    const diffuserMesh = diffuserRef.current;
    const lastDep = lastStemDepressionRef.current;
    const dep = keyboardRuntime.depression;

    if (stemMesh) {
      let dirty = false;
      _dummy.scale.set(1, 1, 1);
      for (let i = 0; i < KEY_COUNT; i++) {
        const d = dep[i];
        if (Math.abs(d - lastDep[i]) > 0.0001) {
          const key = KEYBOARD_KEYS[i];
          _dummy.position.set(key.x, STEM_BASE_Y + d, key.z);
          _dummy.updateMatrix();
          stemMesh.setMatrixAt(i, _dummy.matrix);
          lastDep[i] = d;
          dirty = true;
        }
      }
      if (dirty) {
        stemMesh.instanceMatrix.needsUpdate = true;
      }
    }

    if (diffuserMesh) {
      const { rgbMode } = useKeyboardStore.getState();
      const now = clock.getElapsedTime();

      for (let i = 0; i < KEY_COUNT; i++) {
        const intensity = keyboardRuntime.computeRgbColor(i, rgbMode, now, _glowColor);
        // Scale luminance cleanly so idle keys stay refined while active waves pop sharply
        _glowColor.multiplyScalar(intensity);
        diffuserMesh.setColorAt(i, _glowColor);
      }

      if (diffuserMesh.instanceColor) {
        diffuserMesh.instanceColor.needsUpdate = true;
      }
    }
  });

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  return (
    <group ref={groupRef} name="layer-switches" visible={visible}>
      {/* 67 Switch Bottom Housings (InstancedMesh) */}
      <instancedMesh
        ref={bottomHousingRef}
        args={[undefined, undefined, KEY_COUNT]}
        geometry={geometries.bottomHousing}
        material={materials.bottomHousing}
        castShadow
        receiveShadow
      />

      {/* 67 Frosted Translucent Top Housings (InstancedMesh) */}
      <instancedMesh
        ref={topHousingRef}
        args={[undefined, undefined, KEY_COUNT]}
        geometry={geometries.topHousing}
        material={materials.topHousing}
        castShadow
        receiveShadow
      />

      {/* 67 Cherry MX Cross Stems (InstancedMesh, synchronized depression) */}
      <instancedMesh
        ref={stemRef}
        args={[undefined, undefined, KEY_COUNT]}
        geometry={geometries.stem}
        material={materials.stem}
        castShadow
      />

      {/* 67 Per-Key RGB Underglow Diffusers (InstancedMesh, 1 draw call) */}
      <instancedMesh
        ref={diffuserRef}
        args={[undefined, undefined, KEY_COUNT]}
        geometry={geometries.diffuser}
        material={materials.diffuser}
      />

      {/* Stabilizer Housings & Gold Balance Wires (InstancedMesh) */}
      <instancedMesh
        ref={stabHousingRef}
        args={[undefined, undefined, STABILIZED_KEYS.length * 2]}
        geometry={geometries.stabHousing}
        material={materials.stabHousing}
      />
      <instancedMesh
        ref={stabWireRef}
        args={[undefined, undefined, STABILIZED_KEYS.length]}
        geometry={geometries.stabWire}
        material={materials.stabWire}
      />
    </group>
  );
}

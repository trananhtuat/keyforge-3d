import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { HARDWARE_Y, KEY_COUNT, KEYBOARD_KEYS, KeyRole } from '../../data/keyboardLayout';
import { COLORWAYS, useKeyboardStore } from '../../store/useKeyboardStore';
import { keyboardRuntime } from '../../runtime/keyboardRuntime';
import { createSculptedKeycapGeometry } from '../../utils/proceduralGeometries';
import { createKeycapLegendTexture } from '../../utils/proceduralTextures';

// Pre-allocated scratch color for zero-GC backlit RGB glow inside useFrame
const _keyRgbColor = new THREE.Color();

interface KeycapsLayerProps {
  groupRef: React.RefObject<THREE.Group | null>;
  visible: boolean;
}

export function KeycapsLayer({ groupRef, visible }: KeycapsLayerProps) {
  const colorway = useKeyboardStore((s) => s.colorway);
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const activePointerKeyRef = useRef<number>(-1);

  // Memoize and share sculpted keycap geometries by (width, row) pair (~12 total instead of 67)
  const geometryCache = useMemo(() => {
    const cache = new Map<string, THREE.BufferGeometry>();
    for (const key of KEYBOARD_KEYS) {
      const cacheKey = `${key.width}-${key.row}`;
      if (!cache.has(cacheKey)) {
        cache.set(cacheKey, createSculptedKeycapGeometry(key.width, key.row));
      }
    }
    return cache;
  }, []);

  // Build shared PBT side materials and cached per-key legend top materials
  const keycapMaterials = useMemo(() => {
    const palette = COLORWAYS[colorway];

    const roleColors: Record<KeyRole, { bg: string; legend: string }> = {
      alpha: { bg: palette.alphaBg, legend: palette.alphaLegend },
      modifier: { bg: palette.modifierBg, legend: palette.modifierLegend },
      accent: { bg: palette.accentBg, legend: palette.accentLegend },
    };

    const sideMaterials: Record<KeyRole, THREE.MeshStandardMaterial> = {
      alpha: new THREE.MeshStandardMaterial({
        color: roleColors.alpha.bg,
        roughness: 0.62,
        metalness: 0.06,
      }),
      modifier: new THREE.MeshStandardMaterial({
        color: roleColors.modifier.bg,
        roughness: 0.64,
        metalness: 0.06,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: roleColors.accent.bg,
        roughness: 0.5,
        metalness: 0.08,
      }),
    };

    const textures: THREE.CanvasTexture[] = [];
    const topMaterials: THREE.MeshStandardMaterial[] = [];

    const perKeyMaterialSets = KEYBOARD_KEYS.map((key) => {
      const { bg, legend } = roleColors[key.role];
      const tex = createKeycapLegendTexture(key.label, key.subLabel, bg, legend, key.width);
      textures.push(tex);

      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: key.role === 'accent' ? 0.48 : 0.58,
        metalness: 0.05,
      });
      topMaterials.push(topMat);

      const side = sideMaterials[key.role];
      // BoxGeometry material groups: [+x, -x, +y (top legend), -y, +z, -z]
      return [side, side, topMat, side, side, side];
    });

    return { sideMaterials, textures, topMaterials, perKeyMaterialSets };
  }, [colorway]);

  // Safety-net pointerup listener so a mouse-clicked key never gets stuck if released off-mesh
  useEffect(() => {
    const handlePointerUp = () => {
      if (activePointerKeyRef.current !== -1) {
        keyboardRuntime.releaseKey(activePointerKeyRef.current);
        activePointerKeyRef.current = -1;
      }
    };
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      document.body.style.cursor = 'auto';
    };
  }, []);

  // Apply smooth 60fps spring depression and subtle shine-through RGB glow directly (zero React re-renders)
  useFrame(({ clock }) => {
    const dep = keyboardRuntime.depression;
    const meshes = meshRefs.current;
    const topMats = keycapMaterials.topMaterials;
    const { rgbMode } = useKeyboardStore.getState();
    const now = clock.getElapsedTime();

    for (let i = 0; i < KEY_COUNT; i++) {
      const mesh = meshes[i];
      if (mesh) {
        const targetY = HARDWARE_Y.keycapBaseY + dep[i];
        if (mesh.position.y !== targetY) {
          mesh.position.y = targetY;
        }
      }

      const topMat = topMats[i];
      if (topMat) {
        const intensity = keyboardRuntime.computeRgbColor(i, rgbMode, now, _keyRgbColor);
        // Subtle shine-through emissive tint on top face (crispest on active Ripple/Reactive bursts)
        const boost =
          rgbMode === 'wave'
            ? intensity * 0.16
            : Math.max(0, intensity - 0.16) * 0.42;
        topMat.emissive.copy(_keyRgbColor);
        topMat.emissiveIntensity = boost;
      }
    }
  });

  useEffect(() => {
    return () => {
      geometryCache.forEach((geom) => geom.dispose());
    };
  }, [geometryCache]);

  useEffect(() => {
    return () => {
      Object.values(keycapMaterials.sideMaterials).forEach((m) => m.dispose());
      keycapMaterials.topMaterials.forEach((m) => m.dispose());
      keycapMaterials.textures.forEach((t) => t.dispose());
    };
  }, [keycapMaterials]);

  const handleKeyDown = (index: number) => (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (activePointerKeyRef.current !== -1 && activePointerKeyRef.current !== index) {
      keyboardRuntime.releaseKey(activePointerKeyRef.current);
    }
    activePointerKeyRef.current = index;
    keyboardRuntime.pressKey(index);
  };

  const handleKeyUp = (index: number) => (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    keyboardRuntime.releaseKey(index);
    if (activePointerKeyRef.current === index) {
      activePointerKeyRef.current = -1;
    }
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (index: number) => () => {
    if (activePointerKeyRef.current === index) {
      keyboardRuntime.releaseKey(index);
      activePointerKeyRef.current = -1;
    }
    document.body.style.cursor = 'auto';
  };

  return (
    <group ref={groupRef} name="layer-keycaps" visible={visible}>
      {KEYBOARD_KEYS.map((key, index) => {
        const geometry = geometryCache.get(`${key.width}-${key.row}`)!;
        const materialSet = keycapMaterials.perKeyMaterialSets[index];

        return (
          <mesh
            key={key.id}
            ref={(el) => {
              meshRefs.current[index] = el;
            }}
            name={`keycap-${key.id}`}
            geometry={geometry}
            material={materialSet}
            position={[key.x, HARDWARE_Y.keycapBaseY, key.z]}
            castShadow
            receiveShadow
            onPointerDown={handleKeyDown(index)}
            onPointerUp={handleKeyUp(index)}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut(index)}
          />
        );
      })}
    </group>
  );
}

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOARD_TILT_RAD, EXPLODE_OFFSETS } from '../../data/keyboardLayout';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { KEY_INDEX_BY_ID, keyboardRuntime } from '../../runtime/keyboardRuntime';
import { BottomCaseLayer } from './BottomCaseLayer';
import { PcbLayer } from './PcbLayer';
import { SwitchPlateLayer } from './SwitchPlateLayer';
import { SwitchesLayer } from './SwitchesLayer';
import { KeycapsLayer } from './KeycapsLayer';

/**
 * Complete 65% ANSI Mechanical Keyboard 3D Assembly.
 * Composed of 5 independent hardware layer groups stacked along Y
 * and tilted at a 6-degree ergonomic typing angle, centered at the origin.
 */
export function KeyboardAssembly() {
  const layerVisibility = useKeyboardStore((s) => s.layerVisibility);

  const bottomCaseRef = useRef<THREE.Group>(null);
  const pcbRef = useRef<THREE.Group>(null);
  const plateRef = useRef<THREE.Group>(null);
  const switchesRef = useRef<THREE.Group>(null);
  const keycapsRef = useRef<THREE.Group>(null);

  // Trigger a gentle initial welcome ripple from the center key once mounted
  useEffect(() => {
    const id = window.setTimeout(() => {
      const centerIdx = KEY_INDEX_BY_ID.get('KeyG');
      if (centerIdx !== undefined) {
        keyboardRuntime.spawnRippleAtIndex(centerIdx);
      }
    }, 550);
    return () => window.clearTimeout(id);
  }, []);

  // Advance key press physics and smooth scroll-driven explode offsets at 60fps (zero React re-renders)
  useFrame(({ clock }, delta) => {
    keyboardRuntime.step(delta, clock.getElapsedTime());

    const progress = keyboardRuntime.explodeProgress;
    const damp = 1 - Math.exp(-9 * delta);

    if (bottomCaseRef.current) {
      bottomCaseRef.current.position.y = THREE.MathUtils.lerp(
        bottomCaseRef.current.position.y,
        EXPLODE_OFFSETS.bottomCase * progress,
        damp
      );
    }
    if (pcbRef.current) {
      pcbRef.current.position.y = THREE.MathUtils.lerp(
        pcbRef.current.position.y,
        EXPLODE_OFFSETS.pcb * progress,
        damp
      );
    }
    if (plateRef.current) {
      plateRef.current.position.y = THREE.MathUtils.lerp(
        plateRef.current.position.y,
        EXPLODE_OFFSETS.plate * progress,
        damp
      );
    }
    if (switchesRef.current) {
      switchesRef.current.position.y = THREE.MathUtils.lerp(
        switchesRef.current.position.y,
        EXPLODE_OFFSETS.switches * progress,
        damp
      );
    }
    if (keycapsRef.current) {
      keycapsRef.current.position.y = THREE.MathUtils.lerp(
        keycapsRef.current.position.y,
        EXPLODE_OFFSETS.keycaps * progress,
        damp
      );
    }
  });

  return (
    <group
      name="keyboard-65-assembly"
      position={[0, 0.25, 0]}
      rotation={[BOARD_TILT_RAD, 0, 0]}
    >
      {/* Layer 1: CNC Bottom Case, Rubber Feet & Mounting Standoffs */}
      <BottomCaseLayer groupRef={bottomCaseRef} visible={layerVisibility.bottomCase} />

      {/* Layer 2: Acoustic Foam, Hot-Swap FR4 PCB & 67 SMD RGB LEDs */}
      <PcbLayer groupRef={pcbRef} visible={layerVisibility.pcb} />

      {/* Layer 3: Brushed Metal Switch Plate with 67 Cutouts */}
      <SwitchPlateLayer groupRef={plateRef} visible={layerVisibility.plate} />

      {/* Layer 4: 67 Instanced Mechanical Switches, Stems & RGB Underglow */}
      <SwitchesLayer groupRef={switchesRef} visible={layerVisibility.switches} />

      {/* Layer 5: 67 Sculpted ANSI 65% PBT Keycaps with Live Press Physics */}
      <KeycapsLayer groupRef={keycapsRef} visible={layerVisibility.keycaps} />
    </group>
  );
}

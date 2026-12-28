import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { keyboardRuntime } from '../../runtime/keyboardRuntime';

interface CameraRigProps {
  resetSignal: number;
}

// Normalized hero studio viewing directions
const ASSEMBLED_DIR = new THREE.Vector3(0, 0.62, 0.785).normalize();
const EXPLODED_DIR = new THREE.Vector3(0.44, 0.42, 0.795).normalize();

const ASSEMBLED_TARGET = new THREE.Vector3(0, 0.25, 0);
const EXPLODED_TARGET = new THREE.Vector3(0, 2.2, 0);

// Module-level scratch vectors (zero allocations inside useFrame)
const _blendedDir = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _goalPos = new THREE.Vector3();

function computeIdealDistance(aspect: number, fovDeg: number, explodeP: number): number {
  const safeAspect = Math.max(aspect, 0.45);
  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));

  const desiredWidth = THREE.MathUtils.lerp(22.8, 31.2, explodeP);
  const desiredHeight = THREE.MathUtils.lerp(10.6, 16.0, explodeP);

  const distW = desiredWidth / (2 * tanHalfV * safeAspect);
  const distH = desiredHeight / (2 * tanHalfV);
  return Math.max(distW, distH);
}

/**
 * Conflict-free Camera Rig combining damped OrbitControls with scroll-driven
 * GSAP ScrollTrigger Exploded View transitions:
 * - Mouse wheel smoothly scrolls the page to drive Exploded View (enableZoom={false} prevents wheel hijack)
 * - Dragging anywhere on the canvas immediately hands 100% authority to OrbitControls (zero fight/jitter)
 * - Aspect-aware framing keeps the 65% chassis centered on every viewport size
 */
export function CameraRig({ resetSignal }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();

  const hasInitializedRef = useRef(false);
  const isDrivingCameraRef = useRef(false);
  const lastScrollProgressRef = useRef(-1);

  const aspect = size.width / Math.max(size.height, 1);
  const fovDeg = aspect < 0.85 ? 44 : 36;

  // Keep FOV and responsive framing updated cleanly on mount & resize
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (persp.isPerspectiveCamera && Math.abs(persp.fov - fovDeg) > 0.1) {
      persp.fov = fovDeg;
      persp.updateProjectionMatrix();
    }

    const p = keyboardRuntime.explodeProgress;
    const dist = computeIdealDistance(aspect, fovDeg, p);
    _blendedDir.copy(ASSEMBLED_DIR).lerp(EXPLODED_DIR, p).normalize();
    _goalTarget.copy(ASSEMBLED_TARGET).lerp(EXPLODED_TARGET, p);
    _goalPos.copy(_goalTarget).addScaledVector(_blendedDir, dist);

    if (!hasInitializedRef.current) {
      camera.position.copy(_goalPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(_goalTarget);
        controlsRef.current.update();
      }
      hasInitializedRef.current = true;
      lastScrollProgressRef.current = p;
      isDrivingCameraRef.current = false;
    } else {
      isDrivingCameraRef.current = true;
    }
  }, [camera, aspect, fovDeg]);

  // Smoothly return to the canonical framing for the current scroll depth on Reset click
  useEffect(() => {
    if (resetSignal > 0) {
      isDrivingCameraRef.current = true;
    }
  }, [resetSignal]);

  // Respond smoothly to GSAP ScrollTrigger progress changes without fighting manual OrbitControls drags
  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const p = keyboardRuntime.explodeProgress;
    const scrollDelta = Math.abs(p - lastScrollProgressRef.current);

    if (scrollDelta > 0.0004) {
      lastScrollProgressRef.current = p;
      isDrivingCameraRef.current = true;
    }

    if (!isDrivingCameraRef.current) return;

    const dist = computeIdealDistance(aspect, fovDeg, p);
    _blendedDir.copy(ASSEMBLED_DIR).lerp(EXPLODED_DIR, p).normalize();
    _goalTarget.copy(ASSEMBLED_TARGET).lerp(EXPLODED_TARGET, p);
    _goalPos.copy(_goalTarget).addScaledVector(_blendedDir, dist);

    const damp = 1 - Math.exp(-7.5 * delta);
    camera.position.lerp(_goalPos, damp);
    controls.target.lerp(_goalTarget, damp);
    controls.update();

    if (
      camera.position.distanceTo(_goalPos) < 0.035 &&
      controls.target.distanceTo(_goalTarget) < 0.02
    ) {
      camera.position.copy(_goalPos);
      controls.target.copy(_goalTarget);
      controls.update();
      isDrivingCameraRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.05}
      rotateSpeed={0.75}
      enableZoom={false}
      enablePan={false}
      minPolarAngle={Math.PI * 0.08}
      maxPolarAngle={Math.PI * 0.48}
      onStart={() => {
        // Immediately yield full manual control to the user when dragging
        isDrivingCameraRef.current = false;
      }}
    />
  );
}

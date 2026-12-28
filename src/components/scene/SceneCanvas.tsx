import { memo, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { StudioStage } from './StudioStage';
import { CameraRig } from './CameraRig';
import { KeyboardAssembly } from '../keyboard/KeyboardAssembly';

interface SceneCanvasProps {
  resetSignal: number;
  onReady: () => void;
}

export const SceneCanvas = memo(function SceneCanvas({
  resetSignal,
  onReady,
}: SceneCanvasProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows="percentage"
      camera={{ position: [0, 12.5, 16.5], fov: 36, near: 0.1, far: 140 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onCreated={() => {
        onReady();
      }}
    >
      <Suspense fallback={null}>
        <StudioStage />
        <KeyboardAssembly />
        <CameraRig resetSignal={resetSignal} />
      </Suspense>
    </Canvas>
  );
});

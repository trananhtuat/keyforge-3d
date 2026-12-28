import { useEffect, useMemo } from 'react';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Dark studio lighting stage (#07090E) combining:
 * - Procedural studio softbox Environment (Lightformers, zero external HDR fetch)
 * - Soft shadow-casting Key Light
 * - Dual Emerald (#10B981) and Cool Indigo (#6366F1) Rim Lights for sharp CNC highlights
 * - Grounded matte studio floor plane & soft ContactShadows
 */
export function StudioStage() {
  const floorGeom = useMemo(() => new THREE.CircleGeometry(65, 64), []);
  const floorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#080B12',
        roughness: 0.88,
        metalness: 0.12,
      }),
    []
  );

  useEffect(() => {
    return () => {
      floorGeom.dispose();
      floorMat.dispose();
    };
  }, [floorGeom, floorMat]);

  return (
    <>
      <color attach="background" args={['#07090E']} />
      <fog attach="fog" args={['#07090E', 38, 84]} />

      {/* Procedural Studio Reflection Environment */}
      <Environment resolution={256} frames={1}>
        {/* Primary overhead softbox strip */}
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#F1F5F9"
          position={[0, 10, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[18, 4.5, 1]}
        />
        {/* Emerald left edge-catch softbox */}
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#10B981"
          position={[-12, 4.5, -5]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[9, 3.5, 1]}
        />
        {/* Cool Indigo right edge-catch softbox */}
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#6366F1"
          position={[12, 4.5, -5]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[9, 3.5, 1]}
        />
        {/* Subtle front fill bounce for readable keycap legends */}
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#CBD5E1"
          position={[0, 4, 11]}
          rotation={[0, Math.PI, 0]}
          scale={[14, 2.5, 1]}
        />
      </Environment>

      {/* Subtle base ambient fill to preserve rich dark studio contrast */}
      <ambientLight intensity={0.22} color="#94A3B8" />

      {/* Primary Studio Key Light with soft shadows */}
      <directionalLight
        position={[5.5, 12.5, 8.5]}
        intensity={2.35}
        color="#F8FAFC"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={2}
        shadow-camera-far={34}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-radius={4}
      />

      {/* Emerald Rim Light (Back-Left) */}
      <directionalLight
        position={[-11, 5.5, -7.5]}
        intensity={1.9}
        color="#10B981"
      />

      {/* Cool Indigo Rim Light (Back-Right) */}
      <directionalLight
        position={[11, 5.0, -7.5]}
        intensity={2.1}
        color="#6366F1"
      />

      {/* Soft Front-Under Fill so PBT keycap legends remain razor-sharp */}
      <directionalLight
        position={[0, 3.5, 10]}
        intensity={0.45}
        color="#E2E8F0"
      />

      {/* Matte Studio Surface */}
      <mesh
        geometry={floorGeom}
        material={floorMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.43, 0]}
        receiveShadow
      />

      {/* Soft Grounding Contact Shadows directly beneath the keyboard */}
      <ContactShadows
        position={[0, -0.42, 0]}
        opacity={0.72}
        scale={26}
        blur={2.1}
        far={5}
        resolution={512}
        color="#020408"
      />
    </>
  );
}

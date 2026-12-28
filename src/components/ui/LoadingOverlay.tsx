import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';

/**
 * Smooth dark studio loading veil synced with R3F scene readiness.
 */
export function LoadingOverlay({ sceneReady }: { sceneReady: boolean }) {
  const { active, progress } = useProgress();
  const [visible, setVisible] = useState(true);
  const [displayProgress, setDisplayProgress] = useState(0);

  useEffect(() => {
    const target = sceneReady && !active ? 100 : Math.max(progress, 35);
    const id = window.setTimeout(() => {
      setDisplayProgress(Math.round(target));
    }, 40);
    return () => window.clearTimeout(id);
  }, [active, progress, sceneReady]);

  useEffect(() => {
    if (sceneReady && !active && displayProgress >= 100) {
      const id = window.setTimeout(() => setVisible(false), 320);
      return () => window.clearTimeout(id);
    }
  }, [sceneReady, active, displayProgress]);

  if (!visible) return null;

  const faded = sceneReady && !active && displayProgress >= 100;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07090E] transition-opacity duration-500 pointer-events-none ${
        faded ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono-tech text-xs tracking-[0.28em] text-emerald-400 uppercase">
          KeyForge 3D Studio
        </div>
        <div className="h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-indigo-400 transition-all duration-300"
            style={{ width: `${displayProgress}%` }}
          />
        </div>
        <div className="font-mono-tech text-[11px] text-slate-400">
          Initializing 65% CNC Assembly · {displayProgress}%
        </div>
      </div>
    </div>
  );
}

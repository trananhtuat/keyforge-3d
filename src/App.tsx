import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Layers, RotateCcw, ArrowUp } from 'lucide-react';
import { SceneCanvas } from './components/scene/SceneCanvas';
import { LoadingOverlay } from './components/ui/LoadingOverlay';
import { TopTelemetryBar } from './components/ui/TopTelemetryBar';
import { TypingPromptCard } from './components/ui/TypingPromptCard';
import { CustomizationDock } from './components/ui/CustomizationDock';
import { ExplodedLayersPanel } from './components/ui/ExplodedLayersPanel';
import { useKeyboardInput } from './hooks/useKeyboardInput';
import { keyboardRuntime } from './runtime/keyboardRuntime';
import { useKeyboardStore } from './store/useKeyboardStore';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  useKeyboardInput();

  const [sceneReady, setSceneReady] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const scrollTrackRef = useRef<HTMLDivElement>(null);

  const isExplodedView = useKeyboardStore((s) => s.isExplodedView);

  // Connect GSAP ScrollTrigger across the 3 Exploded View scroll sections below the hero
  useEffect(() => {
    const track = scrollTrackRef.current;
    if (!track) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: track,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 0.5,
        onUpdate: (self) => {
          const p = self.progress;
          // Continuous 60fps float update directly on imperative runtime (zero React re-renders)
          keyboardRuntime.explodeProgress = p;

          // Discrete UI milestone updates only when crossing stage boundaries
          const exploded = p > 0.14;
          const stage: 0 | 1 | 2 | 3 = !exploded
            ? 0
            : p < 0.45
              ? 1
              : p < 0.78
                ? 2
                : 3;
          useKeyboardStore.getState().setScrollExplodeState(exploded, stage);
        },
      });
    });

    return () => {
      ctx.revert();
    };
  }, []);

  const handleReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const scrollToExploded = useCallback(() => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: maxScroll, behavior: 'smooth' });
  }, []);

  const scrollToTypingMode = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <main className="relative w-full bg-[#07090E] select-none">
      {/* Pinned Full-Viewport Centered 3D Studio Canvas */}
      <div className="fixed inset-0 z-0">
        <SceneCanvas resetSignal={resetSignal} onReady={handleReady} />
      </div>

      {/* Smooth Studio Loader */}
      <LoadingOverlay sceneReady={sceneReady} />

      {/* Minimal Glassmorphic Top Studio Header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/10 bg-[#0B0F17]/78 px-4 py-2 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#10B981]" />
          <span className="font-mono-tech text-xs font-semibold tracking-[0.22em] text-slate-100">
            KEYFORGE 3D
          </span>
          <span className="hidden h-3 w-px bg-white/10 lg:inline-block" />
          <span className="hidden font-mono-tech text-[11px] text-slate-400 lg:inline-block">
            65% ANSI · 67 KEYS
          </span>
        </div>

        {/* Compact Top Live WPM & Mute Telemetry Bar */}
        <TopTelemetryBar />

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              if (isExplodedView) {
                scrollToTypingMode();
              } else {
                scrollToExploded();
              }
            }}
            className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-md transition-all cursor-pointer ${
              isExplodedView
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                : 'border-white/10 bg-[#0B0F17]/78 text-slate-200 hover:border-white/20 hover:bg-[#111724]/85'
            }`}
          >
            {isExplodedView ? (
              <>
                <ArrowUp className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Back to Typing Mode</span>
              </>
            ) : (
              <>
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Exploded View</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              setResetSignal((n) => n + 1);
            }}
            title="Reset Camera View"
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0B0F17]/78 px-3 py-2 text-xs font-medium text-slate-300 backdrop-blur-md transition-all hover:border-white/20 hover:bg-[#111724]/85 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        </div>
      </header>

      {/* Compact Random Typing Test Passage Card (Hero Typing Mode) */}
      <TypingPromptCard />

      {/* 5-Layer Hardware HUD Callouts & Quick Layer Toggles (Scroll Exploded Mode) */}
      <ExplodedLayersPanel onBackToTyping={scrollToTypingMode} />

      {/* Floating Glassmorphism Customization Dock */}
      <CustomizationDock onScrollToExploded={scrollToExploded} />

      {/* Scrollable Document Flow Driving GSAP ScrollTrigger */}
      <div className="pointer-events-none relative z-10">
        {/* Mode 1: Interactive Studio Hero (100vh) */}
        <section aria-label="Interactive Studio" className="h-screen w-full" />

        {/* Mode 2: 3 Scroll Sections smoothly scrubbing 5-Layer Exploded View (0 -> 1) */}
        <div ref={scrollTrackRef} id="exploded-scroll-track" className="w-full">
          <section aria-label="Exploded Stage 1" className="h-[85vh] w-full" />
          <section aria-label="Exploded Stage 2" className="h-[85vh] w-full" />
          <section aria-label="Exploded Stage 3" className="h-[95vh] w-full" />
        </div>
      </div>
    </main>
  );
}

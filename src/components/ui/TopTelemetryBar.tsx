import { useEffect, useRef, useState } from 'react';
import { Gauge, Volume2, VolumeX, Type } from 'lucide-react';
import { keyboardRuntime } from '../../runtime/keyboardRuntime';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { useTypingTestStore } from '../../store/useTypingTestStore';

/**
 * Isolated compact top telemetry bar displaying live passage WPM, accuracy,
 * recent keystroke chips, typing prompt visibility toggle, and sound mute toggle.
 * Isolated from SceneCanvas so typing never triggers 3D re-renders.
 */
export function TopTelemetryBar() {
  const soundEnabled = useKeyboardStore((s) => s.soundEnabled);
  const toggleSound = useKeyboardStore((s) => s.toggleSound);

  const testWpm = useTypingTestStore((s) => s.wpm);
  const testAccuracy = useTypingTestStore((s) => s.accuracy);
  const testStatus = useTypingTestStore((s) => s.status);
  const promptVisible = useTypingTestStore((s) => s.visible);
  const setPromptVisible = useTypingTestStore((s) => s.setVisible);

  const [recentKeys, setRecentKeys] = useState<string[]>([]);
  const idleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = keyboardRuntime.addKeyPressListener((_keyId, label) => {
      setRecentKeys((prev) => [...prev.slice(-2), label]);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        setRecentKeys([]);
      }, 3000);
    });

    return () => {
      unsubscribe();
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  const isActive = testStatus === 'typing' || testStatus === 'completed';

  return (
    <div
      aria-label="Live Typing Telemetry"
      className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/10 bg-[#0B0F17]/80 px-3.5 py-1.5 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.4)]"
    >
      {/* Live Passage WPM Readout */}
      <div className="flex items-center gap-1.5">
        <Gauge
          className={`h-3.5 w-3.5 transition-colors ${
            isActive ? 'text-emerald-400' : 'text-slate-500'
          }`}
        />
        <span
          className={`font-mono-tech min-w-[2.1ch] text-right text-xs font-semibold tabular-nums transition-colors ${
            isActive ? 'text-emerald-300' : 'text-slate-300'
          }`}
        >
          {testWpm}
        </span>
        <span className="font-mono-tech text-[10px] tracking-[0.14em] text-slate-400 uppercase">
          WPM
        </span>
        {isActive && (
          <span className="font-mono-tech ml-0.5 text-[10px] text-slate-400 tabular-nums">
            · {testAccuracy}%
          </span>
        )}
      </div>

      {/* Compact Recent Keystroke Chips */}
      <span className="hidden h-3.5 w-px bg-white/10 md:inline-block" />
      <div className="hidden min-w-[74px] items-center justify-center gap-1 md:flex">
        {recentKeys.length > 0 ? (
          recentKeys.map((label, idx) => (
            <span
              key={`${label}-${idx}`}
              className={`font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-medium ${
                idx === recentKeys.length - 1
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                  : 'bg-white/5 text-slate-400'
              }`}
            >
              {label}
            </span>
          ))
        ) : (
          <span className="font-mono-tech text-[10px] tracking-[0.16em] text-slate-500 uppercase">
            Ready
          </span>
        )}
      </div>

      {/* Toggle Typing Passage Prompt if Hidden */}
      {!promptVisible && (
        <>
          <span className="h-3.5 w-px bg-white/10" />
          <button
            type="button"
            onClick={() => setPromptVisible(true)}
            title="Show Typing Test Passage"
            className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 font-mono-tech text-[10px] tracking-wider text-slate-300 uppercase transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <Type className="h-3 w-3" />
            <span>Test</span>
          </button>
        </>
      )}

      {/* Sound Mute / Unmute Toggle */}
      <span className="h-3.5 w-px bg-white/10" />
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={soundEnabled}
        title={soundEnabled ? 'Mute Keyboard Sound' : 'Unmute Keyboard Sound'}
        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
          soundEnabled
            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35 hover:bg-emerald-500/25'
            : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
        }`}
      >
        {soundEnabled ? (
          <Volume2 className="h-3.5 w-3.5" />
        ) : (
          <VolumeX className="h-3.5 w-3.5" />
        )}
        <span className="font-mono-tech text-[10px] tracking-wider uppercase">
          {soundEnabled ? 'SFX On' : 'Muted'}
        </span>
      </button>
    </div>
  );
}

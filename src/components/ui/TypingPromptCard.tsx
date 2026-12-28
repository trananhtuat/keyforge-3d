import { useEffect } from 'react';
import { Shuffle, RotateCcw, CheckCircle2, EyeOff } from 'lucide-react';
import { keyboardRuntime } from '../../runtime/keyboardRuntime';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { useTypingTestStore } from '../../store/useTypingTestStore';

/**
 * Compact glassmorphic typing test card positioned cleanly in the upper studio space
 * above the 3D keyboard. Isolated from SceneCanvas so typing never re-renders WebGL.
 */
export function TypingPromptCard() {
  const isExplodedView = useKeyboardStore((s) => s.isExplodedView);

  const passage = useTypingTestStore((s) => s.passage);
  const typed = useTypingTestStore((s) => s.typed);
  const status = useTypingTestStore((s) => s.status);
  const wpm = useTypingTestStore((s) => s.wpm);
  const accuracy = useTypingTestStore((s) => s.accuracy);
  const startedAt = useTypingTestStore((s) => s.startedAt);
  const finishedAt = useTypingTestStore((s) => s.finishedAt);
  const visible = useTypingTestStore((s) => s.visible);
  const restartPassage = useTypingTestStore((s) => s.restartPassage);
  const nextRandomPassage = useTypingTestStore((s) => s.nextRandomPassage);
  const setVisible = useTypingTestStore((s) => s.setVisible);

  // Connect discrete keypresses (physical or 3D click) directly into the typing test store
  useEffect(() => {
    return keyboardRuntime.addKeyPressListener((keyId) => {
      useTypingTestStore.getState().handleKeyCode(keyId);
    });
  }, []);

  // Keep live passage WPM smoothly updated while typing
  useEffect(() => {
    if (status !== 'typing') return;
    const id = window.setInterval(() => {
      useTypingTestStore.getState().tickWpm();
    }, 250);
    return () => window.clearInterval(id);
  }, [status]);

  // Hide unobtrusively when scrolling down into the Exploded View
  if (!visible || isExplodedView) return null;

  const progressPct = Math.min(100, Math.round((typed.length / passage.length) * 100));
  const elapsedSec =
    startedAt && finishedAt ? ((finishedAt - startedAt) / 1000).toFixed(1) : null;

  return (
    <section
      aria-label="Typing Practice Passage"
      className="pointer-events-none fixed inset-x-0 top-[76px] z-20 flex justify-center px-4 sm:top-[82px]"
    >
      <div className="pointer-events-auto w-full max-w-[680px] rounded-2xl border border-white/10 bg-[#0B0F17]/78 px-4 py-3 backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        {/* Compact Card Top Row: Prompt Status + Actions */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === 'completed'
                  ? 'bg-emerald-400 shadow-[0_0_8px_#10B981]'
                  : status === 'typing'
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-slate-500'
              }`}
            />
            <span className="font-mono-tech text-[10px] font-medium tracking-[0.18em] text-slate-400 uppercase">
              {status === 'completed'
                ? 'Passage Complete'
                : status === 'typing'
                  ? `Typing Test · ${progressPct}%`
                  : 'Typing Test · Start typing to measure WPM'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                restartPassage();
              }}
              title="Restart Current Passage (Esc)"
              className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Retry</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                nextRandomPassage();
              }}
              title="Load Random Passage"
              className="flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/20 cursor-pointer"
            >
              <Shuffle className="h-3 w-3" />
              <span>New Text</span>
            </button>

            <button
              type="button"
              onClick={() => setVisible(false)}
              title="Hide Typing Prompt"
              className="flex items-center justify-center rounded-full border border-white/10 bg-white/5 p-1 text-slate-400 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-slate-200 cursor-pointer"
            >
              <EyeOff className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Passage Text Display with Character-Level Feedback & Live Caret */}
        {status === 'completed' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono-tech">
                <span className="text-sm font-semibold text-emerald-300">{wpm} WPM</span>
                <span className="text-xs text-slate-300">{accuracy}% Accuracy</span>
                {elapsedSec && (
                  <span className="text-xs text-slate-400">{elapsedSec}s</span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                nextRandomPassage();
              }}
              className="font-mono-tech rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-medium text-emerald-200 ring-1 ring-emerald-400/40 transition-colors hover:bg-emerald-500/30 cursor-pointer"
            >
              Next Passage (Enter)
            </button>
          </div>
        ) : (
          <p className="font-mono-tech text-[13px] leading-relaxed tracking-[0.01em] sm:text-sm">
            {passage.split('').map((char, idx) => {
              const isTyped = idx < typed.length;
              const isCurrent = idx === typed.length;
              const isCorrect = isTyped && typed[idx] === char;

              let cls = 'text-slate-500';
              if (isTyped) {
                cls = isCorrect
                  ? 'text-slate-100'
                  : 'rounded-[2px] bg-rose-500/25 text-rose-300 underline decoration-rose-400/80';
              } else if (isCurrent) {
                cls =
                  'rounded-[2px] bg-emerald-400/25 text-emerald-200 border-b-2 border-emerald-400';
              }

              return (
                <span key={idx} className={cls}>
                  {char}
                </span>
              );
            })}
          </p>
        )}

        {/* Ultra-slim Progress Bar */}
        <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-indigo-400 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </section>
  );
}

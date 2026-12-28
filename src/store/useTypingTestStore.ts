import { create } from 'zustand';
import { pickRandomPassage } from '../data/typingPassages';

export type TypingStatus = 'idle' | 'typing' | 'completed';

interface TypingTestState {
  passage: string;
  typed: string;
  status: TypingStatus;
  startedAt: number | null;
  finishedAt: number | null;
  totalInputs: number;
  correctInputs: number;
  wpm: number;
  accuracy: number;
  visible: boolean;
  /** Processes a single key event from keyboardRuntime (physical or 3D click) */
  handleKeyCode: (keyId: string) => void;
  /** Refreshes live WPM based on elapsed time while status === 'typing' */
  tickWpm: () => void;
  /** Resets progress on the current passage */
  restartPassage: () => void;
  /** Loads a fresh random passage and resets telemetry */
  nextRandomPassage: () => void;
  setVisible: (visible: boolean) => void;
}

const KEY_ID_TO_CHAR: Record<string, string> = {
  Space: ' ',
  Period: '.',
  Comma: ',',
  Minus: '-',
  Semicolon: ';',
  Quote: "'",
  Slash: '/',
};

function mapKeyIdToChar(keyId: string): string | null {
  if (keyId.startsWith('Key') && keyId.length === 4) {
    return keyId[3].toLowerCase();
  }
  if (keyId.startsWith('Digit') && keyId.length === 6) {
    return keyId[5];
  }
  return KEY_ID_TO_CHAR[keyId] ?? null;
}

function calculateWpm(passage: string, typed: string, startedAt: number | null, now: number): number {
  if (!startedAt || typed.length === 0) return 0;

  let correctChars = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === passage[i]) {
      correctChars++;
    }
  }

  // Use a 1s minimum window early on to prevent unrealistic 400+ WPM spikes on the 2nd key
  const elapsedMs = Math.max(1000, now - startedAt);
  const minutes = elapsedMs / 60_000;
  return Math.min(260, Math.round(correctChars / 5 / minutes));
}

export const useTypingTestStore = create<TypingTestState>((set, get) => ({
  passage: pickRandomPassage(),
  typed: '',
  status: 'idle',
  startedAt: null,
  finishedAt: null,
  totalInputs: 0,
  correctInputs: 0,
  wpm: 0,
  accuracy: 100,
  visible: true,

  handleKeyCode: (keyId: string) => {
    const state = get();
    if (!state.visible) return;

    // Press Enter after finishing to load a brand new random passage immediately
    if (state.status === 'completed') {
      if (keyId === 'Enter') {
        state.nextRandomPassage();
      }
      return;
    }

    if (keyId === 'Escape') {
      state.restartPassage();
      return;
    }

    if (keyId === 'Backspace') {
      if (state.typed.length === 0) return;
      const nextTyped = state.typed.slice(0, -1);
      const now = performance.now();
      set({
        typed: nextTyped,
        wpm: calculateWpm(state.passage, nextTyped, state.startedAt, now),
      });
      return;
    }

    const ch = mapKeyIdToChar(keyId);
    if (!ch) return;

    const now = performance.now();
    const startedAt = state.startedAt ?? now;
    const expected = state.passage[state.typed.length];
    const isCorrect = ch === expected;

    const nextTyped = state.typed + ch;
    const totalInputs = state.totalInputs + 1;
    const correctInputs = state.correctInputs + (isCorrect ? 1 : 0);
    const accuracy = Math.round((correctInputs / totalInputs) * 100);
    const finished = nextTyped.length >= state.passage.length;
    const wpm = calculateWpm(state.passage, nextTyped, startedAt, now);

    set({
      typed: nextTyped,
      startedAt,
      finishedAt: finished ? now : null,
      status: finished ? 'completed' : 'typing',
      totalInputs,
      correctInputs,
      accuracy,
      wpm,
    });
  },

  tickWpm: () => {
    const state = get();
    if (state.status !== 'typing' || !state.startedAt) return;
    const nextWpm = calculateWpm(state.passage, state.typed, state.startedAt, performance.now());
    if (nextWpm !== state.wpm) {
      set({ wpm: nextWpm });
    }
  },

  restartPassage: () =>
    set({
      typed: '',
      status: 'idle',
      startedAt: null,
      finishedAt: null,
      totalInputs: 0,
      correctInputs: 0,
      wpm: 0,
      accuracy: 100,
    }),

  nextRandomPassage: () =>
    set((state) => ({
      passage: pickRandomPassage(state.passage),
      typed: '',
      status: 'idle',
      startedAt: null,
      finishedAt: null,
      totalInputs: 0,
      correctInputs: 0,
      wpm: 0,
      accuracy: 100,
    })),

  setVisible: (visible) => set({ visible }),
}));

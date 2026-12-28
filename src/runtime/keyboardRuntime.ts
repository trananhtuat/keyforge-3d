import * as THREE from 'three';
import { KEY_COUNT, KEYBOARD_KEYS, TOTAL_WIDTH_U } from '../data/keyboardLayout';
import { type RgbModeId, useKeyboardStore } from '../store/useKeyboardStore';
import { mechanicalSoundEngine } from '../audio/mechanicalSoundEngine';

/** Vertical travel distance in board units when a key is fully depressed */
export const KEY_TRAVEL_DEPTH = -0.18;

const MAX_RIPPLES = 16;
const RIPPLE_SPEED = 14.5; // units per second
const RIPPLE_DURATION = 1.45; // seconds
const RIPPLE_BAND_SIGMA_SQ = 0.85 * 0.85;

/** O(1) lookup from KeyboardEvent.code (or key id) to index in KEYBOARD_KEYS */
export const KEY_INDEX_BY_ID = new Map<string, number>();
KEYBOARD_KEYS.forEach((key, idx) => {
  KEY_INDEX_BY_ID.set(key.id, idx);
});

// Friendly aliases for alternate physical keys on full-size/laptop keyboards
const CODE_ALIASES: Record<string, string> = {
  NumpadEnter: 'Enter',
  MetaRight: 'Fn',
  ContextMenu: 'Fn',
  ControlRight: 'Fn',
  Home: 'Delete',
};

export function resolveKeyIndexFromCode(code: string): number {
  const direct = KEY_INDEX_BY_ID.get(code);
  if (direct !== undefined) return direct;
  const alias = CODE_ALIASES[code];
  if (alias) {
    const mapped = KEY_INDEX_BY_ID.get(alias);
    if (mapped !== undefined) return mapped;
  }
  return -1;
}

/**
 * Imperative, zero-allocation 60fps runtime state shared across
 * KeyboardAssembly, KeycapsLayer, SwitchesLayer, and PcbLayer.
 * Never triggers React re-renders inside useFrame.
 */
class KeyboardRuntime {
  /** 1 while key is physically held or clicked, 0 when released */
  readonly pressed = new Uint8Array(KEY_COUNT);
  /** Smoothed vertical Y displacement per key in [-0.18, 0] */
  readonly depression = new Float32Array(KEY_COUNT);
  /** Per-key reactive glow intensity in [0, 1] */
  readonly glow = new Float32Array(KEY_COUNT);

  /** Fixed-size circular buffer for simultaneous expanding circular RGB ripples */
  readonly rippleX = new Float32Array(MAX_RIPPLES);
  readonly rippleZ = new Float32Array(MAX_RIPPLES);
  readonly rippleStart = new Float32Array(MAX_RIPPLES).fill(-999);
  readonly rippleHue = new Float32Array(MAX_RIPPLES);
  private rippleCursor = 0;

  /** Monotonic runtime clock synced from R3F useFrame elapsed time */
  elapsedTime = 0;

  /**
   * Continuous scroll-driven Exploded View progress in [0, 1].
   * Read directly inside useFrame by KeyboardAssembly & CameraRig so scrolling
   * runs at 60fps with zero per-frame React re-renders.
   */
  explodeProgress = 0;

  /** Optional lightweight HUD callbacks (fired only on discrete key press, never in useFrame) */
  private keyPressListeners = new Set<(keyId: string, label: string) => void>();

  addKeyPressListener(cb: (keyId: string, label: string) => void): () => void {
    this.keyPressListeners.add(cb);
    return () => {
      this.keyPressListeners.delete(cb);
    };
  }

  pressKey(index: number): void {
    if (index < 0 || index >= KEY_COUNT) return;
    const alreadyHeld = this.pressed[index] === 1;
    this.pressed[index] = 1;
    this.glow[index] = 1.0;

    if (!alreadyHeld) {
      const key = KEYBOARD_KEYS[index];
      this.spawnRippleAtIndex(index);

      const { soundEnabled, switchType } = useKeyboardStore.getState();
      if (soundEnabled) {
        mechanicalSoundEngine.playKeyDown(switchType, key);
      }

      const displayLabel = key.label || 'SPACE';
      this.keyPressListeners.forEach((cb) => cb(key.id, displayLabel));
    }
  }

  releaseKey(index: number): void {
    if (index < 0 || index >= KEY_COUNT) return;
    const wasHeld = this.pressed[index] === 1;
    this.pressed[index] = 0;

    if (wasHeld) {
      const { soundEnabled, switchType } = useKeyboardStore.getState();
      if (soundEnabled) {
        mechanicalSoundEngine.playKeyUp(switchType, KEYBOARD_KEYS[index]);
      }
    }
  }

  releaseAll(): void {
    this.pressed.fill(0);
  }

  spawnRippleAtIndex(index: number): void {
    if (index < 0 || index >= KEY_COUNT) return;
    const key = KEYBOARD_KEYS[index];
    const slot = this.rippleCursor;
    this.rippleCursor = (this.rippleCursor + 1) % MAX_RIPPLES;

    this.rippleX[slot] = key.x;
    this.rippleZ[slot] = key.z;
    this.rippleStart[slot] = this.elapsedTime;
    // Rotate subtle neon emerald -> cyan -> indigo hues across consecutive ripples
    this.rippleHue[slot] = (0.44 + slot * 0.09) % 1;
  }

  /**
   * Advances spring-like keycap/stem depression and reactive glow decay in a single pass.
   * Called once per frame from KeyboardAssembly.
   */
  step(delta: number, elapsed: number): void {
    this.elapsedTime = elapsed;
    const dt = Math.min(delta, 0.05);

    // Snappy press actuation (~38/s) and crisp spring rebound (~22/s)
    const downAlpha = 1 - Math.exp(-38 * dt);
    const upAlpha = 1 - Math.exp(-22 * dt);
    const glowDecay = Math.exp(-2.8 * dt);

    for (let i = 0; i < KEY_COUNT; i++) {
      const isDown = this.pressed[i] === 1;
      const targetY = isDown ? KEY_TRAVEL_DEPTH : 0;
      const curY = this.depression[i];

      if (curY !== targetY) {
        const alpha = isDown ? downAlpha : upAlpha;
        let nextY = curY + (targetY - curY) * alpha;
        if (!isDown && Math.abs(nextY) < 0.0005) {
          nextY = 0;
        } else if (isDown && Math.abs(nextY - KEY_TRAVEL_DEPTH) < 0.0005) {
          nextY = KEY_TRAVEL_DEPTH;
        }
        this.depression[i] = nextY;
      }

      if (isDown) {
        this.glow[i] = 1.0;
      } else if (this.glow[i] > 0.001) {
        this.glow[i] *= glowDecay;
      } else {
        this.glow[i] = 0;
      }
    }
  }

  /**
   * Computes per-key RGB color into `outColor` with zero heap allocations.
   * Supports 'ripple', 'wave', and 'reactive' modes at 60fps.
   */
  computeRgbColor(
    index: number,
    mode: RgbModeId,
    now: number,
    outColor: THREE.Color
  ): number {
    const key = KEYBOARD_KEYS[index];
    const glow = this.glow[index];

    if (mode === 'wave') {
      // Smooth continuous horizontal rainbow spectrum flowing left-to-right
      const normX = (key.x + TOTAL_WIDTH_U * 0.5) / TOTAL_WIDTH_U;
      const hue = (((normX - now * 0.28 + key.z * 0.025) % 1) + 1) % 1;
      outColor.setHSL(hue, 0.92, 0.52);
      // Pressing a key creates a crisp bright specular flash on top of the rainbow
      if (glow > 0.01) {
        outColor.lerp(_flashWhite, glow * 0.65);
      }
      return 0.72 + glow * 0.65;
    }

    if (mode === 'reactive') {
      // Dark obsidian idle state; pressed key bursts emerald-cyan and smoothly cools to indigo
      if (glow > 0.005) {
        const eased = glow * glow;
        outColor.copy(_reactiveTail).lerp(_reactivePeak, glow);
        if (glow > 0.7) {
          outColor.lerp(_flashWhite, (glow - 0.7) * 1.4);
        }
        return 0.1 + eased * 1.35;
      }
      outColor.copy(_idleDim);
      return 0.08;
    }

    // Default: 'ripple' — circular Euclidean neon waves radiating outward from pressed keys
    let energy = 0;
    let accumR = 0;
    let accumG = 0;
    let accumB = 0;

    for (let s = 0; s < MAX_RIPPLES; s++) {
      const age = now - this.rippleStart[s];
      if (age < 0 || age > RIPPLE_DURATION) continue;

      const dx = key.x - this.rippleX[s];
      const dz = key.z - this.rippleZ[s];
      const dist = Math.hypot(dx, dz);
      const radius = age * RIPPLE_SPEED;
      const diff = dist - radius;
      const ring = Math.exp(-(diff * diff) / (2 * RIPPLE_BAND_SIGMA_SQ));
      const fade = 1 - age / RIPPLE_DURATION;
      const contribution = ring * fade * fade;

      if (contribution > 0.01) {
        // Color shifts smoothly from emerald (#10B981) -> cyan -> indigo (#6366F1) along expanding ring
        const progress = Math.min(1, radius / 14);
        _scratchWave.copy(_rippleInner).lerp(_rippleOuter, progress);
        accumR += _scratchWave.r * contribution;
        accumG += _scratchWave.g * contribution;
        accumB += _scratchWave.b * contribution;
        energy += contribution;
      }
    }

    // Subtle dark emerald-indigo studio base glow when idle
    const normX = (key.x + TOTAL_WIDTH_U * 0.5) / TOTAL_WIDTH_U;
    const basePulse = 0.5 + 0.5 * Math.sin(normX * Math.PI * 2 - now * 0.9);
    outColor.copy(_rippleBaseA).lerp(_rippleBaseB, basePulse);

    if (energy > 0.005) {
      const clamped = Math.min(1.5, energy);
      outColor.r = Math.min(2.2, outColor.r + accumR * 1.45);
      outColor.g = Math.min(2.2, outColor.g + accumG * 1.45);
      outColor.b = Math.min(2.2, outColor.b + accumB * 1.45);
      if (glow > 0.01) {
        outColor.lerp(_flashWhite, glow * 0.45);
      }
      return 0.18 + Math.min(1.3, clamped + glow * 0.6);
    }

    if (glow > 0.01) {
      outColor.lerp(_rippleInner, glow);
      outColor.lerp(_flashWhite, glow * 0.35);
      return 0.18 + glow * 1.1;
    }

    return 0.16;
  }
}

// Pre-allocated static scratch colors (zero GC inside 60fps loop)
const _flashWhite = new THREE.Color('#F0FDF4');
const _idleDim = new THREE.Color('#0E1726');
const _reactivePeak = new THREE.Color('#34D399');
const _reactiveTail = new THREE.Color('#6366F1');
const _rippleInner = new THREE.Color('#10B981');
const _rippleOuter = new THREE.Color('#6366F1');
const _rippleBaseA = new THREE.Color('#0A2E25');
const _rippleBaseB = new THREE.Color('#1B1D42');
const _scratchWave = new THREE.Color();

export const keyboardRuntime = new KeyboardRuntime();

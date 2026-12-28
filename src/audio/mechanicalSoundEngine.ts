import type { SwitchTypeId } from '../store/useKeyboardStore';

interface KeyAudioMeta {
  id: string;
  width: number;
  stabilizer?: boolean;
}

const LARGE_KEY_IDS = new Set([
  'Space',
  'Enter',
  'Backspace',
  'ShiftLeft',
  'ShiftRight',
]);

/**
 * 100% Procedural Web Audio API Mechanical Keyboard Synthesizer.
 * - Zero external audio files (no MP3/WAV fetches)
 * - Lazy AudioContext creation & safe resume strictly on user interaction
 * - Reuses a single shared noise buffer & master dynamics compressor for zero-lag typing
 * - Models physical bottom-out impact transient, case cavity resonance, click-jacket snap,
 *   subtle upstroke top-out tap, ±4% organic pitch jitter, and -15% deeper pitch for large keys.
 */
class MechanicalSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  /**
   * Lazily initializes or resumes AudioContext strictly within a user gesture.
   */
  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();

      // Master compressor prevents distortion during rapid typing or multi-key chords
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.002, ctx.currentTime);
      compressor.release.setValueAtTime(0.08, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.85, ctx.currentTime);

      master.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.noiseBuffer = this.buildNoiseBuffer(ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  /**
   * Pre-generates a short reusable white/pink-tinted noise buffer once on startup.
   */
  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Slight low-frequency tilt for natural plastic/foam acoustic density
      last = (last + 0.32 * white) / 1.32;
      data[i] = Math.max(-1, Math.min(1, white * 0.65 + last * 0.75));
    }
    return buffer;
  }

  /**
   * Computes organic pitch multiplier:
   * - ±4% natural human variation per stroke
   * - 15% deeper for large/stabilized keys (Space, Enter, Backspace, Shift)
   */
  private computePitchScale(key: KeyAudioMeta): { pitch: number; isLarge: boolean; isSpace: boolean } {
    const jitter = 0.96 + Math.random() * 0.08; // ±4%
    const isSpace = key.id === 'Space' || key.width >= 6;
    const isLarge = isSpace || Boolean(key.stabilizer) || LARGE_KEY_IDS.has(key.id) || key.width >= 1.75;

    const sizeFactor = isSpace ? 0.81 : isLarge ? 0.85 : 1.0;
    return { pitch: jitter * sizeFactor, isLarge, isSpace };
  }

  /**
   * Triggers a realistic mechanical key downstroke sound for the selected switch profile.
   */
  playKeyDown(profile: SwitchTypeId, key: KeyAudioMeta): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const { pitch, isLarge, isSpace } = this.computePitchScale(key);
    const bodyBoost = isSpace ? 1.28 : isLarge ? 1.15 : 1.0;

    if (profile === 'thocky') {
      this.synthThockyDown(ctx, this.masterGain, now, pitch, bodyBoost);
    } else if (profile === 'creamy') {
      this.synthCreamyDown(ctx, this.masterGain, now, pitch, bodyBoost);
    } else {
      this.synthClickyDown(ctx, this.masterGain, now, pitch, bodyBoost);
    }
  }

  /**
   * Triggers a subtle, damped plastic top-out release sound on key-up.
   */
  playKeyUp(profile: SwitchTypeId, key: KeyAudioMeta): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const { pitch } = this.computePitchScale(key);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = profile === 'thocky' ? 980 : profile === 'creamy' ? 1550 : 2400;
    filter.frequency.setValueAtTime(baseFreq * pitch, now);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    const peak = profile === 'clicky' ? 0.13 : 0.095;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now);
    src.stop(now + 0.022);
  }

  /**
   * THOCKY: Deep, bass-rich, foam-damped linear bottom-out (low-pass transient + deep sub-cavity punch).
   */
  private synthThockyDown(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    pitch: number,
    bodyBoost: number
  ): void {
    // 1. Low-pass filtered muted impact noise
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer!;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(760 * pitch, now);
    lp.frequency.exponentialRampToValueAtTime(240 * pitch, now + 0.042);
    lp.Q.setValueAtTime(1.9, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.46 * bodyBoost, now + 0.0025);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    noise.connect(lp);
    lp.connect(noiseGain);
    noiseGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.05);

    // 2. Deep woody/PBT cavity bass thump
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(215 * pitch, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(62 * pitch, now + 0.052);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.55 * bodyBoost, now + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(dest);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.068);

    // 3. Soft low-mid tactile knock
    const knockOsc = ctx.createOscillator();
    knockOsc.type = 'sine';
    knockOsc.frequency.setValueAtTime(360 * pitch, now);
    knockOsc.frequency.exponentialRampToValueAtTime(135 * pitch, now + 0.022);

    const knockGain = ctx.createGain();
    knockGain.gain.setValueAtTime(0.0001, now);
    knockGain.gain.linearRampToValueAtTime(0.22 * bodyBoost, now + 0.0018);
    knockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    knockOsc.connect(knockGain);
    knockGain.connect(dest);
    knockOsc.start(now);
    knockOsc.stop(now + 0.03);
  }

  /**
   * CREAMY: Smooth, rounded, marbly PE-foam pop (mid-range band-pass + smooth harmonic body).
   */
  private synthCreamyDown(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    pitch: number,
    bodyBoost: number
  ): void {
    // 1. Mid-band marbly foam transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer!;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1380 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(720 * pitch, now + 0.032);
    bp.Q.setValueAtTime(2.1, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.42 * bodyBoost, now + 0.002);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    noise.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.042);

    // 2. Rounded creamy pop resonance
    const popOsc = ctx.createOscillator();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(340 * pitch, now);
    popOsc.frequency.exponentialRampToValueAtTime(118 * pitch, now + 0.04);

    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.0001, now);
    popGain.gain.linearRampToValueAtTime(0.46 * bodyBoost, now + 0.0022);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);

    popOsc.connect(popGain);
    popGain.connect(dest);
    popOsc.start(now);
    popOsc.stop(now + 0.052);

    // 3. Subtle glassy upper-mid marble overtone
    const marbleOsc = ctx.createOscillator();
    marbleOsc.type = 'triangle';
    marbleOsc.frequency.setValueAtTime(760 * pitch, now);
    marbleOsc.frequency.exponentialRampToValueAtTime(390 * pitch, now + 0.018);

    const marbleGain = ctx.createGain();
    marbleGain.gain.setValueAtTime(0.0001, now);
    marbleGain.gain.linearRampToValueAtTime(0.18 * bodyBoost, now + 0.0015);
    marbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    marbleOsc.connect(marbleGain);
    marbleGain.connect(dest);
    marbleOsc.start(now);
    marbleOsc.stop(now + 0.026);
  }

  /**
   * CLICKY: Crisp high-frequency tactile click-jacket snap followed by a bright bottom-out clack.
   */
  private synthClickyDown(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    pitch: number,
    bodyBoost: number
  ): void {
    // 1. Crisp high-frequency click-jacket snap (actuation point)
    const snapNoise = ctx.createBufferSource();
    snapNoise.buffer = this.noiseBuffer!;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(4300 * pitch, now);
    hp.Q.setValueAtTime(2.6, now);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0001, now);
    snapGain.gain.linearRampToValueAtTime(0.54, now + 0.001);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.011);

    snapNoise.connect(hp);
    hp.connect(snapGain);
    snapGain.connect(dest);
    snapNoise.start(now);
    snapNoise.stop(now + 0.014);

    // Metallic click-bar ping
    const pingOsc = ctx.createOscillator();
    pingOsc.type = 'square';
    pingOsc.frequency.setValueAtTime(3100 * pitch, now);
    pingOsc.frequency.exponentialRampToValueAtTime(1650 * pitch, now + 0.008);

    const pingFilter = ctx.createBiquadFilter();
    pingFilter.type = 'highpass';
    pingFilter.frequency.setValueAtTime(2200 * pitch, now);

    const pingGain = ctx.createGain();
    pingGain.gain.setValueAtTime(0.0001, now);
    pingGain.gain.linearRampToValueAtTime(0.14, now + 0.0008);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.009);

    pingOsc.connect(pingFilter);
    pingFilter.connect(pingGain);
    pingGain.connect(dest);
    pingOsc.start(now);
    pingOsc.stop(now + 0.012);

    // 2. Slightly delayed (~6ms) crisp bottom-out housing clack
    const clackStart = now + 0.006;
    const clackNoise = ctx.createBufferSource();
    clackNoise.buffer = this.noiseBuffer!;

    const clackBp = ctx.createBiquadFilter();
    clackBp.type = 'bandpass';
    clackBp.frequency.setValueAtTime(1900 * pitch, clackStart);
    clackBp.Q.setValueAtTime(1.5, clackStart);

    const clackGain = ctx.createGain();
    clackGain.gain.setValueAtTime(0.0001, clackStart);
    clackGain.gain.linearRampToValueAtTime(0.32 * bodyBoost, clackStart + 0.0015);
    clackGain.gain.exponentialRampToValueAtTime(0.0001, clackStart + 0.025);

    clackNoise.connect(clackBp);
    clackBp.connect(clackGain);
    clackGain.connect(dest);
    clackNoise.start(clackStart);
    clackNoise.stop(clackStart + 0.03);

    // Light housing body resonance
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(280 * pitch, clackStart);
    bodyOsc.frequency.exponentialRampToValueAtTime(105 * pitch, clackStart + 0.028);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, clackStart);
    bodyGain.gain.linearRampToValueAtTime(0.28 * bodyBoost, clackStart + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, clackStart + 0.032);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(dest);
    bodyOsc.start(clackStart);
    bodyOsc.stop(clackStart + 0.036);
  }
}

export const mechanicalSoundEngine = new MechanicalSoundEngine();

// Procedural Web Audio FM brass-bell chime rising on pentatonic chain, with safe mute & no-op fallback.

const PENTATONIC_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function createBellAudioEngine() {
  return {
    ctx: null,
    muted: false,
    unlocked: false,
    unlock() {
      if (this.muted) return;
      const ctx = ensureAudioContext(this);
      if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      this.unlocked = Boolean(ctx);
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
  };
}

export function playBellChainChime(engine, chain = 1, isPointBlank = false) {
  if (!engine || engine.muted) return;
  const ctx = ensureAudioContext(engine);
  if (!ctx) return;

  const index = Math.max(0, Math.min(PENTATONIC_FREQS.length - 1, Math.floor(chain) - 1));
  const carrierFreq = PENTATONIC_FREQS[index] * (isPointBlank ? 1.125 : 1.0);
  const now = ctx.currentTime;

  triggerFmTone(ctx, now, carrierFreq, carrierFreq * 2.41, isPointBlank ? 0.16 : 0.11, 0.34);
}

export function playSnapCleaveSfx(engine, overdrive = false) {
  if (!engine || engine.muted) return;
  const ctx = ensureAudioContext(engine);
  if (!ctx) return;

  const now = ctx.currentTime;
  const baseFreq = overdrive ? 392 : 293.66;
  triggerFmTone(ctx, now, baseFreq, baseFreq * 1.5, 0.12, 0.22);
}

export function playGrazePing(engine, chain = 1) {
  if (!engine || engine.muted) return;
  const ctx = ensureAudioContext(engine);
  if (!ctx) return;

  const now = ctx.currentTime;
  const freq = 880 + Math.min(8, chain) * 65;
  triggerFmTone(ctx, now, freq, freq * 1.25, 0.06, 0.12);
}

export function playFatalClang(engine) {
  if (!engine || engine.muted) return;
  const ctx = ensureAudioContext(engine);
  if (!ctx) return;

  const now = ctx.currentTime;
  triggerFmTone(ctx, now, 146.83, 211.0, 0.2, 0.65);
  triggerFmTone(ctx, now + 0.04, 110.0, 165.0, 0.18, 0.72);
}

function ensureAudioContext(engine) {
  if (engine.ctx) return engine.ctx;
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    engine.ctx = new AudioCtx();
    return engine.ctx;
  } catch {
    return null;
  }
}

function triggerFmTone(ctx, startTime, carrierFreq, modFreq, peakGain, duration) {
  try {
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const outGain = ctx.createGain();

    carrier.type = 'triangle';
    carrier.frequency.setValueAtTime(carrierFreq, startTime);

    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(modFreq, startTime);
    modGain.gain.setValueAtTime(carrierFreq * 0.85, startTime);
    modGain.gain.exponentialRampToValueAtTime(1.0, startTime + duration);

    outGain.gain.setValueAtTime(0.0001, startTime);
    outGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    outGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(outGain);
    outGain.connect(ctx.destination);

    carrier.start(startTime);
    modulator.start(startTime);
    carrier.stop(startTime + duration + 0.02);
    modulator.stop(startTime + duration + 0.02);
  } catch {
    // Ignore audio scheduling errors in restricted environments.
  }
}

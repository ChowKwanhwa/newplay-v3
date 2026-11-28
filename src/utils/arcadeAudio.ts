// Pure Web Audio API tactile arcade sound synthesizer (zero external audio files)

class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem('np_arcade_muted') === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('np_arcade_muted', this.muted ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
    }
    if (!this.muted) this.playClick();
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(520, 0.06, 'triangle', 0.05, 760);
  }

  playCardFlip() {
    this.tone(360, 0.08, 'triangle', 0.055, 620);
  }

  playMatch(combo = 1) {
    const base = 440 + Math.min(combo, 6) * 55;
    this.tone(base, 0.12, 'triangle', 0.075);
    this.tone(base * 1.25, 0.15, 'sine', 0.075, undefined, 0.06);
    this.tone(base * 1.5, 0.2, 'sine', 0.07, undefined, 0.12);
  }

  playMerge(tileValue: number) {
    const step = Math.min(11, Math.max(1, Math.round(Math.log2(tileValue))));
    const base = 240 * Math.pow(1.09, step);
    this.tone(base, 0.11, 'triangle', 0.07, base * 1.18);
    if (tileValue >= 128) {
      this.tone(base * 1.5, 0.18, 'sine', 0.065, base * 1.65, 0.05);
    }
  }

  playJumpLaunch(power: number) {
    const start = 220 + power * 2.2;
    this.tone(start, 0.18, 'sine', 0.08, start * 1.9);
  }

  playLand(perfect: boolean, combo = 1) {
    if (perfect) {
      const f = 540 + Math.min(combo, 6) * 65;
      this.tone(f, 0.14, 'triangle', 0.085);
      this.tone(f * 1.5, 0.22, 'sine', 0.08, undefined, 0.055);
    } else {
      this.tone(320, 0.1, 'triangle', 0.06, 440);
    }
  }

  playCoin() {
    this.tone(880, 0.08, 'sine', 0.055);
    this.tone(1320, 0.13, 'sine', 0.055, undefined, 0.055);
  }

  playLaser() {
    this.tone(980, 0.11, 'sawtooth', 0.04, 240);
  }

  playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.22, 'triangle', 0.075, undefined, idx * 0.08);
    });
  }

  playFail() {
    this.tone(300, 0.16, 'sawtooth', 0.06, 170);
    this.tone(180, 0.24, 'sawtooth', 0.055, 95, 0.12);
  }
}

export const arcadeAudio = new ArcadeAudioEngine();

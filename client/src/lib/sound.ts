const MUTE_KEY = 'cricket_auction_muted';

class AuctionSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    this.muted = localStorage.getItem(MUTE_KEY) === 'true';
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    localStorage.setItem(MUTE_KEY, String(mute));
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainValue = 0.14,
    delay = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playBid(): void {
    this.playTone(587.33, 0.11, 'triangle', 0.14, 0);
    this.playTone(880, 0.16, 'triangle', 0.14, 0.06);
  }

  public playTick(urgent = false): void {
    this.playTone(urgent ? 1046.5 : 740, 0.07, 'sine', urgent ? 0.12 : 0.06, 0);
  }

  public playSold(): void {
    // Celebratory gavel + major chord fanfare
    this.playTone(196, 0.14, 'square', 0.1, 0);
    this.playTone(523.25, 0.18, 'triangle', 0.16, 0.08);
    this.playTone(659.25, 0.2, 'triangle', 0.16, 0.16);
    this.playTone(783.99, 0.25, 'triangle', 0.18, 0.24);
    this.playTone(1046.5, 0.45, 'triangle', 0.18, 0.34);
  }

  public playUnsold(): void {
    this.playTone(349.23, 0.18, 'sawtooth', 0.08, 0);
    this.playTone(261.63, 0.32, 'sawtooth', 0.08, 0.16);
  }
}

export const soundEngine = new AuctionSoundEngine();

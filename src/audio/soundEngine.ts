class PartySoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playJoin() {
    this.tone(440, 0.14, 'triangle', 0.09, 0);
    this.tone(587.33, 0.18, 'triangle', 0.09, 0.07);
  }

  playCardFlip() {
    this.tone(330, 0.09, 'sine', 0.08, 0, 520);
  }

  playClueSubmit() {
    this.tone(523.25, 0.14, 'triangle', 0.09, 0);
    this.tone(659.25, 0.18, 'sine', 0.08, 0.06);
  }

  playTurnChime() {
    this.tone(783.99, 0.18, 'sine', 0.09, 0);
    this.tone(1046.5, 0.24, 'sine', 0.08, 0.09);
  }

  playVoteCast() {
    this.tone(493.88, 0.12, 'triangle', 0.08, 0, 392);
  }

  playImposterUnlock() {
    this.tone(220, 0.35, 'sawtooth', 0.07, 0, 146.83);
    this.tone(440, 0.28, 'triangle', 0.11, 0.14);
    this.tone(622.25, 0.45, 'triangle', 0.11, 0.28);
  }

  playGroupWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.32, 'triangle', 0.1, idx * 0.08);
    });
  }
}

export const partySound = new PartySoundEngine();

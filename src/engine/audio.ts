/**
 * Zero-asset procedural Web Audio synthesizer for OrbPop 3D.
 * Produces warm marimba pops, gentle clicks, rising completion chimes, and win chords.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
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
    volume: number = 0.14,
    delay: number = 0,
    slideToFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /** Soft marimba lift click when selecting an orb. */
  playSelect(): void {
    this.playTone(520, 0.1, 'triangle', 0.13, 0, 680);
    this.playTone(1040, 0.06, 'sine', 0.04, 0.01);
  }

  /** Gentle downward blip when deselecting an orb. */
  playDeselect(): void {
    this.playTone(460, 0.09, 'sine', 0.1, 0, 320);
  }

  /** Tactile jelly bubble-pop when an orb lands inside a pod. */
  playPopLand(stackSize: number): void {
    // Pitch rises gently with stack height (1..4)
    const pentatonic = [392, 440, 523.25, 587.33];
    const baseFreq = pentatonic[Math.min(3, Math.max(0, stackSize - 1))];
    this.playTone(baseFreq * 0.8, 0.12, 'sine', 0.16, 0, baseFreq * 1.15);
    this.playTone(baseFreq * 2, 0.08, 'triangle', 0.05, 0.01);
  }

  /** Invalid move gentle wobble tone. */
  playInvalid(): void {
    this.playTone(220, 0.11, 'triangle', 0.08, 0, 175);
  }

  /** Rising sparkle chime when a pod is completed (comboIndex = 0, 1, 2...). */
  playPodComplete(comboIndex: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    const root = scale[comboIndex % scale.length];
    this.playTone(root, 0.22, 'triangle', 0.14, 0);
    this.playTone(root * 1.25, 0.24, 'sine', 0.13, 0.07);
    this.playTone(root * 1.5, 0.34, 'sine', 0.15, 0.14);
  }

  /** Bright celebratory major-9th arpeggio on level victory. */
  playLevelWin(): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.42, idx % 2 === 0 ? 'triangle' : 'sine', 0.13, idx * 0.065);
    });
  }

  /** Crisp UI button tap. */
  playUiTap(): void {
    this.playTone(620, 0.06, 'sine', 0.08, 0, 740);
  }
}

export const soundEngine = new SoundEngine();

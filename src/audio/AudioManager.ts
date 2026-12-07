export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 0.55;
  private sfxVolume = 0.75;

  private musicTimer: number | null = null;
  private stepIndex = 0;
  private musicMode: 'menu' | 'game' | 'off' = 'off';
  private baseFreq = 220;
  private coinPitchStep = 0;
  private lastCoinTime = 0;

  public configure(settings: {
    musicEnabled: boolean;
    sfxEnabled: boolean;
    musicVolume: number;
    sfxVolume: number;
  }): void {
    this.musicEnabled = settings.musicEnabled;
    this.sfxEnabled = settings.sfxEnabled;
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;

    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.musicEnabled ? this.musicVolume * 0.35 : 0,
        this.ctx.currentTime,
        0.04,
      );
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.sfxEnabled ? this.sfxVolume * 0.65 : 0,
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.35 : 0;
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume * 0.65 : 0;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setDistrictBaseFreq(freq: number): void {
    this.baseFreq = freq;
  }

  public startMusic(mode: 'menu' | 'game'): void {
    this.unlock();
    if (this.musicMode === mode && this.musicTimer !== null) return;
    this.stopMusic();
    this.musicMode = mode;
    this.stepIndex = 0;

    this.startMusicInterval(mode);
  }

  private startMusicInterval(mode: 'menu' | 'game'): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
    }
    const tempoMs = mode === 'game' ? 132 : 168; // ~113 BPM Afrobeat 16th-note pulse
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || !this.musicEnabled || this.ctx.state !== 'running') {
        return;
      }
      this.scheduleGrooveStep(this.stepIndex, mode);
      this.stepIndex = (this.stepIndex + 1) % 16;
    }, tempoMs);
  }

  public stopMusic(): void {
    this.musicMode = 'off';
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public suspendForBackground(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resumeFromBackground(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicMode !== 'off' && this.musicTimer === null) {
      this.startMusicInterval(this.musicMode);
    }
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.musicGain = null;
      this.sfxGain = null;
    }
  }

  private scheduleGrooveStep(step: number, mode: 'menu' | 'game'): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;

    // Afrobeat 3-2 clave / kick & talking drum pattern
    const kickSteps = [0, 4, 8, 12];
    const rimSteps = [3, 6, 10, 14];
    const shakerSteps = [0, 2, 4, 6, 8, 10, 12, 14, 15];

    if (mode === 'game' && kickSteps.includes(step)) {
      this.playKick(t, this.musicGain, 0.45);
    } else if (mode === 'menu' && (step === 0 || step === 8)) {
      this.playKick(t, this.musicGain, 0.25);
    }

    if (rimSteps.includes(step)) {
      this.playRimshot(t, this.musicGain, mode === 'game' ? 0.24 : 0.14);
    }

    if (shakerSteps.includes(step)) {
      this.playNoiseTick(t, this.musicGain, step % 2 === 0 ? 0.08 : 0.05, 5500);
    }

    // Log-drum / Highlife melodic bassline (Pentatonic scale)
    const pentatonic = [1, 1.122, 1.26, 1.498, 1.682];
    const bassPattern = [0, -1, 2, 0, -1, 3, 2, -1, 4, -1, 2, 1, 0, -1, 3, 2];
    const degree = bassPattern[step];
    if (degree >= 0) {
      const freq = (this.baseFreq * 0.5) * pentatonic[degree % pentatonic.length];
      this.playTone(t, this.musicGain, freq, 'triangle', 0.16, mode === 'game' ? 0.34 : 0.22);
    }

    // Bright Highlife guitar/marimba chord stab on offbeats
    if (step === 2 || step === 6 || step === 10 || step === 14) {
      const chordRoot = this.baseFreq * pentatonic[(step === 10 || step === 14) ? 3 : 0];
      this.playTone(t, this.musicGain, chordRoot, 'sine', 0.09, 0.12);
      this.playTone(t, this.musicGain, chordRoot * 1.25, 'sine', 0.09, 0.09);
    }
  }

  public playCoin(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = performance.now();
    if (now - this.lastCoinTime < 450) {
      this.coinPitchStep = Math.min(8, this.coinPitchStep + 1);
    } else {
      this.coinPitchStep = 0;
    }
    this.lastCoinTime = now;

    const t = this.ctx.currentTime;
    const base = 880 * Math.pow(1.06, this.coinPitchStep);
    this.playTone(t, this.sfxGain, base, 'sine', 0.07, 0.32);
    this.playTone(t + 0.045, this.sfxGain, base * 1.5, 'sine', 0.11, 0.28);
  }

  public playJump(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(560, t + 0.16);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  public playSlide(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    this.playNoiseSweep(t, this.sfxGain, 1800, 350, 0.22, 0.25);
  }

  public playLaneSwitch(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    this.playTone(t, this.sfxGain, 340, 'triangle', 0.04, 0.15);
  }

  public playFootstep(leftFoot: boolean): void {
    if (!this.sfxEnabled) return;
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.playNoiseTick(t, this.sfxGain, 0.06, leftFoot ? 620 : 720);
  }

  public playPowerUp(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(t + idx * 0.055, this.sfxGain!, f, 'triangle', 0.18, 0.28);
    });
  }

  public playCollision(fatal: boolean): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    this.playKick(t, this.sfxGain, fatal ? 0.9 : 0.65);
    this.playNoiseSweep(t, this.sfxGain, 900, 120, fatal ? 0.35 : 0.2, 0.45);
    if (fatal) {
      this.playTone(t + 0.08, this.sfxGain, 160, 'sawtooth', 0.28, 0.28);
      this.playTone(t + 0.22, this.sfxGain, 110, 'sawtooth', 0.38, 0.25);
    }
  }

  public playWhistle(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2400, t);
    osc.frequency.setValueAtTime(2750, t + 0.06);
    osc.frequency.setValueAtTime(2450, t + 0.12);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public playHorn(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    this.playTone(t, this.sfxGain, 415, 'sawtooth', 0.09, 0.12);
    this.playTone(t + 0.13, this.sfxGain, 415, 'sawtooth', 0.14, 0.12);
  }

  public playGameOver(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [392, 349.23, 311.13, 261.63].forEach((f, idx) => {
      this.playTone(t + idx * 0.13, this.sfxGain!, f, 'triangle', 0.24, 0.3);
    });
  }

  public playClick(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    this.playTone(this.ctx.currentTime, this.sfxGain, 660, 'sine', 0.05, 0.18);
  }

  private playTone(
    time: number,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.01);
  }

  private playKick(time: number, dest: AudioNode, volume: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playRimshot(time: number, dest: AudioNode, volume: number): void {
    if (!this.ctx) return;
    this.playTone(time, dest, 920, 'square', 0.03, volume * 0.5);
    this.playNoiseTick(time, dest, volume, 2600);
  }

  private playNoiseTick(time: number, dest: AudioNode, volume: number, cutoffHz: number): void {
    if (!this.ctx) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * 0.045);
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoffHz;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(time);
  }

  private playNoiseSweep(
    time: number,
    dest: AudioNode,
    startHz: number,
    endHz: number,
    duration: number,
    volume: number,
  ): void {
    if (!this.ctx) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(startHz, time);
    filter.frequency.exponentialRampToValueAtTime(endHz, time + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(time);
  }
}

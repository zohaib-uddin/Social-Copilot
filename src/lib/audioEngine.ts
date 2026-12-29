// Procedural Web Audio API Sound Engine for AURA ROAST Coffee Experience

class CoffeeAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private isAmbientPlaying: boolean = false;
  private ambientNodes: AudioNode[] = [];

  private getContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Tactical click sound
  public playClick(freq: number = 440) {
    try {
      const ctx = this.getContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.4, ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Audio context fallbacks ignored silently
    }
  }

  // Steam Hiss FX (Espresso Extraction)
  public playSteamHiss() {
    try {
      const ctx = this.getContext();
      const bufferSize = ctx.sampleRate * 1.5;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Generate pink noise
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        data[i] *= 0.11;
        b6 = white * 0.115926;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(3500, ctx.currentTime + 0.8);
      filter.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 1.5);
      filter.Q.value = 3;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
      noise.stop(ctx.currentTime + 1.5);
    } catch {
      // Audio context safe guard
    }
  }

  // Bean Grind FX
  public playGrindSound() {
    try {
      const ctx = this.getContext();
      const dur = 1.0;
      const bufferSize = ctx.sampleRate * dur;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin(i / 100);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
      noise.stop(ctx.currentTime + dur);
    } catch {
      // Audio context safe guard
    }
  }

  // Liquid Pour FX
  public playLiquidPour() {
    try {
      const ctx = this.getContext();
      const count = 6;
      for (let i = 0; i < count; i++) {
        const timeOffset = ctx.currentTime + i * 0.08 + Math.random() * 0.04;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const baseFreq = 600 + Math.random() * 600;
        osc.frequency.setValueAtTime(baseFreq, timeOffset);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.6, timeOffset + 0.06);

        gain.gain.setValueAtTime(0.08, timeOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, timeOffset + 0.06);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(timeOffset);
        osc.stop(timeOffset + 0.06);
      }
    } catch {
      // Audio context safe guard
    }
  }

  // Toggle Continuous Ambient Cafe Soundscape
  public toggleAmbientCafe(): boolean {
    const ctx = this.getContext();

    if (this.isAmbientPlaying) {
      if (this.ambientGain) {
        this.ambientGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1);
        setTimeout(() => {
          this.ambientNodes.forEach(node => {
            if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
              (node as AudioScheduledSourceNode).stop();
            }
            node.disconnect();
          });
          this.ambientNodes = [];
        }, 1000);
      }
      this.isAmbientPlaying = false;
      return false;
    }

    // Start Ambient Soundscape (Subtle Warm Chord Pad + Soft Vinyl Noise)
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.ambientGain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 2);
    this.ambientGain.connect(ctx.destination);

    // Warm Ambient Chords (Eb Major 7th / Smoked Coffee Vibe)
    const freqs = [155.56, 196.00, 233.08, 293.66]; // Eb3, G3, Bb3, D4
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;

      lfo.frequency.value = 0.2 + idx * 0.1;
      lfoGain.gain.value = 1.5;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 350;

      osc.connect(filter);
      filter.connect(this.ambientGain!);

      osc.start();
      lfo.start();

      this.ambientNodes.push(osc, lfo, filter);
    });

    this.isAmbientPlaying = true;
    return true;
  }

  public isAmbientOn(): boolean {
    return this.isAmbientPlaying;
  }
}

export const audioEngine = new CoffeeAudioEngine();

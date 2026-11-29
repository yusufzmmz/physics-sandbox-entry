// Tumbleworks — all sound is synthesised with WebAudio, no audio files. Each effect is
// a short burst of filtered noise or an oscillator sweep, so the game stays fully
// offline and the whole soundtrack fits in this one file.

const THUD_FREQS = [90, 70, 55];

export function createAudio() {
  const audio = {
    context: null,
    enabled: false,
    master: null,
    // Created lazily on the first user gesture; headless screenshot runs never call it.
    ensure() {
      if (this.context) return true;
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return false;
        this.context = new Ctor();
        this.master = this.context.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.context.destination);
        this.enabled = true;
        return true;
      } catch {
        return false;
      }
    },
    resume() {
      if (this.ensure() && this.context.state === 'suspended') void this.context.resume();
    },
    // A short noise burst through a low-pass filter: wood knocks, crate thuds.
    noiseBurst(duration, frequency, volume, when = 0) {
      if (!this.enabled) return;
      const ctx = this.context;
      const start = ctx.currentTime + when;
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = frequency;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      source.connect(filter).connect(gain).connect(this.master);
      source.start(start);
      source.stop(start + duration);
    },
    // A pitched blip: clicks, pops, UI ticks.
    blip(frequency, duration, volume, type = 'sine') {
      if (!this.enabled) return;
      const ctx = this.context;
      const start = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * 0.5), start + duration);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + duration);
    },
    thud(strength = 1) {
      this.noiseBurst(0.09, THUD_FREQS[Math.floor(Math.random() * THUD_FREQS.length)], 0.5 * strength);
    },
    creak() {
      this.blip(180 + Math.random() * 120, 0.16, 0.12, 'sawtooth');
    },
    snap() {
      this.noiseBurst(0.05, 2400, 0.5);
      this.blip(900, 0.06, 0.2, 'square');
    },
    boom() {
      this.noiseBurst(0.5, 220, 0.9);
      this.blip(60, 0.4, 0.5, 'sine');
    },
    pop() {
      this.blip(520, 0.07, 0.25, 'triangle');
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        if (!this.enabled) return;
        const ctx = this.context;
        const start = ctx.currentTime + i * 0.09;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
        osc.connect(gain).connect(this.master);
        osc.start(start);
        osc.stop(start + 0.32);
      });
    },
    click() {
      this.blip(700, 0.04, 0.15, 'square');
    },
  };
  return audio;
}

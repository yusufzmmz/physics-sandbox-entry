// Tumbleworks — sound, synthesized live with WebAudio. No audio files, no
// network: every thud, snap and boom is built from oscillators and noise
// buffers, and a low ambient hum keeps the workshop feeling alive.

export function createAudio() {
  let ctx = null;
  let ambience = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContextClass();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function noiseBuffer(duration) {
    const audio = ensure();
    if (!audio) return null;
    const buffer = audio.createBuffer(1, audio.sampleRate * duration, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function burst(strength, frequency, duration, type = 'sine') {
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, audio.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * 0.4), audio.currentTime + duration);
    gain.gain.setValueAtTime(0.25 * strength, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + duration);
  }

  function noiseHit(strength, duration, lowpass) {
    const audio = ensure();
    if (!audio) return;
    const buffer = noiseBuffer(duration);
    if (!buffer) return;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.4 * strength, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start();
  }

  return {
    // A soft wooden knock for placing a part.
    click() {
      burst(0.5, 620, 0.07, 'triangle');
    },
    // A beam snapping under strain: a sharp crack plus a woody knock.
    snap(strength = 0.7) {
      noiseHit(strength, 0.09, 2400);
      burst(strength, 180, 0.12, 'square');
    },
    // A dull thud when something heavy lands.
    thud(strength = 0.5) {
      burst(strength, 90, 0.16, 'sine');
      noiseHit(strength * 0.6, 0.08, 500);
    },
    // An explosion: deep boom, noise wash, and a high crack on top.
    boom(strength = 1) {
      burst(strength, 70, 0.7, 'sine');
      noiseHit(strength, 0.5, 900);
      burst(strength * 0.6, 1400, 0.08, 'sawtooth');
    },
    // A bright chime when a challenge completes.
    chime() {
      burst(0.6, 880, 0.35, 'sine');
      setTimeout(() => burst(0.6, 1318, 0.4, 'sine'), 110);
    },
    // Low workshop hum while the simulation runs; created once, on demand.
    startAmbience() {
      const audio = ensure();
      if (!audio || ambience) return;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = 55;
      gain.gain.value = 0.02;
      const lfo = audio.createOscillator();
      const lfoGain = audio.createGain();
      lfo.frequency.value = 0.4;
      lfoGain.gain.value = 0.012;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start();
      lfo.start();
      ambience = { osc, lfo };
    },
  };
}

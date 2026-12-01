// Tiny WebAudio sound effects, synthesized — no audio files, no network.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!audio.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          audio.ctx = new AC();
        } catch {
          audio.ctx = null;
        }
      }
      if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
      return audio.ctx;
    },
    tone(freq, dur, type, gain, slideTo) {
      if (audio.muted) return;
      const ctx = audio.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      g.gain.setValueAtTime(gain || 0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    },
    noise(dur, gain, lowFreq) {
      if (audio.muted) return;
      const ctx = audio.ensure();
      if (!ctx) return;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq || 800;
      const g = ctx.createGain();
      g.gain.value = gain || 0.25;
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start();
    },
    cannon() {
      audio.noise(0.5, 0.5, 420);
      audio.tone(90, 0.35, 'sine', 0.3, 38);
    },
    splash() {
      audio.noise(0.25, 0.16, 1200);
    },
    coin() {
      audio.tone(880, 0.12, 'triangle', 0.14);
      audio.tone(1318, 0.2, 'triangle', 0.12);
    },
    hit() {
      audio.noise(0.3, 0.35, 300);
      audio.tone(160, 0.25, 'square', 0.1, 60);
    },
    creak() {
      audio.tone(70, 0.4, 'sawtooth', 0.03, 55);
    },
  };
  return audio;
}

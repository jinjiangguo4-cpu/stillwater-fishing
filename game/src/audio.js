// audio.js — the lake, synthesized: cast whoosh, plop, nibble blips,
// the bite splash, reel clicks and a catch chime that climbs with rarity.
// No audio files; WebAudio oscillators and filtered noise only.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.4, { gain: 0.16, freq: 500, slideTo: 1800, q: 1.6 }); },
  plop() { tone(320, 0.16, { slideTo: 90, gain: 0.22 }); noise(0.12, { gain: 0.1, freq: 700 }); },
  nibble() { tone(660, 0.07, { type: 'triangle', gain: 0.1 }); },
  bite() {
    noise(0.3, { gain: 0.3, freq: 1100, slideTo: 400 });
    tone(880, 0.12, { type: 'triangle', gain: 0.18 });
    tone(1174, 0.16, { type: 'triangle', gain: 0.18, delay: 0.09 });
  },
  hook() { noise(0.25, { gain: 0.26, freq: 800, slideTo: 2400, q: 1.2 }); },
  reelClick() { tone(1900, 0.03, { type: 'square', gain: 0.045 }); },
  surge() { noise(0.5, { gain: 0.2, freq: 600, slideTo: 1600 }); },
  snap() { tone(1400, 0.2, { type: 'sawtooth', slideTo: 180, gain: 0.16 }); },
  escape() { tone(520, 0.4, { type: 'triangle', slideTo: 220, gain: 0.14 }); },
  coin() { tone(1320, 0.09, { type: 'triangle', gain: 0.12 }); tone(1760, 0.14, { type: 'triangle', gain: 0.12, delay: 0.07 }); },
  buy() { sfx.coin(); tone(880, 0.12, { type: 'triangle', gain: 0.1, delay: 0.14 }); },
  denied() { tone(220, 0.16, { type: 'square', gain: 0.07 }); },
  catchFanfare(rarity) {
    const base = [523, 659, 784, 1046, 1318];
    const notes = base.slice(0, 2 + rarity);
    notes.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.11 }));
    noise(0.4, { gain: 0.14, freq: 900, slideTo: 300 });
  },
  dayEnd(stars) {
    [392, 523, 659].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.13, delay: i * 0.18 }));
    if (stars >= 2) tone(784, 0.7, { type: 'triangle', gain: 0.13, delay: 0.56 });
  },
};

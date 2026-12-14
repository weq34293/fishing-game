// WebAudio-synthesised sound: no audio files, everything is oscillators
// and filtered noise, created lazily on the first user gesture.
let ctx = null;
let master = null;
let ambientOn = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startAmbient();
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol = 0.2, freq = 900, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

function startAmbient() {
  if (!ctx || ambientOn) return;
  ambientOn = true;
  // Slow lake pad: two detuned triangles through a gentle lowpass.
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.035;
  filter.connect(gain); gain.connect(master);
  for (const f of [110, 164.8, 220.5]) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = f;
    osc.connect(filter); osc.start();
  }
  // Water lapping: looped filtered noise with a slow swell.
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
    data[i] = last * 6;
  }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lap = ctx.createGain(); lap.gain.value = 0.05;
  src.connect(lap); lap.connect(master); src.start();
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(lap.gain); lfo.start();
}

export const sfx = {
  cast()    { noise(0.35, 0.10, 1600); tone(520, 0.3, 'sine', 0.05, 980); },
  splash()  { noise(0.4, 0.28, 700); noise(0.25, 0.15, 1800, 0.05); },
  nibble()  { tone(880, 0.09, 'sine', 0.10); },
  bite()    { tone(1320, 0.16, 'square', 0.10); tone(1760, 0.22, 'square', 0.08, null, 0.09); },
  hook()    { noise(0.2, 0.22, 1100); tone(340, 0.25, 'triangle', 0.16, 720); },
  reel()    { tone(2100 + Math.random() * 500, 0.03, 'square', 0.035); },
  strain()  { tone(140, 0.2, 'sawtooth', 0.07, 190); },
  snap()    { noise(0.15, 0.3, 2600); tone(900, 0.4, 'sawtooth', 0.12, 120); },
  breach()  { noise(0.7, 0.32, 600); noise(0.5, 0.18, 1500, 0.08); },
  coin()    { tone(1568, 0.12, 'square', 0.08); tone(2093, 0.24, 'square', 0.08, null, 0.08); },
  buy()     { tone(784, 0.12, 'triangle', 0.14); tone(1047, 0.2, 'triangle', 0.14, null, 0.09); },
  denied()  { tone(196, 0.22, 'square', 0.09); },
  fanfare(rarity) {
    const base = [523, 587, 659, 784, 1047];
    const n = 3 + Math.min(2, rarity);
    for (let i = 0; i < n; i++) tone(base[i], 0.34, 'triangle', 0.16, null, i * 0.11);
    if (rarity >= 3) tone(1568, 0.6, 'sine', 0.14, null, n * 0.11);
  },
  dayEnd()  { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, null, i * 0.16)); },
  thunder() {
    // Rolling storm crack: low noise swell under a bright snap.
    noise(1.6, 0.34, 140);
    noise(0.9, 0.20, 320, 0.12);
    tone(58, 1.4, 'sine', 0.22, 38);
  },
  stormWarn() { tone(392, 0.3, 'triangle', 0.14); tone(311, 0.42, 'triangle', 0.14, null, 0.2); },
  sonar() {
    // A clean ping and its echo rolling back off the lake floor.
    tone(1480, 0.5, 'sine', 0.16, 1420);
    tone(1480, 0.6, 'sine', 0.07, 1400, 0.34);
    tone(740, 0.8, 'sine', 0.05, 700, 0.62);
  },
  ring(mult) {
    // Combo chime climbs with the multiplier: x2, x3, x4.
    const base = 784 + (mult - 2) * 196;
    tone(base, 0.28, 'triangle', 0.16);
    tone(base * 1.5, 0.36, 'sine', 0.12, null, 0.07);
    noise(0.18, 0.06, 3400);
  },
  comboLost() { tone(587, 0.3, 'triangle', 0.10, 294); },
  treasure() {
    [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'triangle', 0.15, null, i * 0.09));
    noise(0.3, 0.10, 3200, 0.05);
  },
  pluck() {
    // Sparse pentatonic plucks over the lake pad — the game's quiet music.
    const scale = [262, 294, 330, 392, 440, 523, 587];
    const f = scale[Math.floor(Math.random() * scale.length)];
    tone(f, 1.4, 'triangle', 0.055);
    tone(f * 2, 0.7, 'sine', 0.018);
  },
};

// Tiny WebAudio synth: cast whoosh, plop, bite tick, reel clicks, catch chime, stamp.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
function noise(dur, gain = 0.08, freq = 900) {
  const a = ac(); if (!a) return;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination); src.start();
}
export const sfx = {
  cast: () => noise(0.35, 0.06, 1400),
  plop: () => { tone(320, 0.18, 'sine', 0.14, -220); noise(0.15, 0.05, 700); },
  nibble: () => tone(880, 0.06, 'triangle', 0.06),
  bite: () => { tone(1240, 0.12, 'square', 0.07); tone(1560, 0.16, 'square', 0.06); },
  reel: () => tone(1900, 0.03, 'square', 0.025),
  snap: () => { noise(0.12, 0.14, 2600); tone(1400, 0.2, 'sawtooth', 0.05, -1100); },
  catch: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 90)); },
  stamp: () => { noise(0.1, 0.16, 300); tone(180, 0.14, 'sine', 0.16, -80); },
  coin: () => { tone(1568, 0.09, 'square', 0.05); setTimeout(() => tone(2093, 0.16, 'square', 0.05), 70); },
  splash: () => noise(0.25, 0.09, 600),
};

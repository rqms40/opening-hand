// Sound and sparks. Sounds are made on the spot, so there are no files to load.
import * as store from './store.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let ac = null;
const tone = (f, at, len, { type = 'triangle', vol = 0.12, to } = {}) => {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
};
let hiss = null;
const swish = (at, len, vol, f0, f1) => {
  if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
  s.buffer = hiss; b.type = 'bandpass'; b.Q.value = 0.9; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b).connect(g).connect(ac.destination); s.start(t); s.stop(t + len);
};
const SOUNDS = {
  tap: () => { swish(0, 0.05, 0.16, 2400, 1200); tone(420, 0, 0.06, { vol: 0.04 }); },
  mana: () => { tone(660, 0, 0.12, { type: 'sine', vol: 0.09, to: 990 }); swish(0, 0.07, 0.1, 1800, 700); },
  play: () => { swish(0, 0.28, 0.26, 500, 3600); tone(196, 0.24, 0.5, { vol: 0.1 }); tone(294, 0.28, 0.5, { vol: 0.08 }); },
  deal: n => { for (let i = 0; i < Math.min(n, 7); i++) swish(i * 0.06, 0.06, 0.1, 3000, 1400); },
  right: n => { const k = 2 ** (Math.min(n, 7) / 12); [523, 659, 784].forEach((f, i) => tone(f * k, i * 0.07, 0.26, { vol: 0.1 })); },
  wrong: () => { tone(196, 0, 0.2, { type: 'sawtooth', vol: 0.045, to: 147 }); tone(147, 0.12, 0.26, { type: 'sawtooth', vol: 0.045, to: 110 }); },
  win: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, i === 4 ? 0.8 : 0.3, { vol: 0.11 })); [523, 659, 784].forEach(f => tone(f, 0.45, 0.9, { type: 'sine', vol: 0.06 })); },
};
export function sound(name, arg) {
  if (!store.soundOn()) return;
  try { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); SOUNDS[name](arg); } catch { /* no sound on this device */ }
}

// Sparks: little cards, drops and gems in the five colors of mana.
const COLORS = ['#fff3c4', '#38bdff', '#7a4bff', '#ff5a33', '#35cf6b', '#ffd23f'];
let cv, cx, bits = [], raf = 0, last = 0;
function draw(now) {
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  cx.clearRect(0, 0, cv.width, cv.height);
  bits = bits.filter(b => (b.age += dt) < b.life);
  for (const b of bits) {
    b.vy += 1150 * dt; b.vx *= 0.985; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    cx.save(); cx.translate(b.x * b.d, b.y * b.d); cx.rotate(b.a); cx.scale(b.d * Math.cos(b.age * b.f), b.d); cx.globalAlpha = Math.min(1, (b.life - b.age) * 3);
    cx.fillStyle = b.c; cx.strokeStyle = '#1d1038'; cx.lineWidth = 1.5; cx.beginPath();
    if (b.k === 0) cx.roundRect(-b.s * 0.5, -b.s * 0.7, b.s, b.s * 1.4, 2.5);
    else if (b.k === 1) { cx.moveTo(0, -b.s * 0.8); cx.lineTo(b.s * 0.6, 0); cx.lineTo(0, b.s * 0.8); cx.lineTo(-b.s * 0.6, 0); cx.closePath(); } else cx.arc(0, 0, b.s * 0.45, 0, 7);
    cx.fill(); cx.stroke(); cx.restore();
  }
  raf = bits.length ? requestAnimationFrame(draw) : 0;
  if (!raf) { cv.remove(); cv = null; }
}
export function sparks(x, y, n = 26, power = 1) {
  if (calm.matches) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  if (!cv) { cv = document.createElement('canvas'); cv.className = 'sparks'; cv.setAttribute('aria-hidden', 'true'); cv.width = innerWidth * d; cv.height = innerHeight * d; cx = cv.getContext('2d'); document.body.append(cv); }
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = (260 + Math.random() * 480) * power; bits.push({ x, y, d, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, f: 3 + Math.random() * 7, s: 9 + Math.random() * 10, c: COLORS[i % 6], k: i % 3, age: 0, life: 0.8 + Math.random() * 0.7 }); }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); }
}
export const sparksAt = (el, n, power) => { const r = el?.getBoundingClientRect(); if (r) sparks(r.left + r.width / 2, Math.min(innerHeight - 80, Math.max(60, r.top + r.height / 2)), n, power); };
export { calm };

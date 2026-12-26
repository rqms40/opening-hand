// The music: one tune for each world, played live so there are no files to load.
// Every tune uses only the white notes of a piano, each world starting from a different one.
// That gives each its own mood, and lets one fade into the next, and fx.js play over the top, in tune.

// chords: one for each bar. tune: one mark for each half beat (- holds the note, . is quiet).
// arp: which steps above the chord the strings pick out, in half beats.
export const TUNES = {
  gold: { tempo: 84, lead: 'flute', chords: 'C A F G C E F G', arp: [0, 4, 7, 9, 7, 4, 7, 4],
    tune: 'E5 - - G5 E5 - D5 C5 | C5 - - D5 E5 - - - | F5 - - A5 G5 - F5 E5 | D5 - - - - - G4 - | E5 - - G5 C6 - B5 G5 | G5 - - E5 B4 - - - | A4 - C5 - F5 - E5 C5 | D5 - - - - - . .' },
  forest: { tempo: 76, lead: 'flute', chords: 'D C D A F C G D', arp: [0, 4, 7, null, 9, 7, 4, null],
    tune: 'D5 - A4 - D5 E5 F5 - | E5 - - C5 G4 - - - | A4 - D5 - F5 G5 A5 - | E5 - - - - - . . | A5 - - G5 F5 - E5 F5 | G5 - E5 - C5 - D5 E5 | D5 - - B4 G4 - A4 B4 | D5 - - - - - . .' },
  sea: { tempo: 88, lead: 'bell', chords: 'F G F A F G C F', arp: [0, 4, 7, 9, 7, 4],
    tune: 'C5 - - F5 A5 - | B5 - - - A5 G5 | A5 - - F5 C5 - | E5 - - - - - | F5 - - A5 C6 - | B5 - G5 - D5 - | E5 - - G5 E5 - | F5 - - - . .' },
  dusk: { tempo: 90, lead: 'flute', beat: 'shaker', chords: 'G F C G G F C D', arp: [0, null, 4, 7, null, 4, 9, 7],
    tune: 'D5 - - B4 G4 - A4 B4 | C5 - - A4 F4 - - - | E5 - - D5 C5 - G4 - | B4 - - - - - D5 - | G5 - - D5 B4 - D5 - | F5 - - E5 C5 - A4 - | G4 - C5 - E5 - D5 C5 | D5 - - - - - . .' },
  ember: { tempo: 92, lead: 'horn', beat: 'drum', chords: 'E F E D E F G E', arp: [0, null, 0, 4, null, 0, 7, 4],
    tune: 'E4 - - F4 G4 - F4 E4 | A4 - - - C5 - A4 - | B4 - - G4 E4 - - - | F4 - D4 - A4 - - - | B4 - - C5 B4 - G4 - | A4 - C5 - F5 - E5 C5 | D5 - - B4 G4 - - - | E4 - - - - - . .' },
  marsh: { tempo: 72, lead: 'bell', chords: 'A F C G A F D E', arp: [0, null, 4, null, 9, null],
    tune: 'E5 - - - C5 - | A5 - - G5 F5 - | E5 - - - G4 - | D5 - - - - - | E5 - - - A5 - | C6 - - A5 F5 - | F5 - - E5 D5 - | B4 - - - . .' },
  storm: { tempo: 100, lead: 'flute', beat: 'drum', chords: 'D F C G D A G D', arp: [0, 4, 7, 9, 11, 9, 7, 4],
    tune: 'A4 D5 - E5 F5 - - - | C5 - F5 - A5 - G5 F5 | G5 - - E5 C5 - - - | B4 - D5 - G5 - - - | A5 - - G5 F5 - D5 - | E5 - - - C5 - A4 - | B4 - - D5 G5 - F5 E5 | D5 - - - - - . .' },
  night: { tempo: 66, lead: 'bell', chords: 'C F C G A F G C', arp: [0, null, 7, null, 9, null],
    tune: 'G5 - - - E5 - | A5 - - G5 F5 - | E5 - - - C5 - | D5 - - - - - | C6 - - - A5 - | A5 - - F5 C5 - | B4 - - D5 G5 - | E5 - - - . .' },
};

// Notes are counted in white keys from middle C.
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const hertz = n => 440 * 2 ** ((WHITE[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7) - 9) / 12);
export const key = name => 'CDEFGAB'.indexOf(name[0]) + 7 * (Number(name[1] ?? 4) - 4);
// The lowest note of a chord, from the G below the C below middle C.
const root = letter => { const k = key(letter); return k > 3 ? k - 14 : k - 7; };

// Turns a written tune into bars of [half beat, note, half beats long].
export const read = text => text.split('|').map(bar => {
  const out = [];
  bar.trim().split(/\s+/).forEach((x, i) => { if (x === '-') { if (out.length) out.at(-1)[2]++; } else if (x !== '.') out.push([i, key(x), 1]); });
  return out;
});
const songs = {};
export const song = world => songs[world] ??= { ...TUNES[world], chords: TUNES[world].chords.split(' ').map(root), bars: read(TUNES[world].tune) };

/* The instruments. Each plays one note into `to`, then throws itself away. */
const osc = (ac, type, f, t, end, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); o.stop(end); return o; };
const swell = (ac, to, t, vol, rise, end, fall) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); g.gain.setValueAtTime(vol, Math.max(t + rise, end - fall)); g.gain.linearRampToValueAtTime(0, Math.max(t + rise, end - fall) + fall); g.connect(to); return g; };
const strike = (ac, to, t, vol, len) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(to); return g; };
const dull = (ac, to, f) => { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.connect(to); return b; };
const noises = new WeakMap();
const noise = ac => { if (!noises.has(ac)) { const b = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noises.set(ac, b); } return noises.get(ac); };
const PLAY = {
  harp(ac, to, t, f, vol) {
    const g = strike(ac, dull(ac, to, Math.min(5200, f * 7)), t, vol, 1.7), h = strike(ac, to, t, vol * 0.22, 0.5);
    osc(ac, 'triangle', f, t, t + 1.75, g); osc(ac, 'sine', f * 2, t, t + 0.55, h);
  },
  bell(ac, to, t, f, vol) {
    osc(ac, 'sine', f, t, t + 2.65, strike(ac, to, t, vol, 2.6)); osc(ac, 'sine', f * 4, t, t + 0.65, strike(ac, to, t, vol * 0.18, 0.6));
  },
  flute(ac, to, t, f, vol, len) {
    const end = t + len + 0.12, g = swell(ac, to, t, vol, 0.07, end, 0.16), a = osc(ac, 'sine', f, t, end + 0.05, g), soft = ac.createGain();
    soft.gain.value = 0.16; soft.connect(g); const b = osc(ac, 'triangle', f * 2, t, end + 0.05, soft);
    // Vibrato that arrives once the note has settled
    const v = ac.createGain(); v.gain.setValueAtTime(0, t + 0.18); v.gain.linearRampToValueAtTime(f * 0.005, t + 0.5); osc(ac, 'sine', 5, t, end + 0.05, v); v.connect(a.frequency); v.connect(b.frequency);
  },
  horn(ac, to, t, f, vol, len) {
    const end = t + len + 0.1, g = swell(ac, dull(ac, to, 900), t, vol * 0.8, 0.12, end, 0.2);
    osc(ac, 'sawtooth', f, t, end + 0.05, g); osc(ac, 'triangle', f * 1.003, t, end + 0.05, g);
  },
  pad(ac, to, t, f, vol, len) {
    const end = t + len + 0.9, g = swell(ac, dull(ac, to, 820), t, vol, 0.9, end, 1.1);
    osc(ac, 'triangle', f * 0.998, t, end + 0.05, g); osc(ac, 'sawtooth', f * 1.002, t, end + 0.05, g);
  },
  bass(ac, to, t, f, vol, len) { osc(ac, 'triangle', f, t, t + len + 0.05, strike(ac, dull(ac, to, 420), t, vol, len)); },
  drum(ac, to, t, vol) { const o = osc(ac, 'sine', 105, t, t + 0.4, strike(ac, to, t, vol, 0.38)); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.12); },
  shaker(ac, to, t, vol) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise(ac); b.type = 'highpass'; b.frequency.value = 6500; s.connect(b).connect(strike(ac, to, t, vol, 0.07)); s.start(t); s.stop(t + 0.1); },
};

// Everything goes through one volume knob, with a little of it sent round a hall.
export function rig(ac) {
  const level = ac.createGain(), hall = ac.createConvolver(), wet = ac.createGain(), len = Math.round(ac.sampleRate * 2.2), b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let last = 0; for (let i = 0; i < len; i++) { last += ((Math.random() * 2 - 1) - last) * 0.35; d[i] = last * Math.exp(-i / ac.sampleRate * 2.6); } }
  hall.buffer = b; wet.gain.value = 0.55;
  level.connect(ac.destination); level.connect(hall).connect(wet).connect(ac.destination);
  return level;
}

export const barLength = world => song(world).arp.length * 30 / song(world).tempo;
const near = (x, by) => x * (1 + (Math.random() - 0.5) * by);
// Plays bar n of a world at time t. The tune comes round every 16 bars and rests in between, so it doesn't wear out.
export function playBar(ac, to, world, n, t, soft = false) {
  const s = song(world), half = 30 / s.tempo, bar = n % 8, part = Math.floor(n / 8) % 4, low = s.chords[bar], size = s.arp.length;
  const at = i => t + i * half + Math.random() * 0.014;
  PLAY.bass(ac, to, at(0), hertz(low), 0.2, half * 4);
  if (size === 8) PLAY.bass(ac, to, at(4), hertz(low + (bar % 2 ? 4 : 0)), 0.12, half * 3);
  for (const step of [4, 7, 9]) PLAY.pad(ac, to, t, hertz(low + step), 0.017, half * size);
  // While the tune rests, a string is left out here and there.
  s.arp.forEach((step, i) => { if (step !== null && (part % 2 === 0 || i === 0 || Math.random() > 0.22)) PLAY.harp(ac, to, at(i), hertz(low + step), near(i % 4 ? 0.055 : 0.08, 0.3)); });
  if (!soft && s.beat === 'drum') { PLAY.drum(ac, to, t, 0.2); PLAY.drum(ac, to, t + half * 5, 0.1); }
  if (!soft && s.beat === 'shaker') for (let i = 0; i < size; i++) PLAY.shaker(ac, to, at(i), i % 2 ? 0.022 : 0.011);
  if (part % 2 === 0) {
    // In a lesson the tune is a quiet bell, so it doesn't compete with reading.
    const lead = soft ? 'bell' : part === 2 && s.lead === 'flute' ? 'bell' : s.lead;
    for (const [i, note, len] of s.bars[bar]) PLAY[lead](ac, to, at(i), hertz(note), near(lead === 'bell' ? 0.085 : 0.075, 0.12) * (soft ? 0.6 : 1), len * half);
  } else if (bar % 2 && Math.random() > 0.35) {
    // Two far-off bells from the chord
    const up = low + 14 + [0, 2, 4][Math.floor(Math.random() * 3)];
    PLAY.bell(ac, to, at(2), hertz(up), 0.035); PLAY.bell(ac, to, at(4), hertz(up + 2), 0.025);
  }
}

const LOUD = 0.5, SOFT = 0.3;
let level = null, now = null, timer = 0;
const reached = {}; // where each world's tune got to, so coming back carries on from there
function fade() {
  if (!now) return;
  const { ac, out } = now, t = ac.currentTime;
  clearInterval(timer); reached[now.world] = now.n; now = null;
  out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.45);
  setTimeout(() => out.disconnect(), 4000);
}
export function music(ac, world, soft = false) {
  if (!ac || !world) { fade(); return; }
  level ??= rig(ac);
  level.gain.setTargetAtTime(soft ? SOFT : LOUD, ac.currentTime, 0.8);
  if (now?.world === world) { now.soft = soft; return; }
  fade();
  const out = ac.createGain(), t = ac.currentTime;
  out.gain.setValueAtTime(0, t); out.gain.setTargetAtTime(1, t + 0.5, 0.7); out.connect(level);
  // The first bar waits a moment, so flying past a world doesn't start its tune.
  const me = now = { ac, world, soft, out, n: reached[world] ?? 0, next: t + 0.7 };
  const ahead = () => {
    // After a long pause, carry on from here and don't rush to catch up.
    if (me.next < ac.currentTime - 0.1) me.next = ac.currentTime + 0.1;
    if (me.next < ac.currentTime + 0.45) { playBar(ac, out, world, me.n++, me.next, me.soft); me.next += barLength(world); }
  };
  timer = setInterval(ahead, 120);
}

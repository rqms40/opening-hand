// The eight worlds. Each one is a giant card, and its picture is a model that pops up out of it.
// Units: a card is 10 wide and 14 long, lying flat. The picture is x -4.2..4.2, z -5..2.4, ground at y 0.2.
import * as T from './vendor/three.js';

const seeded = n => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

const box = (w, h, d) => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const cyl = (r1, r2, h, n = 8) => new T.CylinderGeometry(r1, r2, h, n).translate(0, h / 2, 0);
const cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n).translate(0, h / 2, 0);
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const gem = r => new T.OctahedronGeometry(r);
const ring = (r, t, n = 24, arc = Math.PI * 2) => new T.TorusGeometry(r, t, 5, n, arc);
export function plate(w, l, r, h, bevel = 0) {
  const s = new T.Shape(), x = w / 2, y = l / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
    .lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 5 }).rotateX(-Math.PI / 2);
}

// Collects shapes into one mesh, so a whole world is a single draw call.
class Maker {
  constructor(seed) { this.r = seeded(seed); this.pos = []; this.col = []; this.piv = []; this.fx = []; this.m = new T.Matrix4(); this.g = null; }
  rnd(a, b) { return a + this.r() * (b - a); }
  // Everything added inside fn pops up, sways and spins together around the point x, y, z.
  at(x, y, z, o, fn) {
    const m0 = this.m, g0 = this.g;
    const s = o.s || 1, l = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(s, s * (o.sy || 1), s));
    this.m = m0.clone().multiply(l);
    if (!g0 || o.own) { const p = new T.Vector3().setFromMatrixPosition(this.m); this.g = { p: [p.x, p.y, p.z, o.delay ?? 0.1 + Math.min(0.6, Math.hypot(x, z + 1) * 0.07 + this.r() * 0.12)], f: [o.sway || 0, o.bob || 0, o.spin || 0] }; }
    fn(this);
    this.m = m0; this.g = g0;
    return this;
  }
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (o.rough) { // Move each corner a little, the same way for every face that shares it.
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = v => Math.round(v * 40) / 40; p.setXYZ(i, x + (hash(k(x), k(y), k(z)) - 0.5) * o.rough, y + (hash(k(y), k(z), k(x)) - 0.5) * o.rough, z + (hash(k(z), k(x), k(y)) - 0.5) * o.rough); }
    }
    const l = new T.Matrix4().compose(new T.Vector3(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), Array.isArray(o.s) ? new T.Vector3(...o.s) : new T.Vector3().setScalar(o.s || 1));
    g.computeBoundingBox();
    const { min, max } = g.boundingBox, [lo, hi] = [].concat(color, color).slice(0, 2).map(c => new T.Color(c));
    const raw = g.attributes.position, tints = [];
    for (let i = 0; i < raw.count; i += 3) {
      const y = (raw.getY(i) + raw.getY(i + 1) + raw.getY(i + 2)) / 3, k = max.y > min.y ? (y - min.y) / (max.y - min.y) : 0;
      const c = lo.clone().lerp(hi, k).multiplyScalar(1 + (this.r() - 0.5) * (o.glow ? 0 : 0.14));
      tints.push(c.r, c.g, c.b);
    }
    g.applyMatrix4(l.premultiply(this.m));
    const p = g.attributes.position, G = this.g || { p: [0, 0, 0, -1], f: [0, 0, 0] };
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / 3) * 3;
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.col.push(tints[t], tints[t + 1], tints[t + 2]);
      this.piv.push(...G.p); this.fx.push(...G.f, o.glow || 0);
    }
    return this;
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPiv', new T.Float32BufferAttribute(this.piv, 4)); g.setAttribute('aFx', new T.Float32BufferAttribute(this.fx, 4));
    g.computeVertexNormals();
    return g;
  }
}

/* Pieces shared by several worlds */
const hill = (m, x, z, r, h, c, o = {}) => m.at(x, 0.1, z, o, () => m.add(ball(1, 2), c, { s: [r, h, r * 0.85], rough: 0.09 }));
const rock = (m, x, y, z, r, c, o = {}) => m.at(x, y, z, { ry: m.rnd(0, 6), ...o }, () => m.add(ball(1, 0), c, { s: [r, r * m.rnd(0.7, 1.2), r], rough: 0.4 }));
const pine = (m, x, z, s, c, y = 0.2) => m.at(x, y, z, { s, ry: m.rnd(0, 6), sway: 0.012 }, () => {
  m.add(cyl(0.09, 0.13, 0.5, 5), '#6b3f24');
  m.add(cone(0.62, 0.95, 7), c, { p: [0, 0.35, 0], rough: 0.08 }).add(cone(0.48, 0.85, 7), c, { p: [0, 0.85, 0], rough: 0.08 }).add(cone(0.32, 0.75, 7), c, { p: [0, 1.35, 0], rough: 0.05 });
});
const puff = (m, x, z, s, c, y = 0.2) => m.at(x, y, z, { s, ry: m.rnd(0, 6), sway: 0.014 }, () => {
  m.add(cyl(0.08, 0.14, 0.9, 5), '#7a4a2a').add(ball(0.55, 1), c, { p: [0, 1.15, 0], rough: 0.16 }).add(ball(0.38, 1), c, { p: [0.36, 0.95, 0.12], rough: 0.12 }).add(ball(0.36, 1), c, { p: [-0.34, 1, -0.1], rough: 0.12 });
});
const cloud = (m, x, y, z, s, c = '#ffffff') => m.at(x, y, z, { s, bob: 0.16, delay: 0.5 }, () => {
  for (const [a, b, r] of [[0, 0, 0.6], [0.65, -0.08, 0.45], [-0.62, -0.1, 0.42], [1.1, -0.18, 0.28], [0.25, 0.3, 0.4]]) m.add(ball(r, 1), c, { p: [a, b, 0], s: [1, 0.8, 0.8], glow: 0.35 });
});
const sword = (m, x, y, z, o, blade = ['#8fa3c7', '#f4f8ff']) => m.at(x, y, z, o, () => { // Point down, stuck in the ground.
  m.add(new T.CylinderGeometry(0.2, 0.02, 2.5, 4, 1), blade, { p: [0, 1.1, 0], s: [1, 1, 0.35], r: [0, 0, 0] });
  m.add(box(1.05, 0.16, 0.22), '#ffb52b', { p: [0, 2.3, 0] }).add(cyl(0.085, 0.085, 0.6, 6), '#5b2433', { p: [0, 2.45, 0] }).add(ball(0.16, 0), '#ffcf4a', { p: [0, 3.12, 0] });
});
// A mini card. The back is ours: a plain color with a diamond.
const mini = (m, c, o = {}) => m.add(plate(1, 1.4, 0.1, 0.05), '#ffffff', o).add(plate(0.84, 1.24, 0.06, 0.03), c, { ...o, p: [(o.p?.[0] || 0), (o.p?.[1] || 0) + 0.035, (o.p?.[2] || 0)] });

// Things that fly in circles round a world: birds, gulls, bats and a dragon
const flyer = (m, r, y, z, spin, delay, c, o = {}) => m.at(0, y, z, { spin, bob: 0.3, delay, ry: o.a || 0 }, () => {
  const s = o.s || 1, back = spin > 0 ? 1 : -1; // spin turns the ring one way, so the head points the other
  for (const w of [-1, 1]) m.add(new T.ConeGeometry(0.2 * s, 0.95 * s, 3), c, { p: [r + w * 0.45 * s, 0.14 * s, 0.05 * back], r: [0, 0, w * -1.2], s: [1, 1, 1] });
  m.add(ball(0.16 * s, 0), c, { p: [r, 0, 0], s: [0.8, 0.7, 2] });
  if (o.dragon) {
    m.add(cone(0.13 * s, 1.5 * s, 5), c, { p: [r, 0, 0.2 * back * s], r: [1.57 * back, 0, 0] }).add(cyl(0.09 * s, 0.13 * s, 0.7 * s, 6), c, { p: [r, 0, -0.2 * back * s], r: [-1.1 * back, 0, 0] })
      .add(ball(0.19 * s, 0), c, { p: [r, 0.32 * s, -0.95 * back * s], s: [0.8, 0.75, 1.6] }).add(cone(0.05 * s, 0.32 * s, 4), '#ffe08a', { p: [r + 0.09 * s, 0.38 * s, -0.82 * back * s], r: [0.9 * back, 0, 0] }).add(cone(0.05 * s, 0.32 * s, 4), '#ffe08a', { p: [r - 0.09 * s, 0.38 * s, -0.82 * back * s], r: [0.9 * back, 0, 0] });
  }
});

function castle(m, x, y, z, s) {
  m.at(x, y, z, { s, ry: -0.35, delay: 0.25 }, () => {
    const wall = ['#ffe3b0', '#fffaf0'], roof = ['#e23b2e', '#ff7a4d'];
    const tower = (a, b, r, h, rr = roof) => { m.add(cyl(r, r * 1.12, h, 8), wall, { p: [a, 0, b] }).add(cyl(r * 1.22, r * 1.05, 0.18, 8), '#ffd27a', { p: [a, h, b] }).add(cone(r * 1.35, r * 2.6, 8), rr, { p: [a, h + 0.16, b] }); m.add(box(0.1, 0.24, 0.06), '#7b3f58', { p: [a, h * 0.62, b + r] }); };
    m.add(box(2.1, 0.95, 1.5), wall);
    for (let i = -2; i <= 2; i++) m.add(box(0.24, 0.2, 0.2), wall, { p: [i * 0.45, 0.95, 0.65] });
    tower(-1.05, 0.7, 0.36, 1.45); tower(1.05, 0.7, 0.36, 1.45); tower(-1, -0.7, 0.34, 1.85, ['#ffa51f', '#ffd447']); tower(1, -0.75, 0.32, 1.7);
    tower(0, -0.2, 0.52, 2.5, ['#ffa51f', '#ffd447']);
    m.add(box(0.55, 0.62, 0.08), '#7b3f58', { p: [0, 0, 0.75] }).add(cyl(0.275, 0.275, 0.08, 10), '#7b3f58', { p: [0, 0.62, 0.71], r: [Math.PI / 2, 0, 0] });
    m.add(box(0.035, 0.75, 0.035), '#8a5a34', { p: [0, 3.95, -0.2] }).add(box(0.55, 0.3, 0.03), '#2f6bff', { p: [0.29, 4.35, -0.2] });
  });
}

const LANDS = {
  cards(m) {
    hill(m, -2.6, -3.2, 2.1, 1.25, ['#e8a11c', '#ffd84f']); hill(m, 2.7, -3.6, 1.9, 0.95, ['#dc9317', '#ffcb3b']); hill(m, 0.3, -4, 2.6, 1.7, ['#d88d12', '#ffd24a']);
    hill(m, 3.2, -0.6, 1.5, 0.55, ['#eda925', '#ffe06a']); hill(m, -3.4, 0.6, 1.3, 0.5, ['#eda925', '#ffe06a']);
    castle(m, 0.35, 1.45, -3.2, 1.05);
    // The road from the castle gate to the front of the card
    for (const [x, z, r] of [[0.55, -1.5, 0.34], [0.15, -0.95, 0.38], [-0.45, -0.45, 0.4], [-0.75, 0.2, 0.42], [-0.3, 0.85, 0.44], [0.35, 1.4, 0.46], [0.5, 2.05, 0.46]]) m.at(x, 0.2, z, {}, () => m.add(cyl(r, r * 1.1, 0.08, 7), '#fff1c9', { rough: 0.12 }));
    for (let i = 0; i < 64; i++) { const x = m.rnd(-4, 4), z = m.rnd(-1.3, 2.2); if (Math.abs(x + 0.1) < 1.1) continue; m.at(x, 0.2, z, { s: m.rnd(0.7, 1.15), sway: 0.05 }, () => { for (let k = 0; k < 3; k++) m.add(cone(0.055, 0.75, 4), ['#c77f0c', '#fff0a0'], { p: [k * 0.13 - 0.13, 0, (k % 2) * 0.1], r: [0, 0, (1 - k) * 0.18] }); }); }
    puff(m, -3.1, -0.9, 1.05, ['#4f9e3a', '#a7d94e']); puff(m, 3.5, 1.3, 0.85, ['#4f9e3a', '#a7d94e']); puff(m, 2.3, -1.4, 0.95, ['#5caa3e', '#b6e05a']);
    // A crown, because the first lesson is how you win
    m.at(-2.55, 3.3, -2.6, { spin: 0.5, bob: 0.16, delay: 0.55, s: 0.95 }, () => {
      m.add(cyl(0.72, 0.62, 0.42, 10), ['#f09a00', '#ffd23d'], { glow: 0.25 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; m.add(cone(0.24, 0.72, 4), ['#ffb514', '#fff2a8'], { p: [Math.cos(a) * 0.55, 0.36, Math.sin(a) * 0.55], glow: 0.25 }).add(ball(0.1, 0), i % 2 ? '#ff3b54' : '#2f7dff', { p: [Math.cos(a) * 0.72, 0.22, Math.sin(a) * 0.72], glow: 0.5 }); }
    });
    cloud(m, 3.4, 3.6, -3.4, 0.95); cloud(m, -4.4, 4.7, -4, 0.75);
    flyer(m, 3.1, 5.2, -2.6, 0.45, 0.6, '#fffaf0', { s: 0.55 }); flyer(m, 3.7, 4.7, -2.6, 0.45, 0.6, '#fffaf0', { s: 0.45, a: -0.35 }); flyer(m, 2.7, 5.6, -2.6, 0.45, 0.6, '#fffaf0', { s: 0.45, a: -0.5 });
  },

  lands(m) {
    const leaf = ['#0b7a45', '#7be05b'], dark = ['#075c3c', '#2fb35c'];
    hill(m, -2.4, -3.4, 2.5, 1.5, ['#0c7a4a', '#4cc95d']); hill(m, 2.9, -3.3, 1.8, 1.15, ['#0c7a4a', '#4cc95d']); hill(m, 3.4, 0.9, 1.2, 0.5, ['#13915a', '#66d863']);
    // The great tree
    m.at(-0.5, 0.2, -2.3, { delay: 0.2, sway: 0.004 }, () => {
      m.add(cyl(0.42, 0.85, 2.7, 9), ['#5b331f', '#a4653a'], { rough: 0.14 });
      for (let i = 0; i < 6; i++) { const a = i * 1.05; m.add(cone(0.24, 1.3, 5), ['#5b331f', '#8a5230'], { p: [Math.cos(a) * 0.65, -0.05, Math.sin(a) * 0.65], r: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] }); }
      for (const [x, y, z, r] of [[0, 3.9, 0, 1.55], [1.35, 3.2, 0.3, 1.05], [-1.4, 3.3, 0.2, 1.1], [0.5, 3.1, 1.1, 0.95], [-0.5, 3.2, -1.1, 1], [0.35, 5, -0.15, 0.95]]) m.add(ball(r, 2), leaf, { p: [x, y, z], s: [1, 0.82, 1], rough: 0.2 });
      m.add(cyl(0.28, 0.28, 0.12, 10), '#ffdf6b', { p: [0.05, 0.75, 0.72], r: [1.4, 0, 0], glow: 0.9 });
    });
    for (const [x, z, s] of [[-3.6, -2.2, 1.1], [-3, -1.2, 0.85], [-3.8, -0.3, 1], [-2.7, 0.4, 0.75], [-3.6, 1.3, 0.9], [-2.1, -4.5, 1.2], [2.6, -4.4, 1.15], [3.7, -3.4, 1], [1.7, -4.7, 1]]) pine(m, x, z, s, dark);
    for (const [x, z, s] of [[-1.9, 1.5, 0.62], [3.7, 0.4, 0.8], [2.6, 1.8, 0.6]]) puff(m, x, z, s, leaf);
    for (let i = 0; i < 10; i++) m.at(m.rnd(-4, 4), 0.2, m.rnd(0, 2.3), { s: m.rnd(0.5, 1) }, () => m.add(cyl(0.05, 0.07, 0.22, 5), '#fff3dd').add(ball(0.17, 1), ['#ff5d3d', '#ff8f5a'], { p: [0, 0.24, 0], s: [1, 0.6, 1] }));
    rock(m, 1.75, 0.2, -2.6, 0.7, ['#6e8f86', '#b9d6c8']); rock(m, 2.7, 0.3, -2.3, 0.55, ['#6e8f86', '#b9d6c8']); rock(m, 0.9, 0.15, 0.3, 0.32, ['#6e8f86', '#b9d6c8']); rock(m, 2.2, 0.15, 0.2, 0.28, ['#6e8f86', '#b9d6c8']);
    // Five drops of mana around the tree
    ['#fff3b0', '#4cc4ff', '#9b6bff', '#ff6a3c', '#a5ff6b'].forEach((c, i) => { const a = i / 5 * 6.283 + 0.4; m.at(-0.5 + Math.cos(a) * 3, 2.3 + Math.sin(i * 2.3) * 0.7, -1.8 + Math.sin(a) * 1.9, { bob: 0.2, spin: 1, delay: 0.6 }, () => m.add(gem(0.3), c, { s: [1, 1.3, 1], glow: 0.75 })); });
  },

  types(m) {
    const sand = ['#e8b45e', '#fff0b8'], grass = ['#2f9e5a', '#8be06a'];
    hill(m, -2.5, -2.9, 1.7, 0.7, sand); hill(m, -2.6, -3.1, 1.2, 1.15, grass); hill(m, 2.9, 0.7, 1, 0.42, sand);
    // Lighthouse
    m.at(-2.6, 1.05, -3.1, { delay: 0.2 }, () => {
      ['#ff4b3e', '#ffffff', '#ff4b3e', '#ffffff'].forEach((c, i) => m.add(cyl(0.5 - i * 0.05, 0.55 - i * 0.05, 0.62, 10), c, { p: [0, i * 0.62, 0] }));
      m.add(cyl(0.52, 0.45, 0.12, 10), '#2b3f77', { p: [0, 2.48, 0] }).add(cyl(0.28, 0.28, 0.42, 8), '#fff3a1', { p: [0, 2.6, 0], glow: 1 }).add(cone(0.42, 0.5, 10), '#2b3f77', { p: [0, 3, 0] });
    });
    // Sea serpent
    m.at(1.2, 0, -1.9, { ry: 0.25, delay: 0.3, bob: 0.1 }, () => {
      const skin = ['#7b2fd0', '#ff62b0'];
      m.add(ring(0.95, 0.36, 16, Math.PI), skin, { p: [0.4, 0.05, 0] }).add(ring(0.7, 0.28, 14, Math.PI), skin, { p: [2.05, -0.05, 0.1] });
      m.add(cone(0.24, 1, 6), skin, { p: [3, 0, 0.1], r: [0, 0, -0.5] });
      m.add(cyl(0.3, 0.42, 1.9, 8), skin, { p: [-1.2, -0.1, 0], r: [0, 0, 0.16] });
      m.add(ball(0.5, 1), skin, { p: [-1.62, 1.95, 0.05], s: [1.35, 0.85, 0.95] }).add(ball(0.09, 1), '#ffffff', { p: [-1.75, 2.14, 0.44], glow: 0.8 }).add(ball(0.05, 1), '#1b1040', { p: [-1.78, 2.14, 0.51] });
      m.add(cone(0.12, 0.5, 5), '#ffe08a', { p: [-1.3, 2.25, 0.2], r: [0, 0, -0.5] }).add(cone(0.12, 0.5, 5), '#ffe08a', { p: [-1.3, 2.25, -0.15], r: [0, 0, -0.5] });
      for (let i = 0; i < 4; i++) { const a = 0.5 + i * 0.7; m.add(cone(0.15, 0.42, 4), '#ffd76b', { p: [0.4 + Math.cos(a) * 1.25, 0.05 + Math.sin(a) * 1.25, 0], r: [0, 0, a - 1.57] }); }
    });
    // Ship
    m.at(1.15, 0.15, 1.25, { ry: 0.5, bob: 0.09, delay: 0.4, s: 0.95 }, () => {
      m.add(new T.CylinderGeometry(0.62, 0.36, 0.5, 6).translate(0, 0.22, 0), ['#6b3420', '#b8683a'], { s: [1.6, 1, 0.85] }).add(box(1.6, 0.08, 0.82), '#f2c27f', { p: [0, 0.44, 0] });
      m.add(cyl(0.05, 0.06, 1.9, 5), '#6b3420', { p: [0.05, 0.45, 0] }).add(new T.SphereGeometry(0.72, 8, 6, 0, Math.PI), ['#ffe9c4', '#ffffff'], { p: [0.08, 1.4, 0], r: [0, 1.57, 0], s: [0.95, 0.85, 0.5] }).add(box(0.4, 0.2, 0.03), '#ff4b3e', { p: [-0.17, 2.2, 0] });
    });
    // Palms on the small island
    for (const [x, z, s] of [[2.8, 0.55, 1], [3.2, 0.9, 0.75]]) m.at(x, 0.45, z, { s, sway: 0.03, rz: -0.12 }, () => { m.add(cyl(0.07, 0.12, 1.35, 5), ['#7a4a2a', '#c78b52']); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.add(cone(0.17, 0.95, 4), ['#58d06a', '#1f9150'], { p: [Math.cos(a) * 0.38, 1.3, Math.sin(a) * 0.38], r: [Math.sin(a) * 1.85, 0, -Math.cos(a) * 1.85], s: [1, 1, 0.5] }); } });
    rock(m, -0.9, 0, 1.6, 0.3, ['#5a7fa8', '#b9d8f0']); rock(m, -3.6, 0, 0.8, 0.5, ['#5a7fa8', '#b9d8f0']); rock(m, -3, 0, 1.2, 0.28, ['#5a7fa8', '#b9d8f0']);
    cloud(m, 3.4, 3.9, -3.6, 1); cloud(m, 0.4, 4.8, -4.4, 0.8); cloud(m, -4.3, 3, -0.8, 0.6);
    flyer(m, 2.4, 4.6, -1.8, -0.5, 0.6, '#ffffff', { s: 0.55 }); flyer(m, 3.4, 3.9, -1.2, -0.42, 0.6, '#ffffff', { s: 0.5, a: 2 }); flyer(m, 1.9, 3.4, -0.4, 0.55, 0.6, '#ffffff', { s: 0.45, a: 4 });
  },

  turn(m) {
    hill(m, -3, -3.6, 2, 0.95, ['#f07a4a', '#ffc27a']); hill(m, 3, -3.4, 2, 1.15, ['#e9683f', '#ffb56b']); hill(m, 3.4, 1.4, 1.2, 0.4, ['#f58d58', '#ffd291']); hill(m, -3.6, 1.6, 1.1, 0.36, ['#f58d58', '#ffd291']);
    // A sundial: five stones for the five parts of a turn
    m.at(0, 0.2, -1.4, { delay: 0.12 }, () => m.add(cyl(2.75, 2.95, 0.22, 24), ['#b9446b', '#ffd9a8']).add(cyl(2.35, 2.35, 0.06, 24), '#ffefd0', { p: [0, 0.2, 0] }).add(cyl(0.7, 0.8, 0.25, 12), '#ffb648', { p: [0, 0.2, 0] }));
    ['#ffd23f', '#5ed1ff', '#ff5a4a', '#8bdf63', '#8d6bff'].forEach((c, i) => { const a = Math.PI + (i / 4) * Math.PI, x = Math.cos(a) * 2, z = -1.4 + Math.sin(a) * 2; m.at(x, 0.4, z, { ry: -a + 1.57, delay: 0.22 + i * 0.09 }, () => m.add(box(0.72, 1.35, 0.38), ['#c9587a', '#ffb58a'], { rough: 0.1 }).add(gem(0.2), c, { p: [0, 0.85, 0.22], glow: 0.8, s: [1, 1.2, 0.6] })); });
    m.at(0, 0.6, -1.4, { delay: 0.35 }, () => m.add(new T.CylinderGeometry(0.1, 0.42, 3.1, 4).translate(0, 1.55, 0), ['#a93b67', '#ffcf8a']).add(gem(0.3), '#fff0a8', { p: [0, 3.35, 0], glow: 0.9 }));
    // Sun and moon going round
    m.at(0, 3.3, -1.4, { spin: 0.35, delay: 0.5, rz: 0.22 }, () => {
      m.add(ring(2.5, 0.045, 48), '#ffe6a3', { r: [Math.PI / 2, 0, 0], glow: 0.7 });
      m.add(ball(0.52, 2), ['#ff8a1f', '#ffe45c'], { p: [2.5, 0, 0], glow: 0.8 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; m.add(cone(0.12, 0.32, 4), '#ffc62e', { p: [2.5 + Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0], r: [0, 0, a - 1.57], glow: 0.8 }); }
      m.add(ball(0.42, 2), ['#b8a9ff', '#ffffff'], { p: [-2.5, 0, 0], rough: 0.06, glow: 0.5 });
    });
    for (const [x, z, s] of [[-3.5, -0.9, 1], [3.6, -0.6, 0.85], [-3, 0.9, 0.65], [3, 0.6, 0.55]]) m.at(x, 0.2, z, { s, ry: m.rnd(0, 3) }, () => { const c = ['#138a6b', '#5fdc8e']; m.add(cyl(0.24, 0.27, 1.6, 7), c).add(ball(0.24, 1), '#5fdc8e', { p: [0, 1.6, 0] }).add(cyl(0.13, 0.13, 0.5, 6), c, { p: [0.2, 0.7, 0], r: [0, 0, -1.57] }).add(cyl(0.13, 0.13, 0.6, 6), c, { p: [0.62, 0.68, 0] }).add(cyl(0.12, 0.12, 0.42, 6), c, { p: [-0.2, 0.95, 0], r: [0, 0, 1.57] }).add(cyl(0.12, 0.12, 0.42, 6), c, { p: [-0.55, 0.93, 0] }).add(ball(0.13, 0), '#ff4f8b', { p: [0, 1.88, 0] }); });
    for (let i = 0; i < 9; i++) rock(m, m.rnd(-4, 4), 0.2, m.rnd(1.2, 2.2), m.rnd(0.1, 0.24), ['#c9587a', '#ffb58a']);
  },

  combat(m) {
    const dark = ['#3a1224', '#8d2f33'];
    // Volcano
    m.at(0.4, 0.1, -3, { delay: 0.12 }, () => { m.add(new T.CylinderGeometry(0.95, 3.1, 3.9, 11, 4).translate(0, 1.95, 0), ['#4d1526', '#c2452f'], { rough: 0.34 }).add(cyl(0.8, 0.7, 0.2, 10), '#ffcf3a', { p: [0, 3.75, 0], glow: 1 }); });
    for (let i = 0; i < 4; i++) m.at(0.4 + Math.sin(i * 2) * 0.25, 4.7 + i * 0.62, -3, { bob: 0.18, delay: 0.5 }, () => m.add(ball(0.5 + i * 0.15, 1), i ? ['#6b2a3f', '#a8505a'] : ['#ff7a2e', '#ffd25a'], { rough: 0.2, glow: i ? 0.12 : 0.9 }));
    for (let i = 0; i < 5; i++) { const a = i * 1.3; m.at(0.4 + Math.cos(a) * 1.5, 4.7 + Math.sin(i * 3) * 0.7, -3 + Math.sin(a) * 1.2, { spin: 1.4, bob: 0.35, delay: 0.55 }, () => m.add(ball(0.17, 0), ['#ff5a1f', '#ffd23f'], { glow: 0.95, rough: 0.12 })); }
    for (const [x, z, h, r] of [[-3.7, -3.6, 2.4, 0.65], [-3, -4.4, 1.7, 0.6], [3.8, -3.8, 2.1, 0.6], [3.5, -2.4, 1.2, 0.45], [-3.9, -1.9, 1.3, 0.5]]) m.at(x, 0.1, z, {}, () => m.add(cone(r, h, 5), dark, { rough: 0.16, r: [0, 0, x * 0.03] }));
    // Two swords, crossed, and a shield each
    sword(m, -1.95, 0.25, 0.55, { rz: 0.3, ry: 0.35, s: 1.2, delay: 0.42 }); sword(m, 2.35, 0.25, 0.7, { rz: -0.24, ry: -0.3, s: 1.12, delay: 0.5 }, ['#d07b4a', '#fff0d0']);
    flyer(m, 3.7, 4.4, -2.6, 0.55, 0.6, ['#15803f', '#7be05b'], { s: 1.35, dragon: true });
    const shield = (x, z, c, ry) => m.at(x, 0.2, z, { ry, rx: -0.35, delay: 0.55, s: 1.05 }, () => m.add(new T.CylinderGeometry(0.72, 0.72, 0.16, 6).rotateX(Math.PI / 2), ['#ffc545', '#fff0b0'], { p: [0, 0.6, 0], s: [0.92, 1.12, 1] }).add(new T.CylinderGeometry(0.56, 0.56, 0.2, 6).rotateX(Math.PI / 2), c, { p: [0, 0.6, 0.02], s: [0.92, 1.12, 1] }).add(gem(0.2), '#ffffff', { p: [0, 0.6, 0.14], glow: 0.6 }));
    shield(-3.1, 1.2, ['#1c48c9', '#5a9bff'], 0.45); shield(3.4, 1.5, ['#0e8a56', '#58dc8c'], -0.45);
    for (let i = 0; i < 16; i++) { const x = m.rnd(-4, 4), z = m.rnd(-0.6, 2.2); if (Math.abs(x - 0.3) > 0.9) rock(m, x, 0.15, z, m.rnd(0.12, 0.34), dark); }
    m.at(-3.7, 0.2, 0.1, { sway: 0.02 }, () => m.add(cyl(0.05, 0.06, 2.4, 5), '#5b2433').add(box(0.9, 0.95, 0.04), ['#d11f2e', '#ff5a3c'], { p: [0.48, 1.35, 0] }).add(gem(0.2), '#ffd84f', { p: [0.48, 1.82, 0.05], glow: 0.6 }));
  },

  keywords(m) {
    hill(m, -3, -3.6, 1.8, 0.8, ['#3d1a78', '#8a4fd6']); hill(m, 3.2, -3.4, 1.7, 1, ['#3d1a78', '#8a4fd6']); hill(m, -3.6, 1.2, 1.1, 0.45, ['#4b2490', '#9a62e0']);
    const shroom = (x, z, s, c) => m.at(x, 0.2, z, { s, sway: 0.01, rz: m.rnd(-0.08, 0.08) }, () => { m.add(cyl(0.17, 0.3, 1.5, 8), ['#8f6bd0', '#fff0ff'], { rough: 0.04 }).add(new T.SphereGeometry(0.98, 12, 6, 0, 6.2832, 0, 1.6), c, { p: [0, 1.38, 0], s: [1, 0.78, 1], glow: 0.42 }).add(cyl(0.94, 0.3, 0.16, 12), '#ffd9f5', { p: [0, 1.24, 0], glow: 0.7 }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + s; m.add(ball(0.13, 1), '#fff6d8', { p: [Math.cos(a) * 0.66, 1.93 - (i % 2) * 0.13, Math.sin(a) * 0.66], s: [1, 0.6, 1], glow: 0.9 }); } });
    shroom(-1.75, -1.9, 1.75, ['#e8267f', '#ff86c8']); shroom(-3.2, -0.6, 0.95, ['#1fb7c9', '#8dfbe6']); shroom(3.3, 0.6, 1.05, ['#e8267f', '#ff86c8']); shroom(-0.5, 0.5, 0.55, ['#1fb7c9', '#8dfbe6']); shroom(2.5, 1.7, 0.5, ['#ff9a2e', '#ffe07a']); shroom(-2.4, 1.6, 0.6, ['#ff9a2e', '#ffe07a']); shroom(0.4, -4.4, 1.2, ['#1fb7c9', '#8dfbe6']);
    // A skull the size of a house, with the lights on
    m.at(1.6, 0.2, -2, { ry: -0.3, delay: 0.25, s: 1.05 }, () => {
      const b = ['#b9a6e8', '#fff8e8'];
      m.add(ball(1.4, 2), b, { p: [0, 1.75, 0], s: [1, 0.95, 1.05], rough: 0.08 }).add(box(1.55, 0.95, 1.1), b, { p: [0, 0, 0.45], rough: 0.08 });
      for (const x of [-0.55, 0.55]) m.add(ball(0.42, 1), '#2b0f55', { p: [x, 1.55, 1.12] }).add(ball(0.19, 1), '#7dffb8', { p: [x, 1.55, 1.5], glow: 1 });
      m.add(cone(0.18, 0.36, 3), '#2b0f55', { p: [0, 0.88, 1.38] });
      for (let i = -2; i <= 2; i++) m.add(box(0.045, 0.42, 0.05), '#6a4fae', { p: [i * 0.27, 0.05, 1.02] });
    });
    for (const [x, z, s, r] of [[-3.8, -2.4, 1, 0.3], [3.9, -1.5, 0.9, -0.3]]) m.at(x, 0.2, z, { s, rz: r * 0.4, sway: 0.008 }, () => { const c = ['#2a1145', '#6a3a8f']; m.add(cyl(0.12, 0.3, 2.4, 6), c, { rough: 0.1 }).add(cyl(0.05, 0.12, 1.3, 5), c, { p: [0, 1.6, 0], r: [0, 0, 0.9] }).add(cyl(0.05, 0.11, 1.2, 5), c, { p: [0, 1.9, 0], r: [0.3, 0, -0.8] }).add(cyl(0.04, 0.1, 1, 5), c, { p: [0, 2.25, 0], r: [-0.3, 0, 0.2] }); });
    for (const [r, y, a, s] of [[2.6, 4.7, 0, 0.5], [3.3, 4.1, 2, 0.45], [2.2, 5.2, 4, 0.4], [3.6, 3.6, 3.2, 0.4]]) flyer(m, r, y, -2, 0.75, 0.6, '#1d0a3d', { s, a });
    for (let i = 0; i < 12; i++) { const x = m.rnd(-4, 4), z = m.rnd(0.6, 2.2); m.at(x, 0.2, z, { s: m.rnd(0.5, 1) }, () => m.add(gem(0.22), ['#36e0c0', '#c8fff0'], { p: [0, 0.2, 0], s: [0.7, 1.7, 0.7], r: [0, 0, m.rnd(-0.3, 0.3)], glow: 0.6 })); }
  },

  stack(m) {
    // Spells waiting on top of each other. The top one goes first.
    const cols = ['#ffd23f', '#2fc4ff', '#ff5a4a', '#58dc7c', '#b07bff', '#ffffff'];
    cols.forEach((c, i) => m.at(Math.sin(i * 1.9) * 0.22, 0.5 + i * 0.86, -1.7 + Math.cos(i * 2.3) * 0.12, { ry: Math.sin(i * 2.1) * 0.35 + 0.1, bob: 0.05 + i * 0.022, delay: 0.1 + i * 0.09 }, () => {
      m.add(plate(3.1, 3.7, 0.28, 0.18, 0.03), ['#cfdcff', '#ffffff']).add(plate(2.7, 3.3, 0.16, 0.06), c, { p: [0, 0.17, 0], glow: 0.25 }).add(plate(2.2, 1.45, 0.08, 0.05), '#12348f', { p: [0, 0.22, -0.65] }).add(plate(2.2, 0.95, 0.08, 0.05), '#ffffff', { p: [0, 0.22, 0.85] }).add(gem(0.3), c, { p: [0, 0.4, -0.65], s: [1, 0.5, 1], glow: 0.7 });
    }));
    const bolt = (x, y, z, s, o) => m.at(x, y, z, { s, delay: 0.55, bob: 0.12, ...o }, () => { const sh = new T.Shape(); [[0.5, 2.2], [-0.62, 0.1], [0.1, 0.1], [-0.35, -1.7], [0.95, 0.75], [0.2, 0.75], [1.1, 2.2]].forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); m.add(new T.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: false }), ['#ffb81f', '#fff59a'], { glow: 0.85 }); });
    bolt(2.75, 3.6, -2.4, 1, { rz: -0.15, ry: -0.3 }); bolt(-3.3, 3.1, -2, 0.78, { rz: 0.2, ry: 0.3 });
    const ice = ['#2f63d8', '#bff3ff'];
    for (const [x, z, h, r] of [[-3.5, -4, 3, 0.75], [-2.6, -4.6, 2, 0.6], [3.5, -4.1, 2.7, 0.7], [2.5, -4.7, 1.7, 0.55], [-3.9, -2.4, 1.6, 0.5], [3.9, -2.2, 1.4, 0.45], [-3.4, 0.6, 1, 0.34], [3.5, 0.9, 1.2, 0.36], [-2.6, 1.8, 0.65, 0.24], [2.4, 1.9, 0.6, 0.22]]) m.at(x, 0.15, z, { ry: x }, () => m.add(cone(r, h, 5), ice, { r: [0, 0, -x * 0.04], rough: 0.08 }));
    cloud(m, -3.3, 5.4, -3.2, 1.1, '#dfe9ff'); cloud(m, 3.2, 6.1, -3.4, 1.15, '#dfe9ff'); cloud(m, 0.2, 6.9, -4, 0.9, '#dfe9ff');
  },

  'first-game'(m) {
    // An arena with a table in the middle, and one torch for each color of mana
    m.at(0, 0.15, -1.3, { delay: 0.05 }, () => m.add(cyl(3.7, 3.9, 0.25, 28), ['#3b2a86', '#7a63d8']).add(cyl(3.35, 3.35, 0.08, 28), '#5a45b8', { p: [0, 0.24, 0] }).add(ring(2.6, 0.06, 40), '#ffd35a', { p: [0, 0.34, 0], r: [Math.PI / 2, 0, 0], glow: 0.8 }));
    m.at(0, 0.45, -1.3, { delay: 0.2 }, () => {
      m.add(cyl(0.5, 0.75, 0.75, 8), ['#6b3420', '#a45a32']).add(plate(3.7, 2.7, 0.35, 0.22, 0.04), ['#7a3d22', '#d98a4a'], { p: [0, 0.75, 0] }).add(plate(3.4, 2.4, 0.25, 0.04), '#0f9a62', { p: [0, 0.97, 0] });
      for (const s of [1, -1]) { m.add(plate(0.5, 0.7, 0.05, 0.24), ['#ffffff', '#ffffff'], { p: [1.32 * s, 1, 0.7 * s] }).add(plate(0.42, 0.62, 0.04, 0.03), s > 0 ? '#ffb81f' : '#ff4b5c', { p: [1.32 * s, 1.24, 0.7 * s] }); for (let i = -1; i <= 1; i++) mini(m, ['#2f8bff', '#ff5a3c', '#58c94c'][i + 1], { p: [i * 0.62 - 0.25 * s, 1.02, 0.42 * s], s: 0.48 }); }
    });
    // Two hands of cards facing each other
    for (const s of [1, -1]) m.at(0, 2, -1.3 + s * 1.75, { bob: 0.08, delay: 0.45, ry: s > 0 ? 0 : Math.PI }, () => { for (let i = -2; i <= 2; i++) { const a = -i * 0.2; m.add(new T.ExtrudeGeometry(plateShape(0.72, 1.02, 0.08), { depth: 0.04, bevelEnabled: false }), '#ffffff', { p: [i * 0.43, -Math.abs(i) * 0.07, i * 0.02], r: [-0.25, 0, a] }).add(new T.ExtrudeGeometry(plateShape(0.6, 0.9, 0.05), { depth: 0.025, bevelEnabled: false }), ['#ffc62e', '#2fb8ff', '#8d5bff', '#ff5a3c', '#3fcf73'][i + 2], { p: [i * 0.43, -Math.abs(i) * 0.07, i * 0.02 + 0.03], r: [-0.25, 0, a], glow: 0.3 }); } });
    ['#fff0a0', '#38bdff', '#a06bff', '#ff5b33', '#52e07f'].forEach((c, i) => { const a = Math.PI * (0.98 + i * 0.26), x = Math.cos(a) * 3.55, z = -1.3 + Math.sin(a) * 3.2; m.at(x, 0.2, z, { delay: 0.25 + i * 0.07 }, () => { m.add(cyl(0.34, 0.44, 0.3, 8), '#8f7be8').add(cyl(0.22, 0.27, 2.7, 8), ['#6a55c9', '#d9cfff'], { p: [0, 0.28, 0] }).add(cyl(0.46, 0.26, 0.32, 8), '#ffcf52', { p: [0, 2.95, 0] }).add(ball(0.34, 1), c, { p: [0, 3.55, 0], glow: 1 }); }); });
    for (const x of [-1, 1]) m.at(x * 3.6, 0.2, 1.4, { sway: 0.02, delay: 0.5 }, () => m.add(cyl(0.05, 0.06, 2, 5), '#d9cfff').add(box(0.75, 1, 0.04), x < 0 ? ['#d11f2e', '#ff5a3c'] : ['#1c48c9', '#5a9bff'], { p: [-x * 0.4, 0.95, 0] }));
    // The trophy
    m.at(0, 4.3, -1.3, { spin: 0.6, bob: 0.16, delay: 0.6, s: 0.95 }, () => { m.add(cyl(0.5, 0.26, 0.62, 10), ['#f09a00', '#ffe37a'], { p: [0, 0.55, 0], glow: 0.3 }).add(cyl(0.08, 0.1, 0.4, 6), '#ffb81f', { p: [0, 0.18, 0], glow: 0.2 }).add(cyl(0.3, 0.38, 0.18, 8), '#ffb81f', { glow: 0.2 }).add(ring(0.24, 0.05, 12), '#ffd34d', { p: [0.52, 0.86, 0] }).add(ring(0.24, 0.05, 12), '#ffd34d', { p: [-0.52, 0.86, 0] }); });
  },
};
function plateShape(w, l, r) { const s = new T.Shape(), x = w / 2, y = l / 2; s.moveTo(-x + r, -y).lineTo(x - r, -y).lineTo(x, -y + r).lineTo(x, y - r).lineTo(x - r, y).lineTo(-x + r, y).lineTo(-x, y - r).lineTo(-x, -y + r); return s; }

// Rivers, lava and the sea. Points run from the source to the end; the last ones fall off the edge of the card.
export const FLOWS = {
  lands: [{ w: 0.85, a: '#1aa7e8', b: '#c9f6ff', speed: 1.1, path: [[2.35, 2.1, -3.1], [2.3, 1.7, -2.5], [2.1, 0.36, -2.05], [1.5, 0.3, -1], [1.35, 0.3, 0.1], [2.2, 0.3, 1], [3.6, 0.3, 1.25], [5.05, 0.3, 1.3], [5.35, -0.3, 1.3], [5.5, -9, 1.3]] }],
  types: [{ sea: [8.6, 7.5, 0, -1.3], a: '#0b8fe0', b: '#a9f0ff', speed: 0.5 }, { w: 1.6, a: '#0b8fe0', b: '#d8fbff', speed: 1.2, path: [[-3.9, 0.34, 0.2], [-4.7, 0.34, 0.2], [-5.1, 0.3, 0.2], [-5.4, -0.4, 0.2], [-5.55, -9, 0.2]] }],
  combat: [{ w: 1, a: '#ff4a12', b: '#ffe14d', speed: 0.5, glow: 1, path: [[0.4, 3.95, -2.4], [0.45, 3.4, -1.75], [0.5, 2, -0.95], [0.5, 0.55, -0.1], [0.4, 0.32, 0.6], [0.9, 0.32, 1.35], [2.4, 0.32, 1.9], [4, 0.32, 1.9], [5.05, 0.3, 1.9], [5.35, -0.3, 1.9], [5.5, -9, 1.9]] }],
  keywords: [{ w: 1.3, a: '#5a21a8', b: '#38e6b8', speed: 0.35, path: [[-0.9, 0.27, -4.6], [-0.3, 0.27, -2.9], [0.1, 0.27, -0.9], [1, 0.27, 0.6], [0.9, 0.27, 1.6], [-1, 0.27, 1.8], [-3.4, 0.27, 2], [-5.05, 0.3, 2], [-5.35, -0.3, 2], [-5.5, -9, 2]] }],
};

export const GROUND = { cards: '#f4b62e', lands: '#1f9d55', types: '#0e86d4', turn: '#ffa768', combat: '#5a1a2b', keywords: '#54289c', stack: '#3f78ec', 'first-game': '#33227a' };

export function buildLand(id, frame, n) {
  const m = new Maker(id.length * 971 + id.charCodeAt(0) * 37);
  // The card
  m.add(plate(10, 14, 0.75, 0.42, 0.08), ['#d9d3ee', '#ffffff'], { p: [0, -0.5, 0] });
  m.add(plate(9.25, 13.25, 0.45, 0.06), frame, { p: [0, 0, 0] });
  m.add(plate(8.7, 1, 0.28, 0.14, 0.03), '#ffffff', { p: [0, 0.06, -5.95] });
  m.add(plate(8.7, 7.75, 0.2, 0.14), GROUND[id], { p: [0, 0.05, -1.35] });
  m.add(plate(8.7, 3.35, 0.28, 0.14, 0.03), '#ffffff', { p: [0, 0.06, 4.6] });
  m.add(gem(0.26), frame, { p: [-3.85, 0.3, -5.95], s: [1, 0.6, 1] }).add(plate(3.4, 0.24, 0.1, 0.05), '#cdc6e6', { p: [-1.6, 0.2, -5.95] });
  for (let i = 0; i < n; i++) m.add(cyl(0.72, 0.78, 0.12, 20), ['#b7aedb', '#8c82bb'], { p: [(i - (n - 1) / 2) * 1.62, 0.17, 4.6] });
  // Rock under the card, so it reads as a floating island
  m.add(new T.CylinderGeometry(4.5, 0.5, 6.2, 9, 5).translate(0, -3.1, 0), ['#241447', '#6a559f'], { p: [0, -0.45, 0], s: [0.94, 1, 1.3], rough: 0.95 });
  for (const [x, z, r, h] of [[-2.4, -3, 1.3, 4.2], [2.3, 3, 1.4, 4], [2.5, -2.4, 1.1, 3], [-2.2, 2.8, 1.2, 3.2]]) m.add(new T.CylinderGeometry(r, 0.12, h, 6, 3).translate(0, -h / 2, 0), ['#2b1a55', '#6a559f'], { p: [x, -0.45, z], rough: 0.5 });
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, d = m.rnd(6.2, 8.4); m.at(Math.cos(a) * d, m.rnd(-4.5, -0.8), Math.sin(a) * d * 1.05, { delay: -1, bob: 0.3, spin: m.rnd(-0.3, 0.3) }, () => m.add(ball(m.rnd(0.18, 0.52), 0), ['#3a2570', '#8d79c4'], { rough: 0.25 })); }
  LANDS[id](m);
  return m.build();
}

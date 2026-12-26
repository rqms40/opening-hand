// Draws the map: eight card-worlds in space, with a camera that follows the page as you scroll.
import * as T from './vendor/three.js';
import { buildLand, FLOWS, plate } from './lands.js';

// Sky from top to horizon, the light, what hangs in the sky, and what drifts in the air (v is the wind). style.css has the matching colors for text and buttons.
export const LOOK = {
  cards: { top: '#ffb21c', low: '#ffe9a3', sun: '#fff3cf', sky: '#fff1c4', under: '#e08a2a', frame: '#ffb21c', lit: '#ffcf33', stars: 0, orb: ['#fff7d6', '#fffdf0', 0], air: { v: [0.7, 0.12, 0.2], sway: 0.5, size: 5, a: '#fff6cf', b: '#ffffff' } },
  lands: { top: '#055337', low: '#45b55e', sun: '#fff6c9', sky: '#c5ffd0', under: '#0c5a45', frame: '#0b7a4c', lit: '#8dff7a', stars: 0.25, orb: ['#d5ff8a', '#fbffd0', 0], air: { v: [0.12, 0.1, 0.05], sway: 1.3, size: 13, a: '#d8ff6b', b: '#fff7a8', blink: 1 } },
  types: { top: '#46c2fb', low: '#d8f7ff', sun: '#fffbe8', sky: '#d6f4ff', under: '#2a74c4', frame: '#0f7fd0', lit: '#5be0ff', stars: 0, orb: ['#ffffff', '#ffe9b0', 0], air: { v: [1.1, 0.35, 0.1], sway: 0.4, size: 8, a: '#ffffff', b: '#d9f7ff' } },
  turn: { top: '#ff8fae', low: '#ffdfb0', sun: '#ffe6bd', sky: '#ffd3dc', under: '#c24d78', frame: '#ef5b86', lit: '#ffd05a', stars: 0, orb: ['#ff6d5a', '#ffc36b', 1], air: { v: [2.6, 0.05, 0.3], sway: 0.25, size: 8, a: '#fff0d0', b: '#ffc58a' } },
  combat: { top: '#8c0f1f', low: '#ff7a30', sun: '#ffd9a0', sky: '#ffb08c', under: '#6b1230', frame: '#c4261c', lit: '#ffb13b', stars: 0, orb: ['#ffcf4a', '#ff8a2e', 0], air: { v: [0.35, 1.7, 0.1], sway: 0.7, size: 12, a: '#ffd23f', b: '#ff5a1f', blink: 1 } },
  keywords: { top: '#3c1187', low: '#a94fd8', sun: '#ffe2f6', sky: '#d9b8ff', under: '#2c1470', frame: '#6a2fc4', lit: '#6dffc6', stars: 0.6, orb: ['#8dfbd8', '#d8fff2', 1], air: { v: [0.1, 0.45, 0.05], sway: 1, size: 13, a: '#7dffcf', b: '#ff9be0', blink: 1 } },
  stack: { top: '#1535a8', low: '#5fa8ff', sun: '#f2f6ff', sky: '#bcd5ff', under: '#17308f', frame: '#2454dd', lit: '#ffe04f', stars: 0.4, orb: ['#dfeaff', '#ffffff', 1], air: { v: [0.9, -1.9, 0.2], sway: 0.5, size: 10, a: '#ffffff', b: '#cfe6ff' } },
  'first-game': { top: '#140b3d', low: '#5b3bb5', sun: '#ffe9c2', sky: '#a99bff', under: '#1a0f52', frame: '#2b1a75', lit: '#ffd35a', stars: 1, orb: ['#ffd98a', '#ff9f6b', 1], air: { v: [0.05, 0.5, 0], sway: 0.6, size: 12, a: '#ffd35a', b: '#ff9bd0', blink: 1 } },
};

const POP = `
  float g_ = clamp(uGrow * 1.7 - aPiv.w, 0., 1.);
  float s_ = aPiv.w < 0. ? 1. : g_ <= 0. ? .0001 : 1. + 2.9 * pow(g_ - 1., 3.) + 1.9 * pow(g_ - 1., 2.);
  vec3 q_ = (transformed - aPiv.xyz) * s_;
  float w_ = max(0., uBeat - length(aPiv.xz) * .05), j_ = aPiv.w < 0. ? 0. : exp(-w_ * 4.2) * sin(w_ * 15.);
  q_.y *= 1. + j_ * .34; q_.xz *= 1. - j_ * .12;
  float a_ = uTime * aFx.z, c_ = cos(a_), n_ = sin(a_);
  q_.xz = mat2(c_, n_, -n_, c_) * q_.xz;
  q_.x += sin(uTime * 1.4 + aPiv.x * .8 + aPiv.z * .6) * aFx.x * q_.y * 2.2;
  transformed = aPiv.xyz + q_;
  transformed.y += sin(uTime * 1.1 + aPiv.x * 2. + aPiv.z) * aFx.y + max(0., j_) * .45;`;
const HEAD = 'uniform float uTime, uGrow, uBeat; attribute vec4 aPiv, aFx;\n';

const SKY = {
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `varying vec2 vUv; uniform vec3 uTop, uLow, uGlow; uniform vec2 uOrb; uniform float uAspect, uStars, uTime;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      vec3 c = mix(uLow, uTop, smoothstep(0., .7, vUv.y));
      vec2 d = (vUv - uOrb) * vec2(uAspect, 1.);
      float r = length(d);
      for (int i = 0; i < 4; i++) c = mix(c, uGlow, .065 * (1. - smoothstep(.24 + float(i) * .16 - .002, .24 + float(i) * .16 + .002, r)));
      vec2 g = vUv * vec2(uAspect, 1.) * 34., id = floor(g);
      float k = h(id); vec2 o = vec2(h(id + 3.1), h(id + 7.7)) * .7 + .15;
      vec2 e = abs(fract(g) - o); float tw = .6 + .4 * sin(uTime * (1. + k * 2.) + k * 40.);
      float star = step(.8, k) * max(0., 1. - (e.x + e.y + 14. * e.x * e.y) * mix(9., 4., step(.96, k)));
      c = mix(c, vec3(1.), star * uStars * tw * smoothstep(.15, .6, vUv.y));
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
};

const FLOW = {
  vertexShader: `varying vec2 vUv; varying float vDepth; uniform float uGrow; attribute vec2 flow; void main() { vUv = flow; vec3 p = position; vec4 m = modelViewMatrix * vec4(p, 1.); vDepth = -m.z; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `varying vec2 vUv; varying float vDepth; uniform vec3 uA, uB, uFog; uniform float uTime, uSpeed, uSea, uNear, uFar, uGrow, uEnd;
    float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      if (uSea < .5 && vUv.y > uGrow * 1.35 * uEnd) discard;
      float t = uTime * uSpeed, w;
      if (uSea > .5) w = n(vUv * 1.7 + vec2(t, t * .6)) * .6 + n(vUv * 3.4 - vec2(t * .8, t)) * .4;
      else w = n(vec2(vUv.x * 5., vUv.y * .9 - t * 2.)) * .65 + n(vec2(vUv.x * 11., vUv.y * 1.6 - t * 3.)) * .35;
      float edge = uSea > .5 ? 0. : smoothstep(.34, .46, abs(vUv.x - .5));
      vec3 c = mix(uA, uB, step(uSea > .5 ? .64 : .6, w + edge * .35) * .8 + step(.52, w) * .16);
      float a = uSea > .5 ? 1. : 1. - smoothstep(uEnd - 5., uEnd, vUv.y);
      gl_FragColor = vec4(mix(c, uFog, smoothstep(uNear, uFar, vDepth)), a);
      #include <colorspace_fragment>
    }`,
};

function ribbon(path, w) {
  const pos = [], uv = [], idx = [], P = path.map(p => new T.Vector3(...p)), up = new T.Vector3(0, 1, 0), pts = [];
  for (let i = 0; i < P.length - 1; i++) { const n = P[i].distanceTo(P[i + 1]) > 4 ? 6 : 4; for (let k = 0; k < n; k++) {
    // A smooth curve through the points
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = k / n;
    pts.push(new T.Vector3(...['x', 'y', 'z'].map(q => { const m1 = (c[q] - a[q]) / 2, m2 = (d[q] - b[q]) / 2, soft = Math.abs(c.y - b.y) > 1 ? 0 : 1; const lin = b[q] + (c[q] - b[q]) * t; const h = (2 * t ** 3 - 3 * t * t + 1) * b[q] + (t ** 3 - 2 * t * t + t) * m1 + (3 * t * t - 2 * t ** 3) * c[q] + (t ** 3 - t * t) * m2; return soft && q !== 'y' ? h : lin; })));
  } }
  pts.push(P.at(-1));
  let len = 0, side = new T.Vector3(1, 0, 0);
  pts.forEach((p, i) => {
    const dir = (pts[i + 1] || p).clone().sub(pts[i ? i - 1 : 0]); const flat = Math.hypot(dir.x, dir.z);
    if (flat > 0.05) side = dir.clone().cross(up).setY(0).normalize();
    if (i) len += p.distanceTo(pts[i - 1]);
    for (const s of [-1, 1]) { pos.push(p.x + side.x * s * w / 2, p.y, p.z + side.z * s * w / 2); uv.push(s / 2 + 0.5, len); }
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return { g, len };
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

const WHITE = new T.Color('#fff');
// Worlds drift to the right as you go, so the next one never sits behind the words on the left.
const pathX = i => i * 9 + Math.sin(i * 1.25) * 2;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createWorld(canvas, units, still) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.autoClear = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 1, 260);
  scene.fog = new T.Fog('#fff', 34, 120);
  const sky = new T.Scene(), skyCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const su = { uTop: { value: new T.Color() }, uLow: { value: new T.Color() }, uGlow: { value: new T.Color('#fff') }, uOrb: { value: new T.Vector3(0.7, 0.6) }, uAspect: { value: 1 }, uStars: { value: 0 }, uTime: { value: 0 } };
  sky.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ ...SKY, uniforms: su, depthTest: false, depthWrite: false })));

  const hemi = new T.HemisphereLight('#fff', '#888', 1.75), key = new T.DirectionalLight('#fff', 2.35);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 11, bottom: -11, near: 1, far: 44 });
  scene.add(hemi, key, key.target);

  const glow = glowTexture(), time = { value: 0 };
  const looks = units.map(u => { const l = LOOK[u.id]; return Object.fromEntries(Object.entries(l).map(([k, v]) => [k, typeof v === 'string' ? new T.Color(v) : v])); });

  const lands = units.map((u, i) => {
    const g = new T.Group(), l = LOOK[u.id], grow = { value: 0 }, beat = { value: 9 };
    g.position.set(pathX(i), -i * 9, -i * 30);
    g.userData.ry = [-0.3, 0.26, -0.24, 0.24, -0.26, 0.26, -0.3, 0.2][i];
    const patch = mat => { mat.onBeforeCompile = s => { s.uniforms.uTime = time; s.uniforms.uGrow = grow; s.uniforms.uBeat = beat; s.vertexShader = HEAD + (mat.isMeshDepthMaterial ? '' : 'varying float vGlow;\n') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${mat.isMeshDepthMaterial ? '' : 'vGlow = aFx.w;'}${POP}`); if (!mat.isMeshDepthMaterial) s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.12, vGlow);\n#include <opaque_fragment>'); }; return mat; };
    const mesh = new T.Mesh(buildLand(u.id, l.frame, u.lessons.length), patch(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    mesh.customDepthMaterial = patch(new T.MeshDepthMaterial({}));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    g.add(mesh);
    const flows = (FLOWS[u.id] || []).map(f => {
      let geo, len = 1;
      if (f.sea) { geo = new T.PlaneGeometry(f.sea[0], f.sea[1]).rotateX(-Math.PI / 2).translate(f.sea[2], 0.26, f.sea[3]); const p = geo.attributes.position, uv = []; for (let k = 0; k < p.count; k++) uv.push(p.getX(k), p.getZ(k)); geo.setAttribute('flow', new T.Float32BufferAttribute(uv, 2)); } else ({ g: geo, len } = ribbon(f.path, f.w));
      const uniforms = { uA: { value: new T.Color(f.a) }, uB: { value: new T.Color(f.b) }, uFog: { value: new T.Color() }, uTime: time, uSpeed: { value: f.speed }, uSea: { value: f.sea ? 1 : 0 }, uNear: { value: 34 }, uFar: { value: 120 }, uGrow: grow, uEnd: { value: len } };
      const m = new T.Mesh(geo, new T.ShaderMaterial({ ...FLOW, uniforms, transparent: !f.sea, side: T.DoubleSide, depthWrite: !!f.sea, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.renderOrder = f.sea ? 0 : 1;
      g.add(m);
      return uniforms;
    });
    // One gem for each lesson, set into the lower box of the card
    const n = u.lessons.length;
    const gems = u.lessons.map((_, k) => {
      const m = new T.Mesh(new T.IcosahedronGeometry(0.56, 1), new T.MeshLambertMaterial({ flatShading: true, color: '#d8d2ec' }));
      m.scale.y = 0.55; m.position.set((k - (n - 1) / 2) * 1.62, 0.34, 4.6); m.castShadow = true;
      const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: l.lit, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }));
      s.scale.setScalar(3.2); s.position.set(0, 0.7, 0.2); m.add(s);
      const beam = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 9, 14, 1, true).translate(0, 4.5, 0), new T.MeshBasicMaterial({ color: l.lit, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
      m.add(beam);
      g.add(m);
      return { m, s, beam, on: 0, target: 0, flash: 0 };
    });
    const orb = new T.Group(), [c1, c2, ringed] = l.orb;
    orb.add(new T.Mesh(new T.IcosahedronGeometry(7, 4), new T.MeshLambertMaterial({ color: c1, emissive: c1, emissiveIntensity: 0.35, fog: false })));
    if (ringed) { const r = new T.Mesh(new T.RingGeometry(9.2, 12.6, 64), new T.MeshBasicMaterial({ color: c2, side: T.DoubleSide, fog: false, transparent: true, opacity: 0.85 })); r.rotation.set(1.25, 0.35, 0); orb.add(r); }
    orb.position.copy(g.position).add(new T.Vector3(-13, -23, -92)); orb.visible = false;
    scene.add(g, orb);
    return { g, mesh, grow, beat, flows, gems, orb, seen: false };
  });

  // Loose motes of mana drifting through the whole map
  const N = 260, mp = [], mc = [], pal = ['#fff6c4', '#7fdcff', '#c9a6ff', '#ff9a6b', '#a8ff9a'].map(c => new T.Color(c));
  for (let i = 0; i < N; i++) { const t = Math.random() * (units.length - 0.2) - 0.3, k = Math.floor(clamp(t, 0, units.length - 1)), c = pal[i % 5]; mp.push(pathX(t) + (Math.random() - 0.5) * 34, -t * 9 + Math.random() * 14 - 3, -t * 30 + (Math.random() - 0.5) * 20); mc.push(c.r, c.g, c.b); }
  const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.Float32BufferAttribute(mp, 3)); mg.setAttribute('color', new T.Float32BufferAttribute(mc, 3));
  const motes = new T.Points(mg, new T.ShaderMaterial({ uniforms: { uTime: time, uMap: { value: glow }, uScale: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 color; varying vec3 vC; uniform float uTime, uScale; void main() { vC = color; vec3 p = position; p.y += sin(uTime * .6 + position.x * 3.) * .7; p.x += cos(uTime * .4 + position.z) * .6; vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(26., uScale * 11. / -m.z); }', fragmentShader: 'varying vec3 vC; uniform sampler2D uMap; void main() { gl_FragColor = vec4(vC, texture2D(uMap, gl_PointCoord).a * .85); }' }));
  motes.frustumCulled = false;
  scene.add(motes);

  // The air of the world you're in: pollen, fireflies, sea spray, sand, embers, spores or snow
  const AN = 190, ap = []; for (let i = 0; i < AN * 3; i++) ap.push(Math.random());
  const ag = new T.BufferGeometry(); ag.setAttribute('position', new T.Float32BufferAttribute(ap, 3));
  const airs = units.map(u => LOOK[u.id].air), au = { uTime: time, uMap: { value: glow }, uScale: { value: 1 }, uV: { value: new T.Vector3() }, uSway: { value: 0 }, uSize: { value: 9 }, uA: { value: new T.Color() }, uB: { value: new T.Color() }, uBlink: { value: 0 }, uAlpha: { value: 0 } };
  const air = new T.Points(ag, new T.ShaderMaterial({ uniforms: au, transparent: true, depthWrite: false, vertexShader: `uniform float uTime, uScale, uSway, uSize, uBlink; uniform vec3 uV; varying float vK, vT;
    void main() { vK = fract(position.x * 7.3); vec3 q = fract(position + uV * uTime * vec3(1. / 20., 1. / 11., 1. / 20.) * (.6 + vK * .8)); vec3 e = smoothstep(vec3(0.), vec3(.12), q) * smoothstep(vec3(0.), vec3(.12), 1. - q);
      vec3 p = (q - vec3(.5, 0., .5)) * vec3(20., 11., 20.) + vec3(0., -1.5, 1.); p.x += sin(uTime * .9 + vK * 30.) * uSway; p.z += cos(uTime * .7 + vK * 20.) * uSway;
      vT = e.x * e.y * e.z * mix(1., .35 + .65 * sin(uTime * (1.5 + vK * 2.) + vK * 40.) , uBlink);
      vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(46., uScale * uSize * (.5 + vK) / max(1., -m.z)); }`,
    fragmentShader: 'uniform vec3 uA, uB; uniform float uAlpha; uniform sampler2D uMap; varying float vK, vT; void main() { float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(mix(uA, uB, step(.5, vK)), min(1., a * 1.5) * max(0., vT) * uAlpha); }' }));
  air.frustumCulled = false; air.renderOrder = 3; scene.add(air);
  let airOf = -1;

  let dead = false, lean = 0, tilt = 0, yaw = 0, rush = 0, glide = 1, glideTime = 1, cold = true, W = 1, H = 1, mode = 'map', target = 0, p = 0, spin = 0, spinV = 0, px = 0, py = 0, mx = 0, my = 0, focus = null, raf = 0, last = 0, born = 0, dpr = Math.min(devicePixelRatio || 1, 1.75), slow = 0, frames = 0;
  const pose = () => ({ pos: new T.Vector3(), look: new T.Vector3(), sx: 0, sy: 0, fov: 34 }), cur = pose(), snap = pose();
  const glideFrom = secs => { snap.pos.copy(cur.pos); snap.look.copy(cur.look); snap.sx = cur.sx; snap.sy = cur.sy; snap.fov = cur.fov; glide = 0; glideTime = secs; };
  const from = new T.Vector3(), to = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), tmp = new T.Color();

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    R.setPixelRatio(mode === 'inside' ? Math.min(dpr, 1) : dpr); R.setSize(W, H, false);
    motes.material.uniforms.uScale.value = au.uScale.value = H * R.getPixelRatio() / 34;
    if (still) frame(performance.now());
  }

  // Where the camera stands. 0 is the opening view, 1 to 8 are the worlds.
  function stand(k, out, look) {
    const i = clamp(k - 1, 0, lands.length - 1), g = lands[i].g.position, tall = W / H < 0.9;
    const d = tall ? 1.8 + Math.max(0, 0.5 - W / H) * 2.6 : 1.2 + Math.max(0, 1.5 - W / H) * 0.6;
    if (k === 0) { out.set(g.x - 1.5, g.y + 13.4 * d, g.z + 21 * d); look.set(g.x + 0.6, g.y + 0.6, g.z - 2.2); return; }
    out.set(g.x, g.y + 13.2 * d, g.z + 19 * d); look.set(g.x, g.y + 0.9, g.z - 0.5);
  }

  function frame(now) {
    raf = 0;
    if (dead) return;
    // Behind a lesson the world moves slowly, so half the frames are enough, and it saves battery.
    if (mode === 'inside' && glide >= 1 && !still && now - last < 30 && lands[focus.i].beat.value > 1.5) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!still) time.value += dt; else time.value = 2;
    // On a slow device, draw fewer pixels.
    if (!still && ++frames > 20 && frames < 200) { slow += dt > 0.03 ? 1 : 0; if (frames % 60 === 0) { if (slow > 25 && dpr > 1) { dpr = Math.max(1, dpr * 0.7); resize(); } slow = 0; } }
    const fin = mode === 'finish', ins = mode === 'inside';
    const goal = fin || ins ? focus.i + 1 : target, was = p;
    p = still || cold ? goal : p + (goal - p) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(goal - p) < 0.0005) p = goal;
    const k0 = Math.floor(p), t = ease(p - k0), tall = W / H < 0.9;
    mx += (px - mx) * 0.05; my += (py - my) * 0.05;
    const near = clamp(Math.round(p) - 1, 0, lands.length - 1), G = lands[near].g.position;
    let sx = 0, sy = 0, fov = 34;
    if (fin) {
      const s = (now - focus.t) / 1000, ang = -0.5 + (still ? 1 : 1 - Math.exp(-s * 1.2)) * 0.5 + (still ? 0 : Math.sin(s * 0.25) * 0.12), d = tall ? 1.75 : 1.12, F = lands[focus.i].g.position;
      cam.position.set(F.x + Math.sin(ang) * 20 * d, F.y + 11.5 * d, F.z + Math.cos(ang) * 20 * d); a.set(F.x, F.y + 1.2, F.z); sy = 0.13;
    } else if (ins) {
      // Down in the picture, looking across it. Each step of a lesson looks from a new side.
      const F = lands[focus.i].g.position, ang = Math.sin(focus.k * 2.1) * 0.42 + (still ? 0 : Math.sin(time.value * 0.13) * 0.1);
      yaw += (ang - yaw) * (still ? 1 : 1 - Math.exp(-dt * 1.3));
      cam.position.set(F.x + Math.sin(yaw) * 12 + mx * 0.6, F.y + 4 - my * 0.4, F.z - 1.5 + Math.cos(yaw) * 12); a.set(F.x, F.y + 2.1, F.z - 1.8); fov = tall ? 66 : 52; sy = tall ? 0.27 : 0;
      // The lesson takes the left side of a wide screen, so the world moves into what's left. style.css has the same sizes.
      if (W >= 1024) sx = 0.5 - (W - clamp(W * 0.042, 20, 80) - Math.min(864, W * 0.61)) / 2 / W;
    } else {
      stand(k0, from, a); stand(Math.min(k0 + 1, lands.length), to, b);
      cam.position.lerpVectors(from, to, t); a.lerp(b, t);
      if (k0 > 0) cam.position.y += Math.sin(t * Math.PI) * 5;
      cam.position.x += mx * 1.6; cam.position.y -= my * 1.1;
      // Leave room for the words: on wide screens the world sits to the right, on phones it sits in the middle.
      tilt += (lean - tilt) * (still ? 1 : 1 - Math.exp(-dt * 10));
      sx = tall ? 0 : clamp((W - 560) / 4200, 0.03, 0.155) + 0.055 * (1 - Math.min(1, p)); sy = (tall ? -0.015 - 0.04 * (1 - Math.min(1, p)) : 0.095) + tilt * 0.05;
    }
    cold = false;
    if (glide < 1 && !still) { glide = Math.min(1, glide + dt / glideTime); const g = 1 - (1 - ease(glide)); cam.position.lerpVectors(snap.pos, cam.position, g); a.lerpVectors(snap.look, a, g); sx = snap.sx + (sx - snap.sx) * g; sy = snap.sy + (sy - snap.sy) * g; fov = snap.fov + (fov - snap.fov) * g; }
    Object.assign(cur, { sx, sy, fov }); cur.pos.copy(cam.position); cur.look.copy(a);
    // Flying fast widens the view and banks the camera a little.
    const speed = still ? 0 : clamp((p - was) / dt, -6, 6); rush += (speed - rush) * (1 - Math.exp(-dt * 6));
    cam.fov = fov + Math.min(16, Math.abs(rush) * 6);
    cam.lookAt(a); cam.rotateZ(clamp(rush * -0.035, -0.12, 0.12));
    cam.aspect = W / H;
    cam.setViewOffset(W, H, -sx * W, sy * H, W, H);

    const lo = looks[clamp(k0 - 1, 0, 7)], hi = looks[clamp(k0, 0, 7)], m = k0 === 0 ? 0 : clamp((t - 0.25) * 2, 0, 1);
    const mixc = (out, key2) => out.copy(lo[key2]).lerp(hi[key2], m);
    mixc(su.uTop.value, 'top'); mixc(su.uLow.value, 'low'); mixc(scene.fog.color, 'low'); mixc(tmp, 'top'); scene.fog.color.lerp(tmp, 0.55); mixc(key.color, 'sun'); mixc(hemi.color, 'sky'); mixc(hemi.groundColor, 'under');
    su.uStars.value = lo.stars + (hi.stars - lo.stars) * m; su.uAspect.value = W / H; su.uTime.value = time.value;

    key.position.set(G.x - 9, G.y + 17, G.z + 9); key.target.position.copy(G);
    spinV *= 0.94; spin += spinV; spin *= 0.985;
    lands.forEach((l, i) => {
      const d = i + 1 - p, ahead = i + 1 - Math.max(1, p);
      // On phones there's only room for one world at a time, so the next one grows as you scroll to it.
      const size = tall && !fin && !ins && d > 0 ? ease(clamp(2 - d * 2, 0, 1)) : 1;
      l.g.scale.setScalar(Math.max(0.001, p < 0.5 && i === 0 ? 1 : size));
      l.g.visible = size > 0 || (i === 0 && p < 1) ? d > -1.2 && d < 2.4 && (!fin || i === focus.i) : false;
      if (Math.abs(ahead) < 0.55 && p > 0.45) l.seen = true;
      // On the opening view the worlds pop up one after another. After that, each one folds flat and waits for you to arrive.
      const want = ins && i === focus.i ? true : p < 0.45 && mode === 'map' ? now - born > 250 + i * 260 : l.seen || i < near;
      l.grow.value = still ? 1 : clamp(l.grow.value + (want ? dt / 1.5 : -dt / 0.6), 0, 1);
      if (!l.g.visible) return;
      l.g.rotation.y = l.g.userData.ry + (still ? 0 : Math.sin(time.value * 0.35 + i) * 0.07) + (i === near ? spin : 0);
      l.mesh.castShadow = i === near;
      l.beat.value = still ? 9 : Math.min(9, l.beat.value + dt);
      for (const f of l.flows) f.uFog.value.copy(scene.fog.color);
      const op = tall ? 0 : clamp(1 - Math.abs(ahead) * 2.2, 0, 1);
      l.orb.visible = op > 0 && !(ins && i !== focus.i); if (op > 0) l.orb.scale.setScalar(0.4 + 0.6 * ease(op));
      l.gems.forEach((q, k) => {
        q.on += ((q.target === 2 ? 0.3 : q.target) - q.on) * (still ? 1 : 1 - Math.exp(-dt * 5)); q.flash *= still ? 0 : Math.exp(-dt * 0.9);
        const pulse = q.target === 2 ? 0.5 + 0.5 * Math.sin(time.value * 3.2) : 1;
        q.m.material.color.set('#d8d2ec').lerp(looks[i].lit, clamp(q.on * 1.6, 0, 1)); q.m.material.emissive.copy(looks[i].lit).multiplyScalar(q.on * 0.55);
        q.s.material.opacity = q.on * 0.55 * pulse + q.flash * 0.6; q.s.scale.setScalar(3 + q.flash * 5);
        q.beam.material.opacity = (q.target === 2 && !ins ? 0.16 * pulse : 0) + q.flash * 0.55; q.beam.visible = q.beam.material.opacity > 0.01;
        q.m.position.y = 0.34 + (q.target ? 0.12 * (1 + Math.sin(time.value * 2 + k)) : 0) + q.flash * 1.2; q.m.rotation.y = time.value * (0.4 + q.flash * 6);
      });
    });
    lands.forEach(l => { if (!l.g.visible) l.orb.visible = false; });
    const off = clamp(1 - Math.abs(near + 1 - Math.max(1, p)) * 2.6, 0, 1);
    if (airOf !== near) { airOf = near; const q = airs[near]; au.uV.value.set(...q.v); au.uSway.value = q.sway; au.uSize.value = q.size * 1.9; au.uA.value.set(q.a); au.uB.value.set(q.b); au.uBlink.value = q.blink || 0; air.position.copy(G); }
    au.uAlpha.value = off * 0.9;
    const o = lands[near].orb.position; b.copy(o).project(cam); su.uOrb.value.set(b.x / 2 + 0.5, b.y / 2 + 0.5, 0); mixc(tmp, 'low'); su.uGlow.value.copy(tmp).lerp(WHITE, 0.3);

    R.clear(); R.render(sky, skyCam); R.render(scene, cam);
    if (!still) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (still) { frame(performance.now()); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const pub = {
    resize,
    // 0 is the opening view, then one step for each world.
    go(v, jump, l = 0) { target = clamp(v, 0, lands.length); lean = l; if (jump) p = target; if (still) wake(); },
    // state: 1 for a finished lesson, 2 for the next one, 0 for the rest
    gems(state) { state.forEach((row, i) => row.forEach((v, k) => { const g = lands[i].gems[k]; g.target = v; if (!born) g.on = v === 2 ? 0.3 : v; })); if (still) wake(); },
    map() {
      if (!born) { // The first sight of the map: start down in the wheat in front of the castle, then rise.
        born = performance.now(); const F = lands[clamp(Math.round(target) - 1, 0, 7)].g.position;
        cur.pos.set(F.x + 1.2, F.y + 1.5, F.z + 6); cur.look.set(F.x + 0.2, F.y + 2.6, F.z - 3); cur.fov = 52; cur.sx = cur.sy = 0; glideFrom(2.3);
      } else if (mode !== 'map') glideFrom(1.1);
      mode = 'map'; focus = null; pub.resize(); wake();
    },
    // Go down into a world and stay there. k is the step, which moves the view.
    inside(i, k = 0) {
      if (mode === 'inside' && focus.i === i) { focus.k = k; if (still) wake(); return; }
      if (born) glideFrom(1.15); else { born = 1; cold = true; }
      mode = 'inside'; focus = { i, k }; target = i + 1; lands[i].seen = true; if (cold) lands[i].grow.value = 1; pub.resize(); wake();
    },
    finish(i, ks) {
      if (born) glideFrom(1.5); else { born = 1; cold = true; }
      mode = 'finish'; focus = { i, t: performance.now() }; target = i + 1; lands[i].seen = true; lands[i].grow.value = 1; lands[i].beat.value = still ? 9 : -0.9;
      for (const k of ks) { const g = lands[i].gems[k]; g.on = 0; g.target = 1; g.flash = 1; } pub.resize(); wake();
    },
    stop() { dead = true; cancelAnimationFrame(raf); },
    // Make a world jump for joy.
    hop(i) { if (!still) lands[i].beat.value = 0; },
    pointer(x, y) { px = x; py = y; },
    turn(dx) { spinV += dx * 0.0011; },
    get ready() { return born > 0; },
    get lost() { return R.getContext().isContextLost(); },
  };
  resize();
  return pub;
}
export { plate };

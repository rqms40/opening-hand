import { cards } from './cards.js';
import { sound } from './fx.js';
import { explain } from './explain.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'vars') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(k => k != null && k !== false));
  return el;
}

function svg(body, box = 24) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true" focusable="false">${body}</svg>`;
  return t.content.firstChild;
}

const FLAME = '<path d="M12.6 2c.6 3-3.9 4.7-5.6 8.3C5 14.7 7.2 21 12 21c4.6 0 7.2-3.2 7.2-7 0-2.6-1.4-4.4-2.6-5.6 0 1.5-.6 2.5-1.5 3C15.5 7.5 14.6 4 12.6 2z"/>';
const TREE = '<path d="M12 2a5 5 0 0 0-4.7 3.3A4.5 4.5 0 0 0 5.5 14H11v7h2v-7h5.5a4.5 4.5 0 0 0-1.8-8.7A5 5 0 0 0 12 2z"/>';
const DROP = '<path d="M12 2c3 4.5 6.5 8 6.5 12.2a6.5 6.5 0 0 1-13 0C5.5 10 9 6.5 12 2z"/>';
const SKULL = '<path fill-rule="evenodd" d="M12 2.5c-5 0-8.5 3.3-8.5 8 0 2.9 1.3 4.8 3.3 6V21h10.4v-4.5c2-1.2 3.3-3.1 3.3-6 0-4.7-3.5-8-8.5-8zM8.5 9a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zm7 0a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM12 14l1.3 2.5h-2.6z"/>';
const SUN = '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1.5h2V5h-2zM11 19h2v3.5h-2zM1.5 11H5v2H1.5zM19 11h3.5v2H19zM3.9 5.3l1.4-1.4 2.5 2.5-1.4 1.4zM16.2 17.6l1.4-1.4 2.5 2.5-1.4 1.4zM16.2 6.4l2.5-2.5 1.4 1.4-2.5 2.5zM3.9 18.7l2.5-2.5 1.4 1.4-2.5 2.5z"/>';

const ICONS = {
  sun: SUN, drop: DROP, skull: SKULL, tree: TREE, flame: FLAME,
  crown: '<path d="M2.5 6l5 4.5L12 3l4.5 7.5 5-4.5-2 11h-15zM4.5 18.5h15V21h-15z"/>',
  card: '<path fill-rule="evenodd" d="M6.5 2h11A2.5 2.5 0 0 1 20 4.5v15a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2zM7 5v7h10V5zm0 9.5V16h10v-1.5zM7 18v1.5h6V18z"/>',
  sword: '<path d="M21.5 2.5l-1 5.5L10.8 17.7l1.7 1.7-1.8 1.8-2.9-2.9-3.4 3.4-2.1-2.1 3.4-3.4-2.9-2.9 1.8-1.8 1.7 1.7L16 3.5z"/>',
  shield: '<path d="M12 2l8.5 3v6.5c0 5-3.5 8.7-8.5 10.5-5-1.8-8.5-5.5-8.5-10.5V5z"/>',
  hand: '<path d="M2 8.5l5.6-3 6 11.5-5.6 3zM9 4h6.2v13.2L9 5.4zM16.7 5.2l5.5 2.7-6 12-1.9-.9z"/>',
  bolt: '<path d="M14 1.5L4.5 13.5H11L9 22.5 19.5 9.5H13z"/>',
  paw: '<path d="M12 11.5c3 0 6 3 6 6.2 0 2.2-1.6 3.3-3.3 3.3-1.1 0-1.7-.5-2.7-.5s-1.6.5-2.7.5C7.6 21 6 19.9 6 17.7c0-3.2 3-6.2 6-6.2z"/><ellipse cx="4.7" cy="11.5" rx="2.2" ry="2.8"/><ellipse cx="19.3" cy="11.5" rx="2.2" ry="2.8"/><ellipse cx="9" cy="6" rx="2.2" ry="3"/><ellipse cx="15" cy="6" rx="2.2" ry="3"/>',
  gem: '<path d="M6.5 3h11L22 9 12 21.5 2 9z"/>',
  star: '<path d="M12 1.5l3 7 7.5.6-5.7 5 1.8 7.4L12 17.5l-6.6 4 1.8-7.4-5.7-5 7.5-.6z"/>',
  clock: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1.2 4.5v6.2l4.8 3 1.3-2-3.7-2.3V6.5z"/>',
  moon: '<path d="M14.5 2A10 10 0 1 0 22 15.5 8.5 8.5 0 0 1 14.5 2z"/>',
  eye: '<path fill-rule="evenodd" d="M12 4.5c5 0 8.8 3.5 10.5 7.5-1.7 4-5.5 7.5-10.5 7.5S3.2 16 1.5 12C3.2 8 7 4.5 12 4.5zm0 3a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 2.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/>',
  wing: '<path d="M22 3c-7 0-15 2.5-18 8.5C2.5 14.5 2 18 2 21c2-3 4.5-4 7.5-4 4 0 6-2 6.5-4h-4c4 0 7-1.5 8-4.5h-4.5C19 8 21.5 6 22 3z"/>',
  heart: '<path d="M12 21.5C5 16.5 2 12.7 2 8.7 2 5.5 4.4 3 7.3 3 9.2 3 11 4 12 5.7 13 4 14.8 3 16.7 3 19.6 3 22 5.5 22 8.7c0 4-3 7.8-10 12.8z"/>',
  stack: '<path d="M12 2l10 5-10 5L2 7zM4.3 10.6L12 14.5l7.7-3.9L22 12l-10 5-10-5zM4.3 15.6l7.7 3.9 7.7-3.9L22 17l-10 5-10-5z"/>',
  sound: '<path d="M3 8.5h4.5L13 3.5v17l-5.5-5H3zM16 8.2l1.6-1.8a7.6 7.6 0 0 1 0 11.2L16 15.8a5.2 5.2 0 0 0 0-7.6z"/>',
  mute: '<path d="M3 8.5h4.5L13 3.5v17l-5.5-5H3zM15.6 9.8l1.4-1.4 2 2 2-2 1.4 1.4-2 2 2 2-1.4 1.4-2-2-2 2-1.4-1.4 2-2z"/>',
  music: '<path d="M8.5 4.8L20.5 2v14.2a3.4 3.4 0 1 1-2.6-3.3V8.2L11.1 9.8v8.6a3.4 3.4 0 1 1-2.6-3.3z"/>',
  nomusic: '<path d="M6.5 3.5L14 2v2.7L9.1 5.7v12.7a3.4 3.4 0 1 1-2.6-3.3zM13.6 9.8l1.4-1.4 2.5 2.5L20 8.4l1.4 1.4-2.5 2.5 2.5 2.5-1.4 1.4-2.5-2.5-2.5 2.5-1.4-1.4 2.5-2.5z"/>',
  check: '<path d="M9.5 19.5L2.5 12.5 5 10l4.5 4.5L19 5l2.5 2.5z"/>',
  down: '<path d="M12 19.5L3 10.5 5.6 8l6.4 6.4L18.4 8l2.6 2.5z"/>',
  close: '<path d="M5.5 3.5L12 10l6.5-6.5 2 2L14 12l6.5 6.5-2 2L12 14l-6.5 6.5-2-2L10 12 3.5 5.5z"/>',
  search: '<path fill-rule="evenodd" d="M10 2.5a7.5 7.5 0 0 1 6 12l5.5 5.5-2 2L14 16.5a7.5 7.5 0 1 1-4-14zm0 2.7a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6z"/>',
  arrow: '<path d="M13 4l8.5 8-8.5 8v-5H2.5V9H13z"/>',
  repeat: '<path d="M12 4a8 8 0 0 1 7 4.1L21.5 6v7H14l2.8-2.7A5.3 5.3 0 1 0 17 14.5h2.7A8 8 0 1 1 12 4z"/>',
  book: '<path d="M2 4.5C5.5 3 9 3.3 11.2 5v15.5C9 19 5.5 18.7 2 20zM22 4.5C18.5 3 15 3.3 12.8 5v15.5c2.2-1.5 5.7-1.8 9.2-.5z"/>',
};
export const icon = name => svg(ICONS[name] || ICONS.card);
// The same drawings as painted 3D pieces, for the lesson cards.
export const piece = name => h('img', { src: `/img/icons/${name}.webp`, alt: '', width: 320, height: 320, decoding: 'async', draggable: 'false' });

// Our own drawings of the mana symbols.
const MANA = { W: ['white', SUN], U: ['blue', DROP], B: ['black', SKULL], R: ['red', FLAME], G: ['green', TREE], C: ['colorless', '<path d="M12 2l7 10-7 10-7-10z"/>'], T: ['tap', '<path d="M4 12a8 8 0 0 1 13.5-5.8L20 3.5V11h-7.5l2.7-2.7A5 5 0 1 0 17 13h3a8 8 0 0 1-16-1z"/>'] };
export function pip(s) {
  const m = MANA[s];
  if (!m) {
    const two = s.split('/').filter(x => MANA[x]), name = two.length ? `${two.map(x => MANA[x][0]).join(' or ')} mana` : /^\d+$/.test(s) ? `${s} mana of any kind` : { E: 'energy', S: 'snow mana', Q: 'untap' }[s] || s;
    return h('span', { class: `pip pip-n${s.includes('/') ? ' pip-two' : ''}`, role: 'img', 'aria-label': name }, s);
  }
  return h('span', { class: `pip pip-${s}`, role: 'img', 'aria-label': s === 'T' ? 'tap' : `${m[0]} mana` }, svg(m[1]));
}
export const pips = cost => h('span', { class: 'pips' }, [...cost.matchAll(/\{(.+?)\}/g)].map(m => pip(m[1])));

// **bold**, *italic* and {G} in lesson text.
export function rich(s) {
  return s.split(/(\*\*.+?\*\*|\*.+?\*|\{[^}]+\})/).filter(Boolean).map(p =>
    p.startsWith('**') ? h('strong', {}, rich(p.slice(2, -2)))
      : p.startsWith('*') && p.length > 2 ? h('em', {}, p.slice(1, -1))
        : /^\{[^}]+\}$/.test(p) ? pip(p.slice(1, -1)) : p);
}

// Card text as it's printed: symbols drawn, reminders in brackets in italics.
export const printed = text => text.split('\n').filter(Boolean).map(line => h('p', {}, line.split(/(\(.*?\))/).filter(Boolean).map(bit => { const kids = bit.split(/(\{[^}]+\})/).filter(Boolean).map(x => /^\{.+\}$/.test(x) ? pip(x.slice(1, -1)) : x); return bit[0] === '(' ? h('em', {}, kids) : kids; })));

export const src = name => `/img/cards/${cards[name].slug}.webp`;
export const img = (name, attrs = {}) => h('img', { src: src(name), alt: name, width: 488, height: 680, decoding: 'async', draggable: 'false', ...attrs });

const plain = s => s.replace(/\{T\}/g, 'Tap').replace(/\{W\}/g, '(white)').replace(/\{U\}/g, '(blue)').replace(/\{B\}/g, '(black)').replace(/\{R\}/g, '(red)').replace(/\{G\}/g, '(green)').replace(/\{C\}/g, '(colorless)').replace(/\{(\d+)\}/g, '($1)');
export function zoom(name) {
  const c = cards[name];
  const close = () => d.close();
  const d = h('dialog', { class: 'zoom', 'aria-label': name, onclick: e => { if (e.target === d) close(); } },
    h('div', { class: 'zoom-in' },
      h('div', { class: 'zoom-card' }, img(name)),
      h('div', { class: 'zoom-what' }, h('h2', {}, 'What this card says'), explain({ name, ...c })),
      h('p', { class: 'sr' }, `${c.type}. ${plain(c.cost)} ${plain(c.text)} ${c.pt ? c.pt.join('/') : ''}`),
      h('p', { class: 'credit' }, `Art by ${c.artist}. ™ & © Wizards of the Coast. `, h('a', { href: c.url, target: '_blank', rel: 'noopener' }, 'See it on Scryfall')),
      h('button', { class: 'btn', type: 'button', onclick: close }, 'Close')));
  const back = document.activeElement;
  d.addEventListener('close', () => { d.remove(); back?.focus?.({ preventScroll: true }); });
  document.body.append(d);
  sound('tap');
  d.showModal();
  d.scrollTop = 0;
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// The pictures in the lessons. A lesson says what to show, and this file draws it.
//   { items: [['sword', 'Attack'], '>', ['{G}', 'Green']], on: 0 }   pieces, symbols, cards or '#text', with labels
//   { cards: ['Forest', { n: 'Forest', tapped: true, note: 'Tapped' }] }
//   { card: 'Serra Angel', hl: 'cost', big: 'Flying' }               one card, one part of it picked out
//   { duel: [20, 17], from: [20, 20], with: 'Lightning Bolt' }       both players and their life
//   { fight: ['Centaur Courser', 'Runeclaw Bear'], at: 1 }           1: who, 2: damage, 3: result
//   { zones: 'library' }  { turn: 2 }  { track, icons, on }  { stack: ['Top', 'Below'] }  { fan: 7 }  { eq: ['{2}', '+', '{G}'] }
import { cards } from './cards.js';
import { h, rich, pips, piece, img, icon, zoom } from './dom.js';
import { calm } from './fx.js';

// Where things are on a modern card frame, in percent: left, top, width, height.
export const PARTS = {
  name: [5.5, 4.6, 62, 6.4, 'Top left'], cost: [68, 4.6, 27, 6.4, 'Top right'], art: [7, 11.6, 86, 44, 'Picture'],
  type: [5.5, 56, 76, 6.2, 'Middle line'], text: [6.5, 62.8, 87, 25.4, 'Lower box'], pt: [76.5, 88.8, 18.5, 6.4, 'Bottom right corner'],
};
export const place = (el, p) => { const [l, t, w, x] = PARTS[p]; el.style.left = `${l}%`; el.style.top = `${t}%`; el.style.width = `${w}%`; el.style.height = `${x}%`; return el; };

const PROPS = ['deck', 'grave', 'exile', 'table', 'coin', 'ring', 'poison', 'chat', 'token'];
export const cast = (name, attrs = {}) => h('img', { src: `/img/cast/${name}.webp`, alt: '', width: 480, height: 480, decoding: 'async', draggable: 'false', ...attrs });
const thing = name => PROPS.includes(name) || /^(rook|you|rival)-/.test(name) ? cast(name) : piece(name);
const asCard = c => typeof c === 'string' ? { n: c } : c;
const isCard = c => !!cards[c?.n || c];
const list = x => x === undefined ? null : [].concat(x);

function realCard(raw) {
  const c = asCard(raw);
  return h('button', { type: 'button', class: `fcard${c.tapped ? ' is-tapped' : ''}`, 'aria-label': `${c.n}${c.note ? `, ${c.note}` : ''}. Look closer`, onclick: () => zoom(c.n) }, img(c.n, { alt: '' }));
}
const OPS = { '>': 'arrow', '+': '+', '=': '=', '−': '−' };
const op = x => h('span', { class: `op${x === '>' ? ' op-arrow' : ''}`, 'aria-hidden': 'true' }, x === '>' ? icon('arrow') : OPS[x]);

function items({ items: all, on }) {
  const lit = list(on);
  let i = -1;
  const count = all.filter(x => typeof x !== 'string').length;
  // Four or more pieces wrap onto two rows on a narrow screen.
  const el = h('div', { class: `items${count === 1 ? ' solo' : count > 3 && count === all.length ? ' many' : ''}`, vars: { '--m': count === 4 ? 2 : 3 } }, all.map(x => {
    if (typeof x === 'string') return op(x);
    const [what, label, tone] = x;
    i++;
    const pic = isCard(what) ? realCard(what)
      : what[0] === '#' ? h('span', { class: `txt${what.length > 4 ? ' long' : ''}` }, rich(what.slice(1)))
        : what[0] === '{' ? h('span', { class: 'mana' }, pips(what)) : thing(what);
    return h('div', { class: `item${isCard(what) ? ' has-card' : ''}${lit && !lit.includes(i) ? ' dim' : ''}${tone ? ` ${tone}` : ''}`, vars: { '--i': i } }, h('span', { class: 'pic' }, pic), label && h('span', { class: 'tag' }, rich(label)));
  }));
  el.style.setProperty('--n', all.reduce((n, x) => n + (typeof x === 'string' ? 0.42 : isCard(x[0]) && !x[0].tapped ? 0.86 : 1), 0));
  return el;
}

function row({ cards: all }) {
  const el = h('div', { class: 'fcards' }, all.map((c, i) => c === '>' ? op(c) : h('div', { class: `item has-card${c.tapped ? ' wide' : ''}`, vars: { '--i': i } }, realCard(c), c.note && h('span', { class: 'tag' }, rich(c.note)))));
  el.style.setProperty('--n', all.reduce((n, c) => n + (c === '>' ? 0.42 : c.tapped ? 1.4 : 1), 0));
  if (all.some(c => c.note)) el.classList.add('noted');
  return el;
}

// What one part of a card is saying, drawn big next to it
function decode(name, part, big) {
  const c = cards[name];
  if (big) return h('span', { class: 'big-text' }, rich(big));
  if (part === 'name') return h('span', { class: 'big-text' }, name);
  if (part === 'cost') return h('span', { class: 'big-mana' }, pips(c.cost));
  if (part === 'type') return h('span', { class: 'big-text' }, c.type.split(' — ')[0].replace('Legendary ', ''));
  if (part === 'pt' && c.pt) return h('span', { class: 'big-pt' }, h('span', {}, piece('sword'), c.pt[0]), h('span', {}, piece('shield'), c.pt[1]));
  return null;
}
function oneCard(spec, { onPart, parts = [] }) {
  let now = spec;
  const ring = h('span', { class: 'ring' });
  const tour = parts.length > 2;
  const face = tour ? h('div', { class: 'fcard' }, img(spec.card)) : realCard(spec.card);
  const spots = tour ? parts.map(p => place(h('button', { type: 'button', class: 'spot', 'aria-label': PARTS[p][4], onclick: () => onPart(p) }), p)) : [];
  const side = h('div', { class: 'side' });
  const el = h('div', { class: 'one' }, h('div', { class: 'item has-card' }, face, ring, spots), side);
  const draw = () => {
    ring.hidden = !now.hl;
    if (now.hl) place(ring, now.hl);
    const d = now.hl && decode(now.card, now.hl, now.big);
    side.replaceChildren(...(d ? [d] : []));
    el.classList.toggle('alone', !d && !tour);
  };
  draw();
  // The next picture is often the same card with another part picked out, so the ring just moves.
  el.update = next => { if (next.card !== now.card) return false; now = next; draw(); return true; };
  return el;
}

function duel({ duel: end, from = end, with: hit, you = 'talk', rival = 'talk' }) {
  const life = from.map(n => h('b', {}, String(n)));
  const side = (who, i, pose, label) => h('div', { class: `player ${who}` }, h('span', { class: 'face' }, cast(`${who}-${pose}`)), h('span', { class: 'life' }, piece('heart'), life[i]), h('span', { class: 'tag' }, label));
  const loser = end[1] < from[1] ? 1 : end[0] < from[0] ? 0 : -1;
  const lost = loser >= 0 ? from[loser] - end[loser] : 0;
  const el = h('div', { class: `duel${loser === 1 ? ' hit-rival' : loser === 0 ? ' hit-you' : ''}` }, side('you', 0, you, 'You'),
    h('div', { class: 'between' }, hit ? realCard(hit) : lost ? piece('sword') : h('span', { class: 'versus' }, 'vs'), lost > 0 && h('span', { class: 'lost' }, `−${lost}`)), side('rival', 1, rival, 'Opponent'));
  const land = () => life.forEach((b, i) => { b.textContent = end[i]; });
  if (calm.matches || !lost) land(); else setTimeout(land, 750);
  return el;
}

function fight({ fight: pair, at = 3, word }) {
  const [a, b] = pair.map(n => cards[n].pt);
  const dies = [b[0] >= a[1], a[0] >= b[1]];
  if (dies[1] && /^first strike/i.test(cards[pair[0]].text)) dies[0] = false;
  const side = i => h('div', { class: 'item has-card' }, realCard(pair[i]), at > 2 ? h('span', { class: `tag ${dies[i] ? 'bad' : 'good'}` }, dies[i] ? 'Dies' : 'Lives') : h('span', { class: 'tag' }, word || (i ? 'Blocking' : 'Attacking')));
  return h('div', { class: 'fight' }, side(0), h('div', { class: 'blows' }, at < 2 ? piece('sword')
    : [h('span', { class: 'blow' }, h('b', {}, a[0]), icon('arrow')), h('span', { class: 'blow ret' }, icon('arrow'), h('b', {}, b[0]))]), side(1));
}

const ZONES = [['stack', 'stack', 'The stack'], ['exile', 'exile', 'Exile'], ['battlefield', 'table', 'Battlefield'], ['library', 'deck', 'Library'], ['graveyard', 'grave', 'Graveyard'], ['hand', 'hand', 'Hand']];
const zones = ({ zones: on }) => h('div', { class: 'zones' }, ZONES.map(([id, pic, label]) => h('div', { class: `zone z-${id}${list(on).includes(id) ? ' lit' : ''}` }, thing(pic), h('span', { class: 'tag' }, label))));

function track({ track: names, icons, on }) {
  const lit = list(on) || names.map((_, i) => i);
  return h('div', { class: 'track', vars: { '--n': names.length } }, names.map((n, i) => h('div', { class: `stop${lit.includes(i) ? ' lit' : ''}` }, h('span', { class: 'disc' }, thing(icons[i])), h('span', { class: 'tag' }, n))));
}
const turn = ({ turn: on }) => track({ track: ['Begin', 'Main', 'Combat', 'Main', 'End'], icons: ['sun', 'card', 'sword', 'card', 'moon'], on });

const stack = ({ stack: all }) => h('div', { class: 'pile', vars: { '--n': all.length } }, all.map((c, i) => h('div', { class: 'item has-card', vars: { '--i': i } }, all.length > 1 && h('span', { class: 'nth' }, String(i + 1)), realCard(c), h('span', { class: 'tag' }, all.length < 2 ? 'Waiting' : i ? 'Then this' : 'Happens first'))));

const fan = ({ fan: n }) => h('div', { class: 'backs', vars: { '--n': n } }, Array.from({ length: n }, (_, i) => h('span', { class: 'cback', vars: { '--r': `${(i - (n - 1) / 2) * 7}deg`, '--y': `${(i - (n - 1) / 2) ** 2 * 1.6}%`, '--i': i } }, piece('gem'))));

const eq = ({ eq: all }) => h('div', { class: 'eq', vars: { '--n': all.reduce((n, x) => n + (x[0] === '{' ? 2.4 : x.length + 1.6), 0) } }, all.map(x => OPS[x] ? op(x) : h('span', { class: 'term' }, rich(x))));

const KINDS = { items, cards: row, card: oneCard, duel, fight, zones, turn, track, stack, fan, eq };
export function figure(spec, opts = {}) {
  const kind = Object.keys(KINDS).find(k => k in spec);
  const el = KINDS[kind](spec, opts);
  el.classList.add('fig');
  return el;
}

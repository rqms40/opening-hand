// Each exercise returns { el, ready(), check(), reveal(ok), auto }.
// ready: can the answer be checked yet. check: is it right. reveal: show the right answer.
import { cards } from './cards.js';
import { h, rich, pip, pips, img, icon, zoom, shuffle } from './dom.js';
import { sound } from './fx.js';

const asCard = c => typeof c === 'string' ? { n: c } : c;
const press = (el, on) => el.setAttribute('aria-pressed', String(!!on));

function caption(c) {
  const d = cards[c.n];
  return h('span', { class: 'cap' },
    h('span', { class: 'cap-name' }, c.n),
    h('span', { class: 'cap-row' }, d.cost && pips(d.cost), d.pt && h('b', {}, d.pt.join('/')), d.loyalty && h('b', {}, `Loyalty ${d.loyalty}`)),
    c.note && h('span', { class: 'cap-note' }, c.note));
}
function viewCard(raw) {
  const c = asCard(raw);
  return h('button', { type: 'button', class: `tile${c.tapped ? ' is-tapped' : ''}`, 'aria-label': `${c.n}${c.note ? `, ${c.note}` : ''}. Look closer`, onclick: () => zoom(c.n) }, h('span', { class: 'tile-img' }, img(c.n, { alt: '' })), caption(c));
}
export function rowsView(rows, make = viewCard) {
  let i = 0;
  const total = rows.reduce((n, r) => n + r[1].length, 0);
  // Small line-ups sit side by side, so attackers and blockers can be compared without scrolling.
  const join = rows.length > 1 && total < 4;
  return h('div', { class: join ? `rows join t${total}` : 'rows' }, rows.map(([label, list], r) => h('div', { class: `row n${Math.min(list.length, 7)}` }, label && h('p', { class: 'row-label' }, rich(label)), h('div', { class: 'row-cards' }, list.map(c => make(c, i++, r))))));
}

// Where things are on a modern card frame, in percent: left, top, width, height.
const PARTS = {
  name: [5.5, 4.6, 62, 6.4, 'Top left'], cost: [68, 4.6, 27, 6.4, 'Top right'], art: [7, 11.6, 86, 44, 'Picture'],
  type: [5.5, 56, 76, 6.2, 'Middle line'], text: [6.5, 62.8, 87, 25.4, 'Lower box'], pt: [76.5, 88.8, 18.5, 6.4, 'Bottom right corner'],
};
const place = (el, p) => { const [l, t, w, x] = PARTS[p]; el.style.left = `${l}%`; el.style.top = `${t}%`; el.style.width = `${w}%`; el.style.height = `${x}%`; return el; };

function learn(s) {
  const big = s.card && h('div', { class: 'big-card' }, h('button', { type: 'button', class: 'big-btn', 'aria-label': `${s.card}. Look closer`, onclick: () => zoom(s.card) }, img(s.card, { alt: '' })), s.hl && place(h('span', { class: 'ring' }), s.hl));
  return { el: h('div', { class: `learn${big ? ' has-card' : ''}` }, h('div', { class: 'prose' }, s.p.map(p => h('p', {}, rich(p)))), big, s.rows && rowsView(s.rows)), ready: () => true, check: () => true, reveal() {}, passive: true };
}

function ask(s, changed) {
  let at = -1;
  const list = s.tf ? ['True', 'False'] : s.keep ? s.opts : shuffle(s.opts);
  const btns = list.map((o, i) => h('button', { type: 'button', class: 'opt', 'aria-pressed': 'false', onclick: () => { at = i; sound('tap'); btns.forEach((b, j) => press(b, i === j)); changed(); } }, h('span', {}, rich(o))));
  return {
    el: h('div', {}, s.rows && rowsView(s.rows), h('div', { class: `opts${list.length === 2 && list.every(o => o.length < 18) ? ' two' : ''}` }, btns)),
    ready: () => at >= 0, check: () => list[at] === s.opts[0], keys: btns,
    reveal() { btns.forEach((b, i) => { b.disabled = true; if (list[i] === s.opts[0]) b.classList.add('good'); else if (i === at) b.classList.add('bad'); }); },
  };
}

function spot(s, changed) {
  let at = null;
  const parts = Object.keys(PARTS).filter(p => p !== 'pt' || cards[s.card].pt);
  const btns = parts.map(p => place(h('button', { type: 'button', class: 'spot', 'aria-pressed': 'false', 'aria-label': PARTS[p][4], onclick: () => { at = p; sound('tap'); btns.forEach((b, j) => press(b, parts[j] === p)); changed(); } }), p));
  return {
    el: h('div', { class: 'big-card spots' }, img(s.card), btns),
    ready: () => at !== null, check: () => at === s.part,
    reveal() { btns.forEach((b, i) => { b.disabled = true; if (parts[i] === s.part) b.classList.add('good'); else if (parts[i] === at) b.classList.add('bad'); }); },
  };
}

function order(s, changed) {
  const mixed = shuffle(s.items);
  if (mixed.every((x, i) => x === s.items[i])) mixed.reverse();
  const chosen = [];
  const out = h('ol', { class: 'slots', 'aria-label': 'Your order' });
  const pool = h('div', { class: 'pool' });
  let locked = false;
  const draw = () => {
    out.replaceChildren(...s.items.map((_, i) => h('li', { class: chosen[i] ? 'full' : '' }, chosen[i]
      ? h('button', { type: 'button', class: `opt${locked ? chosen[i] === s.items[i] ? ' good' : ' bad' : ''}`, disabled: locked, 'aria-label': `${chosen[i]}, take it back`, onclick: () => { sound('tap'); chosen.splice(i, 1); draw(); changed(); } }, h('span', {}, chosen[i]))
      : h('span', { class: 'slot' }))));
    pool.replaceChildren(...mixed.filter(x => !chosen.includes(x)).map(x => h('button', { type: 'button', class: 'opt', onclick: () => { sound('tap'); chosen.push(x); draw(); changed(); (pool.querySelector('button') || out.querySelector('button'))?.focus({ preventScroll: true }); } }, h('span', {}, x))));
  };
  draw();
  return {
    el: h('div', {}, s.stack && rowsView([['Cast in this order', [...s.items].reverse()]]), h('p', { class: 'hint' }, s.stack ? 'Tap what happens first, then what happens next.' : 'Tap them in order.'), out, pool),
    ready: () => chosen.length === s.items.length, check: () => chosen.every((x, i) => x === s.items[i]),
    reveal(ok) { locked = true; draw(); if (!ok) pool.replaceChildren(h('div', { class: 'fix' }, h('p', {}, 'The right order'), h('ol', {}, s.items.map(x => h('li', {}, x))))); },
  };
}

function match(s, changed, submit) {
  let left = null, right = null, done = 0, slips = 0;
  const say = h('p', { class: 'sr', 'aria-live': 'polite' });
  const make = (text, side, pair) => {
    const b = h('button', { type: 'button', class: 'opt', 'aria-pressed': 'false', onclick: () => tap(b) }, h('span', {}, rich(text)));
    return Object.assign(b, { side, pair });
  };
  const L = shuffle(s.pairs.map(([a], i) => make(a, 0, i)));
  const R = shuffle(s.pairs.map(([, b], i) => make(b, 1, i)));
  function tap(b) {
    sound('tap');
    if (b.side === 0) { left = left === b ? null : b; L.forEach(x => press(x, x === left)); }
    else { right = right === b ? null : b; R.forEach(x => press(x, x === right)); }
    if (!left || !right) return;
    const [a, c] = [left, right];
    left = right = null;
    press(a, false); press(c, false);
    if (a.pair === c.pair) {
      done++;
      sound('mana');
      for (const x of [a, c]) { x.disabled = true; x.classList.add('good'); x.append(h('span', { class: 'pair', 'aria-hidden': 'true' }, String(done))); }
      say.textContent = 'That’s a pair.';
      if (done === s.pairs.length) submit(); else L.find(x => !x.disabled)?.focus({ preventScroll: true });
    } else {
      slips++;
      say.textContent = 'Those don’t go together.';
      for (const x of [a, c]) { x.classList.remove('no'); void x.offsetWidth; x.classList.add('no'); }
    }
  }
  return { el: h('div', {}, h('p', { class: 'hint' }, 'Tap one on the left, then its partner on the right.'), h('div', { class: 'match' }, h('div', {}, L), h('div', {}, R)), say), ready: () => done === s.pairs.length, check: () => slips < 2, reveal() {}, auto: true };
}

const MAKES = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };
export function payment(cost, lands) {
  const need = [...cost.matchAll(/\{(.+?)\}/g)].map(m => m[1]);
  const have = lands.map(l => MAKES[l]);
  const total = need.reduce((n, x) => n + (/^\d+$/.test(x) ? +x : 1), 0);
  for (const c of need.filter(x => !/^\d+$/.test(x))) { const i = have.indexOf(c); if (i < 0) return have.length < total ? 'few' : 'color'; have.splice(i, 1); }
  return lands.length < total ? 'few' : lands.length > total ? 'many' : 'ok';
}
function pay(s, changed) {
  const on = new Set();
  const pool = h('p', { class: 'mana-pool', 'aria-live': 'polite' });
  const draw = () => { pool.replaceChildren('Your mana: ', ...(on.size ? [...on].map(i => pip(MAKES[s.lands[i]])) : ['none yet'])); };
  const btns = s.lands.map((l, i) => h('button', { type: 'button', class: 'land', 'aria-pressed': 'false', 'aria-label': l, onclick: () => { on.has(i) ? on.delete(i) : on.add(i); sound(on.has(i) ? 'mana' : 'tap'); press(btns[i], on.has(i)); draw(); changed(); } }, img(l, { alt: '' })));
  draw();
  const result = () => payment(cards[s.card].cost, [...on].map(i => s.lands[i]));
  return {
    el: h('div', { class: 'pay' }, h('div', { class: 'pay-card' }, viewCard(s.card)), h('div', {}, pool, h('div', { class: 'lands' }, btns))),
    ready: () => on.size > 0, check: () => result() === 'ok',
    reveal() { btns.forEach(b => { b.disabled = true; }); },
    why: () => ({ few: 'That isn’t enough mana. ', many: 'You tapped more than you need. ', color: 'The colors don’t match the cost. ' }[result()] || ''),
  };
}

function pick(s, changed) {
  const on = new Set();
  let none = false;
  const btns = [];
  const pickCard = (raw, i, r) => {
    const c = asCard(raw);
    if (r < (s.from || 0)) return viewCard(raw);
    const b = h('button', { type: 'button', class: `tile pickable${c.tapped ? ' is-tapped' : ''}`, 'aria-pressed': 'false', onclick: () => {
      sound('tap');
      if (!s.multi) on.clear();
      on.has(i) ? on.delete(i) : on.add(i);
      none = false; sync(); changed();
    } }, h('span', { class: 'tile-img' }, img(c.n, { alt: '' })), caption(c));
    b.idx = i;
    btns.push(b);
    return h('div', { class: 'tile-wrap' }, b, h('button', { type: 'button', class: 'look', 'aria-label': `Look closer at ${c.n}`, onclick: () => zoom(c.n) }, icon('search')));
  };
  const noneBtn = s.multi && h('button', { type: 'button', class: 'opt none', 'aria-pressed': 'false', onclick: () => { sound('tap'); none = !none; on.clear(); sync(); changed(); } }, h('span', {}, 'None of them'));
  const sync = () => { btns.forEach(b => press(b, on.has(b.idx))); if (noneBtn) press(noneBtn, none); };
  return {
    el: h('div', {}, s.side && h('div', { class: 'side-card' }, viewCard(s.side)), s.multi && h('p', { class: 'hint' }, 'Pick every one that fits.'), rowsView(s.rows, pickCard), noneBtn),
    ready: () => on.size > 0 || none, check: () => on.size === s.a.length && s.a.every(i => on.has(i)),
    reveal() {
      btns.forEach(b => { b.disabled = true; if (s.a.includes(b.idx)) b.classList.add('good'); else if (on.has(b.idx)) b.classList.add('bad'); });
      if (noneBtn) { noneBtn.disabled = true; if (!s.a.length) noneBtn.classList.add('good'); else if (none) noneBtn.classList.add('bad'); }
    },
  };
}

function num(s, changed) {
  let v = s.start, touched = false;
  const out = h('output', { class: 'num', 'aria-live': 'polite' }, String(v));
  const step = d => { sound('tap'); v = Math.max(0, Math.min(40, v + d)); touched = true; out.textContent = v; changed(); };
  const minus = h('button', { type: 'button', class: 'round', 'aria-label': 'One less', onclick: () => step(-1) }, '−');
  const plus = h('button', { type: 'button', class: 'round', 'aria-label': 'One more', onclick: () => step(1) }, '+');
  return {
    el: h('div', {}, s.rows && rowsView(s.rows), h('div', { class: 'stepper' }, minus, out, plus)),
    ready: () => touched, check: () => v === s.a,
    reveal(ok) { minus.disabled = plus.disabled = true; out.classList.add(ok ? 'good' : 'bad'); },
    why: () => v === s.a ? '' : `It’s ${s.a}. `,
  };
}

export const make = { learn, ask, spot, order, match, pay, pick, num };

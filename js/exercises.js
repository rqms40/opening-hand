// Each exercise returns { el, ready(), check(), reveal(ok), auto }.
// ready: can the answer be checked yet. check: is it right. reveal: show the right answer.
import { cards } from './cards.js';
import { PARTS, place, figure, cast } from './figures.js';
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
  return h('div', { class: join ? `rows join t${total}` : 'rows', vars: { '--t': total } }, rows.map(([label, list], r) => h('div', { class: `row n${Math.min(list.length, 7)}` }, label && h('p', { class: 'row-label' }, rich(label)), h('div', { class: 'row-cards' }, list.map(c => make(c, i++, r))))));
}

const picture = s => s.fig && h('div', { class: 'art art-small' }, figure(s.fig));

// An explanation, a little at a time: one picture and one line from Rook, then the next.
function learn(s) {
  let k = -1, fig = null;
  const art = h('div', { class: 'art' });
  const line = h('p', { class: 'line', 'aria-live': 'polite' });
  const guide = cast('rook-talk', { class: 'rook' });
  const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, s.beats.map(() => h('i')));
  const parts = card => s.beats.filter(b => b[1].card === card && b[1].hl).map(b => b[1].hl);
  function go(to) {
    k = to;
    const [text, spec, pose = k ? 'talk' : 'point'] = s.beats[k];
    if (!fig?.update?.(spec)) { fig = figure(spec, { parts: parts(spec.card), onPart: p => { sound('tap'); go(s.beats.findIndex(b => b[1].hl === p)); el.dispatchEvent(new Event('beat')); } }); art.replaceChildren(fig); }
    line.replaceChildren(...rich(text));
    guide.hidden = pose === null;
    guide.src = `/img/cast/rook-${pose || 'talk'}.webp`;
    if (guide.isConnected && guide.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) guide.animate([{ transform: 'scale(1.06, .92)' }, { transform: 'translateY(-10%) scale(.97, 1.05)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    [...dots.children].forEach((d, i) => { d.className = i === k ? 'now' : i < k ? 'on' : ''; });
  }
  const el = h('div', { class: 'learn' }, art, h('div', { class: 'say' }, guide, h('div', { class: 'bubble' }, h('h1', { tabindex: '-1' }, rich(s.h)), line, s.beats.length > 1 && dots)));
  go(0);
  return { el, ready: () => true, check: () => true, reveal() {}, passive: true, titled: true,
    more: () => k < s.beats.length - 1 && (go(k + 1), true), back: () => k > 0 && (go(k - 1), true), first: () => k === 0 };
}

function ask(s, changed) {
  let at = -1;
  const list = s.tf ? ['True', 'False'] : s.keep ? s.opts : shuffle(s.opts);
  const btns = list.map((o, i) => h('button', { type: 'button', class: 'opt', 'aria-pressed': 'false', onclick: () => { at = i; sound('tap'); btns.forEach((b, j) => press(b, i === j)); changed(); } }, h('span', {}, rich(o))));
  return {
    el: h('div', { class: s.rows && s.rows.flatMap(r => r[1]).length < 3 ? 'beside' : null }, picture(s), s.rows && rowsView(s.rows), h('div', { class: `opts${list.length === 2 && list.every(o => o.length < 18) ? ' two' : ''}` }, btns)),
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

// Tap the items in order. Each tap gives the next number, and tapping again takes it back.
function order(s, changed) {
  const mixed = shuffle(s.items);
  if (mixed.every((x, i) => x === s.items[i])) mixed.reverse();
  const chosen = [];
  const btns = mixed.map(x => h('button', { type: 'button', class: 'opt', onclick: () => { sound('tap'); const at = chosen.indexOf(x); if (at < 0) chosen.push(x); else chosen.splice(at, 1); draw(); changed(); } }, h('span', {}, x)));
  const draw = () => btns.forEach((b, i) => { const at = chosen.indexOf(mixed[i]); b.dataset.n = at < 0 ? '' : at + 1; press(b, at >= 0); b.setAttribute('aria-label', at < 0 ? mixed[i] : `${mixed[i]}, number ${at + 1}. Take it back`); });
  const pool = h('div', { class: 'pool' }, btns);
  draw();
  return {
    el: h('div', { class: s.stack ? 'with-stack' : null }, s.stack && rowsView([['Cast in this order', [...s.items].reverse()]]), h('div', {}, h('p', { class: 'hint' }, s.stack ? 'Tap what happens first, then what happens next.' : 'Tap them in order.'), pool)),
    ready: () => chosen.length === s.items.length, check: () => chosen.every((x, i) => x === s.items[i]), keys: btns,
    // Afterwards the list sorts itself into the right order.
    reveal() { btns.forEach((b, i) => { b.disabled = true; b.dataset.n = s.items.indexOf(mixed[i]) + 1; b.classList.add(chosen.indexOf(mixed[i]) === s.items.indexOf(mixed[i]) ? 'good' : 'bad'); }); pool.append(...s.items.map(x => btns[mixed.indexOf(x)])); },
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
    el: h('div', { class: s.side ? 'with-side' : null }, s.side && h('div', { class: 'side-card' }, viewCard(s.side)), h('div', {}, s.multi && h('p', { class: 'hint' }, 'Pick every one that fits.'), rowsView(s.rows, pickCard), noneBtn)),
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
    el: h('div', {}, picture(s), s.rows && rowsView(s.rows), h('div', { class: 'stepper' }, minus, out, plus)),
    ready: () => touched, check: () => v === s.a,
    reveal(ok) { minus.disabled = plus.disabled = true; out.classList.add(ok ? 'good' : 'bad'); },
    why: () => v === s.a ? '' : `It’s ${s.a}. `,
  };
}

// A question about you, not about Magic. There's no wrong answer.
function choose(s, changed, submit) {
  return { el: h('div', { class: 'choices' }, s.opts.map(([pic, text, then]) => h('button', { type: 'button', class: 'choice', onclick: () => { sound('tap'); if (then) then(); else submit(); } }, h('span', { class: 'choice-pic' }, cast(pic)), h('span', {}, text)))), ready: () => true, check: () => true, reveal() {}, passive: true, auto: true };
}

export const make = { learn, choose, ask, spot, order, match, pay, pick, num };

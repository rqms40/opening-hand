import { units, lessons, lessonById, stepById, questions } from './course/index.js';
import { welcome } from './course/welcome.js';
import { words } from './words.js';
import { h, rich, icon, piece, zoom, shuffle, img, printed } from './dom.js';
import { explain } from './explain.js';
import { session, soundButtons } from './session.js';
import { hand } from './hand.js';
import { cast } from './figures.js';
import { sound, sparks, ambience } from './fx.js';
import { find, random, examples } from './lookup.js';
import { turner } from './turner.js';
import * as store from './store.js';

const main = document.querySelector('main');
// One color for each world. js/world.js has the sky, style.css has the text and tables.
const COLORS = ['gold', 'forest', 'sea', 'dusk', 'ember', 'marsh', 'storm', 'night'];
units.forEach((u, i) => { u.color = COLORS[i]; });
let running = null;

const link = (href, cls, ...kids) => h('a', { href, class: cls }, ...kids);
const nextLesson = () => lessons.find(l => !store.isDone(l.id));
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function lessonCard(l, extra = '') {
  const done = store.isDone(l.id);
  const c = link(`#/lesson/${l.id}`, `lcard ${done ? 'is-done' : ''} ${extra}`,
    h('span', { class: 'lcard-art', 'data-color': l.unit.color }, piece(l.icon)),
    h('span', { class: 'lcard-title' }, l.title),
    done && h('span', { class: 'lcard-tick' }, icon('check'), h('span', { class: 'sr' }, 'Done')));
  c.dataset.title = l.title;
  return c;
}

/* The map */
const canvas = document.querySelector('#sky');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let world = null, asked = false;
// What the 3D view should be showing. It runs now, or once the 3D has loaded.
let view = null;
const show = fn => { view = fn; if (world) { world.gems(gemState()); fn(world); } };
// The page works without the 3D map: each world keeps its color, and the cards are the same.
async function loadWorld() {
  if (asked) return;
  asked = true;
  try {
    const { createWorld } = await import('./world.js');
    world = createWorld(canvas, units, calm);
    canvas.addEventListener('webglcontextlost', () => { world?.stop(); world = null; document.body.classList.remove('has-world'); });
    document.body.classList.add('has-world');
    world.gems(gemState());
    view?.(world);
    addEventListener('resize', () => world?.resize());
  } catch { /* no WebGL, or the file didn't load */ }
}
const gemState = () => { const n = nextLesson(); return units.map(u => u.lessons.map(l => store.isDone(l.id) ? 1 : l === n ? 2 : 0)); };
let near = null; // the world to come back to

const go = href => { location.hash = href; };
// Where the world is on screen, for throwing cards into it
const into = () => world && (innerWidth / innerHeight < 0.9 ? [innerWidth / 2, innerHeight * 0.5] : [innerWidth * 0.66, innerHeight * 0.42]);
function home() {
  const n = nextLesson(), done = store.doneCount(), streak = store.streak();
  const next7 = lessons.filter(l => !store.isDone(l.id)).slice(0, 7);
  const due = store.dueIds().length;
  const startCard = n && next7.indexOf(n);
  const nextButton = i => i < units.length && h('button', { type: 'button', class: 'next-world', 'aria-label': `Next world: ${units[i].title}`, 'data-color': units[i].color, onclick: () => { sound('tap'); jump(i); } }, h('span', { class: 'chip' }), h('span', {}, h('small', {}, i ? 'Next world' : 'First world'), units[i].title), icon('down'));
  const hero = h('section', { class: 'world hero', 'data-color': 'gold' }, h('div', { class: 'scene' },
    h('div', { class: 'land-copy' },
      h('h1', {}, !done ? 'Learn to play Magic: The\u00a0Gathering' : n ? 'It’s your turn' : 'You know how to play'),
      h('p', {}, !done ? 'Eight worlds, 37 short lessons, real cards. Start knowing nothing and finish ready for your first game. It’s free, with no account.'
        : n ? `${done} of ${lessons.length} lessons done.${streak > 1 ? ` That’s ${streak} days in a row.` : ''}` : 'All the lessons are done. Now go and play somebody.'),
      h('p', { class: 'land-act' },
        !done && cast('rook-hi', { class: 'rook' }),
        n ? link(done ? `#/lesson/${n.id}` : '#/welcome', 'btn big', done ? `Continue: ${n.title}` : 'Start here') : link('#/first-game', 'btn big', 'Open the first game guide'),
        due > 0 && link('#/practice', 'btn quiet', `Practice ${plural(due, 'missed question')}`))),
    next7.length > 0 && hand(next7.map(l => lessonCard(l)), { start: startCard, open: go, into, hidden: true }), nextButton(0)));
  const lands = units.map((u, i) => {
    const got = u.lessons.filter(l => store.isDone(l.id)).length, all = u.lessons.length;
    const at = u.lessons.findIndex(l => !store.isDone(l.id));
    return h('section', { class: 'world', 'data-color': u.color, id: u.id, 'aria-labelledby': `t-${u.id}` }, h('div', { class: 'scene' },
      h('div', { class: 'land-copy' }, h('h2', { id: `t-${u.id}` }, u.title), h('p', {}, u.blurb),
        got < all ? h('p', { class: 'land-act' }, got > 0 && h('span', { class: 'land-got' }, `${got} of ${all} lessons done`), link(`#/quiz/${u.id}`, 'plain', 'Know this already? Take the quiz')) : h('p', { class: 'land-got' }, icon('check'), 'All lessons done')),
      hand(u.lessons.map(l => lessonCard(l, l === n ? 'is-next' : '')), { start: Math.max(0, at), open: go, into }), nextButton(i + 1)));
  });
  // The page jumps and the camera does the flying.
  const jump = i => scrollTo({ top: lands[i].offsetTop, behavior: 'instant' });
  const rail = h('nav', { class: 'rail', 'aria-label': 'Worlds' }, units.map((u, i) => {
    const got = u.lessons.filter(l => store.isDone(l.id)).length / u.lessons.length;
    return h('button', { type: 'button', 'data-color': u.color, onclick: () => { sound('tap'); jump(i); } }, h('span', { class: 'chip' }, h('span', { vars: { '--got': got } })), h('span', { class: 'rail-name' }, u.title));
  }));
  const el = h('div', { class: 'map' }, hero, lands, rail);

  const all = [hero, ...lands];
  let tops = [], tick = 0, at = -1;
  const measure = () => { tops = all.map(s => s.offsetTop); };
  // Scrolling picks a world. Only one scene is on screen at a time, so every resting point is a finished picture.
  const place = jumped => {
    tick = 0;
    const y = scrollY; let i = 0;
    while (i < tops.length - 1 && tops[i + 1] <= y) i++;
    const size = (tops[i + 1] ?? tops[i] + all[i].offsetHeight) - tops[i], p = i + Math.max(0, (y - tops[i]) / size);
    const now = Math.min(all.length - 1, Math.round(p)), lean = Math.max(-0.5, Math.min(0.5, p - now));
    el.style.setProperty('--lean', lean);
    world?.go(now, jumped === true, lean);
    if (now === at) return;
    if (at >= 0 && jumped !== true) sound('fly');
    at = now;
    ambience(all[at].dataset.color, false);
    all.forEach((s, k) => { s.classList.toggle('on', k === at); s.classList.toggle('past', k < at); });
    document.body.dataset.color = all[at].dataset.color;
    [...rail.children].forEach((b, k) => { if (k === at - 1) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  };
  const scrolled = () => { tick ||= requestAnimationFrame(place); };
  const sized = () => { measure(); place(); };
  // Tabbing to a card in another world takes you there.
  el.addEventListener('focusin', e => { const k = all.indexOf(e.target.closest('.world')); if (k >= 0 && k !== at) scrollTo({ top: tops[k], behavior: 'instant' }); });
  addEventListener('scroll', scrolled, { passive: true });
  addEventListener('resize', sized);
  // Move the mouse to look around. Drag a world to turn it, or poke it to make it jump.
  let held = null, from = 0;
  el.addEventListener('pointermove', e => {
    if (held !== null) { world?.turn(e.clientX - held); held = e.clientX; }
  });
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && e.target.classList.contains('scene')) { held = from = e.clientX; el.classList.add('turning'); e.preventDefault(); } });
  const free = e => {
    if (held !== null && Math.abs(e.clientX - from) < 5 && world) { world.hop(Math.max(0, at - 1)); sound('hop'); sparks(e.clientX, e.clientY, 12, 0.7); }
    held = null; el.classList.remove('turning'); };
  addEventListener('pointerup', free);
  leave = () => { removeEventListener('scroll', scrolled); removeEventListener('resize', sized); removeEventListener('pointerup', free); };
  ready = () => {
    measure();
    if (near !== null) { scrollTo(0, tops[near + 1]); near = null; }
    place(true);
    show(w => { w.go(Math.max(0, at), !w.ready); w.map(); });
    loadWorld();
  };
  return el;
}
let leave = null, ready = null;

function start(opts) {
  running?.stop();
  const i = COLORS.indexOf(opts.color);
  // The lesson happens inside its world. Every step looks at it from another side, and it jumps when you're right.
  running = session({ ...opts, onStep: k => show(w => w.inside(i, k)), onRight: () => world?.hop(i) });
  ambience(opts.color, true);
  document.body.classList.add('inside');
  document.body.classList.add('in-session');
  document.body.dataset.color = opts.color;
  return running.el;
}

function finishView({ title, text, lesson, unit = lesson?.unit, won = true, actions, gems = true }) {
  const n = nextLesson();
  running?.stop(); running = null;
  const i = unit ? units.indexOf(unit) : -1;
  if (i >= 0) near = i;
  // The world you just played in comes back, and the gem you earned lights up on its card.
  const over = i >= 0 && won && world;
  const flip = lesson && !over && h('div', { class: 'flip', 'aria-hidden': 'true' }, h('div', { class: 'flip-in' }, h('div', { class: 'flip-back' }, icon('hand')), h('div', { class: 'flip-front' }, lessonCard(lesson))));
  if (flip) flip.querySelector('a').tabIndex = -1;
  const el = h('div', { class: `finish${over ? ' over-world' : ''}`, 'data-color': unit?.color || 'marsh' }, flip, h('div', { class: 'finish-box' }, cast(won ? 'rook-cheer' : 'rook-think', { class: 'rook' }), h('h1', { tabindex: '-1' }, title), h('p', {}, text),
    h('p', { class: 'finish-act' }, actions || [n && link(`#/lesson/${n.id}`, 'btn big', `Next: ${n.title}`), link('#/', `btn${n ? ' quiet' : ' big'}`, 'Back to the map')])));
  document.body.classList.toggle('on-map', !!over);
  document.body.classList.toggle('inside', !over);
  document.body.dataset.color = unit?.color || 'marsh';
  main.replaceChildren(el);
  if (over) show(w => w.finish(i, lesson ? [unit.lessons.indexOf(lesson)] : gems ? unit.lessons.map((_, k) => k) : []));
  if (won) { sound('win'); sparks(innerWidth * 0.3, innerHeight * 0.5, 40, 1.15); sparks(innerWidth * 0.7, innerHeight * 0.5, 40, 1.15); }
  scrollTo(0, 0);
  el.querySelector('h1').focus({ preventScroll: true });
}

// A short hello for new players. It ends in the first lesson.
function welcomePage() {
  document.title = 'Welcome | Opening Hand';
  const first = lessons[0], home = () => { store.meet(); near = 0; location.hash = '#/'; };
  return start({
    steps: welcome(home), color: 'gold', track: false, onLeave: home,
    onDone: () => { store.meet(); finishView({ unit: units[0], title: 'You can read a card', text: 'Cost, type, rules and strength. Every card in the game works that way.', actions: [link(`#/lesson/${first.id}`, 'btn big', `Next: ${first.title}`), link('#/', 'btn quiet', 'Back to the map')], gems: false }); },
  });
}

function lessonPage(id) {
  const l = lessonById.get(id);
  if (!l) return missing();
  // The address changes too, so the link to this lesson works when the welcome is over.
  if (l === lessons[0] && !store.hasMet()) { history.replaceState(null, '', '#/welcome'); return welcomePage(); }
  document.title = `${l.title} | Opening Hand`;
  return start({
    steps: l.steps, color: l.unit.color, onLeave: () => { near = units.indexOf(l.unit); location.hash = '#/'; },
    onDone: ({ missed, asked }) => {
      store.finish([id]);
      const s = store.streak(), whole = l.unit.lessons.every(x => store.isDone(x.id));
      finishView({ lesson: l, title: whole ? `${l.unit.title}: complete` : `${l.title}: done`, text: `${missed ? `${asked - missed} of ${asked} right the first time. The ones you missed will be waiting in Practice.` : `All ${asked} right the first time.`}${s > 1 ? ` ${s} days in a row.` : ''}` });
    },
  });
}

function quizPage(id) {
  const u = units.find(x => x.id === id);
  if (!u) return missing();
  document.title = `${u.title} quiz | Opening Hand`;
  // Take two questions from each lesson so the whole unit is covered.
  const steps = shuffle(u.lessons.flatMap(l => shuffle(l.steps.filter(s => s.t !== 'learn')).slice(0, 2)));
  return start({
    steps, color: u.color, retry: false, onLeave: () => { near = units.indexOf(u); location.hash = '#/'; },
    onDone: ({ missed, asked }) => {
      const pass = missed <= 1;
      if (pass) store.finish(u.lessons.map(l => l.id)); else store.touchDay();
      finishView(pass ? { unit: u, title: 'You know this one', text: `${asked - missed} of ${asked} right. “${u.title}” is marked as done.` }
        : { unit: u, won: false, title: 'Worth a closer look', text: `${asked - missed} of ${asked} right. You can miss one and still pass. The lessons cover all of it.`, actions: [link(`#/lesson/${(u.lessons.find(l => !store.isDone(l.id)) || u.lessons[0]).id}`, 'btn', `Start “${u.title}”`), link('#/', 'btn quiet', 'Back to the map')] });
    },
  });
}

function practicePage(kind) {
  const all = shuffle(units.flatMap(questions).filter(s => store.isDone(s.id.split('#')[0])));
  if (kind) {
    const missed = kind === 'missed';
    const ids = missed ? (store.dueIds().length ? store.dueIds() : store.missedIds()) : [];
    const steps = missed ? shuffle(ids.map(i => stepById.get(i)).filter(Boolean)).slice(0, 10) : all.slice(0, 10);
    if (!steps.length) { location.hash = '#/practice'; return h('div'); }
    document.title = 'Practice | Opening Hand';
    return start({
      steps, color: 'dusk', onLeave: () => { location.hash = '#/practice'; },
      onDone: ({ missed: m, asked }) => { store.touchDay(); finishView({ title: 'Practice done', text: `${asked - m} of ${asked} right the first time.`, actions: [link('#/practice', 'btn', 'Back to Practice'), link('#/', 'btn quiet', 'Back to the map')] }); },
    });
  }
  const due = store.dueIds().length, waiting = store.missedIds().length;
  return h('div', { class: 'page' }, h('h1', {}, 'Practice'),
    h('section', {}, h('h2', {}, 'Questions you missed'),
      waiting ? [h('p', {}, due ? `${plural(due, 'question')} ready to try again. Get each one right on three visits, a few days apart, and it’s gone for good.` : `Nothing due today. ${plural(waiting, 'question')} will come back in a few days, or you can go through them now.`), link('#/practice/missed', 'btn', due ? 'Try them again' : 'Practice them now')]
        : h('p', {}, 'None right now. When you get something wrong in a lesson, it shows up here.')),
    h('section', {}, h('h2', {}, 'Mixed practice'),
      all.length ? [h('p', {}, 'Ten questions from the lessons you’ve finished.'), link('#/practice/mixed', 'btn quiet', 'Start mixed practice')]
        : [h('p', {}, 'This opens once you’ve finished a lesson.'), link(`#/lesson/${(nextLesson() || lessons[0]).id}`, 'btn quiet', 'Start the first lesson')]));
}

function wordsPage() {
  const list = h('dl', { class: 'words' });
  const count = h('p', { class: 'sr', role: 'status' });
  const draw = q => {
    const k = q.trim().toLowerCase();
    const hits = words.filter(w => !k || w.word.toLowerCase().includes(k)).concat(k ? words.filter(w => !w.word.toLowerCase().includes(k) && w.text.toLowerCase().includes(k)) : []);
    list.replaceChildren(...(hits.length ? hits.map(w => h('div', { class: 'word' }, h('dt', {}, w.word, h('span', {}, w.kind)), h('dd', {}, h('p', {}, rich(w.text)),
      h('p', { class: 'word-links' }, w.card && h('button', { type: 'button', class: 'plain', onclick: () => zoom(w.card) }, `See ${w.card}`), link(`#/lesson/${w.lesson}`, 'plain', `Lesson: ${lessonById.get(w.lesson).title}`)))))
      : [h('div', { class: 'word' }, h('dt', {}, 'Nothing found'), h('dd', {}, 'This list covers the words a new player meets first. For a rarer one, look up the card itself.'))]));
    count.textContent = plural(hits.length, 'word');
  };
  draw('');
  return h('div', { class: 'page' }, h('h1', {}, 'Words'), h('p', {}, 'What the words on cards mean, and what players say at the table.'),
    h('label', { class: 'field' }, h('span', {}, 'Find a word'), h('input', { type: 'search', autocomplete: 'off', oninput: e => draw(e.target.value) })), count, list);
}

function lookupPage() {
  let card = null, asked = 0, busy = false;
  const what = h('div', { class: 'found-what' }), art = h('p', { class: 'credit' }), hint = h('p', { class: 'hint' });
  const problem = h('p', { class: 'problem', role: 'alert', hidden: true }), said = h('p', { class: 'sr', role: 'status' });
  const input = h('input', { type: 'search', name: 'q', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', required: true, enterkeyhint: 'search' });

  // What the side you're looking at says, and what that means
  const tell = side => {
    if (!card) return;
    const face = card.sides[side] || card.sides[0], blank = 'It has no rules text. Its numbers are all it needs.';
    const more = side ? [] : card.keywords.filter(k => k !== 'Enchant' && !words.some(w => w.word.toLowerCase() === k.toLowerCase()));
    what.replaceChildren(...[h('h2', {}, face.name), face.parts.map(p => [face.parts.length > 1 && h('h3', { class: 'part' }, p.name),
      h('h3', {}, 'What it says'), p.text ? h('div', { class: 'printed' }, printed(p.text)) : h('p', {}, p.pt ? blank : 'It has no rules text.'),
      h('h3', {}, 'What it means'), explain(p)]),
    more.length > 0 && h('p', {}, `It also has ${more.join(', ')}. The text above or the card’s Scryfall page explains ${more.length > 1 ? 'those' : 'that'}.`)].flat(9).filter(Boolean));
  };
  const hold = turner({ onSide: tell });
  const flat = h('button', { type: 'button', class: 'btn quiet', onclick: () => { tips(hold.sideways()); } }, 'Turn sideways');
  const tips = side => {
    flat.textContent = side ? 'Turn upright' : 'Turn sideways';
    hint.textContent = side ? 'In a game, sideways means the card has been used. That’s called tapping.' : card?.sides[1] ? 'This card has a second side. Turn it over to read it.' : 'Drag the card to spin it.';
  };
  const box = h('section', { class: 'found', 'aria-label': 'The card' },
    h('div', { class: 'found-img' }, hold.el, h('div', { class: 'turn-act' }, h('button', { type: 'button', class: 'btn quiet', onclick: hold.over }, 'Turn over'), flat), hint, art), what);

  async function load(get, { quiet = false } = {}) {
    const mine = ++asked;
    problem.hidden = true;
    hold.wait();
    if (!quiet) { said.textContent = 'Looking…'; if (box.getBoundingClientRect().top > innerHeight * 0.45) box.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); }
    try {
      const c = await get();
      if (mine !== asked || !await hold.show(c)) return;
      card = c;
      if (!quiet) said.textContent = `Showing ${c.name}`;
      tell(0); tips(flat.textContent === 'Turn upright');
      art.replaceChildren(c.artist ? `Art by ${c.artist}. ` : '', '™ & © Wizards of the Coast. ', h('a', { href: c.url, target: '_blank', rel: 'noopener' }, 'See it on Scryfall'));
    } catch (err) {
      if (mine !== asked) return;
      said.textContent = ''; problem.textContent = err.message; problem.hidden = false; problem.scrollIntoView({ block: 'nearest' });
      if (card) hold.show(card);
    }
  }

  const row = h('div', { class: 'picks' });
  const deal = () => {
    const names = shuffle(examples).slice(0, 6);
    row.replaceChildren(...names.map((n, i) => h('button', { type: 'button', class: 'pick', vars: { '--i': i }, onclick: () => load(() => find(n)) }, img(n, { alt: '' }), h('span', {}, n))));
    return names;
  };
  const surprise = h('button', { type: 'button', class: 'btn quiet', onclick: async () => { if (busy) return; busy = true; await load(random); busy = false; } }, 'Random card');
  const [start] = deal();
  load(() => find(start), { quiet: true });
  return h('div', { class: 'page' }, h('h1', {}, 'Look up a card'), h('p', {}, 'Find any Magic card, turn it over in your hands, and read what it does in plain words.'),
    h('form', { class: 'field-row', onsubmit: e => { e.preventDefault(); if (input.value.trim()) load(() => find(input.value)); } }, h('label', { class: 'field' }, h('span', {}, 'Card name'), input), h('button', { class: 'btn' }, 'Look up'), surprise),
    problem, said,
    h('section', { class: 'try' }, h('div', { class: 'try-top' }, h('h2', {}, 'Or try one of these'), h('button', { type: 'button', class: 'plain', onclick: () => { deal(); sound('deal', 6); } }, 'Deal six more')), row),
    box, h('p', { class: 'source' }, 'Searching and random cards need a connection. Card data comes from Scryfall.'));
}

const GUIDE = [
  ['Before you go', ['Bring a deck of at least 60 cards, with around 24 lands', 'Bring something to track life: dice, paper or your phone', 'Tell your opponent it’s one of your first games']],
  ['Setting up', ['Shuffle well, then offer your deck to your opponent to cut', 'Decide at random who goes first', 'Set both life totals to 20', 'Draw seven cards, then keep them or mulligan', 'If you go first, skip your first draw']],
  ['Each of your turns', ['Untap everything', 'Draw a card', 'Play a land', 'Check: can I win this turn?', 'Attack, if blocks would go well for you', 'Cast creatures after combat', 'Say “your turn”']],
  ['Easy to forget', ['New creatures can’t attack yet, but they can block', 'You attack the player, not their creatures', 'Damage wears off at the end of the turn', 'Discard down to seven when your turn ends', 'You can always ask to read a card']],
];
function guidePage() {
  return h('div', { class: 'page wide' }, h('h1', {}, 'Your first game'), h('p', {}, 'Keep this open at the table. Tick things off as you go.'),
    h('div', { class: 'guide' }, GUIDE.map(([title, items], g) => h('section', {}, h('h2', {}, title), h('ul', {}, items.map((t, i) => {
      const id = `${g}-${i}`;
      return h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: store.isChecked(id), onchange: e => store.setChecked(id, e.target.checked) }), h('span', {}, t)));
    }))))),
    h('p', {}, h('button', { type: 'button', class: 'btn quiet', onclick: () => { GUIDE.forEach(([, items], g) => items.forEach((_, i) => store.setChecked(`${g}-${i}`, false))); route(); } }, 'Clear the ticks')));
}

const missing = () => h('div', { class: 'page' }, h('h1', {}, 'That page isn’t here'), h('p', {}, link('#/', 'btn', 'Go to the map')));

document.querySelector('#skip').addEventListener('click', () => { const t = main.querySelector('h1'); t.tabIndex = -1; t.focus(); });

let first = true;
const PAGE_COLORS = { practice: 'dusk', words: 'sea', lookup: 'forest', 'first-game': 'night' };
function route() {
  running?.stop(); running = null;
  leave?.(); leave = ready = null;
  document.body.classList.remove('in-session');
  document.title = 'Opening Hand: learn to play Magic: The Gathering';
  const [, page = '', a, b] = location.hash.split('/');
  const el = page === '' ? home() : page === 'welcome' ? welcomePage() : page === 'lesson' ? lessonPage(`${a}/${b}`) : page === 'quiz' ? quizPage(a)
    : page === 'practice' ? practicePage(a) : page === 'words' ? wordsPage() : page === 'lookup' ? lookupPage() : page === 'first-game' ? guidePage() : missing();
  main.replaceChildren(el);
  document.body.classList.toggle('on-map', page === '');
  document.body.classList.toggle('inside', page !== '');
  if (!running && page !== '') { const c = PAGE_COLORS[page] || 'gold'; document.body.dataset.color = c; ambience(c, true); show(w => w.inside(COLORS.indexOf(c), 0)); }
  document.querySelectorAll('.site nav a').forEach(x => { if (x.getAttribute('href') === `#/${page}`) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  if (near === null || page !== '') scrollTo(0, 0);
  ready?.();
  hud();
  if (!first) { const t = main.querySelector('.on h1, .on h2') || main.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  first = false;
  if (page === 'lesson' || page === 'welcome') warm();
  if (page !== '') setTimeout(loadWorld, 350);
}
addEventListener('hashchange', route);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') world?.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });

// Lessons done, days in a row, and the sound switches
function hud() {
  const s = store.streak();
  document.querySelector('#hud').replaceChildren(...[
    h('span', { class: 'stat', title: 'Lessons done' }, icon('gem'), h('b', {}, String(store.doneCount())), h('span', { class: 'sr' }, plural(store.doneCount(), 'lesson done', 'lessons done'))),
    s > 0 && h('span', { class: 'stat', title: 'Days in a row' }, icon('flame'), h('b', {}, String(s)), h('span', { class: 'sr' }, plural(s, 'day', 'days in a row'))), ...soundButtons()].filter(Boolean));
}

document.querySelector('#reset').addEventListener('click', () => {
  if (confirm('Erase your progress on this device? This can’t be undone.')) { store.reset(); location.hash = '#/'; route(); }
});

// Offline: the service worker keeps the lessons, and fetches the card pictures once somebody starts learning.
let warmed = false;
function warm() {
  if (warmed || navigator.connection?.saveData) return;
  warmed = true;
  navigator.serviceWorker?.ready.then(r => r.active?.postMessage('pictures')).catch(() => {});
}
if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('/sw.js', { type: 'module' }).catch(() => {});

route();

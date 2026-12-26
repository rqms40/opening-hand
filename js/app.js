import { units, lessons, lessonById, stepById, questions } from './course/index.js';
import { words } from './words.js';
import { h, rich, icon, zoom, shuffle } from './dom.js';
import { session } from './session.js';
import { find } from './lookup.js';
import * as store from './store.js';

const main = document.querySelector('main');
const COLORS = ['yellow', 'green', 'sky', 'red', 'violet', 'pink', 'blue', 'ink'];
units.forEach((u, i) => { u.color = COLORS[i]; });
let running = null;

const link = (href, cls, ...kids) => h('a', { href, class: cls }, ...kids);
const nextLesson = () => lessons.find(l => !store.isDone(l.id));
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function lessonCard(l, extra = '') {
  const done = store.isDone(l.id);
  return link(`#/lesson/${l.id}`, `lcard ${done ? 'is-done' : ''} ${extra}`,
    h('span', { class: 'lcard-art', 'data-color': l.unit.color }, icon(l.icon)),
    h('span', { class: 'lcard-title' }, l.title),
    done && h('span', { class: 'lcard-tick' }, icon('check'), h('span', { class: 'sr' }, 'Done')));
}

function home() {
  const n = nextLesson(), done = store.doneCount(), streak = store.streak();
  const hand = lessons.filter(l => !store.isDone(l.id)).slice(0, 7);
  const mid = (hand.length - 1) / 2;
  const due = store.dueIds().length;
  return h('div', {},
    h('section', { class: `hero${hand.length ? '' : ' no-hand'}` },
      h('div', { class: 'hero-copy' },
        h('h1', {}, !done ? 'Learn to play Magic: The\u00a0Gathering' : n ? 'Your next lesson is in your hand' : 'You know how to play'),
        h('p', {}, !done ? 'Short lessons with real cards, from “what’s mana?” to your first real game. Free, and there’s no account.'
          : n ? `${done} of ${lessons.length} lessons done.${streak > 1 ? ` That’s ${streak} days in a row.` : ''}` : 'All the lessons are done. Now go and play somebody.'),
        h('p', { class: 'hero-act' },
          n ? link(`#/lesson/${n.id}`, 'btn', done ? `Continue: ${n.title}` : 'Start the first lesson') : link('#/first-game', 'btn', 'Open the first game guide'),
          due > 0 && link('#/practice', 'btn quiet', `Practice ${plural(due, 'missed question')}`))),
      hand.length > 0 && h('div', { class: 'hand', 'aria-hidden': 'true', vars: { '--n': hand.length } }, hand.map((l, i) => {
        const c = lessonCard(l);
        c.tabIndex = -1;
        c.style.setProperty('--r', `${(i - mid) * 6}deg`);
        c.style.setProperty('--y', `${(i - mid) ** 2 * 1.6}%`);
        c.style.setProperty('--i', i);
        return c;
      }))),
    units.map(u => {
      const left = u.lessons.filter(l => !store.isDone(l.id)).length;
      return h('section', { class: 'unit', 'data-color': u.color, id: u.id, 'aria-labelledby': `t-${u.id}` },
        h('div', { class: 'unit-in' },
          h('div', { class: 'unit-copy' }, h('h2', { id: `t-${u.id}` }, u.title), h('p', {}, u.blurb),
            left ? link(`#/quiz/${u.id}`, 'plain', 'Know this already? Take the quiz') : h('p', { class: 'unit-done' }, icon('check'), 'All done')),
          h('div', { class: `cards n${u.lessons.length}` }, u.lessons.map(l => lessonCard(l, l === n ? 'is-next' : '')))));
    }));
}

function start(opts) {
  running?.stop();
  running = session(opts);
  document.body.classList.add('in-session');
  return running.el;
}

function finishView({ title, text, lesson, actions }) {
  const n = nextLesson();
  running?.stop(); running = null;
  const flip = lesson && h('div', { class: 'flip', 'aria-hidden': 'true' }, h('div', { class: 'flip-in' }, h('div', { class: 'flip-back' }, icon('hand')), h('div', { class: 'flip-front' }, lessonCard(lesson))));
  if (flip) flip.querySelector('a').tabIndex = -1;
  const el = h('div', { class: 'finish', 'data-color': lesson?.unit.color || 'violet' }, flip, h('h1', { tabindex: '-1' }, title), h('p', {}, text),
    h('p', { class: 'finish-act' }, actions || [n && link(`#/lesson/${n.id}`, 'btn', `Next: ${n.title}`), link('#/', `btn${n ? ' quiet' : ''}`, 'Back to the course')]));
  main.replaceChildren(el);
  scrollTo(0, 0);
  el.querySelector('h1').focus({ preventScroll: true });
}

function lessonPage(id) {
  const l = lessonById.get(id);
  if (!l) return missing();
  document.title = `${l.title} | Opening Hand`;
  return start({
    steps: l.steps, color: l.unit.color, onLeave: () => { location.hash = '#/'; },
    onDone: ({ missed, asked }) => {
      store.finish([id]);
      const s = store.streak();
      finishView({ lesson: l, title: `${l.title}: done`, text: `${missed ? `${asked - missed} of ${asked} right the first time. The ones you missed will be waiting in Practice.` : `All ${asked} right the first time.`}${s > 1 ? ` ${s} days in a row.` : ''}` });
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
    steps, color: u.color, retry: false, onLeave: () => { location.hash = '#/'; },
    onDone: ({ missed, asked }) => {
      const pass = missed <= 1;
      if (pass) store.finish(u.lessons.map(l => l.id)); else store.touchDay();
      finishView(pass ? { title: `You know this one`, text: `${asked - missed} of ${asked} right. “${u.title}” is marked as done.` }
        : { title: 'Worth a closer look', text: `${asked - missed} of ${asked} right. You can miss one and still pass. The lessons cover all of it.`, actions: [link(`#/lesson/${(u.lessons.find(l => !store.isDone(l.id)) || u.lessons[0]).id}`, 'btn', `Start “${u.title}”`), link('#/', 'btn quiet', 'Back to the course')] });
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
      steps, color: 'violet', onLeave: () => { location.hash = '#/practice'; },
      onDone: ({ missed: m, asked }) => { store.touchDay(); finishView({ title: 'Practice done', text: `${asked - m} of ${asked} right the first time.`, actions: [link('#/practice', 'btn', 'Back to Practice'), link('#/', 'btn quiet', 'Back to the course')] }); },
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
  const out = h('div', { class: 'found', 'aria-live': 'polite' });
  const input = h('input', { type: 'search', name: 'q', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', required: true, enterkeyhint: 'search' });
  const btn = h('button', { class: 'btn' }, 'Look up');
  let turn = 0;
  const run = async e => {
    e.preventDefault();
    const mine = ++turn;
    out.replaceChildren(h('p', {}, 'Looking…'));
    try {
      const c = await find(input.value);
      if (mine !== turn) return;
      const known = words.filter(w => c.keywords.some(k => k.toLowerCase() === w.word.toLowerCase()));
      const other = c.keywords.filter(k => !known.some(w => w.word.toLowerCase() === k.toLowerCase()));
      const kinds = [['Instant', 'You can cast it at almost any moment, even on your opponent’s turn.'], ['Sorcery', 'You can cast it only in your own main phase, when nothing else is happening.'], ['Creature', 'It can attack and block. It can’t attack on the turn it arrives.'], ['Planeswalker', 'Use one of its abilities on each of your turns.'], ['Aura', 'It attaches to something when you cast it.'], ['Equipment', 'Pay its equip cost to give it to one of your creatures.'], ['Enchantment', 'It stays on the battlefield and keeps working.'], ['Artifact', 'An object that stays on the battlefield.'], ['Battle', 'Attack it to remove its defense counters.'], ['Land', 'You can play one land on each of your turns.']].filter(([k]) => c.type?.split('//')[0].includes(k)).slice(0, 2);
      out.replaceChildren(h('div', { class: 'found-in' },
        h('div', { class: 'found-img' }, c.images.map(i => h('img', { src: i.src, alt: i.name, width: 488, height: 680 }))),
        h('div', {}, h('h2', {}, c.name), h('p', { class: 'sr' }, c.text),
          h('dl', { class: 'words' }, kinds.map(([k, t]) => h('div', { class: 'word' }, h('dt', {}, k), h('dd', {}, t))), known.map(w => h('div', { class: 'word' }, h('dt', {}, w.word), h('dd', {}, rich(w.text))))),
          other.length > 0 && h('p', {}, `It also has ${other.join(', ')}. The card or its Scryfall page explains ${other.length > 1 ? 'those' : 'that'}.`),
          h('p', { class: 'credit' }, c.artist && `Art by ${c.artist}. `, '™ & © Wizards of the Coast. ', h('a', { href: c.url, target: '_blank', rel: 'noopener' }, 'See it on Scryfall')))));
    } catch (err) { if (mine === turn) out.replaceChildren(h('p', { class: 'problem' }, err.message)); }
  };
  return h('div', { class: 'page' }, h('h1', {}, 'Look up a card'), h('p', {}, 'Type the name of any Magic card to see it, with its keywords explained. This needs a connection. Card data comes from Scryfall.'),
    h('form', { class: 'field-row', onsubmit: run }, h('label', { class: 'field' }, h('span', {}, 'Card name'), input), btn), out);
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

const missing = () => h('div', { class: 'page' }, h('h1', {}, 'That page isn’t here'), h('p', {}, link('#/', 'btn', 'Go to the course')));

document.querySelector('#skip').addEventListener('click', () => { const t = main.querySelector('h1'); t.tabIndex = -1; t.focus(); });

let first = true;
function route() {
  running?.stop(); running = null;
  document.body.classList.remove('in-session');
  document.title = 'Opening Hand: learn to play Magic: The Gathering';
  const [, page = '', a, b] = location.hash.split('/');
  const el = page === '' ? home() : page === 'lesson' ? lessonPage(`${a}/${b}`) : page === 'quiz' ? quizPage(a)
    : page === 'practice' ? practicePage(a) : page === 'words' ? wordsPage() : page === 'lookup' ? lookupPage() : page === 'first-game' ? guidePage() : missing();
  main.replaceChildren(el);
  document.querySelectorAll('nav a').forEach(x => { if (x.getAttribute('href') === `#/${page}`) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  scrollTo(0, 0);
  if (!first) { const t = main.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  first = false;
  if (page === 'lesson') warm();
}
addEventListener('hashchange', route);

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

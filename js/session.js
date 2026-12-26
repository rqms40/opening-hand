// Runs a list of steps: show one, check it, explain it, and bring missed ones back at the end.
import { h, rich, icon } from './dom.js';
import { make } from './exercises.js';
import { cast } from './figures.js';
import * as store from './store.js';
import { sound, ambience, sparksAt, sparks, calm } from './fx.js';

// Two switches: one for the music, and one for everything you can hear.
export function soundButtons() {
  const make = (is, set, on, off, what) => {
    const b = h('button', { type: 'button', class: 'mute', onclick: () => { set(!is()); ambience(); draw(); sound('tap'); } });
    return [b, () => { b.replaceChildren(icon(is() ? on : off)); b.title = `Turn ${what} ${is() ? 'off' : 'on'}`; b.setAttribute('aria-label', b.title); }];
  };
  const both = [make(store.musicOn, store.setMusic, 'music', 'nomusic', 'music'), make(store.soundOn, store.setSound, 'sound', 'mute', 'all sound')];
  const draw = () => both.forEach(([, d]) => d());
  draw();
  return both.map(([b]) => b);
}

export function session({ steps, color, onLeave, onDone, onStep, onRight, retry = true, track = true }) {
  const queue = [...steps];
  const total = steps.length;
  const missed = new Set();
  let passed = 0, cur = null, state = 'answer', run = 0, shown = 0;

  // One gem for each step. They light up as you get through the lesson.
  const gems = steps.map(() => h('span', {}));
  const bar = h('div', { class: 'gems', role: 'progressbar', 'aria-label': 'Lesson progress', 'aria-valuemin': 0, 'aria-valuemax': total }, gems);
  const stage = h('div', { class: 'stage' });
  const note = h('div', { class: 'note', role: 'status' });
  const go = h('button', { type: 'button', class: 'btn go', onclick: () => next() }, 'Check');
  const back = h('button', { type: 'button', class: 'btn quiet back', onclick: () => { if (cur.back?.()) { sound('tap'); beat(); } } }, 'Back');
  const foot = h('div', { class: 'foot' }, h('div', { class: 'foot-in' }, back, note, go));
  const beat = () => { back.hidden = !cur.first || cur.first(); };
  const el = h('div', { class: 'session', 'data-color': color },
    h('div', { class: 'top' }, h('button', { type: 'button', class: 'x', 'aria-label': 'Leave', onclick: onLeave }, icon('close')), bar, soundButtons()), stage, foot);

  function progress() { gems.forEach((g, i) => { g.className = i < passed ? 'on' : i === passed ? 'now' : ''; }); bar.setAttribute('aria-valuenow', passed); }

  function show() {
    const s = queue[0];
    state = 'answer';
    cur = make[s.t](s, () => { go.disabled = !cur.ready(); }, () => next());
    const head = cur.titled ? cur.el.querySelector('h1') : h('h1', { tabindex: '-1' }, rich(s.h || s.q));
    cur.el.addEventListener('beat', beat);
    stage.replaceChildren(h('div', { class: `step step-${s.t}` }, missed.has(s) && h('p', { class: 'again' }, 'You missed this one earlier. Try it again.'),
      !cur.titled && h('div', { class: 'asks' }, cast(s.t === 'choose' ? 'rook-hi' : 'rook-think', { class: 'rook' }), head), cur.el));
    beat();
    foot.className = 'foot';
    el.classList.remove('told');
    note.replaceChildren();
    go.textContent = cur.passive ? 'Continue' : 'Check';
    go.disabled = !cur.ready();
    go.hidden = !!cur.auto;
    progress();
    onStep?.(shown++);
    const dealt = stage.querySelectorAll('.row-cards > *, .big-card, .land, .fcard');
    dealt.forEach((c, i) => c.style.setProperty('--i', i));
    if (dealt.length) sound('deal', dealt.length);
    scrollTo(0, 0);
    head.focus({ preventScroll: true });
  }

  function next() {
    if (state === 'answer') {
      if (!cur.ready()) return;
      const s = queue[0];
      if (cur.more?.()) { sound('tap'); beat(); return; }
      if (cur.passive) return advance(true);
      const ok = cur.check();
      const why = (!ok && cur.why?.()) || '';
      cur.reveal(ok);
      state = ok ? 'right' : 'wrong';
      foot.className = `foot is-${state}`;
      run = ok ? run + 1 : 0;
      note.replaceChildren(cast(ok ? 'rook-cheer' : 'rook-sad', { class: 'rook' }), h('div', {}, h('strong', {}, ok ? run > 2 ? `That’s right, ${run} in a row` : 'That’s right' : 'Not quite'), h('p', {}, rich(why + s.why))));
      el.classList.add('told');
      go.hidden = false; go.disabled = false;
      go.textContent = 'Continue';
      if (ok) { if (track && !missed.has(s)) store.hit(s.id); passed++; progress(); }
      else { missed.add(s); if (track) store.miss(s.id); if (!retry) passed++; }
      stage.querySelector('.good')?.scrollIntoView({ block: 'nearest' });
      go.focus({ preventScroll: true });
      sound(state, run);
      if (ok) {
        onRight?.();
        const hits = stage.querySelectorAll('.good');
        if (hits.length && hits.length < 5) hits.forEach(x => sparksAt(x, Math.ceil(26 / hits.length))); else sparks(innerWidth / 2, innerHeight * 0.55, 30);
      } else if (!calm.matches) stage.animate([0, -9, 8, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), 340);
      return;
    }
    advance(state === 'right');
  }

  function advance(ok) {
    const s = queue.shift();
    if (cur.passive) passed++;
    if (!ok && retry) queue.push(s);
    if (queue.length) show(); else onDone({ missed: missed.size, asked: steps.filter(x => x.t !== 'learn' && x.t !== 'choose').length });
  }

  function key(e) {
    if (e.target.closest?.('dialog, input') || document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key) && state === 'answer') { const b = cur.keys?.[e.key - 1]; if (b) { b.click(); b.focus(); } }
    // Enter on a focused answer selects it, so only use it here when focus is on the page itself.
    if (e.key === 'Enter' && !e.target.closest?.('button, a')) { e.preventDefault(); if (!go.disabled && !go.hidden) next(); }
  }
  addEventListener('keydown', key);
  show();
  return { el, stop: () => removeEventListener('keydown', key), focus: () => stage.querySelector('h1')?.focus({ preventScroll: true }) };
}

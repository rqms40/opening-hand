// Runs a list of steps: show one, check it, explain it, and bring missed ones back at the end.
import { h, rich, icon } from './dom.js';
import { make } from './exercises.js';
import * as store from './store.js';

export function session({ steps, color, onLeave, onDone, retry = true }) {
  const queue = [...steps];
  const total = steps.length;
  const missed = new Set();
  let passed = 0, cur = null, state = 'answer';

  const fill = h('span', { class: 'bar-fill' });
  const bar = h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Lesson progress', 'aria-valuemin': 0, 'aria-valuemax': total }, fill);
  const stage = h('div', { class: 'stage' });
  const note = h('div', { class: 'note', role: 'status' });
  const go = h('button', { type: 'button', class: 'btn go', onclick: () => next() }, 'Check');
  const foot = h('div', { class: 'foot' }, h('div', { class: 'foot-in' }, note, go));
  const el = h('div', { class: 'session', 'data-color': color },
    h('div', { class: 'top' }, h('button', { type: 'button', class: 'x', 'aria-label': 'Leave', onclick: onLeave }, icon('close')), bar), stage, foot);

  function progress() { fill.style.transform = `scaleX(${passed / total})`; bar.setAttribute('aria-valuenow', passed); }

  function show() {
    const s = queue[0];
    state = 'answer';
    cur = make[s.t](s, () => { go.disabled = !cur.ready(); }, () => next());
    const head = h('h1', { tabindex: '-1' }, rich(s.h || s.q));
    stage.replaceChildren(h('div', { class: `step step-${s.t}` }, missed.has(s) && h('p', { class: 'again' }, 'You missed this one earlier. Try it again.'), head, cur.el));
    foot.className = 'foot';
    note.replaceChildren();
    go.textContent = cur.passive ? 'Continue' : 'Check';
    go.disabled = !cur.ready();
    go.hidden = !!cur.auto;
    progress();
    scrollTo(0, 0);
    head.focus({ preventScroll: true });
  }

  function next() {
    if (state === 'answer') {
      if (!cur.ready()) return;
      const s = queue[0];
      if (cur.passive) return advance(true);
      const ok = cur.check();
      const why = (!ok && cur.why?.()) || '';
      cur.reveal(ok);
      state = ok ? 'right' : 'wrong';
      foot.className = `foot is-${state}`;
      note.replaceChildren(h('strong', {}, ok ? 'That’s right' : 'Not quite'), h('p', {}, rich(why + s.why)));
      go.hidden = false; go.disabled = false;
      go.textContent = 'Continue';
      if (ok) { if (!missed.has(s)) store.hit(s.id); passed++; progress(); }
      else { missed.add(s); store.miss(s.id); if (!retry) passed++; }
      go.focus({ preventScroll: true });
      return;
    }
    advance(state === 'right');
  }

  function advance(ok) {
    const s = queue.shift();
    if (cur.passive) passed++;
    if (!ok && retry) queue.push(s);
    if (queue.length) show(); else onDone({ missed: missed.size, asked: steps.filter(x => x.t !== 'learn').length });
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

// Progress lives in this browser only.
const KEY = 'opening-hand:v1';
const blank = () => ({ done: {}, days: [], missed: {}, checks: {}, mute: false, quiet: false, met: false });
let state = blank();
try { state = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going without saving */ } };

export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return dayOf(d); };

export const isDone = id => !!state.done[id];
export const doneCount = () => Object.keys(state.done).length;
export function finish(ids) {
  for (const id of ids) state.done[id] = dayOf();
  touchDay();
}
export function touchDay() {
  if (!state.days.includes(dayOf())) state.days = [...state.days, dayOf()].slice(-400);
  save();
}
// Days in a row, counting back from today, or from yesterday if today isn't done yet.
export function streak() {
  const has = new Set(state.days);
  let n = 0, back = has.has(dayOf()) ? 0 : -1;
  while (has.has(shift(back))) { n++; back--; }
  return n;
}

// Missed questions come back the same day, then after 2 days, then after 5, and then they're learned.
const GAPS = [0, 2, 5];
export function miss(id) { state.missed[id] = { step: 0, due: dayOf() }; save(); }
export function hit(id) {
  const m = state.missed[id];
  if (!m) return;
  m.step++;
  if (m.step >= GAPS.length) delete state.missed[id]; else m.due = shift(GAPS[m.step]);
  save();
}
export const missedIds = () => Object.keys(state.missed);
export const dueIds = () => missedIds().filter(id => state.missed[id].due <= dayOf());

export const isChecked = id => !!state.checks[id];
export function setChecked(id, on) { if (on) state.checks[id] = 1; else delete state.checks[id]; save(); }
export function reset() { state = { ...blank(), mute: state.mute, quiet: state.quiet }; save(); }

// Whether this person has been through the welcome.
export const hasMet = () => state.met || doneCount() > 0;
export function meet() { state.met = true; save(); }

export const soundOn = () => !state.mute;
export function setSound(on) { state.mute = !on; save(); }
// Music can be off on its own. Turning it on turns sound on too.
export const musicOn = () => !state.mute && !state.quiet;
export function setMusic(on) { state.quiet = !on; if (on) state.mute = false; save(); }

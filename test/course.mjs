// Checks every lesson: cards exist, answers are valid, and combat answers match the real card stats.
import { existsSync } from 'node:fs';
import { units, lessons, lessonById } from '../js/course/index.js';
import { cards } from '../js/cards.js';
import { words } from '../js/words.js';

const errors = [];
let fights = 0;
const COLORS = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };
const names = s => [s.card, s.side, ...(s.rows || []).flatMap(r => r[1])].filter(Boolean).map(c => c.n || c);
const has = (n, k) => new RegExp(`(^|\\n|, )${k}\\b`, 'i').test(cards[n].text);

// One combat: two damage steps when somebody has first or double strike.
function fight({ atk, blocks = {}, pump = {}, split, life }) {
  const unit = n => ({ n, p: cards[n].pt[0] + (pump[n] || 0), t: cards[n].pt[1] + (pump[n] || 0), dmg: 0, dead: false });
  const A = atk.map(unit), B = Object.fromEntries(Object.entries(blocks).map(([i, l]) => [i, l.map(unit)]));
  const all = [...A, ...Object.values(B).flat()];
  for (const early of [true, false]) {
    const hits = [];
    const strikes = u => !u.dead && (has(u.n, 'double strike') || has(u.n, 'first strike') === early);
    A.forEach((a, i) => {
      const bs = B[i];
      if (strikes(a)) {
        if (!bs) life -= a.p;
        else {
          let left = a.p;
          bs.filter(b => !b.dead).forEach((b, j, live) => {
            const need = has(a.n, 'deathtouch') ? 1 : b.t - b.dmg;
            const d = split ? split[j] : j === live.length - 1 && !has(a.n, 'trample') ? left : Math.min(left, need);
            left -= d; hits.push([b, d, a]);
          });
          if (split && left !== 0) errors.push('damage split does not add up to power');
          if (has(a.n, 'trample')) life -= left;
        }
      }
      (bs || []).filter(strikes).forEach(b => hits.push([a, b.p, b]));
    });
    for (const [to, d, from] of hits) { to.dmg += d; if (d > 0 && (to.dmg >= to.t || has(from.n, 'deathtouch'))) to.dead = !has(to.n, 'indestructible'); }
  }
  return { dead: all.flatMap((u, i) => u.dead ? [i] : []), life };
}

for (const l of lessons) for (const s of l.steps) {
  const bad = m => errors.push(`${s.id}: ${m}`);
  for (const n of names(s)) if (!cards[n]) bad(`no card called ${n}`);
  if (s.t !== 'learn' && !s.why) bad('no explanation');
  if (s.t === 'ask' && (s.opts.length < 2 || new Set(s.opts).size !== s.opts.length)) bad('options repeat or are missing');
  if (s.t === 'order' && new Set(s.items).size !== s.items.length) bad('items repeat');
  if (s.t === 'match' && (new Set(s.pairs.map(p => p[0])).size !== s.pairs.length || new Set(s.pairs.map(p => p[1])).size !== s.pairs.length)) bad('pairs repeat');
  if (s.t === 'pick') {
    const count = s.rows.flatMap(r => r[1]).length;
    if (s.a.some(i => i >= count) || (!s.multi && s.a.length !== 1)) bad('answer out of range');
  }
  if (s.t === 'num' && s.a === s.start) bad('the answer is already showing');
  if (s.t === 'pay') {
    const need = [...cards[s.card].cost.matchAll(/\{(.+?)\}/g)].map(m => m[1]);
    const have = s.lands.map(x => COLORS[x]);
    for (const c of need.filter(x => !/\d/.test(x))) { const i = have.indexOf(c); if (i < 0) bad(`can't pay {${c}}`); else have.splice(i, 1); }
    if (have.length < need.filter(x => /\d/.test(x)).reduce((n, x) => n + +x, 0)) bad('not enough lands');
  }
  if (s.sim) {
    fights++;
    const r = fight(s.sim);
    if (s.t === 'pick' && String(r.dead) !== String(s.a)) bad(`says ${s.a} die, the fight gives ${r.dead}`);
    if (s.t === 'num' && Math.max(0, r.life) !== s.a) bad(`says ${s.a} life, the fight gives ${r.life}`);
  }
}
for (const [n, c] of Object.entries(cards)) if (!existsSync(new URL(`../img/cards/${c.slug}.webp`, import.meta.url))) errors.push(`no picture for ${n}`);
for (const w of words) { if (w.card && !cards[w.card]) errors.push(`${w.word}: no card called ${w.card}`); if (!lessonById.has(w.lesson)) errors.push(`${w.word}: no lesson ${w.lesson}`); }

const steps = lessons.flatMap(l => l.steps);
console.log(`${units.length} units, ${lessons.length} lessons, ${steps.length} steps, ${steps.filter(s => s.t !== 'learn').length} questions, ${fights} fights worked out, ${words.length} words`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('All good');

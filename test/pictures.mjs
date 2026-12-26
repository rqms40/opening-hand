// Checks every explanation: short beats, and pictures that exist.
import { existsSync } from 'node:fs';
import { lessons } from '../js/course/index.js';
import { welcome } from '../js/course/welcome.js';
import { cards } from '../js/cards.js';

const errors = [];
const at = f => existsSync(new URL(`../img/${f}.webp`, import.meta.url));
const drawn = n => at(`cast/${n}`) || at(`icons/${n}`);
const KINDS = ['items', 'cards', 'card', 'duel', 'fight', 'zones', 'turn', 'track', 'stack', 'fan', 'eq'];
const steps = [...welcome(() => {}).map((s, i) => ({ ...s, id: `welcome#${i}` })), ...lessons.flatMap(l => l.steps)];
let beats = 0;
function check(id, f) {
  if (KINDS.filter(k => k in f).length !== 1) errors.push(`${id}: needs exactly one kind of picture`);
  const names = [...(f.cards || []), ...(f.stack || []), ...(f.fight || []), f.card, f.with].filter(x => x && x !== '>').map(c => c.n || c);
  for (const n of names) if (!cards[n]) errors.push(`${id}: no card called ${n}`);
  for (const x of f.items || []) if (Array.isArray(x)) { const n = x[0].n || x[0]; if (!cards[n] && !/^[#{]/.test(n) && !drawn(n)) errors.push(`${id}: no picture called ${n}`); }
  for (const n of f.icons || []) if (!drawn(n)) errors.push(`${id}: no picture called ${n}`);
  if (f.icons && f.icons.length !== f.track.length) errors.push(`${id}: one icon for each stop`);
  if (f.hl === 'pt' && !cards[f.card].pt && !cards[f.card].loyalty) errors.push(`${id}: ${f.card} has no numbers`);
}
for (const s of steps) {
  if (s.fig) check(s.id, s.fig);
  for (const [i, [text, fig, pose]] of (s.beats || []).entries()) {
    beats++;
    if (text.split(' ').length > 24) errors.push(`${s.id}.${i}: too long, let the picture do the work`);
    if (pose && !at(`cast/rook-${pose}`)) errors.push(`${s.id}.${i}: Rook can't do “${pose}”`);
    check(`${s.id}.${i}`, fig);
  }
}
console.log(`${beats} beats with pictures`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('All good');

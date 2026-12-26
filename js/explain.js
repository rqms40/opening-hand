// What a card says, in plain words. Built from the card itself, so it works for every card on the site.
import { cards } from './cards.js';
import { words } from './words.js';
import { h, rich, pip, pips, piece } from './dom.js';

const COLOR = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green', C: 'colorless' };
const KINDS = {
  Land: 'It’s free. You can play one land on each of your turns.', Creature: 'It stays on the table. It can attack and block.',
  Instant: 'It happens once. You can cast it at almost any moment.', Sorcery: 'It happens once. You can cast it only in your own main phase.',
  Artifact: 'An object. It stays on the table.', Enchantment: 'Lasting magic. It stays on the table.', Planeswalker: 'An ally. Use one of its abilities on each of your turns.', Battle: 'Attack it to remove its defense counters.',
};
const PIECES = { Land: 'tree', Creature: 'paw', Instant: 'bolt', Sorcery: 'star', Artifact: 'gem', Enchantment: 'sun', Planeswalker: 'crown', Battle: 'shield' };
const MAKES = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };

export function costText(cost) {
  const need = [...cost.matchAll(/\{(.+?)\}/g)].map(m => m[1]), any = need.filter(x => /^\d+$/.test(x)).reduce((n, x) => n + +x, 0);
  const count = {};
  for (const x of need) if (COLOR[x]) count[x] = (count[x] || 0) + 1;
  const parts = Object.entries(count).map(([c, n]) => `${n} ${COLOR[c]}`);
  if (any) parts.push(parts.length ? `${any} of any color` : 'any color');
  const total = any + need.filter(x => COLOR[x]).length;
  return `Costs ${total} mana: ${parts.join(' and ')}.`;
}

export function explain(name) {
  const c = cards[name], rows = [], [main, sub] = c.type.split(' — '), kinds = Object.keys(KINDS).filter(k => main.includes(k));
  if (c.cost) rows.push([pips(c.cost), 'Cost', costText(c.cost)]);
  rows.push([piece(PIECES[kinds.at(-1)] || 'card'), `${main}${sub && !MAKES[name] ? `: ${sub}` : ''}`, kinds.map(k => KINDS[k]).at(-1)]);
  if (MAKES[name]) rows.push([pip(MAKES[name]), 'Makes mana', `Turn it sideways to get one ${COLOR[MAKES[name]]} mana.`]);
  if (c.pt) rows.push([h('b', { class: 'ex-pt' }, c.pt.join('/')), 'Power and toughness', `Deals ${c.pt[0]} damage. ${c.pt[1]} damage in one turn kills it.`]);
  if (c.loyalty) rows.push([h('b', { class: 'ex-pt' }, c.loyalty), 'Loyalty', 'Attacks and some abilities use it up. At 0, it’s gone.']);
  // Keywords count when the card really has them, not when a reminder in brackets mentions one.
  const text = c.text.replace(/\(.*?\)/g, '');
  const known = words.filter(w => (w.kind === 'Keyword' || ['Scry', 'Surveil', 'Mill', 'Fight', 'Exile', 'Sacrifice', 'Destroy', 'Discard'].includes(w.word)) && new RegExp(`\\b${w.word}s?\\b`, 'i').test(text));
  if (main.includes('Legendary')) known.unshift(words.find(w => w.word === 'Legendary'));
  if (sub?.includes('Aura')) known.unshift(words.find(w => w.word === 'Aura'));
  for (const w of known.filter(Boolean).slice(0, 4)) rows.push([piece('star'), w.word, w.text]);
  return h('dl', { class: 'explain' }, rows.map(([pic, label, line]) => h('div', {}, h('span', { class: 'ex-pic', 'aria-hidden': 'true' }, pic), h('dt', {}, label), h('dd', {}, rich(line)))));
}

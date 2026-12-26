// What a card says, in plain words. Built from the card itself, so it works for every card on the site.
import { words } from './words.js';
import { h, rich, pip, pips, piece } from './dom.js';

const COLOR = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green', C: 'colorless' };
// A card with two kinds is explained by the later one: an artifact creature is a creature first.
const KINDS = {
  Instant: 'It happens once. You can cast it at almost any moment.', Sorcery: 'It happens once. You can cast it only in your own main phase.',
  Artifact: 'An object. It stays on the table.', Enchantment: 'Lasting magic. It stays on the table.', Land: 'It’s free. You can play one land on each of your turns.',
  Creature: 'It stays on the table. It can attack and block, but it can’t attack on the turn it arrives unless it has haste.', Planeswalker: 'An ally. Use one of its abilities on each of your turns.', Battle: 'Attack it to remove its defense counters.',
};
const PIECES = { Land: 'tree', Creature: 'paw', Instant: 'bolt', Sorcery: 'star', Artifact: 'gem', Enchantment: 'sun', Planeswalker: 'crown', Battle: 'shield' };
const MAKES = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };

// {2} is any mana, {G/W} is either color, {W/P} is a color or 2 life, and you choose what X is.
const oneOf = x => x.split('/').map(p => COLOR[p] || (p === 'P' ? '2 life' : p === 'S' ? 'snow' : /^\d+$/.test(p) ? `${p} of any color` : p)).join(' or ');
export function costText(cost) {
  const need = [...cost.matchAll(/\{(.+?)\}/g)].map(m => m[1]), any = need.filter(x => /^\d+$/.test(x)).reduce((n, x) => n + +x, 0);
  const x = need.some(m => /^[XYZ]$/.test(m)), rest = need.filter(m => !/^(\d+|[XYZ])$/.test(m)), count = {};
  for (const m of rest) count[oneOf(m)] = (count[oneOf(m)] || 0) + 1;
  const parts = Object.entries(count).map(([c, n]) => `${n} ${c}`), total = any + rest.length;
  if (any) parts.push(parts.length ? `${any} of any color` : 'any color');
  if (!total) return x ? 'Costs X mana. You choose the number.' : 'Free to cast.';
  return `Costs ${x ? 'X plus ' : ''}${total} mana: ${parts.join(' and ')}.${x ? ' You choose X.' : ''}`;
}

// c is a card, or one part of a card that is two in one.
export function explain(c) {
  const { name } = c, rows = [], [main, sub] = c.type.split(' — '), kinds = Object.keys(KINDS).filter(k => main.includes(k));
  if (c.cost) rows.push([pips(c.cost), 'Cost', costText(c.cost)]);
  rows.push([piece(PIECES[kinds.at(-1)] || 'card'), `${main}${sub && !MAKES[name] ? `: ${sub}` : ''}`, KINDS[kinds.at(-1)] || 'Its text says what it does.']);
  if (MAKES[name]) rows.push([pip(MAKES[name]), 'Makes mana', `Turn it sideways to get one ${COLOR[MAKES[name]]} mana.`]);
  if (c.pt) rows.push([h('b', { class: 'ex-pt' }, c.pt.join('/')), 'Power and toughness', c.pt.every(n => /^\d+$/.test(n)) ? `Deals ${c.pt[0]} damage. ${c.pt[1]} damage in one turn kills it.` : 'The first number is its damage, the second is how much kills it. The card’s text says what the star is.']);
  if (c.loyalty) rows.push([h('b', { class: 'ex-pt' }, c.loyalty), 'Loyalty', 'Attacks and some abilities use it up. At 0, it’s gone.']);
  // Keywords count when the card really has them, not when a reminder in brackets mentions one.
  const text = c.text.replace(/\(.*?\)/g, '');
  const known = words.filter(w => (w.kind === 'Keyword' || ['Scry', 'Surveil', 'Mill', 'Fight', 'Exile', 'Sacrifice', 'Destroy', 'Discard'].includes(w.word)) && new RegExp(`\\b${w.word}s?\\b`, 'i').test(text));
  if (main.includes('Legendary')) known.unshift(words.find(w => w.word === 'Legendary'));
  if (sub?.includes('Aura')) known.unshift(words.find(w => w.word === 'Aura'));
  for (const w of known.filter(Boolean).slice(0, 4)) rows.push([piece('star'), w.word, w.text]);
  return h('dl', { class: 'explain' }, rows.map(([pic, label, line]) => h('div', {}, h('span', { class: 'ex-pic', 'aria-hidden': 'true' }, pic), h('dt', {}, label), h('dd', {}, rich(line)))));
}

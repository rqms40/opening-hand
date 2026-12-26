// Finds cards: the ones kept on this site right away, and every other card through Scryfall's public API.
import { cards } from './cards.js';
const DAY = 864e5, API = 'https://api.scryfall.com';

// A card is { name, url, artist, keywords, sides }. Most have one side. A side has a picture and one or more parts, since some cards are two in one.
const part = f => ({ name: f.name, cost: f.mana_cost || '', type: f.type_line || '', text: f.oracle_text || '', pt: f.power != null ? [f.power, f.toughness] : null, loyalty: f.loyalty });
const picture = f => f.image_uris.display || f.image_uris.large || f.image_uris.normal;
export function read(c) {
  const faces = c.card_faces || [c];
  const sides = faces[0].image_uris && c.card_faces ? faces.map(f => ({ name: f.name, src: picture(f), parts: [part(f)] })) : [{ name: c.name, src: c.image_uris && picture(c), parts: faces.map(part) }];
  return { name: c.name, url: c.scryfall_uri.split('?')[0], artist: c.artist || faces[0].artist, keywords: c.keywords || [], sides };
}

// The site's own card pictures work offline. Battles are left out because only one of their two sides is here.
export const own = Object.keys(cards).filter(n => !cards[n].type.startsWith('Battle'));
export const examples = own.filter(n => !cards[n].type.startsWith('Basic'));
const kept = name => { const c = cards[name]; return { name, url: c.url, artist: c.artist, keywords: [], sides: [{ name, src: `/img/cards/${c.slug}.webp`, parts: [{ name, cost: c.cost, type: c.type, text: c.text, pt: c.pt, loyalty: c.loyalty }] }] }; };

// Requests are spaced out, as Scryfall asks.
let last = 0;
async function ask(path) {
  const now = Date.now(), at = Math.max(now, last + 600);
  last = at;
  if (at > now) await new Promise(r => setTimeout(r, at - now));
  let res;
  try { res = await fetch(API + path, { headers: { Accept: 'application/json' } }); }
  catch { throw new Error('That needs an internet connection. The example cards work without one.'); }
  if (res.status === 429) throw new Error('Too many lookups in a short time. Wait a minute, then try again.');
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) throw new Error(body.type === 'ambiguous' ? 'Several cards match that. Type a bit more of the name.' : 'No card with that name. Check the spelling, or try fewer words.');
  if (!res.ok) throw new Error('Scryfall isn’t answering right now. Try again in a few minutes.');
  return read(body);
}
export async function find(text) {
  const q = text.trim().toLowerCase(), mine = own.find(n => n.toLowerCase() === q), key = `card2:${q}`;
  if (mine) return kept(mine);
  // Results are kept for a day.
  try { const hit = JSON.parse(sessionStorage.getItem(key)); if (hit && Date.now() - hit.at < DAY) return hit.card; } catch { /* no cache */ }
  const card = await ask(`/cards/named?fuzzy=${encodeURIComponent(q)}`);
  try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), card })); } catch { /* full */ }
  return card;
}
// Any card from the last twenty years or so. Older ones often have wording that no longer matches the rules.
export const random = () => ask(`/cards/random?q=${encodeURIComponent('game:paper legal:modern')}`);

// Card lookup through Scryfall's public API. Results are kept for a day and requests are spaced out.
const DAY = 864e5, API = 'https://api.scryfall.com';
let last = 0;
export async function find(name) {
  const key = `card:${name.trim().toLowerCase()}`;
  try { const hit = JSON.parse(sessionStorage.getItem(key)); if (hit && Date.now() - hit.at < DAY) return hit.card; } catch { /* no cache */ }
  const wait = last + 600 - Date.now();
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  last = Date.now();
  let res;
  try { res = await fetch(`${API}/cards/named?fuzzy=${encodeURIComponent(name.trim())}`, { headers: { Accept: 'application/json' } }); }
  catch { throw new Error('Card lookup needs an internet connection. Everything else here works offline.'); }
  if (res.status === 429) throw new Error('Too many lookups in a short time. Wait a minute, then try again.');
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) throw new Error(body.type === 'ambiguous' ? 'Several cards match that. Type a bit more of the name.' : 'No card with that name. Check the spelling, or try fewer words.');
  if (!res.ok) throw new Error('Scryfall isn’t answering right now. Try again in a few minutes.');
  const faces = (body.card_faces?.[0]?.image_uris ? body.card_faces : [body]);
  const card = {
    name: body.name, url: body.scryfall_uri.split('?')[0], type: body.type_line, artist: body.artist, keywords: body.keywords || [],
    images: faces.map(f => ({ name: f.name, src: f.image_uris?.grid || f.image_uris?.large || f.image_uris?.normal })).filter(i => i.src),
    text: (body.card_faces || [body]).map(f => `${f.name}. ${f.oracle_text || ''}`).join(' '),
  };
  try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), card })); } catch { /* full */ }
  return card;
}

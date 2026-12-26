// Pages and scripts: newest from the network, saved copy when offline.
// Pictures and fonts: saved copy first, since they don't change.
import { cards } from './js/cards.js';
const NAME = 'opening-hand-5', PICS = 'opening-hand-pictures-1';
const CORE = ['/', '/about', '/privacy', '/style.css', '/icon.svg', '/img/check.svg', '/img/cross.svg', '/manifest.webmanifest', '/fonts/GrenzeGotisch.woff2', '/fonts/HankenGrotesk.woff2',
  '/js/app.js', '/js/cards.js', '/js/dom.js', '/js/exercises.js', '/js/explain.js', '/js/figures.js', '/js/lookup.js', '/js/session.js', '/js/store.js', '/js/turner.js', '/js/words.js',
  '/js/fx.js', '/js/hand.js', '/js/lands.js', '/js/music.js', '/js/world.js', '/js/vendor/three.js',
  '/js/course/index.js', '/js/course/steps.js', '/js/course/welcome.js', '/js/course/units-1-4.js', '/js/course/units-5-8.js',
  ...['bolt', 'card', 'clock', 'crown', 'drop', 'eye', 'flame', 'gem', 'hand', 'heart', 'moon', 'paw', 'shield', 'skull', 'stack', 'star', 'sun', 'sword', 'tree', 'wing'].map(n => `/img/icons/${n}.webp`),
  ...['rook-hi', 'rook-talk', 'rook-point', 'rook-cheer', 'rook-sad', 'rook-think', 'you-talk', 'you-cheer', 'you-sad', 'rival-talk', 'rival-cheer', 'rival-sad', 'deck', 'grave', 'exile', 'table', 'coin', 'ring', 'poison', 'chat', 'token'].map(n => `/img/cast/${n}.webp`)];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== NAME && k !== PICS).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('message', e => {
  if (e.data !== 'pictures') return;
  e.waitUntil((async () => {
    const c = await caches.open(PICS);
    for (const { slug } of Object.values(cards)) {
      const u = `/img/cards/${slug}.webp`;
      if (!await c.match(u)) try { await c.add(u); } catch { return; }
    }
  })());
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fixed = /^\/(img|fonts)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(u.pathname.startsWith('/img/cards/') ? PICS : NAME);
    const saved = () => c.match(e.request, { ignoreSearch: true });
    if (fixed) { const hit = await saved(); if (hit) return hit; }
    try {
      const res = await fetch(e.request);
      if (res.ok) e.waitUntil(c.put(e.request, res.clone()));
      return res;
    } catch (err) {
      const hit = await saved() || (e.request.mode === 'navigate' && await c.match('/'));
      if (hit) return hit;
      throw err;
    }
  })());
});

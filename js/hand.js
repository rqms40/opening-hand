// A hand of lesson cards. Click one to play it, or drag it up onto the world.
// On phones the cards overlap, so the first tap lifts a card and the second one plays it.
import { h } from './dom.js';
import { sound, sparks, calm } from './fx.js';

const small = matchMedia('(max-width: 47.99rem)');
let busy = false;

// The card flies to the middle and its color fills the screen. Then the lesson opens.
export async function playCard(card, go, into) {
  if (busy) return;
  sound('play');
  if (calm.matches || !card.animate) return go();
  busy = true;
  const art = card.querySelector('.lcard-art'), r = card.getBoundingClientRect(), w = card.offsetWidth, t = card.offsetHeight;
  const fly = card.cloneNode(true);
  fly.className = 'lcard flying'; fly.removeAttribute('href'); fly.setAttribute('aria-hidden', 'true');
  Object.assign(fly.style, { left: `${r.left + r.width / 2 - w / 2}px`, top: `${r.top + r.height / 2 - t / 2}px`, width: `${w}px`, height: `${t}px` });
  const spot = into?.();
  if (spot) { // Throw the card into the world. The camera follows it in, so there's nothing to cover up.
    document.body.append(fly);
    card.classList.add('played');
    const x = r.left + r.width / 2, y = r.top + r.height / 2, up = Math.min(1.7, innerHeight * 0.42 / t), mx = innerWidth / 2 - x, my = innerHeight * 0.42 - y;
    try {
      await fly.animate([{ transform: 'perspective(70rem) none', easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: `perspective(70rem) translate(${mx}px, ${my}px) scale(${up}) rotateY(360deg)`, offset: 0.55, easing: 'cubic-bezier(.6,0,.9,.6)' }, { transform: `perspective(70rem) translate(${spot[0] - x}px, ${spot[1] - y}px) scale(.06) rotateY(720deg) rotateX(60deg)` }], { duration: 860, fill: 'forwards' }).finished;
      sparks(spot[0], spot[1], 34, 1.1);
      go();
    } finally { fly.remove(); card.classList.remove('played'); busy = false; }
    return;
  }
  const wipe = h('div', { class: 'wipe', 'data-color': art.dataset.color, 'aria-hidden': 'true' });
  document.body.append(wipe, fly);
  card.classList.add('played');
  const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight * 0.44 - (r.top + r.height / 2), k = Math.min(1.9, innerHeight * 0.5 / t);
  try {
    fly.animate([{ transform: 'perspective(70rem) none' }, { transform: `perspective(70rem) translate(${dx}px, ${dy}px) scale(${k}) rotateY(360deg)`, offset: 0.72 }, { transform: `perspective(70rem) translate(${dx}px, ${dy}px) scale(${k * 1.12}) rotateY(360deg)` }], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' });
    await wipe.animate([{ clipPath: 'circle(0 at 50% 44%)' }, { clipPath: 'circle(125vmax at 50% 44%)' }], { duration: 420, delay: 380, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'both' }).finished;
    go();
    fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    await wipe.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 60, fill: 'both' }).finished;
  } finally { wipe.remove(); fly.remove(); card.classList.remove('played'); busy = false; }
}

export function hand(cards, { start = 0, open, into, hidden = false }) {
  const mid = (cards.length - 1) / 2;
  const play = h('a', { class: 'btn hand-play', tabindex: hidden ? '-1' : null }, '');
  const lift = i => {
    cards.forEach((c, k) => c.classList.toggle('up', k === i));
    play.textContent = `Play “${cards[i].dataset.title}”`;
    play.href = cards[i].getAttribute('href');
    play.onclick = e => { e.preventDefault(); playCard(cards[i], () => open(cards[i].getAttribute('href')), into); };
  };
  cards.forEach((c, i) => {
    const st = (k, v) => c.style.setProperty(k, v);
    st('--r', `${(i - mid) * (cards.length > 5 ? 5 : 4)}deg`); st('--y', `${(i - mid) ** 2 * 1.7}%`); st('--i', i); st('--in', `${(mid - i) * 9}%`);
    c.draggable = false;
    if (hidden) c.tabIndex = -1;
    let at = null, touch = false, moved = false;
    c.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; moved = false; if (e.pointerType === 'mouse' && e.button === 0) at = [e.clientX, e.clientY]; });
    c.addEventListener('pointermove', e => {
      if (!at) { if (e.pointerType === 'mouse') { const r = c.getBoundingClientRect(); st('--tx', `${((e.clientX - r.left) / r.width - 0.5) * 16}deg`); st('--ty', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`); } return; }
      const dx = e.clientX - at[0], dy = e.clientY - at[1];
      if (!moved && Math.hypot(dx, dy) > 7) { moved = true; c.setPointerCapture(e.pointerId); c.classList.add('drag'); }
      if (moved) { st('--dx', `${dx}px`); st('--dy', `${dy}px`); c.classList.toggle('ready', dy < -80); }
    });
    const drop = e => {
      if (!at) return;
      const far = moved && e.clientY - at[1] < -80 && e.type === 'pointerup';
      at = null; c.classList.remove('drag', 'ready');
      if (far) playCard(c, () => open(c.getAttribute('href')), into);
      if (!far || calm.matches) { st('--dx', '0px'); st('--dy', '0px'); } else setTimeout(() => { st('--dx', '0px'); st('--dy', '0px'); }, 700);
    };
    c.addEventListener('pointerup', drop); c.addEventListener('pointercancel', drop);
    c.addEventListener('pointerleave', () => { st('--tx', '0deg'); st('--ty', '0deg'); });
    c.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (moved) { moved = false; return; }
      if (touch && small.matches && !c.classList.contains('up')) { sound('tap'); return lift(i); }
      playCard(c, () => open(c.getAttribute('href')), into);
    });
  });
  lift(start);
  return h('div', { class: `hand n${cards.length}`, 'aria-hidden': hidden ? 'true' : null, vars: { '--n': cards.length } }, play, h('div', { class: 'fan' }, cards));
}

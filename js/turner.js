// A card you can hold: drag it to spin it, tap it to turn it over, or lay it sideways.
// It always comes to rest flat, so the card is shown whole.
import { h } from './dom.js';
import { sound } from './fx.js';

// Our own card back. Cards with two real sides show their second side instead.
const plate = () => h('div', { class: 'plate' }, h('img', { src: '/icon.svg', alt: '', width: 140, height: 130, draggable: 'false' }));
const picture = side => h('img', { src: side.src, alt: side.name, width: 488, height: 680, draggable: 'false' });
const pause = ms => new Promise(r => setTimeout(r, ms));

export function turner({ onSide }) {
  const front = h('div', { class: 'tc-side' }), back = h('div', { class: 'tc-side tc-back' }, plate()), card = h('div', { class: 'tc-turn' }, front, back), el = h('div', { class: 'turner' }, card);
  let ry = 180, rx = 0, flat = false, held = null, turn = 0, at = 1;
  const side = () => Math.abs(Math.round(ry / 180)) % 2;
  const draw = () => {
    card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${flat ? 90 : 0}deg) scale(${flat ? 0.715 : 1})`;
    if (!held && side() !== at) { at = side(); onSide(at); }
  };
  const over = () => { ry += 180; sound('deal', 1); draw(); };
  el.addEventListener('pointerdown', e => {
    if (e.button) return;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, ry, far: 0, v: 0, last: e.clientX, t: e.timeStamp };
    el.setPointerCapture(e.pointerId); el.classList.add('held');
  });
  el.addEventListener('pointermove', e => {
    if (held?.id !== e.pointerId) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y, dt = Math.max(1, e.timeStamp - held.t);
    held.v = held.v * 0.6 + (e.clientX - held.last) / dt * 0.4; held.last = e.clientX; held.t = e.timeStamp;
    held.far = Math.max(held.far, Math.hypot(dx, dy));
    ry = held.ry + dx * 0.6; rx = Math.max(-18, Math.min(18, dy * -0.15)); draw();
  });
  const drop = e => {
    if (held?.id !== e.pointerId) return;
    const { far, v } = held; held = null; el.classList.remove('held'); rx = 0;
    if (far < 6 && e.type === 'pointerup') { over(); return; }
    // A flick carries it on to the next side.
    ry = 180 * Math.round((ry + (e.type === 'pointerup' ? Math.max(-150, Math.min(150, v * 130)) : 0)) / 180); draw();
  };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  draw();
  return {
    el, over,
    // Face down while the next card is on its way
    wait() { turn++; back.replaceChildren(plate()); if (!side()) { ry += 180; draw(); } },
    // Resolves to false if another card was asked for in the meantime.
    async show(c) {
      const mine = turn, img = picture(c.sides[0]);
      await Promise.race([Promise.all([img.decode().catch(() => {}), pause(320)]), pause(8000)]);
      if (mine !== turn) return false;
      front.replaceChildren(img); if (side()) ry += 180; draw(); sound('deal', 1);
      pause(500).then(() => { if (mine === turn && c.sides[1]) back.replaceChildren(picture(c.sides[1])); });
      return true;
    },
    sideways() { flat = !flat; sound('tap'); draw(); return flat; },
  };
}

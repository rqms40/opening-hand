// Checks the written music: eight full bars for every world, and no note further from the last than a singer could jump.
import { TUNES, read } from '../js/music.js';

const errors = [];
for (const [world, { tune, chords, arp }] of Object.entries(TUNES)) {
  const bars = tune.split('|').map(b => b.trim().split(/\s+/));
  if (bars.length !== 8 || chords.split(' ').length !== 8) errors.push(`${world}: needs 8 bars and 8 chords`);
  bars.forEach((b, i) => {
    if (b.length !== arp.length) errors.push(`${world} bar ${i + 1}: ${b.length} half beats, not ${arp.length}`);
    for (const x of b) if (!/^([A-G][4-6]|-|\.)$/.test(x)) errors.push(`${world} bar ${i + 1}: can't read “${x}”`);
  });
  read(tune).flat().reduce((a, b) => { if (a && Math.abs(a[1] - b[1]) > 7) errors.push(`${world}: jumps more than an octave`); return b; }, null);
}
if (Object.keys(TUNES).length !== 8) errors.push('Eight worlds need eight tunes');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('8 tunes, all good');

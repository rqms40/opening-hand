import a from './units-1-4.js';
import b from './units-5-8.js';

export const units = [...a, ...b];
export const lessons = units.flatMap(u => u.lessons.map(l => {
  const id = `${u.id}/${l.id}`;
  return Object.assign(l, { id, unit: u, steps: l.steps.map((s, i) => Object.assign(s, { id: `${id}#${i}` })) });
}));
export const lessonById = new Map(lessons.map(l => [l.id, l]));
export const stepById = new Map(lessons.flatMap(l => l.steps.map(s => [s.id, s])));
export const questions = u => u.lessons.flatMap(l => l.steps).filter(s => s.t !== 'learn');

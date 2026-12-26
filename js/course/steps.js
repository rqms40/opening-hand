// Small helpers that keep the lesson files readable.
// Rows show cards: [label, [card, card, ...]] where a card is 'Name' or { n: 'Name', note, tapped }.
// An explanation is a list of beats: [what Rook says, the picture, Rook's pose]. js/figures.js lists the pictures.
// Keep each beat to a sentence or two, because the picture does the explaining.
export const learn = (h, beats) => ({ t: 'learn', h, beats });
// The first option is the right one. Options are shuffled when shown unless keep is set.
export const ask = (q, opts, why, extra = {}) => ({ t: 'ask', q, opts, why, ...extra });
export const tf = (q, truth, why, extra = {}) => ({ t: 'ask', q, opts: truth ? ['True', 'False'] : ['False', 'True'], tf: true, why, ...extra });
export const spot = (card, q, part, why) => ({ t: 'spot', card, q, part, why });
// Items are given in the right order.
export const order = (q, items, why, extra = {}) => ({ t: 'order', q, items, why, ...extra });
export const match = (q, pairs, why, extra = {}) => ({ t: 'match', q, pairs, why, ...extra });
export const pay = (card, lands, q, why) => ({ t: 'pay', card, lands, q, why });
// Answers are positions counted across all rows, starting at 0. An empty list means "none of them".
export const pick = (q, rows, a, why, extra = {}) => ({ t: 'pick', q, rows, a, why, ...extra });
export const num = (q, start, a, why, extra = {}) => ({ t: 'num', q, start, a, why, ...extra });

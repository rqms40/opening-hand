// The first thing a new player sees: who Rook is, what the game is, and what's inside a card.
import { learn, spot } from './steps.js';

const CARD = 'Colossal Dreadmaw';
export const welcome = skip => [
  learn('Hi, I’m Rook', [
    ['I’ll teach you Magic: The Gathering, one small step at a time.', { items: [['rook-hi']] }, null],
  ]),
  { t: 'choose', q: 'Have you played Magic before?', opts: [['rook-cheer', 'No, I’m brand new'], ['you-talk', 'Yes, I know the basics', skip]] },
  learn('A battle for two', [
    ['Magic is a card game. This is you, and this is your opponent.', { duel: [20, 20] }, 'point'],
    ['You use cards to call up creatures and cast spells.', { cards: ['Serra Angel', 'Colossal Dreadmaw', 'Lightning Bolt'] }],
  ]),
  learn('What’s inside a card?', [
    ['This is a Magic card. Let’s go through it, one part at a time.', { card: CARD }, 'hi'],
    ['**The name.** This big fellow is Colossal Dreadmaw.', { card: CARD, hl: 'name' }],
    ['**The cost.** You pay this much magic energy, called mana, to play it.', { card: CARD, hl: 'cost' }],
    ['**The picture.** It’s only there to look good.', { card: CARD, hl: 'art', big: 'Just art' }],
    ['**The type.** It says what kind of card this is. This one is a creature, so it can fight.', { card: CARD, hl: 'type' }],
    ['**The rules.** They say what the card can do. You’ll learn words like “trample” later.', { card: CARD, hl: 'text', big: 'What it does' }],
    ['**The strength.** It deals 6 damage, and it takes 6 damage to kill it.', { card: CARD, hl: 'pt' }],
  ]),
  spot(CARD, 'Your turn! Tap the part that says what this card costs.', 'cost', 'The cost is always at the top right.'),
  spot(CARD, 'Now tap the part that says how strong it is.', 'pt', 'Bottom right. The first number is the damage it deals, the second is how much it can take.'),
];

import { learn, ask, tf, order, match, pick, num, pay } from './steps.js';

export default [
{
  id: 'combat', title: 'Combat', blurb: 'Who attacks, who blocks, and who walks away.',
  lessons: [
    { id: 'attacking', title: 'Attacking', icon: 'sword', steps: [
      learn('You attack the player', [
        ['On your turn, choose who attacks and turn them sideways.', { cards: [{ n: 'Centaur Courser', note: 'Ready' }, '>', { n: 'Centaur Courser', tapped: true, note: 'Attacking' }] }],
        ['You attack **the player** or a planeswalker, never a creature.', { duel: [20, 17], from: [20, 20], with: 'Centaur Courser' }],
        ['Then your opponent decides which of their creatures get in the way.', { items: [['rival-talk', 'Opponent'], '>', ['shield', 'Block or not?']] }, 'think'],
      ]),
      pick('It’s your turn. Which of your creatures can attack?', [['Your side', [{ n: 'Centaur Courser', note: 'here since last turn' }, { n: 'Runeclaw Bear', note: 'cast this turn' }, { n: 'Llanowar Elves', note: 'tapped for mana', tapped: true }, { n: 'Hill Giant', note: 'here since last turn' }]]], [0, 3], 'The Bear just arrived, and tapped creatures can’t attack.', { multi: true }),
      num('You’re at 20. Your opponent attacks with both of these and you don’t block. What’s your life total?', 20, 14, '3 from Hill Giant and 3 from Centaur Courser is 6.', { rows: [['Attacking you', ['Hill Giant', 'Centaur Courser']]], sim: { atk: ['Hill Giant', 'Centaur Courser'], blocks: {}, life: 20 } }),
      learn('Attacking has a price', [
        ['An attacker stays tapped, so it can’t block on your opponent’s next turn.', { cards: [{ n: 'Hill Giant', tapped: true, note: 'Can’t block' }] }],
        ['It untaps when your own turn starts.', { cards: [{ n: 'Hill Giant', tapped: true, note: 'Their turn' }, '>', { n: 'Hill Giant', note: 'Your turn' }] }],
        ['So before you attack, ask: **what can hit me back?**', { items: [['rival-talk', 'Their turn'], '>', ['sword', 'Hits you?']] }, 'think'],
      ]),
      ask('You have one creature, a 3/3, and attack with it. On your opponent’s turn, can it block?', ['No, it’s still tapped', 'Yes, it untaps after combat', 'Yes, but only once'], 'It stays tapped until your next untap step.', { fig: { cards: [{ n: 'Hill Giant', tapped: true, note: 'Attacked this turn' }] } }),
      ask('You’re at 4 life. You have one 3/3, and your opponent has two untapped 2/2s and 20 life. What’s the safest play?', ['Keep the 3/3 home to block', 'Attack with the 3/3', 'It makes no difference'], 'If you attack, it’s tapped, and two 2/2s hit you for exactly 4. At home, it can block one of them.', { fig: { items: [['Hill Giant', 'Yours'], ['Walking Corpse', 'Theirs'], ['Runeclaw Bear', 'Theirs']] } }),
      tf('You have to attack with all your creatures or none.', false, 'Choose any number, including none. Each creature is its own decision.'),
    ] },
    { id: 'blocking', title: 'Blocking', icon: 'shield', steps: [
      learn('The defender picks the fights', [
        ['When you’re attacked, your untapped creatures can block.', { items: [['Hill Giant', 'Attacking'], ['shield', 'Block'], ['Runeclaw Bear', 'Yours']] }],
        ['One creature can block **one** attacker.', { items: [['paw', 'Yes', 'good'], '>', ['sword', 'One attacker']] }],
        ['But several can gang up on the same attacker.', { items: [['Runeclaw Bear', 'Yours'], ['Runeclaw Bear', 'Yours'], '>', ['Hill Giant', 'Attacking']] }],
        ['Blocking doesn’t tap them.', { cards: [{ n: 'Runeclaw Bear', note: 'Still upright' }] }],
      ]),
      num('You’re at 20. Two creatures attack, and your Bear blocks the Centaur. What’s your life total afterwards?', 20, 17, 'The Centaur is blocked, so it deals nothing to you. Hill Giant gets through for 3.', { rows: [['Attacking you', ['Centaur Courser', 'Hill Giant']], ['Blocking the Centaur', ['Runeclaw Bear']]], sim: { atk: ['Centaur Courser', 'Hill Giant'], blocks: { 0: ['Runeclaw Bear'] }, life: 20 } }),
      ask('A 6/4 is blocked by a 1/1. How much damage does the defending **player** take?', ['0', '5', '6', '1'], 'A blocked creature deals its damage to the blocker. Extra damage doesn’t spill over, unless the attacker has trample.', { rows: [['Attacking', ['Craw Wurm']], ['Blocking', ['Llanowar Elves']]] }),
      learn('Chump blocks', [
        ['A huge creature is coming, and the damage would finish you.', { items: [['Craw Wurm', '6 damage'], '>', ['you-sad', '4 life']] }, 'sad'],
        ['So you put a tiny creature in the way. It dies, but you live. That’s a **chump block**.', { fight: ['Craw Wurm', 'Llanowar Elves'] }],
        ['It costs you a card, so save it until you need it.', { items: [['card', 'Costs a card', 'bad'], ['heart', 'Saves you', 'good']] }],
      ]),
      ask('You’re at 20 life. A 6/4 attacks and your only creature is Llanowar Elves. Block?', ['No, take 6 and keep the Elves', 'Yes, always protect your life'], 'You can afford 6. The Elves will make mana every turn for the rest of the game.', { rows: [['Attacking you', ['Craw Wurm']], ['Your side', ['Llanowar Elves']]] }),
      ask('Same attack, but now you’re at 5 life. Block?', ['Yes, or you lose', 'No, keep the Elves'], '6 damage would finish you. Now the Elves are worth giving up.', { rows: [['Attacking you', ['Craw Wurm']], ['Your side', ['Llanowar Elves']]] }),
      ask('Your opponent has one creature and it’s tapped. You attack. What can they block with?', ['Nothing', 'The tapped creature', 'A land'], 'Only untapped creatures can block. Always check for this.', { fig: { cards: [{ n: 'Hill Giant', tapped: true, note: 'Theirs' }] } }),
    ] },
    { id: 'damage', title: 'Who survives?', icon: 'skull', steps: [
      learn('They hit each other at once', [
        ['A blocked creature and its blocker hit each other **at the same time**.', { fight: ['Hill Giant', 'Walking Corpse'], at: 1 }],
        ['Each deals damage equal to its **power**.', { fight: ['Hill Giant', 'Walking Corpse'], at: 2 }],
        ['Compare that with **toughness**. Here only the Corpse dies. Sometimes both do, or neither.', { fight: ['Hill Giant', 'Walking Corpse'] }],
      ]),
      pick('Which creatures die?', [['Attacking', ['Centaur Courser']], ['Blocking', ['Runeclaw Bear']]], [1], 'The Centaur deals 3 to a toughness of 2, so the Bear dies. The Bear deals 2 to a toughness of 3, so the Centaur lives.', { multi: true, sim: { atk: ['Centaur Courser'], blocks: { 0: ['Runeclaw Bear'] } } }),
      pick('Which creatures die?', [['Attacking', ['Walking Corpse']], ['Blocking', ['Runeclaw Bear']]], [0, 1], 'Each deals 2 to a toughness of 2. Both die. Players call this a **trade**.', { multi: true, sim: { atk: ['Walking Corpse'], blocks: { 0: ['Runeclaw Bear'] } } }),
      pick('Which creatures die?', [['Attacking', ['Runeclaw Bear']], ['Blocking', ['Wall of Omens']]], [], 'The Bear deals 2 to a toughness of 4. The Wall has 0 power and deals nothing. They bounce off each other.', { multi: true, sim: { atk: ['Runeclaw Bear'], blocks: { 0: ['Wall of Omens'] } } }),
      pick('Which creatures die?', [['Attacking', ['Craw Wurm']], ['Blocking', ['Air Elemental']]], [0, 1], 'The Wurm deals 6 to a toughness of 4. The Elemental deals 4 to the Wurm’s toughness of 4. Both die.', { multi: true, sim: { atk: ['Craw Wurm'], blocks: { 0: ['Air Elemental'] } } }),
      ask('Your 2/1 attacker trades with their 4/4 that cost five mana. Who came out ahead?', ['You did', 'They did', 'Nobody'], 'Both players lost one card, but yours was small and cheap and theirs was one of their best.', { fig: { items: [['#2/1', 'Yours'], ['skull', 'Trade'], ['#4/4', 'Theirs']] } }),
      ask('Your opponent’s Runeclaw Bear (2/2) attacks into your untapped Centaur Courser (3/3). They have untapped lands. What should you wonder?', ['Do they have a trick in hand?', 'Did they forget the rules?', 'Can the Bear fly?'], 'A bad-looking attack often means an instant like Giant Growth. You may still want to block, but think first.', { fig: { cards: [{ n: 'Runeclaw Bear', note: 'Attacking' }, { n: 'Centaur Courser', note: 'Yours' }] } }),
    ] },
    { id: 'gangs', title: 'Two against one', icon: 'shield', steps: [
      learn('Double blocks', [
        ['Two or more creatures can block the same attacker.', { items: [['Walking Corpse', 'Blocking'], ['Walking Corpse', 'Blocking'], '>', ['Centaur Courser', 'Attacking']] }],
        ['Together they can beat something neither could beat alone.', { eq: ['2', '+', '2', '=', '4 damage'] }, 'cheer'],
        ['The attacking player chooses how to split the attacker’s damage between them.', { items: [['sword', '3 damage'], '>', ['#2', 'One blocker'], ['#1', 'The other']] }],
      ]),
      pick('Hill Giant attacks and two Bears block. The attacker puts 2 damage on the first Bear and 1 on the second. Who dies?', [['Attacking', ['Hill Giant']], ['Blocking together', ['Runeclaw Bear', { n: 'Runeclaw Bear' }]]], [0, 1], 'The Bears deal 4 together, which kills the Giant. The Giant only has enough damage for one Bear.', { multi: true, sim: { atk: ['Hill Giant'], blocks: { 0: ['Runeclaw Bear', 'Runeclaw Bear'] }, split: [2, 1] } }),
      pick('Craw Wurm (6/4) attacks. Centaur Courser and Runeclaw Bear block together. The attacker splits the damage to kill as much as possible. Who dies?', [['Attacking', ['Craw Wurm']], ['Blocking together', ['Centaur Courser', 'Runeclaw Bear']]], [0, 1, 2], 'The blockers deal 5, which beats the Wurm’s toughness of 4. The Wurm’s 6 damage covers both 3 and 2.', { multi: true, sim: { atk: ['Craw Wurm'], blocks: { 0: ['Centaur Courser', 'Runeclaw Bear'] }, split: [4, 2] } }),
      ask('Why can a double block go wrong?', ['One trick from the attacker can cost you both creatures', 'You lose life for each blocker', 'Blockers tap and stay tapped'], 'If they save their attacker with an instant, you might lose two creatures for nothing.', { fig: { items: [['paw', 'Blocker'], ['paw', 'Blocker'], '>', ['sword', 'Attacker']] } }),
      ask('Two 3/3s attack you. You have two 2/2s and you’re at 10 life. How could you kill one attacker?', ['Block one of them with both 2/2s', 'Block each with one 2/2', 'Don’t block'], 'Together the 2/2s deal 4 damage, enough for one 3/3. You take 3 from the other, going to 7.', { fig: { items: [['#3/3', 'Attacking'], ['#3/3', 'Attacking'], ['#2/2', 'Yours'], ['#2/2', 'Yours']] } }),
      tf('One untapped creature can block two attackers at once.', false, 'One blocker stops one attacker, unless the card says otherwise.', { fig: { items: [['paw', 'One blocker'], '>', ['sword', 'Attacker'], ['sword', 'Attacker']] } }),
    ] },
    { id: 'plan', title: 'When to attack', icon: 'eye', steps: [
      learn('Two questions', [
        ['**If they block in the best way, am I happy?** If yes, attack.', { items: [['shield', 'Their best block'], '>', ['you-cheer', 'Still happy?']] }, 'think'],
        ['**What can they do to me next turn?** Your attackers will be tapped.', { items: [[{ n: 'Hill Giant', tapped: true }, 'Tapped'], ['rival-talk', 'Their turn']] }, 'think'],
      ]),
      ask('You have Craw Wurm (6/4). They have one Runeclaw Bear and 12 life. Attack?', ['Yes', 'No'], 'If the Bear blocks, it dies and your Wurm lives. If it doesn’t, they take 6. Both are good for you.', { rows: [['Your side', ['Craw Wurm']], ['Their side', ['Runeclaw Bear']]] }),
      ask('You have Runeclaw Bear (2/2). They have an untapped Centaur Courser (3/3). You have no tricks. Attack?', ['No', 'Yes'], 'They’ll block, your Bear will die and the Centaur won’t. Wait for something better.', { keep: false, rows: [['Your side', ['Runeclaw Bear']], ['Their side', ['Centaur Courser']]] }),
      ask('They’re at 5 life with no untapped creatures. You have Hill Giant (3/3) and Walking Corpse (2/2), both ready. What do you do?', ['Attack with both and win', 'Attack with Hill Giant only', 'Keep both home'], '3 + 2 is exactly 5, and nothing can block. Count for this every turn. Players call it **lethal**.', { rows: [['Your side', ['Hill Giant', 'Walking Corpse']]] }),
      ask('You’re ahead on life, 18 to 6, and you have more creatures. What’s usually the right mood?', ['Keep the pressure on', 'Stop attacking and wait'], 'Every extra turn gives them a chance to draw what they need. When you’re ahead, try to finish.', { fig: { duel: [18, 6] } }),
      learn('Life is there to be used', [
        ['Going from 20 to 14 costs you nothing by itself.', { duel: [14, 20], from: [20, 20] }],
        ['Only the **last** point really matters.', { items: [['heart', 'The last one']] }],
        ['Losing your creatures early often hurts more than taking a few hits.', { items: [['paw', 'Keep these', 'good'], ['heart', 'Spend a little']] }],
      ]),
    ] },
  ],
},
{
  id: 'keywords', title: 'Keywords', blurb: 'One word on a card, a whole rule behind it.',
  lessons: [
    { id: 'evasion', title: 'Hard to block', icon: 'wing', steps: [
      learn('Flying and reach', [
        ['**Flying:** it goes over most creatures, so they can’t block it.', { items: [['Wind Drake', 'Flying'], '>', ['wing', 'Over their heads']] }],
        ['Only creatures with **flying** or **reach** can block it.', { cards: [{ n: 'Air Elemental', note: 'Flying' }, { n: 'Giant Spider', note: 'Reach' }] }],
      ]),
      pick('Wind Drake attacks you. Which of your creatures can block it?', [['Attacking you', ['Wind Drake']], ['Your side', ['Centaur Courser', 'Giant Spider', 'Air Elemental', 'Hill Giant']]], [2, 3], 'The Spider has reach and the Elemental has flying. The others can only watch.', { multi: true, from: 1 }),
      ask('Can Air Elemental, which has flying, block a creature **without** flying?', ['Yes', 'No'], 'Flying limits who can block it, not what it can block.', { rows: [['', ['Air Elemental']]] }),
      learn('Menace', [
        ['**Menace:** it takes two or more creatures to block it.', { items: [['Boggart Brute', 'Menace'], ['#1', 'Not allowed', 'bad'], ['#2+', 'Fine', 'good']] }],
      ]),
      ask('Boggart Brute attacks and you have one untapped creature, a 6/6. Can it block?', ['No, menace needs two blockers', 'Yes, it’s big enough'], 'Size doesn’t matter. One creature can’t block it alone.', { rows: [['Attacking you', ['Boggart Brute']], ['Your side', ['Colossal Dreadmaw']]] }),
      learn('Trample', [
        ['**Trample:** when it’s blocked, the extra damage goes through to the player.', { items: [['Colossal Dreadmaw', '6 damage'], '>', ['Walking Corpse', 'Takes 2'], '>', ['heart', '4 gets through']] }],
      ]),
      num('You’re at 20. Colossal Dreadmaw attacks and you block with Runeclaw Bear. What’s the lowest your life can end up?', 20, 16, 'The Bear needs 2 damage. The other 4 trample over to you.', { rows: [['Attacking you', ['Colossal Dreadmaw']], ['Blocking', ['Runeclaw Bear']]], sim: { atk: ['Colossal Dreadmaw'], blocks: { 0: ['Runeclaw Bear'] }, life: 20 } }),
      match('Match the keyword.', [['Flying', 'Blocked only by flying or reach'], ['Reach', 'Can block flying'], ['Menace', 'Needs two or more blockers'], ['Trample', 'Extra damage hits the player']], 'These four decide most attacks.'),
    ] },
    { id: 'fighters', title: 'Better in a fight', icon: 'sword', steps: [
      learn('First strike', [
        ['**First strike:** it hits before normal creatures do.', { items: [['Youthful Knight', 'Hits first', 'good'], '>', ['Walking Corpse', 'Hits second']] }],
        ['If that kills the other creature, it never gets to hit back.', { fight: ['Youthful Knight', 'Walking Corpse'] }],
        ['**Double strike:** it hits first, then hits again at the normal time.', { items: [['Fencing Ace', 'Double strike'], ['sword', 'First hit'], ['sword', 'Second hit']] }],
      ]),
      pick('Which creatures die?', [['Attacking', ['Youthful Knight']], ['Blocking', ['Runeclaw Bear']]], [1], 'The Knight deals 2 first and the Bear dies before it can hit back.', { multi: true, sim: { atk: ['Youthful Knight'], blocks: { 0: ['Runeclaw Bear'] } } }),
      pick('Which creatures die?', [['Attacking', ['Youthful Knight']], ['Blocking', ['Centaur Courser']]], [0], 'The Knight’s 2 damage isn’t enough for a toughness of 3. The Centaur survives and hits back.', { multi: true, sim: { atk: ['Youthful Knight'], blocks: { 0: ['Centaur Courser'] } } }),
      num('Your opponent is at 20. Fencing Ace, a 1/1 with double strike, attacks. You cast Giant Growth on it (+3/+3) and nobody blocks. What’s their life total?', 20, 12, 'It’s a 4/4 that hits twice. 4 + 4 is 8.', { rows: [['Attacking', [{ n: 'Fencing Ace', note: '+3/+3' }]]], sim: { atk: ['Fencing Ace'], pump: { 'Fencing Ace': 3 }, blocks: {}, life: 20 } }),
      learn('Deathtouch', [
        ['**Deathtouch:** any damage it deals to a creature kills it. Even 1.', { items: [['Typhoid Rats', '1 damage'], '>', ['Hill Giant', 'Dies', 'bad']] }],
      ]),
      pick('Which creatures die?', [['Attacking', ['Craw Wurm']], ['Blocking', ['Typhoid Rats']]], [0, 1], 'The Rats deal 1 damage, and with deathtouch that’s plenty. The Wurm kills the Rats too. A one-mana card for a six-mana card!', { multi: true, sim: { atk: ['Craw Wurm'], blocks: { 0: ['Typhoid Rats'] } } }),
      pick('Which creatures die?', [['Attacking', ['Youthful Knight']], ['Blocking', ['Typhoid Rats']]], [1], 'First strike again. The Rats die before their deathtouch can do anything.', { multi: true, sim: { atk: ['Youthful Knight'], blocks: { 0: ['Typhoid Rats'] } } }),
    ] },
    { id: 'speed', title: 'Life and speed', icon: 'heart', steps: [
      learn('Lifelink', [
        ['**Lifelink:** when it deals damage, you gain that much life.', { items: [['Vampire Nighthawk', 'Deals 2'], '>', ['heart', 'You gain 2', 'good']] }],
        ['It works whether it hits a player or a creature.', { items: [['rival-sad', 'A player', 'good'], ['paw', 'A creature', 'good']] }],
      ]),
      num('You’re at 10. Your Child of Night (2/1, lifelink) attacks and isn’t blocked. What’s **your** life total?', 10, 12, 'It deals 2 damage, so you gain 2. Your opponent loses 2 as well, which makes it a swing of 4.', { rows: [['Attacking', ['Child of Night']]] }),
      learn('Vigilance and haste', [
        ['**Vigilance:** attacking doesn’t tap it, so it can still block afterwards.', { items: [['Serra Angel', 'Vigilance'], ['sword', 'Attacks', 'good'], ['shield', 'And blocks', 'good']] }],
        ['**Haste:** it can attack, or use {T} abilities, the turn it arrives.', { items: [['Raging Goblin', 'Just arrived'], '>', ['sword', 'Go!', 'good']] }],
      ]),
      ask('You attacked with Serra Angel. On your opponent’s turn, can she block?', ['Yes, vigilance kept her untapped', 'No, attackers are always tapped'], 'Attack and defend, both. This is why Serra Angel has been a favorite for decades.', { rows: [['', ['Serra Angel']]] }),
      learn('Flash and defender', [
        ['**Flash:** you can cast it any time you could cast an instant.', { items: [['Ambush Viper', 'Flash'], '>', ['clock', 'Nearly any time', 'good']] }],
        ['**Defender:** it can’t attack. It’s there to block.', { items: [['Wall of Omens', 'Defender'], ['sword', 'No', 'bad'], ['shield', 'Yes', 'good']] }],
      ]),
      ask('Your opponent attacks with a 6/4. You have two open mana and Ambush Viper (2/1, flash, deathtouch). What can you do?', ['Cast it before blocks, then block with it', 'Nothing until your turn', 'Cast it after damage to undo the attack'], 'Cast it once they’ve attacked, then block. Deathtouch does the rest.', { rows: [['Attacking you', ['Craw Wurm']], ['In your hand', ['Ambush Viper']]] }),
      match('Match the keyword.', [['Lifelink', 'Damage also gains you life'], ['Vigilance', 'Attacks without tapping'], ['Haste', 'No waiting a turn'], ['Defender', 'Can’t attack']], 'Many cards print a reminder in brackets, so you don’t have to know them all.'),
    ] },
    { id: 'protection', title: 'Hard to remove', icon: 'shield', steps: [
      learn('Hexproof and ward', [
        ['**Hexproof:** your opponents can’t target it. You still can.', { items: [['Gladecover Scout', 'Hexproof'], ['rival-sad', 'Can’t', 'bad'], ['you-cheer', 'Can', 'good']] }],
        ['**Ward:** they can target it, but they have to pay extra or their spell is countered.', { items: [['bolt', 'Their spell'], '>', ['shield', 'Ward'], '>', ['coin', 'Pay extra']] }],
      ]),
      ask('Your opponent’s creature has hexproof. Which card can still get rid of it?', ['Day of Judgment', 'Murder', 'Lightning Bolt', 'Swords to Plowshares'], 'Hexproof stops **targeting**. Day of Judgment destroys everything and targets nothing.', { rows: [['Their side', ['Gladecover Scout']]] }),
      ask('Can you cast Giant Growth on your **own** hexproof creature?', ['Yes', 'No'], 'Hexproof only stops opponents.', { fig: { cards: ['Giant Growth', '>', { n: 'Gladecover Scout', note: 'Yours' }] } }),
      ask('A creature has “Ward {2}”. You want to cast Shock on it. How much mana do you need altogether?', ['3', '1', '2', '4'], '{R} for Shock, plus {2} for ward. Without the extra two, Shock is countered.', { fig: { items: [['Shock', 'You cast'], '>', ['shield', 'Ward {2}']] } }),
      learn('Indestructible', [
        ['**Indestructible:** damage and “destroy” effects don’t kill it.', { items: [['Darksteel Myr', 'Indestructible'], ['sword', 'No', 'bad'], ['skull', 'No', 'bad']] }],
        ['There are other ways. Exile it, return it to a hand, make its owner sacrifice it, or shrink its toughness to 0.', { items: [['exile', 'Exile'], ['hand', 'To a hand'], ['grave', 'Sacrifice'], ['#x/0', 'No toughness']] }],
      ]),
      pick('Which of these can get rid of Darksteel Myr?', [['', ['Murder', 'Swords to Plowshares', 'Day of Judgment', 'Unsummon']]], [1, 3], 'Exiling it and returning it to a hand both work. Murder and Day of Judgment say “destroy”, and it can’t be destroyed.', { multi: true, side: 'Darksteel Myr' }),
    ] },
    { id: 'actions', title: 'Words on spells', icon: 'eye', steps: [
      learn('Looking ahead', [
        ['**Scry 1:** look at your top card. Leave it on top, or put it on the bottom.', { items: [['deck', 'Top card'], '>', ['eye', 'Look'], '>', ['deck', 'Top or bottom']] }],
        ['**Surveil 1:** the same, but a card you don’t want goes to your graveyard.', { items: [['deck', 'Top card'], '>', ['eye', 'Look'], '>', ['grave', 'Top or graveyard']] }],
        ['**Mill 3:** put the top three cards of a library into the graveyard.', { items: [['deck', 'Library'], '>', ['#3', 'Cards'], '>', ['grave', 'Graveyard']] }],
      ]),
      ask('You cast Opt with plenty of spells in hand but only two lands. Scry shows you a big, expensive creature. What do you do?', ['Put it on the bottom', 'Keep it on top'], 'You need lands. Send it away, then draw a fresh card and hope for one.', { rows: [['', ['Opt']]] }),
      ask('What’s the difference between scry and surveil?', ['Where the cards you don’t want go', 'How many cards you draw', 'Only one works on your own library'], 'Scry puts them on the bottom of your library. Surveil puts them in your graveyard.'),
      learn('Fight', [
        ['When two creatures **fight**, each deals damage equal to its power to the other.', { fight: ['Hill Giant', 'Walking Corpse'], word: 'Fighting', at: 2 }],
        ['Nobody attacks or blocks, so it can happen in your main phase.', { card: 'Prey Upon', hl: 'text', big: 'Fight!' }],
      ]),
      pick('You cast Prey Upon. Your Centaur Courser fights their Savannah Lions. Who dies?', [['Yours', ['Centaur Courser']], ['Theirs', ['Savannah Lions']]], [1], 'The Centaur deals 3 to a toughness of 1. The Lions deal 2 to a toughness of 3.', { multi: true, sim: { atk: ['Centaur Courser'], blocks: { 0: ['Savannah Lions'] } } }),
      learn('Treasure and prowess', [
        ['**Treasure** is an artifact token. Tap and sacrifice it for one mana of any color.', { items: [['coin', 'Treasure'], '>', ['{W}', 'Any'], ['{B}', 'color'], ['{G}', 'you like']] }],
        ['**Prowess:** when you cast a noncreature spell, this creature gets +1/+1 for the turn.', { items: [['Monastery Swiftspear', 'A 1/2'], '+', ['Opt', 'Cast a spell'], '=', ['#2/3', 'This turn', 'good']] }],
      ]),
      num('Your opponent is at 20. You attack with Monastery Swiftspear (1/2, prowess), then cast Shock **at your opponent** before damage. Nobody blocks. What’s their life total?', 20, 16, 'Shock deals 2. Prowess makes the Swiftspear a 2/3, which deals 2 more.', { rows: [['Attacking', ['Monastery Swiftspear']], ['You cast', ['Shock']]] }),
    ] },
  ],
},
{
  id: 'stack', title: 'The stack', blurb: 'What happens when both players want to do something at once.',
  lessons: [
    { id: 'waiting', title: 'Spells wait their turn', icon: 'stack', steps: [
      learn('Casting isn’t instant', [
        ['A spell doesn’t happen right away. First it waits on **the stack**.', { stack: ['Murder'] }],
        ['Your opponent gets a chance to answer.', { items: [['rival-talk', 'Opponent'], ['chat', '“In response…”']] }],
        ['No answer? Then it **resolves**, which means it does what it says.', { items: [['Murder', 'On the stack'], '>', ['skull', 'It happens', 'good']] }],
      ]),
      learn('Last in, first out', [
        ['If someone answers with another spell, it goes **on top**.', { stack: ['Unsummon', 'Murder'] }],
        ['The top one happens first. Then the one below it.', { stack: ['Unsummon', 'Murder'] }],
        ['It’s like a pile of plates. You always take the top one.', { items: [['stack', 'Top one first']] }],
      ]),
      order('Your opponent casts Shock on your Bear. You answer with Giant Growth. Which happens first?', ['Giant Growth', 'Shock'], 'Giant Growth went on last, so it resolves first. The Bear is a 5/5 when Shock deals its 2 damage, and it lives.', { stack: true }),
      order('You cast Lightning Bolt. They answer with Cancel. You answer that with Counterspell on their Cancel. Put them in the order they happen.', ['Counterspell', 'Cancel', 'Lightning Bolt'], 'Your Counterspell stops Cancel. Cancel never happens, so your Bolt goes through.', { stack: true, fizzle: 'Cancel' }),
      ask('What does **resolve** mean?', ['The spell happens', 'The spell is stopped', 'The spell goes back to your hand'], 'You’ll hear “Does it resolve?” It means “Are you going to stop this?”', { fig: { stack: ['Shock'] } }),
      tf('Playing a land uses the stack, so your opponent can counter it.', false, 'Lands aren’t spells. You just put them down and nobody can answer. Tapping a land for mana can’t be answered either.', { fig: { cards: ['Forest'] } }),
    ] },
    { id: 'counters', title: 'Saying no', icon: 'drop', steps: [
      learn('Countering', [
        ['A **counterspell** stops a spell while it’s waiting on the stack.', { stack: ['Counterspell', 'Divination'] }],
        ['The stopped spell goes to the graveyard and does nothing.', { items: [['Divination', 'Countered', 'bad'], '>', ['grave', 'Graveyard']] }],
        ['Once a spell has resolved, it’s too late to counter it.', { items: [['clock', 'Too late', 'bad']] }, 'sad'],
      ]),
      ask('Your opponent’s Serra Angel is on the battlefield. Can you Counterspell it?', ['No, it already resolved', 'Yes, it’s still a spell', 'Yes, if you pay double'], 'On the battlefield it’s a creature, not a spell. You’d need something like Murder now.', { fig: { cards: ['Counterspell', '>', { n: 'Serra Angel', note: 'On the battlefield' }] } }),
      ask('Your opponent casts Day of Judgment. Which of these can stop it?', ['Negate', 'Essence Scatter'], 'Negate counters a **noncreature** spell. Essence Scatter only works on creature spells.', { rows: [['In your hand', ['Negate', 'Essence Scatter']]] }),
      ask('Your opponent casts Shivan Dragon. Which of these can stop it?', ['Essence Scatter', 'Negate'], 'The Dragon is a creature spell while it’s on the stack.', { rows: [['Being cast', ['Shivan Dragon']]] }),
      ask('Your opponent counters your spell. Do you get your mana back?', ['No', 'Yes', 'Only half'], 'You paid when you cast it. The mana and the card are both gone.', { fig: { items: [['drop', 'Spent mana'], ['you-sad', 'Countered']] } }),
      ask('You have three spells to cast and suspect your opponent has one counterspell. What’s a good plan?', ['Cast the one you care about least first', 'Cast your best one first', 'Wait until they run out of cards'], 'They may use their counterspell on it. If they don’t, you’ve learned something.', { fig: { items: [['#3', 'Your spells'], ['rival-talk', 'One counterspell?']] } }),
    ] },
    { id: 'responding', title: 'Answering at the right time', icon: 'bolt', steps: [
      learn('When the target disappears', [
        ['A spell checks its target again just before it happens.', { items: [['Murder', 'About to happen'], '>', ['eye', 'Still there?'], '>', ['Hill Giant', 'Target']] }, 'think'],
        ['If its only target is gone, the spell does nothing. Players say it **fizzles**.', { items: [['Murder', 'Fizzles', 'bad'], '>', ['#?', 'Nobody there']] }],
      ]),
      ask('They cast Murder on your Bear. You answer with Unsummon on your own Bear. What happens?', ['The Bear is safe in your hand and Murder does nothing', 'The Bear dies anyway', 'Murder picks a new target'], 'Unsummon happens first. Murder’s target is gone, so nothing happens.', { rows: [['They cast', ['Murder']], ['You answer with', ['Unsummon']]] }),
      learn('Tricks in combat', [
        ['The best time for a trick is **after** blocks and before damage.', { track: ['Attack', 'Block', 'Trick', 'Damage'], icons: ['sword', 'shield', 'bolt', 'skull'], on: 2 }],
        ['By then, nobody can change their blocks.', { items: [['Giant Growth', 'Surprise!', 'good']] }, 'cheer'],
      ]),
      pick('Your Bear attacks and Hill Giant blocks. You cast Giant Growth on your Bear before damage. Which creatures die?', [['Attacking', [{ n: 'Runeclaw Bear', note: '+3/+3' }]], ['Blocking', ['Hill Giant']]], [1], 'The Bear is a 5/5 now. It deals 5 to a toughness of 3 and survives 3 damage.', { multi: true, sim: { atk: ['Runeclaw Bear'], pump: { 'Runeclaw Bear': 3 }, blocks: { 0: ['Hill Giant'] } } }),
      ask('You cast Giant Growth on your Bear, a 2/2. Your opponent answers with Shock on it. What happens?', ['Shock happens first and the Bear dies', 'Giant Growth happens first and the Bear lives', 'Both happen at the same time'], 'Shock is on top. The Bear is still a 2/2 when it hits. Tricks are risky when your opponent has mana open.', { rows: [['You cast', ['Giant Growth']], ['They answer with', ['Shock']]] }),
      ask('Your Bear attacks. A 4/4 blocks it. **After** blocks, you Unsummon the 4/4. Does the Bear damage the player?', ['No, it still counts as blocked', 'Yes, nothing is in the way now'], 'Once blocked, it stays blocked for that combat, even if the blocker leaves. Trample is the exception.', { fig: { cards: [{ n: 'Runeclaw Bear', note: 'Attacking' }, { n: 'Air Elemental', note: 'Blocking' }, { n: 'Unsummon', note: 'You cast' }] } }),
    ] },
    { id: 'abilities', title: 'Abilities', icon: 'gem', steps: [
      learn('Three kinds', [
        ['**Always on.** It just works, all the time.', { card: 'Glorious Anthem', hl: 'text', big: 'Always on' }],
        ['**You choose to use it.** Look for the colon. Pay what’s before it to get what’s after.', { card: 'Prodigal Pyromancer', hl: 'text', big: 'Cost: effect' }],
        ['**It happens by itself.** Look for *when*, *whenever* or *at*.', { card: 'Elvish Visionary', hl: 'text', big: 'When…' }],
      ]),
      match('Match the text to its kind.', [['Creatures you control get +1/+1', 'Always on'], ['{T}: This creature deals 1 damage to any target', 'You choose to use it'], ['When this creature enters, draw a card', 'Happens by itself']], 'Colon means you pay for it. When, whenever or at means it’s automatic.'),
      ask('Shivan Dragon says “{R}: This creature gets +1/+0 until end of turn.” You have three spare red mana. How big can it get this turn?', ['8/5', '6/5', '8/8', '5/5'], 'There’s no {T} in the cost, so you can use it as often as you can pay. Three times is +3/+0.', { rows: [['', ['Shivan Dragon']]] }),
      ask('Can Prodigal Pyromancer use its ability twice in one turn?', ['No, it has to tap', 'Yes, if you have mana', 'Yes, once on each player'], 'Tapping is the cost, and it’s already tapped after the first time.', { rows: [['', ['Prodigal Pyromancer']]] }),
      ask('You cast Elvish Visionary. Your opponent kills it as soon as it arrives. Do you still draw a card?', ['Yes', 'No'], 'The ability went off when it entered. After that it doesn’t need the creature anymore.', { rows: [['', ['Elvish Visionary']]] }),
      ask('Your opponent uses Prodigal Pyromancer’s ability. You cast Shock and kill it in answer. What about the 1 damage?', ['It still happens', 'It’s stopped'], 'Same idea. Once an ability is on the stack, getting rid of its source doesn’t stop it.', { fig: { cards: [{ n: 'Prodigal Pyromancer', note: 'Ability used' }, { n: 'Shock', note: 'You answer' }] } }),
    ] },
  ],
},
{
  id: 'first-game', title: 'Your first game', blurb: 'Build a simple deck, sit down and play a real person.',
  lessons: [
    { id: 'deck', title: 'A simple deck', icon: 'card', steps: [
      learn('Sixty cards', [
        ['A normal deck has **at least 60 cards**.', { items: [['deck', '60 or more']] }],
        ['You can have up to **four copies** of a card. Basic lands are unlimited.', { cards: ['Runeclaw Bear', 'Runeclaw Bear', 'Runeclaw Bear', 'Runeclaw Bear'] }],
        ['You can play more than 60, but then you’ll see your best cards less often.', { items: [['star', 'Your best card'], '>', ['deck', 'Harder to find']] }, 'think'],
      ]),
      ask('What’s the most copies of Lightning Bolt you can put in a normal 60-card deck?', ['4', '1', '2', 'As many as you like'], 'Four of any card with the same name. Basic lands are the exception.', { fig: { cards: ['Lightning Bolt'] } }),
      learn('How many lands?', [
        ['A good start is **about 24 lands** in a deck of 60.', { eq: ['24 lands', '+', '36 others', '=', '60'] }],
        ['That’s two in every five cards.', { cards: ['Forest', 'Forest', 'Runeclaw Bear', 'Giant Growth', 'Giant Spider'] }],
        ['Mostly cheap cards? Play slightly fewer lands. Mostly expensive ones? Slightly more.', { items: [['#1–2', 'Mana each: fewer'], ['#5–6', 'Mana each: more']] }],
      ]),
      ask('Your friend built a 60-card deck with 12 lands. What will probably happen?', ['They’ll often be stuck unable to cast things', 'They’ll draw too many lands', 'Nothing, 12 is normal'], 'Only one card in five is a land, so many opening hands would have one or none.', { fig: { items: [['deck', '60 cards'], ['tree', '12 lands']] } }),
      learn('Keep it simple', [
        ['Pick **one or two colors**.', { items: [['{G}', 'Green'], '+', ['{W}', 'White']] }],
        ['More colors means more hands with the wrong lands.', { items: [['Swamp', 'Black'], ['Island', 'Blue'], ['Shock', 'Needs red', 'bad']] }, 'sad'],
        ['Play plenty of cheap cards, so you have something to do from the start.', { items: [['Savannah Lions', '1 mana'], ['Runeclaw Bear', '2 mana'], ['Centaur Courser', '3 mana']] }],
      ]),
      ask('Which plan is best for a first deck?', ['Two colors, lots of cheap creatures, a few removal spells', 'All five colors, so you’re ready for anything', 'Only big creatures, so you win every fight'], 'You want something to do from the second turn on.'),
      pick('You’re filling the two-mana spot in a green and white deck. Which of these fit?', [['', ['Runeclaw Bear', 'Goblin Piker', 'Pacifism', 'Doom Blade']]], [0, 2], 'The Bear is green and Pacifism is white, and both cost two. The Piker is red and Doom Blade is black.', { multi: true }),
    ] },
    { id: 'formats', title: 'Ways to play', icon: 'star', steps: [
      learn('Formats', [
        ['A **format** says which cards are allowed and how you build your deck.', { items: [['card', 'Which cards?'], ['deck', 'How many?']] }],
        ['**Standard** uses recent sets. **Pioneer** and **Modern** go further back.', { track: ['Modern', 'Pioneer', 'Standard'], icons: ['moon', 'clock', 'sun'] }],
        ['**Limited** means you open packs and build a deck on the spot.', { items: [['card', 'Open packs'], '>', ['deck', 'Build a deck']] }],
        ['Not sure? Ask what people are playing before you sit down.', { items: [['you-talk', 'You'], ['chat', '“Which format?”']] }],
      ]),
      learn('Commander', [
        ['**Commander** is the big social one, usually for four players.', { items: [['you-talk', 'You'], ['rival-talk', 'A friend'], ['you-cheer', 'A friend'], ['rival-cheer', 'A friend']] }, 'cheer'],
        ['Your deck is exactly **100 cards**, with one copy of each. Only basic lands can repeat.', { items: [['deck', '100 cards'], ['#×1', 'Of each card']] }],
        ['One legendary creature leads your deck.', { card: 'Isamaru, Hound of Konda', hl: 'type', big: 'Your commander' }],
        ['Everyone starts at **40 life**.', { items: [['heart', '40 life']] }],
      ]),
      match('Match the number to Commander.', [['Cards in your deck', '100'], ['Copies of each nonbasic card', '1'], ['Starting life', '40'], ['Players, usually', '4']], 'It’s a lot of cards to learn at once, so try a ready-made deck first.'),
      ask('Your commander is mono-green. Can you put Lightning Bolt in the deck?', ['No, only green and colorless cards fit', 'Yes, any card is fine', 'Yes, but only one'], 'Every card has to stay within your commander’s colors.', { fig: { items: [['{G}', 'Commander'], ['Lightning Bolt', 'Allowed?']] } }),
      ask('At a Limited event you build a deck from the packs you open. How big does it have to be?', ['At least 40 cards', 'At least 60 cards', 'Exactly 100 cards'], 'A common mix is 17 lands and 23 other cards.', { fig: { items: [['card', 'Open packs'], '>', ['deck', 'How big?']] } }),
      ask('You’re new and going to a game store for the first time. What’s the easiest way in?', ['Bring a ready-made deck and say you’re new', 'Build a perfect deck online first', 'Memorize every keyword'], 'Most stores have a casual night, and people like helping new players.', { fig: { items: [['you-talk', 'You'], '>', ['table', 'Game store']] } }),
    ] },
    { id: 'table', title: 'At the table', icon: 'hand', steps: [
      learn('Setting up', [
        ['Keep your lands close to you, with your creatures in front of them.', { zones: 'battlefield' }],
        ['Your library and graveyard go to one side.', { zones: ['library', 'graveyard'] }],
        ['Decide at random who goes first.', { items: [['coin', 'Flip a coin']] }],
        ['Shuffle well, and let your opponent cut or shuffle your deck too.', { items: [['deck', 'Your deck'], '>', ['rival-talk', 'Cuts it']] }],
      ]),
      order('Get a game started.', ['Shuffle your deck', 'Decide who goes first', 'Draw seven cards', 'Keep your hand or mulligan', 'Take the first turn'], 'Then you’re off.'),
      learn('Say it out loud', [
        ['Tell your opponent what you’re doing.', { items: [['you-talk', 'You'], ['chat', '“Two mana, Runeclaw Bear.”']] }],
        ['Then pause, so they can answer.', { items: [['clock', 'Wait'], '>', ['rival-talk', '“That’s fine.”']] }],
        ['“Go to combat?” “Any blocks?” “Your turn.” It keeps you both in the same place.', { items: [['you-cheer', 'You'], ['chat', '“Your turn.”'], ['rival-cheer', 'Opponent']] }],
      ]),
      ask('Your opponent plays a card you’ve never seen. What do you do?', ['Ask to read it', 'Pretend you know it', 'Look it up after the game'], 'Everyone asks, including people who’ve played for twenty years.', { fig: { items: [['rival-talk', 'Opponent'], ['#?', 'New card']] } }),
      ask('You notice you forgot to draw a card this turn. What’s best in a friendly game?', ['Say so, and agree how to fix it', 'Quietly draw two next turn', 'Say nothing'], 'Mistakes happen all the time. Being open about them is what people remember.', { fig: { items: [['deck', 'Library'], ['you-sad', 'Oops']] } }),
      ask('A rule comes up that neither of you knows. What now?', ['Look it up, or agree on something and check later', 'Whoever is older decides', 'Start the game again'], 'At a store event you can call a judge. At the kitchen table, don’t let it spoil the evening.', { fig: { items: [['you-talk', '“Hmm.”'], ['rival-talk', '“Hmm.”']] } }),
    ] },
    { id: 'mistakes', title: 'Easy mistakes', icon: 'eye', steps: [
      learn('Four habits that win games', [
        ['Play a **land** every turn if you can.', { items: [['tree', 'Land'], ['sword', 'Attack'], ['drop', 'Mana'], ['crown', 'Win?']], on: 0 }],
        ['**Attack** first, then cast creatures.', { items: [['tree', 'Land'], ['sword', 'Attack'], ['drop', 'Mana'], ['crown', 'Win?']], on: 1 }],
        ['Spend all your **mana**.', { items: [['tree', 'Land'], ['sword', 'Attack'], ['drop', 'Mana'], ['crown', 'Win?']], on: 2 }],
        ['Every turn, count whether you can **win** right now.', { items: [['tree', 'Land'], ['sword', 'Attack'], ['drop', 'Mana'], ['crown', 'Win?']], on: 3 }, 'think'],
      ]),
      ask('It’s turn three. You have three lands, a two-mana creature and a three-mana creature. What do you cast?', ['The three-mana creature', 'The two-mana creature', 'Nothing yet'], 'It uses all your mana. Next turn, with four lands, you can cast the other one with some to spare.', { fig: { items: [['tree', '3 lands'], ['Runeclaw Bear', '2 mana'], ['Centaur Courser', '3 mana']] } }),
      ask('Your opponent has one small creature. You have Murder in hand. What’s usually best?', ['Save it for something that matters', 'Use it now, you have the mana'], 'Removal is precious. Use it when a creature is really hurting you, or when it stops you from winning.', { fig: { cards: [{ n: 'Murder', note: 'In your hand' }, { n: 'Savannah Lions', note: 'Theirs' }] } }),
      ask('You have five creatures on the table and three more in hand. Your opponent plays white and has no creatures. Why might you hold some back?', ['They might destroy all creatures at once', 'You can only have five creatures', 'Creatures get weaker in a crowd'], 'Cards like Day of Judgment punish players who commit everything. If you’re already winning, keep something for afterwards.', { rows: [['What they might have', ['Day of Judgment']]] }),
      num('They’re at 7 life with no blockers. You attack with Air Elemental (4/4) and have Lightning Bolt with a Mountain open. How low can you get them this turn?', 7, 0, '4 from the Elemental and 3 from the Bolt is exactly 7. That’s a win.', { rows: [['Attacking', ['Air Elemental']], ['In your hand', ['Lightning Bolt']]] }),
      tf('Losing a lot of your first games means you’re doing something wrong.', false, 'Everybody loses early on. After each game, ask your opponent what they would have done differently.', { fig: { items: [['you-sad', 'Lost again']] } }),
    ] },
    { id: 'final', title: 'One last game', icon: 'crown', steps: [
      learn('Play it out', [
        ['Let’s play a short game from start to finish. You’re green, your opponent is red.', { duel: [20, 20] }, 'hi'],
        ['You’ve already learned everything in it. Good luck!', { items: [['{G}', 'You'], ['{R}', 'Opponent']] }, 'cheer'],
      ]),
      ask('You draw your opening hand. Keep it?', ['Keep it', 'Take a mulligan'], 'Three lands, an early play, a trick and something big for later.', { keep: true, rows: [['Your hand', ['Forest', 'Forest', 'Forest', 'Llanowar Elves', 'Runeclaw Bear', 'Giant Growth', 'Colossal Dreadmaw']]] }),
      pay('Llanowar Elves', ['Forest'], 'Turn one. You’ve played a Forest. Cast your Elves.', 'A perfect start. Next turn you’ll have three mana.'),
      ask('Turn two. You have two Forests and Llanowar Elves, so three mana. You drew Centaur Courser. What do you cast?', ['Centaur Courser', 'Runeclaw Bear', 'Giant Growth on the Elves'], 'It’s the biggest thing you can afford and it uses all three mana.', { rows: [['In your hand', ['Centaur Courser', 'Runeclaw Bear', 'Giant Growth']]] }),
      ask('On their turn, your opponent casts Shock on your Llanowar Elves. Your lands are tapped. What can you do?', ['Nothing this time', 'Cast Giant Growth', 'Block with the Centaur'], 'You spent everything on your own turn, so Giant Growth has to wait. Losing the Elves is fine, they’ve done their job.', { fig: { cards: ['Shock', '>', 'Llanowar Elves'] } }),
      pick('Turn four. Your Centaur attacks. Their Hill Giant blocks. You cast Giant Growth on the Centaur before damage. Which creatures die?', [['Attacking', [{ n: 'Centaur Courser', note: '+3/+3' }]], ['Blocking', ['Hill Giant']]], [1], 'The Centaur is a 6/6. It takes 3 and survives.', { multi: true, sim: { atk: ['Centaur Courser'], pump: { 'Centaur Courser': 3 }, blocks: { 0: ['Hill Giant'] } } }),
      ask('Same fight, but this time they answer your Giant Growth with Lightning Bolt on the Centaur. Which happens first?', ['Lightning Bolt, and the Centaur dies', 'Giant Growth, and the Centaur lives'], 'Last in, first out. The Centaur is still a 3/3 when the Bolt hits. A good play by them.', { rows: [['You cast', ['Giant Growth']], ['They answer with', ['Lightning Bolt']]] }),
      num('Turn seven. They’re at 5 life. You attack with Colossal Dreadmaw (6/6, trample) and they block with Goblin Piker (2/1). How low can their life go?', 5, 0, 'The Piker needs 1 damage. The other 5 trample over, which is exactly enough. You win!', { rows: [['Attacking', ['Colossal Dreadmaw']], ['Blocking', ['Goblin Piker']]], sim: { atk: ['Colossal Dreadmaw'], blocks: { 0: ['Goblin Piker'] }, life: 5 } }),
    ] },
  ],
},
];

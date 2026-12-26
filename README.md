# Opening Hand

A free website that teaches you to play Magic: The Gathering in short lessons with real cards: https://openinghand.vercel.app

Plain HTML, CSS and JavaScript with no build step. A push to `main` publishes the site on Vercel.

## Where things are

- `js/course/`: the lessons. `steps.js` explains each kind of question.
- `js/words.js`: the word list.
- `js/cards.js` and `img/cards/`: the cards used in the lessons, from Scryfall.
- `js/exercises.js` and `js/session.js`: how questions work and how a lesson runs.
- `sw.js`: keeps the lessons working offline.

## Preview and test

```bash
python3 -m http.server 8793
npm test
```

The test checks every answer key. For combat questions it works out the fight from the cards' real power, toughness and keywords.

## Credits

Opening Hand is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.

Card images and card data come from [Scryfall](https://scryfall.com), which doesn't run or endorse this site. The typefaces are Bowlby One and Hanken Grotesk, under the SIL Open Font License (see `fonts/`).

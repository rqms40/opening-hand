# Opening Hand

A free website that teaches you to play Magic: The Gathering in short lessons with real cards: https://openinghand.vercel.app

Plain HTML, CSS and JavaScript with no build step. A push to `main` publishes the site on Vercel.

## Where things are

- `js/course/`: the lessons. `steps.js` explains each kind of question. `welcome.js` is the hello for new players.
- `js/figures.js`: the pictures in the lessons. Its first lines list what you can draw. `img/cast/`: Rook (the guide), the two players and the props.
- `js/explain.js`: puts any card into plain words, shown when you tap it.
- `js/words.js`: the word list.
- `js/lookup.js`: finds cards, from this site or from Scryfall. `js/turner.js`: the card you can spin. `js/explain.js`: what a card says, in plain words.
- `js/cards.js` and `img/cards/`: the cards used in the lessons, from Scryfall.
- `js/exercises.js` and `js/session.js`: how questions work and how a lesson runs.
- `js/world.js`: the 3D map, its camera, skies and weather. Lessons and pages run inside it, with the camera down in one world. `js/lands.js` builds the eight worlds out of simple shapes.
- `js/hand.js`: the hand of lesson cards you play from. `js/fx.js`: sound effects, each world's air, and sparks.
- `js/music.js`: the music, a written tune for each world that the browser plays live. All of it uses the white notes of a piano, so any sound can overlap any other.
- `img/icons/`: the painted pieces on the lesson cards, rendered from the drawings in `js/dom.js`.
- `js/vendor/`: Three.js, and how to rebuild it.
- `style.css`: each world's colors are at the top. Its sky colors are also in `js/world.js`.
- `sw.js`: keeps the lessons working offline.

Without WebGL the map falls back to plain colored screens with the same cards. Real Magic cards are always shown whole and unchanged, as Scryfall asks, so keep effects around them and not on them. The card on the Look up page can be spun, and always comes to rest flat and whole.

## Preview and test

```bash
python3 -m http.server 8793
npm test
```

The tests check that every explanation is short and has a picture, and check every answer key. For combat questions it works out the fight from the cards' real power, toughness and keywords.

## Credits

Opening Hand is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.

Card images and card data come from [Scryfall](https://scryfall.com), which doesn't run or endorse this site. The typefaces are Grenze Gotisch and Hanken Grotesk, under the SIL Open Font License (see `fonts/`).

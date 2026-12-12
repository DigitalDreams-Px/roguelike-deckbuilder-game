# Inkfall Archive — a roguelike deckbuilder

[![competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/DigitalDreams-Px/roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/DigitalDreams-Px/roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

The library is flooding and its books have grown teeth. You are **Wren, tide-archivist**:
climb eleven floors of branching rooms, build a deck of marginalia spells, collect relics,
and face **the Drowned Librarian** in the reading room at the top — before the water takes
the last dry page.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server).
No network, no build step, no assets to load: the art is inline SVG and the sounds are
synthesised with WebAudio.

- **The map** — pick a glowing room each floor: ⚔ combat, ♜ elite (wins a relic),
  ☾ rest (heal or upgrade a card), ◈ shop, ? event, ✦ treasure, and the ♛ boss at the top.
  Routes braid, so every run is a fresh set of trade-offs.
- **Combat** — you draw 5 cards and gain 3 Energy each turn. Click a card to play it;
  attacks ask you to click a target when several enemies stand. Every enemy shows its
  **intent** (⚔ attack and how hard, ⬢ block, ▲ buff, ▼ debuff, ● Ink, ▤ clog your deck),
  so you plan the hand around what is coming.
- **Status effects** — Block absorbs damage then fades; Ink ticks through Block each turn;
  Frail means taking 50% more, Dim means dealing 25% less, Might adds to every hit.
  Powers, Thorns and Ward persist for the combat. Draw, discard and exhaust piles are
  always on screen, and your full deck is one click (or <kbd>D</kbd>) away.
- **Build the deck** — choose 1 of 3 cards after each fight (or skip to stay lean),
  buy cards/relics/potions and card removal in the shop, upgrade at rests, gamble at events.
  35+ original cards, 12 relics, 4 potions, 11 ink-born enemy types.
- **Runs** — every run is seeded (type a seed on the title screen to share a climb),
  HP and gold carry between rooms, and death ends the run. Beat the boss to win.

### Controls

| Input | Action |
| --- | --- |
| Mouse click | Play cards, pick targets, choose rooms and rewards |
| <kbd>1</kbd>–<kbd>9</kbd> | Play the card in that hand slot |
| <kbd>Space</kbd> / <kbd>E</kbd> | End turn |
| <kbd>D</kbd> | View your deck and relics |
| <kbd>M</kbd> | Mute / unmute |
| <kbd>Esc</kbd> | Cancel targeting / close panels |

Screenshot scenes can be revisited with `game/index.html?demo=combat`, `?demo=map`,
`?demo=reward` and `?demo=boss`.

## Layout

- `game/index.html` + `game/style.css` — page shell and the flooded-library styling
- `game/src/cards.js` — card, relic and potion definitions (all data)
- `game/src/enemies.js` — the bestiary, encounters and intent text
- `game/src/mapgen.js` — branching room-map generation
- `game/src/art.js` — hand-drawn inline SVG creatures
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `game/src/rng.js` — seeded random numbers
- `game/src/main.js` — run state, combat engine, rendering and input
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.

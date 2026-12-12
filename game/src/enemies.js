// Inkfall Archive — the ink-born things that nest in the flooded stacks.
// Each enemy has a move list; the engine picks the next move and shows it
// as an intent before the player commits. Move kinds:
//   attack  { dmg, hits }      defend { block }
//   buff    { might }          debuff { frail } / { dim } applied to player
//   ink     { ink } applied to player (hurts at start of your turn)
//   clog    adds Soggy Pages to your discard pile
//   heal    { heal }           summon handled by boss phases in the engine

export const ENEMIES = {
  dust_moth: {
    name: 'Dust Moth', hp: [24, 30], hue: '#c9a86a', kind: 'moth',
    blurb: 'It eats the light first, then the words.',
    moves: [
      { kind: 'attack', dmg: 6, label: 'Wing Buffet' },
      { kind: 'attack', dmg: 4, hits: 2, label: 'Flutter' },
      { kind: 'debuff', dim: 1, label: 'Dust Cloud' },
    ],
  },
  margin_imp: {
    name: 'Margin Imp', hp: [26, 34], hue: '#d97b4f', kind: 'imp',
    blurb: 'It lives in the footnotes and bites ankles.',
    moves: [
      { kind: 'attack', dmg: 7, label: 'Nib Jab' },
      { kind: 'clog', label: 'Scribble' },
      { kind: 'attack', dmg: 5, hits: 2, label: 'Double Jab' },
    ],
  },
  soggy_golem: {
    name: 'Soggy Golem', hp: [42, 52], hue: '#5f8f7b', kind: 'golem',
    blurb: 'Three hundred ruined atlases, standing up.',
    moves: [
      { kind: 'attack', dmg: 10, label: 'Atlas Slam' },
      { kind: 'defend', block: 10, label: 'Swell' },
      { kind: 'attack', dmg: 13, label: 'Waterlogged Fist' },
    ],
  },
  ink_wraith: {
    name: 'Ink Wraith', hp: [30, 38], hue: '#6b5ca5', kind: 'wraith',
    blurb: 'A sentence that was crossed out too hard.',
    moves: [
      { kind: 'ink', ink: 3, label: 'Stain' },
      { kind: 'attack', dmg: 8, label: 'Cold Quill' },
      { kind: 'debuff', frail: 1, label: 'Unravel' },
    ],
  },
  shelf_spider: {
    name: 'Shelf Spider', hp: [28, 36], hue: '#8a5a44', kind: 'spider',
    blurb: 'It binds its prey in catalogue string.',
    moves: [
      { kind: 'attack', dmg: 5, hits: 3, label: 'Skitter' },
      { kind: 'debuff', dim: 1, label: 'Web the Eyes' },
      { kind: 'attack', dmg: 9, label: 'Fang Bookmark' },
    ],
  },
  cataloguer: {
    name: 'The Cataloguer', hp: [48, 56], hue: '#b0483e', kind: 'cataloguer',
    blurb: 'It files visitors under "deceased".',
    moves: [
      { kind: 'buff', might: 2, label: 'Reclassify' },
      { kind: 'attack', dmg: 9, label: 'Stamp of Doom' },
      { kind: 'attack', dmg: 6, hits: 2, label: 'Index Cards' },
      { kind: 'defend', block: 12, label: 'Close the Drawer' },
    ],
  },
  tide_hound: {
    name: 'Tide Hound', hp: [34, 42], hue: '#3e7cb1', kind: 'hound',
    blurb: 'It fetches drowned books. And drowned archivists.',
    moves: [
      { kind: 'attack', dmg: 8, label: 'Snap' },
      { kind: 'attack', dmg: 11, label: 'Undertow Bite' },
      { kind: 'buff', might: 1, label: 'Shake Off' },
    ],
  },
  paper_crane: {
    name: 'Paper Crane', hp: [22, 28], hue: '#e3d7c3', kind: 'crane',
    blurb: 'Folded from a love letter that was never sent.',
    moves: [
      { kind: 'attack', dmg: 6, hits: 2, label: 'Wing Slash' },
      { kind: 'heal', heal: 6, label: 'Refold' },
      { kind: 'attack', dmg: 9, label: 'Beak Dart' },
    ],
  },
  // ---- elites ----
  binding_wyrm: {
    name: 'Binding Wyrm', hp: [78, 88], hue: '#a83a5c', kind: 'wyrm', elite: true,
    blurb: 'Its spine is a spine. Its teeth are page corners.',
    moves: [
      { kind: 'attack', dmg: 12, label: 'Spine Crush' },
      { kind: 'attack', dmg: 6, hits: 3, label: 'Page Storm' },
      { kind: 'buff', might: 2, label: 'Tighten Binding' },
      { kind: 'defend', block: 14, label: 'Coil' },
    ],
  },
  redactor: {
    name: 'The Redactor', hp: [70, 80], hue: '#33333d', kind: 'redactor', elite: true,
    blurb: 'Everything it touches becomes a black bar.',
    moves: [
      { kind: 'clog', label: 'Redact' },
      { kind: 'attack', dmg: 14, label: 'Black Bar' },
      { kind: 'debuff', frail: 2, label: 'Censor' },
      { kind: 'attack', dmg: 8, hits: 2, label: 'Strike Through' },
    ],
  },
  // ---- boss ----
  drowned_librarian: {
    name: 'The Drowned Librarian', hp: [150, 150], hue: '#1f6f6b', kind: 'librarian', boss: true,
    blurb: 'She still shushes the tide. The tide still obeys.',
    moves: [
      { kind: 'attack', dmg: 13, label: 'Shush' },
      { kind: 'ink', ink: 4, label: 'Flood the Stacks' },
      { kind: 'attack', dmg: 7, hits: 3, label: 'Overdue! Overdue! Overdue!' },
      { kind: 'buff', might: 2, label: 'Catalogue of Ruin' },
      { kind: 'defend', block: 18, label: 'Reading Room Doors' },
      { kind: 'clog', label: 'Misfile' },
    ],
  },
};

export const ENCOUNTERS = {
  early: [
    ['dust_moth', 'dust_moth'],
    ['margin_imp'],
    ['shelf_spider'],
    ['paper_crane', 'dust_moth'],
    ['ink_wraith'],
  ],
  mid: [
    ['soggy_golem'],
    ['tide_hound', 'dust_moth'],
    ['margin_imp', 'margin_imp'],
    ['ink_wraith', 'paper_crane'],
    ['cataloguer'],
    ['shelf_spider', 'shelf_spider'],
  ],
  late: [
    ['cataloguer', 'margin_imp'],
    ['soggy_golem', 'ink_wraith'],
    ['tide_hound', 'tide_hound'],
    ['ink_wraith', 'ink_wraith'],
    ['cataloguer', 'paper_crane'],
  ],
  elite: [['binding_wyrm'], ['redactor']],
  boss: [['drowned_librarian']],
};

export function encounterFor(floor, kind, rng) {
  if (kind === 'boss') return ENCOUNTERS.boss[0].slice();
  if (kind === 'elite') return ENCOUNTERS.elite[rng.int(ENCOUNTERS.elite.length)].slice();
  const table = floor <= 3 ? ENCOUNTERS.early : floor <= 7 ? ENCOUNTERS.mid : ENCOUNTERS.late;
  return table[rng.int(table.length)].slice();
}

// Boss HP is fixed by design (150) — floor scaling applies to the
// regular bestiary only, in the engine's makeEnemy.
export function intentText(move, might) {
  if (!move) return '';
  const bonus = might || 0;
  switch (move.kind) {
    case 'attack': {
      const per = move.dmg + bonus;
      return move.hits && move.hits > 1 ? `${per}×${move.hits}` : `${per}`;
    }
    case 'defend': return `Block ${move.block}`;
    case 'buff': return `+${move.might} Might`;
    case 'debuff': return move.frail ? `Frail ${move.frail}` : `Dim ${move.dim}`;
    case 'ink': return `Ink ${move.ink}`;
    case 'clog': return 'Clog deck';
    case 'heal': return `Heal ${move.heal}`;
    default: return move.label;
  }
}

export function intentIcon(kind) {
  switch (kind) {
    case 'attack': return '⚔';
    case 'defend': return '⬢';
    case 'buff': return '▲';
    case 'debuff': return '▼';
    case 'ink': return '●';
    case 'clog': return '▤';
    case 'heal': return '✚';
    default: return '?';
  }
}

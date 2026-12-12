// Inkfall Archive — card, relic and potion definitions.
// Every card is data: the combat engine interprets the effect fields.
//   dmg      damage to the chosen enemy (or every enemy when all:true)
//   hits     how many separate strikes the damage is split into
//   block    block gained by the archivist
//   draw     cards drawn          energy  energy gained this turn
//   ink      Ink applied (takes that much damage at the start of its turn, then -1)
//   frail    Frail applied (takes 50% more attack damage, -1 per turn)
//   dim      Dim applied (deals 25% less attack damage, -1 per turn)
//   might    permanent +damage on attacks this combat
//   ward     permanent block gained at the start of each turn
//   thorns   damage returned to attackers this combat
//   heal     HP restored          gold    gold gained immediately
//   exhaust  card leaves the combat after use
//   power    stays in play as a passive for the combat
//   bonus    extra damage when the target already has Ink
//   blockDmg damage equal to your current block
//   selfDmg  HP you lose to play it
//   discardDraw  discard your hand, draw that many +1
//   copyHand add a copy of a random hand card to your hand (cost 0 this turn)

export const CARD_TYPES = {
  attack: { label: 'Attack', hue: '#e4572e' },
  skill: { label: 'Skill', hue: '#2e86ab' },
  power: { label: 'Power', hue: '#7b4ba8' },
};

export const CARDS = {
  // ---- starting deck ----
  nib_strike: {
    name: 'Nib Strike', cost: 1, type: 'attack', rarity: 'starter', glyph: '✒',
    text: 'Deal 6 damage.', dmg: 6,
    up: { text: 'Deal 9 damage.', dmg: 9 },
  },
  paper_guard: {
    name: 'Paper Guard', cost: 1, type: 'skill', rarity: 'starter', glyph: '▤',
    text: 'Gain 5 Block.', block: 5,
    up: { text: 'Gain 8 Block.', block: 8 },
  },
  blot: {
    name: 'Blot', cost: 1, type: 'attack', rarity: 'starter', glyph: '●',
    text: 'Deal 4 damage. Apply 2 Ink.', dmg: 4, ink: 2,
    up: { text: 'Deal 6 damage. Apply 3 Ink.', dmg: 6, ink: 3 },
  },
  margin_note: {
    name: 'Margin Note', cost: 0, type: 'skill', rarity: 'starter', glyph: '✎',
    text: 'Draw 1 card.', draw: 1,
    up: { text: 'Draw 2 cards.', draw: 2 },
  },
  // ---- common attacks ----
  quill_flurry: {
    name: 'Quill Flurry', cost: 1, type: 'attack', rarity: 'common', glyph: '≋',
    text: 'Deal 3 damage 3 times.', dmg: 3, hits: 3,
    up: { text: 'Deal 4 damage 3 times.', dmg: 4, hits: 3 },
  },
  heavy_tome: {
    name: 'Heavy Tome', cost: 2, type: 'attack', rarity: 'common', glyph: '▦',
    text: 'Deal 14 damage.', dmg: 14,
    up: { text: 'Deal 19 damage.', dmg: 19 },
  },
  underline: {
    name: 'Underline', cost: 1, type: 'attack', rarity: 'common', glyph: '⎯',
    text: 'Deal 7 damage. Apply 1 Frail.', dmg: 7, frail: 1,
    up: { text: 'Deal 10 damage. Apply 1 Frail.', dmg: 10, frail: 1 },
  },
  cross_out: {
    name: 'Cross Out', cost: 1, type: 'attack', rarity: 'common', glyph: '✕',
    text: 'Deal 5 damage. +7 if the target has Ink.', dmg: 5, bonus: 7,
    up: { text: 'Deal 7 damage. +10 if the target has Ink.', dmg: 7, bonus: 10 },
  },
  splash_page: {
    name: 'Splash Page', cost: 1, type: 'attack', rarity: 'common', glyph: '❋',
    text: 'Deal 5 damage to ALL enemies.', dmg: 5, all: true,
    up: { text: 'Deal 8 damage to ALL enemies.', dmg: 8, all: true },
  },
  dog_ear: {
    name: 'Dog-Ear', cost: 0, type: 'attack', rarity: 'common', glyph: '◣',
    text: 'Deal 4 damage.', dmg: 4,
    up: { text: 'Deal 6 damage.', dmg: 6 },
  },
  red_pen: {
    name: 'Red Pen', cost: 1, type: 'attack', rarity: 'common', glyph: '✐',
    text: 'Deal 8 damage. Lose 2 HP.', dmg: 8, selfDmg: 2,
    up: { text: 'Deal 12 damage. Lose 2 HP.', dmg: 12, selfDmg: 2 },
  },
  // ---- common skills ----
  wax_seal: {
    name: 'Wax Seal', cost: 1, type: 'skill', rarity: 'common', glyph: '⬢',
    text: 'Gain 7 Block.', block: 7,
    up: { text: 'Gain 10 Block.', block: 10 },
  },
  bookmark: {
    name: 'Bookmark', cost: 1, type: 'skill', rarity: 'common', glyph: '⚑',
    text: 'Gain 4 Block. Draw 1 card.', block: 4, draw: 1,
    up: { text: 'Gain 6 Block. Draw 1 card.', block: 6, draw: 1 },
  },
  fresh_ink: {
    name: 'Fresh Inkwell', cost: 0, type: 'skill', rarity: 'common', glyph: '⬣',
    text: 'Apply 3 Ink.', ink: 3,
    up: { text: 'Apply 5 Ink.', ink: 5 },
  },
  dim_lantern: {
    name: 'Dim the Lantern', cost: 1, type: 'skill', rarity: 'common', glyph: '☾',
    text: 'Apply 2 Dim to ALL enemies.', dim: 2, all: true,
    up: { text: 'Apply 3 Dim to ALL enemies.', dim: 3, all: true },
  },
  deep_breath: {
    name: 'Deep Breath', cost: 1, type: 'skill', rarity: 'common', glyph: '≈',
    text: 'Gain 5 Block. Gain 1 Energy.', block: 5, energy: 1,
    up: { text: 'Gain 8 Block. Gain 1 Energy.', block: 8, energy: 1 },
  },
  skim_read: {
    name: 'Skim-Read', cost: 0, type: 'skill', rarity: 'common', glyph: '»',
    text: 'Draw 2 cards. Exhaust.', draw: 2, exhaust: true,
    up: { text: 'Draw 3 cards. Exhaust.', draw: 3, exhaust: true },
  },
  // ---- uncommon ----
  footnote: {
    name: 'Footnote', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '†',
    text: 'Gain 2 Might this combat. Exhaust.', might: 2, exhaust: true,
    up: { text: 'Gain 3 Might this combat. Exhaust.', might: 3, exhaust: true },
  },
  bound_in_leather: {
    name: 'Bound in Leather', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '▣',
    text: 'Gain 14 Block.', block: 14,
    up: { cost: 1, text: 'Gain 14 Block.', block: 14 },
  },
  ink_storm: {
    name: 'Ink Storm', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '☂',
    text: 'Deal 6 damage to ALL enemies. Apply 2 Ink to ALL.', dmg: 6, ink: 2, all: true,
    up: { text: 'Deal 8 damage to ALL enemies. Apply 3 Ink to ALL.', dmg: 8, ink: 3, all: true },
  },
  second_draft: {
    name: 'Second Draft', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '↺',
    text: 'Discard your hand. Draw that many +1.', discardDraw: true,
    up: { cost: 0, text: 'Discard your hand. Draw that many +1.', discardDraw: true },
  },
  sharpener: {
    name: 'Pencil Sharpener', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '▲',
    text: 'Deal 4 damage 2 times. Gain 1 Might.', dmg: 4, hits: 2, might: 1,
    up: { text: 'Deal 5 damage 2 times. Gain 1 Might.', dmg: 5, hits: 2, might: 1 },
  },
  palimpsest: {
    name: 'Palimpsest', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '⧉',
    text: 'Add a 0-cost copy of a random card in hand.', copyHand: true, exhaust: true,
    up: { cost: 0, text: 'Add a 0-cost copy of a random card in hand.', copyHand: true, exhaust: true },
  },
  gilded_edge: {
    name: 'Gilded Edge', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '◆',
    text: 'Deal 9 damage. Gain 12 gold.', dmg: 9, gold: 12,
    up: { text: 'Deal 13 damage. Gain 18 gold.', dmg: 13, gold: 18 },
  },
  reading_nook: {
    name: 'Reading Nook', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '⌂',
    text: 'Gain 6 Block. Heal 3 HP. Exhaust.', block: 6, heal: 3, exhaust: true,
    up: { text: 'Gain 9 Block. Heal 5 HP. Exhaust.', block: 9, heal: 5, exhaust: true },
  },
  // ---- powers ----
  candlelight: {
    name: 'Candlelight', cost: 1, type: 'power', rarity: 'uncommon', glyph: '♨',
    text: 'Power: gain 3 Block at the start of each turn.', ward: 3, power: true,
    up: { text: 'Power: gain 5 Block at the start of each turn.', ward: 5, power: true },
  },
  thorn_binding: {
    name: 'Thorn Binding', cost: 1, type: 'power', rarity: 'uncommon', glyph: '✿',
    text: 'Power: attackers take 3 damage.', thorns: 3, power: true,
    up: { text: 'Power: attackers take 5 damage.', thorns: 5, power: true },
  },
  steady_hand: {
    name: 'Steady Hand', cost: 2, type: 'power', rarity: 'rare', glyph: '✋',
    text: 'Power: gain 1 extra Energy each turn.', energyPerTurn: 1, power: true,
    up: { cost: 1, text: 'Power: gain 1 extra Energy each turn.', energyPerTurn: 1, power: true },
  },
  living_index: {
    name: 'Living Index', cost: 2, type: 'power', rarity: 'rare', glyph: '☰',
    text: 'Power: draw 1 extra card each turn.', drawPerTurn: 1, power: true,
    up: { cost: 1, text: 'Power: draw 1 extra card each turn.', drawPerTurn: 1, power: true },
  },
  // ---- rares ----
  final_chapter: {
    name: 'The Final Chapter', cost: 3, type: 'attack', rarity: 'rare', glyph: '❦',
    text: 'Deal 26 damage. Exhaust.', dmg: 26, exhaust: true,
    up: { text: 'Deal 36 damage. Exhaust.', dmg: 36, exhaust: true },
  },
  floodgate: {
    name: 'Open the Floodgate', cost: 2, type: 'attack', rarity: 'rare', glyph: '≀',
    text: 'Deal damage equal to your Block to ALL enemies.', blockDmg: true, all: true,
    up: { cost: 1, text: 'Deal damage equal to your Block to ALL enemies.', blockDmg: true, all: true },
  },
  rewrite: {
    name: 'Rewrite Reality', cost: 2, type: 'skill', rarity: 'rare', glyph: '✧',
    text: 'Gain 2 Energy. Draw 3 cards. Exhaust.', energy: 2, draw: 3, exhaust: true,
    up: { cost: 1, text: 'Gain 2 Energy. Draw 3 cards. Exhaust.', energy: 2, draw: 3, exhaust: true },
  },
  authors_wrath: {
    name: "Author's Wrath", cost: 2, type: 'attack', rarity: 'rare', glyph: '⚡',
    text: 'Deal 5 damage 4 times.', dmg: 5, hits: 4,
    up: { text: 'Deal 7 damage 4 times.', dmg: 7, hits: 4 },
  },
  ink_deluge: {
    name: 'Ink Deluge', cost: 1, type: 'skill', rarity: 'rare', glyph: '▼',
    text: 'Double the Ink on ALL enemies.', doubleInk: true, all: true, exhaust: true,
    up: { cost: 0, text: 'Double the Ink on ALL enemies.', doubleInk: true, all: true, exhaust: true },
  },
  // ---- curses / status (added by enemies and events) ----
  soggy_page: {
    name: 'Soggy Page', cost: 1, type: 'skill', rarity: 'curse', glyph: '≋',
    text: 'Unplayable. Clogs your hand.', unplayable: true,
  },
  torn_leaf: {
    name: 'Torn Leaf', cost: 0, type: 'skill', rarity: 'curse', glyph: '❧',
    text: 'Exhaust. Gain nothing. A page that forgot itself.', exhaust: true,
  },
};

export const STARTER_DECK = [
  'nib_strike', 'nib_strike', 'nib_strike', 'nib_strike', 'nib_strike',
  'paper_guard', 'paper_guard', 'paper_guard', 'paper_guard',
  'blot', 'blot', 'margin_note',
];

export const RELICS = {
  brass_key: { name: 'Brass Key', glyph: '⚷', text: 'Start each combat with 6 Block.' },
  ink_stone: { name: 'Ink Stone', glyph: '⬢', text: 'Your first attack each combat applies 2 Ink.' },
  tide_clock: { name: 'Tide Clock', glyph: '◷', text: 'Gain 1 Energy on turn 1 of each combat.' },
  wax_heart: { name: 'Wax Heart', glyph: '♥', text: 'Heal 4 HP after each combat.' },
  gilded_bookmark: { name: 'Gilded Bookmark', glyph: '⚑', text: 'Gain 30% more gold from combat.' },
  thorn_quill: { name: 'Thorn Quill', glyph: '✒', text: 'Start each combat with 2 Thorns.' },
  spectacles: { name: 'Reading Spectacles', glyph: '⚯', text: 'Draw 1 extra card on turn 1.' },
  iron_spine: { name: 'Iron Spine', glyph: '▥', text: '+12 Max HP. (Applied when found.)' },
  ember_seal: { name: 'Ember Seal', glyph: '✦', text: 'Start each combat with 1 Might.' },
  lucky_dogear: { name: 'Lucky Dog-Ear', glyph: '◣', text: 'Card rewards offer a 4th choice.' },
  bottled_tide: { name: 'Bottled Tide', glyph: '≀', text: 'Start each combat with 1 extra Energy, but draw 1 fewer card on turn 1.' },
  archivists_ring: { name: "Archivist's Ring", glyph: '◎', text: 'Rest sites also let you upgrade a card for free after healing.' },
};

export const POTIONS = {
  ink_vial: { name: 'Ink Vial', glyph: '⚗', text: 'Apply 8 Ink to a random enemy.' },
  tonic: { name: 'Paper Tonic', glyph: '✚', text: 'Heal 14 HP.' },
  surge: { name: 'Surge Draught', glyph: '⚡', text: 'Gain 2 Energy.' },
  bulwark: { name: 'Bulwark Brew', glyph: '⬢', text: 'Gain 14 Block.' },
};

export function cardDef(id, upgraded) {
  const base = CARDS[id];
  if (!base) return null;
  if (upgraded && base.up) return { ...base, ...base.up, id, upgraded: true };
  return { ...base, id, upgraded: false };
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => {
    const r = CARDS[id].rarity;
    return r === 'common' || r === 'uncommon' || r === 'rare';
  });
}

export function rarityWeight(rarity, floor) {
  if (rarity === 'rare') return 3 + Math.floor(floor / 3);
  if (rarity === 'uncommon') return 30;
  return 62;
}

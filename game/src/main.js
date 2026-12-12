// Inkfall Archive — a roguelike deckbuilder in a flooded library.
// You are Wren, tide-archivist. Climb 11 floors of branching rooms,
// build a deck of marginalia spells, collect relics, and face the
// Drowned Librarian in the reading room at the top. Every run is
// seeded; death is permanent; the tide always comes back in.

import { CARDS, STARTER_DECK, RELICS, POTIONS, cardDef, rewardPool, rarityWeight } from './cards.js';
import { ENEMIES, encounterFor, intentText, intentIcon } from './enemies.js';
import { generateMap, nodeById, reachableIds, NODE_KINDS, FLOORS } from './mapgen.js';
import { creatureSvg, heroSvg } from './art.js';
import { Rng, randomSeedText } from './rng.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

let G = null; // the whole run state; screens render from this alone
let modal = null; // 'deck' | 'help' | 'upgrade' | 'remove' | null
let floaters = []; // transient damage numbers: { id, text, cls }
let hitFlash = new Set(); // fighter ids currently shaking

function freshRun(seedText) {
  const rng = new Rng(seedText);
  return {
    screen: 'map',
    seed: seedText,
    rng,
    hp: 72,
    maxHp: 72,
    gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [],
    potions: ['tonic'],
    map: generateMap(rng),
    currentNodeId: null,
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    restUsed: false,
    stats: { combats: 0, kills: 0, cardsPlayed: 0, goldEarned: 0, elites: 0 },
    log: 'The tide is rising through the stacks. Choose a room.',
    lastNodeKind: null,
  };
}

function hasRelic(id) {
  return G.relics.includes(id);
}

function gainGold(amount) {
  G.gold += amount;
  if (amount > 0) G.stats.goldEarned += amount;
}

function heal(amount) {
  G.hp = Math.min(G.maxHp, G.hp + amount);
}

function addRelic(id) {
  if (!id || hasRelic(id)) return;
  G.relics.push(id);
  if (id === 'iron_spine') {
    G.maxHp += 12;
    heal(12);
  }
  sfx.relic();
}

function randomRelic() {
  const pool = Object.keys(RELICS).filter((id) => !hasRelic(id));
  return pool.length ? G.rng.pick(pool) : null;
}

function randomPotion() {
  return G.rng.pick(Object.keys(POTIONS));
}

function rollCardRewards(count, floor, eliteBonus) {
  const pool = rewardPool();
  const picks = [];
  let guard = 0;
  while (picks.length < count && guard++ < 200) {
    const id = G.rng.weighted(pool.map((cid) => ({
      value: cid,
      weight: rarityWeight(CARDS[cid].rarity, floor) * (eliteBonus && CARDS[cid].rarity !== 'common' ? 1.8 : 1),
    })));
    if (!picks.includes(id)) picks.push(id);
  }
  return picks.map((id) => ({ id, up: false }));
}

// ---------------------------------------------------------------- map flow

function enterNode(nodeId) {
  const node = nodeById(G.map, nodeId);
  if (!node) return;
  node.visited = true;
  G.currentNodeId = nodeId;
  G.floor = node.floor;
  G.lastNodeKind = node.kind;
  sfx.click();
  if (node.kind === 'combat' || node.kind === 'elite' || node.kind === 'boss') {
    startCombat(node.kind, node.floor);
  } else if (node.kind === 'shop') {
    openShop();
  } else if (node.kind === 'rest') {
    G.screen = 'rest';
    G.restUsed = false;
    render();
  } else if (node.kind === 'event') {
    openEvent();
  } else if (node.kind === 'treasure') {
    G.screen = 'treasure';
    G.reward = { relic: randomRelic(), gold: G.rng.range(25, 45) };
    render();
  }
}

function backToMap(message) {
  G.screen = 'map';
  G.combat = null;
  G.reward = null;
  G.shop = null;
  G.event = null;
  if (message) G.log = message;
  render();
}

// ------------------------------------------------------------------- shop

function openShop() {
  const cards = rollCardRewards(4, G.floor, false).map((c) => ({
    ...c,
    price: Math.round(({ common: 45, uncommon: 78, rare: 145 }[CARDS[c.id].rarity] || 60) * (0.9 + G.rng.next() * 0.25)),
    sold: false,
  }));
  G.shop = {
    cards,
    relic: randomRelic(),
    relicPrice: 155,
    relicSold: false,
    potion: randomPotion(),
    potionPrice: 52,
    potionSold: false,
    removePrice: 75,
    removeUsed: false,
    message: '“Mind the puddles, dear. Everything here is only slightly damp.”',
  };
  G.screen = 'shop';
  render();
}

function buyShopCard(i) {
  const item = G.shop.cards[i];
  if (!item || item.sold || G.gold < item.price) return;
  G.gold -= item.price;
  item.sold = true;
  G.deck.push({ id: item.id, up: false });
  G.shop.message = `${CARDS[item.id].name} joins your deck. A fine marginalium.`;
  sfx.gold();
  render();
}

function buyShopRelic() {
  if (G.shop.relicSold || !G.shop.relic || G.gold < G.shop.relicPrice) return;
  G.gold -= G.shop.relicPrice;
  G.shop.relicSold = true;
  addRelic(G.shop.relic);
  G.shop.message = `${RELICS[G.shop.relic].name} is yours. No refunds from the tide.`;
  render();
}

function buyShopPotion() {
  if (G.shop.potionSold || G.gold < G.shop.potionPrice || G.potions.length >= 3) return;
  G.gold -= G.shop.potionPrice;
  G.shop.potionSold = true;
  G.potions.push(G.shop.potion);
  sfx.gold();
  render();
}

// ----------------------------------------------------------------- events

const EVENTS = [
  {
    id: 'fountain',
    title: 'The Ink Fountain',
    glyph: '⛲',
    text: 'A fountain burbles black ink in a dry reading room. A brass plaque reads: "Drink, and remember everything. Or fill your pen, and write it down."',
    choices: [
      { label: 'Drink deep', detail: 'Heal 18 HP, but add a Soggy Page to your deck.', apply() { heal(18); G.deck.push({ id: 'soggy_page', up: false }); return 'The ink tastes of old exams. You feel restored — and slightly clogged.'; } },
      { label: 'Fill your pen', detail: 'Gain a random relic.', apply() { const r = randomRelic(); addRelic(r); return r ? `Your pen hums. You found the ${RELICS[r].name}.` : 'Your pen is already full of wonders.'; } },
      { label: 'Walk away', detail: 'Nothing happens. The fountain burbles on.', apply() { return 'Some fountains are best admired from a distance.'; } },
    ],
  },
  {
    id: 'gambler',
    title: 'The Card Sharp',
    glyph: '♠',
    text: 'A paper crane in a waistcoat fans a deck. "One game, archivist. Fifty gold says the tide card is on top."',
    choices: [
      { label: 'Take the bet (50 gold)', detail: '50% chance to win 130 gold.', apply() { if (G.gold < 50) return 'You cannot cover the bet. The crane shrugs its paper shoulders.'; G.gold -= 50; if (G.rng.chance(0.5)) { gainGold(130); sfx.gold(); return 'The tide card! The crane pays up, grumbling in origami.'; } return 'A soggy two of bookmarks. The crane bows and pockets your gold.'; } },
      { label: 'Ask for a lesson', detail: 'Upgrade a random card in your deck.', apply() { const up = upgradeRandomCard(); return up ? `The crane teaches you a flourish: ${up} is upgraded.` : 'Your deck is already flawless. The crane applauds.'; } },
      { label: 'Decline politely', detail: 'Leave with your gold intact.', apply() { return 'Never gamble with a bird made of the stakes.'; } },
    ],
  },
  {
    id: 'shrine',
    title: 'Shrine of the First Draft',
    glyph: '✧',
    text: 'Candles gutter around a manuscript so bad it radiates power. An offering bowl waits. Every archivist knows: bad drafts feed good ones.',
    choices: [
      { label: 'Offer 10 HP', detail: 'Lose 10 HP. Gain a rare card.', apply() { G.hp -= 10; const rare = G.rng.pick(rewardPool().filter((id) => CARDS[id].rarity === 'rare')); G.deck.push({ id: rare, up: false }); return `The manuscript sighs. ${CARDS[rare].name} settles into your deck.`; } },
      { label: 'Offer a card', detail: 'Remove a random card from your deck. Heal 12 HP.', apply() { const removed = removeRandomCard(); heal(12); return removed ? `The shrine eats your ${removed}. You feel lighter.` : 'You have nothing to offer but good intentions.'; } },
      { label: 'Bow and leave', detail: 'Respect the draft. Keep everything.', apply() { return 'You back away slowly. The candles approve.'; } },
    ],
  },
  {
    id: 'flooded_vault',
    title: 'The Flooded Vault',
    glyph: '≀',
    text: 'Gold glints under black water behind a rusted grate. Something long and pale drifts past, just out of sight.',
    choices: [
      { label: 'Reach in', detail: 'Gain 90 gold. 40% chance something bites for 9 HP.', apply() { gainGold(90); sfx.gold(); if (G.rng.chance(0.4)) { G.hp -= 9; return 'Gold! And teeth. Worth it. Probably.'; } return 'Cold water, warm gold. A clean haul.'; } },
      { label: 'Fish carefully', detail: 'Gain 40 gold, safely.', apply() { gainGold(40); sfx.gold(); return 'Patience pays in smaller, safer coins.'; } },
      { label: 'Leave it', detail: 'The pale thing drifts on.', apply() { return 'Some vaults are other creatures\' larders.'; } },
    ],
  },
  {
    id: 'echo',
    title: 'The Echoing Stack',
    glyph: '♪',
    text: 'Your footsteps come back a half-second late, harmonising. Whisper a word and the shelves whisper it back — changed.',
    choices: [
      { label: 'Whisper "more"', detail: 'Add a copy of a random card in your deck.', apply() { const c = G.rng.pick(G.deck); G.deck.push({ id: c.id, up: c.up }); return `The shelves echo back another ${CARDS[c.id].name}.`; } },
      { label: 'Whisper "less"', detail: 'Remove a random card from your deck.', apply() { const r = removeRandomCard(); return r ? `The echo takes your ${r} and keeps it.` : 'Silence. Your deck is already lean.'; } },
      { label: 'Whisper "rest"', detail: 'Heal 14 HP.', apply() { heal(14); return 'The harmony settles into your bones like sleep.'; } },
    ],
  },
];

function upgradeRandomCard() {
  const candidates = G.deck.filter((c) => !c.up && CARDS[c.id].up);
  if (!candidates.length) return null;
  const card = G.rng.pick(candidates);
  card.up = true;
  return CARDS[card.id].name + '+';
}

function removeRandomCard() {
  if (G.deck.length <= 5) return null;
  const i = G.rng.int(G.deck.length);
  const [gone] = G.deck.splice(i, 1);
  return CARDS[gone.id].name;
}

function openEvent() {
  G.event = { def: G.rng.pick(EVENTS), result: null };
  G.screen = 'event';
  render();
}

function chooseEvent(i) {
  if (!G.event || G.event.result) return;
  G.event.result = G.event.def.choices[i].apply();
  if (G.hp <= 0) { G.hp = 0; G.screen = 'lose'; sfx.lose(); }
  render();
}

// ----------------------------------------------------------------- combat

let enemySeq = 0;

function makeEnemy(key, floor) {
  const def = ENEMIES[key];
  const scale = def.boss ? 1 : 1 + Math.max(0, floor - 3) * 0.045;
  const hp = Math.round(G.rng.range(def.hp[0], def.hp[1]) * scale);
  const enemy = {
    uid: 'e' + (++enemySeq),
    key,
    name: def.name,
    blurb: def.blurb,
    hue: def.hue,
    kind: def.kind,
    elite: !!def.elite,
    boss: !!def.boss,
    hp,
    maxHp: hp,
    block: 0,
    might: 0,
    ink: 0,
    frail: 0,
    dim: 0,
    move: null,
    lastMoveKind: null,
  };
  rollIntent(enemy);
  return enemy;
}

function rollIntent(enemy) {
  const moves = ENEMIES[enemy.key].moves;
  let move = G.rng.pick(moves);
  // Avoid repeating a buff/clog twice in a row; fights should move.
  let guard = 0;
  while (move.kind === enemy.lastMoveKind && (move.kind === 'buff' || move.kind === 'clog') && guard++ < 8) {
    move = G.rng.pick(moves);
  }
  enemy.move = move;
}

function startCombat(kind, floor) {
  const keys = encounterFor(floor, kind, G.rng);
  const drawPile = G.rng.shuffle(G.deck.map((c) => ({ id: c.id, up: c.up })));
  G.combat = {
    kind,
    floor,
    turn: 0,
    enemies: keys.map((k) => makeEnemy(k, floor)),
    drawPile,
    hand: [],
    discard: [],
    exhaust: [],
    powers: [],
    energy: 0,
    maxEnergy: 3,
    block: hasRelic('brass_key') ? 6 : 0,
    might: hasRelic('ember_seal') ? 1 : 0,
    ward: 0,
    thorns: hasRelic('thorn_quill') ? 2 : 0,
    energyPerTurn: 0,
    drawPerTurn: 0,
    frail: 0,
    dim: 0,
    ink: 0,
    selected: -1,
    targetUid: null,
    busy: false,
    firstAttackDone: false,
    log: kind === 'boss'
      ? 'The Drowned Librarian looks up. “You are overdue.”'
      : kind === 'elite'
        ? 'An elite thing unfolds from the stacks!'
        : 'Ink-born things slither from the shelves!',
  };
  G.screen = 'combat';
  G.stats.combats++;
  beginPlayerTurn(true);
}

function combat() {
  return G.combat;
}

function livingEnemies() {
  return combat().enemies.filter((e) => e.hp > 0);
}

function drawCards(n) {
  const c = combat();
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = G.rng.shuffle(c.discard);
      c.discard = [];
      c.log = 'The discard pile is shuffled back into your deck.';
    }
    c.hand.push(c.drawPile.pop());
    sfx.draw();
  }
}

function beginPlayerTurn(first) {
  const c = combat();
  c.turn++;
  c.block = first ? c.block : 0;
  if (c.ward) c.block += c.ward;
  c.maxEnergy = 3 + c.energyPerTurn;
  c.energy = c.maxEnergy;
  if (first && hasRelic('tide_clock')) c.energy += 1;
  if (first && hasRelic('bottled_tide')) c.energy += 1;
  c.selected = -1;
  if (c.ink > 0) {
    G.hp -= c.ink;
    addFloater('hero', `Ink -${c.ink}`, 'ink');
    c.log = `Ink seeps into you for ${c.ink} damage.`;
    c.ink = Math.max(0, c.ink - 1);
    if (checkPlayerDeath()) return;
  }
  let draw = 5 + c.drawPerTurn;
  if (first && hasRelic('spectacles')) draw += 1;
  if (first && hasRelic('bottled_tide')) draw -= 1;
  drawCards(draw);
  c.busy = false;
  render();
}

function addFloater(id, text, cls) {
  const f = { id, text, cls: cls || '', key: Math.random().toString(36).slice(2) };
  floaters.push(f);
  setTimeout(() => {
    floaters = floaters.filter((x) => x.key !== f.key);
    if (G && G.screen === 'combat') render();
  }, 1050);
}

function flashHit(id) {
  hitFlash.add(id);
  setTimeout(() => hitFlash.delete(id), 420);
}

function damageEnemy(enemy, raw, opts) {
  const c = combat();
  let amount = raw;
  if (!opts || !opts.pierce) {
    if (enemy.frail > 0) amount = Math.floor(amount * 1.5);
    const blocked = Math.min(enemy.block, amount);
    enemy.block -= blocked;
    amount -= blocked;
    if (blocked > 0) addFloater(enemy.uid, `Blocked ${blocked}`, 'block');
  }
  enemy.hp -= amount;
  if (amount > 0) addFloater(enemy.uid, `-${amount}`, '');
  flashHit(enemy.uid);
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    enemy.hp = 0;
    G.stats.kills++;
    sfx.die();
    c.log = `${enemy.name} dissolves into the floodwater.`;
  }
  return amount;
}

function damagePlayer(raw, source) {
  const c = combat();
  let amount = raw;
  if (c.frail > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(c.block, amount);
  c.block -= blocked;
  amount -= blocked;
  if (blocked > 0) addFloater('hero', `Blocked ${blocked}`, 'block');
  if (amount > 0) {
    G.hp -= amount;
    addFloater('hero', `-${amount}`, '');
    flashHit('hero');
    sfx.hurt();
  }
  if (source && c.thorns > 0 && amount + blocked > 0) {
    damageEnemy(source, c.thorns, { pierce: true });
    c.log = `Your thorn binding bites ${source.name} for ${c.thorns}.`;
  }
  return amount;
}

function checkPlayerDeath() {
  if (G.hp > 0) return false;
  G.hp = 0;
  G.screen = 'lose';
  sfx.lose();
  render();
  return true;
}

function checkCombatWon() {
  const c = combat();
  if (livingEnemies().length > 0) return false;
  if (c.kind === 'boss') {
    G.screen = 'win';
    sfx.win();
    render();
    return true;
  }
  let gold = c.kind === 'elite' ? G.rng.range(30, 45) : G.rng.range(13, 24);
  if (hasRelic('gilded_bookmark')) gold = Math.round(gold * 1.3);
  gainGold(gold);
  if (hasRelic('wax_heart')) heal(4);
  if (c.kind === 'elite') G.stats.elites++;
  G.reward = {
    gold,
    cards: rollCardRewards(hasRelic('lucky_dogear') ? 4 : 3, c.floor, c.kind === 'elite'),
    relic: c.kind === 'elite' ? randomRelic() : null,
    potion: G.potions.length < 3 && G.rng.chance(0.4) ? randomPotion() : null,
    elite: c.kind === 'elite',
    picked: false,
  };
  G.screen = 'reward';
  sfx.gold();
  render();
  return true;
}

function cardCost(inst) {
  if (inst.costOverride !== undefined) return inst.costOverride;
  return cardDef(inst.id, inst.up).cost;
}

function needsTarget(def) {
  if (def.all) return false;
  return !!(def.dmg || def.ink || def.frail || def.dim || def.doubleInk);
}

function clickCard(index) {
  const c = combat();
  if (!c || c.busy) return;
  const inst = c.hand[index];
  if (!inst) return;
  const def = cardDef(inst.id, inst.up);
  if (def.unplayable) { c.log = `${def.name} is too soggy to play.`; render(); return; }
  if (cardCost(inst) > c.energy) { c.log = `Not enough Energy for ${def.name}.`; render(); return; }
  if (needsTarget(def) && livingEnemies().length > 1) {
    c.selected = c.selected === index ? -1 : index;
    c.log = c.selected >= 0 ? `Choose a target for ${def.name}.` : 'Targeting cancelled.';
    sfx.click();
    render();
    return;
  }
  playCard(index, livingEnemies()[0] || null);
}

function clickEnemy(uid) {
  const c = combat();
  if (!c || c.busy || c.selected < 0) return;
  const enemy = c.enemies.find((e) => e.uid === uid && e.hp > 0);
  if (!enemy) return;
  playCard(c.selected, enemy);
}

function playCard(index, target) {
  const c = combat();
  const inst = c.hand[index];
  if (!inst) return;
  const def = cardDef(inst.id, inst.up);
  const cost = cardCost(inst);
  if (cost > c.energy || def.unplayable) return;
  c.energy -= cost;
  c.hand.splice(index, 1);
  c.selected = -1;
  G.stats.cardsPlayed++;
  sfx.card();
  const targets = def.all ? livingEnemies() : target ? [target] : [];

  if (def.type === 'attack') {
    const firstAttack = !c.firstAttackDone;
    c.firstAttackDone = true;
    for (const enemy of targets) {
      if (def.blockDmg) {
        damageEnemy(enemy, c.block, {});
      } else if (def.dmg) {
        const hits = def.hits || 1;
        for (let h = 0; h < hits && enemy.hp > 0; h++) {
          let base = def.dmg + c.might;
          if (def.bonus && enemy.ink > 0) base += def.bonus;
          if (c.dim > 0) base = Math.floor(base * 0.75);
          damageEnemy(enemy, base, {});
        }
      }
      if (firstAttack && hasRelic('ink_stone') && enemy.hp > 0) enemy.ink += 2;
    }
    if ((def.dmg || 0) >= 12 || def.blockDmg) sfx.heavy(); else sfx.attack();
  }
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (def.ink) { enemy.ink += def.ink; addFloater(enemy.uid, `Ink ${enemy.ink}`, 'ink'); sfx.ink(); }
    if (def.frail) enemy.frail += def.frail;
    if (def.dim) enemy.dim += def.dim;
    if (def.doubleInk) { enemy.ink *= 2; addFloater(enemy.uid, `Ink ${enemy.ink}!`, 'ink'); }
  }
  if (def.block) { c.block += def.block; addFloater('hero', `+${def.block} Block`, 'block'); sfx.block(); }
  if (def.might) { c.might += def.might; c.log = `Your hand steadies: +${def.might} Might.`; }
  if (def.ward) c.ward += def.ward;
  if (def.thorns) c.thorns += def.thorns;
  if (def.energyPerTurn) c.energyPerTurn += def.energyPerTurn;
  if (def.drawPerTurn) c.drawPerTurn += def.drawPerTurn;
  if (def.energy) c.energy += def.energy;
  if (def.heal) { heal(def.heal); addFloater('hero', `+${def.heal} HP`, 'heal'); sfx.heal(); }
  if (def.gold) { gainGold(def.gold); sfx.gold(); }
  if (def.selfDmg) { G.hp -= def.selfDmg; addFloater('hero', `-${def.selfDmg}`, ''); }
  if (def.discardDraw) {
    const n = c.hand.length;
    c.discard.push(...c.hand);
    c.hand = [];
    drawCards(n + 1);
  }
  if (def.copyHand && c.hand.length) {
    const src = G.rng.pick(c.hand);
    c.hand.push({ id: src.id, up: src.up, costOverride: 0 });
    c.log = `The palimpsest remembers ${CARDS[src.id].name}.`;
  }
  if (def.draw) drawCards(def.draw);

  if (def.power) c.powers.push(inst);
  else if (def.exhaust) c.exhaust.push(inst);
  else c.discard.push(inst);

  if (checkPlayerDeath()) return;
  if (checkCombatWon()) return;
  render();
}

function usePotion(index) {
  const id = G.potions[index];
  if (!id) return;
  if (id === 'tonic') {
    G.potions.splice(index, 1);
    heal(14);
    sfx.heal();
    if (G.screen === 'combat') addFloater('hero', '+14 HP', 'heal');
    render();
    return;
  }
  if (G.screen !== 'combat' || combat().busy) return;
  const c = combat();
  G.potions.splice(index, 1);
  if (id === 'ink_vial') {
    const enemy = G.rng.pick(livingEnemies());
    if (enemy) { enemy.ink += 8; addFloater(enemy.uid, 'Ink +8', 'ink'); }
    sfx.ink();
  } else if (id === 'surge') {
    c.energy += 2;
    sfx.card();
  } else if (id === 'bulwark') {
    c.block += 14;
    addFloater('hero', '+14 Block', 'block');
    sfx.block();
  }
  render();
}

function endTurn() {
  const c = combat();
  if (!c || c.busy) return;
  c.busy = true;
  c.selected = -1;
  c.discard.push(...c.hand);
  c.hand = [];
  c.frail = Math.max(0, c.frail - 1);
  c.dim = Math.max(0, c.dim - 1);
  c.log = 'The ink-born things move…';
  render();
  const queue = livingEnemies();
  let delay = 420;
  for (const enemy of queue) {
    setTimeout(() => enemyActs(enemy), delay);
    delay += 620;
  }
  setTimeout(() => {
    if (G.screen !== 'combat') return;
    if (checkPlayerDeath()) return;
    if (checkCombatWon()) return;
    for (const enemy of livingEnemies()) {
      enemy.frail = Math.max(0, enemy.frail - 1);
      enemy.dim = Math.max(0, enemy.dim - 1);
      // Enemy Block survives into the player's turn (that is the point of
      // defending); it resets when that enemy next acts.
      rollIntent(enemy);
    }
    sfx.turn();
    beginPlayerTurn(false);
  }, delay + 120);
}

function enemyActs(enemy) {
  const c = combat();
  if (!c || G.screen !== 'combat' || enemy.hp <= 0 || G.hp <= 0) return;
  // Ink bites before the enemy moves, and ignores block.
  if (enemy.ink > 0) {
    damageEnemy(enemy, enemy.ink, { pierce: true });
    c.log = `Ink eats into ${enemy.name} for ${enemy.ink}.`;
    enemy.ink = Math.max(0, enemy.ink - 1);
    render();
    if (enemy.hp <= 0) return;
  }
  const move = enemy.move;
  enemy.lastMoveKind = move.kind;
  enemy.block = 0;
  if (move.kind === 'attack') {
    const hits = move.hits || 1;
    for (let h = 0; h < hits; h++) {
      let dmg = move.dmg + enemy.might;
      if (enemy.dim > 0) dmg = Math.floor(dmg * 0.75);
      damagePlayer(dmg, enemy);
      if (G.hp <= 0) break;
    }
    c.log = `${enemy.name} uses ${move.label}!`;
    sfx.attack();
  } else if (move.kind === 'defend') {
    enemy.block += move.block;
    addFloater(enemy.uid, `+${move.block} Block`, 'block');
    c.log = `${enemy.name} uses ${move.label} and gains Block.`;
    sfx.block();
  } else if (move.kind === 'buff') {
    enemy.might += move.might;
    addFloater(enemy.uid, `+${move.might} Might`, '');
    c.log = `${enemy.name} uses ${move.label}: +${move.might} Might.`;
  } else if (move.kind === 'debuff') {
    if (move.frail) c.frail += move.frail;
    if (move.dim) c.dim += move.dim;
    c.log = `${enemy.name} uses ${move.label} on you!`;
    sfx.ink();
  } else if (move.kind === 'ink') {
    c.ink += move.ink;
    addFloater('hero', `Ink +${move.ink}`, 'ink');
    c.log = `${enemy.name} stains you with ${move.ink} Ink.`;
    sfx.ink();
  } else if (move.kind === 'clog') {
    c.discard.push({ id: 'soggy_page', up: false });
    c.log = `${enemy.name} scribbles a Soggy Page into your discard pile.`;
    sfx.ink();
  } else if (move.kind === 'heal') {
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal);
    addFloater(enemy.uid, `+${move.heal} HP`, 'heal');
    c.log = `${enemy.name} refolds itself and heals.`;
    sfx.heal();
  }
  render();
  checkPlayerDeath();
}

// ----------------------------------------------------------------- render

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function hpBar(hp, maxHp, label) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar" title="${label || 'HP'}"><div style="width:${pct}%"></div><span>♥ ${hp} / ${maxHp}</span></div>`;
}

function topBar() {
  if (!G || G.screen === 'title') return '';
  const relics = G.relics.map((id) =>
    `<span class="relic-chip" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join('');
  const potions = G.potions.map((id, i) =>
    `<button class="potion-chip" data-action="potion" data-i="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)} (click to use)">${POTIONS[id].glyph}</button>`).join('');
  return `<header class="topbar">
    <div class="brand">Inkfall Archive<small>a roguelike deckbuilder</small></div>
    <div class="stat"><span class="lbl">Wren</span>${hpBar(G.hp, G.maxHp)}</div>
    <div class="stat" title="Gold">◈ <b>${G.gold}</b><span class="lbl">gold</span></div>
    <div class="stat" title="Floor"><span class="lbl">Floor</span><b>${Math.min(G.floor + 1, FLOORS + 1)} / ${FLOORS + 1}</b></div>
    <div class="relic-row" title="Relics">${relics || '<span class="lbl" style="font-size:11px;color:#9fc6d4">no relics yet</span>'}</div>
    <div class="relic-row">${potions}</div>
    <div class="spacer"></div>
    <button class="topbtn" data-action="deck">▤ Deck (${G.deck.length})</button>
    <button class="topbtn" data-action="help">? Help</button>
    <button class="topbtn" data-action="mute">${isMuted() ? '♪ off' : '♪ on'}</button>
    <button class="topbtn" data-action="restart">↺ New run</button>
  </header>`;
}

function cardHtml(inst, opts) {
  const o = opts || {};
  const def = cardDef(inst.id, inst.up);
  const cost = inst.costOverride !== undefined ? inst.costOverride : def.cost;
  const classes = ['card', def.type, def.rarity === 'curse' ? 'curse' : ''];
  if (o.unaffordable) classes.push('unaffordable');
  if (def.unplayable) classes.push('unplayable');
  if (o.selected) classes.push('selected');
  if (o.pickable) classes.push('pickable');
  const tilt = o.tilt !== undefined ? `style="--tilt:${o.tilt}deg;--drop:${Math.abs(o.tilt) * 2.2}px"` : '';
  const key = o.keyHint ? `<span class="key-hint">${o.keyHint}</span>` : '';
  const action = o.action ? `data-action="${o.action}" data-i="${o.index}"` : '';
  const tag = o.action ? 'button' : 'div';
  return `<${tag} class="${classes.join(' ')}" ${tilt} ${action} title="${esc(def.name)} — ${esc(def.text)}">
    <span class="cost">${cost}</span>${key}
    <span class="card-name">${esc(def.name)}${inst.up ? '<span class="up-plus">+</span>' : ''}</span>
    <span class="card-art">${def.glyph}</span>
    <span class="card-type">${def.type}${def.exhaust ? ' · exhaust' : ''}</span>
    <span class="card-text">${esc(def.text)}</span>
    <span class="card-rarity">${def.rarity}</span>
  </${tag}>`;
}

function statusChips(fighter, isHero) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="chip block-chip">⬢ Block ${fighter.block}</span>`);
  if (fighter.might) chips.push(`<span class="chip good">▲ Might ${fighter.might}</span>`);
  if (fighter.ink) chips.push(`<span class="chip ink-chip">● Ink ${fighter.ink}</span>`);
  if (fighter.frail) chips.push(`<span class="chip bad">▼ Frail ${fighter.frail}</span>`);
  if (fighter.dim) chips.push(`<span class="chip bad">☾ Dim ${fighter.dim}</span>`);
  if (isHero && fighter.ward) chips.push(`<span class="chip good">♨ Ward ${fighter.ward}</span>`);
  if (isHero && fighter.thorns) chips.push(`<span class="chip good">✿ Thorns ${fighter.thorns}</span>`);
  return `<div class="status-row">${chips.join('')}</div>`;
}

function floatersFor(id) {
  return floaters.filter((f) => f.id === id)
    .map((f) => `<span class="floater ${f.cls}">${esc(f.text)}</span>`).join('');
}

function renderTitle() {
  return `<div class="title-wrap">
    <div class="brand" style="font-size:14px;letter-spacing:0.3em;color:#9fc6d4">A ROGUELIKE DECKBUILDER</div>
    <h1 class="game-title">Inkfall Archive</h1>
    <p class="game-tag">The library is flooding and its books have grown teeth. You are <b>Wren, tide-archivist</b> —
    climb eleven floors of branching rooms, build a deck of marginalia spells, and face the Drowned Librarian before the water takes the last dry page.</p>
    <div class="title-hero">
      <div class="bob2">${creatureSvg('wraith', '#6b5ca5', 130)}</div>
      <div class="bob">${heroSvg(175)}</div>
      <div class="bob2">${creatureSvg('librarian', '#1f6f6b', 150)}</div>
    </div>
    <div class="seed-row">
      <button class="bigbtn" data-action="start">▶ Begin the climb</button>
      <input id="seed-input" placeholder="seed (optional)" value="${esc(params.get('seed') || '')}" aria-label="Run seed">
    </div>
    <div class="howto">
      <div class="cardlet"><b>⚔ Read the intents</b>Every enemy shows what it will do next — attack, block, buff, clog your deck. Plan your hand around it.</div>
      <div class="cardlet"><b>▤ Build the deck</b>Win cards after fights, buy them in shops, upgrade at rests, remove the dross. Ink, Might and Block combos win runs.</div>
      <div class="cardlet"><b>♛ Choose the road</b>Branching rooms: elites pay relics, events gamble, rests heal. The boss waits at the top either way.</div>
      <div class="cardlet"><b>⌨ Keyboard + mouse</b>Click cards and targets, or press <kbd>1</kbd>–<kbd>9</kbd> to play, <kbd>Space</kbd> to end turn, <kbd>D</kbd> for your deck.</div>
    </div>
    <p class="footer-note">Energy refills each turn · Block fades at turn start · Ink ticks down through Block · death ends the run</p>
  </div>`;
}

function renderMap() {
  // The climb runs left to right: 11 floors of rooms, boss reading room
  // on the far right. A node's stored x becomes its height in its column.
  const reachable = reachableIds(G.map, G.currentNodeId);
  const allRows = [...G.map.rows, [G.map.boss]];
  const height = 452;
  const leftFor = (floor) => 3.2 + (floor / FLOORS) * 93.6; // percent
  const topFor = (node) => 34 + node.x * (height - 78);
  let edges = '';
  for (const row of allRows) {
    for (const node of row) {
      for (const nextId of node.next) {
        const target = nodeById(G.map, nextId);
        const live = reachable.includes(nextId) && (G.currentNodeId === node.id || !G.currentNodeId);
        const travelled = node.visited && target.visited;
        edges += `<line x1="${leftFor(node.floor)}" y1="${(topFor(node) / height) * 100}" x2="${leftFor(target.floor)}" y2="${(topFor(target) / height) * 100}"
          stroke="${live ? '#d9b45b' : travelled ? '#c79a3d' : 'rgba(159,198,212,0.4)'}" stroke-width="${live ? 2.6 : 1.4}" stroke-dasharray="${live || travelled ? '' : '4 4'}" vector-effect="non-scaling-stroke"/>`;
      }
    }
  }
  let nodes = '';
  for (const row of allRows) {
    for (const node of row) {
      const kind = NODE_KINDS[node.kind];
      const cls = ['map-node'];
      if (node.kind === 'boss') cls.push('boss-node');
      if (node.visited && node.id !== G.currentNodeId) cls.push('done');
      if (node.id === G.currentNodeId) cls.push('current');
      if (reachable.includes(node.id)) cls.push('reachable');
      const action = reachable.includes(node.id) ? `data-action="node" data-id="${node.id}"` : '';
      const tag = reachable.includes(node.id) ? 'button' : 'div';
      nodes += `<${tag} class="${cls.join(' ')}" style="left:${leftFor(node.floor)}%;top:${topFor(node)}px" ${action}
        title="${kind.label} — ${kind.hint}">${kind.glyph}<span class="node-label">${kind.label}</span></${tag}>`;
    }
  }
  const legend = Object.values(NODE_KINDS)
    .map((k) => `<span><b>${k.glyph}</b> ${k.label}</span>`).join('');
  return `<section class="panel" style="padding:16px 22px 14px">
    <h2 class="screen-title" style="font-size:30px">The Flooded Stacks — choose your road</h2>
    <p class="screen-sub" style="margin-bottom:2px">${esc(G.log)} Glowing rooms are reachable; the <b style="color:#ffb59d">boss</b> waits at the far right.
    Deck <b>${G.deck.length} cards</b> · seed <b>${esc(G.seed)}</b></p>
    <div class="map-wrap">
      <svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
    </div>
    <div class="map-legend">${legend}</div>
  </section>`;
}

function renderCombat() {
  const c = combat();
  const hero = { block: c.block, might: c.might, ink: c.ink, frail: c.frail, dim: c.dim, ward: c.ward, thorns: c.thorns };
  const enemies = c.enemies.map((enemy) => {
    const move = enemy.move;
    const calm = move && move.kind !== 'attack';
    const intent = enemy.hp > 0 && move
      ? `<div><span class="intent ${calm ? 'calm' : ''}">${intentIcon(move.kind)} ${esc(intentText(move, enemy.might))}<span class="intent-label">${esc(move.label)}</span></span></div>`
      : '<div><span class="intent calm">dissolved</span></div>';
    const targetable = c.selected >= 0 && enemy.hp > 0;
    return `<div class="fighter ${targetable ? 'targetable' : ''} ${enemy.hp <= 0 ? 'dead' : ''} ${hitFlash.has(enemy.uid) ? 'hit' : ''}"
        ${targetable ? `data-action="enemy" data-id="${enemy.uid}" role="button"` : ''} title="${esc(enemy.name)}">
      ${floatersFor(enemy.uid)}
      ${intent}
      <div class="sprite">${creatureSvg(enemy.kind, enemy.hue, enemy.boss ? 215 : enemy.elite ? 185 : 155)}</div>
      <div class="name">${esc(enemy.name)}${enemy.elite ? ' ♜' : ''}${enemy.boss ? ' ♛' : ''}</div>
      <div class="fighter-hp">${hpBar(Math.max(0, enemy.hp), enemy.maxHp)}</div>
      ${statusChips(enemy, false)}
    </div>`;
  }).join('');
  const handCards = c.hand.map((inst, i) => {
    const def = cardDef(inst.id, inst.up);
    const mid = (c.hand.length - 1) / 2;
    return cardHtml(inst, {
      action: 'card', index: i, keyHint: i + 1,
      tilt: Math.round((i - mid) * 3.2),
      unaffordable: cardCost(inst) > c.energy || def.unplayable,
      selected: c.selected === i,
    });
  }).join('');
  const where = c.kind === 'boss' ? '♛ Boss — the reading room' : c.kind === 'elite' ? '♜ Elite room' : `⚔ Combat — floor ${c.floor + 1}`;
  return `<section>
    <div class="arena">
      <div class="combat-head"><span class="where">${where}</span><span class="turn">Turn ${c.turn} · Deck ${G.deck.length} cards</span></div>
      <div class="fighters">
        <div class="hero-side">
          <div class="fighter ${hitFlash.has('hero') ? 'hit' : ''}">
            ${floatersFor('hero')}
            <div class="sprite">${heroSvg(165)}</div>
            <div class="name">Wren, Tide-Archivist</div>
            <div class="fighter-hp">${hpBar(G.hp, G.maxHp)}</div>
            ${statusChips(hero, true)}
          </div>
        </div>
        <div class="enemy-side">${enemies}</div>
      </div>
    </div>
    <div class="handbar">
      <div class="energy-orb" title="Energy: spend it to play cards. Refills each turn.">
        <div><div class="energy-num">${c.energy}/${c.maxEnergy}</div><div class="energy-lbl">Energy</div></div>
      </div>
      <div class="pile" title="Draw pile: cards still to draw this combat">
        <div class="pile-count">${c.drawPile.length}</div><div class="pile-label">▤ Draw pile</div>
      </div>
      <div class="hand">${handCards || '<p style="color:#9fc6d4;padding-bottom:70px">Your hand is empty — end the turn.</p>'}</div>
      <div class="pile" title="Discard pile: reshuffled into the draw pile when it runs out">
        <div class="pile-count">${c.discard.length}</div><div class="pile-label">Discard</div>
      </div>
      <div class="pile exhaust-pile" title="Exhaust pile: gone for this combat">
        <div class="pile-count">${c.exhaust.length}</div><div class="pile-label">Exhaust</div>
      </div>
      <div class="endturn">
        <button class="bigbtn" data-action="endturn" ${c.busy ? 'disabled' : ''}>End Turn ▸</button>
        <div class="hint"><kbd>Space</kbd> end turn · <kbd>1</kbd>–<kbd>9</kbd> play card</div>
      </div>
    </div>
    <p class="combat-log">${esc(c.log)}${c.powers.length ? ` &nbsp;·&nbsp; Powers: <b>${c.powers.map((p) => esc(CARDS[p.id].name)).join(', ')}</b>` : ''}</p>
  </section>`;
}

function renderReward() {
  const r = G.reward;
  const loot = [`<span class="loot-chip">◈ +${r.gold} gold</span>`];
  if (r.relic) loot.push(`<span class="loot-chip">${RELICS[r.relic].glyph} ${esc(RELICS[r.relic].name)} — ${esc(RELICS[r.relic].text)}</span>`);
  if (r.potion) loot.push(`<span class="loot-chip">${POTIONS[r.potion].glyph} ${esc(POTIONS[r.potion].name)} potion</span>`);
  return `<section class="panel">
    <h2 class="screen-title">${r.elite ? '♜ Elite felled!' : 'Victory!'}</h2>
    <p class="screen-sub">The water settles. Salvage floats to the surface — take <b>one card</b> for your deck (${G.deck.length} cards), or skip to keep it lean.</p>
    <div class="reward-loot">${loot.join('')}</div>
    <div class="card-row">${r.cards.map((inst, i) => cardHtml(inst, { action: 'reward-card', index: i, pickable: true })).join('')}</div>
    <div class="center-row">
      <button class="ghostbtn" data-action="reward-skip">Skip — keep the deck lean</button>
    </div>
  </section>`;
}

function renderShop() {
  const s = G.shop;
  const cards = s.cards.map((item, i) => `<div>
      ${item.sold ? '<div class="card" style="display:grid;place-items:center;font-size:20px;color:#8a6d2b">SOLD</div>' : cardHtml(item, { action: 'shop-card', index: i, pickable: true, unaffordable: G.gold < item.price })}
      <div class="price-tag ${G.gold < item.price && !item.sold ? 'cant' : ''}">${item.sold ? '—' : `◈ ${item.price} gold`}</div>
    </div>`).join('');
  const relicBox = s.relic ? `<button class="choice" data-action="shop-relic" ${s.relicSold || G.gold < s.relicPrice ? 'disabled style="opacity:.5"' : ''}>
      <span class="choice-glyph">${RELICS[s.relic].glyph}</span><b>${esc(RELICS[s.relic].name)}</b>${esc(RELICS[s.relic].text)}
      <div class="price-tag ${G.gold < s.relicPrice ? 'cant' : ''}">${s.relicSold ? 'SOLD' : `◈ ${s.relicPrice} gold`}</div></button>` : '';
  return `<section class="panel">
    <h2 class="screen-title">◈ The Damp Emporium</h2>
    <p class="screen-sub">${esc(s.message)}<br>You carry <b>◈ ${G.gold} gold</b> and a deck of ${G.deck.length} cards.</p>
    <div class="card-row">${cards}</div>
    <div class="choice-grid">
      ${relicBox}
      <button class="choice" data-action="shop-potion" ${s.potionSold || G.gold < s.potionPrice || G.potions.length >= 3 ? 'disabled style="opacity:.5"' : ''}>
        <span class="choice-glyph">${POTIONS[s.potion].glyph}</span><b>${esc(POTIONS[s.potion].name)} potion</b>${esc(POTIONS[s.potion].text)}
        <div class="price-tag ${G.gold < s.potionPrice ? 'cant' : ''}">${s.potionSold ? 'SOLD' : G.potions.length >= 3 ? 'Potion belt full' : `◈ ${s.potionPrice} gold`}</div></button>
      <button class="choice" data-action="shop-remove" ${s.removeUsed || G.gold < s.removePrice ? 'disabled style="opacity:.5"' : ''}>
        <span class="choice-glyph">✕</span><b>Card removal</b>The shopkeeper pulps one card from your deck, forever. Lean decks draw their best cards more often.
        <div class="price-tag ${G.gold < s.removePrice ? 'cant' : ''}">${s.removeUsed ? 'USED' : `◈ ${s.removePrice} gold`}</div></button>
    </div>
    <div class="center-row"><button class="bigbtn" data-action="leave">Leave the shop ▸</button></div>
  </section>`;
}

function renderRest() {
  const healAmt = Math.round(G.maxHp * 0.3);
  return `<section class="panel" style="text-align:center">
    <div style="font-size:64px">☾</div>
    <h2 class="screen-title">A Dry Reading Nook</h2>
    <p class="screen-sub">One candle, one chair above the waterline. Rest here — heal, or spend the quiet upgrading a card by candlelight.</p>
    <div class="choice-grid">
      <button class="choice" data-action="rest-heal" ${G.restUsed ? 'disabled style="opacity:.5"' : ''}>
        <span class="choice-glyph">♥</span><b>Rest</b>Heal ${healAmt} HP (30% of max). You are at ${G.hp} / ${G.maxHp} HP.</button>
      <button class="choice" data-action="rest-upgrade" ${G.restUsed ? 'disabled style="opacity:.5"' : ''}>
        <span class="choice-glyph">✎</span><b>Annotate</b>Upgrade a card in your deck permanently. Upgraded cards hit harder, block more, or cost less.</button>
    </div>
    <div class="center-row"><button class="bigbtn" data-action="leave">Climb on ▸</button></div>
  </section>`;
}

function renderEvent() {
  const e = G.event;
  const body = e.result
    ? `<p class="screen-sub" style="font-size:19px">${esc(e.result)}</p>
       <div class="center-row"><button class="bigbtn" data-action="leave">Climb on ▸</button></div>`
    : `<div class="choice-grid">${e.def.choices.map((ch, i) =>
        `<button class="choice" data-action="event-choice" data-i="${i}"><b>${esc(ch.label)}</b>${esc(ch.detail)}</button>`).join('')}</div>`;
  return `<section class="panel" style="text-align:center">
    <div style="font-size:58px">${e.def.glyph}</div>
    <h2 class="screen-title">${esc(e.def.title)}</h2>
    <p class="screen-sub">${esc(e.def.text)}</p>
    ${body}
  </section>`;
}

function renderTreasure() {
  const r = G.reward;
  return `<section class="panel" style="text-align:center">
    <div style="font-size:64px">✦</div>
    <h2 class="screen-title">A Dry Chest</h2>
    <p class="screen-sub">Above the waterline, miraculously: ${r.relic ? `the <b>${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}` : 'a neat stack of coins'} and <b>◈ ${r.gold} gold</b>.</p>
    <div class="center-row"><button class="bigbtn" data-action="treasure-take">Take it all ▸</button></div>
  </section>`;
}

function endStats() {
  const s = G.stats;
  return `<div class="end-stats">
    <div class="es"><b>${Math.min(G.floor + 1, FLOORS + 1)}</b><span>floor reached</span></div>
    <div class="es"><b>${G.deck.length}</b><span>cards in deck</span></div>
    <div class="es"><b>${G.relics.length}</b><span>relics</span></div>
    <div class="es"><b>${s.kills}</b><span>things dissolved</span></div>
    <div class="es"><b>${s.cardsPlayed}</b><span>cards played</span></div>
    <div class="es"><b>${s.goldEarned}</b><span>gold earned</span></div>
  </div>
  <p class="screen-sub">Seed <b>${esc(G.seed)}</b> — share it and a friend climbs the same flooded stacks.</p>`;
}

function renderWin() {
  return `<section class="panel" style="text-align:center">
    <div class="title-hero"><div class="bob">${heroSvg(170)}</div></div>
    <h2 class="screen-title" style="font-size:52px">☀ The Tide Goes Out</h2>
    <p class="screen-sub">The Drowned Librarian closes her ledger at last. Sunlight finds the reading room;
    somewhere below, wet pages begin, very slowly, to dry. <b>You win the run, Wren.</b></p>
    ${endStats()}
    <div class="center-row"><button class="bigbtn" data-action="restart">↺ New run</button></div>
  </section>`;
}

function renderLose() {
  return `<section class="panel" style="text-align:center">
    <div class="title-hero"><div class="bob2">${creatureSvg('wraith', '#6b5ca5', 150)}</div></div>
    <h2 class="screen-title" style="font-size:52px;color:#ffb59d">The Ink Takes You</h2>
    <p class="screen-sub">Your last marginalium floats away, unsigned. The archive keeps what it catches —
    but every run teaches the next archivist where the dry rooms are.</p>
    ${endStats()}
    <div class="center-row"><button class="bigbtn" data-action="restart">↺ Try another run</button></div>
  </section>`;
}

function renderModal() {
  if (!modal) return '';
  if (modal === 'help') {
    return `<div class="modal-back" data-action="close-modal"><div class="modal" data-stop="1">
      <h2>How to play Inkfall Archive</h2>
      <div class="howto" style="margin-top:14px">
        <div class="cardlet"><b>Your turn</b>You draw 5 cards and gain 3 Energy. Click a card to play it; attacks ask for a target when several enemies stand. <kbd>Space</kbd> ends the turn and your hand is discarded.</div>
        <div class="cardlet"><b>Intents</b>The badge over each enemy is its next move: ⚔ attack (the number is incoming damage), ⬢ block, ▲ buff, ▼ debuff, ● Ink, ▤ clog. Block exactly what you must.</div>
        <div class="cardlet"><b>Status</b><b>Block</b> absorbs damage, then fades. <b>Ink</b> deals damage through Block each turn, then drops by 1. <b>Frail</b> = take 50% more. <b>Dim</b> = deal 25% less. <b>Might</b> adds to every hit.</div>
        <div class="cardlet"><b>The climb</b>Pick glowing rooms: ⚔ combat, ♜ elite (relic), ☾ rest, ◈ shop, ? event, ✦ treasure, ♛ boss. Thinner decks are stronger decks — remove starter cards when you can.</div>
      </div>
      <div class="center-row"><button class="bigbtn" data-action="close-modal">Back to the stacks</button></div>
    </div></div>`;
  }
  const picking = modal === 'upgrade' || modal === 'remove';
  const title = modal === 'deck' ? `Your deck — ${G.deck.length} cards`
    : modal === 'upgrade' ? 'Choose a card to upgrade'
    : 'Choose a card to remove forever';
  const sorted = G.deck.map((inst, i) => ({ inst, i }))
    .sort((a, b) => CARDS[a.inst.id].name.localeCompare(CARDS[b.inst.id].name));
  const cards = sorted.map(({ inst, i }) => {
    if (modal === 'upgrade' && (inst.up || !CARDS[inst.id].up)) {
      return cardHtml(inst, { unaffordable: true });
    }
    return cardHtml(inst, picking ? { action: 'modal-card', index: i, pickable: true } : {});
  }).join('');
  const relicList = G.relics.length
    ? `<p class="screen-sub">Relics: ${G.relics.map((id) => `<b>${RELICS[id].glyph} ${esc(RELICS[id].name)}</b> (${esc(RELICS[id].text)})`).join(' · ')}</p>`
    : '';
  return `<div class="modal-back" data-action="close-modal"><div class="modal" data-stop="1">
    <h2>${title}</h2>${modal === 'deck' ? relicList : ''}
    <div class="deck-grid">${cards}</div>
    <div class="center-row"><button class="ghostbtn" data-action="close-modal">Close</button></div>
  </div></div>`;
}

function render() {
  if (!G) { app.innerHTML = renderTitle(); return; }
  let body = '';
  switch (G.screen) {
    case 'map': body = renderMap(); break;
    case 'combat': body = renderCombat(); break;
    case 'reward': body = renderReward(); break;
    case 'shop': body = renderShop(); break;
    case 'rest': body = renderRest(); break;
    case 'event': body = renderEvent(); break;
    case 'treasure': body = renderTreasure(); break;
    case 'win': body = renderWin(); break;
    case 'lose': body = renderLose(); break;
    default: body = renderMap();
  }
  app.innerHTML = topBar() + body + renderModal();
}

// ------------------------------------------------------------------ input

function startRun(seedText) {
  G = freshRun(seedText || randomSeedText());
  modal = null;
  floaters = [];
  sfx.turn();
  render();
}

function claimRewardCard(index) {
  const r = G.reward;
  if (!r || r.picked) return;
  if (index >= 0 && r.cards[index]) G.deck.push({ id: r.cards[index].id, up: false });
  if (r.relic) addRelic(r.relic);
  if (r.potion && G.potions.length < 3) G.potions.push(r.potion);
  backToMap(index >= 0
    ? `${CARDS[r.cards[index].id].name} joins your deck (${G.deck.length} cards). Choose the next room.`
    : 'You travel light. Choose the next room.');
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const i = el.dataset.i !== undefined ? Number(el.dataset.i) : -1;
  if (action === 'close-modal') {
    if (ev.target.closest('[data-stop]') && !ev.target.closest('button[data-action="close-modal"]')) return;
    modal = null;
    render();
    return;
  }
  switch (action) {
    case 'start': {
      const input = document.getElementById('seed-input');
      startRun(input && input.value.trim() ? input.value.trim() : null);
      break;
    }
    case 'restart': startRun(null); break;
    case 'mute': setMuted(!isMuted()); render(); break;
    case 'deck': modal = 'deck'; render(); break;
    case 'help': modal = 'help'; render(); break;
    case 'node': enterNode(el.dataset.id); break;
    case 'card': clickCard(i); break;
    case 'enemy': clickEnemy(el.dataset.id); break;
    case 'endturn': endTurn(); break;
    case 'potion': usePotion(i); break;
    case 'reward-card': claimRewardCard(i); break;
    case 'reward-skip': claimRewardCard(-1); break;
    case 'shop-card': buyShopCard(i); break;
    case 'shop-relic': buyShopRelic(); break;
    case 'shop-potion': buyShopPotion(); break;
    case 'shop-remove': modal = 'remove'; render(); break;
    case 'rest-heal':
      if (!G.restUsed) {
        G.restUsed = true;
        heal(Math.round(G.maxHp * 0.3));
        if (hasRelic('archivists_ring')) modal = 'upgrade';
        sfx.heal();
        render();
      }
      break;
    case 'rest-upgrade': if (!G.restUsed) { modal = 'upgrade'; render(); } break;
    case 'event-choice': chooseEvent(i); break;
    case 'treasure-take': {
      if (G.reward.relic) addRelic(G.reward.relic);
      gainGold(G.reward.gold);
      sfx.gold();
      backToMap('Chest emptied. The climb continues.');
      break;
    }
    case 'leave': backToMap('Choose the next room.'); break;
    case 'modal-card': {
      if (modal === 'upgrade') {
        G.deck[i].up = true;
        G.restUsed = true;
        modal = null;
        sfx.relic();
        render();
      } else if (modal === 'remove') {
        if (G.shop && !G.shop.removeUsed && G.gold >= G.shop.removePrice) {
          G.gold -= G.shop.removePrice;
          G.shop.removeUsed = true;
          const [gone] = G.deck.splice(i, 1);
          G.shop.message = `${CARDS[gone.id].name} is pulp. Your deck breathes easier.`;
          sfx.card();
        }
        modal = null;
        render();
      }
      break;
    }
    default: break;
  }
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (modal) { modal = null; render(); }
    else if (G && G.screen === 'combat' && combat().selected >= 0) { combat().selected = -1; render(); }
    return;
  }
  if (!G) {
    if (ev.key === 'Enter') startRun(null);
    return;
  }
  if (modal) return;
  const key = ev.key.toLowerCase();
  if (key === 'd') { modal = 'deck'; render(); return; }
  if (key === 'm') { setMuted(!isMuted()); render(); return; }
  if (G.screen === 'combat') {
    if (ev.key === ' ' || key === 'e') { ev.preventDefault(); endTurn(); return; }
    const n = Number(ev.key);
    if (n >= 1 && n <= 9) clickCard(n - 1);
  } else if (G.screen === 'map') {
    const reachable = reachableIds(G.map, G.currentNodeId);
    const n = Number(ev.key);
    if (n >= 1 && n <= reachable.length) enterNode(reachable[n - 1]);
  }
});

// ------------------------------------------------------- demo / shot states
// ?demo=combat|map|reward|boss builds a deterministic mid-run scene.
// Used for screenshots; also handy for showing friends a moment.

function demoRun() {
  G = freshRun('inkfall-demo');
  G.hp = 57;
  G.gold = 168;
  G.deck.push(
    { id: 'quill_flurry', up: false },
    { id: 'cross_out', up: true },
    { id: 'ink_storm', up: false },
    { id: 'candlelight', up: false },
    { id: 'heavy_tome', up: false },
    { id: 'fresh_ink', up: false },
  );
  G.relics = ['brass_key', 'ink_stone', 'spectacles'];
  G.potions = ['tonic', 'ink_vial'];
  // Walk a plausible path up the map so the map shot shows progress.
  let nodeId = G.map.rows[0][1].id;
  for (let step = 0; step < 4; step++) {
    const node = nodeById(G.map, nodeId);
    node.visited = true;
    G.currentNodeId = nodeId;
    G.floor = node.floor;
    nodeId = node.next[Math.min(1, node.next.length - 1)];
  }
  G.log = 'Four floors climbed, deck humming. The elite above guards a relic — or rest first?';
  return G;
}

function demoCombat(boss) {
  demoRun();
  if (boss) {
    G.hp = 44;
    G.floor = FLOORS;
    startCombat('boss', FLOORS);
    const c = combat();
    c.enemies[0].hp = 96;
    c.enemies[0].ink = 5;
    c.enemies[0].might = 2;
    c.enemies[0].move = ENEMIES.drowned_librarian.moves[2];
    c.turn = 6;
    c.block = 11;
    c.might = 2;
    c.ward = 3;
    c.hand = [
      { id: 'authors_wrath', up: false },
      { id: 'cross_out', up: true },
      { id: 'bound_in_leather', up: false },
      { id: 'ink_deluge', up: false },
      { id: 'margin_note', up: true },
    ];
    c.log = 'She is ink-stained and furious. Double her Ink, or block the triple shush?';
  } else {
    G.floor = 4;
    startCombat('combat', 4);
    const c = combat();
    c.enemies = [makeEnemy('cataloguer', 4), makeEnemy('ink_wraith', 4)];
    c.enemies[0].hp = 41;
    c.enemies[0].ink = 4;
    c.enemies[0].frail = 1;
    c.enemies[0].move = ENEMIES.cataloguer.moves[2];
    c.enemies[1].hp = 27;
    c.enemies[1].move = ENEMIES.ink_wraith.moves[0];
    c.turn = 3;
    c.block = 5;
    c.might = 1;
    c.hand = [
      { id: 'quill_flurry', up: false },
      { id: 'cross_out', up: true },
      { id: 'wax_seal', up: false },
      { id: 'fresh_ink', up: false },
      { id: 'ink_storm', up: false },
    ];
    c.drawPile = c.drawPile.slice(0, 9);
    c.discard = [{ id: 'nib_strike', up: false }, { id: 'paper_guard', up: false }, { id: 'blot', up: false }, { id: 'dog_ear', up: false }];
    c.exhaust = [{ id: 'skim_read', up: false }];
    c.log = 'The Cataloguer is inked and frail — Cross Out would hit for 20. The Wraith means to stain you.';
  }
  render();
}

function boot() {
  const demo = params.get('demo');
  if (demo === 'combat') { demoCombat(false); return; }
  if (demo === 'boss') { demoCombat(true); return; }
  if (demo === 'map') { demoRun(); G.screen = 'map'; render(); return; }
  if (demo === 'reward') {
    demoRun();
    G.reward = {
      gold: 38,
      cards: [{ id: 'authors_wrath', up: false }, { id: 'thorn_binding', up: false }, { id: 'second_draft', up: false }],
      relic: 'tide_clock',
      potion: 'surge',
      elite: true,
      picked: false,
    };
    G.screen = 'reward';
    render();
    return;
  }
  if (params.get('seed')) { startRun(params.get('seed')); return; }
  render();
}

boot();

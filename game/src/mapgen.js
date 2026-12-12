// Inkfall Archive — the branching map of the flooded library.
// 11 floors of rooms climb to the boss reading room. Each floor has
// 3-4 rooms; edges only ever climb one floor, so routes braid and
// rejoin. The player picks one reachable room at a time: that choice
// (elite for a relic? rest to heal? shop while rich?) is the run.

export const NODE_KINDS = {
  combat: { label: 'Combat', glyph: '⚔', hint: 'Fight ink-born things. Win gold and a card.' },
  elite: { label: 'Elite', glyph: '♜', hint: 'A harder fight. Win a relic.' },
  rest: { label: 'Rest', glyph: '☾', hint: 'Heal, or upgrade a card at the candle.' },
  shop: { label: 'Shop', glyph: '◈', hint: 'Spend gold on cards, relics and removals.' },
  event: { label: 'Event', glyph: '?', hint: 'Something strange in the stacks…' },
  treasure: { label: 'Treasure', glyph: '✦', hint: 'A dry chest. A relic, no fight.' },
  boss: { label: 'BOSS', glyph: '♛', hint: 'The Drowned Librarian. End the run — one way or another.' },
};

export const FLOORS = 11; // floors 0..10, boss sits above floor 10

function kindForFloor(floor, rng) {
  if (floor === 0) return 'combat';
  if (floor === FLOORS - 1) return rng.chance(0.6) ? 'rest' : 'shop';
  if (floor === 5) return rng.weighted([
    { value: 'treasure', weight: 2 },
    { value: 'event', weight: 2 },
    { value: 'combat', weight: 3 },
  ]);
  return rng.weighted([
    { value: 'combat', weight: 46 },
    { value: 'elite', weight: 14 },
    { value: 'rest', weight: 13 },
    { value: 'shop', weight: 11 },
    { value: 'event', weight: 16 },
  ]);
}

export function generateMap(rng) {
  const rows = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const count = floor === 0 ? 3 : 3 + (rng.chance(0.45) ? 1 : 0);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `f${floor}n${i}`,
        floor,
        index: i,
        kind: kindForFloor(floor, rng),
        // x in 0..1 across the map, jittered so routes feel hand-drawn
        x: count === 1 ? 0.5 : 0.12 + (0.76 * i) / (count - 1) + (rng.next() - 0.5) * 0.05,
        next: [],
        visited: false,
      });
    }
    rows.push(row);
  }
  // Guarantee at least one rest and one shop in the back half of the climb.
  ensureKind(rows, 'rest', rng);
  ensureKind(rows, 'shop', rng);
  ensureKind(rows, 'elite', rng);
  // Wire edges: every room reaches 1-2 rooms on the next floor, and every
  // room above floor 0 is reachable from somewhere below.
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = rows[floor];
    const above = rows[floor + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const target of above) {
      const hasParent = here.some((n) => n.next.includes(target.id));
      if (!hasParent) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
    for (const node of here) node.next = [...new Set(node.next)];
  }
  const boss = {
    id: 'boss', floor: FLOORS, index: 0, kind: 'boss', x: 0.5, next: [], visited: false,
  };
  for (const node of rows[FLOORS - 1]) node.next = ['boss'];
  return { rows, boss };
}

function ensureKind(rows, kind, rng) {
  const found = rows.some((row) => row.some((n) => n.kind === kind));
  if (found) return;
  const floor = 4 + rng.int(5);
  const node = rows[floor][rng.int(rows[floor].length)];
  node.kind = kind;
}

export function nodeById(map, id) {
  if (id === 'boss') return map.boss;
  for (const row of map.rows) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

export function reachableIds(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  const node = nodeById(map, currentId);
  return node ? node.next.slice() : [];
}

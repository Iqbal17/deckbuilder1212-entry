// The flooded tower as a branching map of rooms. Eight floors climb from the
// drowned doorway to the lamp room, where the boss ends the run one way or
// the other. Each room links upward to one or two rooms on the next floor.
export const NODE_TYPES = {
  battle:   { icon: "⚔️", label: "Battle" },
  elite:    { icon: "👹", label: "Elite" },
  rest:     { icon: "🔥", label: "Rest" },
  event:    { icon: "❓", label: "Mystery" },
  shop:     { icon: "🪙", label: "Shop" },
  treasure: { icon: "💎", label: "Treasure" },
  boss:     { icon: "👑", label: "BOSS" },
};

const FLOOR_PLANS = [
  ["battle", "battle"],
  ["battle", "event", "battle"],
  ["battle", "shop", "treasure"],
  ["battle", "elite", "battle"],
  ["event", "battle", "rest"],
  ["elite", "battle", "shop"],
  ["rest", "battle"],
  ["boss"],
];

export function generateMap(rng) {
  const floors = FLOOR_PLANS.map((plan, floor) => {
    const types = floor === 0 || floor === FLOOR_PLANS.length - 1
      ? plan.slice() : rng.shuffle(plan);
    return types.map((type, col) => ({
      id: `f${floor}c${col}`, floor, col, type,
      x: ((col + 0.5) / types.length) * 100 + rng.int(-4, 4),
      y: 93 - floor * (86 / (FLOOR_PLANS.length - 1)),
      next: [], visited: false,
    }));
  });
  for (let floor = 0; floor < floors.length - 1; floor++) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const node of here) {
      const sorted = above.slice().sort(
        (a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.65)) node.next.push(sorted[1].id);
    }
    // No orphaned rooms: every room above must be reachable from below.
    for (const target of above) {
      if (!here.some((node) => node.next.includes(target.id))) {
        const nearest = here.slice().sort(
          (a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return { floors, nodes: floors.flat() };
}

export function nodeById(map, id) {
  return map.nodes.find((node) => node.id === id) || null;
}

export function reachableNodes(map, currentId) {
  if (!currentId) return map.floors[0].map((node) => node.id);
  const current = nodeById(map, currentId);
  return current ? current.next.slice() : [];
}

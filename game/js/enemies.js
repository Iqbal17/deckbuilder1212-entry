// Enemy roster and their intent patterns. An intent is decided at the start
// of the player's turn and shown in words above the enemy, so every hit can
// be planned around: block it, weaken it, or kill the enemy first.
export const ENEMIES = {
  hermitCrab: { name: "Hermit Crab", art: "🦀", hp: [24, 30], tier: 1, moves: [
    { kind: "attack", damage: 7, weight: 3 },
    { kind: "block", block: 8, weight: 2 },
    { kind: "attack", damage: 10, weight: 2 },
  ] },
  jellyDrifter: { name: "Jelly Drifter", art: "🪼", hp: [20, 26], tier: 1, moves: [
    { kind: "attack", damage: 5, hits: 2, weight: 3 },
    { kind: "poison", poison: 2, weight: 2 },
    { kind: "attack", damage: 8, weight: 2 },
  ] },
  pufferGuard: { name: "Puffer Guard", art: "🐡", hp: [30, 38], tier: 1, moves: [
    { kind: "block", block: 10, weight: 2 },
    { kind: "attack", damage: 9, weight: 3 },
    { kind: "buff", strength: 2, weight: 1 },
  ] },
  inkSquid: { name: "Ink Squid", art: "🦑", hp: [34, 42], tier: 2, moves: [
    { kind: "attack", damage: 11, weight: 3 },
    { kind: "weak", weak: 1, weight: 2 },
    { kind: "attack", damage: 6, hits: 2, weight: 2 },
  ] },
  morayEel: { name: "Moray Eel", art: "🐍", hp: [38, 46], tier: 2, moves: [
    { kind: "attack", damage: 13, weight: 3 },
    { kind: "poison", poison: 3, weight: 2 },
    { kind: "attack", damage: 7, hits: 2, weight: 2 },
  ] },
  barnacleBrute: { name: "Barnacle Brute", art: "🐚", hp: [52, 62], tier: 2, moves: [
    { kind: "attack", damage: 12, weight: 3 },
    { kind: "block", block: 14, weight: 2 },
    { kind: "buff", strength: 3, weight: 1 },
  ] },
  reefShark: { name: "Reef Shark", art: "🦈", hp: [48, 56], tier: 3, moves: [
    { kind: "attack", damage: 14, weight: 3 },
    { kind: "attack", damage: 8, hits: 2, weight: 2 },
    { kind: "vulnerable", vulnerable: 1, weight: 1 },
  ] },
  sirenWraith: { name: "Siren Wraith", art: "🧜", hp: [44, 52], tier: 3, moves: [
    { kind: "attack", damage: 12, weight: 3 },
    { kind: "weak", weak: 2, weight: 2 },
    { kind: "heal", heal: 10, weight: 1 },
    { kind: "attack", damage: 6, hits: 3, weight: 2 },
  ] },
  // Elites guard the landings; the boss waits in the lamp room.
  krakenArm: { name: "Kraken's Arm", art: "🐙", hp: [66, 74], tier: 4, elite: true, moves: [
    { kind: "attack", damage: 9, hits: 2, weight: 3 },
    { kind: "attack", damage: 15, weight: 2 },
    { kind: "buff", strength: 2, weight: 1 },
    { kind: "block", block: 16, weight: 1 },
  ] },
  drownedKnight: { name: "Drowned Knight", art: "♟️", hp: [72, 80], tier: 4, elite: true, moves: [
    { kind: "attack", damage: 14, weight: 3 },
    { kind: "block", block: 18, weight: 2 },
    { kind: "vulnerable", vulnerable: 2, weight: 1 },
    { kind: "attack", damage: 8, hits: 2, weight: 2 },
  ] },
  lampEater: { name: "THE LAMP-EATER", art: "🦈", hp: [118, 118], tier: 5, boss: true, moves: [
    { kind: "attack", damage: 14, weight: 3 },
    { kind: "attack", damage: 8, hits: 3, weight: 2 },
    { kind: "buff", strength: 3, weight: 1 },
    { kind: "poison", poison: 4, weight: 1 },
    { kind: "block", block: 20, weight: 1 },
  ] },
};

export function spawnEnemy(rng, id, floorScale = 0) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]) + floorScale;
  return {
    id, name: def.name, art: def.art, boss: !!def.boss, elite: !!def.elite,
    hp, maxHp: hp, block: 0, poison: 0, vulnerable: 0, weak: 0, strength: 0,
    intent: null, lastMoveKind: null,
  };
}

export function chooseIntent(rng, enemy) {
  const moves = ENEMIES[enemy.id].moves.filter(
    (move) => move.kind !== enemy.lastMoveKind || ENEMIES[enemy.id].moves.length === 1);
  const total = moves.reduce((sum, move) => sum + move.weight, 0);
  let roll = rng.float() * total;
  let chosen = moves[moves.length - 1];
  for (const move of moves) { roll -= move.weight; if (roll <= 0) { chosen = move; break; } }
  enemy.intent = { ...chosen };
  enemy.lastMoveKind = chosen.kind;
  return enemy.intent;
}

// The intent bubble: a big icon, a big number, and a plain-words label.
export function describeIntent(enemy) {
  const intent = enemy.intent;
  if (!intent) return { icon: "…", amount: "", label: "thinking", calm: true };
  const strength = enemy.strength || 0;
  switch (intent.kind) {
    case "attack": {
      const perHit = Math.max(0, intent.damage + strength);
      const hits = intent.hits || 1;
      return { icon: "⚔️", amount: hits > 1 ? `${perHit}×${hits}` : `${perHit}`,
        label: hits > 1 ? "attacks" : "attacks you", calm: false };
    }
    case "block": return { icon: "🛡️", amount: `${intent.block}`, label: "gains Block", calm: true };
    case "buff": return { icon: "💪", amount: `+${intent.strength}`, label: "grows stronger", calm: true };
    case "poison": return { icon: "☠️", amount: `${intent.poison}`, label: "Brines you", calm: false };
    case "weak": return { icon: "🌀", amount: `${intent.weak}`, label: "Weakens you", calm: false };
    case "vulnerable": return { icon: "💔", amount: `${intent.vulnerable}`, label: "exposes you", calm: false };
    case "heal": return { icon: "💚", amount: `${intent.heal}`, label: "heals itself", calm: true };
    default: return { icon: "?", amount: "", label: intent.kind, calm: true };
  }
}

export function encounterFor(rng, floor, kind) {
  if (kind === "boss") return ["lampEater"];
  if (kind === "elite") return [rng.pick(["krakenArm", "drownedKnight"])];
  const tier = floor <= 1 ? 1 : floor <= 3 ? 2 : 3;
  const pool = Object.entries(ENEMIES)
    .filter(([, def]) => def.tier <= tier && !def.elite && !def.boss)
    .map(([id]) => id);
  const count = floor === 0 ? 1 : rng.chance(0.55) ? 2 : 1;
  const group = [];
  for (let i = 0; i < count; i++) group.push(rng.pick(pool));
  if (floor >= 4 && rng.chance(0.3)) group.push(rng.pick(pool));
  return group.slice(0, 3);
}

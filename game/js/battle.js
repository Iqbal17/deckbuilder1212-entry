// The battle engine: pure turn logic with no DOM. Every action returns a
// list of events (damage, block, heal, death...) that render.js turns into
// floating numbers, shakes and sounds.
import { cardDef } from "./cards.js";
import { spawnEnemy, chooseIntent } from "./enemies.js";

let nextUid = 1;
export function makeCardInstance(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}

export function createBattle(rng, run, enemyIds, floor) {
  const battle = {
    rng, turn: 1, over: false, won: false, floor,
    player: {
      hp: run.hp, maxHp: run.maxHp, block: 0, poison: 0,
      vulnerable: 0, weak: 0, strength: 0,
      energy: 3, maxEnergy: 3, extraDraw: 0, extraEnergy: 0, endTurnBlock: 0,
    },
    enemies: enemyIds.map((id) => spawnEnemy(rng, id, Math.floor(floor / 2))),
    drawPile: rng.shuffle(run.deck.map((card) => ({ ...card }))),
    hand: [], discardPile: [], exhaustPile: [],
    damageDealt: 0, cardsPlayed: 0,
  };
  if (run.relics.includes("saltMirror")) battle.player.block += 8;
  if (run.relics.includes("moonPearl")) battle.player.strength += 1;
  if (run.relics.includes("brassLantern")) battle.player.energy += 1;
  const openingDraw = 5 + (run.relics.includes("tideCharm") ? 1 : 0);
  drawCards(battle, openingDraw);
  for (const enemy of battle.enemies) chooseIntent(rng, enemy);
  return battle;
}

export function drawCards(battle, count) {
  const events = [];
  for (let i = 0; i < count; i++) {
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) break;
      battle.drawPile = battle.rng.shuffle(battle.discardPile);
      battle.discardPile = [];
      events.push({ type: "reshuffle" });
    }
    battle.hand.push(battle.drawPile.pop());
    events.push({ type: "draw" });
  }
  return events;
}

function modifiedDamage(base, attacker, defender) {
  let amount = base + (attacker.strength || 0);
  if (attacker.weak > 0) amount = Math.floor(amount * 0.75);
  if (defender.vulnerable > 0) amount = Math.floor(amount * 1.5);
  return Math.max(0, amount);
}

function dealDamage(battle, target, amount, events, source) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  if (source === "player") battle.damageDealt += through;
  events.push({
    type: target === battle.player ? "hurt" : "damage",
    enemyIndex: battle.enemies.indexOf(target),
    amount: through, blocked,
  });
  if (target.hp <= 0 && target !== battle.player) {
    events.push({ type: "death", enemyIndex: battle.enemies.indexOf(target) });
  }
}

function checkBattleEnd(battle, events) {
  if (battle.player.hp <= 0) { battle.over = true; battle.won = false; }
  else if (battle.enemies.every((enemy) => enemy.hp <= 0)) {
    battle.over = true; battle.won = true;
  }
  if (battle.over) events.push({ type: battle.won ? "victory" : "defeat" });
  return battle.over;
}

export function livingEnemies(battle) {
  return battle.enemies.map((enemy, index) => ({ enemy, index }))
    .filter(({ enemy }) => enemy.hp > 0);
}

export function playCard(battle, handIndex, targetIndex) {
  const instance = battle.hand[handIndex];
  if (!instance || battle.over) return { ok: false, events: [] };
  const def = cardDef(instance);
  if (def.cost > battle.player.energy) return { ok: false, reason: "energy", events: [] };
  const targets = def.target === "all"
    ? livingEnemies(battle).map(({ index }) => index)
    : def.target === "enemy" ? [targetIndex] : [];
  if (def.target === "enemy" &&
      (targetIndex == null || battle.enemies[targetIndex]?.hp <= 0)) {
    return { ok: false, reason: "target", events: [] };
  }
  battle.player.energy -= def.cost;
  battle.hand.splice(handIndex, 1);
  battle.cardsPlayed += 1;
  const events = [{ type: "play", cardType: def.type, name: def.name }];
  const player = battle.player;

  for (const index of targets) {
    const enemy = battle.enemies[index];
    if (def.damage) {
      const hits = def.hits || 1;
      for (let hit = 0; hit < hits && enemy.hp > 0; hit++) {
        let base = def.damage;
        if (hit === 0 && def.bonusVsPoison && enemy.poison > 0) base += def.bonusVsPoison;
        dealDamage(battle, enemy, modifiedDamage(base, player, enemy), events, "player");
      }
    }
    if (enemy.hp > 0) {
      if (def.poison) { enemy.poison += def.poison;
        events.push({ type: "poison", enemyIndex: index, amount: def.poison }); }
      if (def.vulnerable) enemy.vulnerable += def.vulnerable;
      if (def.weak) enemy.weak += def.weak;
    }
  }
  if (def.block) { player.block += def.block;
    events.push({ type: "block", amount: def.block }); }
  if (def.strength) player.strength += def.strength;
  if (def.energy) player.energy += def.energy;
  if (def.heal) { const healed = Math.min(def.heal, player.maxHp - player.hp);
    player.hp += healed; events.push({ type: "heal", amount: healed }); }
  if (def.extraDraw) player.extraDraw += def.extraDraw;
  if (def.extraEnergy) player.extraEnergy += def.extraEnergy;
  if (def.endTurnBlock) player.endTurnBlock += def.endTurnBlock;
  if (def.draw) events.push(...drawCards(battle, def.draw));

  if (def.type === "power" || def.exhaustSelf) battle.exhaustPile.push(instance);
  else battle.discardPile.push(instance);
  checkBattleEnd(battle, events);
  return { ok: true, events };
}

function tickPoison(battle, target, events) {
  if (target.poison <= 0 || target.hp <= 0) return;
  const amount = target.poison;
  target.hp = Math.max(0, target.hp - amount);
  target.poison -= 1;
  events.push({ type: "poisonTick", enemyIndex: battle.enemies.indexOf(target), amount });
  if (target.hp <= 0 && target !== battle.player) {
    events.push({ type: "death", enemyIndex: battle.enemies.indexOf(target) });
  }
}

export function endTurn(battle) {
  if (battle.over) return [];
  const events = [{ type: "enemyTurn" }];
  const player = battle.player;
  if (player.endTurnBlock > 0) {
    player.block += player.endTurnBlock;
    events.push({ type: "block", amount: player.endTurnBlock });
  }
  battle.discardPile.push(...battle.hand);
  battle.hand = [];
  if (player.weak > 0) player.weak -= 1;

  // Enemies act on the intent they showed all turn.
  for (const [index, enemy] of battle.enemies.entries()) {
    if (enemy.hp <= 0) continue;
    enemy.block = 0;
    tickPoison(battle, enemy, events);
    if (enemy.hp <= 0) continue;
    const intent = enemy.intent;
    events.push({ type: "enemyAct", enemyIndex: index, kind: intent.kind });
    if (intent.kind === "attack") {
      const hits = intent.hits || 1;
      for (let hit = 0; hit < hits; hit++) {
        dealDamage(battle, player, modifiedDamage(intent.damage, enemy, player), events, "enemy");
      }
    } else if (intent.kind === "block") enemy.block += intent.block;
    else if (intent.kind === "buff") enemy.strength += intent.strength;
    else if (intent.kind === "heal") enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.heal);
    else if (intent.kind === "poison") player.poison += intent.poison;
    else if (intent.kind === "weak") player.weak += intent.weak;
    else if (intent.kind === "vulnerable") player.vulnerable += intent.vulnerable;
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (checkBattleEnd(battle, events)) return events;
  }
  if (player.vulnerable > 0) player.vulnerable -= 1;
  if (checkBattleEnd(battle, events)) return events;

  // New player turn: block falls away, brine ticks, fresh hand and energy.
  battle.turn += 1;
  player.block = 0;
  tickPoison(battle, player, events);
  if (checkBattleEnd(battle, events)) return events;
  player.energy = player.maxEnergy + player.extraEnergy;
  events.push(...drawCards(battle, 5 + player.extraDraw));
  for (const enemy of battle.enemies) {
    if (enemy.hp > 0) chooseIntent(battle.rng, enemy);
  }
  events.push({ type: "playerTurn", turn: battle.turn });
  return events;
}

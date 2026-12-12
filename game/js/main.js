// TIDEBOUND entry point: screen state machine, input (mouse + keyboard),
// battle presentation (floating numbers, shakes, sounds), and the fixed
// ?shot= states used to take the entry's screenshots deterministically.
import { makeRng, seedFromText } from "./rng.js";
import { cardDef, rewardPool } from "./cards.js";
import { encounterFor } from "./enemies.js";
import { nodeById } from "./map.js";
import { createBattle, playCard, endTurn, makeCardInstance } from "./battle.js";
import {
  createRun, grantRandomRelic, battleGoldReward, makeShopStock,
  applyEventChoice, EVENTS, RELICS,
} from "./run.js";
import {
  renderTopbar, renderTitle, renderMap, renderBattle, renderReward,
  renderRest, renderEvent, renderShop, renderTreasure, renderEnd,
  showDeck, showHelp, toast, spawnFloat,
} from "./render.js";
import { sounds, setMuted, isMuted } from "./audio.js";

const screenEl = document.querySelector("#screen");
const overlayEl = document.querySelector("#overlay");
const stageEl = document.querySelector("#stage");

const game = {
  screen: "title", run: null, battle: null, battleKind: "battle",
  ui: { selectedCard: null, busy: false, banner: null, justDrawn: false },
  reward: null, shopStock: null, event: null, eventResult: null,
  restDone: null, treasureRelic: null, damageCounted: 0,
};

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stageEl.style.transform = `scale(${scale})`;
}
window.addEventListener("resize", fitStage);
fitStage();

function draw() {
  renderTopbar(game.run);
  if (game.screen === "title") {
    renderTitle(screenEl, {
      onStart: () => startRun(),
      onHelp: () => showHelp(overlayEl),
    });
  } else if (game.screen === "map") {
    renderMap(screenEl, game.run, { onPickNode: enterNode });
  } else if (game.screen === "battle") {
    renderBattle(screenEl, game.run, game.battle, game.ui, {
      onCardClick: clickCard, onEnemyClick: clickEnemy,
      onEndTurn: clickEndTurn, onPileClick: clickPile,
    });
  } else if (game.screen === "reward") {
    renderReward(screenEl, game.run, game.reward, { onPickCard: pickRewardCard });
  } else if (game.screen === "rest") {
    renderRest(screenEl, game.run, {
      onHeal: restHeal, onUpgrade: restUpgrade, onLeave: backToMap,
    }, game.restDone);
  } else if (game.screen === "event") {
    renderEvent(screenEl, game.run, game.event, {
      onChoice: chooseEvent, onLeave: backToMap,
    }, game.eventResult);
  } else if (game.screen === "shop") {
    renderShop(screenEl, game.run, game.shopStock, {
      onBuyCard: buyShopCard, onBuyRelic: buyShopRelic,
      onBuyHeal: buyShopHeal, onBuyRemove: buyShopRemove, onLeave: backToMap,
    });
  } else if (game.screen === "treasure") {
    renderTreasure(screenEl, game.run, game.treasureRelic, { onLeave: backToMap });
  } else if (game.screen === "end") {
    renderEnd(screenEl, game.run, { onRestart: () => startRun() });
  }
}

function startRun(seed) {
  const rng = makeRng(seed ?? (Date.now() % 2147483647));
  game.run = createRun(rng);
  game.battle = null;
  game.screen = "map";
  sounds.turn();
  draw();
  toast("🗼 Choose a glowing room to begin the climb");
}

function backToMap() {
  game.screen = "map";
  game.restDone = null;
  game.eventResult = null;
  sounds.click();
  draw();
}

function enterNode(nodeId) {
  const run = game.run;
  const node = nodeById(run.map, nodeId);
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.floor;
  game.battleKind = node.type;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    const enemyIds = encounterFor(run.rng, node.floor, node.type);
    game.battle = createBattle(run.rng, run, enemyIds, node.floor);
    game.damageCounted = 0;
    game.ui = { selectedCard: null, busy: false, justDrawn: true,
      banner: node.type === "boss" ? "👑 THE LAMP-EATER — final floor!"
        : node.type === "elite" ? "👹 Elite battle — win a relic!"
        : "your move, keeper" };
    game.screen = "battle";
  } else if (node.type === "rest") {
    game.restDone = null; game.screen = "rest";
  } else if (node.type === "event") {
    game.event = run.rng.pick(EVENTS); game.eventResult = null; game.screen = "event";
  } else if (node.type === "shop") {
    game.shopStock = makeShopStock(run); game.screen = "shop";
  } else if (node.type === "treasure") {
    game.treasureRelic = grantRandomRelic(run);
    if (!game.treasureRelic) run.gold += 75;
    sounds.coin();
    game.screen = "treasure";
  }
  draw();
  game.ui.justDrawn = false;
}

/* ---------------- battle interaction ---------------- */
function clickCard(handIndex) {
  if (game.ui.busy || game.battle.over) return;
  const instance = game.battle.hand[handIndex];
  if (!instance) return;
  const def = cardDef(instance);
  if (def.cost > game.battle.player.energy) {
    toast(`⚡ Not enough Energy — ${def.name} costs ${def.cost}`);
    return;
  }
  const living = game.battle.enemies.filter((enemy) => enemy.hp > 0);
  if (def.target === "enemy" && living.length > 1) {
    game.ui.selectedCard = game.ui.selectedCard === handIndex ? null : handIndex;
    game.ui.banner = game.ui.selectedCard == null
      ? "your move, keeper" : `🎯 Choose a target for ${def.name}`;
    sounds.click();
    draw();
    return;
  }
  const targetIndex = def.target === "enemy"
    ? game.battle.enemies.findIndex((enemy) => enemy.hp > 0) : null;
  playSelectedCard(handIndex, targetIndex);
}

function clickEnemy(enemyIndex) {
  if (game.ui.busy || game.ui.selectedCard == null) return;
  if (game.battle.enemies[enemyIndex].hp <= 0) return;
  playSelectedCard(game.ui.selectedCard, enemyIndex);
}

function playSelectedCard(handIndex, targetIndex) {
  const result = playCard(game.battle, handIndex, targetIndex);
  if (!result.ok) return;
  game.ui.selectedCard = null;
  game.ui.banner = "your move, keeper";
  syncRunFromBattle();
  draw();
  presentEvents(result.events);
  if (game.battle.over) finishBattleSoon();
}

function clickEndTurn() {
  if (game.ui.busy || game.battle.over) return;
  game.ui.busy = true;
  game.ui.selectedCard = null;
  game.ui.banner = "👁️ Enemies act on their intents…";
  const events = endTurn(game.battle);
  syncRunFromBattle();
  game.ui.justDrawn = true;
  draw();
  game.ui.justDrawn = false;
  presentEvents(events);
  sounds.turn();
  setTimeout(() => {
    game.ui.busy = false;
    if (game.battle.over) { finishBattleSoon(); return; }
    game.ui.banner = "your move, keeper";
    draw();
  }, 650);
}

function syncRunFromBattle() {
  game.run.hp = game.battle.player.hp;
  game.run.damageDealt += game.battle.damageDealt - game.damageCounted;
  game.damageCounted = game.battle.damageDealt;
}

function presentEvents(events) {
  const playerEl = screenEl.querySelector("[data-player]");
  let delay = 0;
  for (const event of events) {
    const enemyEl = event.enemyIndex >= 0
      ? screenEl.querySelector(`[data-enemy-index="${event.enemyIndex}"]`) : null;
    const later = (fn) => setTimeout(fn, delay);
    if (event.type === "play") sounds.cardPlay();
    else if (event.type === "damage") later(() => {
      sounds.hit();
      enemyEl?.classList.add("hit");
      spawnFloat(enemyEl, event.amount > 0 ? `-${event.amount}` : "Blocked!", "damage");
      playerEl?.classList.add("lunge");
    });
    else if (event.type === "hurt") later(() => {
      sounds.hurt();
      playerEl?.classList.add("hit");
      spawnFloat(playerEl, event.amount > 0 ? `-${event.amount}` : "Blocked!", "hurt");
      enemyEl?.classList.add("lunge");
    });
    else if (event.type === "block") later(() => {
      sounds.block(); spawnFloat(playerEl, `🛡️ +${event.amount}`, "block");
    });
    else if (event.type === "heal" && event.amount > 0) later(() => {
      sounds.heal(); spawnFloat(playerEl, `+${event.amount} ❤️`, "heal");
    });
    else if (event.type === "poison") later(() => {
      sounds.poison(); spawnFloat(enemyEl, `☠️ +${event.amount} Brine`, "poison");
    });
    else if (event.type === "poisonTick") later(() => {
      sounds.poison();
      const anchor = event.enemyIndex >= 0 ? enemyEl : playerEl;
      spawnFloat(anchor, `☠️ -${event.amount}`, "poison");
    });
    else if (event.type === "enemyAct" && event.kind === "attack") delay += 130;
    if (event.type === "damage" || event.type === "hurt") delay += 150;
  }
}

function finishBattleSoon() {
  game.ui.busy = true;
  setTimeout(() => {
    game.ui.busy = false;
    const run = game.run;
    if (!game.battle.won) {
      run.finished = true; run.won = false;
      sounds.defeat();
      game.screen = "end";
      draw();
      return;
    }
    run.battlesWon += 1;
    if (run.relics.includes("coralHeart")) {
      run.hp = Math.min(run.maxHp, run.hp + 4);
    }
    sounds.victory();
    if (game.battleKind === "boss") {
      run.finished = true; run.won = true;
      game.screen = "end";
      draw();
      return;
    }
    const gold = battleGoldReward(run, game.battleKind);
    run.gold += gold;
    const relic = game.battleKind === "elite" ? grantRandomRelic(run) : null;
    game.reward = {
      gold, relic,
      choices: rewardPool(run.rng, run.deck.map((card) => card.id)),
    };
    game.screen = "reward";
    draw();
  }, 950);
}

function pickRewardCard(cardId) {
  if (cardId) {
    game.run.deck.push(makeCardInstance(cardId));
    game.run.cardsGained += 1;
    toast(`🃏 ${cardDef({ id: cardId }).name} added to your deck`);
    sounds.coin();
  }
  backToMap();
}

function clickPile(pile) {
  const battle = game.battle;
  const cards = pile === "draw" ? battle.drawPile.slice().reverse() : battle.discardPile;
  showDeck(overlayEl, pile === "draw" ? "🂠 Draw pile" : "♻️ Discard pile", cards, {
    sub: pile === "draw"
      ? `${cards.length} cards left to draw (order hidden in a real climb)`
      : `${cards.length} cards discarded this battle`,
  });
}

/* ---------------- rooms ---------------- */
function restHeal() {
  const healed = Math.min(Math.round(game.run.maxHp * 0.3), game.run.maxHp - game.run.hp);
  game.run.hp += healed;
  game.restDone = `❤️ Healed ${healed} HP — now at ${game.run.hp} / ${game.run.maxHp}.`;
  sounds.heal();
  draw();
}

function restUpgrade() {
  const plain = game.run.deck.filter((card) => !card.upgraded);
  if (plain.length === 0) { toast("Every card is already upgraded"); return; }
  showDeck(overlayEl, "🔨 Choose a card to upgrade", plain, {
    sub: "Upgraded cards keep their cost and hit harder, forever.",
    onPick: (card) => {
      card.upgraded = true;
      game.restDone = `🔨 ${cardDef(card).name} upgraded!`;
      sounds.coin();
      draw();
    },
  });
}

function chooseEvent(choice) {
  const messages = applyEventChoice(game.run, choice);
  game.eventResult = messages.join(" ");
  sounds.coin();
  draw();
}

function buyShopCard(index) {
  const offer = game.shopStock.cards[index];
  if (offer.sold) return;
  if (game.run.gold < offer.price) { toast("🪙 Not enough gold"); return; }
  game.run.gold -= offer.price;
  offer.sold = true;
  game.run.deck.push(makeCardInstance(offer.id));
  game.run.cardsGained += 1;
  sounds.coin();
  toast(`🃏 Bought ${cardDef({ id: offer.id }).name}`);
  draw();
}

function buyShopRelic() {
  const offer = game.shopStock.relic;
  if (!offer || offer.sold || game.run.gold < offer.price) return;
  game.run.gold -= offer.price;
  offer.sold = true;
  game.run.relics.push(offer.id);
  sounds.coin();
  toast(`${RELICS[offer.id].art} ${RELICS[offer.id].name}: ${RELICS[offer.id].text}`);
  draw();
}

function buyShopHeal() {
  const offer = game.shopStock.heal;
  if (offer.sold || game.run.gold < offer.price) return;
  game.run.gold -= offer.price;
  offer.sold = true;
  game.run.hp = Math.min(game.run.maxHp, game.run.hp + 20);
  sounds.heal();
  draw();
}

function buyShopRemove() {
  const offer = game.shopStock.remove;
  if (offer.sold || game.run.gold < offer.price) return;
  showDeck(overlayEl, "✂️ Choose a card to remove", game.run.deck, {
    sub: "Thinning the deck makes your best cards show up more often.",
    onPick: (card) => {
      game.run.gold -= offer.price;
      offer.sold = true;
      game.run.deck = game.run.deck.filter((c) => c.uid !== card.uid);
      sounds.coin();
      draw();
    },
  });
}

/* ---------------- top bar + keyboard ---------------- */
document.querySelector("#deck-button").onclick = () => {
  if (!game.run) { toast("Start a run first, keeper"); return; }
  showDeck(overlayEl, "🃏 Your deck", game.run.deck, {
    sub: `${game.run.deck.length} cards · ${game.run.relics.length} relics · floor ${Math.min(game.run.floor + 1, 8)} of 8`,
  });
};
document.querySelector("#sound-button").onclick = (event) => {
  setMuted(!isMuted());
  event.currentTarget.textContent = isMuted() ? "🔇 Muted" : "🔊 Sound";
  if (!isMuted()) sounds.click();
};
document.querySelector("#restart-button").onclick = () => startRun();

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") { overlayEl.hidden = true; return; }
  if (!overlayEl.hidden) return;
  const key = event.key.toLowerCase();
  if (game.screen === "title" && (key === "enter" || key === " ")) { startRun(); return; }
  if (key === "d" && game.run) { document.querySelector("#deck-button").click(); return; }
  if (game.screen !== "battle") return;
  if (key === "e" || key === "enter") { clickEndTurn(); return; }
  const handIndex = Number.parseInt(key, 10) - 1;
  if (handIndex >= 0 && handIndex < game.battle.hand.length) clickCard(handIndex);
});

/* ---------------- deterministic screenshot states ---------------- */
function shotRun() {
  const run = createRun(makeRng(seedFromText("tidebound-shot")));
  run.hp = 54; run.gold = 132; run.floor = 3;
  run.relics = ["brassLantern", "coralHeart"];
  for (const id of ["harpoon", "brineFlask", "kelpWrap", "twinCurrents", "risingSurge"]) {
    run.deck.push(makeCardInstance(id));
  }
  run.deck[0].upgraded = true;
  return run;
}

function shotBattle(bossFight) {
  game.run = shotRun();
  if (bossFight) {
    game.run.hp = 38; game.run.floor = 7;
    game.run.deck.push(makeCardInstance("anchorDrop"), makeCardInstance("glassEel"));
    game.battle = createBattle(game.run.rng, game.run, ["lampEater"], 7);
    const boss = game.battle.enemies[0];
    boss.hp = 84; boss.poison = 6; boss.vulnerable = 1;
    boss.intent = { kind: "attack", damage: 16, weight: 1 };
    game.battle.player.block = 12;
    game.battle.player.strength = 2;
    game.battle.turn = 6;
    game.battle.hand = ["anchorDrop", "shellWall", "glassEel", "moonlitFocus", "brineFlask"]
      .map((id) => makeCardInstance(id));
    game.ui.banner = "👑 THE LAMP-EATER — final floor!";
  } else {
    game.battle = createBattle(game.run.rng, game.run, ["inkSquid", "jellyDrifter"], 3);
    const [squid, jelly] = game.battle.enemies;
    squid.hp = 27; squid.poison = 4;
    squid.intent = { kind: "attack", damage: 11, weight: 1 };
    jelly.hp = 18;
    jelly.intent = { kind: "poison", poison: 2, weight: 1 };
    game.battle.player.block = 8;
    game.battle.player.strength = 1;
    game.battle.player.energy = 2;
    game.battle.turn = 3;
    game.battle.hand = ["harpoon", "brineFlask", "kelpWrap", "twinCurrents", "risingSurge"]
      .map((id) => makeCardInstance(id, id === "harpoon"));
    game.ui.banner = "your move, keeper";
  }
  game.battle.drawPile = game.run.deck.slice(0, 7);
  game.battle.discardPile = game.run.deck.slice(7, 11);
  game.screen = "battle";
  draw();
  const firstEnemy = screenEl.querySelector('[data-enemy-index="0"]');
  spawnFloat(firstEnemy, bossFight ? "-14" : "-9", "damage");
}

function applyShotState(shot) {
  stageEl.classList.add("shot-mode");
  if (shot === "battle") shotBattle(false);
  else if (shot === "boss") shotBattle(true);
  else if (shot === "map") {
    game.run = shotRun();
    const floors = game.run.map.floors;
    floors[0][0].visited = true;
    const mid = floors[1].find((node) => floors[0][0].next.includes(node.id)) || floors[1][0];
    mid.visited = true;
    const here = floors[2].find((node) => mid.next.includes(node.id)) || floors[2][0];
    here.visited = true;
    game.run.currentNodeId = here.id;
    game.run.floor = 2;
    game.screen = "map";
    draw();
  } else if (shot === "reward") {
    game.run = shotRun();
    game.reward = { gold: 34, relic: "coralHeart",
      choices: ["leviathanCall", "brinyBloom", "fullMoon"] };
    game.screen = "reward";
    draw();
  }
}

const params = new URLSearchParams(window.location.search);
if (params.has("shot")) applyShotState(params.get("shot"));
else if (params.has("seed")) startRun(seedFromText(params.get("seed")));
else draw();

// All DOM rendering: title, map, battle, reward, shop, event, rest, end
// screens, the deck viewer overlay, toasts and floating combat numbers.
// Game logic lives in battle.js / run.js; this file only draws state.
import { cardDef } from "./cards.js";
import { describeIntent } from "./enemies.js";
import { NODE_TYPES, reachableNodes } from "./map.js";
import { RELICS } from "./run.js";

const $ = (selector) => document.querySelector(selector);

export function renderTopbar(run) {
  $("#run-stats").innerHTML = run ? `
    <span class="stat-chip hp">❤️ ${run.hp} / ${run.maxHp}</span>
    <span class="stat-chip gold">🪙 ${run.gold} gold</span>
    <span class="stat-chip floor">🗼 Floor ${Math.min(run.floor + 1, 8)} / 8</span>
    ${run.relics.length ? `<span class="stat-chip relic">${run.relics.map((id) => RELICS[id].art).join(" ")} ${run.relics.length} relic${run.relics.length > 1 ? "s" : ""}</span>` : ""}` : "";
  $("#deck-count").textContent = run ? run.deck.length : 0;
}

let toastTimer = null;
export function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

export function spawnFloat(anchor, text, kind) {
  if (!anchor) return;
  const stage = $("#stage");
  const stageBox = stage.getBoundingClientRect();
  const box = anchor.getBoundingClientRect();
  const scale = stageBox.width / 1280;
  const el = document.createElement("div");
  el.className = `float-text ${kind}`;
  el.textContent = text;
  const shotMode = stage.classList.contains("shot-mode");
  el.style.left = `${(box.left + box.width / 2 - stageBox.left) / scale + (shotMode ? 30 : Math.random() * 36 - 18)}px`;
  el.style.top = `${(box.top - stageBox.top) / scale + 6}px`;
  stage.appendChild(el);
  if (!shotMode) setTimeout(() => el.remove(), 1150);
}

export function cardHtml(instance, options = {}) {
  const def = cardDef(instance);
  const classes = ["card", def.type, def.rarity,
    options.unplayable ? "unplayable" : "", options.selected ? "selected" : "",
    options.drawn ? "drawn" : ""].join(" ");
  return `<div class="${classes}" data-card-uid="${instance.uid}"
      ${options.handIndex != null ? `data-hand-index="${options.handIndex}"` : ""}>
    <div class="cost">${def.cost}</div>
    <div class="card-name">${def.name}${def.upgraded ? " +" : ""}</div>
    <div class="card-art">${def.art}</div>
    <div class="card-type">${def.type} · ${def.rarity}</div>
    <div class="card-text">${def.text}</div>
    ${options.handIndex != null ? `<div class="key-hint">${options.handIndex + 1}</div>` : ""}
  </div>`;
}

function statusChips(fighter, isPlayer) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="status-chip block">🛡️ ${fighter.block} Block</span>`);
  if (fighter.poison > 0) chips.push(`<span class="status-chip poison">☠️ ${fighter.poison} Brine</span>`);
  if (fighter.strength > 0) chips.push(`<span class="status-chip strength">💪 +${fighter.strength} Surge</span>`);
  if (fighter.vulnerable > 0) chips.push(`<span class="status-chip bad">💔 ${fighter.vulnerable} Vulnerable</span>`);
  if (fighter.weak > 0) chips.push(`<span class="status-chip bad">🌀 ${fighter.weak} Weak</span>`);
  if (isPlayer && fighter.extraDraw > 0) chips.push(`<span class="status-chip">🌕 +${fighter.extraDraw} draw</span>`);
  if (isPlayer && fighter.endTurnBlock > 0) chips.push(`<span class="status-chip block">🪸 ${fighter.endTurnBlock}/turn</span>`);
  return chips.join("");
}

function hpBar(fighter) {
  const pct = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100));
  return `<div class="hp-bar"><div class="hp-fill" style="width:${pct}%"></div>
    <div class="hp-text">❤️ ${fighter.hp} / ${fighter.maxHp}</div></div>`;
}

/* ---------------- title ---------------- */
export function renderTitle(el, handlers) {
  el.innerHTML = `<div class="screen-pad title-screen">
    <div class="title-moon">🌙</div>
    <div class="title-name">TIDEBOUND</div>
    <div class="title-tag">— DECK OF THE DROWNED MOON —</div>
    <p class="title-blurb">The lighthouse sank, and something moved into the lamp room.
      Climb 8 flooded floors with a deck of tide-and-moon cards. Read every enemy's
      intent, chain Brine, Surge and moonlight, draft a stronger deck — and take the light back.</p>
    <button class="big-button" id="start-run">⚓ Begin the climb</button>
    <button class="ghost-button" id="how-to">📖 How to play</button>
    <div class="title-keys">Mouse or keys: <b>1–9</b> play a card · <b>E</b> end turn · <b>D</b> view deck</div>
  </div>`;
  $("#start-run").onclick = handlers.onStart;
  $("#how-to").onclick = handlers.onHelp;
}

export function showHelp(overlay, onClose) {
  overlay.hidden = false;
  overlay.innerHTML = `<h2>📖 How to play</h2>
    <div class="overlay-sub">A roguelike deckbuilder: every run, a new deck.</div>
    <div class="help-list">
      <p>🗺️ <b>Climb the map.</b> Pick a glowing room each floor: battles, elites,
      rests, shops, mysteries and treasure. The <b>BOSS</b> waits in the lamp room.</p>
      <p>⚡ <b>Energy.</b> You get 3 Energy each turn. Cards cost 0–3. Unspent Energy is lost.</p>
      <p>👁️ <b>Read intents.</b> The bubble over each enemy says exactly what it will
      do when you end your turn — block it, weaken it, or kill it first.</p>
      <p>☠️ <b>Brine</b> poisons over time · 💪 <b>Surge</b> adds damage to every attack ·
      💔 <b>Vulnerable</b> takes +50% damage · 🌀 <b>Weak</b> deals −25% damage.</p>
      <p>🃏 <b>Build your deck.</b> After each victory draft 1 of 3 cards. Rest sites
      heal or upgrade a card. Elites and treasure grant relics with permanent powers.</p>
      <p>⌨️ <b>Keys:</b> 1–9 select/play a card, then click a target if it needs one.
      E ends the turn, D shows your deck, Esc closes panels.</p>
    </div>
    <button class="big-button overlay-close" id="help-close">Got it — climb!</button>`;
  $("#help-close").onclick = () => { overlay.hidden = true; onClose?.(); };
}

export function showDeck(overlay, title, cards, options = {}) {
  overlay.hidden = false;
  overlay.innerHTML = `<h2>${title}</h2>
    <div class="overlay-sub">${options.sub || `${cards.length} cards`}</div>
    <div class="deck-grid">${cards.map((card) => cardHtml(card)).join("")}</div>
    <button class="big-button overlay-close" id="deck-close">Close (Esc)</button>`;
  $("#deck-close").onclick = () => { overlay.hidden = true; };
  if (options.onPick) {
    overlay.querySelectorAll(".card").forEach((cardEl, index) => {
      cardEl.style.cursor = "pointer";
      cardEl.onclick = () => { overlay.hidden = true; options.onPick(cards[index]); };
    });
  }
}

/* ---------------- map ---------------- */
export function renderMap(el, run, handlers) {
  const reachable = reachableNodes(run.map, run.currentNodeId);
  const taken = new Set();
  let cursor = run.currentNodeId;
  const pathLines = [];
  for (const node of run.map.nodes) {
    for (const nextId of node.next) {
      const next = run.map.nodes.find((n) => n.id === nextId);
      const isOpen = node.id === run.currentNodeId && reachable.includes(nextId);
      const isTaken = node.visited && next.visited;
      pathLines.push(`<line class="map-path ${isTaken ? "taken" : isOpen ? "open" : ""}"
        x1="${node.x}" y1="${node.y}" x2="${next.x}" y2="${next.y}"/>`);
    }
  }
  void cursor; void taken;
  const nodeHtml = run.map.nodes.map((node) => {
    const meta = NODE_TYPES[node.type];
    const state = node.id === run.currentNodeId ? "current visited"
      : node.visited ? "visited"
      : reachable.includes(node.id) ? "reachable" : "locked";
    return `<div class="map-node ${node.type} ${state}" data-node-id="${node.id}"
        style="left:${node.x}%; top:${node.y}%">
      <div class="node-disc">${node.visited && node.id !== run.currentNodeId ? "✓" : meta.icon}</div>
      <div class="node-label">${meta.label}</div>
    </div>`;
  }).join("");
  const relicList = run.relics.length
    ? run.relics.map((id) => `${RELICS[id].art} <b>${RELICS[id].name}</b>`).join("<br>")
    : "No relics yet — elites and treasure hold them.";
  el.innerHTML = `<div class="map-screen">
    <div class="map-board">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">${pathLines.join("")}</svg>
      ${nodeHtml}
    </div>
    <aside class="map-side">
      <h2>🗼 The Flooded Tower</h2>
      <p>${run.currentNodeId ? "Choose your next room. Glowing rooms are within reach."
        : "The water is rising. Choose a glowing room to begin the climb."}
        The Lamp-Eater waits in the lamp room at the top.</p>
      <div class="map-legend">
        <span><i>⚔️</i> Battle — draft a card</span>
        <span><i>👹</i> Elite — win a relic</span>
        <span><i>🔥</i> Rest — heal or upgrade</span>
        <span><i>🪙</i> Shop — spend gold</span>
        <span><i>❓</i> Mystery — take a chance</span>
        <span><i>💎</i> Treasure — free relic</span>
        <span><i>👑</i> BOSS — end the run</span>
      </div>
      <div class="map-relics"><b>Your relics</b>${relicList}</div>
    </aside>
  </div>`;
  el.querySelectorAll(".map-node.reachable").forEach((nodeEl) => {
    nodeEl.onclick = () => handlers.onPickNode(nodeEl.dataset.nodeId);
  });
}

/* ---------------- battle ---------------- */
export function renderBattle(el, run, battle, ui, handlers) {
  const player = battle.player;
  const enemyHtml = battle.enemies.map((enemy, index) => {
    const intent = describeIntent(enemy);
    const targetable = ui.selectedCard != null && enemy.hp > 0;
    return `<div class="combatant enemy ${enemy.boss ? "boss" : ""} ${enemy.hp <= 0 ? "dead" : ""}
        ${targetable ? "targetable" : ""}" data-enemy-index="${index}">
      ${enemy.hp > 0 ? `<div class="intent ${intent.calm ? "calm" : ""}">
        <span>${intent.icon} ${intent.amount}</span><small>${intent.label}</small></div>` : ""}
      <span class="sprite">${enemy.art}</span>
      <div class="name">${enemy.name}</div>
      ${hpBar(enemy)}
      <div class="status-row">${statusChips(enemy, false)}</div>
    </div>`;
  }).join("");
  const orbSlots = Math.max(player.maxEnergy + player.extraEnergy, player.energy);
  const orbs = Array.from({ length: orbSlots }, (_, i) =>
    `<div class="energy-orb ${i < player.energy ? "" : "spent"}">⚡</div>`).join("");
  const handHtml = battle.hand.map((instance, index) => {
    const def = cardDef(instance);
    return cardHtml(instance, {
      handIndex: index,
      unplayable: def.cost > player.energy,
      selected: ui.selectedCard === index,
      drawn: ui.justDrawn,
    });
  }).join("");
  el.innerHTML = `<div class="battle-screen">
    <div class="arena">
      <div class="turn-banner">⚔️ Turn ${battle.turn} — ${ui.banner || "your move, keeper"}</div>
      <div class="combatant player" data-player="1">
        <span class="sprite">🧙</span>
        <div class="name">You, the Keeper</div>
        ${hpBar(player)}
        <div class="status-row">${statusChips(player, true)}</div>
      </div>
      <div class="enemy-row">${enemyHtml}</div>
    </div>
    <div class="hand-zone">
      <div class="energy-box">
        <div class="energy-orbs">${orbs}</div>
        <div class="energy-label">${player.energy} / ${player.maxEnergy + player.extraEnergy}</div>
        <div class="energy-word">ENERGY</div>
      </div>
      <div class="pile-box">
        <div class="pile" data-pile="draw">🂠 Draw pile<b>${battle.drawPile.length}</b></div>
        <div class="pile" data-pile="discard">♻️ Discard<b>${battle.discardPile.length}</b></div>
      </div>
      <div class="hand">${handHtml || `<div style="font-size:22px;color:#bfe6ff;padding-bottom:90px">Hand empty — end your turn.</div>`}</div>
      <button class="end-turn" id="end-turn" ${battle.over || ui.busy ? "disabled" : ""}>
        End Turn ▶<small>press E · enemies act</small></button>
    </div>
  </div>`;
  el.querySelectorAll(".hand .card").forEach((cardEl) => {
    cardEl.onclick = () => handlers.onCardClick(Number(cardEl.dataset.handIndex));
  });
  el.querySelectorAll(".combatant.enemy").forEach((enemyEl) => {
    enemyEl.onclick = () => handlers.onEnemyClick(Number(enemyEl.dataset.enemyIndex));
  });
  el.querySelectorAll(".pile").forEach((pileEl) => {
    pileEl.onclick = () => handlers.onPileClick(pileEl.dataset.pile);
  });
  const endButton = $("#end-turn");
  if (endButton) endButton.onclick = handlers.onEndTurn;
}

/* ---------------- reward / rooms / end ---------------- */
export function renderReward(el, run, reward, handlers) {
  el.innerHTML = `<div class="screen-pad">
    <div class="screen-heading">🏆 Victory!</div>
    <div class="screen-sub">The water stills. Draft <b>1 of 3</b> cards into your deck
      (${run.deck.length} cards) — or skip to keep it lean.</div>
    <div class="choice-note">🪙 +${reward.gold} gold${reward.relic
      ? ` &nbsp;·&nbsp; ${RELICS[reward.relic].art} Relic gained: ${RELICS[reward.relic].name} — ${RELICS[reward.relic].text}` : ""}</div>
    <div class="choice-row">${reward.choices.map((id, i) =>
      cardHtml({ uid: -i - 1, id, upgraded: false })).join("")}</div>
    <div class="screen-actions">
      <button class="ghost-button" id="skip-reward">Skip — keep deck lean</button>
    </div>
  </div>`;
  el.querySelectorAll(".choice-row .card").forEach((cardEl, index) => {
    cardEl.onclick = () => handlers.onPickCard(reward.choices[index]);
  });
  $("#skip-reward").onclick = () => handlers.onPickCard(null);
}

export function renderRest(el, run, handlers, doneMessage) {
  el.innerHTML = `<div class="screen-pad">
    <div class="screen-heading">🔥 Rest Landing</div>
    <div class="screen-sub">Dry stone, a brazier, a moment to breathe. Choose one.</div>
    ${doneMessage ? `<div class="choice-note">${doneMessage}</div>` : ""}
    <div class="choice-row">
      <div class="panel-card" id="rest-heal"><div class="panel-icon">❤️</div>
        <h3>Rest &amp; mend</h3><p>Heal <b>30%</b> of your max HP
        (${Math.round(run.maxHp * 0.3)} HP). You are at ${run.hp} / ${run.maxHp}.</p></div>
      <div class="panel-card" id="rest-upgrade"><div class="panel-icon">🔨</div>
        <h3>Sharpen a card</h3><p>Upgrade one card in your deck permanently —
        bigger numbers, same cost.</p></div>
    </div>
    <div class="screen-actions">
      <button class="big-button" id="rest-leave">${doneMessage ? "Climb on ▶" : "Leave without resting"}</button>
    </div>
  </div>`;
  if (!doneMessage) {
    $("#rest-heal").onclick = handlers.onHeal;
    $("#rest-upgrade").onclick = handlers.onUpgrade;
  }
  $("#rest-leave").onclick = handlers.onLeave;
}

export function renderEvent(el, run, event, handlers, resultMessage) {
  el.innerHTML = `<div class="screen-pad">
    <div class="screen-heading">${event.icon} ${event.title}</div>
    <div class="screen-sub">${event.text}</div>
    ${resultMessage ? `<div class="choice-note">${resultMessage}</div>` : ""}
    <div class="choice-row">${event.choices.map((choice, i) => `
      <div class="panel-card ${choice.needsGold && run.gold < choice.needsGold ? "sold" : ""}"
        data-choice="${i}">
        <div class="panel-icon">${["🌊", "🌙", "🚪"][i] || "❓"}</div>
        <h3>${choice.label}</h3><p>${choice.detail}</p>
        ${choice.needsGold ? `<div class="price">🪙 ${choice.needsGold} gold</div>` : ""}
      </div>`).join("")}</div>
    ${resultMessage ? `<div class="screen-actions">
      <button class="big-button" id="event-leave">Climb on ▶</button></div>` : ""}
  </div>`;
  if (!resultMessage) {
    el.querySelectorAll("[data-choice]").forEach((choiceEl) => {
      choiceEl.onclick = () => handlers.onChoice(event.choices[Number(choiceEl.dataset.choice)]);
    });
  } else {
    $("#event-leave").onclick = handlers.onLeave;
  }
}

export function renderShop(el, run, stock, handlers) {
  const cardOffers = stock.cards.map((offer, i) => `
    <div style="text-align:center" class="${offer.sold ? "panel-card sold" : ""}">
      ${cardHtml({ uid: -100 - i, id: offer.id, upgraded: false })}
      <div style="font-size:23px;font-weight:900;color:#ffd970;margin-top:10px">
        ${offer.sold ? "SOLD" : `🪙 ${offer.price} gold`}</div>
    </div>`).join("");
  el.innerHTML = `<div class="screen-pad">
    <div class="screen-heading">🪙 The Drowned Market</div>
    <div class="screen-sub">A hermit crab merchant polishes her wares. You have
      <b style="color:#ffd970">${run.gold} gold</b>. Click a card to buy it.</div>
    <div class="choice-row" style="margin-top:18px">${cardOffers}</div>
    <div class="screen-actions">
      ${stock.relic ? `<button class="ghost-button" id="buy-relic"
        ${stock.relic.sold || run.gold < stock.relic.price ? "disabled" : ""}>
        ${RELICS[stock.relic.id].art} ${RELICS[stock.relic.id].name} — ${stock.relic.price}g</button>` : ""}
      <button class="ghost-button" id="buy-heal"
        ${stock.heal.sold || run.gold < stock.heal.price ? "disabled" : ""}>
        ❤️ Heal 20 HP — ${stock.heal.price}g</button>
      <button class="ghost-button" id="buy-remove"
        ${stock.remove.sold || run.gold < stock.remove.price ? "disabled" : ""}>
        ✂️ Remove a card — ${stock.remove.price}g</button>
      <button class="big-button" id="shop-leave">Climb on ▶</button>
    </div>
  </div>`;
  el.querySelectorAll(".choice-row .card").forEach((cardEl, index) => {
    cardEl.onclick = () => handlers.onBuyCard(index);
  });
  if (stock.relic) $("#buy-relic").onclick = handlers.onBuyRelic;
  $("#buy-heal").onclick = handlers.onBuyHeal;
  $("#buy-remove").onclick = handlers.onBuyRemove;
  $("#shop-leave").onclick = handlers.onLeave;
}

export function renderTreasure(el, run, relicId, handlers) {
  const relic = relicId ? RELICS[relicId] : null;
  el.innerHTML = `<div class="screen-pad" style="align-items:center;justify-content:center;text-align:center;gap:16px">
    <div style="font-size:120px;line-height:1">💎</div>
    <div class="screen-heading">A Sunken Strongbox!</div>
    <div class="screen-sub" style="font-size:24px">${relic
      ? `${relic.art} <b style="color:#ffd970">${relic.name}</b> — ${relic.text}`
      : "Inside: 75 gold coins, still bright."}</div>
    <button class="big-button" id="treasure-take">Take it and climb ▶</button>
  </div>`;
  $("#treasure-take").onclick = handlers.onLeave;
}

export function renderEnd(el, run, handlers) {
  const won = run.won;
  el.innerHTML = `<div class="screen-pad end-screen">
    <div class="end-icon">${won ? "🌅" : "🌊"}</div>
    <div class="screen-heading" style="font-size:58px">${won
      ? "THE LIGHT RETURNS!" : "THE TIDE TAKES YOU"}</div>
    <p class="title-blurb">${won
      ? "The Lamp-Eater flees into the deep, and dawn breaks over the water for the first time in a hundred years. The lighthouse is yours again, keeper."
      : "The flooded tower keeps another keeper. But the moon rises again — and so will you, with a new deck and a new climb."}</p>
    <div class="end-stats">
      <span>🗼 Floor ${Math.min(run.floor + 1, 8)} / 8</span>
      <span>⚔️ ${run.battlesWon} battles won</span>
      <span>🃏 ${run.deck.length} cards drafted</span>
      <span>💥 ${run.damageDealt} damage dealt</span>
      <span>🏺 ${run.relics.length} relics</span>
    </div>
    <button class="big-button" id="play-again">↻ New run — new deck</button>
  </div>`;
  $("#play-again").onclick = handlers.onRestart;
}

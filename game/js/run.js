// Run-level state: health, gold, deck, relics, the map, and the non-battle
// rooms (events, shop stock, rewards) that make each climb different.
import { STARTER_DECK, rewardPool } from "./cards.js";
import { makeCardInstance } from "./battle.js";
import { generateMap } from "./map.js";

export const RELICS = {
  brassLantern: { name: "Brass Lantern", art: "🏮", text: "+1 Energy on the first turn of each battle." },
  tideCharm: { name: "Tide Charm", art: "🐚", text: "Draw 1 extra card on the first turn of each battle." },
  saltMirror: { name: "Salt Mirror", art: "🪞", text: "Start each battle with 8 Block." },
  moonPearl: { name: "Moon Pearl", art: "🦪", text: "Start each battle with +1 Surge." },
  coralHeart: { name: "Coral Heart", art: "🪸", text: "Heal 4 HP after every battle you win." },
  gildedCompass: { name: "Gilded Compass", art: "🧭", text: "Gain 40% more gold from battles." },
};

export const EVENTS = [
  { id: "wishingWell", icon: "🕳️", title: "The Wishing Well",
    text: "A flooded well glitters with drowned coins. Something below is listening.",
    choices: [
      { label: "Toss in 30 gold", detail: "Gain a random relic", needsGold: 30, effect: "relicForGold" },
      { label: "Drink the moonwater", detail: "Heal 14 HP", effect: "heal14" },
      { label: "Walk away", detail: "Nothing happens", effect: "nothing" },
    ] },
  { id: "trappedEel", icon: "🐍", title: "The Trapped Eel",
    text: "A glass eel is tangled in old netting, sparking faintly in the dark water.",
    choices: [
      { label: "Free it bare-handed", detail: "Lose 6 HP, gain a rare card", effect: "eelCard" },
      { label: "Cut the net carefully", detail: "Gain 45 gold from the salvage", effect: "gold45" },
      { label: "Leave it", detail: "Nothing happens", effect: "nothing" },
    ] },
  { id: "oldShrine", icon: "🛕", title: "Shrine of the First Keeper",
    text: "Candles burn underwater here, somehow. The flame leans toward your deck.",
    choices: [
      { label: "Offer a card to the flame", detail: "Upgrade a random card", effect: "upgradeRandom" },
      { label: "Pray for strength", detail: "Gain +6 max HP and heal 6", effect: "maxHp6" },
      { label: "Take the candle", detail: "Gain 35 gold", effect: "gold35" },
    ] },
  { id: "gamblingCrab", icon: "🦀", title: "The Gambling Crab",
    text: "\"Double or nothing, keeper,\" clicks the crab, shuffling shells with two claws.",
    choices: [
      { label: "Bet 40 gold", detail: "50%: win 90 gold, else lose the bet", needsGold: 40, effect: "gamble" },
      { label: "Buy a shell instead", detail: "Pay 25 gold, heal 12 HP", needsGold: 25, effect: "healForGold" },
      { label: "No deal", detail: "Nothing happens", effect: "nothing" },
    ] },
];

export function createRun(rng) {
  return {
    rng, hp: 78, maxHp: 78, gold: 60,
    deck: STARTER_DECK.map((id) => makeCardInstance(id)),
    relics: [], map: generateMap(rng), currentNodeId: null,
    floor: 0, battlesWon: 0, damageDealt: 0, cardsGained: 0, finished: false, won: false,
  };
}

export function unownedRelics(run) {
  return Object.keys(RELICS).filter((id) => !run.relics.includes(id));
}

export function grantRandomRelic(run) {
  const pool = unownedRelics(run);
  if (pool.length === 0) { run.gold += 50; return null; }
  const id = run.rng.pick(pool);
  run.relics.push(id);
  return id;
}

export function battleGoldReward(run, kind) {
  const base = kind === "boss" ? 0 : kind === "elite" ? run.rng.int(38, 55) : run.rng.int(16, 28);
  return run.relics.includes("gildedCompass") ? Math.round(base * 1.4) : base;
}

export function makeShopStock(run) {
  const cardIds = rewardPool(run.rng, run.deck.map((card) => card.id));
  const relicPool = unownedRelics(run);
  return {
    cards: cardIds.map((id) => ({ id, price: run.rng.int(45, 85), sold: false })),
    relic: relicPool.length
      ? { id: run.rng.pick(relicPool), price: 150, sold: false } : null,
    heal: { price: 40, sold: false },
    remove: { price: 60, sold: false },
  };
}

export function applyEventChoice(run, choice) {
  const messages = [];
  if (choice.needsGold) run.gold -= choice.needsGold;
  switch (choice.effect) {
    case "relicForGold": {
      const id = grantRandomRelic(run);
      messages.push(id ? `You gained the ${RELICS[id].name}!` : "The well returns 50 gold.");
      break;
    }
    case "heal14": run.hp = Math.min(run.maxHp, run.hp + 14); messages.push("Healed 14 HP."); break;
    case "eelCard": {
      run.hp = Math.max(1, run.hp - 6);
      const rare = run.rng.pick(["leviathanCall", "fullMoon", "brinyBloom", "maelstrom", "glassEel"]);
      run.deck.push(makeCardInstance(rare)); run.cardsGained += 1;
      messages.push("The eel shocks you, then gifts a rare card!");
      break;
    }
    case "gold45": run.gold += 45; messages.push("Gained 45 gold."); break;
    case "gold35": run.gold += 35; messages.push("Gained 35 gold."); break;
    case "upgradeRandom": {
      const plain = run.deck.filter((card) => !card.upgraded);
      if (plain.length) { run.rng.pick(plain).upgraded = true; messages.push("A card glows, upgraded!"); }
      else messages.push("Every card already shines.");
      break;
    }
    case "maxHp6": run.maxHp += 6; run.hp = Math.min(run.maxHp, run.hp + 6);
      messages.push("+6 max HP, healed 6."); break;
    case "gamble":
      if (run.rng.chance(0.5)) { run.gold += 90; messages.push("You win! +90 gold."); }
      else messages.push("The shell was empty. The crab clicks smugly.");
      break;
    case "healForGold": run.hp = Math.min(run.maxHp, run.hp + 12);
      messages.push("Healed 12 HP."); break;
    default: messages.push("You climb on.");
  }
  return messages;
}

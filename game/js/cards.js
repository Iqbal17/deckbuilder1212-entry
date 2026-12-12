// The card pool. Each card is plain data; battle.js interprets the effect
// fields, so new cards are one entry here and need no engine changes.
// Fields: damage, hits, block, poison, vulnerable, weak, strength, draw,
// energy, heal, exhaustSelf, target ("enemy" | "all" | "self").
export const CARDS = {
  // ----- starting deck -----
  brineSlash: { name: "Brine Slash", cost: 1, type: "attack", rarity: "starter", art: "🗡️",
    text: "Deal <b>6</b> damage.", damage: 6, target: "enemy",
    upgrade: { text: "Deal <b>9</b> damage.", damage: 9 } },
  driftwoodGuard: { name: "Driftwood Guard", cost: 1, type: "skill", rarity: "starter", art: "🛡️",
    text: "Gain <b>5</b> Block.", block: 5, target: "self",
    upgrade: { text: "Gain <b>8</b> Block.", block: 8 } },
  moonDart: { name: "Moon Dart", cost: 0, type: "attack", rarity: "starter", art: "🌙",
    text: "Deal <b>3</b> damage. Draw <b>1</b> card.", damage: 3, draw: 1, target: "enemy",
    upgrade: { text: "Deal <b>5</b> damage. Draw <b>1</b> card.", damage: 5 } },

  // ----- common -----
  harpoon: { name: "Harpoon Toss", cost: 1, type: "attack", rarity: "common", art: "🎯",
    text: "Deal <b>8</b> damage.", damage: 8, target: "enemy",
    upgrade: { text: "Deal <b>12</b> damage.", damage: 12 } },
  kelpWrap: { name: "Kelp Wrap", cost: 1, type: "skill", rarity: "common", art: "🌿",
    text: "Gain <b>7</b> Block.", block: 7, target: "self",
    upgrade: { text: "Gain <b>11</b> Block.", block: 11 } },
  saltSting: { name: "Salt Sting", cost: 1, type: "attack", rarity: "common", art: "🧂",
    text: "Deal <b>4</b> damage. Apply <b>3</b> Brine.", damage: 4, poison: 3, target: "enemy",
    upgrade: { text: "Deal <b>6</b> damage. Apply <b>5</b> Brine.", damage: 6, poison: 5 } },
  undertow: { name: "Undertow", cost: 1, type: "attack", rarity: "common", art: "🌊",
    text: "Deal <b>5</b> damage. Apply <b>1</b> Weak.", damage: 5, weak: 1, target: "enemy",
    upgrade: { text: "Deal <b>8</b> damage. Apply <b>2</b> Weak.", damage: 8, weak: 2 } },
  lanternGlow: { name: "Lantern Glow", cost: 1, type: "skill", rarity: "common", art: "🏮",
    text: "Draw <b>2</b> cards.", draw: 2, target: "self",
    upgrade: { text: "Draw <b>3</b> cards.", draw: 3 } },
  shellWall: { name: "Shell Wall", cost: 2, type: "skill", rarity: "common", art: "🐚",
    text: "Gain <b>13</b> Block.", block: 13, target: "self",
    upgrade: { text: "Gain <b>18</b> Block.", block: 18 } },
  twinCurrents: { name: "Twin Currents", cost: 1, type: "attack", rarity: "common", art: "🌀",
    text: "Deal <b>4</b> damage <b>twice</b>.", damage: 4, hits: 2, target: "enemy",
    upgrade: { text: "Deal <b>6</b> damage <b>twice</b>.", damage: 6 } },
  exposedReef: { name: "Exposed Reef", cost: 1, type: "skill", rarity: "common", art: "🪸",
    text: "Apply <b>2</b> Vulnerable.", vulnerable: 2, target: "enemy",
    upgrade: { text: "Apply <b>3</b> Vulnerable.", vulnerable: 3 } },

  // ----- uncommon -----
  brineFlask: { name: "Brine Flask", cost: 1, type: "skill", rarity: "uncommon", art: "🧪",
    text: "Apply <b>6</b> Brine.", poison: 6, target: "enemy",
    upgrade: { text: "Apply <b>9</b> Brine.", poison: 9 } },
  riptide: { name: "Riptide", cost: 2, type: "attack", rarity: "uncommon", art: "🌪️",
    text: "Deal <b>7</b> damage to <b>ALL</b> enemies.", damage: 7, target: "all",
    upgrade: { text: "Deal <b>10</b> damage to <b>ALL</b> enemies.", damage: 10 } },
  risingSurge: { name: "Rising Surge", cost: 1, type: "power", rarity: "uncommon", art: "💪",
    text: "Gain <b>2</b> Surge (Strength).", strength: 2, target: "self",
    upgrade: { text: "Gain <b>3</b> Surge (Strength).", strength: 3 } },
  tidepool: { name: "Tidepool", cost: 1, type: "skill", rarity: "uncommon", art: "💧",
    text: "Gain <b>5</b> Block. Draw <b>1</b> card.", block: 5, draw: 1, target: "self",
    upgrade: { text: "Gain <b>8</b> Block. Draw <b>1</b> card.", block: 8 } },
  anchorDrop: { name: "Anchor Drop", cost: 2, type: "attack", rarity: "uncommon", art: "⚓",
    text: "Deal <b>16</b> damage. Apply <b>1</b> Weak.", damage: 16, weak: 1, target: "enemy",
    upgrade: { text: "Deal <b>22</b> damage. Apply <b>1</b> Weak.", damage: 22 } },
  moonlitFocus: { name: "Moonlit Focus", cost: 0, type: "skill", rarity: "uncommon", art: "🔭",
    text: "Gain <b>1</b> Energy. <i>Exhaust.</i>", energy: 1, exhaustSelf: true, target: "self",
    upgrade: { text: "Gain <b>2</b> Energy. <i>Exhaust.</i>", energy: 2 } },
  coralArmor: { name: "Coral Armor", cost: 1, type: "power", rarity: "uncommon", art: "🪸",
    text: "At end of turn, gain <b>3</b> Block.", endTurnBlock: 3, target: "self",
    upgrade: { text: "At end of turn, gain <b>5</b> Block.", endTurnBlock: 5 } },
  stormNeedles: { name: "Storm Needles", cost: 1, type: "attack", rarity: "uncommon", art: "⚡",
    text: "Deal <b>3</b> damage <b>3 times</b>.", damage: 3, hits: 3, target: "enemy",
    upgrade: { text: "Deal <b>4</b> damage <b>3 times</b>.", damage: 4 } },
  secondWind: { name: "Second Wind", cost: 1, type: "skill", rarity: "uncommon", art: "🍃",
    text: "Heal <b>4</b> HP. <i>Exhaust.</i>", heal: 4, exhaustSelf: true, target: "self",
    upgrade: { text: "Heal <b>7</b> HP. <i>Exhaust.</i>", heal: 7 } },

  // ----- rare -----
  leviathanCall: { name: "Leviathan Call", cost: 3, type: "attack", rarity: "rare", art: "🐋",
    text: "Deal <b>26</b> damage.", damage: 26, target: "enemy",
    upgrade: { text: "Deal <b>34</b> damage.", damage: 34 } },
  fullMoon: { name: "Full Moon", cost: 2, type: "power", rarity: "rare", art: "🌕",
    text: "Draw <b>1</b> extra card each turn.", extraDraw: 1, target: "self",
    upgrade: { cost: 1, text: "Draw <b>1</b> extra card each turn." } },
  brinyBloom: { name: "Briny Bloom", cost: 2, type: "skill", rarity: "rare", art: "🪷",
    text: "Apply <b>5</b> Brine to <b>ALL</b> enemies.", poison: 5, target: "all",
    upgrade: { text: "Apply <b>8</b> Brine to <b>ALL</b> enemies.", poison: 8 } },
  maelstrom: { name: "Maelstrom", cost: 2, type: "attack", rarity: "rare", art: "🌀",
    text: "Deal <b>10</b> damage to <b>ALL</b>. Apply <b>1</b> Vulnerable to ALL.",
    damage: 10, vulnerable: 1, target: "all",
    upgrade: { text: "Deal <b>14</b> damage to <b>ALL</b>. Apply <b>2</b> Vulnerable to ALL.",
      damage: 14, vulnerable: 2 } },
  lighthouseHeart: { name: "Lighthouse Heart", cost: 2, type: "power", rarity: "rare", art: "💛",
    text: "Gain <b>1</b> extra Energy each turn.", extraEnergy: 1, target: "self",
    upgrade: { cost: 1, text: "Gain <b>1</b> extra Energy each turn." } },
  glassEel: { name: "Glass Eel", cost: 1, type: "attack", rarity: "rare", art: "🐍",
    text: "Deal <b>7</b> damage. If Brined, deal <b>7</b> more.",
    damage: 7, bonusVsPoison: 7, target: "enemy",
    upgrade: { text: "Deal <b>10</b> damage. If Brined, deal <b>10</b> more.",
      damage: 10, bonusVsPoison: 10 } },
};

export const STARTER_DECK = [
  "brineSlash", "brineSlash", "brineSlash", "brineSlash",
  "driftwoodGuard", "driftwoodGuard", "driftwoodGuard", "driftwoodGuard",
  "moonDart", "moonDart",
];

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.upgraded || !base.upgrade) return { ...base, upgraded: false };
  return { ...base, ...base.upgrade, upgraded: true };
}

export function rewardPool(rng, ownedIds) {
  const byRarity = { common: [], uncommon: [], rare: [] };
  for (const [id, def] of Object.entries(CARDS)) {
    if (byRarity[def.rarity]) byRarity[def.rarity].push(id);
  }
  const choices = [];
  while (choices.length < 3) {
    const roll = rng.float();
    const rarity = roll < 0.12 ? "rare" : roll < 0.45 ? "uncommon" : "common";
    const id = rng.pick(byRarity[rarity]);
    if (!choices.includes(id)) choices.push(id);
  }
  return choices;
}

# deckbuilder1212-entry

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Iqbal17/deckbuilder1212-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Iqbal17/deckbuilder1212-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**TIDEBOUND — Deck of the Drowned Moon** is a complete roguelike deckbuilder: climb 8 flooded floors of a sunken lighthouse on a branching room map (battles, elites, rests, shops, mysteries, treasure), fighting sea creatures whose intents are shown in plain words before they act. Draft 1 of 3 cards after every victory, chain Brine poison, Surge strength, Vulnerable, Weak, Block engines, draw and Energy combos across 25 original cards, collect relics, upgrade at rest sites, and face the Lamp-Eater in the lamp room. It plays offline in desktop Chrome from static files — no network, no build step — with mouse or keyboard (1–9 play a card, E ends the turn, D views your deck), animated cards, floating damage numbers, and synthesized WebAudio sound.

Entered in the make.fun bounty "Make the best roguelike deckbuilder game": https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

## Run it

```sh
python3 -m http.server 8080 --directory game   # then open http://localhost:8080 in Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/ and writes out/dossier.json
```

Deterministic screenshot states (fixed seed, no clicks needed): append `?shot=battle`, `?shot=map`, `?shot=reward` or `?shot=boss` to the game URL. A fixed run seed works too: `?seed=anything`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=sjc4apwe&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>

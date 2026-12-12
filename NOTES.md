# Design notes — roguelike deckbuilder entry

## Candidate concepts considered

### 1. TIDEBOUND — Deck of the Drowned Moon (chosen)
You are the last keeper of a lighthouse that sank beneath a moonlit sea. Each run
you climb the flooded tower floor by floor, fighting the creatures that moved in,
with a deck of tide-and-moon cards: brine poison that ticks down, surge strength
that snowballs, moonlight that draws cards, and exhaust cards that burn bright
once. The map is the tower itself — rooms branch upward to an elite landing and
the boss waiting in the lamp room.

Why it won:
- Original names, art direction and vocabulary (brine, surge, moonlight, driftwood)
  that read instantly on a card without borrowing any commercial game's identity.
- Sea creatures give big, readable enemy silhouettes and intent icons that stay
  legible when a screenshot is shrunk to thumbnail size.
- The flooded-tower map explains itself: climb, branch, rest, shop, boss at the top.
- Synergies name themselves: poison builds, strength builds, draw/energy engines,
  and exhaust payoffs all fit the tide theme, so card text can stay short.

### 2. The Clockwork Garden
An automaton gardener pruning rogue hedges; cards plant seeds that grow stronger
each turn they stay in hand. Charming, but "grow in hand" is hard to show in a
still screenshot — the judge would see ordinary cards and miss the hook.

### 3. Ashen Post Office
A courier delivering letters through a haunted city; the deck is your mailbag and
routes are the map. Strong flavour, but enemy intents and card effects map awkwardly
onto letters, and the palette (grey ash, brown paper) risks muddy screenshots.

## Final design pillars
- Screenshot-first legibility: hand, energy orbs, enemy intents, deck/discard
  counts and the room map are all large, high-contrast, and labelled in words.
- Depth from combinations: poison (brine), strength (surge), vulnerable, weak,
  block engines, draw, energy gain, exhaust payoffs, powers, relics, upgrades.
- Every run differs: seeded map, branching rooms, 1-of-3 card rewards, events,
  a shop, rest-site upgrades, elites and a two-phase-feeling boss.
- Feel: cards lift on hover, fly when played, damage numbers float, enemies
  shake and flash, intents pulse, and WebAudio synth sounds need no files.

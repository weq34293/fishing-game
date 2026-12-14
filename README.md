# GLASSLAKE — steer the glow, hook the deep

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/weq34293/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/weq34293/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game in a glass cross-section lake. You see the whole
water column — sunlit shallows, kelp forest, twilight deep and the abyss —
and every fish that lives in it. Cast from the dock, then **swim your glowing
lure** through the bands to tempt the right species, strike on the bite, and
fight the run on line strain while it breaches at the surface. Sell the creel
at the dockside shop, upgrade rod / line / reel / lamp, fill the 12-species
journal, and beat each day's quota before the lake settles at night.

## How to play

- **Aim** with the mouse (or A/D). **Hold SPACE / mouse** to charge the cast,
  release to throw — a full charge lands dead on the aim ring.
- **Steer the lure** with the mouse or WASD/arrows. Fish notice the glow
  inside its radius; the right bait in the right depth band at the right hour
  draws a bite. Keys **1–4** switch bait, **R** reels in empty.
- **LURE COMBO HOOPS**: three gold rings hang in the water while the lure
  swims. Thread the glow through a ring to build the combo — the catch
  value multiplier climbs **×2 → ×3 → ×4** and fish commit to the glow
  faster with every ring. Each ring refills a 6-second combo clock; let
  it run out and the chain snaps back to ×1. Combo and storm bonuses
  stack toward the same ×4 ceiling.
- **Strike** the instant `BITE!` flashes — a fast strike is a perfect hookset
  and starts the fight with a calmer line.
- **Fight**: hold SPACE / mouse to reel, **release while the fish runs** or
  the strain bar fills and the line snaps. Lean with **A/D** against the run
  to bleed strain. Land it before it spools you into the deep.
- **B** opens the dockside shop & day log (sell the creel, buy bait, upgrade
  gear, sleep). **J** opens the lake journal. Unsold fish sell at half price
  at dawn, so sell before you sleep.
- The day runs dawn → noon → dusk → night; species feed in different hours
  and bands. Moon Carp and Old Glassback only rise at night, on star bait.
- **SONAR ECHO**: while the lure swims, press **E** (or click) to ping the
  lake. The pulse rings out through the glass water and wakes what the eye
  cannot see — sunken caches on the floor (a chest, a moon pearl, a glass
  relic) blaze gold for 14 seconds, and fish caught in the ring turn
  curious. Swim the glow onto a revealed cache to claim its coins toward
  the day quota. The ping recharges over 6 seconds.
- **STORM FRENZY**: a squall rolls over the lake a few times a day — rain,
  lightning, whitecaps, and fish leaping clear of the surface. While it
  rages, hunger overrides caution (bites come ~3× faster, any bait, any
  band) and **every fish landed is worth double** (stacking with combo toward the ×4 cap). When the banner drops,
  cast fast and fight hard before it passes.

## Layout

- `game/` — the static game (canvas + ES modules, no network, no assets;
  all art is drawn and all sound is WebAudio-synthesised).
  - `src/config.js` species / baits / upgrades / depth bands
  - `src/world.js` state, ecology, interest & bite model, economy
  - `src/fish.js` parametric fish painter (12 species, pattern layers)
  - `src/render.js` sky, glass lake, dock, angler, line and lure
  - `src/hud.js` HUD chips, fight bars, shop, journal, catch card
  - `src/main.js` game loop and state machine
  - `src/audio.js`, `src/input.js`, `src/rng.js`, `src/shots.js`
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`.
- `serve.ts` — `node serve.ts` serves the game at http://localhost:8080.
- `screenshots/` — four real renders (`?shot=cover|hoops|catch|finale`
  stages the same states a player reaches: the legendary breach, threading
  combo hoops at noon, an EPIC catch card, and the dawn quota celebration).

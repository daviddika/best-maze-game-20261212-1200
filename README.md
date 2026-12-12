# Lanterndeep: The Ninefold Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/daviddika/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/daviddika/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A lantern-bearer descends nine procedurally generated maze realms beneath the
world — the Ember Halls, the Drowned Archive, the Verdant Labyrinth, and six
darker places below — to open the Ninth Gate. Every realm is generated from a
seed with its own algorithm (recursive backtracker, Prim, Kruskal, Wilson),
braided loops, carved rooms, locked doors with keys placed on the solution
path, traps, collectibles, and patrolling guardians with line-of-sight chase
AI. Your minimap fills in as you explore; your lantern oil drains as you
linger. Reach the marked exit portal — and on realm IX, gather three gate
sigils before the gate will open.

## Modes

- **Campaign** — all nine realms, a 1-of-3 relic draft (42 relics) and an
  ember shop (30 upgrades) between each, ending at the three-sigil boss gate.
- **Time Trial** — one large realm against a three-minute clock.
- **Daily Seed** — three realms generated from today's date; same for everyone.
- **Endless Descent** — realms keep coming, larger and darker. Depth is score.

Three difficulties (Kindled, Lantern-Bearer, Emberless) tune health, guardian
speed, oil, and score. Best results per mode are kept in localStorage.

## Systems

- Smooth cell-to-cell gliding with wall collision, sprint, and dash
- Timer (mm:ss.t) and move counter, scored against per-realm par
- Fog of war with a flickering lantern radius; oil drains and refills
- Keys and locked doors, spike grates, slow mire, teleport rifts, alarm
  bells, snuff vents
- Embers, hearts, hourglasses, map shards, oil flasks, gate sigils
- 11 guardian kinds that patrol, ambush, stalk, and chase what they can see
- Results screen with S/A/B/C/D grade and a four-part score breakdown
- All art drawn in code on a 1280×720 canvas; all sound synthesized with
  WebAudio (steps, bells, portals, fanfares, ambient drone). No assets, no
  network requests.

## Controls

- **Arrow keys / WASD** — move (hold to keep gliding)
- **Shift** — sprint (burns oil faster)
- **Space** — dash
- **1–4** — draft / shop / mode choices
- **Enter** — confirm
- **P / Esc** — pause · **H** — help · **M** — mute
- Mouse clicks work on every menu, card, and button.

## Running

Open `game/index.html` via any static server, or run `node serve.ts` and
visit the printed address. Add `?seed=7` for a reproducible descent, or
`?shot=play&seed=7` (also `fog`, `draft`, `results`) for staged scenes.

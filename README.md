# bellsnap-arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/chap7labs/bellsnap-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/chap7labs/bellsnap-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**BELLSNAP** — *Tether-Bell Risk-Chain Arena* is an original zero-network HTML5 Canvas arcade game built for desktop keyboard and mouse play. Swing a physics-tethered heavy bronze bell on a 148px orbit around your striker, snap-reel it back across enemies to cleave threats and spawn risk shards, and graze close to telegraphed hazards to build up to an `x8 OVERDRIVE` multiplier.

### Controls

- **Move / Orbit Bell:** `WASD` or `Arrow Keys`
- **Snap-Reel Cleave:** `Space` or `Left Mouse Button` (`LMB`)
- **Graze Dash:** `Shift` or `Right Mouse Button` (`RMB`)
- **Instant Restart:** `R`
- **Pause / Resume:** `P` or `Esc`
- **Mute Audio:** `M`

### Biomes & Archetypes

- **2 Contrasting Biomes:**
  - **Ivory Kiln** (`IVORY FOUNDRY` — warm parchment stage with bold ink outlines and crisp `#F02835` threat telegraphs for standard waves)
  - **Furnace Core** (`CLOCKWORK FURNACE` — deep obsidian-navy arena with glowing amber trim and laser spoke sweeps on every 5th boss wave)
- **5 Enemy & Boss Archetypes:**
  - **Skitter Pin** — nimble flankers that rush the striker
  - **Volt Lancer** — telegraphed rail snipers firing high-speed bolts
  - **Shard Mortar** — artillery units lobbing expanding danger zones
  - **Mirror Ward** — directional-shield bruisers that must be flanked or snap-cleaved
  - **Clockwork Kiln** (Wave 5/10/15 Boss) — multi-plate rotating forge core with 4-spoke laser sweeps and Phase 2 Furnace Overclock

### Modular Architecture

- `game/index.html` & `game/styles.css` — static zero-dependency 1280x720 cabinet viewport
- `game/src/config.js`, `rng.js`, `state.js` — arena geometry, dual-biome palettes, combat tuning, seeded RNG, and cabinet high-score state
- `game/src/input.js`, `player.js`, `tetherBell.js` — 100ms action-buffered input, graze dash, and spring-damped tether-bell snap physics
- `game/src/enemies.js`, `bossKiln.js`, `scoring.js`, `deathDiagnostics.js` — wave formations, boss AI, `x1`–`x8` risk-chain scoring, and killer spotlight debrief
- `game/src/renderArena.js`, `renderEntities.js`, `renderHud.js`, `renderScreens.js`, `vfx.js`, `audio.js`, `showcase.js`, `main.js` — layered comic-ink vector renderer, WebAudio synth SFX, showcase capture hooks, and fixed-timestep 60 Hz loop
- `main.ts` & `vendor/makefun-game.ts` — deterministic `/output/dossier.json` packager
- `serve.ts` — local static HTTP server on `127.0.0.1:8080`

## Run it

```sh
node serve.ts
```

To build the deterministic submission dossier locally:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

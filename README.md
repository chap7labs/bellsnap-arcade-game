# bellsnap-arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/chap7labs/bellsnap-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/chap7labs/bellsnap-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**BELLSNAP** — *Tether-Bell Risk-Chain Arena* is an original zero-network HTML5 Canvas arcade game built for desktop keyboard and mouse play. Swing a physics-tethered bronze bell on a 148px orbit, snap-reel it back across enemies to cleave threats and spawn risk shards, draft wave-clear Foundry Mods, unlock real-time feats, and graze telegraphed hazards up to an `x8 OVERDRIVE` multiplier.

### Highlights & Systems

- **Tether-Bell Snap-Reel Combat:** Whip a heavy tethered bell around your striker (`148px` orbit), cleave through lines of foes on recall (`Space` / `LMB`), and score double-value point-blank snaps.
- **Graze `x8` Overdrive:** Skim close to telegraphed laser rails, mortar blooms, and projectiles—or burst through danger with `Graze Dash` (`Shift` / `RMB`)—to climb from `x1` to `x8 OVERDRIVE` and refund dash cooldown.
- **6 Foes & 3 Named Bosses:** Battle **Skitter Pin**, **Volt Lancer**, **Shard Mortar**, and **Mirror Ward** across **Ivory Court** waves, then face escalating **Clockwork Furnace** bosses every 5th wave: **Brass Pendulum** (W5), **Clockwork Kiln** (W10), and **Grand Carillon** (W15).
- **3 Arcade Modes:** Switch on the title screen between **[1] Arcade**, **[2] Boss Rush** (starts at Wave 5), and **[3] Daily Seed** (deterministic seed).
- **9 Foundry Mods:** Pick 1 of 3 wave-clear blessings (`1` / `2` / `3` or click) including `Echo Clapper`, `Volt Tether`, `Resonant Dash`, `Heavy Bronze`, `Fever Chime`, `Spark Ward`, `Gold Magnet`, `Quick Reel`, and `Bell Overclock`.
- **12 Real-Time Feats:** Earn bonus score and toast banners for mid-run milestones (`Triple Clang`, `Razor Graze x8`, `Point-Blank Ace`, `Overdrive Surge`, `No-Hit Wave`, `Kiln Breaker`, `Pendulum Parry`, `Speed Clear`, `Shard Hoarder`, `Flank Master`, `Lancer Matador`, `Carillon Crown`).
- **Actionable Death Diagnostics & Instant Retry:** Ranked Game Over debrief (`S`/`A`/`B`/`C`) with score breakdown, wave sparkline, feat medals, fatal-hit arena spotlight, timing delta, actionable fix tip, and instant `[R]` retry.

### Controls

- **Move / Orbit Bell:** `WASD` or `Arrow Keys`
- **Snap-Reel Cleave / Start:** `Space` or `Left Mouse Button` (`LMB`)
- **Graze Dash:** `Shift` or `Right Mouse Button` (`RMB`)
- **Mode & Foundry Mod Selection:** `1` / `2` / `3` (or click card/button)
- **Instant Restart:** `R`
- **Pause / Resume:** `P` or `Esc`
- **Mute Audio:** `M`

### Modular Architecture (20 Static ES Modules under `game/src/`)

- `game/index.html` & `game/styles.css` — static zero-dependency 1280x720 cabinet viewport
- `game/src/config.js`, `rng.js`, `state.js`, `modes.js` — arena geometry, dual-biome palettes, combat tuning, seeded RNG, Arcade/Boss Rush/Daily Seed modes, and cabinet high-score state
- `game/src/input.js`, `player.js`, `tetherBell.js` — 100ms action-buffered input, graze dash, and spring-damped tether-bell snap physics
- `game/src/enemies.js`, `bossKiln.js`, `scoring.js`, `foundryMods.js`, `feats.js`, `deathDiagnostics.js` — 4 enemy archetypes, 3 named multi-phase bosses, `x1`–`x8` risk-chain scoring, 9 Foundry Mods, 12 real-time feats, and fatal-hit diagnostic debrief
- `game/src/renderArena.js`, `renderEntities.js`, `renderHud.js`, `renderScreens.js`, `vfx.js`, `audio.js`, `main.js` — layered comic-ink Risograph Canvas2D renderer, WebAudio synth SFX, and fixed-timestep 60 Hz loop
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

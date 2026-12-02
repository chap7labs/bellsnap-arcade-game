# bellsnap-arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/chap7labs/bellsnap-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/chap7labs/bellsnap-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**BELLSNAP** — *Tether-Bell Risk-Pot Arena* is an original zero-network HTML5 Canvas arcade game built for desktop keyboard and mouse play. Swing a physics-tethered bronze bell on a `148px` orbit, snap-reel through concentric acoustic rings (`x1` / `x2` / `x4` / `x8`) to swell an unbanked risk pot, ring any of the **4 interactive Brass Corner Bells** to bank your multiplied pot before taking a hit spills `60%` of it, draft **12 Costed Foundry Tempers** (power + explicit risk cost), unlock **24 Feats**, and graze telegraphed hazards up to an `x16 OVERDRIVE` multiplier.

### Highlights & Systems

- **Bank-or-Burn Risk-Pot Loop & Concentric Acoustic Rings (`x1` / `x2` / `x4` / `x8`):** Cleaving enemies closer to the arena heart multiplies unbanked pot gain (`x1` outer courtyard up to `x8` inner heart) and escalates carry multiplier (`x1.0` to `x2.5+`). Ring any of the **4 Brass Corner Bells** with a dash or snap-bell strike to cash in `heldPot * carryMult`; taking damage spills `60%` of your unbanked pot.
- **Tether-Bell Snap-Reel Combat & Graze `x16` Overdrive:** Whip the tethered bronze bell around your striker (`148px` orbit), snap-reel (`Space` / `LMB`) to cleave corridors and score double-value point-blank hits, and skim telegraphed laser rails, mortar blooms, and projectiles with `Graze Dash` (`Shift` / `RMB`) to climb from `x1` to `x16 OVERDRIVE` while refunding dash cooldown.
- **60 Waves Across 6 Courts & 3 Multi-Phase Bosses:** Fight **Skitter Pin**, **Volt Lancer**, **Shard Mortar**, and **Mirror Ward** across **60 Waves** cycling through 6 distinct courts (**Ivory Court**, **Verdigris Sanctum**, **Copper Belfry**, **Cobalt Nave**, **Solar Carillon**, and **Furnace Core**), facing multi-phase bosses every 5th wave: **Brass Pendulum**, **Clockwork Kiln**, and **Grand Carillon**.
- **4 Arcade Modes:** Switch on the title screen via `1` / `2` / `3` / `4` (or click) between **[1] Arcade**, **[2] Boss Rush** (starts at Wave 5), **[3] Daily Seed** (deterministic seed), and **[4] Sudden Death** (`1` max HP, `1.5x` pot multiplier).
- **12 Costed Foundry Tempers:** Pick 1 of 3 wave-clear tempers (`1` / `2` / `3` or click) balancing power against risk cost: `Razor Clapper`, `Glass Bell`, `Volt Coil`, `Echo Clapper`, `Resonant Dash`, `Heavy Bronze`, `Fever Chime`, `Spark Ward`, `Gold Magnet`, `Quick Reel`, `Bell Overclock`, and `Furnace Pact`.
- **24 Real-Time Feats & Actionable Death Diagnostics:** Unlock 24 mid-run feats with live toast banners, then review a ranked Game Over debrief (`S`/`A`/`B`/`C`) with banked-pot breakdown, wave sparkline, feat medal grid, fatal-hit arena spotlight, timing delta, pot-spilled readout, actionable fix tip, and instant `[R]` retry.

### Controls

- **Move / Orbit Bell:** `WASD` or `Arrow Keys`
- **Snap-Reel Cleave / Start:** `Space` or `Left Mouse Button` (`LMB`)
- **Graze Dash:** `Shift` or `Right Mouse Button` (`RMB`)
- **Mode Selection (Title):** `1` / `2` / `3` / `4` (or click mode button)
- **Foundry Temper Selection:** `1` / `2` / `3` (or click temper card)
- **Instant Restart:** `R`
- **Pause / Resume:** `P` or `Esc`
- **Mute Audio:** `M`

### Modular Architecture (20 Static ES Modules under `game/src/`)

- `game/index.html` & `game/styles.css` — static zero-dependency 1280x720 cabinet viewport
- `game/src/config.js`, `rng.js`, `state.js`, `modes.js` — arena geometry, 6-court palettes, acoustic ring zones, corner bell anchors, combat tuning, seeded RNG, 4 arcade modes, and cabinet high-score state
- `game/src/input.js`, `player.js`, `tetherBell.js` — 100ms action-buffered input, graze dash, corner-bell strike detection, and spring-damped tether-bell snap physics
- `game/src/enemies.js`, `bossKiln.js`, `scoring.js`, `foundryMods.js`, `feats.js`, `deathDiagnostics.js` — 4 enemy archetypes, 3 multi-phase bosses across 60 waves, Bank-or-Burn risk-pot & `x1`–`x16` Overdrive scoring, 12 Costed Foundry Tempers, 24 real-time feats, and fatal-hit diagnostic debrief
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

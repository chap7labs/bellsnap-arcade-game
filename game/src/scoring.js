// Acoustic-ring push-your-luck pot, Corner Bell banking, Near-Miss Graze, and Overdrive decay.
import { ARENA_CONFIG, BIOME_PALETTES, COMBAT_TUNING, RISK_SCORE_TABLE, clampToBounds, getRingZoneAt } from './config.js';
import { checkAndUnlockFeats } from './feats.js';
import { getModBonus } from './foundryMods.js';
import { ARCADE_MODES } from './modes.js';
import { emitComicCallout, emitImpactBurst, emitShockwaveRing } from './vfx.js';

export function awardRiskChainHit(state, hitKind, x, y, callbacks = {}) {
  const basePoints = RISK_SCORE_TABLE[hitKind] ?? RISK_SCORE_TABLE.outerHit;
  const ring = getRingZoneAt(x, y);
  if (ring.mult >= 8) state.heartHits = (state.heartHits || 0) + 1;

  const modePot = ARCADE_MODES[state.mode]?.potMult || 1;
  const points = Math.round(
    basePoints * ring.mult * state.chain * (1 + Math.max(-0.3, getModBonus(state, 'potMult'))) * modePot
  );
  state.heldPot = (state.heldPot || 0) + points;
  state.carryMult = Math.min(2.5 + getModBonus(state, 'maxCarry'), +((state.carryMult || 1) + 0.15).toFixed(2));
  addScore(state, 'snapChains', Math.round(points * 0.25));
  state.chainTimer = getChainDuration(state);

  if (hitKind === 'pointBlankSnap' || hitKind === 'snapReel') {
    state.lastMathNote = {
      text: `${basePoints} x RING x${ring.mult} x CHAIN ${state.chain} = +${formatPoints(points)} -> POT`,
      x,
      y: y + 6,
      timer: 2.0,
    };
  }

  if (hitKind === 'pointBlankSnap') {
    state.pointBlankCount = (state.pointBlankCount || 0) + 1;
    spawnRiskShards(state, x, y, state.rng.int(2, 3));
    emitComicCallout(state, x, y - 26, `POINT-BLANK ${ring.label} x${state.chain} +${formatPoints(points)}`, '#FFB703');
  } else {
    const label = hitKind === 'snapReel' ? `SNAP ${ring.label}` : 'CLANG!';
    emitComicCallout(state, x, y - 20, `${label} +${formatPoints(points)}`, hitKind === 'snapReel' ? '#FFB703' : '#F5EEE0');
  }

  checkAndUnlockFeats(state);
  if (callbacks.onBellHit) callbacks.onBellHit(state, hitKind, points);
  return points;
}

export function bankCornerBellPot(state, cornerBell, callbacks = {}) {
  if (!state || !cornerBell || (state.heldPot || 0) <= 0 || cornerBell.cooldown > 0) return 0;
  const mult = state.carryMult || 1;
  const banked = Math.round(state.heldPot * mult);
  addScore(state, 'bankedPots', banked);
  state.heldPot = 0;
  state.carryMult = 1.0;
  state.bankCount = (state.bankCount || 0) + 1;
  cornerBell.flashTimer = 0.7;
  cornerBell.cooldown = 0.6;

  emitShockwaveRing(state, cornerBell.x, cornerBell.y, 110, '#FFB703');
  emitImpactBurst(state, cornerBell.x, cornerBell.y, '#FFB703', 18);
  emitComicCallout(state, cornerBell.x, cornerBell.y - 26, `BELL BANK x${mult.toFixed(2)}  +${formatPoints(banked)}`, '#FFB703');
  checkAndUnlockFeats(state);
  if (callbacks.onPotBanked) callbacks.onPotBanked(state, banked);
  return banked;
}

export function spillUnbankedPot(state) {
  if (!state || (state.heldPot || 0) <= 0) return 0;
  const spilled = Math.round(state.heldPot * 0.6);
  state.heldPot = Math.max(0, state.heldPot - spilled);
  state.potSpilledLast = spilled;
  state.carryMult = 1.0;
  emitComicCallout(state, state.player.x, state.player.y - 46, `POT SPILLED  -${formatPoints(spilled)}`, '#F02835');
  return spilled;
}

export function awardNearMissGraze(state, source, x, y, callbacks = {}) {
  if (!source || (source.grazeCooldown ?? 0) > 0 || state.phase !== 'playing') return 0;

  source.grazeCooldown = COMBAT_TUNING.grazeCooldownPerSource;
  const wasOverdrive = state.chain >= COMBAT_TUNING.chainMax;

  state.grazeCount += 1;
  if (source.type === 'lancer' || source.ownerName === 'VOLT LANCER') {
    state.lancerGrazes = (state.lancerGrazes || 0) + 1;
  }
  state.chain = Math.min(COMBAT_TUNING.chainMax, state.chain + 1);
  state.maxChain = Math.max(state.maxChain, state.chain);
  state.chainTimer = getChainDuration(state);
  state.player.dashCooldown = Math.max(0, state.player.dashCooldown - COMBAT_TUNING.grazeDashRefund);

  const grazeMult = 1 + Math.max(0, getModBonus(state, 'grazePotMult'));
  const points = Math.round(RISK_SCORE_TABLE.nearMissGraze * state.chain * grazeMult);
  if (grazeMult > 1) state.heldPot = (state.heldPot || 0) + points;
  addScore(state, 'graze', points);

  const grazeColor = BIOME_PALETTES[state.biome]?.dark ? '#5CE1FF' : '#1D6BFF';
  emitImpactBurst(state, x, y, grazeColor, 6);
  if (!wasOverdrive && state.chain >= COMBAT_TUNING.chainMax) {
    state.comboBannerTimer = 1.6;
    emitShockwaveRing(state, state.player.x, state.player.y, 96, '#FFB703');
    emitComicCallout(state, state.player.x, state.player.y - 34, `OVERDRIVE  x${COMBAT_TUNING.chainMax}`, '#FFB703');
  } else {
    emitComicCallout(state, x, y - 20, `GRAZE  +${formatPoints(points)}`, grazeColor);
  }

  checkAndUnlockFeats(state);
  if (callbacks.onGraze) callbacks.onGraze(state, points);
  return points;
}

export function stepRiskShards(state, dt, callbacks = {}) {
  const { player, shards } = state;
  const magnetRadius = COMBAT_TUNING.shardMagnetRadius + getModBonus(state, 'shardMagnetRadius');
  const chainDuration = getChainDuration(state);

  for (let i = shards.length - 1; i >= 0; i -= 1) {
    const shard = shards[i];
    shard.life -= dt;
    if (shard.life <= 0) {
      shards.splice(i, 1);
      continue;
    }

    const dx = player.x - shard.x;
    const dy = player.y - shard.y;
    const dist = Math.hypot(dx, dy) || 0.001;

    if (dist <= magnetRadius) {
      const pull = (1 - dist / magnetRadius) * 680;
      shard.vx += (dx / dist) * pull * dt;
      shard.vy += (dy / dist) * pull * dt;
    }

    shard.vx *= Math.pow(0.9, dt * 60);
    shard.vy *= Math.pow(0.9, dt * 60);
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    clampToBounds(shard);

    if (dist <= player.radius + shard.radius + 10) {
      const points = Math.round(
        RISK_SCORE_TABLE.riskShard * state.chain * Math.max(0.5, 1 + getModBonus(state, 'shardMult'))
      );
      addScore(state, 'snapChains', points);
      state.shardCount = (state.shardCount || 0) + 1;
      state.chainTimer = chainDuration;
      emitImpactBurst(state, shard.x, shard.y, '#FFB703', 5);
      emitComicCallout(state, shard.x, shard.y - 16, `+${formatPoints(points)}`, '#FFB703');
      checkAndUnlockFeats(state);
      if (callbacks.onShardPickup) callbacks.onShardPickup(state, points);
      shards.splice(i, 1);
    }
  }
}

function addScore(state, key, points) {
  state.score += points;
  state.highScore = Math.max(state.highScore, state.score);
  if (state.scoreBreakdown && key) {
    state.scoreBreakdown[key] = (state.scoreBreakdown[key] || 0) + points;
  }
}

export function decayOverdriveChain(state, dt) {
  if (state.chain <= 1) {
    state.chainTimer = 0;
    return;
  }
  state.chainTimer -= dt;
  if (state.chainTimer <= 0) {
    state.chain = Math.max(1, state.chain - 1);
    state.chainTimer = state.chain > 1 ? getChainDuration(state) * 0.65 : 0;
  }
}

function getChainDuration(state) {
  return COMBAT_TUNING.chainDecayDuration + getModBonus(state, 'chainDecayDuration');
}

function spawnRiskShards(state, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng.angle();
    const speed = state.rng.range(120, 240);
    state.shards.push({
      id: state.nextEntityId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 8,
      life: COMBAT_TUNING.shardLifetime,
      maxLife: COMBAT_TUNING.shardLifetime,
    });
  }
}

function formatPoints(value) {
  return Math.floor(value).toLocaleString('en-US');
}

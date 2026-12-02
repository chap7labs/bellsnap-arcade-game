// Risk-reward chain scoring, Point-Blank Gold Risk Shards, Near-Miss Graze, and Overdrive decay.
import { ARENA_CONFIG, COMBAT_TUNING, RISK_SCORE_TABLE } from './config.js';
import { checkAndUnlockFeats } from './feats.js';
import { getModBonus } from './foundryMods.js';
import { emitComicCallout, emitImpactBurst, emitShockwaveRing } from './vfx.js';

export function awardRiskChainHit(state, hitKind, x, y, callbacks = {}) {
  const basePoints = RISK_SCORE_TABLE[hitKind] ?? RISK_SCORE_TABLE.outerHit;
  const points = basePoints * state.chain;

  state.score += points;
  state.highScore = Math.max(state.highScore, state.score);
  if (state.scoreBreakdown) state.scoreBreakdown.snapChains += points;
  state.chainTimer = getChainDuration(state);

  if (hitKind === 'pointBlankSnap') {
    state.pointBlankCount = (state.pointBlankCount || 0) + 1;
    spawnRiskShards(state, x, y, state.rng.int(2, 3));
    emitComicCallout(
      state,
      x,
      y - 26,
      `POINT-BLANK SNAP  x${state.chain}  +${formatPoints(points)}`,
      '#FFB703'
    );
  } else if (hitKind === 'snapReel') {
    emitComicCallout(state, x, y - 22, `SNAP CLEAVE  +${formatPoints(points)}`, '#FFB703');
  } else {
    emitComicCallout(state, x, y - 18, `CLANG! +${formatPoints(points)}`, '#F5EEE0');
  }

  checkAndUnlockFeats(state);
  if (callbacks.onBellHit) {
    callbacks.onBellHit(state, hitKind, points);
  }
  return points;
}

export function awardNearMissGraze(state, source, x, y, callbacks = {}) {
  if (!source || (source.grazeCooldown ?? 0) > 0 || state.phase !== 'playing') {
    return 0;
  }

  source.grazeCooldown = COMBAT_TUNING.grazeCooldownPerSource;
  const wasOverdrive = state.chain >= COMBAT_TUNING.chainMax;

  state.grazeCount += 1;
  if (source.type === 'lancer' || source.ownerName === 'VOLT LANCER') {
    state.lancerGrazes = (state.lancerGrazes || 0) + 1;
  }
  state.chain = Math.min(COMBAT_TUNING.chainMax, state.chain + 1);
  state.maxChain = Math.max(state.maxChain, state.chain);
  state.chainTimer = getChainDuration(state);
  state.player.dashCooldown = Math.max(
    0,
    state.player.dashCooldown - COMBAT_TUNING.grazeDashRefund
  );

  const points = RISK_SCORE_TABLE.nearMissGraze * state.chain;
  state.score += points;
  state.highScore = Math.max(state.highScore, state.score);
  if (state.scoreBreakdown) state.scoreBreakdown.graze += points;

  const grazeColor = state.biome === 'furnace' ? '#5CE1FF' : '#1D6BFF';
  emitImpactBurst(state, x, y, grazeColor, 6);
  if (!wasOverdrive && state.chain >= COMBAT_TUNING.chainMax) {
    state.comboBannerTimer = 1.6;
    emitShockwaveRing(state, state.player.x, state.player.y, 96, '#FFB703');
    emitComicCallout(state, state.player.x, state.player.y - 34, 'OVERDRIVE  x8', '#FFB703');
  } else {
    emitComicCallout(state, x, y - 20, `GRAZE  +${formatPoints(points)}`, grazeColor);
  }

  checkAndUnlockFeats(state);
  if (callbacks.onGraze) {
    callbacks.onGraze(state, points);
  }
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
    shard.x = clamp(
      shard.x + shard.vx * dt,
      ARENA_CONFIG.bounds.left + shard.radius,
      ARENA_CONFIG.bounds.right - shard.radius
    );
    shard.y = clamp(
      shard.y + shard.vy * dt,
      ARENA_CONFIG.bounds.top + shard.radius,
      ARENA_CONFIG.bounds.bottom - shard.radius
    );

    if (dist <= player.radius + shard.radius + 10) {
      const points = RISK_SCORE_TABLE.riskShard * state.chain;
      state.score += points;
      state.highScore = Math.max(state.highScore, state.score);
      if (state.scoreBreakdown) {
        state.scoreBreakdown.snapChains += points;
      }
      state.shardCount = (state.shardCount || 0) + 1;
      state.chainTimer = chainDuration;
      emitImpactBurst(state, shard.x, shard.y, '#FFB703', 5);
      emitComicCallout(state, shard.x, shard.y - 16, `+${formatPoints(points)}`, '#FFB703');
      checkAndUnlockFeats(state);
      if (callbacks.onShardPickup) {
        callbacks.onShardPickup(state, points);
      }
      shards.splice(i, 1);
    }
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

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

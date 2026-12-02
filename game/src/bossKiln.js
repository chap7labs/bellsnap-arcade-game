// Wave 5/10/15 Multi-Boss Roster: Brass Pendulum, Clockwork Kiln, and Grand Carillon.
import { ARENA_CONFIG, COMBAT_TUNING, RISK_SCORE_TABLE, clamp, getCourtForWave, pointToSegmentDist } from './config.js';
import { unlockFeatById } from './feats.js';
import { getModBonus } from './foundryMods.js';
import { applyPlayerDamage } from './player.js';
import { awardNearMissGraze, awardRiskChainHit } from './scoring.js';
import { emitComicCallout, emitImpactBurst, emitShockwaveRing } from './vfx.js';

export const BOSS_ROSTER = [
  { tier: 1, bossKind: 'pendulum', name: 'BRASS PENDULUM', spokeCount: 2, baseHp: 22 },
  { tier: 2, bossKind: 'kiln', name: 'CLOCKWORK KILN', spokeCount: 4, baseHp: 34 },
  { tier: 3, bossKind: 'carillon', name: 'GRAND CARILLON', spokeCount: 6, baseHp: 46 },
];

export function spawnClockworkKiln(state, waveNumber = 5) {
  const rawTier = Math.max(1, Math.floor(waveNumber / 5));
  const tier = Math.min(BOSS_ROSTER.length, rawTier);
  const spec = BOSS_ROSTER[tier - 1];
  const maxHp = spec.baseHp + Math.max(0, rawTier - 3) * 10;
  const centerX = (ARENA_CONFIG.bounds.left + ARENA_CONFIG.bounds.right) * 0.5;
  const centerY = (ARENA_CONFIG.bounds.top + ARENA_CONFIG.bounds.bottom) * 0.5;

  state.boss = {
    id: state.nextEntityId++,
    bossKind: spec.bossKind,
    name: spec.name,
    tier,
    x: centerX,
    y: centerY - 60,
    vx: 0,
    vy: 0,
    coreRadius: 34,
    plateRadius: 56,
    hp: maxHp,
    maxHp,
    phase: 1,
    plateAngle: 0,
    laserAngle: 0,
    laserState: 'telegraph',
    laserTimer: 1.25,
    spokeCount: spec.spokeCount,
    spokeLength: 680,
    mortarTimer: 2.3,
    escortTimer: 6.5,
    hitFlashTimer: 0,
    grazeCooldown: 0,
    driftClock: 0,
  };

  emitShockwaveRing(state, state.boss.x, state.boss.y, 140, '#FFB703');
  emitComicCallout(state, state.boss.x, state.boss.y - 54, `${spec.name} AWAKENS!`, '#FFB703');
  return state.boss;
}

export function stepKilnBossPhase(state, dt, callbacks = {}) {
  const boss = state.boss;
  if (!boss) return;

  boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  boss.grazeCooldown = Math.max(0, boss.grazeCooldown - dt);
  boss.driftClock += dt;

  if (boss.phase === 1 && boss.hp < boss.maxHp * 0.55) {
    boss.phase = 2;
    emitShockwaveRing(state, boss.x, boss.y, 160, '#F02835');
    emitComicCallout(state, boss.x, boss.y - 56, 'PHASE 2: FURNACE OVERCLOCK!', '#F02835');
  } else if (
    boss.phase === 2 &&
    (boss.bossKind === 'kiln' || boss.bossKind === 'carillon') &&
    boss.hp < boss.maxHp * 0.3
  ) {
    boss.phase = 3;
    emitShockwaveRing(state, boss.x, boss.y, 190, '#FFB703');
    emitComicCallout(state, boss.x, boss.y - 56, 'PHASE 3: CARILLON MELTDOWN!', '#FFB703');
  }

  const p2 = boss.phase >= 2;
  const p3 = boss.phase === 3;
  const centerX = (ARENA_CONFIG.bounds.left + ARENA_CONFIG.bounds.right) * 0.5;
  const centerY = (ARENA_CONFIG.bounds.top + ARENA_CONFIG.bounds.bottom) * 0.5;
  const orbitAmpX = p3 ? 185 : p2 ? 150 : 90;
  const orbitAmpY = p3 ? 105 : p2 ? 85 : 55;
  const targetX = centerX + Math.cos(boss.driftClock * 0.72) * orbitAmpX;
  const targetY = centerY + Math.sin(boss.driftClock * 0.94) * orbitAmpY;

  boss.vx = (targetX - boss.x) * 2.2;
  boss.vy = (targetY - boss.y) * 2.2;
  boss.x += boss.vx * dt;
  boss.y += boss.vy * dt;

  const rotSpeed = p3 ? 1.85 : p2 ? 1.45 : 0.92;
  boss.plateAngle += rotSpeed * dt;

  boss.laserTimer -= dt;
  if (boss.laserState === 'telegraph') {
    boss.laserAngle += (p3 ? 0.44 : p2 ? 0.34 : 0.2) * dt;
    if (boss.laserTimer <= 0) {
      boss.laserState = 'active';
      boss.laserTimer = p3 ? 1.75 : p2 ? 1.55 : 1.3;
    }
  } else if (boss.laserState === 'active') {
    boss.laserAngle += (p3 ? 0.74 : p2 ? 0.58 : 0.36) * dt;
    resolveKilnLaserContacts(state, boss, callbacks);
    if (boss.laserTimer <= 0) {
      boss.laserState = 'cooldown';
      boss.laserTimer = p3 ? 0.65 : p2 ? 0.85 : 1.15;
    }
  } else if (boss.laserTimer <= 0) {
    boss.laserState = 'telegraph';
    boss.laserTimer = p3 ? 0.72 : p2 ? 0.9 : 1.15;
  }

  // Phase 2/3 Split-Mortar salvos & Volt Lancer escorts.
  if (p2) {
    boss.mortarTimer -= dt;
    if (boss.mortarTimer <= 0 && state.mortars.length < (p3 ? 7 : 6)) {
      for (let m = 0; m < (p3 ? 3 : 2); m += 1) {
        const offsetAngle = state.rng.angle();
        const offsetDist = m === 0 ? 32 : 120;
        const mortar = {
          id: state.nextEntityId++,
          x: state.player.x + Math.cos(offsetAngle) * offsetDist,
          y: state.player.y + Math.sin(offsetAngle) * offsetDist,
          radius: 58,
          elapsed: 0,
          fuse: p3 ? 0.9 : 1.0,
          rotOffset: m * (Math.PI / 4),
          grazeCooldown: 0,
          ownerName: boss.name,
        };
        mortar.x = clamp(mortar.x, ARENA_CONFIG.bounds.left + 64, ARENA_CONFIG.bounds.right - 64);
        mortar.y = clamp(mortar.y, ARENA_CONFIG.bounds.top + 64, ARENA_CONFIG.bounds.bottom - 64);
        state.mortars.push(mortar);
      }
      boss.mortarTimer = p3 ? 2.2 : 2.85;
    }

    boss.escortTimer -= dt;
    if (boss.escortTimer <= 0 && state.enemies.length < 3 && callbacks.spawnEscort) {
      callbacks.spawnEscort(state, 'lancer');
      boss.escortTimer = p3 ? 5.8 : 7.5;
    }
  }

  const bodyDist = Math.hypot(state.player.x - boss.x, state.player.y - boss.y);
  if (bodyDist <= state.player.radius + boss.coreRadius + 6) {
    applyPlayerDamage(state, { killerName: boss.name, attackLabel: 'FURNACE CORE COLLISION', x: boss.x, y: boss.y }, callbacks);
  }
}

export function damageKilnBoss(state, damage, hitKind = 'snapReel', callbacks = {}) {
  const boss = state.boss;
  if (!boss) return false;

  boss.hp = Math.max(0, boss.hp - damage);
  boss.hitFlashTimer = 0.14;

  awardRiskChainHit(state, hitKind, boss.x, boss.y, callbacks);
  emitImpactBurst(state, boss.x, boss.y, '#FFB703', 14);
  emitShockwaveRing(state, boss.x, boss.y, 92, '#FFB703');

  if (boss.hp <= 0) {
    const killBonus = RISK_SCORE_TABLE.bossKill * state.chain;
    state.score += killBonus;
    state.highScore = Math.max(state.highScore, state.score);
    if (state.scoreBreakdown) {
      state.scoreBreakdown.bossBounty += killBonus;
    }
    state.lives = Math.min(state.maxLives, state.lives + 1);
    state.projectiles.length = 0;
    state.mortars.length = 0;

    emitImpactBurst(state, boss.x, boss.y, '#FFB703', 32);
    emitShockwaveRing(state, boss.x, boss.y, 210, '#FFB703');
    emitComicCallout(
      state,
      boss.x,
      boss.y - 42,
      `${boss.name} SHATTERED! +${killBonus.toLocaleString('en-US')}`,
      '#FFB703'
    );

    const defeatedTier = boss.tier || 1;
    state.boss = null;
    state.biome = getCourtForWave(state.wave);
    unlockFeatById(state, defeatedTier >= 3 ? 'carillon_crown' : 'kiln_breaker');
    if (defeatedTier >= 2) unlockFeatById(state, 'boss_slayer');
    if (callbacks.onBossDefeated) {
      callbacks.onBossDefeated(state, killBonus);
    }
    return true;
  }
  return false;
}

function resolveKilnLaserContacts(state, boss, callbacks) {
  const { player } = state;
  const beamHalfWidth = 8;
  const grazeRadius = COMBAT_TUNING.grazeRadius + getModBonus(state, 'grazeRadius');

  for (let i = 0; i < boss.spokeCount; i += 1) {
    const angle = boss.laserAngle + (i * Math.PI * 2) / boss.spokeCount;
    const endX = boss.x + Math.cos(angle) * boss.spokeLength;
    const endY = boss.y + Math.sin(angle) * boss.spokeLength;
    const dist = pointToSegmentDist(player.x, player.y, boss.x, boss.y, endX, endY);

    if (dist <= player.radius + beamHalfWidth) {
      applyPlayerDamage(state, { killerName: boss.name, attackLabel: `${boss.spokeCount}-SPOKE FURNACE LASER`, x: boss.x, y: boss.y }, callbacks);
      return;
    }

    if (dist <= player.radius + beamHalfWidth + grazeRadius) {
      awardNearMissGraze(state, boss, player.x, player.y, callbacks);
    }
  }
}

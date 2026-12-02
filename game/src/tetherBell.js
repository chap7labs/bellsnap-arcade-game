// 148px brass tether-bell orbital physics, Snap-Reel cleave corridor, and hit resolution.
import { ARENA_CONFIG, COMBAT_TUNING } from './config.js';
import { checkAndUnlockFeats, unlockFeatById } from './feats.js';
import { getModBonus } from './foundryMods.js';
import { awardRiskChainHit } from './scoring.js';
import { damageKilnBoss } from './bossKiln.js';
import { emitComicCallout, emitImpactBurst, emitShockwaveRing } from './vfx.js';

export function stepTetherBellPhysics(state, dt, callbacks = {}) {
  const { player, bell } = state;
  bell.snapCooldown = Math.max(0, bell.snapCooldown - dt);
  bell.cleaveActiveTimer = Math.max(0, bell.cleaveActiveTimer - dt);

  if (bell.state === 'snapping') {
    stepSnapReelFlight(state, dt, callbacks);
    return;
  }

  const dx = bell.x - player.x;
  const dy = bell.y - player.y;
  const currentDist = Math.hypot(dx, dy) || 0.001;

  // Player velocity imparts orbital torque so sharp dodges whip the heavy bell around.
  const tangentX = -dy / currentDist;
  const tangentY = dx / currentDist;
  const playerTangentialSpeed = player.vx * tangentX + player.vy * tangentY;
  const spinBoost = 1 + getModBonus(state, 'angularBoost');
  bell.angularVel += (-playerTangentialSpeed * 0.022 * spinBoost) * dt * 60 * 0.06;
  bell.angularVel *= Math.pow(COMBAT_TUNING.bellAngularDamping, dt * 60);
  if (Math.abs(bell.angularVel) < 1.35 * spinBoost) {
    bell.angularVel = (bell.angularVel >= 0 ? 1.35 : -1.35) * spinBoost;
  }
  bell.angularVel = clamp(bell.angularVel, -9.5, 9.5);
  bell.angle += bell.angularVel * dt;

  const targetX = player.x + Math.cos(bell.angle) * COMBAT_TUNING.tetherLength;
  const targetY = player.y + Math.sin(bell.angle) * COMBAT_TUNING.tetherLength;
  const blend = 1 - Math.exp(-COMBAT_TUNING.bellOrbitSpring * dt);
  const nextX = bell.x + (targetX - bell.x) * blend;
  const nextY = bell.y + (targetY - bell.y) * blend;

  bell.vx = (nextX - bell.x) / Math.max(dt, 0.001);
  bell.vy = (nextY - bell.y) / Math.max(dt, 0.001);
  bell.x = clamp(nextX, ARENA_CONFIG.bounds.left + bell.radius, ARENA_CONFIG.bounds.right - bell.radius);
  bell.y = clamp(nextY, ARENA_CONFIG.bounds.top + bell.radius, ARENA_CONFIG.bounds.bottom - bell.radius);

  // Enforce exact 148px tether cap relative to the Striker.
  const relX = bell.x - player.x;
  const relY = bell.y - player.y;
  const relDist = Math.hypot(relX, relY);
  if (relDist > COMBAT_TUNING.tetherLength) {
    const scale = COMBAT_TUNING.tetherLength / relDist;
    bell.x = player.x + relX * scale;
    bell.y = player.y + relY * scale;
  }

  resolveBellCleaveHits(state, callbacks, false);
}

export function triggerSnapReel(state, callbacks = {}) {
  const { player, bell } = state;
  if (bell.snapCooldown > 0 || bell.state === 'snapping') {
    return false;
  }

  bell.state = 'snapping';
  bell.snapTimer = 0;
  bell.snapOriginX = bell.x;
  bell.snapOriginY = bell.y;
  bell.snapTargetX = player.x;
  bell.snapTargetY = player.y;
  bell.hitIdsThisSnap = [];
  const baseCleave =
    state.chain >= 8 ? COMBAT_TUNING.cleaveWidthOverdrive : COMBAT_TUNING.cleaveWidthNormal;
  bell.cleaveWidth = baseCleave + getModBonus(state, 'cleaveWidth');
  bell.cleaveActiveTimer = 0.22;
  bell.snapCooldown = Math.max(0.14, COMBAT_TUNING.snapCooldown + getModBonus(state, 'snapCooldown'));

  state.vfx.cleaveCorridors.push({
    x1: bell.x,
    y1: bell.y,
    x2: player.x,
    y2: player.y,
    width: bell.cleaveWidth,
    life: 0.24,
    maxLife: 0.24,
    overdrive: state.chain >= 8,
  });

  if (callbacks.onSnapStart) {
    callbacks.onSnapStart(state);
  }
  resolveBellCleaveHits(state, callbacks, true);
  return true;
}

export function resolveBellCleaveHits(state, callbacks = {}, isSnapCleave = false) {
  const { player, bell } = state;
  let hitsThisPass = 0;
  let parriedThisPass = 0;
  const bonusDmg = isSnapCleave ? getModBonus(state, 'bellDamage') : 0;

  if (isSnapCleave) {
    const halfWidth = bell.cleaveWidth * 0.5;
    // Destroy any enemy projectile inside the golden Snap-Reel cleave corridor.
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const proj = state.projectiles[i];
      const distToCorridor = pointToSegmentDist(
        proj.x,
        proj.y,
        bell.snapOriginX,
        bell.snapOriginY,
        player.x,
        player.y
      );
      if (distToCorridor <= halfWidth + proj.radius) {
        emitImpactBurst(state, proj.x, proj.y, '#FFB703', 6);
        state.projectiles.splice(i, 1);
        state.parryCount = (state.parryCount || 0) + 1;
        parriedThisPass += 1;
      }
    }
  }

  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = state.enemies[i];
    if (isSnapCleave && bell.hitIdsThisSnap.includes(enemy.id)) {
      continue;
    }

    const hitDetected = isSnapCleave
      ? pointToSegmentDist(
          enemy.x,
          enemy.y,
          bell.snapOriginX,
          bell.snapOriginY,
          player.x,
          player.y
        ) <=
        bell.cleaveWidth * 0.5 + enemy.radius
      : Math.hypot(enemy.x - bell.x, enemy.y - bell.y) <= bell.radius + enemy.radius;

    if (!hitDetected) {
      continue;
    }

    if (!isSnapCleave && enemy.type === 'ward' && isHittingFrontShield(enemy, bell)) {
      enemy.shieldFlashTimer = 0.22;
      const pushAngle = Math.atan2(bell.y - enemy.y, bell.x - enemy.x);
      bell.angularVel = -bell.angularVel * 1.15;
      bell.x = enemy.x + Math.cos(pushAngle) * (enemy.radius + bell.radius + 4);
      bell.y = enemy.y + Math.sin(pushAngle) * (enemy.radius + bell.radius + 4);
      emitImpactBurst(state, bell.x, bell.y, '#1D6BFF', 7);
      emitComicCallout(state, enemy.x, enemy.y - 24, 'SHIELD DEFLECT!', '#1D6BFF');
      continue;
    }

    if (!isSnapCleave && enemy.outerHitCooldown > 0) {
      continue;
    }

    if (isSnapCleave) {
      bell.hitIdsThisSnap.push(enemy.id);
    } else {
      enemy.outerHitCooldown = 0.24;
    }

    const damage = (isSnapCleave ? 2 : 1) + bonusDmg;
    enemy.hp -= damage;
    enemy.hitFlashTimer = 0.14;
    hitsThisPass += 1;

    const distFromPlayer = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    const isPointBlank = isSnapCleave && distFromPlayer <= COMBAT_TUNING.pointBlankDist;
    const hitKind = isPointBlank ? 'pointBlankSnap' : isSnapCleave ? 'snapReel' : 'outerHit';

    awardRiskChainHit(state, hitKind, enemy.x, enemy.y, callbacks);
    emitImpactBurst(state, enemy.x, enemy.y, isSnapCleave ? '#FFB703' : '#F5EEE0', isSnapCleave ? 14 : 8);

    if (isSnapCleave) {
      state.cleaveCount += 1;
      emitShockwaveRing(state, enemy.x, enemy.y, isPointBlank ? 86 : 62, '#FFB703');
      state.hitstopTimer = Math.max(
        state.hitstopTimer,
        isPointBlank ? COMBAT_TUNING.hitstopHeavy : COMBAT_TUNING.hitstopLight
      );
      addDirectionalShake(state, player.x - enemy.x, player.y - enemy.y, isPointBlank ? 9 : 6);
    } else {
      const knockAngle = Math.atan2(enemy.y - bell.y, enemy.x - bell.x);
      enemy.vx += Math.cos(knockAngle) * 180;
      enemy.vy += Math.sin(knockAngle) * 180;
    }

    if (enemy.hp <= 0) {
      if (enemy.type === 'ward') {
        state.wardKills = (state.wardKills || 0) + 1;
      }
      emitImpactBurst(state, enemy.x, enemy.y, '#F02835', 16);
      emitShockwaveRing(state, enemy.x, enemy.y, 70, '#F02835');
      state.enemies.splice(i, 1);
    }
  }

  if (state.boss && !(isSnapCleave && bell.hitIdsThisSnap.includes(state.boss.id))) {
    const boss = state.boss;
    const bossHit = isSnapCleave
      ? pointToSegmentDist(
          boss.x,
          boss.y,
          bell.snapOriginX,
          bell.snapOriginY,
          player.x,
          player.y
        ) <=
        bell.cleaveWidth * 0.5 + boss.coreRadius
      : Math.hypot(boss.x - bell.x, boss.y - bell.y) <= bell.radius + boss.coreRadius;

    if (bossHit) {
      if (isSnapCleave) {
        bell.hitIdsThisSnap.push(boss.id);
      }
      const distFromPlayer = Math.hypot(boss.x - player.x, boss.y - player.y);
      const isPointBlank = isSnapCleave && distFromPlayer <= COMBAT_TUNING.pointBlankDist + 24;
      const dmg = (isSnapCleave ? (isPointBlank ? 4 : 3) : 1) + bonusDmg;
      const hitKind = isPointBlank ? 'pointBlankSnap' : isSnapCleave ? 'snapReel' : 'outerHit';
      hitsThisPass += 1;
      damageKilnBoss(state, dmg, hitKind, callbacks);
    }
  }

  if (isSnapCleave && bell.hitIdsThisSnap.length >= 2 && hitsThisPass > 0) {
    bell.snapCooldown = Math.max(
      0.08,
      bell.snapCooldown - COMBAT_TUNING.snapRefundPerMultiHit
    );
  }
  if (isSnapCleave && bell.hitIdsThisSnap.length >= 3) {
    unlockFeatById(state, 'triple_clang');
  }
  if (hitsThisPass > 0 || parriedThisPass > 0) {
    checkAndUnlockFeats(state);
  }
}

function stepSnapReelFlight(state, dt, callbacks) {
  const { player, bell } = state;
  bell.snapTargetX = player.x;
  bell.snapTargetY = player.y;

  const dx = bell.snapTargetX - bell.x;
  const dy = bell.snapTargetY - bell.y;
  const dist = Math.hypot(dx, dy);
  const stepDist = (COMBAT_TUNING.snapSpeed + getModBonus(state, 'snapSpeed')) * dt;

  if (dist <= stepDist + 28) {
    // Bell snaps into the Striker's hand, then rebounds back onto the opposite tether arc.
    const reboundAngle = Math.atan2(bell.snapOriginY - player.y, bell.snapOriginX - player.x) + Math.PI;
    bell.angle = reboundAngle;
    bell.x = clamp(
      player.x + Math.cos(reboundAngle) * (COMBAT_TUNING.tetherLength * 0.72),
      ARENA_CONFIG.bounds.left + bell.radius,
      ARENA_CONFIG.bounds.right - bell.radius
    );
    bell.y = clamp(
      player.y + Math.sin(reboundAngle) * (COMBAT_TUNING.tetherLength * 0.72),
      ARENA_CONFIG.bounds.top + bell.radius,
      ARENA_CONFIG.bounds.bottom - bell.radius
    );
    bell.state = 'orbit';
    bell.angularVel = bell.angularVel >= 0 ? 4.8 : -4.8;
    emitImpactBurst(state, player.x, player.y, '#FFB703', 8);
    return;
  }

  bell.x += (dx / dist) * stepDist;
  bell.y += (dy / dist) * stepDist;
  resolveBellCleaveHits(state, callbacks, true);
}

function isHittingFrontShield(enemy, bell) {
  const incomingAngle = Math.atan2(bell.y - enemy.y, bell.x - enemy.x);
  const diff = Math.abs(normalizeAngle(incomingAngle - enemy.facingAngle));
  return diff <= Math.PI * 0.48;
}

function addDirectionalShake(state, dirX, dirY, magnitude) {
  const len = Math.hypot(dirX, dirY) || 1;
  state.screenShake = Math.max(state.screenShake, magnitude);
  state.shakeDir = { x: dirX / len, y: dirY / len };
}

function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 0.0001) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return Math.hypot(px - cx, py - cy);
}

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

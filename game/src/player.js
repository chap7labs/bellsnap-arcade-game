// Striker 8-way movement, 0.18s i-frame Graze-Dash, nearest-threat tracking, and damage handling.
import { COMBAT_TUNING, clampToBounds } from './config.js';
import { recordFatalHitReason } from './deathDiagnostics.js';
import { getModBonus } from './foundryMods.js';
import { bankCornerBellPot, spillUnbankedPot } from './scoring.js';
import { emitComicCallout, emitImpactBurst, emitShockwaveRing } from './vfx.js';

export function stepPlayerMovement(state, input, dt, callbacks = {}) {
  const { player } = state;
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);

  if (input.pointerActive) {
    player.aimAngle = Math.atan2(input.pointerY - player.y, input.pointerX - player.x);
  } else if (input.moveX !== 0 || input.moveY !== 0) {
    player.aimAngle = Math.atan2(input.moveY, input.moveX);
  }

  if (player.isDashing) {
    player.dashTimer -= dt;
    player.vx = player.dashDirX * COMBAT_TUNING.dashSpeed;
    player.vy = player.dashDirY * COMBAT_TUNING.dashSpeed;
    player.ghostTrail.push({
      x: player.x,
      y: player.y,
      angle: player.aimAngle,
      life: 0.22,
      maxLife: 0.22,
    });
    if (player.dashTimer <= 0) {
      player.isDashing = false;
      player.dashTimer = 0;
      state.lastDashEndedAt = state.elapsedTime;
    }
  } else {
    const moveSpeed = Math.max(220, COMBAT_TUNING.playerSpeed + getModBonus(state, 'playerSpeed'));
    player.vx = input.moveX * moveSpeed;
    player.vy = input.moveY * moveSpeed;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToBounds(player);

  if (player.isDashing && (state.heldPot || 0) > 0) {
    for (const cb of state.cornerBells || []) {
      if (Math.hypot(cb.x - player.x, cb.y - player.y) <= player.radius + cb.radius + 8) {
        bankCornerBellPot(state, cb, callbacks);
      }
    }
  }

  for (let i = player.ghostTrail.length - 1; i >= 0; i -= 1) {
    player.ghostTrail[i].life -= dt;
    if (player.ghostTrail[i].life <= 0) {
      player.ghostTrail.splice(i, 1);
    }
  }
}

export function triggerGrazeDash(state, input, callbacks = {}) {
  const { player } = state;
  if (player.isDashing || player.dashCooldown > 0) {
    return false;
  }

  let dirX = input.moveX;
  let dirY = input.moveY;
  if (dirX === 0 && dirY === 0) {
    dirX = Math.cos(player.aimAngle);
    dirY = Math.sin(player.aimAngle);
  }
  const len = Math.hypot(dirX, dirY) || 1;

  player.dashDirX = dirX / len;
  player.dashDirY = dirY / len;
  player.isDashing = true;
  player.dashTimer = COMBAT_TUNING.dashDuration;
  player.dashCooldown = Math.max(0.25, COMBAT_TUNING.dashCooldown + getModBonus(state, 'dashCooldown'));

  emitShockwaveRing(state, player.x, player.y, 44, '#1D6BFF');
  emitImpactBurst(state, player.x, player.y, '#1D6BFF', 7);
  if (callbacks.onDashStart) {
    callbacks.onDashStart(state);
  }
  return true;
}

export function findNearestThreat(state) {
  const { player } = state;
  let best = null;

  const consider = (x, y, label) => {
    const dx = x - player.x;
    const dy = y - player.y;
    const dist = Math.hypot(dx, dy);
    if (!best || dist < best.dist) {
      best = {
        x,
        y,
        dist,
        angle: Math.atan2(dy, dx),
        label,
      };
    }
  };

  for (const enemy of state.enemies) {
    consider(enemy.x, enemy.y, enemy.displayName || enemy.type.toUpperCase());
  }
  for (const proj of state.projectiles) {
    consider(proj.x, proj.y, proj.label || 'CRIMSON BOLT');
  }
  for (const mortar of state.mortars) {
    consider(mortar.x, mortar.y, 'SHARD MORTAR RING');
  }
  if (state.boss) {
    consider(state.boss.x, state.boss.y, state.boss.name || 'CLOCKWORK KILN');
  }

  return best;
}

export function applyPlayerDamage(state, sourceInfo, callbacks = {}) {
  const { player } = state;
  if (player.isDashing || player.invulnTimer > 0 || state.phase !== 'playing') {
    return false;
  }

  state.lives = Math.max(0, state.lives - 1);
  state.waveDamaged = true;
  state.chain = 1;
  state.chainTimer = 0;
  player.invulnTimer = COMBAT_TUNING.postHitInvuln;
  spillUnbankedPot(state);

  const sx = sourceInfo && typeof sourceInfo.x === 'number' ? sourceInfo.x : player.x;
  const sy = sourceInfo && typeof sourceInfo.y === 'number' ? sourceInfo.y : player.y;
  const dx = player.x - sx;
  const dy = player.y - sy;
  const len = Math.hypot(dx, dy) || 1;

  state.screenShake = 13;
  state.shakeDir = { x: dx / len, y: dy / len };
  state.hitstopTimer = COMBAT_TUNING.hitstopHeavy;

  emitImpactBurst(state, player.x, player.y, '#F02835', 18);
  emitShockwaveRing(state, player.x, player.y, 92, '#F02835');

  if (state.lives <= 0) {
    state.phase = 'gameover';
    recordFatalHitReason(state, sourceInfo);
    emitComicCallout(state, player.x, player.y - 28, 'CHAIN SHATTERED!', '#F02835');
    if (callbacks.onFatalHit) {
      callbacks.onFatalHit(state);
    }
  } else {
    emitComicCallout(state, player.x, player.y - 28, 'ARMOR CRACK!', '#F02835');
    if (callbacks.onPlayerHit) {
      callbacks.onPlayerHit(state);
    }
  }
  return true;
}

// Escalating wave formations, 4 distinct enemy archetypes, telegraphed rails, and mortar zones.
import { ARENA_CONFIG, COMBAT_TUNING } from './config.js';
import { getModBonus } from './foundryMods.js';
import { applyPlayerDamage } from './player.js';
import { awardNearMissGraze } from './scoring.js';
import { spawnClockworkKiln } from './bossKiln.js';
import { emitImpactBurst, emitShockwaveRing } from './vfx.js';

export function spawnWaveFormation(state, waveNumber) {
  state.wave = waveNumber;
  state.waveTimer = 0;
  state.waveBannerTimer = 1.9;
  state.projectiles.length = 0;
  state.mortars.length = 0;

  if (waveNumber % 5 === 0) {
    state.biome = 'furnace';
    spawnClockworkKiln(state, waveNumber);
    spawnEnemyAtSafeEdge(state, 'skitter', waveNumber);
    spawnEnemyAtSafeEdge(state, 'lancer', waveNumber);
    return;
  }

  state.biome = 'ivory';
  state.boss = null;

  const totalCount = Math.min(14, 4 + Math.floor(waveNumber * 1.4));
  const pool = ['skitter'];
  if (waveNumber >= 1) pool.push('lancer');
  if (waveNumber >= 2) pool.push('mortar');
  if (waveNumber >= 3) pool.push('ward');

  for (let i = 0; i < totalCount; i += 1) {
    const archetype =
      i === 0 && waveNumber >= 2
        ? 'lancer'
        : i === 1 && waveNumber >= 3
          ? 'ward'
          : state.rng.pick(pool);
    spawnEnemyAtSafeEdge(state, archetype, waveNumber);
  }
}

export function stepEnemyTelegraphs(state, dt, callbacks = {}) {
  const { player, enemies } = state;

  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    const enemy = enemies[i];
    enemy.outerHitCooldown = Math.max(0, enemy.outerHitCooldown - dt);
    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    enemy.shieldFlashTimer = Math.max(0, enemy.shieldFlashTimer - dt);
    enemy.grazeCooldown = Math.max(0, enemy.grazeCooldown - dt);

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const toPlayerAngle = Math.atan2(dy, dx);

    if (enemy.type === 'skitter') {
      stepSkitterEnemy(enemy, toPlayerAngle, dt);
    } else if (enemy.type === 'lancer') {
      stepVoltLancerEnemy(state, enemy, toPlayerAngle, dist, dt, callbacks);
    } else if (enemy.type === 'mortar') {
      stepShardMortarEnemy(state, enemy, toPlayerAngle, dist, dt);
    } else if (enemy.type === 'ward') {
      stepMirrorWardEnemy(enemy, toPlayerAngle, dt);
    }

    enemy.x = clamp(
      enemy.x + enemy.vx * dt,
      ARENA_CONFIG.bounds.left + enemy.radius,
      ARENA_CONFIG.bounds.right - enemy.radius
    );
    enemy.y = clamp(
      enemy.y + enemy.vy * dt,
      ARENA_CONFIG.bounds.top + enemy.radius,
      ARENA_CONFIG.bounds.bottom - enemy.radius
    );

    const postDist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    const grazeRadius = COMBAT_TUNING.grazeRadius + getModBonus(state, 'grazeRadius');
    if (postDist <= player.radius + enemy.radius) {
      applyPlayerDamage(
        state,
        {
          killerName: enemy.displayName,
          attackLabel: 'CONTACT IMPACT',
          x: enemy.x,
          y: enemy.y,
        },
        callbacks
      );
    } else if (postDist <= player.radius + enemy.radius + grazeRadius) {
      awardNearMissGraze(state, enemy, (player.x + enemy.x) * 0.5, (player.y + enemy.y) * 0.5, callbacks);
    }
  }
}

export function stepEnemyProjectiles(state, dt, callbacks = {}) {
  const { player, projectiles } = state;

  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const proj = projectiles[i];
    proj.grazeCooldown = Math.max(0, (proj.grazeCooldown ?? 0) - dt);
    proj.life -= dt;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;

    const outOfBounds =
      proj.x < ARENA_CONFIG.bounds.left - 32 ||
      proj.x > ARENA_CONFIG.bounds.right + 32 ||
      proj.y < ARENA_CONFIG.bounds.top - 32 ||
      proj.y > ARENA_CONFIG.bounds.bottom + 32;

    if (proj.life <= 0 || outOfBounds) {
      projectiles.splice(i, 1);
      continue;
    }

    const dist = Math.hypot(player.x - proj.x, player.y - proj.y);
    if (dist <= player.radius + proj.radius) {
      const hit = applyPlayerDamage(
        state,
        {
          killerName: proj.ownerName || 'VOLT LANCER',
          attackLabel: proj.label || 'CRIMSON BOLT',
          x: proj.x,
          y: proj.y,
        },
        callbacks
      );
      if (hit) {
        projectiles.splice(i, 1);
      }
      continue;
    }

    if (dist <= player.radius + proj.radius + COMBAT_TUNING.grazeRadius + getModBonus(state, 'grazeRadius')) {
      awardNearMissGraze(state, proj, proj.x, proj.y, callbacks);
    }
  }
}

export function stepMortarZones(state, dt, callbacks = {}) {
  const { player, mortars } = state;

  for (let i = mortars.length - 1; i >= 0; i -= 1) {
    const mortar = mortars[i];
    mortar.grazeCooldown = Math.max(0, (mortar.grazeCooldown ?? 0) - dt);
    mortar.elapsed += dt;
    const progress = clamp(mortar.elapsed / mortar.fuse, 0, 1);
    const dist = Math.hypot(player.x - mortar.x, player.y - mortar.y);

    if (progress >= 0.72 && progress < 1) {
      const edgeDist = Math.abs(dist - mortar.radius);
      const grazeRadius = COMBAT_TUNING.grazeRadius + getModBonus(state, 'grazeRadius');
      if (edgeDist <= grazeRadius + player.radius && dist > mortar.radius * 0.4) {
        awardNearMissGraze(state, mortar, player.x, player.y, callbacks);
      }
    }

    if (mortar.elapsed >= mortar.fuse) {
      emitShockwaveRing(state, mortar.x, mortar.y, mortar.radius + 20, '#F02835');
      emitImpactBurst(state, mortar.x, mortar.y, '#F02835', 12);

      if (dist <= mortar.radius + player.radius * 0.65) {
        applyPlayerDamage(
          state,
          {
            killerName: mortar.ownerName || 'SHARD MORTAR',
            attackLabel: 'CRIMSON RING DETONATION',
            x: mortar.x,
            y: mortar.y,
          },
          callbacks
        );
      }

      // Burst into 4 crisp readable cross-bolts.
      for (let b = 0; b < 4; b += 1) {
        const angle = mortar.rotOffset + (b * Math.PI) / 2;
        const speed = 290;
        state.projectiles.push({
          id: state.nextEntityId++,
          x: mortar.x,
          y: mortar.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 7,
          life: 2.6,
          grazeCooldown: 0,
          ownerName: mortar.ownerName || 'SHARD MORTAR',
          label: 'CROSS-BOLT SHARD',
        });
      }
      mortars.splice(i, 1);
    }
  }
}

export function spawnEnemyAtSafeEdge(state, archetype, waveNumber = state.wave) {
  const { bounds } = ARENA_CONFIG;
  let spawnX = bounds.left + 80;
  let spawnY = bounds.top + 80;

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const side = state.rng.int(0, 3);
    if (side === 0) {
      spawnX = state.rng.range(bounds.left + 40, bounds.right - 40);
      spawnY = bounds.top + 42;
    } else if (side === 1) {
      spawnX = bounds.right - 42;
      spawnY = state.rng.range(bounds.top + 40, bounds.bottom - 40);
    } else if (side === 2) {
      spawnX = state.rng.range(bounds.left + 40, bounds.right - 40);
      spawnY = bounds.bottom - 42;
    } else {
      spawnX = bounds.left + 42;
      spawnY = state.rng.range(bounds.top + 40, bounds.bottom - 40);
    }
    if (Math.hypot(spawnX - state.player.x, spawnY - state.player.y) >= 210) {
      break;
    }
  }

  const enemy = createEnemyRecord(state, archetype, spawnX, spawnY, waveNumber);
  state.enemies.push(enemy);
  return enemy;
}

function createEnemyRecord(state, archetype, x, y, waveNumber) {
  const hpBoost = Math.floor((waveNumber - 1) / 4);
  const templates = {
    skitter: { displayName: 'SKITTER PIN', radius: 15, hp: 2 + hpBoost, speed: 175 },
    lancer: { displayName: 'VOLT LANCER', radius: 17, hp: 3 + hpBoost, speed: 120 },
    mortar: { displayName: 'SHARD MORTAR', radius: 19, hp: 3 + hpBoost, speed: 95 },
    ward: { displayName: 'MIRROR WARD', radius: 20, hp: 4 + hpBoost, speed: 112 },
  };
  const cfg = templates[archetype] || templates.skitter;

  return {
    id: state.nextEntityId++,
    type: archetype,
    displayName: cfg.displayName,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: cfg.radius,
    hp: cfg.hp,
    maxHp: cfg.hp,
    speed: cfg.speed,
    facingAngle: Math.atan2(state.player.y - y, state.player.x - x),
    actionTimer: state.rng.range(0.8, 1.8),
    telegraphTimer: 0,
    telegraphDuration: 0.68,
    railAngle: 0,
    outerHitCooldown: 0,
    hitFlashTimer: 0,
    shieldFlashTimer: 0,
    grazeCooldown: 0,
    phaseOffset: state.rng.range(0, Math.PI * 2),
  };
}

function stepSkitterEnemy(enemy, toPlayerAngle, dt) {
  enemy.facingAngle = toPlayerAngle;
  const weave = Math.sin(enemy.phaseOffset + enemy.actionTimer * 3.5) * 0.42;
  enemy.actionTimer += dt;
  steerVelocity(enemy, toPlayerAngle + weave, enemy.speed, 7, dt);
}

function stepVoltLancerEnemy(state, enemy, toPlayerAngle, dist, dt, callbacks) {
  if (enemy.telegraphTimer > 0) {
    enemy.vx *= Math.pow(0.84, dt * 60);
    enemy.vy *= Math.pow(0.84, dt * 60);
    enemy.telegraphTimer -= dt;

    const railDist = pointToRayDist(state.player.x, state.player.y, enemy.x, enemy.y, enemy.railAngle, 900);
    if (railDist <= COMBAT_TUNING.grazeRadius + getModBonus(state, 'grazeRadius') + state.player.radius) {
      awardNearMissGraze(state, enemy, state.player.x, state.player.y, callbacks);
    }

    if (enemy.telegraphTimer <= 0) {
      const boltSpeed = 690;
      state.projectiles.push({
        id: state.nextEntityId++,
        x: enemy.x + Math.cos(enemy.railAngle) * (enemy.radius + 6),
        y: enemy.y + Math.sin(enemy.railAngle) * (enemy.radius + 6),
        vx: Math.cos(enemy.railAngle) * boltSpeed,
        vy: Math.sin(enemy.railAngle) * boltSpeed,
        radius: 7,
        life: 2.2,
        grazeCooldown: 0,
        ownerName: enemy.displayName,
        label: 'LASER RAIL BOLT',
      });
      enemy.actionTimer = 1.95;
    }
    return;
  }

  enemy.facingAngle = toPlayerAngle;
  const radialDir = dist > 290 ? 1 : -0.65;
  steerVelocity(enemy, toPlayerAngle, enemy.speed * radialDir, 6, dt);
  enemy.actionTimer -= dt;

  if (enemy.actionTimer <= 0) {
    enemy.railAngle = toPlayerAngle;
    enemy.telegraphTimer = enemy.telegraphDuration;
  }
}

function stepShardMortarEnemy(state, enemy, toPlayerAngle, dist, dt) {
  enemy.facingAngle = toPlayerAngle;
  const radialDir = dist > 340 ? 0.9 : -0.8;
  steerVelocity(enemy, toPlayerAngle, enemy.speed * radialDir, 5, dt);

  enemy.actionTimer -= dt;
  if (enemy.actionTimer <= 0 && state.mortars.length < 6) {
    state.mortars.push({
      id: state.nextEntityId++,
      x: clamp(state.player.x, ARENA_CONFIG.bounds.left + 58, ARENA_CONFIG.bounds.right - 58),
      y: clamp(state.player.y, ARENA_CONFIG.bounds.top + 58, ARENA_CONFIG.bounds.bottom - 58),
      radius: 56,
      elapsed: 0,
      fuse: 1.05,
      rotOffset: state.rng.range(0, Math.PI * 0.25),
      grazeCooldown: 0,
      ownerName: enemy.displayName,
    });
    enemy.actionTimer = 2.45;
  }
}

function stepMirrorWardEnemy(enemy, toPlayerAngle, dt) {
  const diff = normalizeAngle(toPlayerAngle - enemy.facingAngle);
  enemy.facingAngle += clamp(diff, -2.6 * dt, 2.6 * dt);
  steerVelocity(enemy, toPlayerAngle, enemy.speed, 5, dt);
}

function steerVelocity(enemy, angle, speed, responsiveness, dt) {
  const blend = 1 - Math.exp(-responsiveness * dt);
  enemy.vx = lerp(enemy.vx, Math.cos(angle) * speed, blend);
  enemy.vy = lerp(enemy.vy, Math.sin(angle) * speed, blend);
}

function pointToRayDist(px, py, rx, ry, angle, maxLen) {
  const dx = Math.cos(angle) * maxLen;
  const dy = Math.sin(angle) * maxLen;
  const lenSq = dx * dx + dy * dy;
  const t = clamp(((px - rx) * dx + (py - ry) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (rx + dx * t), py - (ry + dy * t));
}

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

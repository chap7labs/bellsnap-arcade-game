// URL-driven deterministic showcase scenes (?shot=cover|title|boss|gameover&seed=42).
import { resetRunState } from './state.js';
import { spawnClockworkKiln } from './bossKiln.js';
import { emitComicCallout, emitImpactBurst, emitShockwaveRing } from './vfx.js';

export function parseShowcaseParams(search = '') {
  const params = new URLSearchParams(search || '');
  const rawShot = (params.get('shot') || '').toLowerCase().trim();
  const validShots = new Set(['cover', 'title', 'boss', 'gameover']);
  const shot = validShots.has(rawShot) ? rawShot : '';
  const parsedSeed = Number.parseInt(params.get('seed') || '42', 10);
  const seed = Number.isFinite(parsedSeed) ? parsedSeed : 42;
  return { shot, seed };
}

export function applyShowcaseScene(state, params = {}) {
  const shot = params.shot || 'cover';
  const seed = Number.isFinite(params.seed) ? params.seed : 42;
  resetRunState(state, seed);
  state.showcaseLabel = shot;

  if (shot === 'cover') {
    stageCoverScene(state);
  } else if (shot === 'title') {
    stageTitleScene(state);
  } else if (shot === 'boss') {
    stageBossScene(state);
  } else if (shot === 'gameover') {
    stageGameOverScene(state);
  }
  return state;
}

function stageCoverScene(state) {
  state.phase = 'playing';
  state.wave = 7;
  state.biome = 'ivory';
  state.score = 48650;
  state.highScore = 64200;
  state.chain = 6;
  state.maxChain = 6;
  state.chainTimer = 3.9;
  state.lives = 3;
  state.credits = 1;
  state.elapsedTime = 18.4;

  state.player.x = 480;
  state.player.y = 405;
  state.player.aimAngle = Math.atan2(268 - 405, 760 - 480);

  // Mid-SNAP-REEL firing a tapered golden cleave wake with Hero, Chain, and Bell clearly legible.
  state.bell.state = 'snapping';
  state.bell.snapOriginX = 760;
  state.bell.snapOriginY = 268;
  state.bell.snapTargetX = 480;
  state.bell.snapTargetY = 405;
  state.bell.x = 642;
  state.bell.y = 326;
  state.bell.cleaveWidth = 48;
  state.bell.cleaveActiveTimer = 0.22;

  state.vfx.cleaveCorridors.push({
    x1: 760,
    y1: 268,
    x2: 480,
    y2: 405,
    width: 48,
    life: 0.24,
    maxLife: 0.24,
    overdrive: false,
  });

  state.enemies.push(
    makeEnemy(state, 'skitter', 'SKITTER PIN', 575, 358, 15, 2, 2.7, { hitFlashTimer: 0.14 }),
    makeEnemy(state, 'lancer', 'VOLT LANCER', 705, 295, 17, 3, 2.65, {
      telegraphTimer: 0.28,
      telegraphDuration: 0.68,
      railAngle: 2.52,
      hitFlashTimer: 0.12,
    }),
    makeEnemy(state, 'skitter', 'SKITTER PIN', 758, 262, 15, 2, 2.65, { hitFlashTimer: 0.1 }),
    makeEnemy(state, 'lancer', 'VOLT LANCER', 180, 170, 17, 3, 0.82, {
      telegraphTimer: 0.24,
      telegraphDuration: 0.68,
      railAngle: Math.atan2(560 - 170, 540 - 180),
    }),
    makeEnemy(state, 'ward', 'MIRROR WARD', 940, 485, 20, 4, Math.atan2(405 - 485, 480 - 940)),
    makeEnemy(state, 'skitter', 'SKITTER PIN', 1060, 175, 15, 2, 2.75),
    makeEnemy(state, 'mortar', 'SHARD MORTAR', 965, 240, 19, 3, 2.5)
  );

  state.projectiles.push(
    makeProjectile(state, 1020, 335, -260, 115, 7.5, 'SHARD MORTAR', 'MORTAR SHARD'),
    makeProjectile(state, 1085, 415, -245, -95, 7.5, 'SHARD MORTAR', 'MORTAR SHARD')
  );

  state.mortars.push({
    id: state.nextEntityId++,
    x: 340,
    y: 505,
    radius: 56,
    elapsed: 0.78,
    fuse: 1.05,
    rotOffset: 0.35,
    grazeCooldown: 0,
    ownerName: 'SHARD MORTAR',
  });

  state.shards.push(
    makeShard(state, 545, 442),
    makeShard(state, 605, 288),
    makeShard(state, 690, 370),
    makeShard(state, 518, 326),
    makeShard(state, 795, 224)
  );

  emitShockwaveRing(state, 575, 358, 76, '#FFB703');
  emitShockwaveRing(state, 705, 295, 64, '#FFB703');
  emitShowcaseSparkFan(state, 575, 358, '#FFB703', 14, 0.085);
  emitShowcaseSparkFan(state, 705, 295, '#F02835', 12, 0.085);
  emitShowcaseSparkFan(state, 758, 262, '#FFE082', 10, 0.075);

  emitComicCallout(state, 650, 212, 'POINT-BLANK SNAP x6! +1,200', '#FFB703');
  emitComicCallout(state, 815, 345, 'CLANG!', '#F5EEE0');
  emitComicCallout(state, 405, 558, 'GRAZE +200!', '#1D6BFF');
}

function stageTitleScene(state) {
  state.phase = 'title';
  state.wave = 3;
  state.biome = 'ivory';
  state.score = 18400;
  state.highScore = 64200;
  state.chain = 4;
  state.chainTimer = 3.2;
  state.lives = 3;
  state.credits = 1;
  state.elapsedTime = 1.1;

  // Frame live Ivory Kiln duel in outer flanks around the central attract card.
  state.player.x = 132;
  state.player.y = 390;
  state.player.aimAngle = -0.35;
  state.bell.x = 205;
  state.bell.y = 265;

  state.enemies.push(
    makeEnemy(state, 'lancer', 'VOLT LANCER', 1130, 235, 17, 3, 2.8, {
      telegraphTimer: 0.35,
      telegraphDuration: 0.68,
      railAngle: 2.9,
    }),
    makeEnemy(state, 'skitter', 'SKITTER PIN', 1140, 480, 15, 2, 3.0),
    makeEnemy(state, 'ward', 'MIRROR WARD', 135, 200, 20, 4, 1.4)
  );
  state.shards.push(makeShard(state, 165, 485), makeShard(state, 1110, 355));
}

function stageBossScene(state) {
  state.phase = 'playing';
  state.wave = 10;
  state.biome = 'furnace';
  state.score = 89400;
  state.highScore = 89400;
  state.chain = 8;
  state.maxChain = 8;
  state.chainTimer = 4.4;
  state.lives = 2;
  state.credits = 1;
  state.elapsedTime = 42.6;

  const boss = spawnClockworkKiln(state, 10);
  state.vfx.callouts.length = 0;
  state.vfx.rings.length = 0;
  boss.x = 678;
  boss.y = 338;
  boss.phase = 2;
  boss.hp = Math.round(boss.maxHp * 0.52);
  boss.plateAngle = 0.62;
  boss.laserAngle = 0.42;
  boss.laserState = 'active';
  boss.laserTimer = 0.9;
  boss.hitFlashTimer = 0.12;

  // Striker mid cobalt Graze-Dash while Golden Bell cleaves the boss core.
  state.player.x = 516;
  state.player.y = 428;
  state.player.aimAngle = -0.5;
  state.player.isDashing = true;
  state.player.dashTimer = 0.11;
  state.player.dashDirX = 0.86;
  state.player.dashDirY = -0.51;
  state.player.ghostTrail = [
    { x: 438, y: 474, angle: -0.5, life: 0.08, maxLife: 0.22 },
    { x: 464, y: 459, angle: -0.5, life: 0.13, maxLife: 0.22 },
    { x: 490, y: 444, angle: -0.5, life: 0.18, maxLife: 0.22 },
  ];

  state.bell.state = 'snapping';
  state.bell.snapOriginX = 682;
  state.bell.snapOriginY = 335;
  state.bell.snapTargetX = 516;
  state.bell.snapTargetY = 428;
  state.bell.x = 648;
  state.bell.y = 355;
  state.bell.cleaveWidth = 56;
  state.bell.cleaveActiveTimer = 0.22;

  state.vfx.cleaveCorridors.push({
    x1: 682,
    y1: 335,
    x2: 516,
    y2: 428,
    width: 56,
    life: 0.24,
    maxLife: 0.24,
    overdrive: true,
  });

  state.mortars.push(
    {
      id: state.nextEntityId++,
      x: 410,
      y: 475,
      radius: 58,
      elapsed: 0.72,
      fuse: 1.0,
      rotOffset: 0.2,
      grazeCooldown: 0,
      ownerName: 'CLOCKWORK KILN',
    },
    {
      id: state.nextEntityId++,
      x: 890,
      y: 455,
      radius: 58,
      elapsed: 0.56,
      fuse: 1.0,
      rotOffset: 0.9,
      grazeCooldown: 0,
      ownerName: 'CLOCKWORK KILN',
    }
  );

  state.enemies.push(
    makeEnemy(state, 'lancer', 'VOLT LANCER', 1045, 228, 17, 3, 2.75, {
      telegraphTimer: 0.32,
      telegraphDuration: 0.68,
      railAngle: 2.76,
    }),
    makeEnemy(state, 'skitter', 'SKITTER PIN', 268, 226, 15, 2, 0.52)
  );

  const radialAngles = [-0.55, 1.18, -2.05];
  radialAngles.forEach((ang, idx) => {
    const dist = idx === 1 ? 155 : idx === 0 ? 145 : 135;
    state.projectiles.push(
      makeProjectile(
        state,
        Math.round(boss.x + Math.cos(ang) * dist),
        Math.round(boss.y + Math.sin(ang) * dist),
        Math.cos(ang) * 320,
        Math.sin(ang) * 320,
        8.5,
        'CLOCKWORK KILN',
        'RADIAL CINDER BOLT'
      )
    );
  });

  state.shards.push(makeShard(state, 610, 392), makeShard(state, 588, 326));

  emitShockwaveRing(state, 678, 338, 118, '#FFB703');
  emitShowcaseSparkFan(state, 678, 338, '#FFB703', 18, 0.095);
  emitComicCallout(state, 492, 344, 'OVERDRIVE x8!', '#FFB703');
  emitComicCallout(state, 405, 558, 'GRAZE +400!', '#5CE1FF');
  emitComicCallout(state, 845, 218, 'MELT DOWN!', '#14161F', { bubble: true, tailDir: 'down-left' });
}

function stageGameOverScene(state) {
  state.phase = 'gameover';
  state.wave = 8;
  state.biome = 'ivory';
  state.score = 62400;
  state.highScore = 89400;
  state.chain = 1;
  state.maxChain = 8;
  state.lives = 0;
  state.credits = 1;
  state.grazeCount = 34;
  state.cleaveCount = 29;
  state.elapsedTime = 56.2;

  const scores = [1800, 5400, 11200, 19800, 31500, 41200, 52600, 62400];
  state.waveScoreHistory = scores.map((s, idx) => ({
    wave: idx + 1,
    score: s,
    chain: Math.min(8, idx + 2),
    maxChain: 8,
    grazeCount: 4 * (idx + 1),
    cleaveCount: 3 * (idx + 1),
    biome: (idx + 1) % 5 === 0 ? 'furnace' : 'ivory',
  }));

  state.player.x = 310;
  state.player.y = 390;
  state.player.aimAngle = -0.5;
  state.bell.x = 408;
  state.bell.y = 308;

  state.enemies.push(
    makeEnemy(state, 'lancer', 'VOLT LANCER', 170, 310, 17, 3, 0.52, {
      telegraphTimer: 0.08,
      telegraphDuration: 0.68,
      railAngle: Math.atan2(390 - 310, 310 - 170),
    }),
    makeEnemy(state, 'skitter', 'SKITTER PIN', 228, 512, 15, 2, -0.9),
    makeEnemy(state, 'ward', 'MIRROR WARD', 425, 215, 20, 4, 2.1)
  );

  state.mortars.push({
    id: state.nextEntityId++,
    x: 418,
    y: 492,
    radius: 54,
    elapsed: 0.66,
    fuse: 1.05,
    rotOffset: 0.4,
    grazeCooldown: 0,
    ownerName: 'SHARD MORTAR',
  });

  emitShockwaveRing(state, 310, 390, 88, '#F02835');
  emitImpactBurst(state, 310, 390, '#F02835', 16);

  state.fatalReport = {
    killerName: 'VOLT LANCER',
    attackLabel: 'TELEGRAPHED BEAM DASH',
    timingNote: '0.08s LATE',
    hitX: 310,
    hitY: 390,
    sourceX: 170,
    sourceY: 310,
    wave: 8,
    score: 62400,
    maxChain: 8,
    grazeCount: 34,
    cleaveCount: 29,
    nearestThreatLabel: 'VOLT LANCER',
  };
}

function makeEnemy(state, type, displayName, x, y, radius, hp, facingAngle, extra = {}) {
  return {
    id: state.nextEntityId++,
    type,
    displayName,
    x,
    y,
    vx: 0,
    vy: 0,
    radius,
    hp,
    maxHp: hp,
    speed: 120,
    facingAngle,
    actionTimer: 1.2,
    telegraphTimer: 0,
    telegraphDuration: 0.68,
    railAngle: facingAngle,
    outerHitCooldown: 0,
    hitFlashTimer: 0,
    shieldFlashTimer: 0,
    grazeCooldown: 0,
    phaseOffset: 0,
    ...extra,
  };
}

function emitShowcaseSparkFan(state, x, y, color, count, spreadSec = 0.085) {
  const startIdx = state.vfx.sparks.length;
  emitImpactBurst(state, x, y, color, count);
  for (let i = startIdx; i < state.vfx.sparks.length; i += 1) {
    const spark = state.vfx.sparks[i];
    spark.x += spark.vx * spreadSec;
    spark.y += spark.vy * spreadSec;
  }
}

function makeProjectile(state, x, y, vx, vy, radius, ownerName, label) {
  return {
    id: state.nextEntityId++,
    x,
    y,
    vx,
    vy,
    radius,
    life: 1.8,
    grazeCooldown: 0,
    ownerName,
    label,
  };
}

function makeShard(state, x, y) {
  return {
    id: state.nextEntityId++,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 8,
    life: 3.8,
    maxLife: 4.2,
  };
}

// Print-Arcade Risograph entities: Tether & Bell, Striker, 4 enemies, Boss Kiln, and VFX.
import { COMBAT_TUNING } from './config.js';

const SPRITE_SCALE = 1.25;

export function renderTetherAndBell(ctx, state) {
  const { player, bell, vfx } = state;

  // 1. Active & fading tapered golden Snap-Reel cleave wakes.
  for (const corridor of vfx.cleaveCorridors) {
    const alpha = clamp(corridor.life / Math.max(0.01, corridor.maxLife), 0, 1);
    drawCleaveCorridor(ctx, corridor.x1, corridor.y1, corridor.x2, corridor.y2, corridor.width, alpha, corridor.overdrive);
  }

  // 2. Live snap wake when snapping, with articulated brass chain ALWAYS rendered on top.
  if (bell.state === 'snapping') {
    drawCleaveCorridor(ctx, bell.snapOriginX, bell.snapOriginY, player.x, player.y, bell.cleaveWidth, 0.85, state.chain >= 8);
  }
  drawArticulatedChain(ctx, player.x, player.y, bell.x, bell.y, state.chain >= 8);

  // 3. Ribbed Brass Bell with 2.5D tabletop ground shadow, gold radial halo, and Overdrive aura.
  const isOverdrive = state.chain >= 8 || bell.cleaveActiveTimer > 0;
  const bellAngle = Math.atan2(bell.y - player.y, bell.x - player.x) + Math.PI * 0.5;
  const r = (bell.radius || COMBAT_TUNING.bellRadius) * SPRITE_SCALE;

  drawGroundShadow(ctx, bell.x, bell.y, r * 1.06, r * 0.62);

  ctx.save();
  ctx.translate(bell.x, bell.y);

  ctx.fillStyle = 'rgba(255, 224, 130, 0.42)';
  ctx.beginPath();
  ctx.arc(0, 0, r + 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFE082';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
  ctx.stroke();

  if (isOverdrive) {
    ctx.strokeStyle = '#FFB703';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 11.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.rotate(bellAngle);
  drawInkStampedShape(ctx, drawBellShape, r, isOverdrive ? '#FFE082' : '#FFB703', 3.6);

  // Ribbed bell bands and clapper.
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-r * 0.65, 2.5);
  ctx.lineTo(r * 0.65, 2.5);
  ctx.moveTo(-r * 0.82, 8.5);
  ctx.lineTo(r * 0.82, 8.5);
  ctx.stroke();

  ctx.fillStyle = '#FFE082';
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.3, 4.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F02835';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, r * 0.72, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function renderStrikerSprite(ctx, state) {
  const { player } = state;
  const r = player.radius * SPRITE_SCALE;
  const isFurnace = state.biome === 'furnace';

  // Cobalt Graze-Dash ghost silhouettes.
  for (const ghost of player.ghostTrail) {
    const alpha = clamp(ghost.life / Math.max(0.01, ghost.maxLife), 0, 1) * 0.45;
    ctx.save();
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = isFurnace ? '#5CE1FF' : '#1D6BFF';
    drawStrikerBodyPath(ctx, 0, 0, r);
    ctx.fill();
    ctx.strokeStyle = isFurnace ? '#FFFFFF' : '#60A5FA';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  drawGroundShadow(ctx, player.x, player.y, r * 1.08, r * 0.62);

  ctx.save();
  ctx.translate(player.x, player.y);

  if (isFurnace) {
    ctx.fillStyle = 'rgba(92, 225, 255, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5CE1FF';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (player.isDashing) {
    ctx.strokeStyle = isFurnace ? '#FFFFFF' : '#60A5FA';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
    ctx.stroke();
  }

  const blink = player.invulnTimer > 0 && !player.isDashing && Math.floor(state.elapsedTime * 18) % 2 === 1;
  if (blink) {
    ctx.globalAlpha = 0.52;
  }

  ctx.rotate(player.aimAngle);
  drawInkStampedShape(ctx, (c, ox, oy, rad) => drawScarfPath(c, ox - 6, oy, rad), r, isFurnace ? '#5CE1FF' : '#60A5FA', 3.4);
  drawInkStampedShape(ctx, drawStrikerBodyPath, r, '#1D6BFF', 3.8);

  // Crisp white inner rim detail + visor + directional aim pips.
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r * 0.82, 0);
  ctx.lineTo(-r * 0.35, -r * 0.68);
  ctx.moveTo(r * 0.82, 0);
  ctx.lineTo(-r * 0.35, r * 0.68);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(r * 0.72, 0);
  ctx.lineTo(1, -7.8);
  ctx.lineTo(3.5, 0);
  ctx.lineTo(1, 7.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isFurnace ? '#5CE1FF' : '#60A5FA';
  ctx.beginPath();
  ctx.arc(r + 8, 0, 3, 0, Math.PI * 2);
  ctx.arc(r + 15, 0, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderEnemySprites(ctx, state) {
  // Render active projectiles with crisp comic ink outlines.
  for (const proj of state.projectiles) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    const angle = Math.atan2(proj.vy, proj.vx);
    ctx.rotate(angle);

    ctx.fillStyle = '#14161F';
    ctx.beginPath();
    ctx.ellipse(2, 2, proj.radius + 3, proj.radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F02835';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, proj.radius + 3, proj.radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.arc(1.5, 0, proj.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const enemy of state.enemies) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    drawGroundShadow(ctx, 0, 0, enemy.radius * SPRITE_SCALE * 1.05, enemy.radius * SPRITE_SCALE * 0.62);
    drawSingleEnemy(ctx, enemy);
    if (enemy.hp < enemy.maxHp) {
      drawMiniHpPips(ctx, 0, enemy.radius * SPRITE_SCALE + 10, enemy.hp, enemy.maxHp);
    }
    ctx.restore();
  }
}

export function renderClockworkKiln(ctx, state) {
  const boss = state.boss;
  if (!boss) return;

  const flash = boss.hitFlashTimer > 0;
  const r = boss.coreRadius;
  const plateR = boss.plateRadius;

  ctx.save();
  ctx.translate(boss.x, boss.y);
  drawGroundShadow(ctx, 0, 0, plateR + 12, (plateR + 12) * 0.56);

  // Toothed outer crimson-and-brass furnace gear ring.
  ctx.save();
  ctx.rotate(-boss.plateAngle * 0.5);
  drawInkStampedShape(
    ctx,
    (c, ox, oy, rad) => drawGearRingPath(c, ox, oy, rad, rad - 8, 12),
    r + 14,
    flash ? '#FFE082' : '#A81420',
    3.6
  );

  // Radial ember vents around the gear ring.
  for (let i = 0; i < 8; i += 1) {
    const va = (i * Math.PI) / 4;
    ctx.save();
    ctx.rotate(va);
    ctx.fillStyle = boss.phase === 2 ? '#FFE082' : '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2;
    ctx.fillRect(r - 7, -3.5, 11, 7);
    ctx.strokeRect(r - 7, -3.5, 11, 7);
    ctx.restore();
  }
  ctx.restore();

  // 4 rotating mechanical clamp arms holding notched brass armor plates.
  for (let i = 0; i < 4; i += 1) {
    const a = boss.plateAngle + (i * Math.PI) / 2;
    ctx.save();
    ctx.rotate(a);

    // Mechanical clamp arm strut.
    ctx.fillStyle = '#F02835';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.6;
    ctx.fillRect(r * 0.55, -7, plateR - r * 0.55 - 8, 14);
    ctx.strokeRect(r * 0.55, -7, plateR - r * 0.55 - 8, 14);

    // Clamp jaw pincers gripping the brass armor plate.
    ctx.fillStyle = '#14161F';
    ctx.fillRect(plateR - 13 + 3, -16 + 3, 20, 32);

    ctx.fillStyle = flash ? '#FFFFFF' : '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 3.2;
    ctx.fillRect(plateR - 13, -16, 20, 32);
    ctx.strokeRect(plateR - 13, -16, 20, 32);

    ctx.fillStyle = '#FFE082';
    ctx.fillRect(plateR - 10, -12, 6, 24);

    ctx.fillStyle = '#14161F';
    ctx.beginPath();
    ctx.arc(plateR + 1, -10, 2.2, 0, Math.PI * 2);
    ctx.arc(plateR + 1, 10, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pulsing incandescent furnace core.
  const pulse = 1 + Math.sin(state.elapsedTime * 8) * 0.08;
  ctx.fillStyle = boss.phase === 2 ? '#FF6B5B' : '#F02835';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(0, 0, (r - 8) * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FFB703';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, (r - 15) * pulse, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFE082';
  ctx.beginPath();
  ctx.arc(0, 0, 10.5 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderVfxParticles(ctx, state) {
  const { rings, sparks } = state.vfx;

  for (const ring of rings) {
    const alpha = clamp(ring.life / Math.max(0.01, ring.maxLife), 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = (ring.lineWidth || 4) + 2;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = ring.color || '#FFB703';
    ctx.lineWidth = ring.lineWidth || 4;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const spark of sparks) {
    const alpha = clamp(spark.life / Math.max(0.01, spark.maxLife), 0, 1);
    const sz = spark.size * (0.45 + alpha * 0.55);
    ctx.save();
    ctx.translate(spark.x, spark.y);
    ctx.rotate(Math.atan2(spark.vy, spark.vx));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = spark.color || '#FFB703';
    ctx.strokeStyle = spark.strokeColor || '#14161F';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-sz, -sz * 0.55, sz * 2, sz * 1.1);
    ctx.strokeRect(-sz, -sz * 0.55, sz * 2, sz * 1.1);
    ctx.restore();
  }
}

function drawSingleEnemy(ctx, enemy) {
  const r = enemy.radius * SPRITE_SCALE;
  const flash = enemy.hitFlashTimer > 0;

  if (enemy.type === 'skitter') {
    ctx.rotate(enemy.facingAngle);
    drawInkStampedShape(ctx, drawSkitterPath, r, flash ? '#FFE082' : '#F02835', 3.5);

    // Toothed brass inner collar + bright center pin rivet.
    drawGearCollar(ctx, 0, 0, r * 0.44, 6, '#FFB703');
    ctx.fillStyle = '#FFE082';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (enemy.type === 'lancer') {
    const charging = enemy.telegraphTimer > 0;
    ctx.rotate(charging ? enemy.railAngle : enemy.facingAngle);
    drawInkStampedShape(ctx, drawLancerPath, r, flash ? '#FFE082' : '#F02835', 3.5);

    // Brass central spine.
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2;
    drawPolyPoints(ctx, 0, 0, [[r * 0.42, 0], [0, -4.5], [-r * 0.56, 0], [0, 4.5]]);
    ctx.fill();
    ctx.stroke();

    // Glowing charge tips on split forward prongs.
    const tipColor = charging ? '#FFFFFF' : '#FFE082';
    for (const py of [-r * 0.31, r * 0.31]) {
      ctx.fillStyle = tipColor;
      ctx.strokeStyle = '#14161F';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(r * 1.14, py, charging ? 3.8 : 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (enemy.type === 'mortar') {
    // Heavy octagonal armored kiln-turret + beveled ribs + 4 notched brass ember vents.
    drawInkStampedShape(ctx, (c, ox, oy, rad) => drawPolygonPath(c, ox, oy, rad, 8, Math.PI / 8), r, flash ? '#FFE082' : '#A81420', 3.6);

    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.rotate(Math.PI / 4 + (i * Math.PI) / 2);
      ctx.fillStyle = '#FFB703';
      ctx.strokeStyle = '#14161F';
      ctx.lineWidth = 2;
      ctx.fillRect(r * 0.52, -4, r * 0.34, 8);
      ctx.strokeRect(r * 0.52, -4, r * 0.34, 8);
      ctx.restore();

      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillStyle = '#F02835';
      ctx.strokeStyle = '#14161F';
      ctx.lineWidth = 2;
      ctx.fillRect(r * 0.44, -3.5, r * 0.38, 7);
      ctx.strokeRect(r * 0.44, -3.5, r * 0.38, 7);
      ctx.restore();
    }

    // Glowing concentric inner mortar core.
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F02835';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Mirror Ward: crescent cobalt-armored shield-beetle guarding segmented vermilion rear core.
  ctx.rotate(enemy.facingAngle);
  drawInkStampedShape(ctx, drawWardBodyPath, r, flash ? '#FFE082' : '#F02835', 3.6);

  // Segmented rear core glow ribs.
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, -r * 0.56);
  ctx.lineTo(-r * 0.25, r * 0.56);
  ctx.stroke();

  ctx.fillStyle = '#FF6B5B';
  ctx.beginPath();
  ctx.arc(-r * 0.42, 0, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Crescent cobalt-armored front shield prow with specular arc + brass rivets.
  for (const [col, lw] of [['#14161F', 12.5], [enemy.shieldFlashTimer > 0 ? '#FFFFFF' : '#1D6BFF', 7]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r + 2.5, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
  }

  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r + 4, -Math.PI * 0.34, Math.PI * 0.26);
  ctx.stroke();

  for (const ang of [-0.92, 0, 0.92]) {
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * (r + 2.5), Math.sin(ang) * (r + 2.5), 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawInkStampedShape(ctx, pathFn, r, fillColor, lineWidth) {
  ctx.fillStyle = '#14161F';
  pathFn(ctx, 3, 3, r);
  ctx.fill();
  ctx.fillStyle = fillColor;
  pathFn(ctx, 0, 0, r);
  ctx.fill();
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawCleaveCorridor(ctx, x1, y1, x2, y2, width, alpha, overdrive) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;

  const nx = -dy / len;
  const ny = dx / len;
  const w1 = width * 0.68;
  const w2 = Math.max(6, width * 0.14);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';

  // Tapered semi-translucent golden wake (wider at snapOrigin, tapering toward player).
  ctx.fillStyle = overdrive ? 'rgba(255, 224, 130, 0.36)' : 'rgba(255, 183, 3, 0.28)';
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
  ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
  ctx.lineTo(x2 - nx * w2, y2 - ny * w2);
  ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = overdrive ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 224, 130, 0.36)';
  ctx.beginPath();
  ctx.moveTo(x1 + nx * (w1 * 0.55), y1 + ny * (w1 * 0.55));
  ctx.lineTo(x2 + nx * (w2 * 0.55), y2 + ny * (w2 * 0.55));
  ctx.lineTo(x2 - nx * (w2 * 0.55), y2 - ny * (w2 * 0.55));
  ctx.lineTo(x1 - nx * (w1 * 0.55), y1 - ny * (w1 * 0.55));
  ctx.closePath();
  ctx.fill();

  // Crisp #FFB703 outer slash edges.
  ctx.strokeStyle = '#FFB703';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
  ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
  ctx.moveTo(x1 - nx * w1, y1 - ny * w1);
  ctx.lineTo(x2 - nx * w2, y2 - ny * w2);
  ctx.stroke();

  // 3 dynamic white/gold kinetic slash lines along the wake.
  const streaks = [
    [-0.38, '#FFE082', 2.2],
    [0, '#FFFFFF', 2.8],
    [0.38, '#FFE082', 2.2],
  ];
  for (const [frac, col, lw] of streaks) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 * frac, y1 + ny * w1 * frac);
    ctx.lineTo(x2 + nx * w2 * frac, y2 + ny * w2 * frac);
    ctx.stroke();
  }
  ctx.restore();
}

function drawArticulatedChain(ctx, x1, y1, x2, y2, overdrive) {
  const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
  const links = Math.max(5, Math.floor(dist / 16));
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.fillStyle = overdrive ? '#FFE082' : '#FFB703';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.2;

  for (let i = 1; i < links; i += 1) {
    const t = i / links;
    ctx.save();
    ctx.translate(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, i % 2 === 0 ? 3.5 : 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawBellShape(ctx, ox, oy, r) {
  ctx.beginPath();
  ctx.moveTo(ox - r * 0.45, oy - r * 0.8);
  ctx.quadraticCurveTo(ox, oy - r * 1.05, ox + r * 0.45, oy - r * 0.8);
  ctx.lineTo(ox + r * 0.72, oy + r * 0.28);
  ctx.lineTo(ox + r * 0.95, oy + r * 0.62);
  ctx.lineTo(ox - r * 0.95, oy + r * 0.62);
  ctx.lineTo(ox - r * 0.72, oy + r * 0.28);
  ctx.closePath();
}

function drawStrikerBodyPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [[r + 3, 0], [-r * 0.55, -r * 0.92], [-r * 0.88, 0], [-r * 0.55, r * 0.92]]);
}

function drawScarfPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [[0, -5], [-r * 1.4, -9], [-r * 0.95, 0], [-r * 1.4, 9], [0, 5]]);
}

function drawGroundShadow(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 22, 31, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 11, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGearCollar(ctx, ox, oy, r, teeth, fillColor) {
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2;
  drawGearRingPath(ctx, ox, oy, r + 2.5, r - 1.5, teeth);
  ctx.fill();
  ctx.stroke();
}

function drawGearRingPath(ctx, ox, oy, outerR, innerR, teeth) {
  const steps = teeth * 4;
  ctx.beginPath();
  for (let i = 0; i < steps; i += 1) {
    const a = (i * Math.PI * 2) / steps;
    const rad = i % 4 < 2 ? outerR : innerR;
    const px = ox + Math.cos(a) * rad;
    const py = oy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSkitterPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [
    [r + 5, 0],
    [r * 0.25, -r * 0.42],
    [r * 0.08, -r * 1.06],
    [-r * 0.45, -r * 0.56],
    [-r * 0.98, -r * 0.88],
    [-r * 0.55, 0],
    [-r * 0.98, r * 0.88],
    [-r * 0.45, r * 0.56],
    [r * 0.08, r * 1.06],
    [r * 0.25, r * 0.42],
  ]);
}

function drawLancerPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [
    [r * 1.24, -r * 0.34],
    [r * 0.16, -r * 0.62],
    [-r * 0.92, -r * 0.94],
    [-r * 0.54, -r * 0.24],
    [-r * 0.88, 0],
    [-r * 0.54, r * 0.24],
    [-r * 0.92, r * 0.94],
    [r * 0.16, r * 0.62],
    [r * 1.24, r * 0.34],
    [r * 0.45, 0],
  ]);
}

function drawWardBodyPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [
    [r * 0.72, -r * 0.58],
    [-r * 0.18, -r * 0.84],
    [-r * 1.08, -r * 0.94],
    [-r * 0.74, -r * 0.32],
    [-r * 0.96, 0],
    [-r * 0.74, r * 0.32],
    [-r * 1.08, r * 0.94],
    [-r * 0.18, r * 0.84],
    [r * 0.72, r * 0.58],
  ]);
}

function drawPolyPoints(ctx, ox, oy, pts) {
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(ox + px, oy + py);
    else ctx.lineTo(ox + px, oy + py);
  });
  ctx.closePath();
}

function drawPolygonPath(ctx, ox, oy, r, sides, rotOffset) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = rotOffset + (i * Math.PI * 2) / sides;
    const px = ox + Math.cos(a) * r;
    const py = oy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawMiniHpPips(ctx, x, y, hp, maxHp) {
  const w = 8;
  const gap = 3;
  const totalW = maxHp * w + (maxHp - 1) * gap;
  const startX = x - totalW * 0.5;
  for (let i = 0; i < maxHp; i += 1) {
    ctx.fillStyle = i < hp ? '#F02835' : '#262C40';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 1.5;
    ctx.fillRect(startX + i * (w + gap), y, w, 4.5);
    ctx.strokeRect(startX + i * (w + gap), y, w, 4.5);
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

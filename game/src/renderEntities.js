// Print-Arcade Risograph entities, 3 bosses, roster icons, and shared Canvas2D helpers.
import { ARENA_CONFIG, BIOME_PALETTES, COMBAT_TUNING, clamp, pointToSegmentDist } from './config.js';

const S = 1.25;
const FONT = 'system-ui, sans-serif';

export function renderTetherAndBell(ctx, state) {
  const { player, bell, vfx } = state;
  const over = state.chain >= 8;

  for (const c of vfx.cleaveCorridors) {
    drawCleaveCorridor(ctx, c.x1, c.y1, c.x2, c.y2, c.width, clamp(c.life / Math.max(0.01, c.maxLife), 0, 1), c.overdrive);
  }
  if (bell.state === 'snapping') {
    drawCleaveCorridor(ctx, bell.snapOriginX, bell.snapOriginY, player.x, player.y, bell.cleaveWidth, 0.85, over);
  }
  drawArticulatedChain(ctx, player.x, player.y, bell.x, bell.y, over);

  const isOver = over || bell.cleaveActiveTimer > 0;
  const r = (bell.radius || COMBAT_TUNING.bellRadius) * S;
  drawGroundShadow(ctx, bell.x, bell.y, r * 1.06, r * 0.62);

  ctx.save();
  ctx.translate(bell.x, bell.y);
  fillCircle(ctx, 0, 0, r + 13, 'rgba(255, 224, 130, 0.42)');
  strokeCircle(ctx, 0, 0, r + 5.5, '#FFE082', 2.6);
  if (isOver) {
    ctx.setLineDash([7, 5]);
    strokeCircle(ctx, 0, 0, r + 11.5, '#FFB703', 3.4);
    ctx.setLineDash([]);
  }
  ctx.rotate(Math.atan2(bell.y - player.y, bell.x - player.x) + Math.PI * 0.5);
  drawInkStampedShape(ctx, drawBellShape, r, isOver ? '#FFE082' : '#FFB703', 3.6);
  drawLine(ctx, -r * 0.65, 2.5, r * 0.65, 2.5, '#B45309', 2.5);
  drawLine(ctx, -r * 0.82, 8.5, r * 0.82, 8.5, '#B45309', 2.5);
  fillCircle(ctx, -r * 0.25, -r * 0.3, 4.8, '#FFE082');
  fillStrokeCircle(ctx, 0, r * 0.72, 5.4, '#F02835', 2.4);
  ctx.restore();
}

export function renderStrikerSprite(ctx, state) {
  const { player } = state;
  const r = player.radius * S;
  const isDark = Boolean((BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory).dark);
  const accent = isDark ? '#5CE1FF' : '#60A5FA';

  for (const g of player.ghostTrail) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);
    ctx.globalAlpha = clamp(g.life / Math.max(0.01, g.maxLife), 0, 1) * 0.45;
    ctx.fillStyle = isDark ? '#5CE1FF' : '#1D6BFF';
    ctx.strokeStyle = isDark ? '#FFFFFF' : '#60A5FA';
    ctx.lineWidth = 2.4;
    drawStrikerBodyPath(ctx, 0, 0, r);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawGroundShadow(ctx, player.x, player.y, r * 1.08, r * 0.62);
  ctx.save();
  ctx.translate(player.x, player.y);

  if (isDark) {
    fillCircle(ctx, 0, 0, r + 12, 'rgba(92, 225, 255, 0.36)');
    strokeCircle(ctx, 0, 0, r + 7, '#5CE1FF', 3.2);
    strokeCircle(ctx, 0, 0, r + 4, '#FFFFFF', 1.8);
  }
  if (player.isDashing) strokeCircle(ctx, 0, 0, r + 11, isDark ? '#FFFFFF' : '#60A5FA', 3.2);
  if (player.invulnTimer > 0 && !player.isDashing && Math.floor(state.elapsedTime * 18) % 2 === 1) ctx.globalAlpha = 0.52;

  ctx.rotate(player.aimAngle);
  drawInkStampedShape(ctx, (c, ox, oy, rad) => drawPolyPoints(c, ox - 6, oy, [[0, -5], [-rad * 1.4, -9], [-rad * 0.95, 0], [-rad * 1.4, 9], [0, 5]]), r, accent, 3.4);
  drawInkStampedShape(ctx, drawStrikerBodyPath, r, '#1D6BFF', 3.8);
  drawLine(ctx, r * 0.82, 0, -r * 0.35, -r * 0.68, '#FFFFFF', 2);
  drawLine(ctx, r * 0.82, 0, -r * 0.35, r * 0.68, '#FFFFFF', 2);
  fillStrokePoly(ctx, 0, 0, [[r * 0.72, 0], [1, -7.8], [3.5, 0], [1, 7.8]], '#FFFFFF', 2.4);
  fillCircle(ctx, r + 8, 0, 3, accent);
  fillCircle(ctx, r + 15, 0, 2, accent);
  ctx.restore();
}

export function renderEnemySprites(ctx, state) {
  for (const proj of state.projectiles) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(Math.atan2(proj.vy, proj.vx));
    for (const [ox, fill, stroke] of [[2, '#14161F', null], [0, '#F02835', '#14161F']]) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(ox, ox, proj.radius + 3, proj.radius * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.8;
        ctx.stroke();
      }
    }
    fillCircle(ctx, 1.5, 0, proj.radius * 0.42, '#FFE082');
    ctx.restore();
  }

  const isDark = Boolean((BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory).dark);
  const tagged = new Set();

  for (const enemy of state.enemies) {
    const r = enemy.radius * S * (enemy.type === 'skitter' ? 1.2 : 1);
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    drawGroundShadow(ctx, 0, 0, r * 1.05, r * 0.62);
    drawSingleEnemy(ctx, enemy);
    if (enemy.hp < enemy.maxHp) {
      const sx = -(enemy.maxHp * 11 - 3) * 0.5;
      for (let i = 0; i < enemy.maxHp; i += 1) {
        fillStrokeRect(ctx, sx + i * 11, r + 10, 8, 4.5, i < enemy.hp ? '#F02835' : '#262C40', '#14161F', 1.5);
      }
    }
    ctx.restore();

    if (enemy.hp === enemy.maxHp && !tagged.has(enemy.type) && Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y) >= 112 && !isEnemyInSnapCorridor(state, enemy)) {
      tagged.add(enemy.type);
      drawArchetypeTag(ctx, enemy, r, isDark);
    }
  }

  drawLockedThreatCountdown(ctx, state);
}

export function renderClockworkKiln(ctx, state) {
  const boss = state.boss;
  if (!boss) return;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  drawGroundShadow(ctx, 0, 0, boss.plateRadius + 12, (boss.plateRadius + 12) * 0.56);
  drawBossBody(ctx, boss, state.elapsedTime);
  ctx.restore();
}

export function drawRosterIcon(ctx, kind, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'pendulum' || kind === 'kiln' || kind === 'carillon') {
    ctx.scale(scale * 0.34, scale * 0.34);
    drawBossBody(ctx, { bossKind: kind, coreRadius: 30, plateRadius: 50, phase: 1, plateAngle: 0.32, hitFlashTimer: 0 }, 0.25);
  } else {
    ctx.scale(scale * 0.88, scale * 0.88);
    drawSingleEnemy(ctx, { type: kind, radius: 14, facingAngle: -0.35, railAngle: -0.35, telegraphTimer: 0, hitFlashTimer: 0, shieldFlashTimer: 0 });
  }
  ctx.restore();
}

export function renderVfxParticles(ctx, state) {
  for (const ring of state.vfx.rings) {
    const lw = ring.lineWidth || 4;
    ctx.save();
    ctx.globalAlpha = clamp(ring.life / Math.max(0.01, ring.maxLife), 0, 1);
    strokeCircle(ctx, ring.x, ring.y, ring.radius, '#14161F', lw + 2);
    strokeCircle(ctx, ring.x, ring.y, ring.radius, ring.color || '#FFB703', lw);
    ctx.restore();
  }

  for (const spark of state.vfx.sparks) {
    const alpha = clamp(spark.life / Math.max(0.01, spark.maxLife), 0, 1);
    const sz = spark.size * (0.45 + alpha * 0.55);
    ctx.save();
    ctx.translate(spark.x, spark.y);
    ctx.rotate(Math.atan2(spark.vy, spark.vx));
    ctx.globalAlpha = alpha;
    fillStrokeRect(ctx, -sz, -sz * 0.55, sz * 2, sz * 1.1, spark.color || '#FFB703', spark.strokeColor || '#14161F', 1.8);
    ctx.restore();
  }
}

export function drawBellShape(ctx, ox, oy, r) {
  ctx.beginPath();
  ctx.moveTo(ox - r * 0.45, oy - r * 0.8);
  ctx.quadraticCurveTo(ox, oy - r * 1.05, ox + r * 0.45, oy - r * 0.8);
  ctx.lineTo(ox + r * 0.72, oy + r * 0.28);
  ctx.lineTo(ox + r * 0.95, oy + r * 0.62);
  ctx.lineTo(ox - r * 0.95, oy + r * 0.62);
  ctx.lineTo(ox - r * 0.72, oy + r * 0.28);
  ctx.closePath();
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawBox(ctx, rect, fill, stroke, lineWidth, radius) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.fill();
  ctx.stroke();
}

export function drawShadowCard(ctx, rect, fill, stroke, lineWidth, radius, offset) {
  ctx.fillStyle = '#14161F';
  drawRoundedRect(ctx, rect.x + offset, rect.y + offset, rect.w, rect.h, radius);
  ctx.fill();
  drawBox(ctx, rect, fill, stroke, lineWidth, radius);
}

export function drawBubbleBox(ctx, bx, by, bw, bh, rad, tailLeftX, tailTipX, tailTipY, tailRightX) {
  const trace = (ox, oy) => {
    drawRoundedRect(ctx, bx + ox, by + oy, bw, bh, rad);
    ctx.moveTo(tailLeftX + ox, by + bh + oy - 2);
    ctx.lineTo(tailTipX + ox, tailTipY + oy);
    ctx.lineTo(tailRightX + ox, by + bh + oy - 2);
  };
  ctx.fillStyle = '#14161F';
  trace(3, 3);
  ctx.fill();
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  trace(0, 0);
  ctx.stroke();
  ctx.fillStyle = '#FDF8EC';
  trace(0, 0);
  ctx.fill();
}

export function drawPolygonPath(ctx, ox, oy, r, sides, rotOffset) {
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

export function drawPolyPoints(ctx, ox, oy, pts) {
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(ox + px, oy + py);
    else ctx.lineTo(ox + px, oy + py);
  });
  ctx.closePath();
}

export function drawLine(ctx, x1, y1, x2, y2, stroke, lw) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function fillCircle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function strokeCircle(ctx, x, y, r, stroke, lw) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

export function fillStrokeCircle(ctx, x, y, r, fill, lw) {
  fillCircle(ctx, x, y, r, fill);
  strokeCircle(ctx, x, y, r, '#14161F', lw);
}

export function fillStrokePoly(ctx, ox, oy, pts, fill, lw, stroke = '#14161F') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  drawPolyPoints(ctx, ox, oy, pts);
  ctx.fill();
  ctx.stroke();
}

export function drawLabel(ctx, text, x, y, size, fill, align = 'center', weight = 900, family = FONT) {
  ctx.fillStyle = fill;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function textWidth(ctx, text, size, weight = 900) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  return ctx.measureText(text).width;
}

export function formatPoints(score) {
  return Math.max(0, Math.floor(score || 0)).toLocaleString('en-US');
}

function drawBossBody(ctx, boss, elapsed) {
  const flash = boss.hitFlashTimer > 0;
  const r = boss.coreRadius;
  const plateR = boss.plateRadius;
  const kind = boss.bossKind || 'kiln';

  if (kind === 'pendulum') {
    for (const baseAng of [0, Math.PI]) {
      ctx.lineCap = 'round';
      for (const [col, lw] of [['#14161F', 13], [flash ? '#FFFFFF' : '#FFB703', 7.5]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(0, 0, plateR, baseAng - 0.68, baseAng + 0.68);
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.rotate(Math.sin(elapsed * 3.2) * 0.48);
    fillStrokeRect(ctx, -5, -plateR * 0.85, 10, plateR * 1.72, '#D9A73B', '#14161F', 2.4);
    fillStrokeCircle(ctx, 0, plateR * 0.82, 14, flash ? '#FFFFFF' : '#FFB703', 3);
    fillStrokeCircle(ctx, 0, -plateR * 0.82, 9, '#F02835', 2.4);
    ctx.restore();
    drawInkStampedShape(ctx, (c, ox, oy, rad) => drawGearRingPath(c, ox, oy, rad, rad - 7, 10), r + 8, flash ? '#FFE082' : '#B45309', 3.4);
    drawBossCoreEye(ctx, r - 6, boss.phase, elapsed);
    return;
  }

  if (kind === 'carillon') {
    strokeCircle(ctx, 0, 0, plateR + 2, '#FFE082', 2.4);
    strokeCircle(ctx, 0, 0, plateR - 8, '#14161F', 8);
    strokeCircle(ctx, 0, 0, plateR - 8, '#FFB703', 4);
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate(boss.plateAngle * 0.65 + (i * Math.PI) / 3);
      fillStrokeRect(ctx, r * 0.45, -4, plateR - r * 0.45 - 6, 8, '#F02835', '#14161F', 2.2);
      ctx.translate(plateR + 2, 0);
      ctx.rotate(Math.PI * 0.5);
      drawInkStampedShape(ctx, drawBellShape, 13, flash ? '#FFFFFF' : '#FFB703', 2.6);
      ctx.restore();
    }
    drawInkStampedShape(ctx, (c, ox, oy, rad) => drawPolygonPath(c, ox, oy, rad, 6, boss.plateAngle * 0.5), r + 9, flash ? '#FFE082' : '#A81420', 3.4);
    drawBossCoreEye(ctx, r - 6, boss.phase, elapsed);
    return;
  }

  ctx.save();
  fillCircle(ctx, 0, 0, plateR + 22, 'rgba(255, 86, 36, 0.32)');
  ctx.setLineDash([10, 7]);
  strokeCircle(ctx, 0, 0, plateR + 14, '#FFB703', 2.6);
  ctx.setLineDash([]);
  ctx.rotate(-boss.plateAngle * 0.5);
  drawInkStampedShape(ctx, (c, ox, oy, rad) => drawGearRingPath(c, ox, oy, rad, rad - 11, 14), r + 22, flash ? '#FFE082' : '#B91C1C', 4.8);
  for (let i = 0; i < 8; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    fillStrokeRect(ctx, r - 8, -4.5, 16, 9, boss.phase >= 2 ? '#FFE082' : '#FFB703', '#14161F', 2.5);
    ctx.restore();
  }
  ctx.restore();

  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate(boss.plateAngle + (i * Math.PI) / 2);
    fillStrokeRect(ctx, r * 0.52, -9, plateR - r * 0.52 - 8, 18, '#F02835', '#14161F', 3.2);
    ctx.fillStyle = '#14161F';
    ctx.fillRect(plateR - 12, -18, 26, 44);
    fillStrokeRect(ctx, plateR - 16, -22, 26, 44, flash ? '#FFFFFF' : '#FFB703', '#14161F', 4);
    ctx.fillStyle = '#FFE082';
    ctx.fillRect(plateR - 12, -16, 8, 32);
    fillCircle(ctx, plateR + 2, -14, 3, '#14161F');
    fillCircle(ctx, plateR + 2, 14, 3, '#14161F');
    ctx.restore();
  }
  drawBossCoreEye(ctx, r - 6, boss.phase, elapsed);
}

function drawBossCoreEye(ctx, rad, phase, elapsed) {
  const pulse = 1 + Math.sin(elapsed * 8) * 0.08;
  fillStrokeCircle(ctx, 0, 0, rad * pulse, phase >= 2 ? '#FF6B5B' : '#F02835', 4);
  strokeCircle(ctx, 0, 0, Math.max(4, (rad - 9) * pulse), '#FFB703', 3.5);
  fillCircle(ctx, 0, 0, rad * 0.42 * pulse, '#FFE082');
  fillCircle(ctx, 0, 0, rad * 0.22 * pulse, '#FFFFFF');
}

function drawSingleEnemy(ctx, enemy) {
  const r = enemy.radius * S * (enemy.type === 'skitter' ? 1.2 : 1);
  const flash = enemy.hitFlashTimer > 0;

  if (enemy.type === 'skitter') {
    ctx.rotate(enemy.facingAngle);
    drawInkStampedShape(ctx, drawSkitterPath, r, flash ? '#FFE082' : '#F02835', 3.8);
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.5;
    drawGearRingPath(ctx, 0, 0, r * 0.44 + 2.5, r * 0.44 - 1.5, 6);
    ctx.fill();
    ctx.stroke();
    fillStrokeCircle(ctx, 0, 0, 4.8, '#FFE082', 2.5);
    return;
  }

  if (enemy.type === 'lancer') {
    const charging = enemy.telegraphTimer > 0;
    ctx.rotate(charging ? enemy.railAngle : enemy.facingAngle);
    drawInkStampedShape(ctx, drawLancerPath, r, flash ? '#FFE082' : '#F02835', 3.8);
    fillStrokePoly(ctx, 0, 0, [[r * 0.42, 0], [0, -4.5], [-r * 0.56, 0], [0, 4.5]], '#FFB703', 2.5);
    for (const py of [-r * 0.31, r * 0.31]) {
      fillStrokeCircle(ctx, r * 1.14, py, charging ? 4.2 : 3.2, charging ? '#FFFFFF' : '#FFE082', 2.5);
    }
    return;
  }

  if (enemy.type === 'mortar') {
    drawInkStampedShape(ctx, (c, ox, oy, rad) => drawPolygonPath(c, ox, oy, rad, 8, Math.PI / 8), r, flash ? '#FFE082' : '#A81420', 3.8);
    for (let i = 0; i < 4; i += 1) {
      for (const [ang, x, y, w, h, col] of [
        [Math.PI / 4 + (i * Math.PI) / 2, r * 0.52, -4, r * 0.34, 8, '#FFB703'],
        [(i * Math.PI) / 2, r * 0.44, -3.5, r * 0.38, 7, '#F02835'],
      ]) {
        ctx.save();
        ctx.rotate(ang);
        fillStrokeRect(ctx, x, y, w, h, col, '#14161F', 2.5);
        ctx.restore();
      }
    }
    fillStrokeCircle(ctx, 0, 0, r * 0.48, '#FFB703', 2.8);
    fillCircle(ctx, 0, 0, r * 0.3, '#F02835');
    fillCircle(ctx, 0, 0, r * 0.14, '#FFE082');
    return;
  }

  ctx.rotate(enemy.facingAngle);
  drawInkStampedShape(ctx, drawWardBodyPath, r, flash ? '#FFE082' : '#F02835', 3.8);
  drawLine(ctx, -r * 0.25, -r * 0.56, -r * 0.25, r * 0.56, '#14161F', 2.5);
  fillCircle(ctx, -r * 0.42, 0, 5.8, '#FF6B5B');

  ctx.lineCap = 'round';
  for (const [col, lw] of [['#14161F', 12.5], [enemy.shieldFlashTimer > 0 ? '#FFFFFF' : '#1D6BFF', 7]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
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
    fillStrokeCircle(ctx, Math.cos(ang) * (r + 2.5), Math.sin(ang) * (r + 2.5), 2.8, '#FFB703', 2.5);
  }
}

function drawArchetypeTag(ctx, enemy, r, isDark) {
  const label = enemy.displayName || String(enemy.type || '').toUpperCase();
  ctx.save();
  const pw = Math.ceil(textWidth(ctx, label, 10, 800) + 12);
  const ph = 17;
  const { bounds } = ARENA_CONFIG;
  const px = clamp(enemy.x - pw * 0.5, bounds.left + 6, bounds.right - pw - 6);
  const pad = enemy.telegraphTimer > 0 ? 22 : 7;
  const py = enemy.y + r + ph + pad + 3 > bounds.bottom ? enemy.y - r - ph - 6 : enemy.y + r + pad;
  drawBox(ctx, { x: px, y: py, w: pw, h: ph }, isDark ? '#0E1529' : 'rgba(253, 248, 236, 0.92)', isDark ? '#FFB703' : '#14161F', 1.5, 4);
  drawLabel(ctx, label, px + pw * 0.5, py + ph * 0.5 + 0.5, 10, isDark ? '#F5EEE0' : '#14161F', 'center', 800);
  ctx.restore();
}

function drawLockedThreatCountdown(ctx, state) {
  let target = null;
  let bestDist = Infinity;
  for (const e of state.enemies) {
    if (e.type === 'lancer' && e.telegraphTimer > 0) {
      const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
      if (d < bestDist) {
        bestDist = d;
        target = { x: e.x, y: e.y, r: e.radius * S, rem: e.telegraphTimer };
      }
    }
  }
  let bestMortar = null;
  let minRem = Infinity;
  for (const m of state.mortars || []) {
    const rem = Math.max(0, (m.fuse || 1) - (m.elapsed || 0));
    if (rem > 0 && rem < minRem) {
      minRem = rem;
      bestMortar = m;
    }
  }
  if (bestMortar && (!target || Math.hypot(bestMortar.x - state.player.x, bestMortar.y - state.player.y) < bestDist)) {
    target = { x: bestMortar.x, y: bestMortar.y, r: bestMortar.radius || 56, rem: minRem };
  }
  if (!target) return;

  const { bounds } = ARENA_CONFIG;
  const pulse = 0.5 + 0.5 * Math.sin((state.elapsedTime || 0) * 14);
  const hr = target.r + (target.r >= 40 ? 6 : 11) + pulse * 3.5;
  ctx.save();
  strokeCircle(ctx, target.x, target.y, hr, '#14161F', 4.6);
  strokeCircle(ctx, target.x, target.y, hr, '#F02835', 2.6);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    const x1 = target.x + Math.cos(a) * (hr - 5);
    const y1 = target.y + Math.sin(a) * (hr - 5);
    const x2 = target.x + Math.cos(a) * (hr + 6);
    const y2 = target.y + Math.sin(a) * (hr + 6);
    drawLine(ctx, x1, y1, x2, y2, '#14161F', 4);
    drawLine(ctx, x1, y1, x2, y2, '#FFE082', 2);
  }

  const bw = 48;
  const bh = 21;
  const rightX = target.x + target.r + 12;
  const bx = rightX + bw <= bounds.right - 6 ? rightX : clamp(target.x - target.r - bw - 12, bounds.left + 6, bounds.right - bw - 6);
  const by = clamp(target.y - bh * 0.5, bounds.top + 6, bounds.bottom - bh - 6);
  drawBox(ctx, { x: bx, y: by, w: bw, h: bh }, '#F02835', '#14161F', 2.4, 5);
  drawLabel(ctx, `${target.rem.toFixed(2)}s`, bx + bw * 0.5, by + bh * 0.5 + 0.5, 12, '#FFFFFF');
  ctx.restore();
}

function isEnemyInSnapCorridor(state, enemy) {
  const { bell, player, vfx } = state;
  const pad = enemy.radius + 14;
  if (bell.state === 'snapping' && pointToSegmentDist(enemy.x, enemy.y, bell.snapOriginX, bell.snapOriginY, player.x, player.y) <= (bell.cleaveWidth || 42) + pad) return true;
  return vfx.cleaveCorridors.some((c) => c.life > 0.08 && pointToSegmentDist(enemy.x, enemy.y, c.x1, c.y1, c.x2, c.y2) <= c.width + pad);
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

  const fillBand = (scale, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 * scale, y1 + ny * w1 * scale);
    ctx.lineTo(x2 + nx * w2 * scale, y2 + ny * w2 * scale);
    ctx.lineTo(x2 - nx * w2 * scale, y2 - ny * w2 * scale);
    ctx.lineTo(x1 - nx * w1 * scale, y1 - ny * w1 * scale);
    ctx.closePath();
    ctx.fill();
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  fillBand(1, overdrive ? 'rgba(255, 224, 130, 0.36)' : 'rgba(255, 183, 3, 0.28)');
  fillBand(0.55, overdrive ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 224, 130, 0.36)');
  for (const [frac, col, lw] of [[-1, '#FFB703', 3], [1, '#FFB703', 3], [-0.38, '#FFE082', 2.2], [0, '#FFFFFF', 2.8], [0.38, '#FFE082', 2.2]]) {
    drawLine(ctx, x1 + nx * w1 * frac, y1 + ny * w1 * frac, x2 + nx * w2 * frac, y2 + ny * w2 * frac, col, lw);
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

function drawStrikerBodyPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [[r + 3, 0], [-r * 0.55, -r * 0.92], [-r * 0.88, 0], [-r * 0.55, r * 0.92]]);
}

function drawGroundShadow(ctx, x, y, rx, ry) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 22, 31, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 11, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
    [r + 5, 0], [r * 0.25, -r * 0.42], [r * 0.08, -r * 1.06], [-r * 0.45, -r * 0.56],
    [-r * 0.98, -r * 0.88], [-r * 0.55, 0], [-r * 0.98, r * 0.88], [-r * 0.45, r * 0.56],
    [r * 0.08, r * 1.06], [r * 0.25, r * 0.42],
  ]);
}

function drawLancerPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [
    [r * 1.24, -r * 0.34], [r * 0.16, -r * 0.62], [-r * 0.92, -r * 0.94], [-r * 0.54, -r * 0.24],
    [-r * 0.88, 0], [-r * 0.54, r * 0.24], [-r * 0.92, r * 0.94], [r * 0.16, r * 0.62],
    [r * 1.24, r * 0.34], [r * 0.45, 0],
  ]);
}

function drawWardBodyPath(ctx, ox, oy, r) {
  drawPolyPoints(ctx, ox, oy, [
    [r * 0.72, -r * 0.58], [-r * 0.18, -r * 0.84], [-r * 1.08, -r * 0.94],
    [-r * 0.74, -r * 0.32], [-r * 0.96, 0], [-r * 0.74, r * 0.32],
    [-r * 1.08, r * 0.94], [-r * 0.18, r * 0.84], [r * 0.72, r * 0.58],
  ]);
}

function fillStrokeRect(ctx, x, y, w, h, fill, stroke, lw) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
}

// Dual-biome arena floor, Risograph tile inlays, enemy telegraphs, shards, and threat pointer.
import { ARENA_CONFIG, BIOME_PALETTES } from './config.js';
import { findNearestThreat } from './player.js';
import {
  clamp,
  drawBellShape,
  drawLine,
  drawPolygonPath,
  drawPolyPoints,
  fillCircle,
  fillStrokeCircle,
  fillStrokePoly,
  strokeCircle,
} from './renderEntities.js';

export function renderBiomeArena(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const { width, height, bounds, gridSize } = ARENA_CONFIG;
  const isFurnace = state.biome === 'furnace';
  const arenaW = bounds.right - bounds.left;
  const arenaH = bounds.bottom - bounds.top;
  const centerX = (bounds.left + bounds.right) * 0.5;
  const centerY = (bounds.top + bounds.bottom) * 0.5;

  ctx.save();
  ctx.fillStyle = '#ECE2CE';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = palette.floor;
  ctx.fillRect(bounds.left, bounds.top, arenaW, arenaH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left, bounds.top, arenaW, arenaH);
  ctx.clip();

  drawFloorFlagstones(ctx, bounds, gridSize, isFurnace, palette.grid);
  if (isFurnace) {
    drawFurnaceConduits(ctx, bounds, centerX, centerY, state.elapsedTime);
  } else {
    drawIvoryCompassInlay(ctx, centerX, centerY);
    drawMidWallBellCradles(ctx, bounds, centerX, centerY);
  }

  ctx.fillStyle = isFurnace ? 'rgba(7, 11, 22, 0.28)' : 'rgba(20, 22, 31, 0.07)';
  ctx.fillRect(bounds.left, bounds.top, arenaW, 12);
  ctx.fillRect(bounds.left, bounds.top + 12, 12, arenaH - 12);
  ctx.restore();

  if (isFurnace) {
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 6;
    ctx.strokeRect(bounds.left, bounds.top, arenaW, arenaH);
  }
  ctx.strokeStyle = isFurnace ? '#FFB703' : '#14161F';
  ctx.lineWidth = 3;
  ctx.strokeRect(bounds.left, bounds.top, arenaW, arenaH);

  drawCornerRivets(ctx, bounds);
  ctx.restore();
}

export function renderTelegraphLayers(ctx, state) {
  const { bounds } = ARENA_CONFIG;

  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  ctx.clip();

  // 1. Volt Lancer dashed crimson laser rails with danger fill gauge.
  for (const enemy of state.enemies) {
    if (enemy.type !== 'lancer' || enemy.telegraphTimer <= 0) continue;
    const dur = Math.max(0.01, enemy.telegraphDuration || 0.68);
    const progress = clamp(1 - enemy.telegraphTimer / dur, 0, 1);
    const cos = Math.cos(enemy.railAngle);
    const sin = Math.sin(enemy.railAngle);
    const endX = enemy.x + cos * 1400;
    const endY = enemy.y + sin * 1400;

    ctx.save();
    ctx.lineCap = 'round';
    drawLine(ctx, enemy.x, enemy.y, endX, endY, `rgba(240, 40, 53, ${0.14 + progress * 0.22})`, 18);
    ctx.setLineDash([12, 8]);
    drawLine(ctx, enemy.x, enemy.y, endX, endY, '#F02835', 2.5);
    ctx.setLineDash([]);
    drawLine(
      ctx,
      enemy.x,
      enemy.y,
      enemy.x + cos * (160 + progress * 1100),
      enemy.y + sin * (160 + progress * 1100),
      progress > 0.72 ? '#FFE082' : '#FF6B5B',
      1.5 + progress * 4.5
    );

    for (const dist of [115, 255, 395]) {
      ctx.save();
      ctx.translate(enemy.x + cos * dist, enemy.y + sin * dist);
      ctx.rotate(enemy.railAngle);
      fillStrokePoly(ctx, 0, 0, [[11, 0], [-7, -8.5], [-3, 0], [-7, 8.5]], progress > 0.72 ? '#FFE082' : '#FF2A42', 2.4);
      ctx.restore();
    }
    ctx.restore();
  }

  // 2. Shard Mortar expanding crimson target rings with fuse fill.
  for (const mortar of state.mortars) {
    const progress = clamp(mortar.elapsed / Math.max(0.01, mortar.fuse), 0, 1);
    ctx.save();
    fillCircle(ctx, mortar.x, mortar.y, mortar.radius, 'rgba(240, 40, 53, 0.11)');
    fillCircle(ctx, mortar.x, mortar.y, Math.max(4, mortar.radius * progress), `rgba(240, 40, 53, ${0.18 + progress * 0.28})`);
    ctx.setLineDash([8, 6]);
    strokeCircle(ctx, mortar.x, mortar.y, mortar.radius, '#F02835', 3);
    ctx.setLineDash([]);

    for (let b = 0; b < 4; b += 1) {
      const ang = (mortar.rotOffset || 0) + (b * Math.PI) / 2;
      drawLine(
        ctx,
        mortar.x + Math.cos(ang) * (mortar.radius - 8),
        mortar.y + Math.sin(ang) * (mortar.radius - 8),
        mortar.x + Math.cos(ang) * (mortar.radius + 7),
        mortar.y + Math.sin(ang) * (mortar.radius + 7),
        '#14161F',
        1.8
      );
    }
    ctx.restore();
  }

  // 3. Boss rotating radial laser beams & warning spokes.
  if (state.boss && state.boss.laserState !== 'cooldown') {
    const boss = state.boss;
    const isActive = boss.laserState === 'active';
    for (let i = 0; i < boss.spokeCount; i += 1) {
      const angle = boss.laserAngle + (i * Math.PI * 2) / boss.spokeCount;
      const sx = boss.x + Math.cos(angle) * (boss.coreRadius + 6);
      const sy = boss.y + Math.sin(angle) * (boss.coreRadius + 6);
      const ex = boss.x + Math.cos(angle) * boss.spokeLength;
      const ey = boss.y + Math.sin(angle) * boss.spokeLength;

      ctx.save();
      ctx.lineCap = 'round';
      if (isActive) {
        drawLine(ctx, sx, sy, ex, ey, 'rgba(255, 42, 66, 0.42)', 26);
        drawLine(ctx, sx, sy, ex, ey, '#FF2A42', 14);
        drawLine(ctx, sx, sy, ex, ey, '#FFFFFF', 6.5);
      } else {
        ctx.setLineDash([14, 10]);
        drawLine(ctx, sx, sy, ex, ey, '#F02835', 3);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export function renderRiskShards(ctx, state) {
  for (const shard of state.shards) {
    if (shard.life < 0.75 && Math.floor(shard.life * 16) % 2 === 1) continue;
    const r = (shard.radius || 8) * (1 + Math.sin(state.elapsedTime * 9 + shard.id) * 0.12);

    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.fillStyle = '#14161F';
    drawPolyPoints(ctx, 2.5, 2.5, [[0, -r], [r * 0.8, 0], [0, r], [-r * 0.8, 0]]);
    ctx.fill();

    fillStrokePoly(ctx, 0, 0, [[0, -r], [r * 0.8, 0], [0, r], [-r * 0.8, 0]], '#FFB703', 2.2);

    ctx.fillStyle = '#FFE082';
    drawPolyPoints(ctx, 0, 0, [[0, -r + 2], [r * 0.45, 0], [-r * 0.45, 0]]);
    ctx.fill();
    ctx.restore();
  }
}

export function renderNearestThreatPointer(ctx, state) {
  if (state.phase === 'title') return;
  const threat = findNearestThreat(state);
  if (!threat || threat.dist < 42) return;

  const { player } = state;
  const ringRadius = Math.max(36, player.radius + 22);
  const tipX = player.x + Math.cos(threat.angle) * (ringRadius + 9);
  const tipY = player.y + Math.sin(threat.angle) * (ringRadius + 9);

  ctx.save();
  ctx.lineCap = 'round';
  for (const [col, lw] of [['#14161F', 4.6], ['#F02835', 2.2]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(player.x, player.y, ringRadius, threat.angle - 0.42, threat.angle + 0.42);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(threat.angle);
  const chev = [[10.5, 0], [-6.5, -8], [-2.8, 0], [-6.5, 8]];
  ctx.fillStyle = '#14161F';
  drawPolyPoints(ctx, 2.2, 2.2, chev);
  ctx.fill();

  fillStrokePoly(ctx, 0, 0, chev, '#F02835', 2.5);
  fillCircle(ctx, -2, 0, 2.3, '#FFE082');
  ctx.restore();
}

function drawFloorFlagstones(ctx, bounds, gridSize, isFurnace, gridColor) {
  const cols = Math.ceil((bounds.right - bounds.left) / gridSize);
  const rows = Math.ceil((bounds.bottom - bounds.top) / gridSize);

  ctx.fillStyle = isFurnace ? 'rgba(13, 18, 36, 0.35)' : '#F1E8D6';
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if ((row + col) % 2 === 1) {
        ctx.fillRect(bounds.left + col * gridSize, bounds.top + row * gridSize, gridSize, gridSize);
      }
    }
  }

  const col = isFurnace ? gridColor : '#E3D6BE';
  for (let x = bounds.left + gridSize; x < bounds.right; x += gridSize) {
    drawLine(ctx, x, bounds.top, x, bounds.bottom, col, 1.5);
  }
  for (let y = bounds.top + gridSize; y < bounds.bottom; y += gridSize) {
    drawLine(ctx, bounds.left, y, bounds.right, y, col, 1.5);
  }
}

function drawIvoryCompassInlay(ctx, cx, cy) {
  const ink = 'rgba(168, 128, 58, 0.28)';
  ctx.save();
  strokeCircle(ctx, cx, cy, 208, ink, 2);
  strokeCircle(ctx, cx, cy, 152, ink, 2);
  ctx.setLineDash([8, 10]);
  strokeCircle(ctx, cx, cy, 104, ink, 2);
  ctx.setLineDash([]);

  // Subtle concentric acoustic chime arcs radiating from central bronze bell medallion.
  ctx.strokeStyle = 'rgba(168, 128, 58, 0.24)';
  ctx.lineWidth = 2.2;
  for (const rad of [74, 90, 236, 264]) {
    for (const base of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, base - 0.38, base + 0.38);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const inner = i % 2 === 0 ? 136 : 146;
    const outer = i % 2 === 0 ? 222 : 168;
    drawLine(ctx, cx + Math.cos(a) * inner, cy + Math.sin(a) * inner, cx + Math.cos(a) * outer, cy + Math.sin(a) * outer, ink, 2);
  }

  ctx.fillStyle = 'rgba(168, 128, 58, 0.10)';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawBellShape(ctx, cx, cy + 2, 34);
  ctx.fill();
  ctx.stroke();
  drawLine(ctx, cx - 23, cy + 4, cx + 23, cy + 4, ink, 2);
  drawLine(ctx, cx - 29, cy + 14, cx + 29, cy + 14, ink, 2);
  ctx.beginPath();
  ctx.arc(cx, cy + 29, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMidWallBellCradles(ctx, bounds, cx, cy) {
  for (const [x, y, rot] of [
    [cx, bounds.top, 0],
    [cx, bounds.bottom, Math.PI],
    [bounds.left, cy, -Math.PI * 0.5],
    [bounds.right, cy, Math.PI * 0.5],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = '#D9A73B';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-44, 0);
    ctx.lineTo(44, 0);
    ctx.lineTo(36, 13);
    ctx.lineTo(14, 13);
    ctx.arc(0, 13, 14, 0, Math.PI, false);
    ctx.lineTo(-36, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(20, 22, 31, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 11, 8, 0, Math.PI, false);
    ctx.fill();
    fillCircle(ctx, -28, 6.5, 2.2, '#14161F');
    fillCircle(ctx, 28, 6.5, 2.2, '#14161F');
    ctx.restore();
  }
}

function drawFurnaceConduits(ctx, bounds, cx, cy, elapsed) {
  const col = `rgba(255, 183, 3, ${0.28 + Math.sin(elapsed * 3.2) * 0.08})`;
  ctx.save();
  for (const [x, y] of [
    [bounds.left + 32, bounds.top + 32],
    [bounds.right - 32, bounds.top + 32],
    [bounds.right - 32, bounds.bottom - 32],
    [bounds.left + 32, bounds.bottom - 32],
  ]) {
    drawLine(ctx, x, y, cx, cy, col, 4);
  }
  ctx.strokeStyle = col;
  for (const [rad, lw] of [[210, 3], [148, 2.5], [88, 2]]) {
    ctx.lineWidth = lw;
    drawPolygonPath(ctx, cx, cy, rad, 8, Math.PI / 8);
    ctx.stroke();
  }
  strokeCircle(ctx, cx, cy, 175, col, 2);
  ctx.restore();
}

function drawCornerRivets(ctx, bounds) {
  const pad = 12;
  for (const [x, y] of [
    [bounds.left + pad, bounds.top + pad],
    [bounds.right - pad, bounds.top + pad],
    [bounds.right - pad, bounds.bottom - pad],
    [bounds.left + pad, bounds.bottom - pad],
  ]) {
    fillStrokeCircle(ctx, x, y, 8.5, '#D9A73B', 2.2);
    strokeCircle(ctx, x, y, 5.2, '#14161F', 1.4);
    fillCircle(ctx, x, y, 2.1, '#14161F');
  }
}

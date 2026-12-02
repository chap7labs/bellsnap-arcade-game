// 6-court Acoustic-Ring Bell-Foundry Courtyard, corner resonator bells, telegraphs, and threat pointer.
import { ACOUSTIC_RINGS, ARENA_CONFIG, BIOME_PALETTES, CORNER_BELLS, clamp } from './config.js';
import { findNearestThreat } from './player.js';
import {
  drawBellShape,
  drawBox,
  drawLabel,
  drawLine,
  drawPolygonPath,
  drawPolyPoints,
  fillCircle,
  fillStrokeCircle,
  fillStrokePoly,
  formatPoints,
  strokeCircle,
  textWidth,
} from './renderEntities.js';

export function renderBiomeArena(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const { width, height, bounds } = ARENA_CONFIG;
  const arenaW = bounds.right - bounds.left;
  const arenaH = bounds.bottom - bounds.top;
  const cx = (bounds.left + bounds.right) * 0.5;
  const cy = (bounds.top + bounds.bottom) * 0.5;

  ctx.save();
  ctx.fillStyle = '#ECE2CE';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = palette.floor;
  ctx.fillRect(bounds.left, bounds.top, arenaW, arenaH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left, bounds.top, arenaW, arenaH);
  ctx.clip();

  drawAcousticCourtyard(ctx, bounds, cx, cy, palette);

  ctx.fillStyle = palette.dark ? 'rgba(7, 11, 22, 0.28)' : 'rgba(20, 22, 31, 0.08)';
  ctx.fillRect(bounds.left, bounds.top, arenaW, 12);
  ctx.fillRect(bounds.left, bounds.top + 12, 12, arenaH - 12);
  ctx.restore();

  if (palette.dark) {
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 6;
    ctx.strokeRect(bounds.left, bounds.top, arenaW, arenaH);
  }
  ctx.strokeStyle = palette.dark ? '#FFB703' : '#14161F';
  ctx.lineWidth = 3;
  ctx.strokeRect(bounds.left, bounds.top, arenaW, arenaH);

  renderCornerResonatorBells(ctx, state, palette);
  ctx.restore();
}

export function renderTelegraphLayers(ctx, state) {
  const { bounds } = ARENA_CONFIG;
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
  ctx.clip();

  for (const e of state.enemies) {
    if (e.type !== 'lancer' || e.telegraphTimer <= 0) continue;
    const p = clamp(1 - e.telegraphTimer / Math.max(0.01, e.telegraphDuration || 0.68), 0, 1);
    const cos = Math.cos(e.railAngle);
    const sin = Math.sin(e.railAngle);
    ctx.save();
    ctx.lineCap = 'round';
    drawLine(ctx, e.x, e.y, e.x + cos * 1400, e.y + sin * 1400, `rgba(240, 40, 53, ${0.14 + p * 0.22})`, 18);
    ctx.setLineDash([12, 8]);
    drawLine(ctx, e.x, e.y, e.x + cos * 1400, e.y + sin * 1400, '#F02835', 2.5);
    ctx.setLineDash([]);
    drawLine(ctx, e.x, e.y, e.x + cos * (160 + p * 1100), e.y + sin * (160 + p * 1100), p > 0.72 ? '#FFE082' : '#FF6B5B', 1.5 + p * 4.5);
    for (const d of [115, 255, 395]) {
      ctx.save();
      ctx.translate(e.x + cos * d, e.y + sin * d);
      ctx.rotate(e.railAngle);
      fillStrokePoly(ctx, 0, 0, [[11, 0], [-7, -8.5], [-3, 0], [-7, 8.5]], p > 0.72 ? '#FFE082' : '#FF2A42', 2.4);
      ctx.restore();
    }
    ctx.restore();
  }

  for (const m of state.mortars) {
    const p = clamp(m.elapsed / Math.max(0.01, m.fuse), 0, 1);
    ctx.save();
    fillCircle(ctx, m.x, m.y, m.radius, 'rgba(240, 40, 53, 0.11)');
    fillCircle(ctx, m.x, m.y, Math.max(4, m.radius * p), `rgba(240, 40, 53, ${0.18 + p * 0.28})`);
    ctx.setLineDash([8, 6]);
    strokeCircle(ctx, m.x, m.y, m.radius, '#F02835', 3);
    ctx.setLineDash([]);
    for (let b = 0; b < 4; b += 1) {
      const a = (m.rotOffset || 0) + (b * Math.PI) / 2;
      drawLine(ctx, m.x + Math.cos(a) * (m.radius - 8), m.y + Math.sin(a) * (m.radius - 8), m.x + Math.cos(a) * (m.radius + 7), m.y + Math.sin(a) * (m.radius + 7), '#14161F', 1.8);
    }
    ctx.restore();
  }

  if (state.boss && state.boss.laserState !== 'cooldown') {
    const boss = state.boss;
    const active = boss.laserState === 'active';
    for (let i = 0; i < boss.spokeCount; i += 1) {
      const a = boss.laserAngle + (i * Math.PI * 2) / boss.spokeCount;
      const sx = boss.x + Math.cos(a) * (boss.coreRadius + 6);
      const sy = boss.y + Math.sin(a) * (boss.coreRadius + 6);
      const ex = boss.x + Math.cos(a) * boss.spokeLength;
      const ey = boss.y + Math.sin(a) * boss.spokeLength;
      ctx.save();
      ctx.lineCap = 'round';
      if (active) {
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
  const rr = Math.max(36, player.radius + 22);
  ctx.save();
  ctx.lineCap = 'round';
  for (const [col, lw] of [['#14161F', 4.6], ['#F02835', 2.2]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(player.x, player.y, rr, threat.angle - 0.42, threat.angle + 0.42);
    ctx.stroke();
  }
  ctx.translate(player.x + Math.cos(threat.angle) * (rr + 9), player.y + Math.sin(threat.angle) * (rr + 9));
  ctx.rotate(threat.angle);
  const chev = [[10.5, 0], [-6.5, -8], [-2.8, 0], [-6.5, 8]];
  ctx.fillStyle = '#14161F';
  drawPolyPoints(ctx, 2.2, 2.2, chev);
  ctx.fill();
  fillStrokePoly(ctx, 0, 0, chev, '#F02835', 2.5);
  fillCircle(ctx, -2, 0, 2.3, '#FFE082');
  ctx.restore();
}

function drawAcousticCourtyard(ctx, bounds, cx, cy, palette) {
  ctx.save();
  ctx.globalAlpha = palette.dark ? 0.52 : 0.72;
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    drawLine(ctx, cx + Math.cos(a) * 52, cy + Math.sin(a) * 52, cx + Math.cos(a) * 660, cy + Math.sin(a) * 660, palette.grid, 1.5);
  }
  drawLine(ctx, bounds.left, cy, bounds.right, cy, palette.grid, 1.5);
  drawLine(ctx, cx, bounds.top, cx, bounds.bottom, palette.grid, 1.5);

  const ringOrder = [...ACOUSTIC_RINGS].reverse();
  const tints = [0.035, 0.05, 0.07, 0.1];
  const strokes = [0.28, 0.34, 0.42, 0.52];
  ringOrder.forEach((ring, idx) => {
    ctx.globalAlpha = tints[idx];
    fillCircle(ctx, cx, cy, ring.radius, palette.ringColor);
    ctx.globalAlpha = strokes[idx];
    strokeCircle(ctx, cx, cy, ring.radius, palette.ringColor, idx === 3 ? 2.4 : 1.8);
    if (idx % 2 === 1) {
      ctx.setLineDash([7, 9]);
      ctx.globalAlpha = strokes[idx] * 0.65;
      strokeCircle(ctx, cx, cy, ring.radius - 7, palette.ringColor, 1.3);
      ctx.setLineDash([]);
    }
  });

  ctx.globalAlpha = palette.dark ? 0.64 : 0.7;
  for (const ring of ACOUSTIC_RINGS) {
    if (ring.radius >= 300) {
      drawLabel(ctx, ring.label, cx - ring.radius + 16, cy, 12, palette.ringColor);
      drawLabel(ctx, ring.label, cx + ring.radius - 16, cy, 12, palette.ringColor);
    } else {
      drawLabel(ctx, ring.label, cx, cy - ring.radius + 13, 12, palette.ringColor);
      drawLabel(ctx, ring.label, cx, cy + ring.radius - 13, 12, palette.ringColor);
    }
  }

  ctx.globalAlpha = palette.dark ? 0.24 : 0.2;
  ctx.strokeStyle = palette.ringColor;
  ctx.fillStyle = palette.ringColor;
  ctx.lineWidth = 2;
  drawPolygonPath(ctx, cx, cy, 46, 8, Math.PI / 8);
  ctx.stroke();
  drawBellShape(ctx, cx, cy + 2, 24);
  ctx.fill();
  ctx.stroke();
  fillCircle(ctx, cx, cy + 22, 5, palette.ringColor);
  ctx.restore();
}

function renderCornerResonatorBells(ctx, state, palette) {
  const { bounds } = ARENA_CONFIG;
  const bells = state.cornerBells && state.cornerBells.length ? state.cornerBells : CORNER_BELLS;
  const heldPot = state.heldPot || 0;
  const charged = heldPot > 0;
  const pulse = 0.5 + 0.5 * Math.sin((state.elapsedTime || 0) * 6.5);

  let closest = null;
  let bestDist = Infinity;
  if (charged && state.player && state.phase !== 'title') {
    for (const cb of bells) {
      const d = Math.hypot(cb.x - state.player.x, cb.y - state.player.y);
      if (d < bestDist) {
        bestDist = d;
        closest = cb;
      }
    }
  }

  for (const cb of bells) {
    const r = cb.radius || 26;
    const flash = cb.flashTimer || 0;
    ctx.save();
    ctx.translate(cb.x, cb.y);
    ctx.fillStyle = palette.dark ? 'rgba(255, 183, 3, 0.14)' : 'rgba(180, 83, 9, 0.1)';
    ctx.strokeStyle = palette.dark ? '#FFB703' : '#14161F';
    ctx.lineWidth = 2;
    drawPolygonPath(ctx, 0, 0, r + 6, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    if (charged) {
      fillCircle(ctx, 0, 0, r + 11 + pulse * 4, `rgba(255, 183, 3, ${0.2 + pulse * 0.18})`);
      strokeCircle(ctx, 0, 0, r + 9 + pulse * 3, '#FFB703', 2.4);
    }
    if (flash > 0) {
      const t = clamp(flash / 0.7, 0, 1);
      strokeCircle(ctx, 0, 0, r + (1 - t) * 44, '#FFE082', 4 * t);
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        drawLine(ctx, Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), Math.cos(a) * (r + 22), Math.sin(a) * (r + 22), '#FFE082', 2.6 * t);
      }
    }

    ctx.fillStyle = flash > 0 ? '#FFFFFF' : charged ? '#FFE082' : '#D9A73B';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.4;
    drawBellShape(ctx, 0, -1, 14);
    ctx.fill();
    ctx.stroke();
    fillStrokeCircle(ctx, 0, 10, 3.6, '#F02835', 1.8);
    ctx.restore();
  }

  if (closest) {
    const label = `BANK +${formatPoints(Math.round(heldPot * (state.carryMult || 1)))}`;
    ctx.save();
    const pw = Math.max(96, Math.ceil(textWidth(ctx, label, 12) + 18));
    const ph = 24;
    const onLeft = closest.x < (bounds.left + bounds.right) * 0.5;
    const px = clamp(onLeft ? closest.x + 32 : closest.x - pw - 32, bounds.left + 8, bounds.right - pw - 8);
    const py = clamp(closest.y - 12, bounds.top + 8, bounds.bottom - ph - 8);
    drawBox(ctx, { x: px + 2, y: py + 2, w: pw, h: ph }, '#14161F', '#14161F', 1, 6);
    drawBox(ctx, { x: px, y: py, w: pw, h: ph }, '#FFB703', '#14161F', 2.2, 6);
    drawLabel(ctx, label, px + pw * 0.5, py + ph * 0.5 + 0.5, 12, '#14161F');
    ctx.restore();
  }
}

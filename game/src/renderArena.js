// Dual-biome arena floor, Risograph tile inlays, enemy telegraphs, shards, and threat pointer.
import { ARENA_CONFIG, BIOME_PALETTES } from './config.js';
import { findNearestThreat } from './player.js';

export function renderBiomeArena(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const { width, height, bounds, gridSize } = ARENA_CONFIG;
  const isFurnace = state.biome === 'furnace';

  ctx.save();
  ctx.fillStyle = palette.floor;
  ctx.fillRect(0, 0, width, height);

  const arenaW = bounds.right - bounds.left;
  const arenaH = bounds.bottom - bounds.top;

  // Subtle recessed outer bevel around the playfield.
  ctx.fillStyle = isFurnace ? '#070B16' : '#ECE2CE';
  ctx.fillRect(0, 0, width, bounds.top);
  ctx.fillRect(0, bounds.bottom, width, height - bounds.bottom);
  ctx.fillRect(0, bounds.top, bounds.left, arenaH);
  ctx.fillRect(bounds.right, bounds.top, width - bounds.right, arenaH);

  ctx.fillStyle = palette.floor;
  ctx.fillRect(bounds.left, bounds.top, arenaW, arenaH);

  // Tile grid lines inside arena bounds.
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left, bounds.top, arenaW, arenaH);
  ctx.clip();

  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1.5;
  for (let x = bounds.left + gridSize; x < bounds.right; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, bounds.top);
    ctx.lineTo(x, bounds.bottom);
    ctx.stroke();
  }
  for (let y = bounds.top + gridSize; y < bounds.bottom; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(bounds.left, y);
    ctx.lineTo(bounds.right, y);
    ctx.stroke();
  }

  const centerX = (bounds.left + bounds.right) * 0.5;
  const centerY = (bounds.top + bounds.bottom) * 0.5;

  if (isFurnace) {
    drawFurnaceConduits(ctx, bounds, centerX, centerY, state.elapsedTime);
  } else {
    drawIvoryCompassInlay(ctx, centerX, centerY);
  }
  ctx.restore();

  // Crisp 3px inner arena frame with corner brackets.
  ctx.strokeStyle = isFurnace ? '#FFB703' : '#14161F';
  ctx.lineWidth = 3;
  ctx.strokeRect(bounds.left, bounds.top, arenaW, arenaH);

  drawCornerRivets(ctx, bounds, isFurnace ? '#FFB703' : '#14161F');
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
    const endX = enemy.x + Math.cos(enemy.railAngle) * 1400;
    const endY = enemy.y + Math.sin(enemy.railAngle) * 1400;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(240, 40, 53, ${0.14 + progress * 0.22})`;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = '#F02835';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = progress > 0.72 ? '#FFE082' : '#FF6B5B';
    ctx.lineWidth = 1.5 + progress * 4.5;
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(
      enemy.x + Math.cos(enemy.railAngle) * (160 + progress * 1100),
      enemy.y + Math.sin(enemy.railAngle) * (160 + progress * 1100)
    );
    ctx.stroke();

    // Directional vermilion chevron arrowheads along the rail for 768x584 trajectory clarity.
    for (const dist of [115, 255, 395]) {
      const cx = enemy.x + Math.cos(enemy.railAngle) * dist;
      const cy = enemy.y + Math.sin(enemy.railAngle) * dist;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(enemy.railAngle);
      ctx.fillStyle = progress > 0.72 ? '#FFE082' : '#FF2A42';
      ctx.strokeStyle = '#14161F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, -8.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 2. Shard Mortar expanding crimson target rings with fuse fill.
  for (const mortar of state.mortars) {
    const progress = clamp(mortar.elapsed / Math.max(0.01, mortar.fuse), 0, 1);
    ctx.save();

    ctx.fillStyle = 'rgba(240, 40, 53, 0.11)';
    ctx.beginPath();
    ctx.arc(mortar.x, mortar.y, mortar.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(240, 40, 53, ${0.18 + progress * 0.28})`;
    ctx.beginPath();
    ctx.arc(mortar.x, mortar.y, Math.max(4, mortar.radius * progress), 0, Math.PI * 2);
    ctx.fill();

    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#F02835';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mortar.x, mortar.y, mortar.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 1.8;
    for (let b = 0; b < 4; b += 1) {
      const ang = (mortar.rotOffset || 0) + (b * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(mortar.x + Math.cos(ang) * (mortar.radius - 8), mortar.y + Math.sin(ang) * (mortar.radius - 8));
      ctx.lineTo(mortar.x + Math.cos(ang) * (mortar.radius + 7), mortar.y + Math.sin(ang) * (mortar.radius + 7));
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Clockwork Kiln rotating radial laser beams & warning spokes.
  if (state.boss && state.boss.laserState !== 'cooldown') {
    const boss = state.boss;
    const isActive = boss.laserState === 'active';

    for (let i = 0; i < boss.spokeCount; i += 1) {
      const angle = boss.laserAngle + (i * Math.PI * 2) / boss.spokeCount;
      const startX = boss.x + Math.cos(angle) * (boss.coreRadius + 6);
      const startY = boss.y + Math.sin(angle) * (boss.coreRadius + 6);
      const endX = boss.x + Math.cos(angle) * boss.spokeLength;
      const endY = boss.y + Math.sin(angle) * boss.spokeLength;

      ctx.save();
      ctx.lineCap = 'round';
      if (isActive) {
        ctx.strokeStyle = 'rgba(255, 42, 66, 0.42)';
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        ctx.strokeStyle = '#FF2A42';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      } else {
        ctx.setLineDash([14, 10]);
        ctx.strokeStyle = '#F02835';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export function renderRiskShards(ctx, state) {
  for (const shard of state.shards) {
    if (shard.life < 0.75 && Math.floor(shard.life * 16) % 2 === 1) {
      continue;
    }
    const pulse = 1 + Math.sin(state.elapsedTime * 9 + shard.id) * 0.12;
    const r = (shard.radius || 8) * pulse;

    ctx.save();
    ctx.translate(shard.x, shard.y);

    // Hard Risograph drop shadow.
    ctx.fillStyle = '#14161F';
    drawDiamondPath(ctx, 2.5, 2.5, r);
    ctx.fill();

    // Faceted gold body + ink outline.
    ctx.fillStyle = '#FFB703';
    drawDiamondPath(ctx, 0, 0, r);
    ctx.fill();
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Upper-left bright facet highlight.
    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.moveTo(0, -r + 2);
    ctx.lineTo(r * 0.45, 0);
    ctx.lineTo(0, 0);
    ctx.lineTo(-r * 0.45, 0);
    ctx.closePath();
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

  // Subtle 36px directional arc so threat bearing reads cleanly over golden Snap-Reels.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(player.x, player.y, ringRadius, threat.angle - 0.42, threat.angle + 0.42);
  ctx.stroke();

  ctx.strokeStyle = '#F02835';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, ringRadius, threat.angle - 0.42, threat.angle + 0.42);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(threat.angle);

  // Offset ink shadow.
  ctx.fillStyle = '#14161F';
  drawChevronPath(ctx, 2.2, 2.2);
  ctx.fill();

  // Bold vermilion perimeter chevron with crisp 2.5px ink stroke.
  ctx.fillStyle = '#F02835';
  drawChevronPath(ctx, 0, 0);
  ctx.fill();
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#FFE082';
  ctx.beginPath();
  ctx.arc(-2, 0, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawIvoryCompassInlay(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 145, 78, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 155, cy + Math.sin(a) * 155);
    ctx.lineTo(cx + Math.cos(a) * 208, cy + Math.sin(a) * 208);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFurnaceConduits(ctx, bounds, cx, cy, elapsed) {
  const pulse = 0.28 + Math.sin(elapsed * 3.2) * 0.08;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 183, 3, ${pulse})`;
  ctx.lineWidth = 4;

  const corners = [
    [bounds.left + 32, bounds.top + 32],
    [bounds.right - 32, bounds.top + 32],
    [bounds.right - 32, bounds.bottom - 32],
    [bounds.left + 32, bounds.bottom - 32],
  ];
  for (const [x, y] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(cx, cy);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawCornerRivets(ctx, bounds, color) {
  ctx.save();
  ctx.fillStyle = color;
  const pad = 10;
  const pts = [
    [bounds.left + pad, bounds.top + pad],
    [bounds.right - pad, bounds.top + pad],
    [bounds.right - pad, bounds.bottom - pad],
    [bounds.left + pad, bounds.bottom - pad],
  ];
  for (const [x, y] of pts) {
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDiamondPath(ctx, ox, oy, r) {
  ctx.beginPath();
  ctx.moveTo(ox, oy - r);
  ctx.lineTo(ox + r * 0.8, oy);
  ctx.lineTo(ox, oy + r);
  ctx.lineTo(ox - r * 0.8, oy);
  ctx.closePath();
}

function drawChevronPath(ctx, ox, oy) {
  ctx.beginPath();
  ctx.moveTo(ox + 10.5, oy);
  ctx.lineTo(ox - 6.5, oy - 8);
  ctx.lineTo(ox - 2.8, oy);
  ctx.lineTo(ox - 6.5, oy + 8);
  ctx.closePath();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

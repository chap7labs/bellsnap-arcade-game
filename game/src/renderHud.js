// Top arcade marquee, Boss HP strip, bottom ability hotbar, and comic callouts.
import { ARENA_CONFIG, BIOME_PALETTES, COMBAT_TUNING } from './config.js';

export function renderTopArcadeMarquee(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const isFurnace = state.biome === 'furnace';
  const h = ARENA_CONFIG.marqueeHeight;

  ctx.save();
  ctx.fillStyle = palette.marquee;
  ctx.fillRect(0, 0, ARENA_CONFIG.width, h);

  ctx.strokeStyle = isFurnace ? '#FFB703' : '#14161F';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(ARENA_CONFIG.width, h);
  ctx.stroke();

  // Left: SCORE, HI, and Chain / Overdrive badge with decay bar.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.ink;
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(`SCORE ${formatPaddedScore(state.score)}`, 22, 27);

  ctx.fillStyle = palette.muted;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`HI ${formatPaddedScore(state.highScore)}`, 214, 28);

  const isOverdrive = state.chain >= COMBAT_TUNING.chainMax;
  const badgeX = 342;
  const badgeY = 10;
  const badgeW = 152;
  const badgeH = 34;

  ctx.fillStyle = isOverdrive ? '#FFB703' : state.chain > 1 ? '#FFE082' : isFurnace ? '#1E2742' : '#EFE6D2';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isOverdrive || state.chain > 1 ? '#14161F' : palette.ink;
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    isOverdrive ? 'x8 OVERDRIVE' : `x${state.chain} CHAIN`,
    badgeX + badgeW * 0.5,
    badgeY + 13
  );

  // Chain decay meter inside bottom of badge.
  const decayRatio =
    state.chain > 1
      ? clamp(state.chainTimer / COMBAT_TUNING.chainDecayDuration, 0, 1)
      : 0;
  ctx.fillStyle = 'rgba(20, 22, 31, 0.22)';
  ctx.fillRect(badgeX + 10, badgeY + 24, badgeW - 20, 5);
  if (decayRatio > 0) {
    ctx.fillStyle = isOverdrive ? '#F02835' : '#1D6BFF';
    ctx.fillRect(badgeX + 10, badgeY + 24, (badgeW - 20) * decayRatio, 5);
  }

  // Center: crisp Stage Pill.
  const biomeTitle = isFurnace ? 'FURNACE CORE' : 'IVORY KILN';
  const stageText = `WAVE ${String(state.wave).padStart(2, '0')} · ${biomeTitle}`;
  const pillW = 266;
  const pillH = 34;
  const pillX = (ARENA_CONFIG.width - pillW) * 0.5;
  const pillY = 10;

  ctx.fillStyle = isFurnace ? '#19223B' : '#14161F';
  ctx.strokeStyle = isFurnace ? '#FFB703' : '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 17);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isFurnace ? '#FFB703' : '#FDF8EC';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText(stageText, ARENA_CONFIG.width * 0.5, pillY + pillH * 0.5 + 1);

  // Right: bold Hearts + CREDITS 01 badge.
  const maxLives = state.maxLives || 3;
  for (let i = 0; i < maxLives; i += 1) {
    const hx = 974 + i * 34;
    const hy = 27;
    const filled = i < state.lives;
    drawHeartGlyph(ctx, hx, hy, 12, filled, isFurnace);
  }

  const credX = 1084;
  const credY = 10;
  const credW = 172;
  const credH = 34;
  ctx.fillStyle = isFurnace ? '#1E2742' : '#EFE6D2';
  ctx.strokeStyle = isFurnace ? '#FFB703' : '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, credX, credY, credW, credH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText(`CREDITS ${String(state.credits).padStart(2, '0')}`, credX + credW * 0.5, credY + 18);

  ctx.restore();
}

export function renderBossHealthStrip(ctx, state) {
  const boss = state.boss;
  if (!boss) return;

  const w = 576;
  const h = 24;
  const x = (ARENA_CONFIG.width - w) * 0.5;
  const y = 58;
  const hpRatio = clamp(boss.hp / Math.max(1, boss.maxHp), 0, 1);

  ctx.save();
  ctx.fillStyle = '#0D1222';
  ctx.strokeStyle = '#FFB703';
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.stroke();

  const barX = x + 228;
  const barY = y + 4;
  const barW = w - 238;
  const barH = h - 8;
  const cellCount = 10;
  const cellGap = 3;
  const cellW = (barW - cellGap * (cellCount - 1)) / cellCount;
  const filledUnits = hpRatio * cellCount;

  for (let s = 0; s < cellCount; s += 1) {
    const cx = barX + s * (cellW + cellGap);
    const fillFrac = clamp(filledUnits - s, 0, 1);

    ctx.fillStyle = '#1E2742';
    ctx.fillRect(cx, barY, cellW, barH);

    if (fillFrac > 0) {
      const fw = cellW * fillFrac;
      ctx.fillStyle = boss.phase === 2 ? '#F02835' : '#FFB703';
      ctx.fillRect(cx, barY, fw, barH);

      // Bright gold upper bevel for punchy crimson-gold contrast at thumbnail scale.
      ctx.fillStyle = boss.phase === 2 ? '#FFB703' : '#FFE082';
      ctx.fillRect(cx, barY, fw, 4.5);
    }

    ctx.strokeStyle = '#0A0E1B';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx, barY, cellW, barH);
  }

  ctx.fillStyle = '#FDF8EC';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`CLOCKWORK KILN · PHASE ${boss.phase}`, x + 12, y + h * 0.5 + 0.5);
  ctx.restore();
}

export function renderBottomAbilityBar(ctx, state, audioMuted = false) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const isFurnace = state.biome === 'furnace';
  const barW = 620;
  const barH = 44;
  const barX = (ARENA_CONFIG.width - barW) * 0.5;
  const barY = 664;

  const snapRatio = clamp(1 - state.bell.snapCooldown / COMBAT_TUNING.snapCooldown, 0, 1);
  const dashRatio = clamp(1 - state.player.dashCooldown / COMBAT_TUNING.dashCooldown, 0, 1);

  ctx.save();
  ctx.fillStyle = palette.hotbar;
  ctx.strokeStyle = isFurnace ? '#FFB703' : '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, barX, barY, barW, barH, 8);
  ctx.fill();
  ctx.stroke();

  drawAbilityCell(ctx, {
    x: barX + 8,
    y: barY + 6,
    w: 196,
    h: 32,
    label: '[SPACE/LMB] SNAP-REEL',
    ratio: snapRatio,
    accent: '#FFB703',
    readyText: 'READY',
    isFurnace,
  });

  drawAbilityCell(ctx, {
    x: barX + 212,
    y: barY + 6,
    w: 204,
    h: 32,
    label: '[SHIFT/RMB] GRAZE-DASH',
    ratio: dashRatio,
    accent: '#1D6BFF',
    readyText: 'READY',
    isFurnace,
  });

  drawAbilityCell(ctx, {
    x: barX + 424,
    y: barY + 6,
    w: 88,
    h: 32,
    label: '[R] RETRY',
    ratio: 1,
    accent: isFurnace ? '#2A3554' : '#E2D6BE',
    readyText: '',
    isFurnace,
  });

  drawAbilityCell(ctx, {
    x: barX + 520,
    y: barY + 6,
    w: 92,
    h: 32,
    label: audioMuted ? '[M] SFX OFF' : '[M] SFX ON',
    ratio: 1,
    accent: audioMuted ? '#F02835' : '#1D6BFF',
    readyText: '',
    isFurnace,
  });

  ctx.restore();
}

export function renderComicCallouts(ctx, state) {
  for (const callout of state.vfx.callouts) {
    const alpha = clamp(callout.life / Math.max(0.01, callout.maxLife), 0, 1);
    const scale = callout.scale || 1;
    const x = clamp(callout.x, 120, ARENA_CONFIG.width - 120);
    const y = clamp(callout.y, ARENA_CONFIG.bounds.top + 26, ARENA_CONFIG.bounds.bottom - 24);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.055);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, alpha * 1.4);

    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Hard offset comic shadow.
    ctx.fillStyle = '#14161F';
    ctx.fillText(callout.text, 2.5, 2.5);

    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#14161F';
    ctx.strokeText(callout.text, 0, 0);

    ctx.fillStyle = callout.color || '#FFB703';
    ctx.fillText(callout.text, 0, 0);
    ctx.restore();
  }
}

function drawAbilityCell(ctx, cfg) {
  const { x, y, w, h, label, ratio, accent, readyText, isFurnace } = cfg;
  const ready = ratio >= 0.999;

  ctx.save();
  ctx.fillStyle = isFurnace ? '#141A2E' : '#FDF8EC';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 1.8;
  drawRoundedRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.stroke();

  if (readyText) {
    ctx.fillStyle = ready ? accent : 'rgba(141, 153, 184, 0.35)';
    ctx.fillRect(x + 4, y + h - 6, (w - 8) * ratio, 3.5);
  }

  ctx.fillStyle = isFurnace ? '#FDF8EC' : '#14161F';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = readyText ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, readyText ? x + 8 : x + w * 0.5, y + (readyText ? 13 : 16));

  if (readyText && ready) {
    ctx.fillStyle = accent === '#FFB703' ? '#B45309' : accent;
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(readyText, x + w - 8, y + 13);
  }
  ctx.restore();
}

function drawHeartGlyph(ctx, cx, cy, size, filled, isFurnace) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.72);
  ctx.bezierCurveTo(-size * 1.15, size * 0.05, -size * 1.05, -size * 0.85, 0, -size * 0.32);
  ctx.bezierCurveTo(size * 1.05, -size * 0.85, size * 1.15, size * 0.05, 0, size * 0.72);
  ctx.closePath();

  if (filled) {
    ctx.fillStyle = '#F02835';
    ctx.fill();
  } else {
    ctx.fillStyle = isFurnace ? '#1E2742' : '#E6DBC6';
    ctx.fill();
  }
  ctx.strokeStyle = isFurnace ? '#F5EEE0' : '#14161F';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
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

function formatPaddedScore(score) {
  return Math.max(0, Math.floor(score)).toLocaleString('en-US').padStart(7, '0');
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

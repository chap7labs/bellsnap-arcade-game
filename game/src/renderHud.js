// Top arcade marquee, Boss HP strip, bottom ability hotbar, and comic callouts.
import { ARENA_CONFIG, BIOME_PALETTES, COMBAT_TUNING } from './config.js';

export function renderTopArcadeMarquee(ctx, state) {
  const isFurnace = state.biome === 'furnace';
  const h = ARENA_CONFIG.marqueeHeight;

  ctx.save();
  ctx.fillStyle = '#FDF8EC';
  ctx.fillRect(0, 0, ARENA_CONFIG.width, h);

  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(ARENA_CONFIG.width, h);
  ctx.stroke();

  // Left: SCORE, HI, and Chain / Overdrive badge with decay bar.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#14161F';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(`SCORE ${formatPaddedScore(state.score)}`, 22, 27);

  ctx.fillStyle = '#5D564C';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`HI ${formatPaddedScore(state.highScore)}`, 214, 28);

  const isOverdrive = state.chain >= COMBAT_TUNING.chainMax;
  const badgeX = 342;
  const badgeY = 10;
  const badgeW = 152;
  const badgeH = 34;

  ctx.fillStyle = isOverdrive ? '#FFB703' : state.chain > 1 ? '#FFE082' : '#EFE6D2';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14161F';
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
  const biomeTitle = isFurnace ? 'FURNACE CORE' : BIOME_PALETTES.ivory.label;
  const stageText = `WAVE ${String(state.wave).padStart(2, '0')} · ${biomeTitle}`;
  const pillW = 272;
  const pillH = 34;
  const pillX = (ARENA_CONFIG.width - pillW) * 0.5;
  const pillY = 10;

  ctx.fillStyle = '#14161F';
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
    drawHeartGlyph(ctx, hx, hy, 12, filled);
  }

  const credX = 1084;
  const credY = 10;
  const credW = 172;
  const credH = 34;
  ctx.fillStyle = '#EFE6D2';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, credX, credY, credW, credH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14161F';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText(`CREDITS ${String(state.credits).padStart(2, '0')}`, credX + credW * 0.5, credY + 18);

  ctx.restore();
}

export function renderBossHealthStrip(ctx, state) {
  const boss = state.boss;
  if (!boss) return;

  const w = 660;
  const h = 34;
  const x = (ARENA_CONFIG.width - w) * 0.5;
  const y = 58;
  const hpRatio = clamp(boss.hp / Math.max(1, boss.maxHp), 0, 1);

  ctx.save();
  // Outer dark ink trim + 3px cream border around #0B1020 strip.
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 7;
  drawRoundedRect(ctx, x, y, w, h, 7);
  ctx.stroke();

  ctx.fillStyle = '#0B1020';
  ctx.strokeStyle = '#FDF8EC';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDF8EC';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`CLOCKWORK KILN · PHASE ${boss.phase}`, x + 14, y + h * 0.5 + 0.5);

  const barX = x + 286;
  const barY = y + 6;
  const barW = w - 300;
  const barH = h - 12;

  ctx.fillStyle = '#18213D';
  ctx.fillRect(barX, barY, barW, barH);

  const fillW = barW * hpRatio;
  if (fillW > 0) {
    ctx.fillStyle = '#FF2A42';
    ctx.fillRect(barX, barY, fillW, barH);

    ctx.fillStyle = '#FFB703';
    ctx.fillRect(barX, barY, fillW, 5);
  }

  // Crisp dark vertical segment ticks across the bar.
  const segments = 10;
  ctx.strokeStyle = '#0B1020';
  ctx.lineWidth = 2.2;
  for (let s = 1; s < segments; s += 1) {
    const tx = barX + (barW * s) / segments;
    ctx.beginPath();
    ctx.moveTo(tx, barY);
    ctx.lineTo(tx, barY + barH);
    ctx.stroke();
  }

  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.restore();
}

export function renderBottomAbilityBar(ctx, state, audioMuted = false) {
  const barW = 676;
  const barH = 44;
  const barX = (ARENA_CONFIG.width - barW) * 0.5;
  const barY = 664;

  const snapRatio = clamp(1 - state.bell.snapCooldown / COMBAT_TUNING.snapCooldown, 0, 1);
  const dashRatio = clamp(1 - state.player.dashCooldown / COMBAT_TUNING.dashCooldown, 0, 1);

  ctx.save();
  ctx.fillStyle = '#EFE6D2';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, barX, barY, barW, barH, 8);
  ctx.fill();
  ctx.stroke();

  drawAbilityCell(ctx, {
    x: barX + 8,
    y: barY + 6,
    w: 224,
    h: 32,
    label: '[SPACE / LMB] SNAP-REEL',
    ratio: snapRatio,
    accent: '#FFB703',
    readyText: 'READY',
  });

  drawAbilityCell(ctx, {
    x: barX + 240,
    y: barY + 6,
    w: 232,
    h: 32,
    label: '[SHIFT / RMB] GRAZE-DASH',
    ratio: dashRatio,
    accent: '#1D6BFF',
    readyText: 'READY',
  });

  drawAbilityCell(ctx, {
    x: barX + 480,
    y: barY + 6,
    w: 88,
    h: 32,
    label: '[R] RETRY',
    ratio: 1,
    accent: '#E2D6BE',
    readyText: '',
  });

  drawAbilityCell(ctx, {
    x: barX + 576,
    y: barY + 6,
    w: 92,
    h: 32,
    label: audioMuted ? '[M] SFX OFF' : '[M] SFX ON',
    ratio: 1,
    accent: audioMuted ? '#F02835' : '#1D6BFF',
    readyText: '',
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
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, alpha * 1.4);

    if (callout.bubble) {
      drawSpeechBubble(ctx, callout.text, callout.tailDir || 'down');
      ctx.restore();
      continue;
    }

    drawStandardCallout(ctx, callout);
    ctx.restore();
  }
}

function drawStandardCallout(ctx, callout) {
  ctx.rotate(-0.055);
  ctx.textBaseline = 'middle';

  const text = String(callout.text || '');
  const multMatch = text.match(/^(.*?)\s*\b(x[2-8])\b\s*(.*)$/);
  const color = callout.color || '#FFB703';

  if (!multMatch) {
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    drawOutlinedCalloutSpan(ctx, text, 0, 0, color);
    return;
  }

  const before = multMatch[1].trim();
  const token = multMatch[2];
  const after = multMatch[3].trim();

  ctx.font = '900 20px system-ui, sans-serif';
  const wBefore = before ? ctx.measureText(before).width : 0;
  const wAfter = after ? ctx.measureText(after).width : 0;

  ctx.font = '900 16px system-ui, sans-serif';
  const pillW = Math.max(38, Math.ceil(ctx.measureText(token).width + 18));
  const pillH = 26;
  const gap = 12;

  const totalW =
    wBefore + (before ? gap : 0) + pillW + (after ? gap : 0) + wAfter;
  let cursorX = -totalW * 0.5;

  ctx.textAlign = 'left';
  if (before) {
    ctx.font = '900 20px system-ui, sans-serif';
    drawOutlinedCalloutSpan(ctx, before, cursorX, 0, color);
    cursorX += wBefore + gap;
  }

  drawMultiplierPill(ctx, cursorX, -pillH * 0.5, pillW, pillH, token);
  cursorX += pillW + gap;

  if (after) {
    ctx.font = '900 20px system-ui, sans-serif';
    drawOutlinedCalloutSpan(ctx, after, cursorX, 0, color);
  }
}

function drawOutlinedCalloutSpan(ctx, text, x, y, color) {
  ctx.fillStyle = '#14161F';
  ctx.fillText(text, x + 2.5, y + 2.5);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawMultiplierPill(ctx, x, y, w, h, token) {
  ctx.save();
  ctx.fillStyle = '#14161F';
  drawRoundedRect(ctx, x + 2.5, y + 2.5, w, h, 7);
  ctx.fill();

  ctx.fillStyle = '#FFB703';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14161F';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(token, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.restore();
}

function drawSpeechBubble(ctx, text, tailDir) {
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const metrics = ctx.measureText(text);
  const bw = Math.max(116, Math.ceil(metrics.width + 32));
  const bh = 38;
  const bx = -bw * 0.5;
  const by = -bh * 0.5;

  const traceBubbleAndTail = (ox, oy) => {
    drawRoundedRect(ctx, bx + ox, by + oy, bw, bh, 10);
    ctx.moveTo(ox - 10, by + bh + oy - 2);
    if (tailDir === 'down-left') {
      ctx.moveTo(bx + 26 + ox, by + bh + oy - 2);
      ctx.lineTo(bx + 8 + ox, by + bh + 18 + oy);
      ctx.lineTo(bx + 44 + ox, by + bh + oy - 2);
    } else if (tailDir === 'down-right') {
      ctx.moveTo(bx + bw - 44 + ox, by + bh + oy - 2);
      ctx.lineTo(bx + bw - 8 + ox, by + bh + 18 + oy);
      ctx.lineTo(bx + bw - 26 + ox, by + bh + oy - 2);
    } else {
      ctx.moveTo(ox - 10, by + bh + oy - 2);
      ctx.lineTo(ox, by + bh + 16 + oy);
      ctx.lineTo(ox + 10, by + bh + oy - 2);
    }
  };

  // Hard +3,+3 ink shadow.
  ctx.fillStyle = '#14161F';
  traceBubbleAndTail(3, 3);
  ctx.fill();

  // 3px outer stroke + cream fill.
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  traceBubbleAndTail(0, 0);
  ctx.stroke();

  ctx.fillStyle = '#FDF8EC';
  traceBubbleAndTail(0, 0);
  ctx.fill();

  ctx.fillStyle = '#14161F';
  ctx.fillText(text, 0, 1);
}

function drawAbilityCell(ctx, cfg) {
  const { x, y, w, h, label, ratio, accent, readyText } = cfg;
  const ready = ratio >= 0.999;

  ctx.save();
  ctx.fillStyle = '#FDF8EC';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 1.8;
  drawRoundedRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.stroke();

  if (readyText) {
    ctx.fillStyle = ready ? accent : 'rgba(141, 153, 184, 0.35)';
    ctx.fillRect(x + 4, y + h - 6, (w - 8) * ratio, 3.5);
  }

  ctx.fillStyle = '#14161F';
  ctx.font = '800 12px system-ui, sans-serif';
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

function drawHeartGlyph(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.72);
  ctx.bezierCurveTo(-size * 1.15, size * 0.05, -size * 1.05, -size * 0.85, 0, -size * 0.32);
  ctx.bezierCurveTo(size * 1.05, -size * 0.85, size * 1.15, size * 0.05, 0, size * 0.72);
  ctx.closePath();

  ctx.fillStyle = filled ? '#F02835' : '#E6DBC6';
  ctx.fill();
  ctx.strokeStyle = '#14161F';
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

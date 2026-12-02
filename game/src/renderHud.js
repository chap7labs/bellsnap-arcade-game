// Top arcade marquee, Boss HP strip, feat ribbon toast, bottom hotbar, and comic callouts.
import { ARENA_CONFIG, BIOME_PALETTES, COMBAT_TUNING } from './config.js';
import { clamp, drawBox, drawLabel, drawLine, drawRoundedRect } from './renderEntities.js';

export function renderTopArcadeMarquee(ctx, state) {
  const isFurnace = state.biome === 'furnace';
  const h = ARENA_CONFIG.marqueeHeight;

  ctx.save();
  ctx.fillStyle = '#FDF8EC';
  ctx.fillRect(0, 0, ARENA_CONFIG.width, h);
  drawLine(ctx, 0, h, ARENA_CONFIG.width, h, '#14161F', 2.5);

  drawLabel(ctx, `SCORE ${formatPaddedScore(state.score)}`, 18, 27, 21, '#14161F', 'left', 900);
  drawLabel(ctx, `HI ${formatPaddedScore(state.highScore)}`, 198, 28, 16, '#5D564C', 'left', 800);

  const isOverdrive = state.chain >= COMBAT_TUNING.chainMax;
  const badge = { x: 316, y: 10, w: 138, h: 34 };
  drawBox(ctx, badge, isOverdrive ? '#FFB703' : state.chain > 1 ? '#FFE082' : '#EFE6D2', '#14161F', 2.5, 6);
  drawLabel(ctx, isOverdrive ? 'x8 OVERDRIVE' : `x${state.chain} CHAIN`, badge.x + badge.w * 0.5, badge.y + 13, 14, '#14161F');

  const decayRatio = state.chain > 1 ? clamp(state.chainTimer / COMBAT_TUNING.chainDecayDuration, 0, 1) : 0;
  ctx.fillStyle = 'rgba(20, 22, 31, 0.22)';
  ctx.fillRect(badge.x + 10, badge.y + 24, badge.w - 20, 5);
  if (decayRatio > 0) {
    ctx.fillStyle = isOverdrive ? '#F02835' : '#1D6BFF';
    ctx.fillRect(badge.x + 10, badge.y + 24, (badge.w - 20) * decayRatio, 5);
  }

  const waveStr = String(state.wave).padStart(2, '0');
  const nextBossWave = Math.ceil(Math.max(1, state.wave) / 5) * 5;
  const stageText =
    state.boss || isFurnace
      ? `WAVE ${waveStr} · FURNACE CORE · BOSS`
      : `WAVE ${waveStr} · ${BIOME_PALETTES.ivory.label} · BOSS W${nextBossWave}`;
  const pill = { x: (ARENA_CONFIG.width - 352) * 0.5, y: 10, w: 352, h: 34 };
  drawBox(ctx, pill, '#14161F', isFurnace ? '#FFB703' : '#14161F', 2.5, 17);
  drawLabel(ctx, stageText, ARENA_CONFIG.width * 0.5, pill.y + pill.h * 0.5 + 1, 14, isFurnace ? '#FFB703' : '#FDF8EC');

  const maxLives = state.maxLives || 3;
  for (let i = 0; i < maxLives; i += 1) {
    drawHeartGlyph(ctx, 974 + i * 34, 27, 12, i < state.lives);
  }

  const cred = { x: 1084, y: 10, w: 172, h: 34 };
  drawBox(ctx, cred, '#EFE6D2', '#14161F', 2.5, 6);
  drawLabel(ctx, `CREDITS ${String(state.credits).padStart(2, '0')}`, cred.x + cred.w * 0.5, cred.y + 18, 16, '#14161F');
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
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 7;
  drawRoundedRect(ctx, x, y, w, h, 7);
  ctx.stroke();

  drawBox(ctx, { x, y, w, h }, '#0B1020', '#FDF8EC', 3, 7);
  drawLabel(ctx, `${boss.name || 'CLOCKWORK KILN'} · PHASE ${boss.phase}`, x + 14, y + h * 0.5 + 0.5, 15, '#FDF8EC', 'left');

  const barX = x + 288;
  const barY = y + 6;
  const barW = w - 302;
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
  for (let s = 1; s < 10; s += 1) {
    const tx = barX + (barW * s) / 10;
    drawLine(ctx, tx, barY, tx, barY + barH, '#0B1020', 2.2);
  }
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.restore();
}

export function renderFeatToast(ctx, state) {
  const toast = state.featToast;
  if (!toast || toast.timer <= 0 || state.boss) return;

  const w = 430;
  const h = 32;
  const x = (ARENA_CONFIG.width - w) * 0.5;
  const y = 60;

  ctx.save();
  ctx.globalAlpha = clamp(toast.timer / 0.35, 0, 1);
  ctx.fillStyle = '#14161F';
  drawRoundedRect(ctx, x + 2.5, y + 2.5, w, h, 8);
  ctx.fill();

  drawBox(ctx, { x, y, w, h }, '#FDF8EC', '#14161F', 2.5, 8);
  drawBox(ctx, { x: x + 6, y: y + 5, w: 22, h: 22 }, '#FFB703', '#14161F', 1.8, 5);
  drawLabel(ctx, '★', x + 17, y + h * 0.5 + 0.5, 13, '#14161F');
  drawLabel(ctx, `★ FEAT: ${toast.title}   +${formatPoints(toast.bonus)}`, x + w * 0.5 + 10, y + h * 0.5 + 0.5, 14, '#14161F');
  ctx.restore();
}

export function renderBottomAbilityBar(ctx, state, audioMuted = false) {
  const barW = 860;
  const barH = 44;
  const barX = (ARENA_CONFIG.width - barW) * 0.5;
  const barY = 664;
  const snapRatio = clamp(1 - state.bell.snapCooldown / COMBAT_TUNING.snapCooldown, 0, 1);
  const dashRatio = clamp(1 - state.player.dashCooldown / COMBAT_TUNING.dashCooldown, 0, 1);

  ctx.save();
  drawBox(ctx, { x: barX, y: barY, w: barW, h: barH }, '#EFE6D2', '#14161F', 2.5, 8);

  for (const c of [
    { x: barX + 8, w: 214, label: '[SPACE / LMB] SNAP-REEL', ratio: snapRatio, accent: '#FFB703', readyText: 'READY' },
    { x: barX + 228, w: 222, label: '[SHIFT / RMB] GRAZE-DASH', ratio: dashRatio, accent: '#1D6BFF', readyText: 'READY' },
    { x: barX + 456, w: 84, label: '[R] RETRY', ratio: 1, accent: '#E2D6BE', readyText: '' },
    { x: barX + 546, w: 92, label: audioMuted ? '[M] SFX OFF' : '[M] SFX ON', ratio: 1, accent: audioMuted ? '#F02835' : '#1D6BFF', readyText: '' },
  ]) {
    drawAbilityCell(ctx, { ...c, y: barY + 6, h: 32 });
  }

  const mods = (state.activeMods || []).slice(0, 3);
  const modX = barX + 644;
  if (mods.length === 0) {
    drawBox(ctx, { x: modX, y: barY + 6, w: 208, h: 32 }, '#E6DBC6', '#14161F', 1.8, 5);
    drawLabel(ctx, 'MODS: NONE', modX + 104, barY + 22, 12, '#6E675C', 'center', 800);
  } else {
    mods.forEach((mod, i) => {
      const px = modX + i * 70;
      const py = barY + 6;
      drawBox(ctx, { x: px, y: py, w: 65, h: 32 }, '#FDF8EC', '#14161F', 1.8, 5);
      drawBox(ctx, { x: px + 4, y: py + 6, w: 12, h: 20 }, mod.accent || '#FFB703', '#14161F', 1.5, 3);
      drawLabel(ctx, mod.tag || 'MOD', px + 40, py + 16.5, 11, '#14161F');
    });
  }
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
    if (callout.bubble) drawSpeechBubble(ctx, callout.text, callout.tailDir || 'down');
    else drawStandardCallout(ctx, callout);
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
  let cursorX = -(wBefore + (before ? gap : 0) + pillW + (after ? gap : 0) + wAfter) * 0.5;

  ctx.textAlign = 'left';
  if (before) {
    ctx.font = '900 20px system-ui, sans-serif';
    drawOutlinedCalloutSpan(ctx, before, cursorX, 0, color);
    cursorX += wBefore + gap;
  }

  ctx.save();
  ctx.fillStyle = '#14161F';
  drawRoundedRect(ctx, cursorX + 2.5, -pillH * 0.5 + 2.5, pillW, pillH, 7);
  ctx.fill();
  drawBox(ctx, { x: cursorX, y: -pillH * 0.5, w: pillW, h: pillH }, '#FFB703', '#14161F', 2.5, 7);
  drawLabel(ctx, token, cursorX + pillW * 0.5, 0.5, 16, '#14161F');
  ctx.restore();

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

function drawSpeechBubble(ctx, text, tailDir) {
  ctx.font = '900 18px system-ui, sans-serif';
  const bw = Math.max(116, Math.ceil(ctx.measureText(text).width + 32));
  const bh = 38;
  const bx = -bw * 0.5;
  const by = -bh * 0.5;

  const trace = (ox, oy) => {
    drawRoundedRect(ctx, bx + ox, by + oy, bw, bh, 10);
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
  drawLabel(ctx, text, 0, 1, 18, '#14161F');
}

function drawAbilityCell(ctx, { x, y, w, h, label, ratio, accent, readyText }) {
  const ready = ratio >= 0.999;
  ctx.save();
  drawBox(ctx, { x, y, w, h }, '#FDF8EC', '#14161F', 1.8, 5);
  if (readyText) {
    ctx.fillStyle = ready ? accent : 'rgba(141, 153, 184, 0.35)';
    ctx.fillRect(x + 4, y + h - 6, (w - 8) * ratio, 3.5);
  }
  drawLabel(ctx, label, readyText ? x + 8 : x + w * 0.5, y + (readyText ? 13 : 16), 12, '#14161F', readyText ? 'left' : 'center', 800);
  if (readyText && ready) {
    drawLabel(ctx, readyText, x + w - 8, y + 13, 10, accent === '#FFB703' ? '#B45309' : accent, 'right', 900);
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

function formatPaddedScore(score) {
  return formatPoints(score).padStart(7, '0');
}

function formatPoints(score) {
  return Math.max(0, Math.floor(score || 0)).toLocaleString('en-US');
}

// Unified warm-ivory top marquee, Boss HP strip, 10s rule strip, toasts, math note, and 1056px hotbar.
import { ARENA_CONFIG, BIOME_PALETTES, COMBAT_TUNING, clamp } from './config.js';
import {
  drawBox,
  drawBubbleBox,
  drawLabel,
  drawLine,
  drawRoundedRect,
  fillStrokeCircle,
  formatPoints,
  textWidth,
} from './renderEntities.js';

export function renderTopArcadeMarquee(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const h = ARENA_CONFIG.marqueeHeight;
  const heldPot = state.heldPot || 0;
  const carryMult = state.carryMult || 1;

  ctx.save();
  ctx.fillStyle = '#FDF8EC';
  ctx.fillRect(0, 0, ARENA_CONFIG.width, h);
  drawLine(ctx, 0, h, ARENA_CONFIG.width, h, '#14161F', 2.5);

  drawLabel(ctx, `SCORE ${formatPaddedScore(state.score)}`, 14, 27, 18, '#14161F', 'left');
  drawLabel(ctx, `HI ${formatPaddedScore(state.highScore)}`, 166, 28, 13, '#5D564C', 'left', 800);

  const potRect = { x: 256, y: 10, w: 132, h: 34 };
  drawBox(ctx, potRect, heldPot > 0 ? '#FFB703' : '#EFE6D2', '#14161F', 2.2, 6);
  const potText = `POT ${formatPoints(heldPot)} · x${carryMult.toFixed(1)}`;
  drawLabel(ctx, potText, potRect.x + potRect.w * 0.5, potRect.y + 18, textWidth(ctx, potText, 11) > potRect.w - 10 ? 10 : 11, '#14161F');

  const isOver = state.chain >= COMBAT_TUNING.chainMax;
  const badge = { x: 394, y: 10, w: 88, h: 34 };
  drawBox(ctx, badge, isOver ? '#FFB703' : state.chain > 1 ? '#FFE082' : '#EFE6D2', '#14161F', 2.2, 6);
  drawLabel(ctx, isOver ? `x${state.chain} OVERDRIVE` : `x${state.chain}`, badge.x + badge.w * 0.5, badge.y + 13, isOver ? 10 : 14, '#14161F');

  const decayRatio = state.chain > 1 ? clamp(state.chainTimer / COMBAT_TUNING.chainDecayDuration, 0, 1) : 0;
  ctx.fillStyle = 'rgba(20, 22, 31, 0.22)';
  ctx.fillRect(badge.x + 8, badge.y + 24, badge.w - 16, 5);
  if (decayRatio > 0) {
    ctx.fillStyle = isOver ? '#F02835' : '#1D6BFF';
    ctx.fillRect(badge.x + 8, badge.y + 24, (badge.w - 16) * decayRatio, 5);
  }

  const waveStr = String(state.wave).padStart(2, '0');
  const nextBoss = Math.ceil(Math.max(1, state.wave) / 5) * 5;
  const baseStage = `WAVE ${waveStr}/${ARENA_CONFIG.totalWaves} · ${palette.label}`;
  const fullStage = state.boss ? `${baseStage} · BOSS` : `${baseStage} · BOSS W${nextBoss}`;
  const pill = { x: 488, y: 10, w: 304, h: 34 };
  const stageText = textWidth(ctx, fullStage, 11.5) <= pill.w - 18 ? fullStage : baseStage;
  drawBox(ctx, pill, '#14161F', palette.dark ? '#FFB703' : '#14161F', 2.5, 17);
  drawLabel(ctx, stageText, 640, pill.y + pill.h * 0.5 + 1, 11.5, palette.dark ? '#FFB703' : '#FDF8EC');

  const maxLives = state.maxLives || 3;
  for (let i = 0; i < maxLives; i += 1) {
    drawHeartGlyph(ctx, 976 + i * 34, 27, 12, i < state.lives);
  }

  const cred = { x: 1084, y: 10, w: 178, h: 34 };
  drawBox(ctx, cred, '#EFE6D2', '#14161F', 2.5, 6);
  drawLabel(ctx, `CREDITS ${String(state.credits).padStart(2, '0')}`, cred.x + cred.w * 0.5, cred.y + 18, 16, '#14161F');

  if (!state.boss) {
    drawBox(ctx, { x: 340, y: h, w: 600, h: 16 }, '#FDF8EC', '#14161F', 1.5, 4);
    drawLabel(ctx, 'ONE RULE: SNAP NEARER THE HEART TO SWELL POT · RING CORNER BELL TO BANK', 640, h + 8.5, 10, '#14161F', 'center', 800);
  }
  ctx.restore();
}

export function renderBossHealthStrip(ctx, state) {
  const boss = state.boss;
  if (!boss) return;
  const w = 720;
  const h = 40;
  const x = (ARENA_CONFIG.width - w) * 0.5;
  const y = 56;
  const hpRatio = clamp(boss.hp / Math.max(1, boss.maxHp), 0, 1);

  ctx.save();
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 7.5;
  drawRoundedRect(ctx, x, y, w, h, 8);
  ctx.stroke();
  drawBox(ctx, { x, y, w, h }, '#0B1020', '#FFB703', 3.5, 8);
  drawLabel(ctx, `BOSS: ${boss.name || 'CLOCKWORK KILN'} · PHASE ${boss.phase}`, x + 14, y + h * 0.5 + 0.5, 16, '#FFE082', 'left');

  const barX = x + 362;
  const barY = y + 7;
  const barW = w - 376;
  const barH = h - 14;
  ctx.fillStyle = '#18213D';
  ctx.fillRect(barX, barY, barW, barH);
  const fillW = barW * hpRatio;
  if (fillW > 0) {
    ctx.fillStyle = '#FF2A42';
    ctx.fillRect(barX, barY, fillW, barH);
    ctx.fillStyle = '#FFB703';
    ctx.fillRect(barX, barY, fillW, 6);
  }
  for (let s = 1; s < 10; s += 1) {
    drawLine(ctx, barX + (barW * s) / 10, barY, barX + (barW * s) / 10, barY + barH, '#0B1020', 2.2);
  }
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.restore();
}

export function renderFeatToast(ctx, state) {
  const feat = state.featToast;
  if (feat && feat.timer > 0 && !state.boss) {
    drawToastRibbon(ctx, 74, 410, 30, feat.timer, '#FFB703', '#14161F', `★ FEAT: ${feat.title}   +${formatPoints(feat.bonus)}`);
  }
  const temper = state.temperToast;
  if (temper && temper.timer > 0) {
    const ty = state.boss ? 102 : feat && feat.timer > 0 ? 108 : 74;
    drawToastRibbon(ctx, ty, 456, 28, temper.timer, '#D97706', '#D9A73B', `TEMPER: ${temper.name} · ${temper.desc}`);
  }
}

export function renderBottomAbilityBar(ctx, state, audioMuted = false) {
  const barW = 1144;
  const barH = 44;
  const barX = (ARENA_CONFIG.width - barW) * 0.5;
  const barY = 664;
  const snapRatio = clamp(1 - state.bell.snapCooldown / COMBAT_TUNING.snapCooldown, 0, 1);
  const dashRatio = clamp(1 - state.player.dashCooldown / COMBAT_TUNING.dashCooldown, 0, 1);

  ctx.save();
  drawBox(ctx, { x: barX, y: barY, w: barW, h: barH }, '#EFE6D2', '#14161F', 2.5, 8);

  for (const c of [
    { x: barX + 8, w: 192, label: '[SPACE/LMB] SNAP-REEL', ratio: snapRatio, accent: '#FFB703', readyText: 'READY' },
    { x: barX + 206, w: 218, label: '[SHIFT/RMB] GRAZE-DASH', ratio: dashRatio, accent: '#1D6BFF', readyText: 'READY' },
    { x: barX + 430, w: 74, label: '[R] RETRY', ratio: 1, accent: '#E2D6BE', readyText: '' },
    { x: barX + 510, w: 78, label: audioMuted ? '[M] SFX OFF' : '[M] SFX', ratio: 1, accent: audioMuted ? '#F02835' : '#1D6BFF', readyText: '' },
  ]) {
    drawAbilityCell(ctx, { ...c, y: barY + 6, h: 32 });
  }

  const nextBox = { x: barX + 594, y: barY + 6, w: 256, h: 32 };
  const nextText = formatNextThreatText(state);
  drawBox(ctx, nextBox, '#FDF8EC', '#14161F', 1.8, 5);
  fillStrokeCircle(ctx, nextBox.x + 13, nextBox.y + 16, 4.2, '#F02835', 1.6);
  const nextFont = textWidth(ctx, nextText, 10.5, 800) > nextBox.w - 28 ? 9.5 : 10.5;
  drawLabel(ctx, nextText, nextBox.x + 23, nextBox.y + 16.5, nextFont, '#14161F', 'left', 800);

  const mods = (state.activeMods || []).slice(0, 3);
  const modX = barX + 856;
  for (let i = 0; i < 3; i += 1) {
    const px = modX + i * 94;
    const py = barY + 6;
    const mod = mods[i];
    if (mod) {
      drawBox(ctx, { x: px, y: py, w: 90, h: 32 }, '#FDF8EC', '#B45309', 2, 5);
      drawBox(ctx, { x: px + 5, y: py + 6, w: 12, h: 20 }, mod.accent || '#FFB703', '#14161F', 1.5, 3);
      drawLabel(ctx, mod.tag || 'TMP', px + 52, py + 16.5, 11, '#14161F');
    } else {
      drawBox(ctx, { x: px, y: py, w: 90, h: 32 }, '#E6DBC6', '#9C8F78', 1.5, 5);
      drawLabel(ctx, 'TEMPER', px + 45, py + 16.5, 10, '#786B55', 'center', 800);
    }
  }
  ctx.restore();
}

function formatNextThreatText(state) {
  const enemies = state.enemies || [];
  let lockT = Infinity;
  let mortarT = Infinity;
  for (const e of enemies) {
    if (e.type === 'lancer') {
      const t = e.telegraphTimer > 0 ? e.telegraphTimer : e.actionTimer > 0 ? e.actionTimer : Infinity;
      if (t < lockT) lockT = t;
    } else if (e.type === 'mortar' && e.actionTimer > 0 && e.actionTimer < mortarT) {
      mortarT = e.actionTimer;
    }
  }
  for (const m of state.mortars || []) {
    const rem = (m.fuse || 1) - (m.elapsed || 0);
    if (rem > 0.05 && rem < mortarT) mortarT = rem;
  }
  const items = [];
  if (lockT < Infinity) items.push(['LOCK', lockT]);
  if (mortarT < Infinity) items.push(['MORTAR', mortarT]);
  if (state.boss && state.boss.laserTimer > 0.05) items.push(['BEAM', state.boss.laserTimer]);
  items.sort((a, b) => a[1] - b[1]);
  if (!items.length) items.push(['LOCK', 1.8], ['MORTAR', 3.4]);
  else if (items.length === 1) items.push(items[0][0] === 'LOCK' ? ['MORTAR', 3.4] : ['LOCK', 1.8]);
  return `NEXT: ${items.slice(0, 2).map(([k, t]) => `${k} ${t.toFixed(1)}s`).join(' · ')}`;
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

  const note = state.lastMathNote;
  if (note && note.timer > 0 && note.text) {
    ctx.save();
    ctx.globalAlpha = clamp(note.timer / 0.35, 0, 1);
    const w = Math.max(200, Math.ceil(textWidth(ctx, note.text, 11, 800) + 24));
    const h = 22;
    const cx = clamp(note.x || 640, w * 0.5 + 16, ARENA_CONFIG.width - w * 0.5 - 16);
    const cy = clamp((note.y || 360) + 12, ARENA_CONFIG.bounds.top + 48, ARENA_CONFIG.bounds.bottom - 24);
    drawBox(ctx, { x: cx - w * 0.5, y: cy - h * 0.5, w, h }, '#FDF8EC', '#14161F', 2, 6);
    ctx.fillStyle = '#FFB703';
    ctx.fillRect(cx - w * 0.5 + 4, cy - h * 0.5 + 4, 5, h - 8);
    drawLabel(ctx, note.text, cx + 4, cy + 0.5, 11, '#14161F', 'center', 800);
    ctx.restore();
  }
}

function drawToastRibbon(ctx, y, w, h, timer, accent, border, text) {
  const x = (ARENA_CONFIG.width - w) * 0.5;
  ctx.save();
  ctx.globalAlpha = clamp(timer / 0.35, 0, 1);
  ctx.fillStyle = '#14161F';
  drawRoundedRect(ctx, x + 2.5, y + 2.5, w, h, 8);
  ctx.fill();
  drawBox(ctx, { x, y, w, h }, '#FDF8EC', border, 2.4, 8);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 6, y + 5, 8, h - 10);
  drawLabel(ctx, text, x + w * 0.5 + 4, y + h * 0.5 + 0.5, 13, '#14161F');
  ctx.restore();
}

function drawStandardCallout(ctx, callout) {
  ctx.rotate(-0.055);
  ctx.textBaseline = 'middle';
  const text = String(callout.text || '');
  const m = text.match(/^(.*?)\s*\b(x[2-8])(?![.\d])\s*(.*)$/);
  const color = callout.color || '#FFB703';

  if (!m) {
    ctx.textAlign = 'center';
    drawOutlinedCalloutSpan(ctx, text, 0, 0, color);
    return;
  }

  const before = m[1].trim();
  const token = m[2];
  const after = m[3].trim();
  const wBefore = before ? textWidth(ctx, before, 20) : 0;
  const wAfter = after ? textWidth(ctx, after, 20) : 0;
  const pillW = Math.max(38, Math.ceil(textWidth(ctx, token, 16) + 18));
  const gap = 12;
  let cx = -(wBefore + (before ? gap : 0) + pillW + (after ? gap : 0) + wAfter) * 0.5;

  ctx.textAlign = 'left';
  if (before) {
    drawOutlinedCalloutSpan(ctx, before, cx, 0, color);
    cx += wBefore + gap;
  }
  ctx.save();
  ctx.fillStyle = '#14161F';
  drawRoundedRect(ctx, cx + 2.5, -10.5, pillW, 26, 7);
  ctx.fill();
  drawBox(ctx, { x: cx, y: -13, w: pillW, h: 26 }, '#FFB703', '#14161F', 2.5, 7);
  drawLabel(ctx, token, cx + pillW * 0.5, 0.5, 16, '#14161F');
  ctx.restore();

  cx += pillW + gap;
  if (after) drawOutlinedCalloutSpan(ctx, after, cx, 0, color);
}

function drawOutlinedCalloutSpan(ctx, text, x, y, color) {
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillStyle = '#14161F';
  ctx.fillText(text, x + 2.5, y + 2.5);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawSpeechBubble(ctx, text, tailDir) {
  const bw = Math.max(116, Math.ceil(textWidth(ctx, text, 18) + 32));
  const bh = 38;
  const bx = -bw * 0.5;
  const by = -bh * 0.5;
  const tail = tailDir === 'down-left' ? [bx + 26, bx + 8, bx + 44] : tailDir === 'down-right' ? [bx + bw - 44, bx + bw - 8, bx + bw - 26] : [-10, 0, 10];
  drawBubbleBox(ctx, bx, by, bw, bh, 10, tail[0], tail[1], by + bh + 17, tail[2]);
  drawLabel(ctx, text, 0, 1, 18, '#14161F');
}

function drawAbilityCell(ctx, { x, y, w, h, label, ratio, accent, readyText }) {
  const ready = ratio >= 0.999;
  drawBox(ctx, { x, y, w, h }, '#FDF8EC', '#14161F', 1.8, 5);
  if (readyText) {
    ctx.fillStyle = ready ? accent : 'rgba(141, 153, 184, 0.35)';
    ctx.fillRect(x + 4, y + h - 6, (w - 8) * ratio, 3.5);
  }
  drawLabel(ctx, label, readyText ? x + 8 : x + w * 0.5, y + (readyText ? 13 : 16), readyText ? 10.5 : 11.5, '#14161F', readyText ? 'left' : 'center', 800);
  if (readyText && ready) drawLabel(ctx, readyText, x + w - 8, y + 13, 9.5, accent === '#FFB703' ? '#B45309' : accent, 'right');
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

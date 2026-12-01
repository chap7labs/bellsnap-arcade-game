// Title/Attract overlay, Game Over freeze-frame debrief with killer spotlight, and Pause modal.
import { ARENA_CONFIG, BIOME_PALETTES } from './config.js';
import { buildFatalHitReport } from './deathDiagnostics.js';

const FONT_BASE = 'system-ui, sans-serif';

export function renderTitleAttractScreen(ctx, state) {
  const card = { x: 250, y: 74, w: 780, h: 572 };
  const startButton = { x: 430, y: 568, w: 420, h: 54 };
  state.uiRects = { ...(state.uiRects || {}), startButton };

  ctx.save();
  ctx.fillStyle = 'rgba(20, 22, 31, 0.28)';
  ctx.fillRect(0, ARENA_CONFIG.marqueeHeight, ARENA_CONFIG.width, ARENA_CONFIG.height - ARENA_CONFIG.marqueeHeight);
  drawShadowCard(ctx, card, '#FDF8EC', '#14161F', 4, 14, 8);

  drawTitleEmblemBell(ctx, 640, 128, Math.sin(state.elapsedTime * 3.2) * 0.16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 66px ${FONT_BASE}`;
  ctx.fillStyle = '#F02835';
  ctx.fillText('BELLSNAP', 645, 204);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText('BELLSNAP', 640, 199);
  ctx.fillStyle = '#FFB703';
  ctx.fillText('BELLSNAP', 640, 199);

  ctx.fillStyle = '#14161F';
  ctx.font = `900 15px ${FONT_BASE}`;
  ctx.fillText('TETHER-BELL RISK-CHAIN ARENA', 640, 246);

  const rules = [
    { step: '1. SWING BELL', sub: 'WASD / ARROWS · 148px ORBIT', color: '#FFB703', icon: 'bell' },
    { step: '2. SNAP-REEL', sub: 'SPACE / LMB · CLEAVE + SHARDS', color: '#F02835', icon: 'snap' },
    { step: '3. GRAZE FOR x8', sub: 'SHIFT / RMB · NEAR-MISS CHAIN', color: '#1D6BFF', icon: 'dash' },
  ];
  rules.forEach((rule, i) => {
    const r = { x: card.x + 28 + i * 246, y: 272, w: 232, h: 72 };
    drawBox(ctx, r, '#EFE6D2', '#14161F', 2.5, 8);
    ctx.fillStyle = rule.color;
    ctx.fillRect(r.x + 7, r.y + 8, 8, r.h - 16);
    drawRuleBadgeIcon(ctx, r.x + 33, r.y + 23, rule.icon);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#14161F';
    ctx.font = `900 16px ${FONT_BASE}`;
    ctx.fillText(rule.step, r.x + 50, r.y + 24);
    ctx.fillStyle = '#575046';
    ctx.font = `700 11px ${FONT_BASE}`;
    ctx.fillText(rule.sub, r.x + 22, r.y + 51);
  });

  const tbl = { x: card.x + 150, y: 362, w: 480, h: 186 };
  drawBox(ctx, tbl, '#F5EEE0', '#14161F', 2.5, 8);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14161F';
  ctx.font = `900 14px ${FONT_BASE}`;
  ctx.fillText('CABINET HIGH SCORES · TOP 5', 640, tbl.y + 20);

  (state.highScores || []).slice(0, 5).forEach((entry, i) => {
    const rowY = tbl.y + 48 + i * 28;
    ctx.fillStyle = i === 0 ? '#F02835' : '#14161F';
    ctx.font = `800 15px ${FONT_BASE}`;
    ctx.textAlign = 'left';
    ctx.fillText(`#${i + 1}  ${entry.initials}`, tbl.x + 34, rowY);
    ctx.textAlign = 'center';
    ctx.fillText(`WAVE ${String(entry.wave).padStart(2, '0')}`, tbl.x + 240, rowY);
    ctx.textAlign = 'right';
    ctx.fillText(formatScore(entry.score), tbl.x + tbl.w - 34, rowY);
  });

  drawShadowCard(ctx, startButton, '#FFB703', '#14161F', 3, 10, 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14161F';
  ctx.font = `900 20px ${FONT_BASE}`;
  ctx.fillText('[SPACE / CLICK] START · 1 CREDIT', 640, startButton.y + 28);
  ctx.restore();
  return startButton;
}

export function renderGameOverDebrief(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const isFurnace = state.biome === 'furnace';
  const report = buildFatalHitReport(state);
  const card = { x: 548, y: 78, w: 668, h: 550 };
  const retryButton = { x: card.x + 114, y: card.y + 474, w: 440, h: 52 };
  state.uiRects = { ...(state.uiRects || {}), retryButton };

  ctx.save();
  drawFatalSpotlight(ctx, report);
  drawShadowCard(ctx, card, palette.cardBg, isFurnace ? '#FFB703' : '#14161F', 3.5, 12, 7);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 46px ${FONT_BASE}`;
  ctx.fillStyle = '#14161F';
  ctx.fillText('GAME OVER', card.x + card.w * 0.5 + 3, card.y + 47);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText('GAME OVER', card.x + card.w * 0.5, card.y + 44);
  ctx.fillStyle = '#F02835';
  ctx.fillText('GAME OVER', card.x + card.w * 0.5, card.y + 44);

  ctx.fillStyle = palette.muted;
  ctx.font = `800 13px ${FONT_BASE}`;
  ctx.fillText('FINAL SCORE', card.x + card.w * 0.5, card.y + 86);
  ctx.fillStyle = palette.ink;
  ctx.font = `900 42px ${FONT_BASE}`;
  ctx.fillText(formatScore(state.score), card.x + card.w * 0.5, card.y + 120);

  const tiles = [
    ['HIGH SCORE', formatScore(state.highScore), palette.ink],
    ['WAVE REACHED', `WAVE ${String(state.wave).padStart(2, '0')}`, palette.ink],
    ['MAX CHAIN', `x${state.maxChain}`, '#FFB703'],
  ];
  tiles.forEach(([label, val, color], i) => {
    const r = { x: card.x + 28 + i * 208, y: card.y + 154, w: 196, h: 56 };
    drawBox(ctx, r, isFurnace ? '#141A2E' : '#EFE6D2', '#14161F', 2, 7);
    ctx.fillStyle = palette.muted;
    ctx.font = `800 11px ${FONT_BASE}`;
    ctx.fillText(label, r.x + 98, r.y + 17);
    ctx.fillStyle = color;
    ctx.font = `900 20px ${FONT_BASE}`;
    ctx.fillText(val, r.x + 98, r.y + 39);
  });

  const box = { x: card.x + 28, y: card.y + 224, w: card.w - 56, h: 82 };
  drawBox(ctx, box, 'rgba(240, 40, 53, 0.14)', '#F02835', 2.5, 8);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F02835';
  ctx.font = `900 13px ${FONT_BASE}`;
  ctx.fillText('FATAL HIT REPORT', box.x + 16, box.y + 20);
  ctx.fillStyle = palette.ink;
  ctx.font = `900 15px ${FONT_BASE}`;
  ctx.fillText(`ELIMINATED BY: ${report.killerName} — ${report.attackLabel} (${report.timingNote})`, box.x + 16, box.y + 44);
  ctx.fillStyle = palette.muted;
  ctx.font = `700 12px ${FONT_BASE}`;
  ctx.fillText(`HIT POS (${report.hitX}, ${report.hitY}) · GRAZES ${report.grazeCount} · SNAP CLEAVES ${report.cleaveCount}`, box.x + 16, box.y + 65);

  drawWaveSparkline(ctx, box.x, card.y + 320, box.w, 138, state.waveScoreHistory, palette, isFurnace);

  drawShadowCard(ctx, retryButton, '#FFB703', '#14161F', 3, 9, 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14161F';
  ctx.font = `900 19px ${FONT_BASE}`;
  ctx.fillText('[R] / [SPACE] INSTANT RETRY', retryButton.x + retryButton.w * 0.5, retryButton.y + 27);
  ctx.restore();
  return retryButton;
}

export function renderPauseOverlay(ctx, state, audioMuted = false) {
  const modal = { x: 430, y: 210, w: 420, h: 278 };
  const resumeButton = { x: 480, y: 294, w: 320, h: 46 };
  const restartButton = { x: 480, y: 352, w: 320, h: 46 };
  const muteButton = { x: 480, y: 410, w: 320, h: 46 };
  state.uiRects = { ...(state.uiRects || {}), resumeButton, restartButton, muteButton };

  ctx.save();
  ctx.fillStyle = 'rgba(13, 18, 34, 0.56)';
  ctx.fillRect(0, ARENA_CONFIG.marqueeHeight, ARENA_CONFIG.width, ARENA_CONFIG.height - ARENA_CONFIG.marqueeHeight);
  drawShadowCard(ctx, modal, '#FDF8EC', '#14161F', 3.5, 12, 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#14161F';
  ctx.font = `900 32px ${FONT_BASE}`;
  ctx.fillText('PAUSED', 640, modal.y + 44);

  const buttons = [
    [resumeButton, '[P / ESC] RESUME', '#FFB703'],
    [restartButton, '[R] RESTART', '#EFE6D2'],
    [muteButton, audioMuted ? '[M] UNMUTE (SFX OFF)' : '[M] MUTE (SFX ON)', '#EFE6D2'],
  ];
  for (const [rect, label, fill] of buttons) {
    drawBox(ctx, rect, fill, '#14161F', 2.8, 8);
    ctx.fillStyle = '#14161F';
    ctx.font = `900 16px ${FONT_BASE}`;
    ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 1);
  }
  ctx.restore();
}

function drawFatalSpotlight(ctx, report) {
  const { hitX, hitY, sourceX, sourceY } = report;
  ctx.save();
  ctx.fillStyle = 'rgba(240, 40, 53, 0.14)';
  ctx.beginPath();
  ctx.arc(hitX, hitY, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#F02835';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(hitX, hitY, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(hitX, hitY, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (Math.hypot(hitX - sourceX, hitY - sourceY) > 18) {
    const ang = Math.atan2(hitY - sourceY, hitX - sourceX);
    const tipX = hitX - Math.cos(ang) * 24;
    const tipY = hitY - Math.sin(ang) * 24;
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = '#F02835';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sourceX, sourceY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#F02835';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - Math.cos(ang - 0.5) * 14, tipY - Math.sin(ang - 0.5) * 14);
    ctx.lineTo(tipX - Math.cos(ang + 0.5) * 14, tipY - Math.sin(ang + 0.5) * 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  drawBox(ctx, { x: hitX - 42, y: hitY - 78, w: 84, h: 24 }, '#F02835', '#14161F', 2.5, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 12px ${FONT_BASE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FATAL HIT', hitX, hitY - 66);
  ctx.restore();
}

function drawWaveSparkline(ctx, x, y, w, h, history, palette, isFurnace) {
  ctx.save();
  drawBox(ctx, { x, y, w, h }, isFurnace ? '#141A2E' : '#EFE6D2', '#14161F', 2, 8);
  ctx.fillStyle = palette.muted;
  ctx.font = `900 12px ${FONT_BASE}`;
  ctx.textAlign = 'left';
  ctx.fillText('WAVE SCORE PROGRESSION', x + 14, y + 18);

  const items = history && history.length > 0 ? history : [{ wave: 1, score: 0 }];
  const maxVal = Math.max(1000, ...items.map((item) => item.score || 0));
  const padX = x + 28;
  const padY = y + 36;
  const plotW = w - 56;
  const plotH = h - 62;

  ctx.strokeStyle = isFurnace ? '#2A3554' : '#D5C7AC';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, padY + plotH);
  ctx.lineTo(padX + plotW, padY + plotH);
  ctx.stroke();

  const stepX = items.length > 1 ? plotW / (items.length - 1) : 0;
  ctx.strokeStyle = '#1D6BFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  items.forEach((pt, idx) => {
    const px = items.length > 1 ? padX + idx * stepX : padX + plotW * 0.5;
    const py = padY + plotH - (pt.score / maxVal) * plotH;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  items.forEach((pt, idx) => {
    const px = items.length > 1 ? padX + idx * stepX : padX + plotW * 0.5;
    const py = padY + plotH - (pt.score / maxVal) * plotH;
    ctx.fillStyle = idx === items.length - 1 ? '#FFB703' : '#1D6BFF';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.muted;
    ctx.font = `800 10px ${FONT_BASE}`;
    ctx.textAlign = 'center';
    ctx.fillText(`W${pt.wave}`, px, y + h - 12);
  });
  ctx.restore();
}

function drawRuleBadgeIcon(ctx, cx, cy, kind) {
  ctx.save();
  ctx.translate(cx, cy);

  drawBox(ctx, { x: -12, y: -12, w: 24, h: 24 }, '#FDF8EC', '#14161F', 2, 5);

  if (kind === 'bell') {
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.quadraticCurveTo(0, -9, 4, -6);
    ctx.lineTo(6.5, 3);
    ctx.lineTo(8, 5.5);
    ctx.lineTo(-8, 5.5);
    ctx.lineTo(-6.5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F02835';
    ctx.beginPath();
    ctx.arc(0, 7, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'snap') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    ctx.strokeStyle = '#F02835';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(6.5, 1.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1D6BFF';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, -7);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-4, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -4.5);
    ctx.lineTo(-3.5, 0);
    ctx.lineTo(-7, 4.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawTitleEmblemBell(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = '#14161F';
  ctx.beginPath();
  ctx.arc(3, 3, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFB703';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-12, -16);
  ctx.quadraticCurveTo(0, -24, 12, -16);
  ctx.lineTo(19, 10);
  ctx.lineTo(24, 18);
  ctx.lineTo(-24, 18);
  ctx.lineTo(-19, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F02835';
  ctx.beginPath();
  ctx.arc(0, 21, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawShadowCard(ctx, rect, fill, stroke, lineWidth, radius, offset) {
  ctx.fillStyle = '#14161F';
  drawRoundedRect(ctx, rect.x + offset, rect.y + offset, rect.w, rect.h, radius);
  ctx.fill();
  drawBox(ctx, rect, fill, stroke, lineWidth, radius);
}

function drawBox(ctx, rect, fill, stroke, lineWidth, radius) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.fill();
  ctx.stroke();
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

function formatScore(score) {
  return Math.max(0, Math.floor(score)).toLocaleString('en-US').padStart(7, '0');
}

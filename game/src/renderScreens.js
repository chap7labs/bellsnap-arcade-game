// Title/Attract overlay, Game Over freeze-frame debrief with killer spotlight, and Pause modal.
import { ARENA_CONFIG, BIOME_PALETTES } from './config.js';
import { buildFatalHitReport } from './deathDiagnostics.js';

const FONT_BASE = 'system-ui, sans-serif';

export function renderTitleAttractScreen(ctx, state) {
  const card = { x: 250, y: 74, w: 780, h: 572 };
  const startButton = { x: 400, y: 564, w: 480, h: 60 };
  state.uiRects = { ...(state.uiRects || {}), startButton };

  ctx.save();
  ctx.fillStyle = 'rgba(20, 22, 31, 0.28)';
  ctx.fillRect(0, ARENA_CONFIG.marqueeHeight, ARENA_CONFIG.width, ARENA_CONFIG.height - ARENA_CONFIG.marqueeHeight);
  drawShadowCard(ctx, card, '#FDF8EC', '#14161F', 4, 14, 8);

  drawTitleEmblemBell(ctx, 640, 124, Math.sin(state.elapsedTime * 3.2) * 0.16, 1.25);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 78px ${FONT_BASE}`;
  ctx.fillStyle = '#F02835';
  ctx.fillText('BELLSNAP', 645, 204);
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText('BELLSNAP', 640, 198);
  ctx.fillStyle = '#FFB703';
  ctx.fillText('BELLSNAP', 640, 198);

  ctx.fillStyle = '#14161F';
  ctx.font = `900 15px ${FONT_BASE}`;
  ctx.fillText('TETHER-BELL RISK-CHAIN ARENA', 640, 248);

  const rules = [
    { step: '1. SWING', sub: 'WASD / ARROWS', color: '#FFB703', icon: 'bell' },
    { step: '2. SNAP-REEL', sub: 'SPACE / LMB', color: '#F02835', icon: 'snap' },
    { step: '3. GRAZE x8', sub: 'SHIFT / RMB', color: '#1D6BFF', icon: 'dash' },
  ];
  rules.forEach((rule, i) => {
    const r = { x: card.x + 26 + i * 248, y: 268, w: 234, h: 82 };
    drawBox(ctx, r, '#EFE6D2', '#14161F', 2.8, 9);
    ctx.fillStyle = rule.color;
    ctx.fillRect(r.x + 7, r.y + 8, 8, r.h - 16);
    drawRuleBadgeIcon(ctx, r.x + 40, r.y + 41, rule.icon);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#14161F';
    ctx.font = `900 20px ${FONT_BASE}`;
    ctx.fillText(rule.step, r.x + 66, r.y + 29);
    ctx.fillStyle = '#575046';
    ctx.font = `800 13px ${FONT_BASE}`;
    ctx.fillText(rule.sub, r.x + 66, r.y + 56);
  });

  const tbl = { x: card.x + 120, y: 368, w: 540, h: 178 };
  drawBox(ctx, tbl, '#F5EEE0', '#14161F', 2.8, 9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14161F';
  ctx.font = `900 15px ${FONT_BASE}`;
  ctx.fillText('CABINET HIGH SCORES · TOP 3', 640, tbl.y + 22);

  (state.highScores || []).slice(0, 3).forEach((entry, i) => {
    const rowY = tbl.y + 58 + i * 40;
    ctx.fillStyle = i === 0 ? '#F02835' : '#14161F';
    ctx.font = `900 22px ${FONT_BASE}`;
    ctx.textAlign = 'left';
    ctx.fillText(`#${i + 1}  ${entry.initials}`, tbl.x + 36, rowY);
    ctx.textAlign = 'center';
    ctx.fillText(`WAVE ${String(entry.wave).padStart(2, '0')}`, tbl.x + 270, rowY);
    ctx.textAlign = 'right';
    ctx.fillText(formatScore(entry.score), tbl.x + tbl.w - 36, rowY);
  });

  drawShadowCard(ctx, startButton, '#FFB703', '#14161F', 3.4, 10, 5);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14161F';
  ctx.font = `900 23px ${FONT_BASE}`;
  ctx.fillText('[SPACE / CLICK] START · 1 CREDIT', 640, startButton.y + 31);
  ctx.restore();
  return startButton;
}

export function renderGameOverDebrief(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const isFurnace = state.biome === 'furnace';
  const report = buildFatalHitReport(state);
  const card = { x: 548, y: 74, w: 668, h: 562 };
  const retryButton = { x: card.x + 84, y: card.y + 482, w: 500, h: 58 };
  state.uiRects = { ...(state.uiRects || {}), retryButton };

  ctx.save();
  drawFatalSpotlight(ctx, report);
  drawShadowCard(ctx, card, palette.cardBg, isFurnace ? '#FFB703' : '#14161F', 3.5, 12, 7);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 54px ${FONT_BASE}`;
  ctx.fillStyle = '#14161F';
  ctx.fillText('GAME OVER', card.x + card.w * 0.5 + 3, card.y + 49);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText('GAME OVER', card.x + card.w * 0.5, card.y + 46);
  ctx.fillStyle = '#F02835';
  ctx.fillText('GAME OVER', card.x + card.w * 0.5, card.y + 46);

  ctx.fillStyle = palette.muted;
  ctx.font = `800 13px ${FONT_BASE}`;
  ctx.fillText('FINAL SCORE', card.x + card.w * 0.5, card.y + 88);
  ctx.fillStyle = palette.ink;
  ctx.font = `900 52px ${FONT_BASE}`;
  ctx.fillText(formatScore(state.score), card.x + card.w * 0.5, card.y + 125);

  const tiles = [
    ['HIGH SCORE', formatScore(state.highScore), palette.ink],
    ['WAVE REACHED', `WAVE ${String(state.wave).padStart(2, '0')}`, palette.ink],
    ['MAX CHAIN', `x${state.maxChain}`, '#FFB703'],
  ];
  tiles.forEach(([label, val, color], i) => {
    const r = { x: card.x + 28 + i * 208, y: card.y + 162, w: 196, h: 62 };
    drawBox(ctx, r, isFurnace ? '#141A2E' : '#EFE6D2', '#14161F', 2.4, 8);
    ctx.fillStyle = palette.muted;
    ctx.font = `800 12px ${FONT_BASE}`;
    ctx.fillText(label, r.x + 98, r.y + 18);
    ctx.fillStyle = color;
    ctx.font = `900 24px ${FONT_BASE}`;
    ctx.fillText(val, r.x + 98, r.y + 43);
  });

  const box = { x: card.x + 28, y: card.y + 238, w: card.w - 56, h: 52 };
  drawBox(ctx, box, '#F02835', '#14161F', 3, 8);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  const bannerText = formatFatalBannerText(report);
  ctx.font = `900 19px ${FONT_BASE}`;
  if (ctx.measureText(bannerText).width > box.w - 28) {
    ctx.font = `900 16px ${FONT_BASE}`;
  }
  ctx.fillText(bannerText, box.x + box.w * 0.5, box.y + box.h * 0.5 + 1);

  drawWaveSparkline(ctx, box.x, card.y + 304, box.w, 162, state.waveScoreHistory, palette, isFurnace);

  drawShadowCard(ctx, retryButton, '#FFB703', '#14161F', 3.4, 10, 5);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14161F';
  ctx.font = `900 23px ${FONT_BASE}`;
  ctx.fillText('[R] / [SPACE] INSTANT RETRY', retryButton.x + retryButton.w * 0.5, retryButton.y + 30);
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

  // Cracked-bell / dizzy starburst sparks around the downed hero.
  const rays = [
    [-0.95, 28],
    [-0.35, 34],
    [0.28, 30],
    [1.15, 26],
    [2.15, 32],
    [2.85, 28],
    [-2.25, 34],
  ];
  for (const [ang, dist] of rays) {
    const sx = hitX + Math.cos(ang) * dist;
    const sy = hitY + Math.sin(ang) * dist;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -4.5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Cracked-bell dizzy emblem above downed hero.
  ctx.save();
  ctx.translate(hitX + 24, hitY - 28);
  ctx.rotate(0.24);
  ctx.fillStyle = '#FFB703';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.quadraticCurveTo(0, -12, 6, -8);
  ctx.lineTo(9, 4);
  ctx.lineTo(-9, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#F02835';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1, -8);
  ctx.lineTo(-2, -2);
  ctx.lineTo(2, 3);
  ctx.stroke();
  ctx.restore();

  // Bold cream comic speech bubble pointing to downed hero.
  const bubbleText = report.timingNote.endsWith('!') ? report.timingNote : `${report.timingNote}!`;
  ctx.font = `900 17px ${FONT_BASE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(bubbleText).width;
  const bw = Math.max(132, Math.ceil(tw + 28));
  const bh = 36;
  const bcx = hitX - 18;
  const bcy = hitY - 92;
  const bx = bcx - bw * 0.5;
  const by = bcy - bh * 0.5;

  const traceHeroBubble = (ox, oy) => {
    drawRoundedRect(ctx, bx + ox, by + oy, bw, bh, 9);
    ctx.moveTo(bcx + 2 + ox, by + bh + oy - 2);
    ctx.lineTo(hitX - 4 + ox, hitY - 36 + oy);
    ctx.lineTo(bcx + 22 + ox, by + bh + oy - 2);
  };
  ctx.fillStyle = '#14161F';
  traceHeroBubble(3, 3);
  ctx.fill();
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  traceHeroBubble(0, 0);
  ctx.stroke();
  ctx.fillStyle = '#FDF8EC';
  traceHeroBubble(0, 0);
  ctx.fill();
  ctx.fillStyle = '#14161F';
  ctx.fillText(bubbleText, bcx, bcy + 1);

  drawBox(ctx, { x: hitX - 44, y: hitY + 56, w: 88, h: 24 }, '#F02835', '#14161F', 2.5, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 12px ${FONT_BASE}`;
  ctx.fillText('FATAL HIT', hitX, hitY + 68);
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
  ctx.lineWidth = 5;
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
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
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

  drawBox(ctx, { x: -17, y: -17, w: 34, h: 34 }, '#FDF8EC', '#14161F', 2.4, 6);
  ctx.scale(1.36, 1.36);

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

function drawTitleEmblemBell(ctx, cx, cy, angle, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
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

function formatFatalBannerText(report) {
  const killer = String(report.killerName || 'ARENA HAZARD').toUpperCase();
  const rawAttack = String(report.attackLabel || 'HIT').toUpperCase();
  let conciseAttack = rawAttack;
  if (rawAttack.includes('DASH')) conciseAttack = 'DASH';
  else if (rawAttack.includes('LASER')) conciseAttack = 'LASER';
  else if (rawAttack.includes('MORTAR')) conciseAttack = 'MORTAR';
  else if (rawAttack.includes('SHARD')) conciseAttack = 'SHARD';
  else if (rawAttack.includes('SHIELD')) conciseAttack = 'BASH';
  else conciseAttack = rawAttack.split(/\s+/).pop() || 'HIT';
  return `FATAL HIT: ${killer} ${conciseAttack} (${report.timingNote})`;
}

function formatScore(score) {
  return Math.max(0, Math.floor(score)).toLocaleString('en-US').padStart(7, '0');
}

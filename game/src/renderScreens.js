// Title/Attract screen, Foundry Temper picker, Ranked Game Over debrief, and Pause modal.
import { ARENA_CONFIG, clamp } from './config.js';
import { buildFatalHitReport } from './deathDiagnostics.js';
import { getFeatSummary } from './feats.js';
import { ARCADE_MODES, computeRunRank } from './modes.js';
import {
  drawBellShape,
  drawBox,
  drawBubbleBox,
  drawLabel,
  drawLine,
  drawRosterIcon,
  drawShadowCard,
  fillCircle,
  fillStrokeCircle,
  fillStrokePoly,
  formatPoints,
  strokeCircle,
  textWidth,
} from './renderEntities.js';

export function renderTitleAttractScreen(ctx, state) {
  const card = { x: 184, y: 72, w: 912, h: 576 };
  const startButton = { x: 356, y: 560, w: 568, h: 64 };

  ctx.save();
  drawBackdrop(ctx, 'rgba(20, 22, 31, 0.28)');
  drawShadowCard(ctx, card, '#FDF8EC', '#14161F', 4, 14, 8);
  drawTitleEmblemBell(ctx, 640, 106, Math.sin(state.elapsedTime * 3.2) * 0.16, 0.88);

  drawLabel(ctx, 'BELLSNAP', 644, 158, 54, '#F02835');
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText('BELLSNAP', 640, 154);
  drawLabel(ctx, 'BELLSNAP', 640, 154, 54, '#FFB703');
  drawLabel(ctx, 'ONE RULE: SNAP NEARER TO SWELL POT · RING CORNER BELL TO BANK · 60 WAVES · 12 TEMPERS · 24 FEATS', 640, 194, 12, '#14161F');

  [
    ['skitter', 'SKITTER PIN', '150'],
    ['lancer', 'VOLT LANCER', '300'],
    ['mortar', 'SHARD MORTAR', '350'],
    ['ward', 'MIRROR WARD', '400'],
    ['pendulum', 'BRASS PENDULUM', '[W5]'],
    ['kiln', 'CLOCKWORK KILN', '[W10]'],
  ].forEach(([kind, name, tag], i) => {
    const r = { x: 208 + i * 145, y: 212, w: 136, h: 82 };
    drawBox(ctx, r, '#F5EEE0', '#14161F', 2.2, 8);
    drawRosterIcon(ctx, kind, r.x + r.w * 0.5, r.y + 29, 0.82);
    drawLabel(ctx, name, r.x + r.w * 0.5, r.y + 58, 10, '#14161F');
    drawLabel(ctx, tag, r.x + r.w * 0.5, r.y + 72, 11, tag[0] === '[' ? '#F02835' : '#B45309');
  });

  const activeMode = state.mode || 'arcade';
  const modeButtons = [
    [ARCADE_MODES.arcade.id, '[1] ARCADE'],
    [ARCADE_MODES.boss_rush.id, '[2] BOSS RUSH'],
    [ARCADE_MODES.daily_seed.id, '[3] DAILY SEED'],
    [ARCADE_MODES.sudden_death.id, '[4] SUDDEN DEATH'],
  ].map(([id, label], i) => {
    const rect = { id, x: 208 + i * 219, y: 306, w: 206, h: 40 };
    drawBox(ctx, rect, activeMode === id ? '#FFB703' : '#EFE6D2', '#14161F', 2.6, 8);
    drawLabel(ctx, label, rect.x + rect.w * 0.5, rect.y + 21, 13.5, '#14161F');
    return rect;
  });
  state.uiRects = { ...(state.uiRects || {}), startButton, modeButtons };

  const leftBox = { x: 208, y: 358, w: 422, h: 188 };
  const rightBox = { x: 646, y: 358, w: 422, h: 188 };
  drawBox(ctx, leftBox, '#EFE6D2', '#14161F', 2.5, 9);
  drawBox(ctx, rightBox, '#F5EEE0', '#14161F', 2.5, 9);

  [
    ['1. SWING & SNAP NEAR HEART', 'WASD + SPACE / LMB · SWELL POT', '#FFB703', 'bell'],
    ['2. GRAZE-DASH THREATS', 'SHIFT / RMB · BUILD x16 CHAIN', '#1D6BFF', 'dash'],
    ['3. RING CORNER BELL TO BANK', 'DASH OR SNAP BELL TO LOCK SCORE', '#F02835', 'snap'],
  ].forEach(([step, sub, color, icon], i) => {
    const ry = leftBox.y + 12 + i * 56;
    drawBox(ctx, { x: leftBox.x + 12, y: ry, w: leftBox.w - 24, h: 48 }, '#FDF8EC', '#14161F', 2, 7);
    ctx.fillStyle = color;
    ctx.fillRect(leftBox.x + 18, ry + 7, 6, 34);
    drawRuleBadgeIcon(ctx, leftBox.x + 48, ry + 24, icon);
    drawLabel(ctx, step, leftBox.x + 72, ry + 18, 14, '#14161F', 'left');
    drawLabel(ctx, sub, leftBox.x + 72, ry + 35, 10.5, '#575046', 'left', 800);
  });

  drawLabel(ctx, 'TOP 3 HIGH SCORES', rightBox.x + rightBox.w * 0.5, rightBox.y + 24, 14, '#14161F');
  (state.highScores || []).slice(0, 3).forEach((entry, i) => {
    const rowY = rightBox.y + 62 + i * 44;
    const col = i === 0 ? '#F02835' : '#14161F';
    const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';
    drawLabel(ctx, `#${i + 1} ${entry.initials}`, rightBox.x + 24, rowY, 19, col, 'left', 900, mono);
    drawLabel(ctx, `W${String(entry.wave).padStart(2, '0')}`, rightBox.x + 188, rowY, 19, col, 'center', 900, mono);
    drawLabel(ctx, formatScore(entry.score), rightBox.x + rightBox.w - 24, rowY, 19, col, 'right', 900, mono);
  });

  drawShadowCard(ctx, startButton, '#FFB703', '#14161F', 3.4, 10, 5);
  drawLabel(ctx, '[SPACE / CLICK] START · 1 CREDIT', 640, startButton.y + 33, 22, '#14161F');
  ctx.restore();
  return startButton;
}

export function renderModPickerOverlay(ctx, state) {
  const modal = { x: 190, y: 154, w: 900, h: 392 };
  const modCards = [];

  ctx.save();
  drawBackdrop(ctx, 'rgba(13, 18, 34, 0.56)');
  drawShadowCard(ctx, modal, '#FDF8EC', '#14161F', 4, 14, 7);
  drawLabel(ctx, 'FOUNDRY TEMPER · BOOST / RISK COST · PICK 1 OF 3 [1 / 2 / 3]', 640, modal.y + 40, 21, '#14161F');
  drawLabel(ctx, `WAVE ${String(state.wave).padStart(2, '0')} CLEARED · CHOOSE A COSTED TEMPER`, 640, modal.y + 72, 13, '#6E675C', 'center', 800);

  (state.modChoices || []).slice(0, 3).forEach((mod, i) => {
    const r = { x: modal.x + 32 + i * 288, y: modal.y + 100, w: 260, h: 260 };
    modCards.push(r);
    drawShadowCard(ctx, r, '#F5EEE0', '#14161F', 3, 10, 4);
    ctx.fillStyle = mod.accent || '#FFB703';
    ctx.fillRect(r.x + 14, r.y + 14, r.w - 28, 8);
    drawBox(ctx, { x: r.x + 18, y: r.y + 36, w: 42, h: 28 }, '#14161F', '#14161F', 2, 6);
    drawLabel(ctx, `[${i + 1}]`, r.x + 39, r.y + 51, 14, '#FFB703');
    drawBox(ctx, { x: r.x + 70, y: r.y + 36, w: 96, h: 28 }, mod.accent || '#FFB703', '#14161F', 2, 6);
    drawLabel(ctx, mod.tag || 'TMP', r.x + 118, r.y + 51, 13, '#14161F');
    drawLabel(ctx, mod.name, r.x + r.w * 0.5, r.y + 104, 20, '#14161F');

    const parts = String(mod.desc || '').split(' / ');
    if (parts.length > 1) {
      drawLabel(ctx, parts[0], r.x + r.w * 0.5, r.y + 140, 15, '#14161F');
      drawLabel(ctx, `COST: ${parts[1]}`, r.x + r.w * 0.5, r.y + 165, 13.5, '#A81420', 'center', 800);
    } else {
      drawLabel(ctx, mod.desc, r.x + r.w * 0.5, r.y + 150, 15, '#4A443B', 'center', 800);
    }
    drawBox(ctx, { x: r.x + 28, y: r.y + 202, w: r.w - 56, h: 38 }, '#FFB703', '#14161F', 2.4, 7);
    drawLabel(ctx, `PRESS [${i + 1}] OR CLICK`, r.x + r.w * 0.5, r.y + 222, 13, '#14161F');
  });

  state.uiRects = { ...(state.uiRects || {}), modCards };
  ctx.restore();
  return modCards;
}

export function renderGameOverDebrief(ctx, state) {
  const cardBg = '#FDF8EC';
  const ink = '#14161F';
  const muted = '#5D564C';
  const report = buildFatalHitReport(state);
  const rank = computeRunRank(state.score);
  const card = { x: 504, y: 72, w: 736, h: 576 };
  const retryButton = { x: card.x + 84, y: card.y + 498, w: 568, h: 58 };
  state.uiRects = { ...(state.uiRects || {}), retryButton };

  ctx.save();
  drawFatalSpotlight(ctx, report);
  drawShadowCard(ctx, card, cardBg, ink, 3.5, 12, 7);

  drawLabel(ctx, 'GAME OVER', card.x + 31, card.y + 42, 38, ink, 'left');
  ctx.lineWidth = 5;
  ctx.strokeStyle = ink;
  ctx.strokeText('GAME OVER', card.x + 28, card.y + 40);
  drawLabel(ctx, 'GAME OVER', card.x + 28, card.y + 40, 38, '#F02835', 'left');
  drawLabel(ctx, `FINAL SCORE · WAVE ${String(state.wave).padStart(2, '0')} · MAX x${state.maxChain}`, card.x + 28, card.y + 72, 11, muted, 'left', 800);
  drawLabel(ctx, formatScore(state.score), card.x + 28, card.y + 100, 42, ink, 'left');

  const seal = { x: card.x + card.w - 194, y: card.y + 20, w: 166, h: 88 };
  drawShadowCard(ctx, seal, '#FFB703', ink, 3, 10, 4);
  drawLabel(ctx, 'CABINET SEAL', seal.x + seal.w * 0.5, seal.y + 22, 12, ink);
  drawLabel(ctx, `RANK ${rank.grade}`, seal.x + seal.w * 0.5, seal.y + 57, 35, ink);

  const bd = state.scoreBreakdown || {};
  [
    ['BANKED POTS', bd.bankedPots || 0],
    ['SNAP CHAINS', bd.snapChains || 0],
    ['GRAZE', bd.graze || 0],
    ['BOSS & FEATS', (bd.bossBounty || 0) + (bd.feats || 0)],
  ].forEach(([label, val], i) => {
    const r = { x: card.x + 24 + i * 174, y: card.y + 122, w: 164, h: 56 };
    drawBox(ctx, r, '#EFE6D2', ink, 2.2, 8);
    drawLabel(ctx, label, r.x + r.w * 0.5, r.y + 17, 10.5, muted, 'center', 800);
    drawLabel(ctx, `+${formatPoints(val)}`, r.x + r.w * 0.5, r.y + 40, 19, ink);
  });

  const banner = { x: card.x + 24, y: card.y + 188, w: card.w - 48, h: 64 };
  drawBox(ctx, banner, '#F02835', ink, 3, 8);
  const deathLine = formatFatalBannerText(report);
  drawLabel(ctx, deathLine, banner.x + banner.w * 0.5, banner.y + 21, textWidth(ctx, deathLine, 17) > banner.w - 24 ? 14 : 17, '#FFFFFF');
  drawLabel(ctx, `FIX: ${report.actionableFix}`, banner.x + banner.w * 0.5, banner.y + 45, 13.5, '#FFE082');

  drawWaveSparkline(ctx, banner.x, card.y + 264, banner.w, 138, state.waveScoreHistory, muted);

  const featBox = { x: banner.x, y: card.y + 414, w: banner.w, h: 68 };
  drawBox(ctx, featBox, '#EFE6D2', ink, 2.2, 8);
  const featSummary = getFeatSummary(state);
  featSummary.items.forEach((item, i) => {
    drawStarMedalPip(ctx, featBox.x + 24 + (i % 12) * 42, featBox.y + 21 + Math.floor(i / 12) * 26, 9, item.unlocked);
  });
  drawLabel(ctx, `${featSummary.unlocked} / ${featSummary.total} FEATS`, featBox.x + featBox.w - 18, featBox.y + 35, 17, ink, 'right');

  drawShadowCard(ctx, retryButton, '#FFB703', ink, 3.4, 10, 5);
  drawLabel(ctx, '[R] / [SPACE] INSTANT RETRY', retryButton.x + retryButton.w * 0.5, retryButton.y + 30, 22, ink);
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
  drawBackdrop(ctx, 'rgba(13, 18, 34, 0.56)');
  drawShadowCard(ctx, modal, '#FDF8EC', '#14161F', 3.5, 12, 6);
  drawLabel(ctx, 'PAUSED', 640, modal.y + 44, 32, '#14161F');
  for (const [rect, label, fill] of [
    [resumeButton, '[P / ESC] RESUME', '#FFB703'],
    [restartButton, '[R] RESTART', '#EFE6D2'],
    [muteButton, audioMuted ? '[M] UNMUTE (SFX OFF)' : '[M] MUTE (SFX ON)', '#EFE6D2'],
  ]) {
    drawBox(ctx, rect, fill, '#14161F', 2.8, 8);
    drawLabel(ctx, label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 1, 16, '#14161F');
  }
  ctx.restore();
}

function drawFatalSpotlight(ctx, report) {
  const { hitX, hitY, sourceX, sourceY } = report;
  ctx.save();
  fillCircle(ctx, hitX, hitY, 56, 'rgba(240, 40, 53, 0.14)');
  strokeCircle(ctx, hitX, hitY, 44, '#F02835', 3.5);
  ctx.setLineDash([8, 6]);
  strokeCircle(ctx, hitX, hitY, 58, '#14161F', 2.5);
  ctx.setLineDash([]);

  if (Math.hypot(hitX - sourceX, hitY - sourceY) > 18) {
    const ang = Math.atan2(hitY - sourceY, hitX - sourceX);
    const tipX = hitX - Math.cos(ang) * 24;
    const tipY = hitY - Math.sin(ang) * 24;
    ctx.setLineDash([10, 7]);
    drawLine(ctx, sourceX, sourceY, tipX, tipY, '#F02835', 4);
    ctx.setLineDash([]);
    fillStrokePoly(ctx, tipX, tipY, [
      [0, 0],
      [-Math.cos(ang - 0.5) * 14, -Math.sin(ang - 0.5) * 14],
      [-Math.cos(ang + 0.5) * 14, -Math.sin(ang + 0.5) * 14],
    ], '#F02835', 2.5);
  }

  for (const [ang, dist] of [[-0.95, 28], [-0.35, 34], [0.28, 30], [1.15, 26], [2.15, 32], [2.85, 28], [-2.25, 34]]) {
    ctx.save();
    ctx.translate(hitX + Math.cos(ang) * dist, hitY + Math.sin(ang) * dist);
    ctx.rotate(ang);
    fillStrokePoly(ctx, 0, 0, [[9, 0], [-5, -4.5], [-2, 0], [-5, 4.5]], '#FFB703', 2);
    ctx.restore();
  }

  const line1 = report.timingNote.endsWith('!') ? report.timingNote : `${report.timingNote}!`;
  const lines = report.potSpilled > 0 ? [line1, `POT SPILLED -${formatPoints(report.potSpilled)}`] : [line1];
  const maxW = Math.max(...lines.map((l) => textWidth(ctx, l, 15)));
  const bw = clamp(Math.ceil(maxW + 28), 140, 440);
  const bh = lines.length > 1 ? 52 : 36;
  const bx = clamp(hitX - bw * 0.5 - 12, 16, 488 - bw);
  const by = clamp(hitY - 92 - bh * 0.5, 64, 580 - bh);
  const tailX = clamp(hitX, bx + 20, bx + bw - 20);
  drawBubbleBox(ctx, bx, by, bw, bh, 9, tailX - 10, clamp(hitX - 4, 24, 480), hitY - 36, tailX + 10);
  if (lines.length > 1) {
    drawLabel(ctx, lines[0], bx + bw * 0.5, by + 17, 14.5, '#14161F');
    drawLabel(ctx, lines[1], bx + bw * 0.5, by + 36, 13.5, '#F02835');
  } else {
    drawLabel(ctx, lines[0], bx + bw * 0.5, by + 19, 15.5, '#14161F');
  }

  drawBox(ctx, { x: clamp(hitX - 44, 16, 400), y: clamp(hitY + 56, 70, 624), w: 88, h: 24 }, '#F02835', '#14161F', 2.5, 5);
  drawLabel(ctx, 'FATAL HIT', clamp(hitX, 60, 444), clamp(hitY + 68, 82, 636), 12, '#FFFFFF');
  ctx.restore();
}

function drawWaveSparkline(ctx, x, y, w, h, history, muted) {
  ctx.save();
  drawBox(ctx, { x, y, w, h }, '#EFE6D2', '#14161F', 2, 8);
  drawLabel(ctx, 'WAVE SCORE PROGRESSION', x + 14, y + 16, 11, muted, 'left');

  const items = history && history.length > 0 ? history : [{ wave: 1, score: 0 }];
  const maxVal = Math.max(1000, ...items.map((item) => item.score || 0));
  const padX = x + 28;
  const padY = y + 30;
  const plotW = w - 56;
  const plotH = h - 52;
  drawLine(ctx, padX, padY + plotH, padX + plotW, padY + plotH, '#D5C7AC', 1.5);

  const stepX = items.length > 1 ? plotW / (items.length - 1) : 0;
  const coords = items.map((pt, idx) => [
    items.length > 1 ? padX + idx * stepX : padX + plotW * 0.5,
    padY + plotH - (pt.score / maxVal) * plotH,
    pt.wave,
  ]);

  ctx.strokeStyle = '#1D6BFF';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  coords.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();

  coords.forEach(([px, py, wave], idx) => {
    fillStrokeCircle(ctx, px, py, 6, idx === coords.length - 1 ? '#FFB703' : '#1D6BFF', 2.2);
    drawLabel(ctx, `W${wave}`, px, y + h - 11, 10, muted, 'center', 800);
  });
  ctx.restore();
}

function drawStarMedalPip(ctx, cx, cy, r, unlocked) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = unlocked ? '#FFB703' : '#DDD0B8';
  ctx.strokeStyle = unlocked ? '#14161F' : '#A99C84';
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawRuleBadgeIcon(ctx, cx, cy, kind) {
  ctx.save();
  ctx.translate(cx, cy);
  drawBox(ctx, { x: -16, y: -16, w: 32, h: 32 }, '#FDF8EC', '#14161F', 2.2, 6);
  ctx.scale(1.25, 1.25);

  if (kind === 'bell') {
    ctx.fillStyle = '#FFB703';
    ctx.strokeStyle = '#14161F';
    ctx.lineWidth = 1.8;
    drawBellShape(ctx, 0, 0, 7.5);
    ctx.fill();
    ctx.stroke();
    fillCircle(ctx, 0, 6.5, 2.1, '#F02835');
  } else if (kind === 'snap') {
    ctx.lineCap = 'round';
    for (const [col, lw] of [['#14161F', 6], ['#F02835', 3.2]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, 1, 7.2, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
    fillStrokeCircle(ctx, 6.5, 1.5, 3, '#FFB703', 1.5);
  } else {
    fillStrokePoly(ctx, 0, 0, [[8, 0], [-4, -7], [-1, 0], [-4, 7]], '#1D6BFF', 1.8);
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

function drawBackdrop(ctx, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, ARENA_CONFIG.marqueeHeight, ARENA_CONFIG.width, ARENA_CONFIG.height - ARENA_CONFIG.marqueeHeight);
}

function drawTitleEmblemBell(ctx, cx, cy, angle, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(angle);
  fillCircle(ctx, 3, 3, 24, '#14161F');
  ctx.fillStyle = '#FFB703';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 3.2;
  drawBellShape(ctx, 0, 2, 24);
  ctx.fill();
  ctx.stroke();
  fillStrokeCircle(ctx, 0, 20, 6, '#F02835', 3.2);
  ctx.restore();
}

function formatFatalBannerText(report) {
  const killer = String(report.killerName || 'ARENA HAZARD').toUpperCase();
  const raw = String(report.attackLabel || 'HIT').toUpperCase();
  const match = [['DASH', 'DASH'], ['LASER', 'LASER'], ['MORTAR', 'MORTAR'], ['SHARD', 'SHARD'], ['SHIELD', 'BASH']].find(([k]) => raw.includes(k));
  const concise = match ? match[1] : raw.split(/\s+/).pop() || 'HIT';
  return `LAST DEATH: ${killer} ${concise} (${report.timingNote})`;
}

function formatScore(score) {
  return formatPoints(score).padStart(7, '0');
}

// Title/Attract screen, Foundry Mod picker, Ranked Game Over debrief, and Pause modal.
import { ARENA_CONFIG, BIOME_PALETTES } from './config.js';
import { buildFatalHitReport } from './deathDiagnostics.js';
import { getFeatSummary } from './feats.js';
import { ARCADE_MODES, computeRunRank } from './modes.js';
import {
  drawBellShape,
  drawBox,
  drawLabel,
  drawLine,
  drawRosterIcon,
  drawRoundedRect,
  drawShadowCard,
  fillCircle,
  fillStrokeCircle,
  fillStrokePoly,
  strokeCircle,
} from './renderEntities.js';

export function renderTitleAttractScreen(ctx, state) {
  const card = { x: 190, y: 62, w: 900, h: 590 };
  const startButton = { x: 360, y: 562, w: 560, h: 62 };

  ctx.save();
  drawBackdrop(ctx, 'rgba(20, 22, 31, 0.28)');
  drawShadowCard(ctx, card, '#FDF8EC', '#14161F', 4, 14, 8);

  drawTitleEmblemBell(ctx, 640, 96, Math.sin(state.elapsedTime * 3.2) * 0.16, 0.9);

  drawLabel(ctx, 'BELLSNAP', 644, 152, 58, '#F02835');
  ctx.lineWidth = 7.5;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText('BELLSNAP', 640, 148);
  drawLabel(ctx, 'BELLSNAP', 640, 148, 58, '#FFB703');
  drawLabel(ctx, 'SWING & SNAP A TETHERED BRONZE BELL · 3 BOSSES · 9 MODS · 12 FEATS', 640, 190, 13, '#14161F');

  const roster = [
    ['skitter', 'SKITTER PIN', '150'],
    ['lancer', 'VOLT LANCER', '300'],
    ['mortar', 'SHARD MORTAR', '350'],
    ['ward', 'MIRROR WARD', '400'],
    ['pendulum', 'BRASS PENDULUM', '[W5]'],
    ['kiln', 'CLOCKWORK KILN', '[W10]'],
  ];
  roster.forEach(([kind, name, tag], i) => {
    const r = { x: 215 + i * 143, y: 208, w: 135, h: 84 };
    drawBox(ctx, r, '#F5EEE0', '#14161F', 2.2, 8);
    drawRosterIcon(ctx, kind, r.x + r.w * 0.5, r.y + 30, 0.84);
    drawLabel(ctx, name, r.x + r.w * 0.5, r.y + 59, 10, '#14161F');
    drawLabel(ctx, tag, r.x + r.w * 0.5, r.y + 74, 11, tag[0] === '[' ? '#F02835' : '#B45309');
  });

  const activeMode = state.mode || 'arcade';
  const modeButtons = [
    [ARCADE_MODES.arcade.id, '[1] ARCADE'],
    [ARCADE_MODES.boss_rush.id, '[2] BOSS RUSH'],
    [ARCADE_MODES.daily_seed.id, '[3] DAILY SEED'],
  ].map(([id, label], i) => {
    const rect = { id, x: 215 + i * 288, y: 304, w: 274, h: 42 };
    drawBox(ctx, rect, activeMode === id ? '#FFB703' : '#EFE6D2', '#14161F', 2.6, 8);
    drawLabel(ctx, label, rect.x + rect.w * 0.5, rect.y + 22, 15, '#14161F');
    return rect;
  });
  state.uiRects = { ...(state.uiRects || {}), startButton, modeButtons };

  const leftBox = { x: 215, y: 358, w: 418, h: 186 };
  const rightBox = { x: 647, y: 358, w: 418, h: 186 };
  drawBox(ctx, leftBox, '#EFE6D2', '#14161F', 2.5, 9);
  drawBox(ctx, rightBox, '#F5EEE0', '#14161F', 2.5, 9);

  [
    ['1. SWING · WASD', 'WASD / ARROWS', '#FFB703', 'bell'],
    ['2. SNAP-REEL · SPACE', 'SPACE / LMB', '#F02835', 'snap'],
    ['3. GRAZE x8 · SHIFT', 'SHIFT / RMB', '#1D6BFF', 'dash'],
  ].forEach(([step, sub, color, icon], i) => {
    const ry = leftBox.y + 12 + i * 56;
    drawBox(ctx, { x: leftBox.x + 12, y: ry, w: leftBox.w - 24, h: 48 }, '#FDF8EC', '#14161F', 2, 7);
    ctx.fillStyle = color;
    ctx.fillRect(leftBox.x + 18, ry + 7, 6, 34);
    drawRuleBadgeIcon(ctx, leftBox.x + 48, ry + 24, icon);
    drawLabel(ctx, step, leftBox.x + 72, ry + 18, 15, '#14161F', 'left');
    drawLabel(ctx, sub, leftBox.x + 72, ry + 35, 11, '#575046', 'left', 800);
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
  drawLabel(ctx, '[SPACE / CLICK] START · 1 CREDIT', 640, startButton.y + 32, 22, '#14161F');
  ctx.restore();
  return startButton;
}

export function renderModPickerOverlay(ctx, state) {
  const modal = { x: 190, y: 154, w: 900, h: 392 };
  const modCards = [];

  ctx.save();
  drawBackdrop(ctx, 'rgba(13, 18, 34, 0.56)');
  drawShadowCard(ctx, modal, '#FDF8EC', '#14161F', 4, 14, 7);

  drawLabel(ctx, 'FOUNDRY BLESSING · PICK 1 OF 3 [1 / 2 / 3]', 640, modal.y + 40, 26, '#14161F');
  drawLabel(ctx, `WAVE ${String(state.wave).padStart(2, '0')} CLEARED · CHOOSE AN UPGRADE`, 640, modal.y + 72, 13, '#6E675C', 'center', 800);

  (state.modChoices || []).slice(0, 3).forEach((mod, i) => {
    const r = { x: modal.x + 32 + i * 288, y: modal.y + 100, w: 260, h: 260 };
    modCards.push(r);
    drawShadowCard(ctx, r, '#F5EEE0', '#14161F', 3, 10, 4);

    ctx.fillStyle = mod.accent || '#FFB703';
    ctx.fillRect(r.x + 14, r.y + 14, r.w - 28, 8);

    drawBox(ctx, { x: r.x + 18, y: r.y + 36, w: 42, h: 28 }, '#14161F', '#14161F', 2, 6);
    drawLabel(ctx, `[${i + 1}]`, r.x + 39, r.y + 51, 14, '#FFB703');

    drawBox(ctx, { x: r.x + 70, y: r.y + 36, w: 96, h: 28 }, mod.accent || '#FFB703', '#14161F', 2, 6);
    drawLabel(ctx, mod.tag || 'MOD', r.x + 118, r.y + 51, 13, '#14161F');

    drawLabel(ctx, mod.name, r.x + r.w * 0.5, r.y + 114, 20, '#14161F');
    drawLabel(ctx, mod.desc, r.x + r.w * 0.5, r.y + 154, 16, '#4A443B', 'center', 800);

    drawBox(ctx, { x: r.x + 28, y: r.y + 202, w: r.w - 56, h: 38 }, '#FFB703', '#14161F', 2.4, 7);
    drawLabel(ctx, `PRESS [${i + 1}] OR CLICK`, r.x + r.w * 0.5, r.y + 222, 13, '#14161F');
  });

  state.uiRects = { ...(state.uiRects || {}), modCards };
  ctx.restore();
  return modCards;
}

export function renderGameOverDebrief(ctx, state) {
  const palette = BIOME_PALETTES[state.biome] || BIOME_PALETTES.ivory;
  const isFurnace = state.biome === 'furnace';
  const report = buildFatalHitReport(state);
  const rank = computeRunRank(state.score);
  const card = { x: 510, y: 64, w: 726, h: 584 };
  const retryButton = { x: card.x + 80, y: card.y + 500, w: 566, h: 60 };
  state.uiRects = { ...(state.uiRects || {}), retryButton };

  ctx.save();
  drawFatalSpotlight(ctx, report);
  drawShadowCard(ctx, card, palette.cardBg, isFurnace ? '#FFB703' : '#14161F', 3.5, 12, 7);

  drawLabel(ctx, 'GAME OVER', card.x + 31, card.y + 42, 38, '#14161F', 'left');
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#14161F';
  ctx.strokeText('GAME OVER', card.x + 28, card.y + 40);
  drawLabel(ctx, 'GAME OVER', card.x + 28, card.y + 40, 38, '#F02835', 'left');

  drawLabel(ctx, `FINAL SCORE · WAVE ${String(state.wave).padStart(2, '0')} · MAX x${state.maxChain}`, card.x + 28, card.y + 72, 11, palette.muted, 'left', 800);
  drawLabel(ctx, formatScore(state.score), card.x + 28, card.y + 100, 42, palette.ink, 'left');

  const seal = { x: card.x + card.w - 194, y: card.y + 20, w: 166, h: 90 };
  drawShadowCard(ctx, seal, '#FFB703', '#14161F', 3, 10, 4);
  drawLabel(ctx, 'CABINET SEAL', seal.x + seal.w * 0.5, seal.y + 22, 12, '#14161F');
  drawLabel(ctx, `RANK ${rank.grade}`, seal.x + seal.w * 0.5, seal.y + 58, 36, '#14161F');

  const bd = state.scoreBreakdown || { snapChains: 0, graze: 0, bossBounty: 0, feats: 0 };
  [
    ['SNAP CHAINS', bd.snapChains],
    ['GRAZE', bd.graze],
    ['BOSS BOUNTY', bd.bossBounty],
    ['FEATS', bd.feats],
  ].forEach(([label, val], i) => {
    const r = { x: card.x + 28 + i * 170, y: card.y + 124, w: 160, h: 56 };
    drawBox(ctx, r, isFurnace ? '#141A2E' : '#EFE6D2', '#14161F', 2.2, 8);
    drawLabel(ctx, label, r.x + r.w * 0.5, r.y + 17, 11, palette.muted, 'center', 800);
    drawLabel(ctx, `+${formatPoints(val)}`, r.x + r.w * 0.5, r.y + 40, 20, isFurnace ? '#FFE082' : '#14161F');
  });

  const banner = { x: card.x + 28, y: card.y + 190, w: card.w - 56, h: 64 };
  drawBox(ctx, banner, '#F02835', '#14161F', 3, 8);
  const deathLine = formatFatalBannerText(report);
  ctx.font = '900 17px system-ui, sans-serif';
  const deathSize = ctx.measureText(deathLine).width > banner.w - 24 ? 14 : 17;
  drawLabel(ctx, deathLine, banner.x + banner.w * 0.5, banner.y + 21, deathSize, '#FFFFFF');
  drawLabel(ctx, `FIX: ${report.actionableFix}`, banner.x + banner.w * 0.5, banner.y + 45, 14, '#FFE082');

  drawWaveSparkline(ctx, banner.x, card.y + 266, banner.w, 144, state.waveScoreHistory, palette, isFurnace);

  const featBox = { x: banner.x, y: card.y + 422, w: banner.w, h: 64 };
  drawBox(ctx, featBox, isFurnace ? '#141A2E' : '#EFE6D2', '#14161F', 2.2, 8);
  const featSummary = getFeatSummary(state);
  featSummary.items.forEach((item, i) => {
    drawStarMedalPip(ctx, featBox.x + 28 + i * 40, featBox.y + 32, 12, item.unlocked, isFurnace);
  });
  drawLabel(ctx, `${featSummary.unlocked} / ${featSummary.total} FEATS`, featBox.x + featBox.w - 18, featBox.y + 33, 17, palette.ink, 'right');

  drawShadowCard(ctx, retryButton, '#FFB703', '#14161F', 3.4, 10, 5);
  drawLabel(ctx, '[R] / [SPACE] INSTANT RETRY', retryButton.x + retryButton.w * 0.5, retryButton.y + 31, 22, '#14161F');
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

  ctx.save();
  ctx.translate(hitX + 24, hitY - 28);
  ctx.rotate(0.24);
  ctx.fillStyle = '#FFB703';
  ctx.strokeStyle = '#14161F';
  ctx.lineWidth = 2.2;
  drawBellShape(ctx, 0, 0, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#F02835';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1, -7);
  ctx.lineTo(-2, -1);
  ctx.lineTo(2, 4);
  ctx.stroke();
  ctx.restore();

  const bubbleText = report.timingNote.endsWith('!') ? report.timingNote : `${report.timingNote}!`;
  ctx.font = '900 17px system-ui, sans-serif';
  const bw = Math.max(132, Math.ceil(ctx.measureText(bubbleText).width + 28));
  const bh = 36;
  const bcx = hitX - 18;
  const bcy = hitY - 92;
  const bx = bcx - bw * 0.5;
  const by = bcy - bh * 0.5;

  const trace = (ox, oy) => {
    drawRoundedRect(ctx, bx + ox, by + oy, bw, bh, 9);
    ctx.moveTo(bcx + 2 + ox, by + bh + oy - 2);
    ctx.lineTo(hitX - 4 + ox, hitY - 36 + oy);
    ctx.lineTo(bcx + 22 + ox, by + bh + oy - 2);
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
  drawLabel(ctx, bubbleText, bcx, bcy + 1, 17, '#14161F');

  drawBox(ctx, { x: hitX - 44, y: hitY + 56, w: 88, h: 24 }, '#F02835', '#14161F', 2.5, 5);
  drawLabel(ctx, 'FATAL HIT', hitX, hitY + 68, 12, '#FFFFFF');
  ctx.restore();
}

function drawWaveSparkline(ctx, x, y, w, h, history, palette, isFurnace) {
  ctx.save();
  drawBox(ctx, { x, y, w, h }, isFurnace ? '#141A2E' : '#EFE6D2', '#14161F', 2, 8);
  drawLabel(ctx, 'WAVE SCORE PROGRESSION', x + 14, y + 16, 11, palette.muted, 'left');

  const items = history && history.length > 0 ? history : [{ wave: 1, score: 0 }];
  const maxVal = Math.max(1000, ...items.map((item) => item.score || 0));
  const padX = x + 28;
  const padY = y + 32;
  const plotW = w - 56;
  const plotH = h - 56;

  drawLine(ctx, padX, padY + plotH, padX + plotW, padY + plotH, isFurnace ? '#2A3554' : '#D5C7AC', 1.5);

  const stepX = items.length > 1 ? plotW / (items.length - 1) : 0;
  ctx.strokeStyle = '#1D6BFF';
  ctx.lineWidth = 4.5;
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
    fillStrokeCircle(ctx, px, py, 6, idx === items.length - 1 ? '#FFB703' : '#1D6BFF', 2.2);
    drawLabel(ctx, `W${pt.wave}`, px, y + h - 11, 10, palette.muted, 'center', 800);
  });
  ctx.restore();
}

function drawStarMedalPip(ctx, cx, cy, r, unlocked, isFurnace) {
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
  ctx.fillStyle = unlocked ? '#FFB703' : isFurnace ? '#1F2944' : '#DDD0B8';
  ctx.strokeStyle = unlocked ? '#14161F' : isFurnace ? '#425077' : '#A99C84';
  ctx.lineWidth = 1.8;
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
    ctx.fillStyle = '#F02835';
    ctx.beginPath();
    ctx.arc(0, 6.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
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
  ctx.fillStyle = '#14161F';
  ctx.beginPath();
  ctx.arc(3, 3, 24, 0, Math.PI * 2);
  ctx.fill();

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
  const rawAttack = String(report.attackLabel || 'HIT').toUpperCase();
  let conciseAttack = rawAttack.split(/\s+/).pop() || 'HIT';
  if (rawAttack.includes('DASH')) conciseAttack = 'DASH';
  else if (rawAttack.includes('LASER')) conciseAttack = 'LASER';
  else if (rawAttack.includes('MORTAR')) conciseAttack = 'MORTAR';
  else if (rawAttack.includes('SHARD')) conciseAttack = 'SHARD';
  else if (rawAttack.includes('SHIELD')) conciseAttack = 'BASH';
  return `LAST DEATH: ${killer} ${conciseAttack} (${report.timingNote})`;
}

function formatPoints(score) {
  return Math.max(0, Math.floor(score || 0)).toLocaleString('en-US');
}

function formatScore(score) {
  return formatPoints(score).padStart(7, '0');
}

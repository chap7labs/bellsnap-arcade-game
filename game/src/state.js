// Authoritative game state creation, run resets, wave telemetry, and arcade high scores.
import { ARENA_CONFIG, COMBAT_TUNING, CORNER_BELLS } from './config.js';
import { createSeededRng } from './rng.js';

const STORAGE_KEY = 'bellsnap_highscores_v1';

const DEFAULT_HIGH_SCORES = [
  { initials: 'KIL', score: 42800, wave: 8 },
  { initials: 'BEL', score: 31500, wave: 6 },
  { initials: 'SNP', score: 22400, wave: 5 },
  { initials: 'GRZ', score: 14800, wave: 3 },
  { initials: 'ARC', score: 8600, wave: 2 },
];

export function createGameState(seed = 0x42454c4c) {
  const highScores = loadHighScoreTable();
  const topScore = highScores.length > 0 ? highScores[0].score : 0;
  const centerX = (ARENA_CONFIG.bounds.left + ARENA_CONFIG.bounds.right) * 0.5;
  const centerY = (ARENA_CONFIG.bounds.top + ARENA_CONFIG.bounds.bottom) * 0.5;

  return {
    phase: 'title',
    mode: 'arcade',
    score: 0,
    highScore: topScore,
    highScores,
    lives: 3,
    maxLives: 3,
    credits: 1,
    wave: 1,
    biome: 'ivory',
    chain: 1,
    chainTimer: 0,
    maxChain: 1,
    grazeCount: 0,
    cleaveCount: 0,
    pointBlankCount: 0,
    parryCount: 0,
    shardCount: 0,
    wardKills: 0,
    lancerGrazes: 0,
    waveDamaged: false,
    activeMods: [],
    modChoices: [],
    unlockedFeats: [],
    featToast: null,
    heldPot: 0,
    carryMult: 1.0,
    potSpilledLast: 0,
    bankCount: 0,
    heartHits: 0,
    cornerBells: CORNER_BELLS.map((b) => ({ ...b, flashTimer: 0, cooldown: 0 })),
    lastMathNote: null,
    temperToast: null,
    nextThreatQueue: ['lancer', 'mortar', 'ward', 'skitter'],
    scoreBreakdown: { bankedPots: 0, snapChains: 0, graze: 0, bossBounty: 0, feats: 0 },
    waveScoreHistory: [],
    hitstopTimer: 0,
    screenShake: 0,
    shakeDir: { x: 0, y: 0 },
    elapsedTime: 0,
    waveTimer: 0,
    waveBannerTimer: 0,
    comboBannerTimer: 0,
    lastDashEndedAt: -10,
    nextEntityId: 1,
    rng: createSeededRng(seed),
    player: createInitialPlayer(centerX, centerY),
    bell: createInitialBell(centerX + COMBAT_TUNING.tetherLength, centerY),
    enemies: [],
    projectiles: [],
    mortars: [],
    shards: [],
    boss: null,
    vfx: {
      sparks: [],
      rings: [],
      callouts: [],
      cleaveCorridors: [],
    },
    fatalReport: null,
  };
}

export function resetRunState(state, seed = 0x42454c4c) {
  const fresh = createGameState(seed);
  fresh.phase = 'playing';
  fresh.mode = state && state.mode ? state.mode : 'arcade';
  fresh.credits = Math.max(1, state ? state.credits : 1);
  fresh.highScores = state && state.highScores ? state.highScores : fresh.highScores;
  fresh.highScore = Math.max(fresh.highScore, state ? state.highScore : 0);
  if (!state) {
    return fresh;
  }
  Object.assign(state, fresh);
  return state;
}

export function recordWaveSnapshot(state) {
  state.waveScoreHistory.push({
    wave: state.wave,
    score: state.score,
    chain: state.chain,
    maxChain: state.maxChain,
    grazeCount: state.grazeCount,
    cleaveCount: state.cleaveCount,
    biome: state.biome,
  });
}

export function loadHighScoreTable() {
  try {
    if (typeof localStorage === 'undefined') {
      return cloneDefaultScores();
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneDefaultScores();
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return cloneDefaultScores();
    }
    return parsed
      .filter((entry) => entry && typeof entry.score === 'number')
      .slice(0, 5)
      .map((entry) => ({
        initials: String(entry.initials || 'ARC').slice(0, 3).toUpperCase(),
        score: Math.max(0, Math.floor(entry.score)),
        wave: Math.max(1, Math.floor(entry.wave || 1)),
      }));
  } catch {
    return cloneDefaultScores();
  }
}

export function saveHighScoreEntry(initials, score, wave) {
  const current = loadHighScoreTable();
  const cleanInitials = String(initials || 'C7L')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'A');
  const nextTable = [...current, { initials: cleanInitials, score: Math.floor(score), wave: Math.floor(wave) }]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTable));
    }
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
  return nextTable;
}

function createInitialPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: COMBAT_TUNING.playerRadius,
    aimAngle: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    invulnTimer: 0,
    isDashing: false,
    ghostTrail: [],
  };
}

function createInitialBell(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: COMBAT_TUNING.bellRadius,
    angle: 0,
    angularVel: 2.2,
    state: 'orbit',
    snapTimer: 0,
    snapCooldown: 0,
    snapOriginX: x,
    snapOriginY: y,
    snapTargetX: x,
    snapTargetY: y,
    cleaveWidth: COMBAT_TUNING.cleaveWidthNormal,
    cleaveActiveTimer: 0,
    hitIdsThisSnap: [],
  };
}

function cloneDefaultScores() {
  return DEFAULT_HIGH_SCORES.map((entry) => ({ ...entry }));
}

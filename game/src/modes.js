// Arcade run modes, wave/seed configuration, and end-of-run rank grading.
export const ARCADE_MODES = {
  arcade: { id: 'arcade', label: 'ARCADE', startWave: 1, bossRush: false, fixedSeed: null },
  boss_rush: { id: 'boss_rush', label: 'BOSS RUSH', startWave: 5, bossRush: true, fixedSeed: null },
  daily_seed: { id: 'daily_seed', label: 'DAILY SEED', startWave: 1, bossRush: false, fixedSeed: 20261202 },
  sudden_death: { id: 'sudden_death', label: 'SUDDEN DEATH', startWave: 1, bossRush: false, fixedSeed: null, maxLives: 1, potMult: 1.5 },
};

const MODE_ORDER = [
  ARCADE_MODES.arcade,
  ARCADE_MODES.boss_rush,
  ARCADE_MODES.daily_seed,
  ARCADE_MODES.sudden_death,
];

export function selectArcadeMode(state, modeOrIndex) {
  const chosen =
    typeof modeOrIndex === 'number'
      ? MODE_ORDER[modeOrIndex] || ARCADE_MODES.arcade
      : ARCADE_MODES[modeOrIndex] || ARCADE_MODES.arcade;
  if (state) state.mode = chosen.id;
  return chosen;
}

export function configureRunForMode(state, fallbackSeed = 0x42454c4c) {
  const mode = ARCADE_MODES[state?.mode] || ARCADE_MODES.arcade;
  if (state) state.mode = mode.id;
  return { ...mode, seed: mode.fixedSeed ?? fallbackSeed };
}

export function computeRunRank(score) {
  const s = Math.max(0, Number(score) || 0);
  if (s >= 220000) return { grade: 'S', color: '#FFB703' };
  if (s >= 85000) return { grade: 'A', color: '#FFB703' };
  if (s >= 40000) return { grade: 'B', color: '#1D6BFF' };
  return { grade: 'C', color: '#6E675C' };
}

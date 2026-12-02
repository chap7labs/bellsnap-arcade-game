// Real-time 24-feat catalog, unlock triggers, bonus scoring, and toast state.
export const FEATS_CATALOG = [
  ['bell_banker', 'BELL BANKER', 2500],
  ['heart_sniper', 'HEART SNIPER', 2000],
  ['glass_nerve', 'GLASS NERVE', 2500],
  ['triple_clang', 'TRIPLE CLANG', 1500],
  ['razor_graze', 'RAZOR GRAZE x8', 1500],
  ['point_blank_ace', 'POINT-BLANK ACE', 1200],
  ['overdrive_surge', 'OVERDRIVE SURGE', 1500],
  ['no_hit_wave', 'NO-HIT WAVE', 1000],
  ['kiln_breaker', 'KILN BREAKER', 2500],
  ['pendulum_parry', 'PENDULUM PARRY', 1200],
  ['speed_clear', 'SPEED CLEAR', 1200],
  ['shard_hoarder', 'SHARD HOARDER', 1000],
  ['flank_master', 'FLANK MASTER', 1200],
  ['lancer_matador', 'LANCER MATADOR', 1200],
  ['carillon_crown', 'CARILLON CROWN', 3000],
  ['pot_tycoon', 'POT TYCOON', 3000],
  ['double_bank', 'DOUBLE BANK', 2500],
  ['inner_cleave', 'INNER CLEAVE', 1800],
  ['court_master', 'COURT MASTER', 2500],
  ['temper_smith', 'TEMPER SMITH', 1500],
  ['boss_slayer', 'BOSS SLAYER', 3500],
  ['chain_twelve', 'CHAIN TWELVE', 2000],
  ['overdrive_sixteen', 'OVERDRIVE x16', 3500],
  ['untouchable', 'UNTOUCHABLE', 3000],
].map(([id, title, bonus]) => ({ id, title, bonus }));

const FEAT_MAP = new Map(FEATS_CATALOG.map((f) => [f.id, f]));

export function unlockFeatById(state, id) {
  const feat = FEAT_MAP.get(id);
  if (!state || !feat || !Array.isArray(state.unlockedFeats) || state.unlockedFeats.includes(id)) {
    return null;
  }
  state.unlockedFeats.push(id);
  state.score += feat.bonus;
  state.highScore = Math.max(state.highScore || 0, state.score);
  if (state.scoreBreakdown) state.scoreBreakdown.feats += feat.bonus;
  state.featToast = { id: feat.id, title: feat.title, bonus: feat.bonus, timer: 2.6, maxTimer: 2.6 };
  return feat;
}

export function checkAndUnlockFeats(state) {
  if (!state) return [];
  const rules = [
    [(state.bankCount || 0) >= 1, 'bell_banker'],
    [(state.bankCount || 0) >= 2, 'double_bank'],
    [(state.heartHits || 0) >= 1, 'heart_sniper'],
    [(state.heartHits || 0) >= 3 && (state.cleaveCount || 0) >= 5, 'inner_cleave'],
    [(state.heldPot || 0) >= 40000, 'pot_tycoon'],
    [state.chain >= 8, 'razor_graze'],
    [state.chain >= 8, 'overdrive_surge'],
    [state.chain >= 12, 'chain_twelve'],
    [state.chain >= 16, 'overdrive_sixteen'],
    [(state.pointBlankCount || 0) >= 3, 'point_blank_ace'],
    [(state.parryCount || 0) >= 3, 'pendulum_parry'],
    [(state.shardCount || 0) >= 6, 'shard_hoarder'],
    [(state.wardKills || 0) >= 2, 'flank_master'],
    [(state.lancerGrazes || 0) >= 3, 'lancer_matador'],
    [(state.activeMods || []).length >= 3, 'temper_smith'],
    [(state.maxLives || 3) <= 2 && (state.bankCount || 0) >= 1, 'glass_nerve'],
    [state.wave >= 10, 'court_master'],
    [state.wave >= 5 && !state.waveDamaged && state.lives === (state.maxLives || 3), 'untouchable'],
  ];
  const unlocked = [];
  for (const [ok, id] of rules) {
    if (ok) {
      const feat = unlockFeatById(state, id);
      if (feat) unlocked.push(feat);
    }
  }
  return unlocked;
}

export function getFeatSummary(state) {
  const ids = Array.isArray(state?.unlockedFeats) ? state.unlockedFeats : [];
  return {
    unlocked: ids.length,
    total: FEATS_CATALOG.length,
    bonusTotal: state?.scoreBreakdown?.feats || 0,
    items: FEATS_CATALOG.map((f) => ({ ...f, unlocked: ids.includes(f.id) })),
  };
}

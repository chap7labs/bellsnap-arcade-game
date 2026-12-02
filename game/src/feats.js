// Real-time feat catalog, unlock triggers, bonus scoring, and toast state.
export const FEATS_CATALOG = [
  { id: 'triple_clang', title: 'TRIPLE CLANG', bonus: 1500 },
  { id: 'razor_graze', title: 'RAZOR GRAZE x8', bonus: 1500 },
  { id: 'point_blank_ace', title: 'POINT-BLANK ACE', bonus: 1200 },
  { id: 'overdrive_surge', title: 'OVERDRIVE SURGE', bonus: 1500 },
  { id: 'no_hit_wave', title: 'NO-HIT WAVE', bonus: 1000 },
  { id: 'kiln_breaker', title: 'KILN BREAKER', bonus: 2500 },
  { id: 'pendulum_parry', title: 'PENDULUM PARRY', bonus: 1200 },
  { id: 'speed_clear', title: 'SPEED CLEAR', bonus: 1200 },
  { id: 'shard_hoarder', title: 'SHARD HOARDER', bonus: 1000 },
  { id: 'flank_master', title: 'FLANK MASTER', bonus: 1200 },
  { id: 'lancer_matador', title: 'LANCER MATADOR', bonus: 1200 },
  { id: 'carillon_crown', title: 'CARILLON CROWN', bonus: 3000 },
];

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
    [state.chain >= 8, 'razor_graze'],
    [state.chain >= 8, 'overdrive_surge'],
    [(state.pointBlankCount || 0) >= 3, 'point_blank_ace'],
    [(state.parryCount || 0) >= 3, 'pendulum_parry'],
    [(state.shardCount || 0) >= 6, 'shard_hoarder'],
    [(state.wardKills || 0) >= 2, 'flank_master'],
    [(state.lancerGrazes || 0) >= 3, 'lancer_matador'],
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

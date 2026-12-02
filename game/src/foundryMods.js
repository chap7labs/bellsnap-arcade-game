// Wave-clear Costed Foundry Tempers catalog, deterministic drafting, equipping, and stat aggregation.
const temper = (id, tag, name, desc, stat, delta, costStat, costDelta, accent) => ({
  id,
  tag,
  name,
  desc,
  stat,
  delta,
  costStat,
  costDelta,
  accent,
});

export const FOUNDRY_MODS = [
  temper('razor_clapper', 'RAZOR', 'RAZOR CLAPPER', '+60% SNAP / -18% ARC', 'bellDamage', 1, 'cleaveWidth', -8, '#F02835'),
  temper('glass_bell', 'GLASS', 'GLASS BELL', 'BANK x3.0 / MAX 2 HP', 'maxCarry', 0.5, 'maxLives', -1, '#FFB703'),
  temper('volt_coil', 'VOLT', 'VOLT COIL', '+2x GRAZE POT / FAST LOCK', 'grazePotMult', 1, 'lockSpeed', 0.15, '#1D6BFF'),
  temper('echo_clapper', 'ECHO', 'ECHO CLAPPER', '+18px CLEAVE / +0.06s CD', 'cleaveWidth', 18, 'snapCooldown', 0.06, '#FFB703'),
  temper('resonant_dash', 'DASH', 'RESONANT DASH', '-25% DASH CD / -10% POT', 'dashCooldown', -0.25, 'potMult', -0.1, '#5CE1FF'),
  temper('heavy_bronze', 'HEAVY', 'HEAVY BRONZE', '+2 IMPACT / -8% SPEED', 'bellDamage', 2, 'playerSpeed', -30, '#D97706'),
  temper('fever_chime', 'FEVER', 'FEVER CHIME', '+1.8s CHAIN / +12% FOE', 'chainDecayDuration', 1.8, 'enemySpeed', 0.12, '#F02835'),
  temper('spark_ward', 'WARD', 'SPARK WARD', '+12px GRAZE / -6px SNAP', 'grazeRadius', 12, 'cleaveWidth', -6, '#10B981'),
  temper('gold_magnet', 'MAG', 'GOLD MAGNET', '+80px PULL / -15% SHARD', 'shardMagnetRadius', 80, 'shardMult', -0.15, '#FFB703'),
  temper('quick_reel', 'REEL', 'QUICK REEL', '+320 SNAP SPD / -6px ARC', 'snapSpeed', 320, 'cleaveWidth', -6, '#1D6BFF'),
  temper('bell_overclock', 'SPIN', 'BELL OVERCLOCK', '+30% WHIP / +20% RECOIL', 'angularBoost', 0.3, 'recoil', 0.2, '#F02835'),
  temper('furnace_pact', 'PACT', 'FURNACE PACT', '+40% HEART POT / +1 FOE', 'potMult', 0.4, 'extraEnemy', 1, '#FFB703'),
];

export const FOUNDRY_TEMPERS = FOUNDRY_MODS;

const MOD_MAP = new Map(FOUNDRY_MODS.map((m) => [m.id, m]));

export function rollModChoices(state, count = 3) {
  const owned = new Set((state?.activeMods || []).map((m) => m.id));
  const unowned = FOUNDRY_MODS.filter((m) => !owned.has(m.id));
  const pool = unowned.length >= count ? [...unowned] : [...FOUNDRY_MODS];
  const picks = [];
  for (let i = 0; i < Math.min(count, pool.length); i += 1) {
    const idx = state?.rng ? state.rng.int(0, pool.length - 1) : Math.floor(Math.random() * pool.length);
    picks.push(pool.splice(idx, 1)[0]);
  }
  return picks;
}

export function applyFoundryMod(state, modId) {
  const mod = MOD_MAP.get(modId);
  if (!state || !mod) return null;
  state.activeMods = state.activeMods || [];
  const existing = state.activeMods.find((e) => e.id === mod.id);
  if (existing) return existing;
  const equipped = { id: mod.id, tag: mod.tag, name: mod.name, desc: mod.desc, accent: mod.accent };
  state.activeMods.push(equipped);
  if (mod.costStat === 'maxLives') {
    state.maxLives = Math.max(1, (state.maxLives || 3) + mod.costDelta);
    state.lives = Math.min(state.lives || 1, state.maxLives);
  }
  state.temperToast = { tag: mod.tag, name: mod.name, desc: mod.desc, timer: 2.6 };
  return equipped;
}

export function getModBonus(state, stat) {
  let total = 0;
  for (const entry of state?.activeMods || []) {
    const def = MOD_MAP.get(entry.id);
    if (!def) continue;
    if (def.stat === stat) total += def.delta;
    if (def.costStat === stat) total += def.costDelta;
  }
  return total;
}

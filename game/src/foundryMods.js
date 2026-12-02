// Wave-clear Foundry Mod catalog, deterministic drafting, equipping, and stat aggregation.
export const FOUNDRY_MODS = [
  { id: 'echo_clapper', tag: 'ECHO', name: 'ECHO CLAPPER', desc: '+14px cleave width', stat: 'cleaveWidth', delta: 14, accent: '#FFB703' },
  { id: 'volt_tether', tag: 'VOLT', name: 'VOLT TETHER', desc: '-0.08s snap cd', stat: 'snapCooldown', delta: -0.08, accent: '#1D6BFF' },
  { id: 'resonant_dash', tag: 'DASH', name: 'RESONANT DASH', desc: '-0.18s dash cd', stat: 'dashCooldown', delta: -0.18, accent: '#1D6BFF' },
  { id: 'heavy_bronze', tag: 'HEAVY', name: 'HEAVY BRONZE', desc: '+1 snap damage', stat: 'bellDamage', delta: 1, accent: '#F02835' },
  { id: 'fever_chime', tag: 'FEVER', name: 'FEVER CHIME', desc: '+1.2s chain hold', stat: 'chainDecayDuration', delta: 1.2, accent: '#FFB703' },
  { id: 'spark_ward', tag: 'WARD', name: 'SPARK WARD', desc: '+10px graze zone', stat: 'grazeRadius', delta: 10, accent: '#5CE1FF' },
  { id: 'gold_magnet', tag: 'MAG', name: 'GOLD MAGNET', desc: '+64px shard pull', stat: 'shardMagnetRadius', delta: 64, accent: '#FFB703' },
  { id: 'quick_reel', tag: 'REEL', name: 'QUICK REEL', desc: '+260 snap speed', stat: 'snapSpeed', delta: 260, accent: '#F02835' },
  { id: 'bell_overclock', tag: 'SPIN', name: 'BELL OVERCLOCK', desc: '+25% whip torque', stat: 'angularBoost', delta: 0.25, accent: '#FFB703' },
];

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
  const equipped = { id: mod.id, tag: mod.tag, name: mod.name, accent: mod.accent };
  state.activeMods.push(equipped);
  return equipped;
}

export function getModBonus(state, stat) {
  let total = 0;
  for (const entry of state?.activeMods || []) {
    const def = MOD_MAP.get(entry.id);
    if (def && def.stat === stat) total += def.delta;
  }
  return total;
}

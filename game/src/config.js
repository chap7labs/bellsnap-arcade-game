// Arena geometry, 6-court palettes, acoustic ring zones, corner bells, and scoring tables.

export const ARENA_CONFIG = {
  width: 1280,
  height: 720,
  marqueeHeight: 54,
  hotbarHeight: 44,
  gridSize: 48,
  totalWaves: 60,
  bounds: {
    left: 24,
    top: 66,
    right: 1256,
    bottom: 654,
  },
};

const court = (id, label, floor, grid, ringColor, ink, trim, player, muted, cardBg, dark) => ({
  id,
  label,
  floor,
  grid,
  ringColor,
  ink,
  trim,
  threat: '#F02835',
  player,
  gold: '#FFB703',
  muted,
  cardBg,
  dark,
});

export const BIOME_PALETTES = {
  ivory: court('ivory', 'IVORY COURT', '#F5EEE0', '#E6DBC6', '#B88B36', '#14161F', '#14161F', '#1D6BFF', '#6E675C', '#FDF8EC', false),
  verdigris: court('verdigris', 'VERDIGRIS SANCTUM', '#102B2C', '#183D3F', '#D9B34A', '#F5EEE0', '#D9B34A', '#38BDF8', '#8AB0AE', '#16383A', true),
  furnace: court('furnace', 'FURNACE CORE', '#121933', '#1F2B52', '#FFB703', '#F5EEE0', '#FFB703', '#3B82F6', '#8D99B8', '#19223B', true),
  copper: court('copper', 'COPPER BELFRY', '#3B231A', '#523226', '#F5B942', '#FBF2D8', '#F5B942', '#5CE1FF', '#B89685', '#462A20', true),
  cobalt: court('cobalt', 'COBALT NAVE', '#132140', '#1F335E', '#93C5FD', '#F5EEE0', '#93C5FD', '#5CE1FF', '#8FA8D6', '#192B52', true),
  carillon: court('carillon', 'SOLAR CARILLON', '#FBF2D8', '#EADBA9', '#D97706', '#14161F', '#D97706', '#1D6BFF', '#786B4E', '#FFF9E8', false),
};

export const ACOUSTIC_RINGS = [
  { mult: 8, radius: 74, label: 'x8' },
  { mult: 4, radius: 146, label: 'x4' },
  { mult: 2, radius: 224, label: 'x2' },
  { mult: 1, radius: 340, label: 'x1' },
];

export const CORNER_BELLS = [
  { id: 'nw', x: 74, y: 114, radius: 26 },
  { id: 'ne', x: 1206, y: 114, radius: 26 },
  { id: 'se', x: 1206, y: 606, radius: 26 },
  { id: 'sw', x: 74, y: 606, radius: 26 },
];

const COURT_CYCLE = ['ivory', 'verdigris', 'copper', 'cobalt', 'carillon', 'furnace'];

export function getRingZoneAt(x, y) {
  const cx = (ARENA_CONFIG.bounds.left + ARENA_CONFIG.bounds.right) * 0.5;
  const cy = (ARENA_CONFIG.bounds.top + ARENA_CONFIG.bounds.bottom) * 0.5;
  const dist = Math.hypot(x - cx, y - cy);
  for (const ring of ACOUSTIC_RINGS) {
    if (dist <= ring.radius) return ring;
  }
  return ACOUSTIC_RINGS[ACOUSTIC_RINGS.length - 1];
}

export function getCourtForWave(wave) {
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  if (w % 5 === 0) return 'furnace';
  return COURT_CYCLE[Math.floor((w - 1) / 5) % COURT_CYCLE.length];
}

export const COMBAT_TUNING = {
  playerSpeed: 410,
  playerRadius: 14,
  dashSpeed: 920,
  dashDuration: 0.18,
  dashCooldown: 1.05,
  postHitInvuln: 1.35,
  grazeRadius: 30,
  grazeDashRefund: 0.35,
  grazeCooldownPerSource: 0.45,
  tetherLength: 148,
  bellRadius: 17,
  bellAngularDamping: 0.94,
  bellOrbitSpring: 16,
  snapSpeed: 1440,
  snapCooldown: 0.42,
  snapRefundPerMultiHit: 0.08,
  cleaveWidthNormal: 42,
  cleaveWidthOverdrive: 56,
  pointBlankDist: 130,
  chainMax: 16,
  chainDecayDuration: 4.8,
  shardLifetime: 4.2,
  shardMagnetRadius: 128,
  hitstopLight: 0.03,
  hitstopHeavy: 0.068,
};

export const RISK_SCORE_TABLE = {
  outerHit: 100,
  snapReel: 200,
  pointBlankSnap: 400,
  riskShard: 150,
  nearMissGraze: 200,
  bossKill: 5000,
  waveClear: 400,
  overdriveChain: 16,
};

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function clampToBounds(e, pad = e.radius || 0) {
  const b = ARENA_CONFIG.bounds;
  e.x = clamp(e.x, b.left + pad, b.right - pad);
  e.y = clamp(e.y, b.top + pad, b.bottom - pad);
}

export function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

export function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

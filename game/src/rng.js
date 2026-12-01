// Mulberry32 deterministic PRNG for reproducible wave formations and shard scatter.

export function createSeededRng(seed = 0x42454c4c) {
  let state = seed >>> 0;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    range(min, max) {
      return min + next() * (max - min);
    },
    angle() {
      return next() * Math.PI * 2;
    },
    pick(items) {
      if (!items || items.length === 0) return undefined;
      return items[Math.floor(next() * items.length)];
    },
  };
}

export function randRange(rng, min, max) {
  const sample = typeof rng === 'function' ? rng() : rng.next();
  return min + sample * (max - min);
}

export function randAngle(rng) {
  const sample = typeof rng === 'function' ? rng() : rng.next();
  return sample * Math.PI * 2;
}

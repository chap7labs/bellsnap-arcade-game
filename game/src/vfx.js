// Comic-ink sparks, shockwave rings, cleave corridors, camera recoil, and callout popups.

export function emitImpactBurst(state, x, y, color = '#FFB703', count = 10) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng.angle();
    const speed = state.rng.range(95, 360);
    const maxLife = state.rng.range(0.22, 0.48);
    state.vfx.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: state.rng.range(3.2, 6.2),
      life: maxLife,
      maxLife,
      color,
      strokeColor: '#14161F',
    });
  }
}

export function emitComicCallout(state, x, y, text, color = '#FFB703', options = {}) {
  state.vfx.callouts.push({
    x,
    y,
    vy: -48,
    text,
    color,
    bubble: Boolean(options.bubble),
    tailDir: options.tailDir || 'down',
    scale: 1.18,
    life: 0.85,
    maxLife: 0.85,
  });
  if (state.vfx.callouts.length > 18) {
    state.vfx.callouts.shift();
  }
}

export function emitShockwaveRing(state, x, y, maxRadius = 72, color = '#FFB703') {
  state.vfx.rings.push({
    x,
    y,
    radius: 10,
    maxRadius,
    life: 0.34,
    maxLife: 0.34,
    color,
    lineWidth: 4,
  });
}

export function stepVisualEffects(state, dt) {
  const { sparks, rings, callouts, cleaveCorridors } = state.vfx;

  for (let i = sparks.length - 1; i >= 0; i -= 1) {
    const spark = sparks[i];
    spark.life -= dt;
    if (spark.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    spark.vx *= Math.pow(0.9, dt * 60);
    spark.vy *= Math.pow(0.9, dt * 60);
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
  }

  for (let i = rings.length - 1; i >= 0; i -= 1) {
    const ring = rings[i];
    ring.life -= dt;
    if (ring.life <= 0) {
      rings.splice(i, 1);
      continue;
    }
    const progress = 1 - ring.life / ring.maxLife;
    ring.radius = 10 + (ring.maxRadius - 10) * easeOutQuad(progress);
  }

  for (let i = callouts.length - 1; i >= 0; i -= 1) {
    const callout = callouts[i];
    callout.life -= dt;
    if (callout.life <= 0) {
      callouts.splice(i, 1);
      continue;
    }
    callout.y += callout.vy * dt;
    callout.vy *= Math.pow(0.92, dt * 60);
    callout.scale += (1.0 - callout.scale) * Math.min(1, dt * 14);
  }

  for (let i = cleaveCorridors.length - 1; i >= 0; i -= 1) {
    cleaveCorridors[i].life -= dt;
    if (cleaveCorridors[i].life <= 0) {
      cleaveCorridors.splice(i, 1);
    }
  }

  state.screenShake = Math.max(0, state.screenShake - dt * 38);
  state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  state.comboBannerTimer = Math.max(0, state.comboBannerTimer - dt);
}

function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
}

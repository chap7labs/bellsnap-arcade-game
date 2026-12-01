// Fatal-hit diagnostic report builder: killer, attack vector, dash timing delta, and run summary.
import { findNearestThreat } from './player.js';

export function recordFatalHitReason(state, sourceInfo = {}) {
  const { player } = state;
  const nearest = findNearestThreat(state);
  const timeSinceDashEnd = state.elapsedTime - (state.lastDashEndedAt ?? -10);

  let timingNote = 'SNAP-REEL WINDOW MISSED';
  if (player.dashCooldown > 0) {
    timingNote = `GRAZE-DASH ON COOLDOWN (${formatTimingDelta(player.dashCooldown)} LEFT)`;
  } else if (timeSinceDashEnd >= 0 && timeSinceDashEnd <= 0.35) {
    timingNote = `${formatTimingDelta(timeSinceDashEnd)} LATE`;
  } else {
    timingNote = 'GRAZE-DASH READY — UNUSED';
  }

  state.fatalReport = {
    killerName: sourceInfo.killerName || (nearest ? nearest.label : 'ARENA HAZARD'),
    attackLabel: sourceInfo.attackLabel || 'LETHAL IMPACT',
    timingNote,
    hitX: Math.round(player.x),
    hitY: Math.round(player.y),
    sourceX: Math.round(typeof sourceInfo.x === 'number' ? sourceInfo.x : player.x),
    sourceY: Math.round(typeof sourceInfo.y === 'number' ? sourceInfo.y : player.y),
    wave: state.wave,
    score: Math.floor(state.score),
    maxChain: state.maxChain,
    grazeCount: state.grazeCount,
    cleaveCount: state.cleaveCount,
    nearestThreatLabel: nearest ? nearest.label : 'NONE',
  };

  return state.fatalReport;
}

export function buildFatalHitReport(state) {
  if (state.fatalReport) {
    return state.fatalReport;
  }
  return recordFatalHitReason(state, {});
}

export function formatTimingDelta(deltaSec) {
  const safe = Math.max(0, Number(deltaSec) || 0);
  return `${safe.toFixed(2)}s`;
}

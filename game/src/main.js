// Main fixed-timestep arcade loop, phase controller, audio/VFX wiring, and QA bridge.
import { ARENA_CONFIG, RISK_SCORE_TABLE } from './config.js';
import { createGameState, resetRunState, recordWaveSnapshot, saveHighScoreEntry } from './state.js';
import { createInputController, sampleSameFrameInput, consumeBufferedAction } from './input.js';
import { stepTetherBellPhysics, triggerSnapReel } from './tetherBell.js';
import { stepPlayerMovement, triggerGrazeDash } from './player.js';
import { stepRiskShards, decayOverdriveChain } from './scoring.js';
import {
  spawnWaveFormation,
  spawnEnemyAtSafeEdge,
  stepEnemyTelegraphs,
  stepEnemyProjectiles,
  stepMortarZones,
} from './enemies.js';
import { stepKilnBossPhase } from './bossKiln.js';
import { emitComicCallout, stepVisualEffects } from './vfx.js';
import {
  createBellAudioEngine,
  playBellChainChime,
  playSnapCleaveSfx,
  playGrazePing,
  playFatalClang,
} from './audio.js';
import {
  renderBiomeArena,
  renderTelegraphLayers,
  renderRiskShards,
  renderNearestThreatPointer,
} from './renderArena.js';
import {
  renderTetherAndBell,
  renderStrikerSprite,
  renderEnemySprites,
  renderClockworkKiln,
  renderVfxParticles,
} from './renderEntities.js';
import {
  renderTopArcadeMarquee,
  renderBossHealthStrip,
  renderBottomAbilityBar,
  renderComicCallouts,
} from './renderHud.js';
import {
  renderTitleAttractScreen,
  renderGameOverDebrief,
  renderPauseOverlay,
} from './renderScreens.js';

const FIXED_DT = 1 / 60;

export function bootBellsnapGame(canvas) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    return null;
  }

  const ctx = canvas.getContext('2d');
  const state = createGameState();
  const audio = createBellAudioEngine();
  const controller = createInputController(canvas);
  setupTitleAttractBackdrop(state);

  let accumulator = 0;
  let lastTimestamp = typeof performance !== 'undefined' ? performance.now() : 0;
  let rafId = 0;
  let loopStopped = false;

  if (typeof window !== 'undefined') {
    window.bellsnap = {
      state,
      audio,
      controller,
      renderNow: () => renderArcadeScene(ctx, state, audio.muted),
      restart: () => instantRestartRun(state, audio),
      getSnapshot: () => buildQaSnapshot(state, audio),
      stopLoop: () => {
        loopStopped = true;
        if (typeof cancelAnimationFrame === 'function' && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
    };
  }

  const frameLoop = (nowMs) => {
    if (loopStopped) return;
    const rawDt = Math.min(0.05, Math.max(0, (nowMs - lastTimestamp) / 1000));
    lastTimestamp = nowMs;

    accumulator += rawDt;
    while (accumulator >= FIXED_DT) {
      const input = sampleSameFrameInput(controller, nowMs);
      stepArcadeFrame(state, input, FIXED_DT, audio, controller);
      accumulator -= FIXED_DT;
    }

    renderArcadeScene(ctx, state, audio.muted);
    if (!loopStopped && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(frameLoop);
    }
  };

  renderArcadeScene(ctx, state, audio.muted);
  if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(frameLoop);
  }

  return {
    state,
    audio,
    controller,
    destroy() {
      loopStopped = true;
      if (typeof cancelAnimationFrame === 'function' && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      controller.destroy();
    },
  };
}

export function stepArcadeFrame(state, input, dt, audio = null, controller = null) {
  if (input.mutePressed && audio) {
    audio.toggleMute();
  }

  if (state.phase === 'title') {
    state.elapsedTime += dt;
    stepTetherBellPhysics(state, dt * 0.65);
    stepVisualEffects(state, dt);
    if (input.confirmPressed || input.restartPressed) {
      instantRestartRun(state, audio, undefined, controller);
    }
    return;
  }

  if (state.phase === 'paused') {
    if (input.pausePressed) {
      state.phase = 'playing';
      return;
    }
    if (input.restartPressed) {
      instantRestartRun(state, audio, undefined, controller);
      return;
    }
    if (input.confirmPressed && state.uiRects) {
      handlePauseClick(state, input, audio, controller);
    }
    return;
  }

  if (state.phase === 'gameover') {
    if (input.restartPressed || input.confirmPressed) {
      instantRestartRun(state, audio, undefined, controller);
    }
    return;
  }

  if (input.pausePressed) {
    state.phase = 'paused';
    return;
  }

  if (input.restartPressed) {
    instantRestartRun(state, audio, undefined, controller);
    return;
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    stepVisualEffects(state, dt * 0.25);
    return;
  }

  state.elapsedTime += dt;
  state.waveTimer += dt;

  const callbacks = buildGameplayCallbacks(state, audio, controller);

  if (input.dashBuffered && !state.player.isDashing && state.player.dashCooldown <= 0) {
    if (triggerGrazeDash(state, input, callbacks) && controller) {
      consumeBufferedAction(controller, 'dash');
    }
  }

  if (input.snapBuffered && state.bell.state !== 'snapping' && state.bell.snapCooldown <= 0) {
    if (triggerSnapReel(state, callbacks) && controller) {
      consumeBufferedAction(controller, 'snap');
    }
  }

  stepPlayerMovement(state, input, dt);
  stepTetherBellPhysics(state, dt, callbacks);
  stepEnemyTelegraphs(state, dt, callbacks);
  stepKilnBossPhase(state, dt, callbacks);
  stepEnemyProjectiles(state, dt, callbacks);
  stepMortarZones(state, dt, callbacks);
  stepRiskShards(state, dt, callbacks);
  decayOverdriveChain(state, dt);
  stepVisualEffects(state, dt);

  if (state.phase === 'playing' && state.enemies.length === 0 && !state.boss) {
    const clearBonus = RISK_SCORE_TABLE.waveClear * state.chain;
    state.score += clearBonus;
    state.highScore = Math.max(state.highScore, state.score);
    recordWaveSnapshot(state);
    emitComicCallout(
      state,
      ARENA_CONFIG.width * 0.5,
      ARENA_CONFIG.bounds.top + 60,
      `WAVE ${String(state.wave).padStart(2, '0')} CLEAR! +${clearBonus.toLocaleString('en-US')}`,
      '#FFB703'
    );
    spawnWaveFormation(state, state.wave + 1);
  }
}

export function instantRestartRun(state, audio = null, seed, controller = null) {
  const nextSeed =
    typeof seed === 'number'
      ? seed
      : ((Date.now() ^ Math.floor((state?.elapsedTime || 0) * 1000)) >>> 0) || 0x42454c4c;

  const nextState = resetRunState(state, nextSeed);
  nextState.uiRects = {};
  if (controller) {
    controller.edgeQueue.clear();
    controller.actionBuffer.snap = -Infinity;
    controller.actionBuffer.dash = -Infinity;
  }
  if (audio && typeof audio.unlock === 'function') {
    audio.unlock();
  }
  spawnWaveFormation(nextState, 1);
  return nextState;
}

function renderArcadeScene(ctx, state, audioMuted) {
  ctx.save();
  if (state.screenShake > 0.25 && state.phase !== 'gameover') {
    const mag = state.screenShake;
    const dx = (state.shakeDir?.x || 1) * Math.sin(state.elapsedTime * 75) * mag;
    const dy = (state.shakeDir?.y || 1) * Math.cos(state.elapsedTime * 68) * mag;
    ctx.translate(dx, dy);
  }

  renderBiomeArena(ctx, state);
  renderTelegraphLayers(ctx, state);
  renderRiskShards(ctx, state);
  renderTetherAndBell(ctx, state);
  renderEnemySprites(ctx, state);
  renderClockworkKiln(ctx, state);
  renderStrikerSprite(ctx, state);
  renderNearestThreatPointer(ctx, state);
  renderVfxParticles(ctx, state);
  renderComicCallouts(ctx, state);
  ctx.restore();

  renderTopArcadeMarquee(ctx, state);
  renderBossHealthStrip(ctx, state);
  renderBottomAbilityBar(ctx, state, audioMuted);

  if (state.phase === 'title') {
    renderTitleAttractScreen(ctx, state);
  } else if (state.phase === 'gameover') {
    renderGameOverDebrief(ctx, state);
  } else if (state.phase === 'paused') {
    renderPauseOverlay(ctx, state, audioMuted);
  }
}

function buildGameplayCallbacks(state, audio, controller) {
  return {
    onSnapStart(s) {
      if (audio) playSnapCleaveSfx(audio, s.chain >= 8);
    },
    onBellHit(s, hitKind) {
      if (audio) playBellChainChime(audio, s.chain, hitKind === 'pointBlankSnap');
    },
    onGraze(s) {
      if (audio) playGrazePing(audio, s.chain);
    },
    onShardPickup(s) {
      if (audio) playBellChainChime(audio, s.chain, false);
    },
    onPlayerHit() {
      if (audio) playFatalClang(audio);
    },
    onFatalHit(s) {
      if (audio) playFatalClang(audio);
      if (controller) controller.edgeQueue.clear();
      recordWaveSnapshot(s);
      s.highScores = saveHighScoreEntry('C7L', s.score, s.wave);
      s.highScore = Math.max(s.highScore, s.highScores[0]?.score || 0);
    },
    spawnEscort(s, archetype) {
      spawnEnemyAtSafeEdge(s, archetype, s.wave);
    },
  };
}

function handlePauseClick(state, input, audio, controller) {
  const { resumeButton, restartButton, muteButton } = state.uiRects || {};
  if (isPointInRect(input.pointerX, input.pointerY, resumeButton)) {
    state.phase = 'playing';
  } else if (isPointInRect(input.pointerX, input.pointerY, restartButton)) {
    instantRestartRun(state, audio, undefined, controller);
  } else if (isPointInRect(input.pointerX, input.pointerY, muteButton) && audio) {
    audio.toggleMute();
  }
}

function setupTitleAttractBackdrop(state) {
  state.phase = 'title';
  state.player.x = 132;
  state.player.y = 390;
  state.bell.x = 210;
  state.bell.y = 264;
  spawnEnemyAtSafeEdge(state, 'lancer', 2);
  spawnEnemyAtSafeEdge(state, 'skitter', 2);
  state.wave = 1;
}

function buildQaSnapshot(state, audio) {
  return {
    phase: state.phase,
    score: state.score,
    highScore: state.highScore,
    wave: state.wave,
    biome: state.biome,
    chain: state.chain,
    lives: state.lives,
    credits: state.credits,
    enemiesCount: state.enemies.length,
    hasBoss: Boolean(state.boss),
    muted: Boolean(audio && audio.muted),
    fatalReport: state.fatalReport,
  };
}

function isPointInRect(px, py, rect) {
  if (!rect) return false;
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

if (typeof document !== 'undefined') {
  const boot = () => {
    const canvas = document.getElementById('bellsnap-canvas');
    if (canvas) {
      bootBellsnapGame(canvas);
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}

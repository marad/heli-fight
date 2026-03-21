/**
 * Scoring system — real-time score tracking, per-player stats, match timer,
 * and win condition detection.
 *
 * Listens to combat events on the event bus and accumulates scores/stats.
 * Emits 'match-over' when a win condition is met (score limit or time).
 *
 * Usage:
 *   import { initScoring, startMatch, updateScoring, getScores, getMatchTimer, getStats } from './scoring.js';
 *   initScoring();
 *   startMatch();
 *   // In fixed-timestep update:
 *   updateScoring(dt);
 */

import { GAME } from './constants.js';
import { on, emit } from './events.js';

// ── Per-player stats ───────────────────────────────────────────────────

function createStats() {
  return {
    kills: 0,
    deaths: 0,
    buildingsDestroyed: 0,
    mgFired: 0,
    mgHits: 0,
    rocketsFired: 0,
    rocketsHit: 0,
  };
}

const stats = [createStats(), createStats()];
const scores = [0, 0];
let matchTimer = GAME.TIME_LIMIT;
let matchActive = false;

// ── Initialization ─────────────────────────────────────────────────────

/**
 * Initialize scoring — subscribe to combat events.
 * Safe to call once at startup.
 */
export function initScoring() {
  resetScoring();

  on('helicopter-destroyed', ({ playerId, killerId, cause }) => {
    if (!matchActive) return;
    if (cause === 'combat' && killerId !== undefined && killerId !== -1) {
      scores[killerId] += GAME.SCORE_KILL;
      stats[killerId].kills++;
    }
    stats[playerId].deaths++;
    checkWinCondition();
  });

  on('helicopter-crashed', ({ playerId }) => {
    if (!matchActive) return;
    stats[playerId].deaths++;
  });

  on('building-kill', ({ attackerId }) => {
    if (!matchActive) return;
    if (attackerId >= 0 && attackerId < 2) {
      scores[attackerId] += GAME.SCORE_BUILDING;
      stats[attackerId].buildingsDestroyed++;
      checkWinCondition();
    }
  });

  on('projectile-fired', ({ playerId, type }) => {
    if (!matchActive) return;
    if (type === 'mg') stats[playerId].mgFired++;
    if (type === 'rocket') stats[playerId].rocketsFired++;
  });

  on('projectile-hit', ({ playerId, type }) => {
    if (!matchActive) return;
    if (type === 'mg') stats[playerId].mgHits++;
    if (type === 'rocket') stats[playerId].rocketsHit++;
  });
}

// ── Match control ──────────────────────────────────────────────────────

/**
 * Start a new match — enable scoring and reset timer.
 */
export function startMatch() {
  matchActive = true;
  matchTimer = GAME.TIME_LIMIT;
}

/**
 * Stop the match — disable scoring (called externally on match end).
 */
export function stopMatch() {
  matchActive = false;
}

/**
 * Update scoring each fixed timestep — counts down match timer.
 * @param {number} dt — fixed delta time in seconds
 */
export function updateScoring(dt) {
  if (!matchActive) return;

  matchTimer -= dt;
  if (matchTimer <= 0) {
    matchTimer = 0;
    endMatch('time');
  }
}

// ── Win condition ──────────────────────────────────────────────────────

function checkWinCondition() {
  for (let i = 0; i < 2; i++) {
    if (scores[i] >= GAME.SCORE_LIMIT) {
      endMatch('score');
      return;
    }
  }
}

function endMatch(reason) {
  matchActive = false;
  const winner = determineWinner();
  emit('match-over', {
    reason,
    winner,
    scores: [...scores],
    stats: stats.map(s => ({ ...s })),
  });
}

function determineWinner() {
  if (scores[0] > scores[1]) return 0;
  if (scores[1] > scores[0]) return 1;
  // Tiebreaker: most kills
  if (stats[0].kills > stats[1].kills) return 0;
  if (stats[1].kills > stats[0].kills) return 1;
  return -1; // draw
}

// ── Reset ──────────────────────────────────────────────────────────────

/**
 * Reset all scoring state for a new match.
 */
export function resetScoring() {
  scores[0] = 0;
  scores[1] = 0;
  matchTimer = GAME.TIME_LIMIT;
  matchActive = false;
  for (const s of stats) Object.assign(s, createStats());
}

// ── Query API ──────────────────────────────────────────────────────────

export function getScores() { return scores; }
export function getMatchTimer() { return matchTimer; }
export function getStats() { return stats; }
export function isMatchActive() { return matchActive; }

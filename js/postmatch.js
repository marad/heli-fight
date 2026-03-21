/**
 * Post-match statistics screen — shows winner, scores, and per-player stats.
 *
 * Listens to 'match-over' event and 'state-change' to show/hide.
 * Space key returns to menu for a new match.
 *
 * Usage:
 *   import { initPostMatch } from './postmatch.js';
 *   initPostMatch();
 */

import { getState } from './gamestate.js';
import { on } from './events.js';

// ── DOM refs ───────────────────────────────────────────────────────────

let overlayEl = null;
let titleEl = null;
let scoresEl = null;
let statsEl = null;

// ── Initialization ─────────────────────────────────────────────────────

/**
 * Initialize the post-match screen — cache DOM refs and wire events.
 */
export function initPostMatch() {
  overlayEl = document.getElementById('postmatch-overlay');
  titleEl = document.getElementById('postmatch-title');
  scoresEl = document.getElementById('postmatch-scores');
  statsEl = document.getElementById('postmatch-stats');

  on('state-change', ({ to }) => {
    if (to === 'post-match') {
      // Overlay shown by showPostMatch (called with data)
    } else {
      hidePostMatch();
    }
  });
}

// ── Show / Hide ────────────────────────────────────────────────────────

/**
 * Show the post-match screen with match data.
 * @param {{ winner: number, scores: number[], stats: object[] }} data
 */
export function showPostMatch(data) {
  // Title
  if (data.winner === -1) {
    titleEl.textContent = 'DRAW!';
    titleEl.style.color = '#fff';
  } else {
    titleEl.textContent = `PLAYER ${data.winner + 1} WINS!`;
    titleEl.style.color = data.winner === 0 ? '#2196f3' : '#f44336';
  }

  // Score summary
  scoresEl.innerHTML = `
    <span style="color: #2196f3">P1: ${data.scores[0]}</span>
    <span style="color: #666">vs</span>
    <span style="color: #f44336">P2: ${data.scores[1]}</span>
  `;

  // Stats table
  const s0 = data.stats[0];
  const s1 = data.stats[1];

  const mgAcc0 = s0.mgFired > 0 ? ((s0.mgHits / s0.mgFired) * 100).toFixed(1) : '0.0';
  const mgAcc1 = s1.mgFired > 0 ? ((s1.mgHits / s1.mgFired) * 100).toFixed(1) : '0.0';
  const rktAcc0 = s0.rocketsFired > 0 ? ((s0.rocketsHit / s0.rocketsFired) * 100).toFixed(1) : '0.0';
  const rktAcc1 = s1.rocketsFired > 0 ? ((s1.rocketsHit / s1.rocketsFired) * 100).toFixed(1) : '0.0';

  statsEl.innerHTML = `
    <tr><th></th><th style="color:#2196f3">P1</th><th style="color:#f44336">P2</th></tr>
    <tr><td>Score</td><td>${data.scores[0]}</td><td>${data.scores[1]}</td></tr>
    <tr><td>Kills</td><td>${s0.kills}</td><td>${s1.kills}</td></tr>
    <tr><td>Deaths</td><td>${s0.deaths}</td><td>${s1.deaths}</td></tr>
    <tr><td>Buildings</td><td>${s0.buildingsDestroyed}</td><td>${s1.buildingsDestroyed}</td></tr>
    <tr><td>MG Fired</td><td>${s0.mgFired}</td><td>${s1.mgFired}</td></tr>
    <tr><td>MG Accuracy</td><td>${mgAcc0}%</td><td>${mgAcc1}%</td></tr>
    <tr><td>Rockets Fired</td><td>${s0.rocketsFired}</td><td>${s1.rocketsFired}</td></tr>
    <tr><td>Rocket Accuracy</td><td>${rktAcc0}%</td><td>${rktAcc1}%</td></tr>
  `;

  overlayEl.style.display = 'flex';
}

/**
 * Hide the post-match screen.
 */
export function hidePostMatch() {
  if (overlayEl) overlayEl.style.display = 'none';
}

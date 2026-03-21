/**
 * Game state machine — governs overall application flow.
 *
 * States: menu → playing → paused → playing
 *                                → post-match → menu
 *
 * Emits 'state-change' events on the event bus so other systems can react.
 *
 * Usage:
 *   import { getState, startPlaying, pauseGame, resumeGame, endMatch, returnToMenu } from './gamestate.js';
 */

import { emit } from './events.js';

// ── State ──────────────────────────────────────────────────────────────

/** @type {'menu' | 'playing' | 'paused' | 'post-match'} */
let currentState = 'menu';

// ── API ────────────────────────────────────────────────────────────────

/**
 * Get the current game state.
 * @returns {string}
 */
export function getState() {
  return currentState;
}

/**
 * Transition to a new state. Emits 'state-change' event.
 * @param {'menu' | 'playing' | 'paused' | 'post-match'} newState
 */
export function setState(newState) {
  const oldState = currentState;
  if (oldState === newState) return;
  currentState = newState;
  emit('state-change', { from: oldState, to: newState });
}

export function startPlaying() { setState('playing'); }
export function pauseGame()    { setState('paused'); }
export function resumeGame()   { setState('playing'); }
export function endMatch()     { setState('post-match'); }
export function returnToMenu() { setState('menu'); }

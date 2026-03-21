/**
 * Dual-player keyboard input system — polling-based for fixed-timestep physics.
 *
 * Tracks simultaneous key presses for two independent control schemes.
 * Uses event.code (layout-independent) and prevents browser defaults
 * only for mapped game keys.
 *
 * Usage:
 *   import { initInput, getInput } from './input.js';
 *   initInput();
 *   // In fixed-timestep update:
 *   const p1 = getInput(0);
 *   if (p1.thrustUp) { ... }
 */

import { INPUT } from './constants.js';

// ── Key state ──────────────────────────────────────────────────────────

/** Currently pressed key codes. */
const pressed = new Set();

/** Set of all mapped game key codes (for preventDefault). */
const gameKeys = new Set();

// ── Pre-allocated input state objects (zero-allocation polling) ────────

const inputStates = [
  { thrustUp: false, thrustDown: false, yawLeft: false, yawRight: false, tiltLeft: false, tiltRight: false, boost: false, fireMG: false, fireRocket: false },
  { thrustUp: false, thrustDown: false, yawLeft: false, yawRight: false, tiltLeft: false, tiltRight: false, boost: false, fireMG: false, fireRocket: false },
];

/** Key binding arrays indexed by player. */
const bindings = [INPUT.PLAYER_1_KEYS, INPUT.PLAYER_2_KEYS];

// ── Initialization ─────────────────────────────────────────────────────

let initialized = false;

/**
 * Initialize the input system. Attaches keydown/keyup listeners.
 * Safe to call multiple times (idempotent).
 */
export function initInput() {
  if (initialized) return;
  initialized = true;

  // Build the set of game keys for preventDefault
  for (const keys of bindings) {
    for (const code of Object.values(keys)) {
      gameKeys.add(code);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
}

// ── Event handlers ─────────────────────────────────────────────────────

/**
 * @param {KeyboardEvent} e
 */
function onKeyDown(e) {
  if (gameKeys.has(e.code)) {
    e.preventDefault();
  }
  pressed.add(e.code);
}

/**
 * @param {KeyboardEvent} e
 */
function onKeyUp(e) {
  if (gameKeys.has(e.code)) {
    e.preventDefault();
  }
  pressed.delete(e.code);
}

// ── Polling API ────────────────────────────────────────────────────────

/**
 * Get the current input state for a player. Returns a reused object —
 * do not store references across frames.
 *
 * @param {number} playerIndex — 0 or 1
 * @returns {{ thrustUp: boolean, thrustDown: boolean, yawLeft: boolean, yawRight: boolean, tiltLeft: boolean, tiltRight: boolean, boost: boolean }}
 */
export function getInput(playerIndex) {
  const state = inputStates[playerIndex];
  const keys = bindings[playerIndex];

  state.thrustUp   = pressed.has(keys.thrustUp);
  state.thrustDown = pressed.has(keys.thrustDown);
  state.yawLeft    = pressed.has(keys.yawLeft);
  state.yawRight   = pressed.has(keys.yawRight);
  state.tiltLeft   = pressed.has(keys.tiltLeft);
  state.tiltRight  = pressed.has(keys.tiltRight);
  state.boost      = keys.boost ? pressed.has(keys.boost) : false;
  state.fireMG     = pressed.has(keys.fireMG);
  state.fireRocket = pressed.has(keys.fireRocket);

  return state;
}

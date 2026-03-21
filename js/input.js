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
  { moveForward: false, moveBack: false, moveLeft: false, moveRight: false, yawLeft: false, yawRight: false, thrustUp: false, thrustDown: false, fireMG: false, fireRocket: false },
  { moveForward: false, moveBack: false, moveLeft: false, moveRight: false, yawLeft: false, yawRight: false, thrustUp: false, thrustDown: false, fireMG: false, fireRocket: false },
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
 * @returns {{ moveForward: boolean, moveBack: boolean, moveLeft: boolean, moveRight: boolean, yawLeft: boolean, yawRight: boolean, thrustUp: boolean, thrustDown: boolean, fireMG: boolean, fireRocket: boolean }}
 */
export function getInput(playerIndex) {
  const state = inputStates[playerIndex];
  const keys = bindings[playerIndex];

  state.moveForward = pressed.has(keys.moveForward);
  state.moveBack    = pressed.has(keys.moveBack);
  state.moveLeft    = pressed.has(keys.moveLeft);
  state.moveRight   = pressed.has(keys.moveRight);
  state.yawLeft     = pressed.has(keys.yawLeft);
  state.yawRight    = pressed.has(keys.yawRight);
  state.thrustUp    = pressed.has(keys.thrustUp);
  state.thrustDown  = pressed.has(keys.thrustDown);
  state.fireMG      = pressed.has(keys.fireMG);
  state.fireRocket  = pressed.has(keys.fireRocket);

  return state;
}

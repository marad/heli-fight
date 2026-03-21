/**
 * Seeded pseudo-random number generator — Mulberry32 algorithm.
 *
 * Fast, good distribution, 32-bit seed. Provides deterministic sequences
 * so the same seed always produces the same terrain/buildings.
 *
 * Usage:
 *   initSeed();              // random seed from Math.random()
 *   initSeed(42);            // specific seed
 *   random();                // 0..1 (seeded)
 *   randomRange(5, 10);      // 5..10 (seeded)
 *   randomInt(0, 9);         // integer 0..9 inclusive (seeded)
 */

/** Current seed value. */
let currentSeed = 0;

/** Internal Mulberry32 state. */
let state = 0;

/**
 * Initialize the seeded RNG.
 * @param {number} [seed] — if omitted, generates from Math.random()
 * @returns {number} the seed that was used
 */
export function initSeed(seed) {
  if (seed === undefined || seed === null) {
    seed = Math.floor(Math.random() * 2147483647);
  }
  currentSeed = seed;
  state = seed;
  return seed;
}

/**
 * Get the current seed value.
 * @returns {number}
 */
export function getSeed() {
  return currentSeed;
}

/**
 * Return the next random number in [0, 1) from the seeded sequence.
 * @returns {number}
 */
export function random() {
  state |= 0;
  state = state + 0x6D2B79F5 | 0;
  let t = Math.imul(state ^ state >>> 15, 1 | state);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

/**
 * Return a random float in [min, max).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randomRange(min, max) {
  return min + random() * (max - min);
}

/**
 * Return a random integer in [min, max] (inclusive).
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randomInt(min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/**
 * Resolve seed from URL hash or generate a new one.
 * Checks for `#seed=<number>` in the URL.
 * @returns {number} the resolved seed
 */
export function resolveSeed() {
  const hash = window.location.hash;
  const match = hash.match(/seed=(\d+)/);
  if (match) {
    return initSeed(parseInt(match[1], 10));
  }
  return initSeed();
}

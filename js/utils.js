import { Vector3 } from 'three';

/**
 * Linear interpolation between a and b by t.
 * @param {number} a
 * @param {number} b
 * @param {number} t - 0..1
 * @returns {number}
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Clamp value between min and max.
 * @param {number} v
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Degrees to radians.
 * @param {number} d
 * @returns {number}
 */
export function degToRad(d) {
  return d * (Math.PI / 180);
}

/**
 * Radians to degrees.
 * @param {number} r
 * @returns {number}
 */
export function radToDeg(r) {
  return r * (180 / Math.PI);
}

// ── Scratch vectors for zero-allocation math in hot loops ──────────────
// Use these for temporary calculations only — never store references.
export const scratch = Object.freeze({
  v0: new Vector3(),
  v1: new Vector3(),
  v2: new Vector3(),
});

// ── Object Pool ────────────────────────────────────────────────────────

/**
 * Generic object pool to avoid per-frame allocation and GC stalls.
 *
 * Usage:
 *   const pool = new ObjectPool(() => new Bullet(), 64);
 *   const b = pool.get();
 *   // ... use b ...
 *   pool.release(b);
 */
export class ObjectPool {
  /**
   * @param {() => T} factory  - Creates a new instance.
   * @param {number} initialSize - How many to pre-allocate.
   */
  constructor(factory, initialSize = 32) {
    this._factory = factory;
    /** @type {T[]} */
    this._pool = [];
    this._activeCount = 0;

    for (let i = 0; i < initialSize; i++) {
      this._pool.push(this._factory());
    }
  }

  /**
   * Get an object from the pool (or create one if empty).
   * @returns {T}
   */
  get() {
    this._activeCount++;
    return this._pool.length > 0 ? this._pool.pop() : this._factory();
  }

  /**
   * Return an object to the pool.
   * @param {T} obj
   */
  release(obj) {
    this._activeCount--;
    this._pool.push(obj);
  }

  /** Number of currently active (checked-out) objects. */
  get activeCount() {
    return this._activeCount;
  }

  /** Number of objects waiting in the pool. */
  get availableCount() {
    return this._pool.length;
  }
}

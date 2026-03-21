/**
 * Game loop — fixed-timestep accumulator with separated update/render steps.
 *
 * Architecture:
 *   - Fixed timestep (1/60s) for deterministic physics/logic
 *   - Variable render rate (requestAnimationFrame)
 *   - Delta clamping to prevent spiral of death on tab-switch
 *   - Interpolation alpha passed to render for smooth motion
 *   - Frame timing measured via performance.now()
 *
 * Usage:
 *   import { startLoop } from './gameloop.js';
 *   startLoop(
 *     (fixedDt) => { ... update logic ... },
 *     (alpha)   => { ... render ...        },
 *   );
 */

import { PERFORMANCE } from './constants.js';
import { getRenderer } from './renderer.js';

const FIXED_DT = PERFORMANCE.FIXED_TIMESTEP;
const MAX_DT = PERFORMANCE.MAX_DELTA;

// ── Timing state ───────────────────────────────────────────────────────

let accumulator = 0;
let lastTime = 0;
let running = false;

// ── Frame stats ────────────────────────────────────────────────────────

/** @type {{ fps: number, frameTimeMs: number, updateTimeMs: number, renderTimeMs: number, drawCalls: number, triangles: number }} */
const stats = {
  fps: 0,
  frameTimeMs: 0,
  updateTimeMs: 0,
  renderTimeMs: 0,
  drawCalls: 0,
  triangles: 0,
};

// Rolling FPS calculation
let frameCount = 0;
let fpsAccumulator = 0;
let lastFpsUpdate = 0;

/**
 * Get the current frame statistics (read-only snapshot).
 */
export function getFrameStats() {
  return stats;
}

// ── Loop ───────────────────────────────────────────────────────────────

/** @type {((dt: number) => void) | null} */
let updateFn = null;

/** @type {((alpha: number) => void) | null} */
let renderFn = null;

/**
 * Start the game loop.
 * @param {(dt: number) => void} update  — Called 0..N times per frame at fixed timestep
 * @param {(alpha: number) => void} render — Called once per frame with interpolation alpha
 */
export function startLoop(update, render) {
  updateFn = update;
  renderFn = render;
  running = true;
  lastTime = performance.now();
  lastFpsUpdate = lastTime;
  requestAnimationFrame(tick);
}

/**
 * Stop the game loop.
 */
export function stopLoop() {
  running = false;
}

/**
 * Core tick — called every requestAnimationFrame.
 * @param {number} currentTime — DOMHighResTimeStamp from rAF (ms)
 */
function tick(currentTime) {
  if (!running) return;
  requestAnimationFrame(tick);

  const frameStart = performance.now();

  // Delta in seconds, clamped
  let dt = (currentTime - lastTime) / 1000;
  lastTime = currentTime;
  dt = Math.min(dt, MAX_DT);

  // ── Fixed-timestep update ──────────────────────────────────────────
  const updateStart = performance.now();

  accumulator += dt;
  while (accumulator >= FIXED_DT) {
    if (updateFn) updateFn(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  const updateEnd = performance.now();
  stats.updateTimeMs = updateEnd - updateStart;

  // ── Render ─────────────────────────────────────────────────────────
  const alpha = accumulator / FIXED_DT;
  const renderStart = performance.now();

  if (renderFn) renderFn(alpha);

  const renderEnd = performance.now();
  stats.renderTimeMs = renderEnd - renderStart;

  // ── Frame stats ────────────────────────────────────────────────────
  stats.frameTimeMs = renderEnd - frameStart;

  // FPS — update every STATS_UPDATE_INTERVAL ms
  frameCount++;
  fpsAccumulator += dt;
  if (currentTime - lastFpsUpdate >= PERFORMANCE.STATS_UPDATE_INTERVAL) {
    stats.fps = Math.round(frameCount / fpsAccumulator);
    frameCount = 0;
    fpsAccumulator = 0;
    lastFpsUpdate = currentTime;

    // Read renderer info
    const r = getRenderer();
    if (r) {
      stats.drawCalls = r.info.render.calls;
      stats.triangles = r.info.render.triangles;
    }
  }
}

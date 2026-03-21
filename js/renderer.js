/**
 * WebGLRenderer — creation, configuration, split-screen rendering, and resize.
 *
 * Architecture:
 *   - Single WebGLRenderer shared across both viewports
 *   - scissor/viewport technique for split-screen (no multiple renderers)
 *   - Divider gap between viewports created by scissor inset
 *   - Debounced resize with pixel ratio re-check
 */

import { WebGLRenderer } from 'three';
import { PERFORMANCE, COLORS, VIEWPORT, RESIZE } from './constants.js';
import { emit } from './events.js';

/** @type {WebGLRenderer | null} */
let renderer = null;

/** Debounce timer for resize events */
let resizeTimer = 0;

// ── Creation ───────────────────────────────────────────────────────────

/**
 * Create and configure the shared WebGLRenderer.
 * @param {HTMLCanvasElement} canvas
 * @returns {WebGLRenderer}
 */
export function createRenderer(canvas) {
  renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, PERFORMANCE.MAX_PIXEL_RATIO));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setScissorTest(true);
  renderer.autoClear = false;

  // Wire up debounced resize
  window.addEventListener('resize', onWindowResize);

  return renderer;
}

// ── Split-Screen Rendering ─────────────────────────────────────────────

/**
 * Render the scene twice — left viewport with camera1, right with camera2.
 * A narrow gap between scissor regions creates the divider.
 *
 * @param {import('three').Scene} scene
 * @param {import('three').PerspectiveCamera} camera1
 * @param {import('three').PerspectiveCamera} camera2
 */
export function renderSplitScreen(scene, camera1, camera2) {
  if (!renderer) return;

  const fullW = renderer.domElement.clientWidth;
  const fullH = renderer.domElement.clientHeight;
  const halfW = Math.floor(fullW / 2);
  const divider = VIEWPORT.DIVIDER_WIDTH;

  // Clear entire framebuffer once (divider color = background)
  renderer.setViewport(0, 0, fullW, fullH);
  renderer.setScissor(0, 0, fullW, fullH);
  renderer.setClearColor(COLORS.DIVIDER, 1);
  renderer.clear();

  // Left viewport — Player 1 (camera1)
  renderer.setViewport(0, 0, halfW, fullH);
  renderer.setScissor(0, 0, halfW - divider, fullH);
  renderer.setClearColor(COLORS.SKY, 1);
  renderer.clear();
  renderer.render(scene, camera1);

  // Right viewport — Player 2 (camera2)
  renderer.setViewport(halfW, 0, fullW - halfW, fullH);
  renderer.setScissor(halfW + divider, 0, fullW - halfW - divider, fullH);
  renderer.setClearColor(COLORS.SKY, 1);
  renderer.clear();
  renderer.render(scene, camera2);
}

// ── Resize ─────────────────────────────────────────────────────────────

/**
 * Debounced window resize handler. Waits RESIZE.DEBOUNCE_MS before acting
 * to avoid thrashing during rapid drag-resize.
 */
function onWindowResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(handleResize, RESIZE.DEBOUNCE_MS);
}

function handleResize() {
  if (!renderer) return;

  const w = window.innerWidth;
  const h = window.innerHeight;

  // Guard against minimized/zero-size windows
  if (w < 1 || h < 1) return;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, PERFORMANCE.MAX_PIXEL_RATIO));
  renderer.setSize(w, h);

  // Notify other systems (cameras, UI, etc.)
  emit('resize', { width: w, height: h });
}

// ── Accessors ──────────────────────────────────────────────────────────

/**
 * Get the current renderer instance.
 * @returns {WebGLRenderer | null}
 */
export function getRenderer() {
  return renderer;
}

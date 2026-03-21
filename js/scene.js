/**
 * Scene manager — shared scene and dual cameras for split-screen rendering.
 *
 * Architecture:
 *   - One Scene shared between both viewports (all objects rendered twice)
 *   - Two independent PerspectiveCameras with per-viewport aspect ratios
 *   - Scene owns lights, fog, cameras; other modules add their own meshes
 *   - Camera positioning is handled by camera.js (chase camera)
 */

import {
  Scene,
  PerspectiveCamera,
  Fog,
  DirectionalLight,
  AmbientLight,
} from 'three';

import { COLORS, CAMERA } from './constants.js';

// ── Scene ──────────────────────────────────────────────────────────────

const scene = new Scene();
scene.fog = new Fog(COLORS.FOG, 50, 300);

// ── Lights ─────────────────────────────────────────────────────────────

const dirLight = new DirectionalLight(COLORS.DIRECTIONAL_LIGHT, 1.2);
dirLight.position.set(30, 50, 40);
scene.add(dirLight);

const ambLight = new AmbientLight(COLORS.AMBIENT_LIGHT, 0.5);
scene.add(ambLight);

// ── Cameras ────────────────────────────────────────────────────────────

/**
 * Create a PerspectiveCamera configured for a split-screen half-viewport.
 * @param {number} halfWidth
 * @param {number} fullHeight
 * @returns {PerspectiveCamera}
 */
function createCamera(halfWidth, fullHeight) {
  return new PerspectiveCamera(
    CAMERA.FOV,
    halfWidth / fullHeight,
    CAMERA.NEAR,
    CAMERA.FAR,
  );
}

const halfW = window.innerWidth / 2;
const fullH = window.innerHeight;

const camera1 = createCamera(halfW, fullH);
camera1.position.set(80, 50, 100);
camera1.lookAt(0, 0, 0);

const camera2 = createCamera(halfW, fullH);
camera2.position.set(-80, 40, -90);
camera2.lookAt(0, 0, 0);

/**
 * Update both cameras' aspect ratios after a resize.
 * @param {number} width  — full canvas width
 * @param {number} height — full canvas height
 */
function resizeCameras(width, height) {
  const aspect = (width / 2) / height;
  camera1.aspect = aspect;
  camera1.updateProjectionMatrix();
  camera2.aspect = aspect;
  camera2.updateProjectionMatrix();
}

// ── Exports ────────────────────────────────────────────────────────────

export { scene, camera1, camera2, resizeCameras };

/**
 * Chase camera — third-person camera per player with smooth follow.
 *
 * Each camera sits behind and above its helicopter, following with
 * configurable smoothing. Camera responds to helicopter yaw (always
 * looks from behind). Terrain-aware: camera won't clip through ground.
 *
 * Usage:
 *   import { updateCameras } from './camera.js';
 *   // After physics update:
 *   updateCameras(helicopters, dt);
 */

import { camera1, camera2 } from './scene.js';
import { getHeightAt } from './terrain.js';
import { CHASE_CAM } from './constants.js';
import { clamp } from './utils.js';

// ── Camera references ──────────────────────────────────────────────────

const cameras = [camera1, camera2];

// ── Scratch values (zero allocation) ───────────────────────────────────

let _desiredX = 0;
let _desiredY = 0;
let _desiredZ = 0;
let _lookX = 0;
let _lookY = 0;
let _lookZ = 0;

// ── Camera update ──────────────────────────────────────────────────────

/**
 * Update chase cameras for all players.
 * Called each fixed timestep after physics.
 *
 * @param {object[]} helicopters — array of helicopter state objects
 * @param {number} dt — fixed delta time in seconds
 */
export function updateCameras(helicopters, dt) {
  const smoothFactor = 1 - Math.exp(-CHASE_CAM.FOLLOW_SMOOTHING * dt);

  for (let i = 0; i < helicopters.length; i++) {
    const heli = helicopters[i];
    const cam = cameras[i];
    if (!cam) continue;

    const pos = heli.position;
    const yaw = heli.rotation.yaw;

    // Backward direction from helicopter yaw (behind the helicopter)
    const backX = -Math.sin(yaw);
    const backZ = -Math.cos(yaw);

    // Forward direction (for look-ahead)
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);

    // ── Desired camera position ────────────────────────────────────
    _desiredX = pos.x + backX * CHASE_CAM.FOLLOW_DISTANCE;
    _desiredY = pos.y + CHASE_CAM.FOLLOW_HEIGHT;
    _desiredZ = pos.z + backZ * CHASE_CAM.FOLLOW_DISTANCE;

    // ── Terrain awareness ──────────────────────────────────────────
    const terrainH = getHeightAt(_desiredX, _desiredZ);
    const minCamY = terrainH + CHASE_CAM.MIN_HEIGHT_ABOVE_TERRAIN;
    if (_desiredY < minCamY) {
      _desiredY = minCamY;
    }

    // ── Smooth follow (exponential interpolation) ──────────────────
    cam.position.x += (_desiredX - cam.position.x) * smoothFactor;
    cam.position.y += (_desiredY - cam.position.y) * smoothFactor;
    cam.position.z += (_desiredZ - cam.position.z) * smoothFactor;

    // Also keep camera above terrain at its current position
    const camTerrainH = getHeightAt(cam.position.x, cam.position.z);
    const camMinY = camTerrainH + CHASE_CAM.MIN_HEIGHT_ABOVE_TERRAIN;
    if (cam.position.y < camMinY) {
      cam.position.y = camMinY;
    }

    // ── Look target (slightly ahead of helicopter) ─────────────────
    _lookX = pos.x + fwdX * CHASE_CAM.LOOK_AHEAD;
    _lookY = pos.y;
    _lookZ = pos.z + fwdZ * CHASE_CAM.LOOK_AHEAD;

    cam.lookAt(_lookX, _lookY, _lookZ);
  }
}

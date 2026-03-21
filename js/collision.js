/**
 * Collision detection & response — terrain, buildings, world boundaries,
 * crash destruction, and basic respawn.
 *
 * Detection methods:
 *   - Terrain: sphere vs. heightmap
 *   - Buildings: sphere vs. AABB (intact buildings only)
 *   - Boundaries: soft pushback at map edges
 *
 * Usage:
 *   import { updateCollisions } from './collision.js';
 *   // After physics update each fixed timestep:
 *   updateCollisions(helicopters, dt);
 */

import { getHeightAt } from './terrain.js';
import { getBuildingStates } from './buildings.js';
import { emit } from './events.js';
import { getSpawnPosition } from './helicopter.js';
import { TERRAIN, COLLISION, FLIGHT } from './constants.js';
import { WEAPONS } from './constants.js';
import { clamp } from './utils.js';

// ── World boundaries ───────────────────────────────────────────────────

const HALF_WORLD = TERRAIN.SIZE / 2;
const SOFT_LIMIT = HALF_WORLD - COLLISION.BOUNDARY_SOFT_MARGIN;

// ── Sphere-AABB test ───────────────────────────────────────────────────

/**
 * Test if a sphere intersects an AABB.
 * @param {number} sx - sphere center X
 * @param {number} sy - sphere center Y
 * @param {number} sz - sphere center Z
 * @param {number} sr - sphere radius
 * @param {number} minX - AABB min X
 * @param {number} minY - AABB min Y
 * @param {number} minZ - AABB min Z
 * @param {number} maxX - AABB max X
 * @param {number} maxY - AABB max Y
 * @param {number} maxZ - AABB max Z
 * @returns {boolean}
 */
function sphereAABB(sx, sy, sz, sr, minX, minY, minZ, maxX, maxY, maxZ) {
  // Find closest point on AABB to sphere center
  const cx = clamp(sx, minX, maxX);
  const cy = clamp(sy, minY, maxY);
  const cz = clamp(sz, minZ, maxZ);

  const dx = sx - cx;
  const dy = sy - cy;
  const dz = sz - cz;

  return (dx * dx + dy * dy + dz * dz) < (sr * sr);
}

// ── Crash handling ─────────────────────────────────────────────────────

/**
 * Handle helicopter crash — hide helicopter, start respawn timer.
 * @param {object} heli
 * @param {'terrain'|'building'} cause
 */
function crashHelicopter(heli, cause) {
  if (!heli.alive) return;

  heli.alive = false;
  heli.group.visible = false;
  heli.respawnTimer = COLLISION.RESPAWN_DELAY;
  heli.velocity.set(0, 0, 0);
  heli.angularVelocity.yaw = 0;
  heli.angularVelocity.pitch = 0;
  heli.angularVelocity.roll = 0;

  emit('helicopter-crashed', {
    playerId: heli.id,
    x: heli.position.x,
    y: heli.position.y,
    z: heli.position.z,
    cause,
  });
}

/**
 * Handle respawn logic — countdown and restore helicopter.
 * @param {object} heli
 * @param {number} dt
 */
function updateRespawn(heli, dt) {
  if (heli.alive) {
    // Handle invulnerability blinking
    if (heli.invulnerableTimer > 0) {
      heli.invulnerableTimer -= dt;
      // Blink: toggle visibility at interval
      const blinkPhase = Math.floor(heli.invulnerableTimer / COLLISION.BLINK_INTERVAL);
      heli.group.visible = (blinkPhase % 2) === 0;

      if (heli.invulnerableTimer <= 0) {
        heli.invulnerableTimer = 0;
        heli.group.visible = true;
      }
    }
    return;
  }

  // Dead — count down respawn timer
  heli.respawnTimer -= dt;
  if (heli.respawnTimer <= 0) {
    // Respawn!
    const spawn = getSpawnPosition(heli.id);
    heli.position.set(spawn.x, spawn.y, spawn.z);
    heli.velocity.set(0, 0, 0);
    heli.rotation.yaw = spawn.yaw;
    heli.rotation.pitch = 0;
    heli.rotation.roll = 0;
    heli.angularVelocity.yaw = 0;
    heli.angularVelocity.pitch = 0;
    heli.angularVelocity.roll = 0;
    heli.health = heli.maxHealth;
    heli.alive = true;
    heli.group.visible = true;
    heli.invulnerableTimer = COLLISION.INVULNERABILITY_TIME;

    // Reset weapon state
    heli.mgCooldown = 0;
    heli.rocketAmmo = WEAPONS.ROCKET.MAX_AMMO;
    heli.rocketReloadTimer = 0;
    heli.rocketCooldown = 0;

    // Sync group transform
    heli.group.position.set(spawn.x, spawn.y, spawn.z);
    heli.group.rotation.set(0, spawn.yaw, 0, 'YXZ');
  }
}

// ── Main collision update ──────────────────────────────────────────────

/**
 * Update collision detection and response for all helicopters.
 * Called each fixed timestep after physics.
 *
 * @param {object[]} helicopters
 * @param {number} dt — fixed delta time in seconds
 */
export function updateCollisions(helicopters, dt) {
  const buildingStates = getBuildingStates();

  for (const heli of helicopters) {
    // Handle respawn countdown for dead helicopters
    updateRespawn(heli, dt);

    if (!heli.alive) continue;

    // Skip collision if invulnerable
    if (heli.invulnerableTimer > 0) {
      // Still apply boundaries during invulnerability
      applyBoundaries(heli, dt);
      continue;
    }

    const px = heli.position.x;
    const py = heli.position.y;
    const pz = heli.position.z;
    const radius = heli.classData.collisionRadius;

    // ── Terrain collision ──────────────────────────────────────────
    const terrainH = getHeightAt(px, pz);
    if (py - radius < terrainH) {
      // Check if this is a soft landing or a crash
      const vel = heli.velocity;
      const horizontalSpeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
      const descendSpeed = -vel.y; // positive when falling

      // Safe landing: low horizontal speed AND low descent speed AND not shot down
      const isSoftLanding = horizontalSpeed < FLIGHT.SOFT_LANDING_SPEED_THRESHOLD
                            && descendSpeed < FLIGHT.SOFT_LANDING_MAX_DESCENT * 1.5
                            && heli.health > 0;

      if (isSoftLanding) {
        // Land safely — place on terrain, zero velocity, stay alive
        heli.position.y = terrainH + radius;
        heli.velocity.y = 0;
        // Zero out horizontal velocity too (landed = stopped)
        heli.velocity.x = 0;
        heli.velocity.z = 0;
      } else {
        // Combat crash or high-speed impact — explode as before
        crashHelicopter(heli, 'terrain');
        continue;
      }
    }

    // ── Building collision ─────────────────────────────────────────
    let hitBuilding = false;
    for (const b of buildingStates) {
      if (!b.intact) continue;

      // AABB bounds
      const halfW = b.width / 2;
      const halfD = b.depth / 2;
      const minX = b.x - halfW;
      const maxX = b.x + halfW;
      const minY = b.y;
      const maxY = b.y + b.height;
      const minZ = b.z - halfD;
      const maxZ = b.z + halfD;

      if (sphereAABB(px, py, pz, radius, minX, minY, minZ, maxX, maxY, maxZ)) {
        crashHelicopter(heli, 'building');
        hitBuilding = true;
        break;
      }
    }
    if (hitBuilding) continue;

    // ── World boundaries ───────────────────────────────────────────
    applyBoundaries(heli, dt);
  }
}

/**
 * Apply soft boundary pushback forces.
 * @param {object} heli
 * @param {number} dt
 */
function applyBoundaries(heli, dt) {
  const px = heli.position.x;
  const pz = heli.position.z;

  // X axis boundaries
  if (px > SOFT_LIMIT) {
    const penetration = (px - SOFT_LIMIT) / COLLISION.BOUNDARY_SOFT_MARGIN;
    heli.velocity.x -= penetration * COLLISION.BOUNDARY_PUSHBACK_FORCE * dt;
  } else if (px < -SOFT_LIMIT) {
    const penetration = (-px - SOFT_LIMIT) / COLLISION.BOUNDARY_SOFT_MARGIN;
    heli.velocity.x += penetration * COLLISION.BOUNDARY_PUSHBACK_FORCE * dt;
  }

  // Z axis boundaries
  if (pz > SOFT_LIMIT) {
    const penetration = (pz - SOFT_LIMIT) / COLLISION.BOUNDARY_SOFT_MARGIN;
    heli.velocity.z -= penetration * COLLISION.BOUNDARY_PUSHBACK_FORCE * dt;
  } else if (pz < -SOFT_LIMIT) {
    const penetration = (-pz - SOFT_LIMIT) / COLLISION.BOUNDARY_SOFT_MARGIN;
    heli.velocity.z += penetration * COLLISION.BOUNDARY_PUSHBACK_FORCE * dt;
  }

  // Hard clamp — never escape world entirely
  heli.position.x = clamp(heli.position.x, -HALF_WORLD, HALF_WORLD);
  heli.position.z = clamp(heli.position.z, -HALF_WORLD, HALF_WORLD);
}

/**
 * Weapon & projectile system — MG tracers and rockets with object pooling.
 *
 * Handles firing logic (cooldowns, ammo), projectile spawning, movement,
 * range-based despawn, and terrain despawn. All projectile meshes are
 * pre-allocated and toggled visible/invisible for zero-allocation gameplay.
 *
 * Usage:
 *   import { initWeapons, updateWeapons, updateProjectiles } from './weapons.js';
 *   initWeapons(scene);
 *   // In fixed-timestep update:
 *   updateWeapons(helicopters, dt);
 *   updateProjectiles(dt);
 */

import {
  Mesh,
  BoxGeometry,
  CylinderGeometry,
  MeshBasicMaterial,
  Vector3,
} from 'three';

import { WEAPONS } from './constants.js';
import { getInput } from './input.js';
import { getHeightAt } from './terrain.js';
import { getBuildingStates, destroyBuilding } from './buildings.js';
import { emit } from './events.js';
import { COLLISION } from './constants.js';

// ── Pool sizes ─────────────────────────────────────────────────────────

const MG_POOL_SIZE = 64;
const ROCKET_POOL_SIZE = 16;

// ── Shared geometry & materials (created once) ─────────────────────────

const mgGeo = new BoxGeometry(0.05, 0.05, 0.4);
const mgMat = new MeshBasicMaterial({ color: 0xffaa00 });

const rocketGeo = new CylinderGeometry(0.1, 0.1, 0.6, 6);
rocketGeo.rotateX(Math.PI / 2); // align along Z for lookAt
const rocketMat = new MeshBasicMaterial({ color: 0xffffff });

// ── Projectile arrays ──────────────────────────────────────────────────

/** @type {Array<{active: boolean, type: string, mesh: Mesh, position: Vector3, velocity: Vector3, speed: number, distanceTraveled: number, ownerId: number}>} */
const mgProjectiles = [];
const rocketProjectiles = [];

/** Combined view for iteration */
let allProjectiles = [];

// ── Scratch vectors ────────────────────────────────────────────────────

const _dir = new Vector3();

// ── Initialization ─────────────────────────────────────────────────────

/**
 * Pre-allocate all projectile meshes and add to scene (hidden).
 * @param {import('three').Scene} scene
 */
export function initWeapons(scene) {
  // MG bullets
  for (let i = 0; i < MG_POOL_SIZE; i++) {
    const mesh = new Mesh(mgGeo, mgMat);
    mesh.visible = false;
    scene.add(mesh);

    mgProjectiles.push({
      active: false,
      type: 'mg',
      mesh,
      position: new Vector3(),
      velocity: new Vector3(),
      speed: WEAPONS.MG.SPEED,
      distanceTraveled: 0,
      ownerId: -1,
    });
  }

  // Rockets
  for (let i = 0; i < ROCKET_POOL_SIZE; i++) {
    const mesh = new Mesh(rocketGeo, rocketMat);
    mesh.visible = false;
    scene.add(mesh);

    rocketProjectiles.push({
      active: false,
      type: 'rocket',
      mesh,
      position: new Vector3(),
      velocity: new Vector3(),
      speed: WEAPONS.ROCKET.SPEED,
      distanceTraveled: 0,
      ownerId: -1,
    });
  }

  allProjectiles = [...mgProjectiles, ...rocketProjectiles];
}

// ── Projectile activation/deactivation ─────────────────────────────────

/**
 * Get an inactive projectile from the pool.
 * @param {Array} pool
 * @returns {object|null}
 */
function getFromPool(pool) {
  for (const proj of pool) {
    if (!proj.active) return proj;
  }
  return null; // pool exhausted
}

/**
 * Deactivate a projectile and return it to the pool.
 * @param {object} proj
 */
export function deactivateProjectile(proj) {
  proj.active = false;
  proj.mesh.visible = false;
}

// ── Spawn logic ────────────────────────────────────────────────────────

/**
 * Spawn an MG bullet from a helicopter.
 * @param {object} heli
 */
function spawnMGBullet(heli) {
  const proj = getFromPool(mgProjectiles);
  if (!proj) return;

  proj.active = true;
  proj.ownerId = heli.id;
  proj.distanceTraveled = 0;

  // Forward direction from helicopter yaw
  const yaw = heli.rotation.yaw;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);

  // Spawn slightly ahead of helicopter
  const offset = heli.classData.collisionRadius + 0.5;
  proj.position.set(
    heli.position.x + fwdX * offset,
    heli.position.y,
    heli.position.z + fwdZ * offset,
  );

  // Add spread
  const spreadYaw = (Math.random() - 0.5) * WEAPONS.MG.SPREAD * 2;
  const spreadPitch = (Math.random() - 0.5) * WEAPONS.MG.SPREAD * 2;
  const dirYaw = yaw + spreadYaw;

  proj.velocity.set(
    Math.sin(dirYaw) * WEAPONS.MG.SPEED * Math.cos(spreadPitch),
    Math.sin(spreadPitch) * WEAPONS.MG.SPEED,
    Math.cos(dirYaw) * WEAPONS.MG.SPEED * Math.cos(spreadPitch),
  );

  proj.mesh.visible = true;
  proj.mesh.position.copy(proj.position);

  emit('projectile-fired', { playerId: heli.id, type: 'mg' });
}

/**
 * Spawn a rocket from a helicopter.
 * @param {object} heli
 */
function spawnRocket(heli) {
  const proj = getFromPool(rocketProjectiles);
  if (!proj) return;

  proj.active = true;
  proj.ownerId = heli.id;
  proj.distanceTraveled = 0;

  // Forward direction from helicopter yaw
  const yaw = heli.rotation.yaw;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);

  // Spawn slightly ahead
  const offset = heli.classData.collisionRadius + 0.5;
  proj.position.set(
    heli.position.x + fwdX * offset,
    heli.position.y,
    heli.position.z + fwdZ * offset,
  );

  // Straight ahead, no spread
  proj.velocity.set(
    fwdX * WEAPONS.ROCKET.SPEED,
    0,
    fwdZ * WEAPONS.ROCKET.SPEED,
  );

  proj.mesh.visible = true;
  proj.mesh.position.copy(proj.position);

  emit('projectile-fired', { playerId: heli.id, type: 'rocket' });
}

// ── Weapon update (firing logic) ───────────────────────────────────────

/**
 * Process weapon input and firing for all helicopters.
 * @param {object[]} helicopters
 * @param {number} dt — fixed timestep
 */
export function updateWeapons(helicopters, dt) {
  for (const heli of helicopters) {
    if (!heli.alive) continue;
    const input = getInput(heli.id);

    // ── MG cooldown & fire ─────────────────────────────────────────
    heli.mgCooldown = Math.max(0, heli.mgCooldown - dt);
    if (input.fireMG && heli.mgCooldown <= 0) {
      spawnMGBullet(heli);
      heli.mgCooldown = WEAPONS.MG.COOLDOWN;
    }

    // ── Rocket reload ──────────────────────────────────────────────
    if (heli.rocketAmmo < WEAPONS.ROCKET.MAX_AMMO) {
      heli.rocketReloadTimer += dt;
      if (heli.rocketReloadTimer >= WEAPONS.ROCKET.RELOAD_TIME) {
        heli.rocketAmmo++;
        heli.rocketReloadTimer = 0;
      }
    }

    // ── Rocket cooldown & fire ─────────────────────────────────────
    heli.rocketCooldown = Math.max(0, heli.rocketCooldown - dt);
    if (input.fireRocket && heli.rocketAmmo > 0 && heli.rocketCooldown <= 0) {
      spawnRocket(heli);
      heli.rocketAmmo--;
      heli.rocketCooldown = 1 / WEAPONS.ROCKET.FIRE_RATE;
    }
  }
}

// ── Projectile update (movement & despawn) ─────────────────────────────

/**
 * Move all active projectiles and despawn at range/terrain.
 * @param {number} dt — fixed timestep
 */
export function updateProjectiles(dt) {
  for (const proj of allProjectiles) {
    if (!proj.active) continue;

    // Move
    proj.position.x += proj.velocity.x * dt;
    proj.position.y += proj.velocity.y * dt;
    proj.position.z += proj.velocity.z * dt;

    // Track distance
    proj.distanceTraveled += proj.speed * dt;

    // Despawn at range
    const maxRange = proj.type === 'mg' ? WEAPONS.MG.RANGE : WEAPONS.ROCKET.RANGE;
    if (proj.distanceTraveled >= maxRange) {
      deactivateProjectile(proj);
      continue;
    }

    // Despawn at terrain
    const terrainH = getHeightAt(proj.position.x, proj.position.z);
    if (proj.position.y <= terrainH) {
      deactivateProjectile(proj);
      continue;
    }

    // Sync mesh position
    proj.mesh.position.copy(proj.position);

    // Orient along velocity
    _dir.set(
      proj.position.x + proj.velocity.x,
      proj.position.y + proj.velocity.y,
      proj.position.z + proj.velocity.z,
    );
    proj.mesh.lookAt(_dir);
  }
}

// ── Hit detection ──────────────────────────────────────────────────────

/**
 * Check all active projectiles against helicopters and buildings.
 * Called after updateProjectiles in the game loop.
 * @param {object[]} helicopters
 */
export function checkProjectileHits(helicopters) {
  const buildingStates = getBuildingStates();

  for (const proj of allProjectiles) {
    if (!proj.active) continue;

    // ── Projectile vs Helicopters ────────────────────────────────────
    for (const heli of helicopters) {
      if (!heli.alive) continue;
      if (heli.id === proj.ownerId) continue;           // no friendly fire
      if (heli.invulnerableTimer > 0) continue;          // invulnerable

      // Sphere test: projectile point vs helicopter collision sphere
      const dx = proj.position.x - heli.position.x;
      const dy = proj.position.y - heli.position.y;
      const dz = proj.position.z - heli.position.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const radius = heli.classData.collisionRadius;

      if (distSq < radius * radius) {
        emit('projectile-hit', { playerId: proj.ownerId, type: proj.type });
        applyDamage(heli, proj);
        deactivateProjectile(proj);
        break; // projectile consumed
      }
    }

    if (!proj.active) continue; // consumed by helicopter hit

    // ── Projectile vs Buildings (rockets only) ───────────────────────
    if (proj.type !== 'rocket') continue;

    for (const b of buildingStates) {
      if (!b.intact) continue;

      // Point-in-AABB test
      const halfW = b.width / 2;
      const halfD = b.depth / 2;
      if (
        proj.position.x >= b.x - halfW && proj.position.x <= b.x + halfW &&
        proj.position.y >= b.y && proj.position.y <= b.y + b.height &&
        proj.position.z >= b.z - halfD && proj.position.z <= b.z + halfD
      ) {
        emit('projectile-hit', { playerId: proj.ownerId, type: proj.type });
        emit('building-kill', { buildingId: b.id, attackerId: proj.ownerId, x: b.x, z: b.z });
        destroyBuilding(b.id);
        deactivateProjectile(proj);
        break;
      }
    }
  }
}

// ── Damage application ─────────────────────────────────────────────────

/**
 * Apply projectile damage to a helicopter.
 * @param {object} heli
 * @param {object} proj
 */
function applyDamage(heli, proj) {
  const damage = proj.type === 'mg' ? WEAPONS.MG.DAMAGE : WEAPONS.ROCKET.DAMAGE;
  heli.health -= damage;

  emit('helicopter-hit', {
    playerId: heli.id,
    attackerId: proj.ownerId,
    damage,
    health: heli.health,
    maxHealth: heli.maxHealth,
    weaponType: proj.type,
  });

  if (heli.health <= 0) {
    heli.health = 0;
    destroyHelicopterCombat(heli, proj.ownerId);
  }
}

/**
 * Destroy a helicopter via combat kill. Different from crash — emits
 * attacker info and uses COMBAT respawn constants (same values as COLLISION).
 * @param {object} heli
 * @param {number} killerId
 */
function destroyHelicopterCombat(heli, killerId) {
  heli.alive = false;
  heli.group.visible = false;
  heli.respawnTimer = COLLISION.RESPAWN_DELAY;
  heli.velocity.set(0, 0, 0);
  heli.angularVelocity.yaw = 0;
  heli.angularVelocity.pitch = 0;
  heli.angularVelocity.roll = 0;

  emit('helicopter-destroyed', {
    playerId: heli.id,
    killerId,
    x: heli.position.x,
    y: heli.position.y,
    z: heli.position.z,
    cause: 'combat',
  });
}

// ── Query API ──────────────────────────────────────────────────────────

// ── Reset API ──────────────────────────────────────────────────────────

/**
 * Deactivate all active projectiles. Used for match restart.
 */
export function resetProjectiles() {
  for (const proj of allProjectiles) {
    if (proj.active) deactivateProjectile(proj);
  }
}

// ── Query API ──────────────────────────────────────────────────────────

/**
 * Get all projectile arrays for hit detection.
 * @returns {Array}
 */
export function getAllProjectiles() {
  return allProjectiles;
}

/**
 * Get count of active projectiles.
 * @returns {number}
 */
export function getActiveProjectileCount() {
  let count = 0;
  for (const proj of allProjectiles) {
    if (proj.active) count++;
  }
  return count;
}

/**
 * Get pool statistics.
 * @returns {{ mgActive: number, mgTotal: number, rocketActive: number, rocketTotal: number }}
 */
export function getPoolStats() {
  let mgActive = 0;
  let rocketActive = 0;
  for (const p of mgProjectiles) { if (p.active) mgActive++; }
  for (const p of rocketProjectiles) { if (p.active) rocketActive++; }
  return {
    mgActive,
    mgTotal: MG_POOL_SIZE,
    rocketActive,
    rocketTotal: ROCKET_POOL_SIZE,
  };
}

/**
 * Visual effects — explosion particles, smoke trails, damage screen flash.
 *
 * All particle meshes are pre-allocated and pooled for zero-allocation
 * per-frame operation. Effects auto-expire and return to their pools.
 *
 * Usage:
 *   import { initEffects, updateEffects, updateSmokeTrails, spawnExplosion, triggerDamageFlash } from './effects.js';
 *   initEffects(scene);
 *   // In render loop:
 *   updateEffects(dt);
 *   updateSmokeTrails(helicopters, dt);
 */

import {
  Mesh,
  SphereGeometry,
  MeshBasicMaterial,
  Vector3,
} from 'three';

import { COMBAT } from './constants.js';

// ── Pool sizes ─────────────────────────────────────────────────────────

const EXPLOSION_POOL_SIZE = 48;   // 4 explosions x 12 particles
const SMOKE_POOL_SIZE = 40;       // 2 helis x 20 particles/sec x ~1s lifetime
const FLASH_POOL_SIZE = 4;        // explosion center flashes

// ── Shared geometry ────────────────────────────────────────────────────

const explosionGeo = new SphereGeometry(0.5, 4, 3);
const smokeGeo = new SphereGeometry(0.5, 3, 2);
const flashGeo = new SphereGeometry(1.0, 4, 3);

// ── Explosion materials (pre-built for color variety) ──────────────────

const explosionColors = [0xff6600, 0xff2200, 0xffaa00, 0xff4400];
const explosionMats = explosionColors.map(
  c => new MeshBasicMaterial({ color: c }),
);

const smokeMat = new MeshBasicMaterial({
  color: 0x333333,
  transparent: true,
  opacity: 0.6,
});

const flashMat = new MeshBasicMaterial({ color: 0xffffcc });

// ── Particle arrays ────────────────────────────────────────────────────

/** @type {Array<{active: boolean, mesh: Mesh, position: Vector3, velocity: Vector3, lifetime: number, age: number, initialScale: number}>} */
const explosionParticles = [];
const smokeParticles = [];
const flashParticles = [];

// ── Damage flash DOM refs ──────────────────────────────────────────────

let flashP1 = null;
let flashP2 = null;

// ── Initialization ─────────────────────────────────────────────────────

/**
 * Pre-allocate all effect meshes and add to scene (hidden).
 * @param {import('three').Scene} scene
 */
export function initEffects(scene) {
  // Explosion particles
  for (let i = 0; i < EXPLOSION_POOL_SIZE; i++) {
    const mat = explosionMats[i % explosionMats.length];
    const mesh = new Mesh(explosionGeo, mat);
    mesh.visible = false;
    scene.add(mesh);

    explosionParticles.push({
      active: false,
      mesh,
      position: new Vector3(),
      velocity: new Vector3(),
      lifetime: 0,
      age: 0,
      initialScale: 0,
    });
  }

  // Smoke particles
  for (let i = 0; i < SMOKE_POOL_SIZE; i++) {
    const mesh = new Mesh(smokeGeo, smokeMat.clone());
    mesh.visible = false;
    scene.add(mesh);

    smokeParticles.push({
      active: false,
      mesh,
      position: new Vector3(),
      velocity: new Vector3(),
      lifetime: 0,
      age: 0,
      initialScale: 0,
    });
  }

  // Flash meshes
  for (let i = 0; i < FLASH_POOL_SIZE; i++) {
    const mesh = new Mesh(flashGeo, flashMat);
    mesh.visible = false;
    scene.add(mesh);

    flashParticles.push({
      active: false,
      mesh,
      position: new Vector3(),
      velocity: new Vector3(0, 0, 0),
      lifetime: 0,
      age: 0,
      initialScale: 0,
    });
  }

  // Damage flash DOM references
  flashP1 = document.getElementById('damage-flash-p1');
  flashP2 = document.getElementById('damage-flash-p2');
}

// ── Pool helpers ───────────────────────────────────────────────────────

function getFromPool(pool) {
  for (const p of pool) {
    if (!p.active) return p;
  }
  return null;
}

// ── Explosion ──────────────────────────────────────────────────────────

/**
 * Spawn an explosion effect at world position.
 * @param {number} x
 * @param {number} y
 * @param {number} z
 */
export function spawnExplosion(x, y, z) {
  const count = 8 + Math.floor(Math.random() * 5); // 8-12 particles

  for (let i = 0; i < count; i++) {
    const p = getFromPool(explosionParticles);
    if (!p) break;

    p.active = true;
    p.mesh.visible = true;
    p.position.set(x, y, z);

    // Random outward velocity (sphere distribution)
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const speed = 10 + Math.random() * 20;
    p.velocity.set(
      Math.sin(phi) * Math.cos(theta) * speed,
      Math.sin(phi) * Math.sin(theta) * speed * 0.5 + 5, // bias upward
      Math.cos(phi) * speed,
    );

    p.lifetime = 0.5 + Math.random() * 0.3;
    p.age = 0;
    p.initialScale = 0.3 + Math.random() * 0.4;
  }

  // Spawn center flash
  const flash = getFromPool(flashParticles);
  if (flash) {
    flash.active = true;
    flash.mesh.visible = true;
    flash.position.set(x, y, z);
    flash.lifetime = 0.1;
    flash.age = 0;
    flash.initialScale = 2.0 + Math.random();
    flash.mesh.position.set(x, y, z);
    flash.mesh.scale.setScalar(flash.initialScale);
  }
}

// ── Smoke trail ────────────────────────────────────────────────────────

/**
 * Emit smoke particles from low-HP helicopters.
 * @param {object[]} helicopters
 * @param {number} dt
 */
export function updateSmokeTrails(helicopters, dt) {
  for (const heli of helicopters) {
    if (!heli.alive) continue;
    if (heli.health > heli.maxHealth * COMBAT.SMOKE_THRESHOLD) continue;

    // Emit smoke at ~20 particles/sec
    heli._smokeTimer = (heli._smokeTimer || 0) + dt;
    if (heli._smokeTimer >= 0.05) {
      heli._smokeTimer = 0;

      const smoke = getFromPool(smokeParticles);
      if (!smoke) continue;

      smoke.active = true;
      smoke.mesh.visible = true;

      // Spawn behind and slightly below helicopter
      const offset = 2;
      smoke.position.set(
        heli.position.x - Math.sin(heli.rotation.yaw) * offset,
        heli.position.y - 0.5,
        heli.position.z - Math.cos(heli.rotation.yaw) * offset,
      );
      smoke.velocity.set(
        (Math.random() - 0.5) * 2,
        1 + Math.random() * 2, // drift upward
        (Math.random() - 0.5) * 2,
      );
      smoke.lifetime = 0.8 + Math.random() * 0.4;
      smoke.age = 0;
      smoke.initialScale = 0.4 + Math.random() * 0.3;
    }
  }
}

// ── Damage flash (CSS overlay) ─────────────────────────────────────────

/**
 * Trigger red screen flash on a player's viewport.
 * @param {number} playerId — 0 or 1
 */
export function triggerDamageFlash(playerId) {
  const el = playerId === 0 ? flashP1 : flashP2;
  if (!el) return;
  el.classList.add('active');
  setTimeout(() => el.classList.remove('active'), COMBAT.DAMAGE_FLASH_DURATION * 1000);
}

// ── Particle update loop ───────────────────────────────────────────────

/**
 * Update all active effect particles.
 * @param {number} dt — frame delta (variable from render loop)
 */
export function updateEffects(dt) {
  // Explosion particles
  for (const p of explosionParticles) {
    if (!p.active) continue;
    p.age += dt;
    if (p.age >= p.lifetime) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    // Move
    p.position.x += p.velocity.x * dt;
    p.position.y += p.velocity.y * dt;
    p.position.z += p.velocity.z * dt;
    // Gravity
    p.velocity.y -= 15 * dt;
    // Scale down over lifetime
    const t = p.age / p.lifetime;
    const scale = p.initialScale * (1 - t);
    p.mesh.position.copy(p.position);
    p.mesh.scale.setScalar(Math.max(scale, 0.01));
  }

  // Smoke particles
  for (const p of smokeParticles) {
    if (!p.active) continue;
    p.age += dt;
    if (p.age >= p.lifetime) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    // Move (drift upward)
    p.position.x += p.velocity.x * dt;
    p.position.y += p.velocity.y * dt;
    p.position.z += p.velocity.z * dt;
    // Expand and fade
    const t = p.age / p.lifetime;
    const scale = p.initialScale * (1 + t * 0.5); // grows slightly
    p.mesh.position.copy(p.position);
    p.mesh.scale.setScalar(scale);
    // Fade opacity
    p.mesh.material.opacity = 0.6 * (1 - t);
  }

  // Flash particles
  for (const p of flashParticles) {
    if (!p.active) continue;
    p.age += dt;
    if (p.age >= p.lifetime) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    // Scale up slightly then disappear
    const t = p.age / p.lifetime;
    const scale = p.initialScale * (1 + t * 0.5);
    p.mesh.scale.setScalar(scale);
  }
}

// ── Reset API ──────────────────────────────────────────────────────────

/**
 * Deactivate all active effects. Used for match restart.
 */
export function resetEffects() {
  for (const p of explosionParticles) {
    if (p.active) { p.active = false; p.mesh.visible = false; }
  }
  for (const p of smokeParticles) {
    if (p.active) { p.active = false; p.mesh.visible = false; }
  }
  for (const p of flashParticles) {
    if (p.active) { p.active = false; p.mesh.visible = false; }
  }
}

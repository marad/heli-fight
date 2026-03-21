/**
 * Helicopter creation, state management, and rotor animation.
 *
 * Three helicopter classes (Scout, Fighter, Gunship) with procedurally
 * generated low-poly geometry. Each helicopter is a Three.js Group
 * containing fuselage, tail boom, cockpit, skids, main rotor, and tail rotor.
 *
 * Usage:
 *   import { createHelicopter, HELI_CLASSES, updateRotors } from './helicopter.js';
 *   const heli = createHelicopter(0, 1); // Player 0, Fighter class
 *   scene.add(heli.group);
 *   // In update loop:
 *   updateRotors(helicopters, dt);
 */

import {
  Group,
  Mesh,
  BoxGeometry,
  SphereGeometry,
  CylinderGeometry,
  MeshLambertMaterial,
  Vector3,
} from 'three';

import { COLORS } from './constants.js';
import { WEAPONS, COMBAT } from './constants.js';
import { getHeightAt } from './terrain.js';

// ── Helicopter class definitions ───────────────────────────────────────

export const HELI_CLASSES = Object.freeze([
  Object.freeze({
    name: 'Scout',
    maxSpeed: 60,
    thrustForce: 35,
    yawSpeed: 2.5,
    tiltSpeed: 1.8,
    drag: 0.92,
    angularDrag: 0.88,
    mass: 1.0,
    collisionRadius: 2.0,
    // Geometry dimensions
    fuselage: { w: 1.5, h: 1.0, d: 3.0 },
    tailLength: 3.0,
    rotorRadius: 2.5,
  }),
  Object.freeze({
    name: 'Fighter',
    maxSpeed: 45,
    thrustForce: 30,
    yawSpeed: 2.0,
    tiltSpeed: 1.5,
    drag: 0.94,
    angularDrag: 0.90,
    mass: 1.5,
    collisionRadius: 2.8,
    fuselage: { w: 2.0, h: 1.2, d: 4.0 },
    tailLength: 4.0,
    rotorRadius: 3.5,
  }),
  Object.freeze({
    name: 'Gunship',
    maxSpeed: 30,
    thrustForce: 40,
    yawSpeed: 1.2,
    tiltSpeed: 1.0,
    drag: 0.96,
    angularDrag: 0.93,
    mass: 2.5,
    collisionRadius: 3.5,
    fuselage: { w: 2.5, h: 1.5, d: 5.0 },
    tailLength: 5.0,
    rotorRadius: 4.5,
  }),
]);

// ── Colors ─────────────────────────────────────────────────────────────

const BASE_COLOR = 0x4a5a4a;         // dark olive fuselage
const COCKPIT_COLOR = 0x2a3a2a;      // darker cockpit tint
const ROTOR_COLOR = 0x333333;         // dark gray rotors
const SKID_COLOR = 0x555555;          // medium gray skids
const TAIL_COLOR = 0x3d4d3d;          // slightly different from fuselage

const PLAYER_COLORS = [COLORS.PLAYER_1, COLORS.PLAYER_2];

// ── Spawn positions ────────────────────────────────────────────────────

const SPAWN_POSITIONS = [
  { x: -100, z: -100, yawToCenter: Math.atan2(100, 100) },
  { x: 100, z: 100, yawToCenter: Math.atan2(-100, -100) },
];

// ── Geometry builders ──────────────────────────────────────────────────

/**
 * Build the procedural helicopter Group for a given class.
 * @param {number} classIndex
 * @param {number} playerColor — hex color for accent
 * @returns {{ group: Group, mainRotor: Mesh, tailRotor: Mesh }}
 */
function buildHelicopterMesh(classIndex, playerColor) {
  const cls = HELI_CLASSES[classIndex];
  const group = new Group();

  const matBase = new MeshLambertMaterial({ color: BASE_COLOR, flatShading: true });
  const matCockpit = new MeshLambertMaterial({ color: COCKPIT_COLOR, flatShading: true });
  const matRotor = new MeshLambertMaterial({ color: ROTOR_COLOR, flatShading: true });
  const matSkid = new MeshLambertMaterial({ color: SKID_COLOR, flatShading: true });
  const matTail = new MeshLambertMaterial({ color: TAIL_COLOR, flatShading: true });
  const matAccent = new MeshLambertMaterial({ color: playerColor, flatShading: true });

  const { w, h, d } = cls.fuselage;

  // ── Fuselage (main body) ─────────────────────────────────────────
  const fuselageGeo = new BoxGeometry(w, h, d);
  const fuselage = new Mesh(fuselageGeo, matBase);
  fuselage.position.set(0, 0, 0);
  group.add(fuselage);

  // ── Cockpit (front bubble) ───────────────────────────────────────
  const cockpitSize = h * 0.6;
  const cockpitGeo = new SphereGeometry(cockpitSize, 6, 4);
  const cockpit = new Mesh(cockpitGeo, matCockpit);
  cockpit.position.set(0, h * 0.1, d * 0.4);
  group.add(cockpit);

  // ── Tail boom ────────────────────────────────────────────────────
  const tailW = w * 0.25;
  const tailH = h * 0.35;
  const tailGeo = new BoxGeometry(tailW, tailH, cls.tailLength);
  const tail = new Mesh(tailGeo, matTail);
  tail.position.set(0, h * 0.1, -d * 0.5 - cls.tailLength * 0.5);
  group.add(tail);

  // ── Tail fin (vertical stabilizer) ──────────────────────────────
  const finGeo = new BoxGeometry(tailW * 0.3, tailH * 2.5, tailW * 1.5);
  const fin = new Mesh(finGeo, matAccent);
  fin.position.set(0, tailH * 1.2, -d * 0.5 - cls.tailLength * 0.9);
  group.add(fin);

  // ── Skids (landing gear) ─────────────────────────────────────────
  const skidLen = d * 0.9;
  const skidRadius = 0.08;
  const skidGeo = new CylinderGeometry(skidRadius, skidRadius, skidLen, 4);
  skidGeo.rotateX(Math.PI / 2);  // align along Z

  const skidSpacing = w * 0.5;
  const skidY = -h * 0.6;

  const skidL = new Mesh(skidGeo, matSkid);
  skidL.position.set(-skidSpacing, skidY, 0);
  group.add(skidL);

  const skidR = new Mesh(skidGeo, matSkid);
  skidR.position.set(skidSpacing, skidY, 0);
  group.add(skidR);

  // Skid struts (vertical connections)
  const strutGeo = new CylinderGeometry(0.06, 0.06, h * 0.5, 4);
  for (const sx of [-skidSpacing, skidSpacing]) {
    for (const sz of [-d * 0.25, d * 0.25]) {
      const strut = new Mesh(strutGeo, matSkid);
      strut.position.set(sx, -h * 0.35, sz);
      group.add(strut);
    }
  }

  // ── Main rotor (2-blade) ─────────────────────────────────────────
  const rotorR = cls.rotorRadius;
  const bladeGeo = new BoxGeometry(rotorR * 2, 0.05, 0.25);
  const mainRotor = new Mesh(bladeGeo, matRotor);
  mainRotor.position.set(0, h * 0.6, 0);
  group.add(mainRotor);

  // Rotor hub
  const hubGeo = new CylinderGeometry(0.15, 0.15, h * 0.3, 6);
  const hub = new Mesh(hubGeo, matSkid);
  hub.position.set(0, h * 0.45, 0);
  group.add(hub);

  // ── Tail rotor (small 2-blade) ──────────────────────────────────
  const tailRotorR = rotorR * 0.3;
  const tailBladeGeo = new BoxGeometry(0.05, tailRotorR * 2, 0.15);
  const tailRotor = new Mesh(tailBladeGeo, matRotor);
  tailRotor.position.set(tailW * 0.6, h * 0.2, -d * 0.5 - cls.tailLength * 0.95);
  group.add(tailRotor);

  // ── Class-specific accent details ────────────────────────────────
  if (classIndex === 0) {
    // Scout: stripe on tail
    const stripeGeo = new BoxGeometry(tailW + 0.05, tailH * 0.4, cls.tailLength * 0.15);
    const stripe = new Mesh(stripeGeo, matAccent);
    stripe.position.set(0, h * 0.1, -d * 0.5 - cls.tailLength * 0.5);
    group.add(stripe);
  } else if (classIndex === 1) {
    // Fighter: wing stubs
    const wingGeo = new BoxGeometry(w * 1.2, 0.12, d * 0.25);
    const wingL = new Mesh(wingGeo, matAccent);
    wingL.position.set(-w * 0.5, -h * 0.15, -d * 0.1);
    group.add(wingL);
    const wingR = new Mesh(wingGeo, matAccent);
    wingR.position.set(w * 0.5, -h * 0.15, -d * 0.1);
    group.add(wingR);
  } else {
    // Gunship: side pods
    const podGeo = new BoxGeometry(w * 0.4, h * 0.5, d * 0.5);
    const podL = new Mesh(podGeo, matAccent);
    podL.position.set(-w * 0.65, -h * 0.2, 0);
    group.add(podL);
    const podR = new Mesh(podGeo, matAccent);
    podR.position.set(w * 0.65, -h * 0.2, 0);
    group.add(podR);
  }

  return { group, mainRotor, tailRotor };
}

// ── Helicopter state creation ──────────────────────────────────────────

/**
 * Create a helicopter with full state.
 * @param {number} playerId — 0 or 1
 * @param {number} classIndex — 0 (Scout), 1 (Fighter), 2 (Gunship)
 * @returns {object} helicopter state object
 */
export function createHelicopter(playerId, classIndex) {
  const spawn = SPAWN_POSITIONS[playerId];
  const spawnY = getHeightAt(spawn.x, spawn.z) + 30;

  const { group, mainRotor, tailRotor } = buildHelicopterMesh(classIndex, PLAYER_COLORS[playerId]);

  group.position.set(spawn.x, spawnY, spawn.z);
  group.rotation.order = 'YXZ';
  group.rotation.set(0, spawn.yawToCenter, 0);

  const cls = HELI_CLASSES[classIndex];
  const classHealthKey = cls.name.toUpperCase();
  const maxHealth = COMBAT.HEALTH[classHealthKey] || 100;

  return {
    id: playerId,
    classIndex,
    classData: cls,
    group,
    mainRotor,
    tailRotor,
    position: new Vector3(spawn.x, spawnY, spawn.z),
    velocity: new Vector3(0, 0, 0),
    rotation: { yaw: spawn.yawToCenter, pitch: 0, roll: 0 },
    angularVelocity: { yaw: 0, pitch: 0, roll: 0 },
    alive: true,
    health: maxHealth,
    maxHealth,
    // Respawn state
    respawnTimer: 0,
    invulnerableTimer: 0,
    // Weapon state
    mgCooldown: 0,
    rocketAmmo: WEAPONS.ROCKET.MAX_AMMO,
    rocketReloadTimer: 0,
    rocketCooldown: 0,
  };
}

// ── Rotor animation ────────────────────────────────────────────────────

const BASE_ROTOR_SPEED = 15;    // rad/sec idle
const MAX_ROTOR_SPEED = 25;     // rad/sec at full thrust

/**
 * Update rotor animations for all helicopters.
 * Called from the render loop (variable dt) for visual smoothness.
 * @param {object[]} helicopters
 * @param {number} dt — frame delta in seconds
 */
export function updateRotors(helicopters, dt) {
  for (const heli of helicopters) {
    if (!heli.alive) continue;

    // Scale rotor speed based on vertical velocity (more thrust = faster rotors)
    const thrustFactor = Math.min(Math.abs(heli.velocity.y) / 10, 1);
    const rotorSpeed = BASE_ROTOR_SPEED + (MAX_ROTOR_SPEED - BASE_ROTOR_SPEED) * thrustFactor;

    // Main rotor — spin around Y axis
    heli.mainRotor.rotation.y += rotorSpeed * dt;

    // Tail rotor — spin around Z axis (perpendicular to tail)
    heli.tailRotor.rotation.x += rotorSpeed * 1.3 * dt;
  }
}

/**
 * Get the spawn position for a player.
 * @param {number} playerId
 * @returns {{ x: number, z: number, yaw: number, y: number }}
 */
export function getSpawnPosition(playerId) {
  const spawn = SPAWN_POSITIONS[playerId];
  return {
    x: spawn.x,
    z: spawn.z,
    yaw: spawn.yawToCenter,
    y: getHeightAt(spawn.x, spawn.z) + 30,
  };
}

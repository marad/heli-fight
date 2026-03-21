/**
 * Flight physics — sim-lite helicopter physics with auto-hover, thrust,
 * direct movement, yaw, gravity, and inertia. Reads player input and updates
 * helicopter state each fixed timestep.
 *
 * Physics model:
 *   - Gravity pulls down, hover thrust cancels it (auto-hover equilibrium)
 *   - No input = helicopter floats in place
 *   - Thrust-up adds lift above hover, thrust-down adds descent below hover
 *   - Yaw rotates helicopter heading
 *   - Direct movement: forward/back/strafe apply forces along heading (GTA 5 style)
 *   - Visual tilt is velocity-driven (cosmetic feedback of actual movement)
 *   - Global drag constants damp velocity (inertia feel)
 *   - Soft-landing descent clamp near terrain
 *   - Speed and altitude caps
 *
 * Usage:
 *   import { updatePhysics } from './physics.js';
 *   // In fixed-timestep update:
 *   updatePhysics(helicopters, dt);
 */

import { getInput } from './input.js';
import { FLIGHT } from './constants.js';
import { clamp, lerp } from './utils.js';
import { getHeightAt } from './terrain.js';

// ── Scratch values (avoid allocation) ──────────────────────────────────

let _forwardX = 0;
let _forwardZ = 0;
let _rightX = 0;
let _rightZ = 0;

// ── Physics update ─────────────────────────────────────────────────────

/**
 * Update flight physics for all helicopters.
 * Called once per fixed timestep (dt = 1/60s).
 *
 * @param {object[]} helicopters — array of helicopter state objects
 * @param {number} dt — fixed delta time in seconds
 */
export function updatePhysics(helicopters, dt) {
  for (const heli of helicopters) {
    if (!heli.alive) continue;

    const input = getInput(heli.id);
    const cls = heli.classData;
    const rot = heli.rotation;
    const vel = heli.velocity;
    const angVel = heli.angularVelocity;

    // ── Altitude-based control degradation ─────────────────────────
    let controlFactor = 1.0;
    if (heli.position.y > FLIGHT.ALTITUDE_SLUGGISH_START) {
      const range = FLIGHT.MAX_ALTITUDE - FLIGHT.ALTITUDE_SLUGGISH_START;
      controlFactor = 1.0 - clamp(
        (heli.position.y - FLIGHT.ALTITUDE_SLUGGISH_START) / range,
        0, 1,
      ) * 0.7;  // At ceiling: 30% effectiveness
    }

    // ── Gravity + Auto-hover ───────────────────────────────────────
    // Both scaled by mass — they cancel for ALL helicopter classes
    vel.y -= FLIGHT.GRAVITY * cls.mass * dt;
    vel.y += FLIGHT.HOVER_THRUST * cls.mass * dt;

    // ── Thrust (collective) — additional force on top of hover ─────
    // NOT mass-scaled: lighter helis more responsive, heavier more sluggish
    if (input.thrustUp) {
      vel.y += FLIGHT.THRUST_UP_FORCE * controlFactor * dt;
    }
    if (input.thrustDown) {
      vel.y -= FLIGHT.THRUST_DOWN_FORCE * controlFactor * dt;
    }

    // ── Yaw ────────────────────────────────────────────────────────
    if (input.yawLeft) {
      angVel.yaw += cls.yawSpeed * controlFactor * dt;
    }
    if (input.yawRight) {
      angVel.yaw -= cls.yawSpeed * controlFactor * dt;
    }

    // ── Apply angular drag (yaw only — pitch/roll now set directly) ─
    angVel.yaw *= FLIGHT.ANGULAR_DRAG;

    // ── Integrate yaw angular velocity → rotation ──────────────────
    rot.yaw += angVel.yaw * dt;

    // ── Direct movement (replaces tilt-based movement) ─────────────
    // moveForward/moveBack → force along helicopter's forward axis
    // moveLeft/moveRight → force along helicopter's right axis
    // Per D-14: backward speed ~50% of forward, strafe ~70-80% of forward
    const moveForwardInput = (input.moveForward ? 1 : 0) - (input.moveBack ? 0.5 : 0);
    const moveStrafeInput = (input.moveLeft ? 1 : 0) - (input.moveRight ? 1 : 0);

    // Compute direction vectors from yaw
    _forwardX = Math.sin(rot.yaw);
    _forwardZ = Math.cos(rot.yaw);
    _rightX = Math.cos(rot.yaw);
    _rightZ = -Math.sin(rot.yaw);

    // Apply direct movement forces
    const forwardForce = moveForwardInput * FLIGHT.FORWARD_FORCE * controlFactor;
    vel.x += _forwardX * forwardForce * dt;
    vel.z += _forwardZ * forwardForce * dt;

    const lateralForce = moveStrafeInput * FLIGHT.LATERAL_FORCE * controlFactor;
    vel.x += _rightX * lateralForce * dt;
    vel.z += _rightZ * lateralForce * dt;

    // ── Visual tilt (cosmetic — velocity-driven per D-15/D-16) ─────
    // Tilt is derived from current velocity, not input. This means:
    // - Tilt persists during coasting (heavy momentum from D-11)
    // - Tilt magnitude reflects actual speed, not just key presses
    // - Direction changes cause smooth tilt transitions via lerp
    const localForwardVel = vel.x * _forwardX + vel.z * _forwardZ;
    const localRightVel = vel.x * _rightX + vel.z * _rightZ;

    const targetPitch = clamp(localForwardVel / cls.maxSpeed, -1, 1) * FLIGHT.MAX_PITCH * 0.8;
    const targetRoll = clamp(-localRightVel / cls.maxSpeed, -1, 1) * FLIGHT.MAX_ROLL * 0.8;

    rot.pitch = lerp(rot.pitch, targetPitch, FLIGHT.TILT_RETURN_SPEED * dt);
    rot.roll = lerp(rot.roll, targetRoll, FLIGHT.TILT_RETURN_SPEED * dt);

    // ── Clamp pitch and roll ───────────────────────────────────────
    rot.pitch = clamp(rot.pitch, -FLIGHT.MAX_PITCH, FLIGHT.MAX_PITCH);
    rot.roll = clamp(rot.roll, -FLIGHT.MAX_ROLL, FLIGHT.MAX_ROLL);

    // ── Drag (global constants) ────────────────────────────────────
    vel.x *= FLIGHT.HORIZONTAL_DRAG;
    vel.z *= FLIGHT.HORIZONTAL_DRAG;
    vel.y *= FLIGHT.VERTICAL_DRAG;

    // ── Speed cap ──────────────────────────────────────────────────
    const horizontalSpeedSq = vel.x * vel.x + vel.z * vel.z;
    const maxSpeedSq = cls.maxSpeed * cls.maxSpeed;
    if (horizontalSpeedSq > maxSpeedSq) {
      const currentSpeed = Math.sqrt(horizontalSpeedSq);
      const targetSpeed = lerp(currentSpeed, cls.maxSpeed, FLIGHT.SPEED_CAP_LERP);
      const scale = targetSpeed / currentSpeed;
      vel.x *= scale;
      vel.z *= scale;
    }

    // ── Soft-landing descent clamp (BEFORE integration) ───────────────
    // Near terrain, limit descent speed for gentle approach
    const terrainH = getHeightAt(heli.position.x, heli.position.z);
    const terrainDist = heli.position.y - terrainH;
    if (terrainDist < FLIGHT.SOFT_LANDING_HEIGHT && vel.y < 0) {
      vel.y = Math.max(-FLIGHT.SOFT_LANDING_MAX_DESCENT, vel.y);
    }

    // ── Integrate velocity → position ──────────────────────────────
    heli.position.x += vel.x * dt;
    heli.position.y += vel.y * dt;
    heli.position.z += vel.z * dt;

    // ── Altitude ceiling ───────────────────────────────────────────
    if (heli.position.y > FLIGHT.MAX_ALTITUDE) {
      heli.position.y = FLIGHT.MAX_ALTITUDE;
      if (vel.y > 0) vel.y = 0;
    }

    // ── Sync to Three.js Group ─────────────────────────────────────
    heli.group.position.set(heli.position.x, heli.position.y, heli.position.z);
    heli.group.rotation.set(rot.pitch, rot.yaw, rot.roll, 'YXZ');
  }
}

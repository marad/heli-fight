/**
 * Flight physics — sim-lite helicopter physics with auto-hover, thrust,
 * cyclic, yaw, gravity, and inertia. Reads player input and updates
 * helicopter state each fixed timestep.
 *
 * Physics model:
 *   - Gravity pulls down, hover thrust cancels it (auto-hover equilibrium)
 *   - No input = helicopter floats in place
 *   - Thrust-up adds lift above hover, thrust-down adds descent below hover
 *   - Yaw rotates helicopter heading
 *   - Tilt (cyclic) pitches/rolls the helicopter, generating lateral/forward movement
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

    // ── Tilt (cyclic) ──────────────────────────────────────────────
    if (input.tiltLeft) {
      angVel.roll -= cls.tiltSpeed * controlFactor * dt;
    }
    if (input.tiltRight) {
      angVel.roll += cls.tiltSpeed * controlFactor * dt;
    }

    // Forward tilt: any tilt input also pushes nose down (visual feedback)
    const hasTiltInput = input.tiltLeft || input.tiltRight;
    if (hasTiltInput) {
      angVel.pitch += cls.tiltSpeed * 0.5 * controlFactor * dt;
    }

    // ── Apply angular drag (global constant) ───────────────────────
    angVel.yaw *= FLIGHT.ANGULAR_DRAG;
    angVel.pitch *= FLIGHT.ANGULAR_DRAG;
    angVel.roll *= FLIGHT.ANGULAR_DRAG;

    // ── Integrate angular velocity → rotation ──────────────────────
    rot.yaw += angVel.yaw * dt;
    rot.pitch += angVel.pitch * dt;
    rot.roll += angVel.roll * dt;

    // ── Tilt return (spring-back to neutral) ───────────────────────
    if (!hasTiltInput && !input.boost) {
      rot.pitch = lerp(rot.pitch, 0, FLIGHT.TILT_RETURN_SPEED * dt);
    }
    if (!input.tiltLeft && !input.tiltRight) {
      rot.roll = lerp(rot.roll, 0, FLIGHT.TILT_RETURN_SPEED * dt);
    }

    // ── Clamp pitch and roll ───────────────────────────────────────
    rot.pitch = clamp(rot.pitch, -FLIGHT.MAX_PITCH, FLIGHT.MAX_PITCH);
    rot.roll = clamp(rot.roll, -FLIGHT.MAX_ROLL, FLIGHT.MAX_ROLL);

    // ── Compute direction vectors from yaw ─────────────────────────
    _forwardX = Math.sin(rot.yaw);
    _forwardZ = Math.cos(rot.yaw);
    _rightX = Math.cos(rot.yaw);
    _rightZ = -Math.sin(rot.yaw);

    // ── Movement from tilt ─────────────────────────────────────────
    const pitchForce = Math.sin(rot.pitch) * FLIGHT.FORWARD_FORCE * controlFactor;
    vel.x += _forwardX * pitchForce * dt;
    vel.z += _forwardZ * pitchForce * dt;

    const rollForce = Math.sin(rot.roll) * FLIGHT.LATERAL_FORCE * controlFactor;
    vel.x += _rightX * rollForce * dt;
    vel.z += _rightZ * rollForce * dt;

    // ── Boost ──────────────────────────────────────────────────────
    if (input.boost) {
      const boostForce = FLIGHT.FORWARD_FORCE * FLIGHT.BOOST_MULTIPLIER * controlFactor;
      vel.x += _forwardX * boostForce * dt;
      vel.z += _forwardZ * boostForce * dt;
      rot.pitch = lerp(rot.pitch, FLIGHT.MAX_PITCH * 0.6, 3.0 * dt);
    }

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

    // ── Integrate velocity → position ──────────────────────────────
    heli.position.x += vel.x * dt;
    heli.position.y += vel.y * dt;
    heli.position.z += vel.z * dt;

    // ── Soft-landing descent clamp ─────────────────────────────────
    // Near terrain, limit descent speed for gentle approach
    const terrainH = getHeightAt(heli.position.x, heli.position.z);
    const terrainDist = heli.position.y - terrainH;
    if (terrainDist < FLIGHT.SOFT_LANDING_HEIGHT && vel.y < 0) {
      vel.y = Math.max(-FLIGHT.SOFT_LANDING_MAX_DESCENT, vel.y);
    }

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

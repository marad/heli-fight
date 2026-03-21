/**
 * Flight physics — sim-lite helicopter physics with thrust, cyclic, yaw,
 * gravity, and inertia. Reads player input and updates helicopter state
 * each fixed timestep.
 *
 * Physics model:
 *   - Gravity pulls down constantly
 *   - Thrust (collective) adds upward velocity
 *   - Yaw rotates helicopter heading
 *   - Tilt (cyclic) pitches/rolls the helicopter, generating lateral/forward movement
 *   - Drag damps velocity over time (inertia feel)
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

    // ── Gravity ────────────────────────────────────────────────────
    vel.y -= FLIGHT.GRAVITY * cls.mass * dt;

    // ── Thrust (collective) ────────────────────────────────────────
    if (input.thrustUp) {
      vel.y += cls.thrustForce * controlFactor * dt;
    }
    if (input.thrustDown) {
      vel.y -= cls.thrustForce * 0.5 * controlFactor * dt;
    }

    // ── Yaw ────────────────────────────────────────────────────────
    if (input.yawLeft) {
      angVel.yaw += cls.yawSpeed * controlFactor * dt;
    }
    if (input.yawRight) {
      angVel.yaw -= cls.yawSpeed * controlFactor * dt;
    }

    // ── Tilt (cyclic) ──────────────────────────────────────────────
    // tiltLeft/tiltRight map to roll (lean left/right)
    // For now, P1 tiltLeft/tiltRight also generates forward motion
    // P2 has explicit boost key

    if (input.tiltLeft) {
      angVel.roll -= cls.tiltSpeed * controlFactor * dt;
    }
    if (input.tiltRight) {
      angVel.roll += cls.tiltSpeed * controlFactor * dt;
    }

    // Forward tilt: combine tiltLeft+tiltRight for pitch, or use boost
    // For both players, any tilt input also pushes forward slightly
    const hasTiltInput = input.tiltLeft || input.tiltRight;
    if (hasTiltInput) {
      // Nose-down pitch when tilting (visual feedback)
      angVel.pitch += cls.tiltSpeed * 0.5 * controlFactor * dt;
    }

    // ── Apply angular drag ─────────────────────────────────────────
    angVel.yaw *= cls.angularDrag;
    angVel.pitch *= cls.angularDrag;
    angVel.roll *= cls.angularDrag;

    // ── Integrate angular velocity → rotation ──────────────────────
    rot.yaw += angVel.yaw * dt;
    rot.pitch += angVel.pitch * dt;
    rot.roll += angVel.roll * dt;

    // ── Tilt return (spring-back to neutral) ───────────────────────
    // When no input, pitch and roll smoothly return to 0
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
    // Forward thrust from pitch (nose-down = forward)
    const pitchForce = Math.sin(rot.pitch) * FLIGHT.FORWARD_FORCE * controlFactor;
    vel.x += _forwardX * pitchForce * dt;
    vel.z += _forwardZ * pitchForce * dt;

    // Lateral thrust from roll (lean = strafe)
    const rollForce = Math.sin(rot.roll) * FLIGHT.LATERAL_FORCE * controlFactor;
    vel.x += _rightX * rollForce * dt;
    vel.z += _rightZ * rollForce * dt;

    // ── Boost ──────────────────────────────────────────────────────
    if (input.boost) {
      const boostForce = FLIGHT.FORWARD_FORCE * FLIGHT.BOOST_MULTIPLIER * controlFactor;
      vel.x += _forwardX * boostForce * dt;
      vel.z += _forwardZ * boostForce * dt;
      // Also pitch forward during boost
      rot.pitch = lerp(rot.pitch, FLIGHT.MAX_PITCH * 0.6, 3.0 * dt);
    }

    // ── Drag (velocity damping) ────────────────────────────────────
    vel.x *= cls.drag;
    vel.z *= cls.drag;
    // Slightly less drag on Y for gravity feel (heavier sinking)
    vel.y *= cls.drag + (1 - cls.drag) * 0.3;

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

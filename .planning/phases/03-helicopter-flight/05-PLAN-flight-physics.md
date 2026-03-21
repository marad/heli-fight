# Plan: Flight Physics

**Phase**: 3 — Helicopter Flight
**Order**: 3 of 5
**Requirements**: FLGT-01, FLGT-02, FLGT-03, FLGT-05
**Depends on**: Plan 2 (Helicopter Models) — needs helicopter state objects and class stats
**Seed**: `heli-fight-a400`

## Objective

Implement sim-lite helicopter flight physics that reads player input and updates helicopter position, velocity, and rotation each fixed timestep. Helicopters must exhibit inertia, momentum, gravity, and class-based handling differences. Fun and responsiveness over realism.

## What This Delivers

- `js/physics.js` — flight physics module
- Thrust (collective): vertical lift opposing gravity
- Cyclic (tilt): helicopter tilt generates forward/lateral movement
- Yaw: helicopter rotation around vertical axis
- Gravity: constant downward pull when not thrusting
- Inertia: velocity persists after input release, damped over 1-2 seconds
- Angular inertia: rotations persist briefly then damp
- Class-differentiated feel: Scout is snappy, Gunship is sluggish
- Maximum speed capping
- Altitude ceiling with control degradation

## Implementation Details

### Physics Model

The physics is intentionally simplified — no rotor dynamics, no collective pitch, no torque compensation. Inputs map almost directly to forces/accelerations with tuned damping.

**Per fixed timestep (dt = 1/60s):**

```
1. Read input state for this player
2. Apply gravity:      velocity.y -= GRAVITY * mass * dt
3. Apply thrust:       if (thrustUp) velocity.y += thrustForce * dt
                       if (thrustDown) velocity.y -= thrustForce * 0.5 * dt
4. Apply yaw:          angularVel.yaw += yawInput * yawSpeed * dt
5. Apply tilt:         update pitch/roll based on tilt input
6. Forward movement:   velocity += forward_direction * sin(pitch) * forwardForce * dt
7. Lateral movement:   velocity += right_direction * sin(roll) * lateralForce * dt
8. Apply drag:         velocity *= drag (per-axis, slightly less on Y for gravity feel)
9. Apply angular drag: angularVelocity *= angularDrag
10. Integrate:         position += velocity * dt
11. Update rotation:   rotation += angularVelocity * dt
12. Apply constraints: altitude ceiling, speed cap
13. Update Group:      sync Three.js Group transform from physics state
```

### Gravity

- `GRAVITY = 20` (units/sec², lighter than real 9.8 m/s² — feels better for arcade)
- Always applied downward on velocity.y
- Helicopter hovers when thrust ≈ gravity * mass
- Scout (mass 1.0) hovers easily, Gunship (mass 2.5) needs more thrust commitment

### Thrust (Collective)

- `thrustUp`: applies `thrustForce` upward (per class)
- `thrustDown`: applies 50% of thrustForce downward (descend faster than just gravity)
- Thrust feels immediate but velocity has inertia — helicopter doesn't stop instantly when releasing

### Yaw (Rotation)

- Yaw input adds to `angularVelocity.yaw`
- `yawSpeed` is per-class (Scout 2.5 rad/s, Gunship 1.2 rad/s)
- Angular drag damps yaw velocity when input released
- Helicopter heading determines forward/lateral direction vectors

### Cyclic (Tilt → Movement)

- Tilt input changes pitch (forward/back) and roll (left/right)
- Pitch/roll have max limits (±30°) — helicopter doesn't flip
- Forward thrust = `sin(pitch) * forwardForce` along helicopter's forward vector
- Lateral thrust = `sin(roll) * lateralForce` along helicopter's right vector
- When tilt input released, pitch/roll return toward 0 (spring-like)
- Visual tilt of the Group reflects actual pitch/roll for feedback

### Boost

- Player 2 has explicit boost key; Player 1 uses tilt for forward movement
- Boost: temporarily increases forward force multiplier by ~1.5x
- Could apply to P1 tilt-forward as well for consistency

### Drag (Damping)

- Applied per-frame as `velocity *= drag`
- Per class: Scout 0.92 (stops faster), Gunship 0.96 (momentum carries)
- Separate angular drag for rotations
- Result: releasing all inputs → helicopter drifts 1-2 seconds then mostly stops (still sinking from gravity)

### Speed Cap

- `velocity` magnitude capped at `maxSpeed` per class
- Cap applied after all forces, before integration
- Gentle cap: if over limit, lerp toward limit rather than hard clamp (feels smoother)

### Altitude Ceiling

- `MAX_ALTITUDE = 150` units
- Above 120: controls become increasingly sluggish (thrust and tilt effectiveness reduce linearly)
- Above 150: hard cap — no further upward velocity

### Transform Sync

- After physics update, sync to Three.js:
  ```js
  helicopter.group.position.copy(helicopter.position);
  helicopter.group.rotation.set(helicopter.rotation.pitch, helicopter.rotation.yaw, helicopter.rotation.roll, 'YXZ');
  ```
- Euler order YXZ: yaw first (heading), then pitch (nose up/down), then roll (lean)

### Constants

```js
export const FLIGHT = Object.freeze({
  GRAVITY: 20,
  MAX_ALTITUDE: 150,
  ALTITUDE_SLUGGISH_START: 120,
  FORWARD_FORCE: 30,
  LATERAL_FORCE: 20,
  MAX_PITCH: Math.PI / 6,      // 30°
  MAX_ROLL: Math.PI / 6,       // 30°
  TILT_RETURN_SPEED: 3.0,      // rad/sec spring-back
  BOOST_MULTIPLIER: 1.5,
  SPEED_CAP_LERP: 0.1,         // smoothing for speed cap
});
```

### Integration

- `main.js`: Import physics module, call `updatePhysics(helicopters, dt)` in the fixed-timestep update function
- Physics reads input via `getInput(playerIndex)` from input.js
- Physics writes to helicopter state objects created by helicopter.js

## Verification

1. P1 presses W — helicopter rises; releases W — helicopter sinks slowly (gravity)
2. P1 presses A/D — helicopter rotates (yaw); release — rotation drifts then stops
3. P1 uses tilt keys — helicopter visually tilts and moves in that direction
4. Releasing all inputs — helicopter drifts with momentum, gradually sinks
5. Scout feels noticeably faster/snappier than Gunship
6. Helicopter cannot exceed altitude ceiling (~150 units)
7. Both players can fly simultaneously without physics interference

## Files Created/Modified

- `js/physics.js` (create)
- `js/constants.js` (modify — add FLIGHT config)
- `js/main.js` (modify — wire physics update into game loop)

## Estimated Complexity

High — tuning physics constants for "feel" is iterative. The math is straightforward but getting it to feel good requires careful balancing of gravity, thrust, drag, and tilt-to-movement ratios.

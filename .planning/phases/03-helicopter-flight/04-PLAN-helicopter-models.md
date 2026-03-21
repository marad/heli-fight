# Plan: Helicopter Models

**Phase**: 3 — Helicopter Flight
**Order**: 2 of 5
**Requirements**: RNDR-02, RNDR-03
**Depends on**: Plan 1 (Input System) — input must exist so helicopters can be spawned into a controllable context
**Seed**: `heli-fight-1489`

## Objective

Create 3 visually distinct low-poly helicopter models procedurally generated in code (no external assets). Each class has different proportions and a spinning rotor animation. Helicopters are spawned at starting positions on the terrain.

## What This Delivers

- `js/helicopter.js` — helicopter creation, state management, and rotor animation
- 3 helicopter classes: Scout (small/fast), Fighter (medium/balanced), Gunship (large/heavy)
- Procedural mesh geometry per class: fuselage, tail boom, cockpit, skids, main rotor, tail rotor
- Per-class stat profiles (speed, agility, weight) for physics (Plan 3)
- Rotor animation (main + tail rotor spinning)
- Color-coded per player (P1 blue accent, P2 red accent)
- Helicopter state object tracking position, rotation, velocity, health
- Spawning at two distinct positions on the terrain

## Implementation Details

### Helicopter Geometry

Each helicopter is a `Group` containing multiple meshes:

**Common structure:**
- **Fuselage**: BoxGeometry with tapered front (scaled), the main body
- **Tail boom**: Long thin BoxGeometry extending backward
- **Cockpit**: Small BoxGeometry or SphereGeometry at front, slightly darker/tinted
- **Skids**: Two thin CylinderGeometry below fuselage (landing gear)
- **Main rotor**: 2-blade flat BoxGeometry on top (animated rotation)
- **Tail rotor**: Small 2-blade flat BoxGeometry at tail end (animated, perpendicular)

**Per-class differentiation:**

| Property | Scout | Fighter | Gunship |
|----------|-------|---------|---------|
| Fuselage size | 1.5 × 1.0 × 3.0 | 2.0 × 1.2 × 4.0 | 2.5 × 1.5 × 5.0 |
| Tail length | 3.0 | 4.0 | 5.0 |
| Rotor radius | 2.5 | 3.5 | 4.5 |
| Visual bulk | Slim, compact | Medium, angular | Wide, boxy |
| Accent style | Stripe on tail | Wing stubs | Side pods |

### Class Stats

```js
const HELI_CLASSES = [
  {
    name: 'Scout',
    maxSpeed: 60,         // units/sec
    thrustForce: 35,      // upward acceleration
    yawSpeed: 2.5,        // rad/sec
    tiltSpeed: 1.8,       // rad/sec
    drag: 0.92,           // velocity damping per frame
    angularDrag: 0.88,    // rotation damping per frame
    mass: 1.0,            // affects gravity/inertia feel
    collisionRadius: 2.0, // sphere radius for collision
  },
  {
    name: 'Fighter',
    maxSpeed: 45,
    thrustForce: 30,
    yawSpeed: 2.0,
    tiltSpeed: 1.5,
    drag: 0.94,
    angularDrag: 0.90,
    mass: 1.5,
    collisionRadius: 2.8,
  },
  {
    name: 'Gunship',
    maxSpeed: 30,
    thrustForce: 40,       // powerful but slow
    yawSpeed: 1.2,
    tiltSpeed: 1.0,
    drag: 0.96,
    angularDrag: 0.93,
    mass: 2.5,
    collisionRadius: 3.5,
  },
];
```

### Helicopter State

```js
{
  id: 0 | 1,                    // player index
  classIndex: 0 | 1 | 2,        // which class
  group: Group,                  // Three.js Group (the visual)
  mainRotor: Mesh,               // reference for animation
  tailRotor: Mesh,               // reference for animation
  position: Vector3,             // world position
  velocity: Vector3,             // current velocity
  rotation: { yaw, pitch, roll }, // euler angles
  angularVelocity: { yaw, pitch, roll },
  alive: boolean,
  health: 100,
}
```

### Rotor Animation

- Main rotor: rotate around Y axis at ~20 rad/sec (appears as disc at full speed)
- Tail rotor: rotate around X or Z axis at ~25 rad/sec
- Rotor speed scales with thrust input (idle: 10 rad/sec, full: 25 rad/sec)
- Animation runs in the render update (not fixed timestep) for visual smoothness

### Spawn Positions

- Player 1: spawn at (-100, terrainHeight + 30, -100) — elevated start
- Player 2: spawn at (100, terrainHeight + 30, 100) — opposite corner
- Both face toward map center initially

### Materials & Colors

- Base material: `MeshLambertMaterial({ flatShading: true })` — consistent with project
- Fuselage: dark olive/gray base
- Player accent color: P1 = COLORS.PLAYER_1 (blue), P2 = COLORS.PLAYER_2 (red)
- Cockpit: darker tint of base color
- Rotor blades: dark gray

### Integration

- `main.js`: Import helicopter module, create two helicopters, add groups to scene
- Expose helicopter state array for physics (Plan 3) and camera (Plan 4) to consume
- `updateRotors(dt)` called from the game loop update function

## Verification

1. Two helicopters visible in the scene at their spawn positions
2. Both helicopters have spinning main and tail rotors
3. Helicopters are visually distinct from each other (different size/shape)
4. P1 helicopter has blue accent, P2 has red accent
5. Helicopter geometry is low-poly (< 500 triangles per helicopter)
6. 60fps maintained with 2 helicopters + terrain + buildings in both viewports

## Files Created/Modified

- `js/helicopter.js` (create)
- `js/main.js` (modify — create helicopters, add to scene, wire rotor update)

## Estimated Complexity

Medium-High — procedural geometry for 3 distinct classes requires careful vertex math. Rotor animation is straightforward. State management is simple.

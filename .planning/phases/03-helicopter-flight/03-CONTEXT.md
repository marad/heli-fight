# Phase 3: Helicopter Flight - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver flyable helicopters for two players with sim-lite physics, 3 visually distinct procedural helicopter classes, split keyboard controls, third-person chase cameras, terrain/building collision with crash destruction, and world boundaries. Must maintain 60fps in both split-screen viewports.

</domain>

<decisions>
## Implementation Decisions

### Flight Physics Feel
- Arcade-sim hybrid: inputs directly influence velocity with inertia damping. No rotor torque or collective pitch simulation. Fun > realism
- Moderate gravity (9.8 m/s^2 scaled) — helicopter sinks noticeably when not thrusting but doesn't plummet
- Maximum speed: ~60 units/sec for fastest class — crosses 500-unit map in ~8 seconds
- Medium inertia (~1-2 sec to stop after releasing controls) — damping factor ~0.95/frame

### Control Scheme
- Player 1: W/S = thrust up/down, A/D = yaw left/right, G/J = forward boost
- Player 2: Up/Down = thrust up/down, Left/Right = yaw, Numpad 4/6 = tilt, Numpad 0 = forward boost
- Forward movement: helicopter tilts forward when cyclic is pushed, generating forward thrust proportional to tilt angle
- Camera: third-person chase camera behind and above helicopter, smooth follow with slight lag

### Helicopter Classes
- 3 classes: Scout (fast, agile, low HP), Fighter (balanced all-around), Gunship (slow, heavy, high HP)
- Stat differentiation across speed, agility, weight, and future weapon capacity
- Visual distinction: different fuselage shapes + rotor size + color accents, procedurally generated geometry
- Rotor animation: spinning main rotor + tail rotor (flat disc at speed, visible blades at slow)

### Collision & Crash
- Detection: sphere/AABB against terrain height + building bounding boxes — simple, fast, sufficient
- Crash consequence: instant destruction on terrain/building contact — helicopter explodes (placeholder effect, Phase 4 adds full VFX)
- World boundaries: soft boundary — helicopter slows and pushes back when approaching map edge
- Altitude limit: ~150 units max — controls become sluggish above this

### Agent's Discretion
- Exact physics constants (thrust force, drag coefficients, angular velocities)
- Procedural helicopter mesh geometry details
- Chase camera offset distance and smoothing factors
- Crash explosion placeholder implementation

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `js/gameloop.js` — Fixed-timestep accumulator (update at 1/60s) — perfect for physics
- `js/utils.js` — ObjectPool, lerp, clamp, degToRad, scratch Vector3s
- `js/terrain.js` — `getHeightAt(x, z)` for terrain collision detection
- `js/buildings.js` — Building positions/dimensions for collision checks
- `js/events.js` — Event bus for crash events, input events
- `js/random.js` — Seeded PRNG for procedural helicopter generation
- `js/constants.js` — Centralized config pattern

### Established Patterns
- MeshLambertMaterial + flatShading for all geometry
- InstancedMesh for repeated objects
- Fixed-timestep separating update (physics) from render (visual)
- Event bus for cross-system communication

### Integration Points
- `js/scene.js` — Helicopters must be added to the shared scene
- `js/main.js` — Input handling and update loop integration
- `js/renderer.js` — Split-screen cameras must switch from orbit to chase-cam per player
- `getHeightAt(x, z)` from terrain.js for ground collision
- Building bounding boxes from buildings.js for structure collision

</code_context>

<specifics>
## Specific Ideas

- User specified custom P1 controls: W/S thrust, A/D yaw, G/J forward boost (different from standard WASD+QE)
- Per PROJECT.md: "klasy helikopterów dają taktyczny wybór: szybki (łatwy do trafienia ale zwinny), ciężki (dużo HP, wolny, mocna broń), średni (balans)"

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

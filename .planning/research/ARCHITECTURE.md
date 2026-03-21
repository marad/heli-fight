# Architecture Research: Heli-Fight

## Overview

Browser-based 3D combat games follow a classic game-loop architecture: a tight `requestAnimationFrame` cycle that reads input, updates simulation state, and renders the result. For Heli-Fight specifically, the split-screen requirement means the render step fires twice per frame (one per viewport), which makes the separation between simulation and rendering critical — physics must run once, rendering must run twice.

The architecture below is designed around three principles:
1. **Simulation/Render separation** — game state updates once per tick, cameras render independently
2. **Component isolation** — each system owns its data and exposes a minimal interface
3. **Build-order linearity** — each component can be developed and tested before its dependents exist

---

## System Components

### 1. Game Loop (Core)
- **Responsibility**: Owns the `requestAnimationFrame` cycle. Calculates delta time, calls subsystems in order: Input → Physics → Weapons → Collision → Scoring → HUD → Render. Manages game state transitions (menu, playing, respawn, game-over).
- **Depends on**: Nothing — this is the root.
- **Talks to**: Every other system (orchestrator pattern). Passes `dt` (delta time) to all update calls.

### 2. Input Manager
- **Responsibility**: Reads keyboard state. Maps raw key events to logical actions per player (throttle, pitch, yaw, roll, fire-primary, fire-secondary, fire-bombs). Handles simultaneous key presses for two players on one keyboard.
- **Depends on**: Nothing (reads browser `keydown`/`keyup`).
- **Talks to**: Physics System (provides control inputs), Weapons System (fire commands).
- **Key design**: Maintains a `keysDown: Set<string>` and exposes `getActions(playerId): PlayerActions` each frame. Polling model, not event-driven — avoids frame-timing issues.

### 3. Physics System (Helicopter Flight Model)
- **Responsibility**: Updates helicopter position, rotation, and velocity each frame based on control inputs. Implements sim-lite aerodynamics: collective (altitude), cyclic (pitch/roll → lateral movement), tail rotor (yaw), gravity, drag, inertia.
- **Depends on**: Input Manager (control inputs), Terrain System (ground height for altitude-above-ground).
- **Talks to**: Scene Manager (updates helicopter mesh transforms), Collision System (provides positions/velocities).
- **Key design**: Each helicopter is a state object `{ position: Vector3, velocity: Vector3, rotation: Euler, angularVelocity: Vector3, hp, class }`. Physics operates on this state, rendering reads it. The sim-lite model uses simplified lift/drag coefficients per helicopter class — not full rotor simulation, but enough for inertia and momentum to feel right.

### 4. Terrain System
- **Responsibility**: Procedurally generates terrain geometry (heightmap), places ground structures (buildings/targets), and provides `getHeightAt(x, z): number` for physics and collision queries.
- **Depends on**: Three.js (geometry generation).
- **Talks to**: Scene Manager (provides terrain mesh), Physics System (ground height), Collision System (terrain colliders).
- **Key design**: Uses a seeded noise function (simplex/perlin) to generate a heightmap grid. Terrain mesh is a single `PlaneGeometry` with displaced vertices. Buildings are simple box geometries placed on flat areas. The heightmap is stored as a Float32Array for fast lookup — `getHeightAt()` does bilinear interpolation between grid points. Low vertex count is essential (two viewports render this mesh).

### 5. Helicopter Model Generator
- **Responsibility**: Procedurally builds low-poly 3D helicopter meshes from code using Three.js primitives (boxes, cylinders, cones). Generates 2-3 visually distinct helicopter classes.
- **Depends on**: Three.js.
- **Talks to**: Scene Manager (provides meshes), Physics System (class stats inform flight model parameters).
- **Key design**: Each class is a function that returns a `THREE.Group` with body, cockpit, tail boom, rotor, tail rotor as child meshes. Rotors are separate objects for animation. Different color schemes per player. Stats (speed, armor, agility) are data objects associated with each class, not baked into the mesh.

### 6. Weapons System
- **Responsibility**: Manages weapon state (ammo counts, cooldowns, reload timers) and spawns projectile entities when fire commands are received. Handles three weapon types: machine gun (hitscan or fast projectile), rockets (guided or dumb, with travel time), bombs (gravity-affected, ground targets).
- **Depends on**: Input Manager (fire triggers), Physics System (helicopter position/rotation for spawn point and direction).
- **Talks to**: Collision System (registers active projectiles for hit testing), Scene Manager (spawns/removes projectile meshes), Effects System (muzzle flash, trails).
- **Key design**: Projectiles are lightweight objects in an array: `{ position, velocity, type, owner, lifetime }`. Updated each frame with simple Euler integration. Machine gun bullets can be raycasts (hitscan) for performance — no mesh needed, just a tracer effect. Rockets and bombs need actual projectile objects.

### 7. Collision System
- **Responsibility**: Detects collisions between: helicopters ↔ helicopters, projectiles ↔ helicopters, helicopters ↔ terrain, helicopters ↔ buildings, bombs ↔ ground/buildings. Dispatches damage events.
- **Depends on**: Physics System (helicopter positions/bounding volumes), Weapons System (projectile positions), Terrain System (heightmap, building positions).
- **Talks to**: Scoring System (hit/kill events), Effects System (explosion triggers), Physics System (damage → HP reduction, destruction → respawn).
- **Key design**: Uses sphere-based broad phase (helicopters have bounding spheres, buildings have bounding boxes). No spatial partitioning needed for 2 helicopters + <50 projectiles + <20 buildings — brute force is fine at this scale. Terrain collision is a simple height check per frame.

### 8. Scene Manager
- **Responsibility**: Owns the Three.js `Scene`, manages both `PerspectiveCamera` instances (one per player), handles adding/removing meshes. Each camera follows its player's helicopter with a configurable chase-cam.
- **Depends on**: Three.js.
- **Talks to**: Renderer (provides scene + cameras), all systems that spawn visual objects.
- **Key design**: Chase camera uses a spring-damped follow: target position is behind and above the helicopter, camera lerps toward it. This prevents jarring movement while keeping the helicopter visible. Camera also rotates to match helicopter yaw with a slight lag.

### 9. Renderer
- **Responsibility**: Owns the `THREE.WebGLRenderer`. Each frame, renders the scene twice — once per viewport using scissor/viewport rectangles. Manages canvas sizing and pixel ratio.
- **Depends on**: Scene Manager (scene + cameras), Three.js.
- **Talks to**: Nothing outbound — it's the end of the pipeline.
- **Key design**: Uses `renderer.setScissor()` and `renderer.setViewport()` to split the canvas. Left half = Player 1 camera, right half = Player 2 camera. Both render the same scene from different viewpoints. This is the main performance bottleneck — everything rendered exists twice in GPU workload.

### 10. HUD System
- **Responsibility**: Draws 2D overlay information per player: health bar, ammo counters, score, altitude indicator, crosshair/reticle, minimap/radar, kill feed.
- **Depends on**: Game state (HP, ammo, scores), Physics System (positions for radar).
- **Talks to**: Nothing outbound — pure display.
- **Key design**: Two approaches, choose one:
  - **HTML/CSS overlay**: DOM elements positioned over each viewport half. Easier to style, no canvas overhead, but may cause reflow.
  - **Canvas 2D overlay**: A second `<canvas>` layered on top, drawn with Canvas2D API. More control, no reflow, but more code.
  - **Recommended**: HTML/CSS for v1 — simpler, fast enough, and allows rapid iteration on layout. Switch to canvas only if DOM updates become a measurable bottleneck (unlikely for static-ish HUD elements updating at game speed).

### 11. Effects System
- **Responsibility**: Visual effects — explosions (particle bursts), bullet tracers, rocket smoke trails, engine fire on damaged helicopters, rotor wash. All non-gameplay visuals.
- **Depends on**: Three.js (particle meshes/sprites).
- **Talks to**: Scene Manager (adds/removes effect objects).
- **Key design**: Uses object pooling — pre-allocate a set of particle meshes and reuse them. Explosions are expanding sphere of sprites that fade over 0.5s. Tracers are short line segments or stretched sprites along bullet path. Keep particle counts low (max ~100 active particles total) since everything renders twice.

### 12. Scoring System
- **Responsibility**: Tracks scores per player. Awards points for: helicopter kills (high value), building/ground-target destruction (medium), hits (low). Manages kill streaks, game timer, win conditions.
- **Depends on**: Collision System (damage/kill events).
- **Talks to**: HUD System (score display), Game Loop (win condition triggers game state change).
- **Key design**: Simple event-driven accumulator. Listens for `{ type: 'kill', attacker, victim }` and `{ type: 'destroy', attacker, target }` events from collision system.

### 13. Respawn System
- **Responsibility**: When a helicopter is destroyed, handles the death sequence (explosion, brief delay) and respawns the player at a safe location with full HP and default ammo.
- **Depends on**: Terrain System (find safe spawn point), Physics System (reset helicopter state).
- **Talks to**: Effects System (death explosion), Scene Manager (re-add helicopter mesh), HUD System (respawn countdown).

---

## Data Flow

```
Each frame (requestAnimationFrame):
 |
 +--> [1] Calculate dt (delta time, clamped to prevent spiral of death)
 |
 +--> [2] Input Manager: poll keyboard state → produce PlayerActions per player
 |         { throttle, pitch, yaw, roll, firePrimary, fireSecondary, fireBomb }
 |
 +--> [3] Physics System: for each helicopter, apply PlayerActions + aerodynamics
 |         Read: PlayerActions, terrain height
 |         Write: helicopter.position, .velocity, .rotation
 |
 +--> [4] Weapons System: check fire commands, spawn projectiles, update projectile positions
 |         Read: PlayerActions (fire flags), helicopter state (spawn point)
 |         Write: projectiles[] array (add/remove/update)
 |
 +--> [5] Collision System: test all pairs
 |         Read: helicopter positions, projectile positions, terrain heightmap, buildings
 |         Write: damage events, destruction events, projectile removal
 |
 +--> [6] Scoring / Respawn: process events from collision
 |         Read: collision events
 |         Write: scores, helicopter HP, respawn timers
 |
 +--> [7] Scene Updates: sync Three.js objects to game state
 |         helicopter meshes ← helicopter state (position, rotation)
 |         projectile meshes ← projectile state
 |         effects ← triggered events
 |         cameras ← chase-cam logic from helicopter positions
 |
 +--> [8] HUD Update: refresh overlay
 |         Read: HP, ammo, scores, positions (for radar)
 |
 +--> [9] Render: draw scene twice
           renderer.setViewport(left half)  → render(scene, camera1)
           renderer.setViewport(right half) → render(scene, camera2)
```

### Key data objects

```
HeliState {
  position: Vector3
  velocity: Vector3
  rotation: Euler
  angularVelocity: Vector3
  hp: number
  maxHp: number
  class: 'light' | 'medium' | 'heavy'
  ammo: { machineGun: number, rockets: number, bombs: number }
  cooldowns: { machineGun: number, rockets: number, bombs: number }
  alive: boolean
  respawnTimer: number
}

Projectile {
  position: Vector3
  velocity: Vector3
  type: 'bullet' | 'rocket' | 'bomb'
  owner: 0 | 1
  lifetime: number
  damage: number
  mesh: THREE.Object3D | null  // null for hitscan bullets
}

GameState {
  helicopters: [HeliState, HeliState]
  projectiles: Projectile[]
  scores: [number, number]
  timer: number
  phase: 'menu' | 'classSelect' | 'playing' | 'gameOver'
}
```

---

## Suggested Build Order

Each phase produces something visible and testable. No phase requires future work to validate.

### Phase 1: Foundation
1. **Renderer + Scene Manager** — Get a Three.js scene rendering to a canvas. Verify WebGL works. This is the visual backbone everything else needs.
2. **Split-screen viewports** — Immediately prove the dual-viewport technique works. Two cameras looking at a test cube. This is the highest-risk architectural element — validate early.

### Phase 2: World
3. **Terrain System** — Procedural heightmap generation, terrain mesh in the scene. Now both viewports show a landscape. Validates that terrain renders acceptably in both viewports (performance gut-check).
4. **Ground structures** — Place simple box buildings on terrain. First collidable objects.

### Phase 3: Flight
5. **Helicopter Model Generator** — Create at least one low-poly helicopter mesh from code. Place it in the scene.
6. **Input Manager** — Keyboard polling with two player key maps. Test with console logging before connecting to anything.
7. **Physics System** — Connect inputs to helicopter flight model. Player can now fly around the terrain. This is the core fun mechanic — iterate until it feels good.
8. **Chase Camera** — Camera follows helicopter. Now each viewport tracks its own player. First moment the game "feels like a game."

### Phase 4: Combat
9. **Weapons System** — Machine gun first (simplest — hitscan or fast projectiles). Then rockets. Then bombs.
10. **Collision System** — Projectile-helicopter hits first, then terrain collision (crash damage), then building collision.
11. **Effects System** — Explosions, tracers, smoke. Pure visual polish but critical for game feel.

### Phase 5: Game Systems
12. **Scoring System** — Points for kills and destruction.
13. **Respawn System** — Death → explosion → delay → respawn.
14. **HUD System** — Health, ammo, score, radar, crosshair. Built last because it's pure display — needs all data sources to exist first.

### Phase 6: Polish
15. **Helicopter class selection** — Menu/screen to pick light/medium/heavy.
16. **Game flow** — Start screen, class select, round timer, game over screen.
17. **Performance tuning** — Profile with two viewports, optimize draw calls, reduce geometry where needed.

---

## Split-Screen Considerations

### Rendering approach
Three.js supports scissor-based split-screen natively:
```javascript
// Left viewport — Player 1
renderer.setViewport(0, 0, halfWidth, fullHeight);
renderer.setScissor(0, 0, halfWidth, fullHeight);
renderer.setScissorTest(true);
renderer.render(scene, camera1);

// Right viewport — Player 2
renderer.setViewport(halfWidth, 0, halfWidth, fullHeight);
renderer.setScissor(halfWidth, 0, halfWidth, fullHeight);
renderer.render(scene, camera2);
```

### Architectural implications
- **One scene, two cameras**: Both players exist in the same `THREE.Scene`. No scene duplication. This is efficient — geometry is uploaded to GPU once, drawn twice with different view matrices.
- **Aspect ratio**: Each viewport is half-width, so cameras need aspect ratio `(canvas.width / 2) / canvas.height` — taller than a normal single-player view. This affects FOV tuning.
- **HUD must be viewport-aware**: Each player's HUD elements must be positioned within their viewport half. With HTML/CSS overlay, this means two HUD containers absolutely positioned in each half. With canvas overlay, draw calls use appropriate offsets.
- **Frustum culling helps**: Three.js culls objects outside each camera's frustum. When players are far apart, each viewport may only render half the world objects — partial win.
- **Input has no split-screen concern**: Keyboard input is global. The Input Manager maps keys to players regardless of rendering.

### What to watch
- **Camera near/far planes**: With terrain, distant mountains need a far plane of ~2000+ units. But a large far/near ratio degrades depth buffer precision. Use `logarithmicDepthBuffer: true` if z-fighting appears.
- **Minimap/radar**: Must show the other player's position relative to self. Each player's radar is independent — just a rotated top-down projection.

---

## Performance Architecture

### Budget
At 60fps, each frame has 16.67ms. With two render passes, the GPU budget for each pass is roughly 8ms. CPU work (physics, collision, input, game logic) must fit in the remaining time alongside the GPU pipeline.

### Why this should be achievable
- **Low object count**: 2 helicopters + ~20 buildings + 1 terrain mesh + ~50 projectiles max + ~100 particles = ~175 objects. Modern GPUs handle this trivially even at 2x render.
- **Low poly everything**: Terrain is a single mesh (~10K-50K triangles). Helicopters are ~200-500 triangles each. Buildings are boxes. Total scene is likely <100K triangles — far below GPU limits.
- **Simple physics**: 2 helicopters, ~50 projectiles. No complex physics solver needed. CPU load is negligible.

### Optimizations to apply from the start
1. **Object pooling for projectiles and particles**: Avoid `new THREE.Mesh()` during gameplay. Pre-allocate pools at init. Reuse by toggling `.visible` and resetting position.
2. **Single draw-call terrain**: One mesh, one material. No per-tile overhead.
3. **Instanced rendering for buildings**: If buildings share geometry, use `THREE.InstancedMesh` — one draw call for all buildings.
4. **No dynamic shadows**: Shadow maps double the render work (they're essentially another camera pass per light). Use baked ambient occlusion or simple ground-projected fake shadows (a dark circle sprite below each helicopter).
5. **Fixed timestep physics**: Decouple physics from render frame rate. Run physics at fixed 60Hz (or 30Hz if needed), interpolate for rendering. Prevents physics instability at variable frame rates.

### Optimizations to apply only if needed
- **LOD (Level of Detail)**: Reduce terrain mesh resolution based on camera distance. Unlikely to be needed at low-poly counts.
- **Shader simplification**: Use `MeshLambertMaterial` or `MeshPhongMaterial` instead of `MeshStandardMaterial` (PBR is overkill for low-poly).
- **Render target reuse**: If post-processing is added later, share buffers between viewports.
- **Fog**: `THREE.Fog` culls distant fragments in the fragment shader and provides depth cues for free. Also limits effective render distance — net performance win.

### What to measure
- `renderer.info.render.calls` — draw calls per frame. Keep under ~100 per viewport.
- `renderer.info.render.triangles` — triangles per frame. Keep under ~200K per viewport.
- Use `performance.now()` around the game loop to measure frame time. Log p95 frame time, not average — spikes cause perceived jank.

---

## Module Structure

Suggested file organization for pure JavaScript (no bundler):

```
index.html              — Entry point, canvas, HUD containers, Three.js CDN import
js/
  main.js              — Game loop, initialization, state machine
  input.js             — Input Manager
  physics.js           — Helicopter flight model
  terrain.js           — Procedural terrain generation
  helicopters.js       — Helicopter mesh generation + class stats
  weapons.js           — Weapon system + projectile management
  collision.js         — Collision detection
  effects.js           — Particle effects, tracers, explosions
  renderer.js          — Split-screen renderer setup
  scene.js             — Scene + camera management
  hud.js               — HUD overlay logic
  scoring.js           — Score tracking
  respawn.js           — Respawn logic
  utils.js             — Shared math/noise utilities
```

Each file exposes its system as an object or set of functions. `main.js` imports and orchestrates all systems. With `<script type="module">`, standard ES modules work in modern browsers without a bundler.

---

*Research completed: 2026-03-21*

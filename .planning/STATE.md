# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-21)

**Core value:** Dwóch graczy na jednym ekranie może prowadzić satysfakcjonującą walkę helikopterami w 3D z przyjemnymi do sterowania maszynami i pełnym arsenałem broni.
**Current focus:** Phase 6 planned — Game Loop & Flow ready for execution

## Current Position

Phase: 6 of 6 (Game Loop & Flow) — PLANNED
Plan: 0 of 5 in current phase — ready to execute
Status: All 5 plans written. Ready for execution.
Last activity: 2026-03-21 — Phase 6 planning complete

Progress: [████████░░] ~83%

## Phase 6 Plans

| # | Plan | Seed | Status |
|---|------|------|--------|
| 1 | Scoring System & Match Timer | `heli-fight-59f5` | Ready |
| 2 | Game State Machine & Pause | `heli-fight-0784` | Ready |
| 3 | Helicopter Class Selection Menu | `heli-fight-ae32` | Ready |
| 4 | Post-Match Statistics & Restart | `heli-fight-628a` | Ready |
| 5 | Game Flow Integration & Validation | `heli-fight-8ac5` | Ready |

## Phase 5 Plans

| # | Plan | Seed | Status |
|---|------|------|--------|
| 1 | HUD Container & Health Bar | `heli-fight-hp01` | **Done** |
| 2 | Ammo Display & Crosshair | `heli-fight-hp02` | **Done** |
| 3 | Radar/Minimap | `heli-fight-hp03` | **Done** |
| 4 | Score, Altitude & Controls Overlay | `heli-fight-hp04` | **Done** |
| 5 | HUD Integration & Validation | `heli-fight-hp05` | **Done** |

## Phase 4 Plans

| # | Plan | Seed | Status |
|---|------|------|--------|
| 1 | Weapon Input & Constants | `heli-fight-9ddd` | **Done** |
| 2 | Projectile System | `heli-fight-d175` | **Done** |
| 3 | Health & Damage | `heli-fight-2fe1` | **Done** |
| 4 | Visual Effects | `heli-fight-3752` | **Done** |
| 5 | Combat Integration & Validation | `heli-fight-65c4` | **Done** |

## Phase 3 Plans

| # | Plan | Seed | Status |
|---|------|------|--------|
| 1 | Input System | `heli-fight-cf7f` | **Done** |
| 2 | Helicopter Models | `heli-fight-1489` | **Done** |
| 3 | Flight Physics | `heli-fight-a400` | **Done** |
| 4 | Chase Camera | `heli-fight-83fa` | **Done** |
| 5 | Collision & Boundaries | `heli-fight-24e8` | **Done** |

## Phase 2 Plans

| # | Plan | Seed | Status |
|---|------|------|--------|
| 1 | Terrain Generation | `heli-fight-d270` | **Done** |
| 2 | Building Placement & Clustering | `heli-fight-be3b` | **Done** |
| 3 | Building Destruction System | `heli-fight-5156` | **Done** |
| 4 | Seed System & Phase Validation | `heli-fight-4a38` | **Done** |

## Phase 1 Plans

| # | Plan | Seed | Status |
|---|------|------|--------|
| 1 | Renderer Foundation | `heli-fight-774a` | **Done** |
| 2 | Split-Screen Viewports | `heli-fight-6de9` | **Done** |
| 3 | Game Loop and Timing | `heli-fight-0b14` | **Done** |
| 4 | Resize + Validation | `heli-fight-0b58` | **Done** |

## Performance Metrics

**Velocity:**
- Total plans completed: 23
- Average duration: ~5 min/plan
- Total execution time: ~115 min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 1. Split-Screen Foundation | 4/4 | ~20 min | ~5 min |
| 2. Procedural World | 4/4 | — | — |
| 3. Helicopter Flight | 5/5 | — | — |
| 4. Weapons & Combat | 5/5 | — | — |

| 5. HUD & Interface | 5/5 | — | — |

**Recent Trend:**
- Phases 1-5 complete, Phase 6 planned
- Trend: Stable

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Roadmap]: Validate split-screen dual-viewport first (highest architectural risk per research)
- [Roadmap]: Build world before flight — terrain must exist for collision and visual grounding
- [Roadmap]: HUD after combat — need real health/ammo/score values to display
- [Phase 1]: FOV widened to 70 (from 60) to compensate for narrow half-screen viewports
- [Phase 1]: InstancedMesh used for buildings — validates instanced rendering early
- [Phase 1]: Fog added to scene (near=50, far=300) for depth cues and future terrain blending
- [Phase 1]: Stats overlay toggled with F3 (hidden by default for clean look)

- [Phase 2]: Seeded PRNG (Mulberry32) for deterministic world generation
- [Phase 2]: Simplex noise for terrain heightmap, edge falloff for smooth boundaries
- [Phase 2]: InstancedMesh per building type for efficient rendering
- [Phase 2]: Building destruction: collapse to 20% height rubble + scattered debris

- [Phase 3]: Polling-based input (event.code) — layout-independent, zero-allocation
- [Phase 3]: Arcade-sim hybrid physics — gravity + thrust + drag + tilt-to-movement
- [Phase 3]: 3 helicopter classes with procedural geometry (Scout/Fighter/Gunship)
- [Phase 3]: Chase camera with exponential smoothing + terrain awareness
- [Phase 3]: Sphere-heightmap terrain collision, sphere-AABB building collision
- [Phase 3]: Soft boundary pushback at world edges
- [Phase 3]: Basic respawn with 3s delay + 2s invulnerability blink

- [Phase 4]: WEAPONS/COMBAT constants centralized in constants.js
- [Phase 4]: MG tracers (10 rps, 5 dmg, 200 range) + rockets (40 dmg, 8 ammo, 3s reload)
- [Phase 4]: Object-pooled projectiles (64 MG + 16 rockets) for zero-allocation
- [Phase 4]: Projectile-vs-helicopter (sphere) and rocket-vs-building (AABB) hit detection
- [Phase 4]: Class-based health (Scout 75, Fighter 100, Gunship 150)
- [Phase 4]: Explosion particles (8-12 spheres + center flash), smoke trail below 30% HP
- [Phase 4]: CSS overlay damage flash per-viewport, combat kill events
- [Phase 4]: Respawn resets health to maxHealth and weapon state

### Pending Todos

None.

### Blockers/Concerns

- Keyboard ghosting may limit control scheme — test exact key combos on real hardware
- GC stalls from per-frame allocation — object pools ready (ObjectPool class in utils.js)
- Physics constants may need tuning for "feel" — values are reasonable starting points

## Phase 5 Deliverables

Files created:
- `js/hud.js` — HUD overlay system with health bar, ammo, crosshair, minimap, score, altitude, respawn

Files modified:
- `index.html` — Added HUD container divs, health bar, ammo display, crosshair, minimap, score, altitude, respawn, controls overlay HTML + CSS
- `js/main.js` — Wired initHUD/updateHUD, initControlsOverlay

## Phase 4 Deliverables

Files created:
- `js/weapons.js` — Projectile system, MG + rocket firing, object pools, hit detection, damage
- `js/effects.js` — Explosion particles, smoke trails, damage flash, all pooled

Files modified:
- `js/constants.js` — Added WEAPONS, COMBAT exports; weapon keys in INPUT
- `js/input.js` — Added fireMG/fireRocket to input states and polling
- `js/helicopter.js` — Class-based health (maxHealth), weapon state (ammo, cooldowns)
- `js/collision.js` — Respawn uses maxHealth, resets weapon state
- `js/main.js` — Wired weapons, effects, combat events; removed B key debug code
- `index.html` — Added damage flash overlay divs + CSS

## Phase 3 Deliverables

Files created:
- `js/input.js` — Dual-player keyboard input, polling API (getInput), preventDefault for game keys
- `js/helicopter.js` — 3 procedural helicopter classes, state management, rotor animation
- `js/physics.js` — Sim-lite flight physics (gravity, thrust, yaw, cyclic tilt, drag, speed cap)
- `js/camera.js` — Third-person chase camera with smooth follow, terrain awareness
- `js/collision.js` — Terrain/building collision, world boundaries, crash/respawn

Files modified:
- `js/constants.js` — Added INPUT, FLIGHT, CHASE_CAM, COLLISION configs
- `js/scene.js` — Removed orbit camera (replaced by chase camera)
- `js/main.js` — Wired input, helicopters, physics, camera, collision systems

## Phase 2 Deliverables

Files created/modified:
- `js/terrain.js` — Simplex noise terrain generation, getHeightAt() with bilinear interpolation
- `js/buildings.js` — Building placement in clusters on flat terrain, destruction system
- `js/random.js` — Seeded PRNG (Mulberry32), URL hash seed support

## Phase 1 Deliverables

Files created:
- `index.html` — Entry point, import map (Three.js r183 CDN), canvas, stats overlay
- `js/main.js` — Wires renderer + scene + game loop + stats + event bus
- `js/renderer.js` — WebGLRenderer, split-screen rendering, debounced resize
- `js/scene.js` — Shared scene, dual cameras, test geometry (ground + 25 instanced buildings + landmarks)
- `js/gameloop.js` — Fixed-timestep accumulator, frame stats, update/render separation
- `js/events.js` — Synchronous pub/sub event bus
- `js/constants.js` — Frozen config objects (colors, performance, viewport, camera, resize)
- `js/utils.js` — lerp, clamp, deg/rad, ObjectPool, scratch vectors

## Session Continuity

Last session: 2026-03-21
Stopped at: Phase 6 plans written (5 of 5). Ready for execution starting with Plan 1 (Scoring System & Match Timer).
Resume file: .planning/ROADMAP.md

---
*Last updated: 2026-03-21 after Phase 6 planning complete*

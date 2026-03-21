# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-21)

**Core value:** Dwóch graczy na jednym ekranie może prowadzić satysfakcjonującą walkę helikopterami w 3D z przyjemnymi do sterowania maszynami i pełnym arsenałem broni.
**Current focus:** Phase 3 planned — ready for execution (Helicopter Flight)

## Current Position

Phase: 3 of 6 (Helicopter Flight) — PLANNED
Plan: 0 of 5 in current phase — ready to execute
Status: Phase 3 planned with 5 plans, execution not started
Last activity: 2026-03-21 — Phase 3 planning complete

Progress: [████░░░░░░] ~33%

## Phase 3 Plans

| # | Plan | Seed | Status |
|---|------|------|--------|
| 1 | Input System | `heli-fight-cf7f` | Ready |
| 2 | Helicopter Models | `heli-fight-1489` | Blocked (→ Plan 1) |
| 3 | Flight Physics | `heli-fight-a400` | Blocked (→ Plan 2) |
| 4 | Chase Camera | `heli-fight-83fa` | Blocked (→ Plan 3) |
| 5 | Collision & Boundaries | `heli-fight-24e8` | Blocked (→ Plan 4) |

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
- Total plans completed: 8
- Average duration: ~5 min/plan
- Total execution time: ~40 min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 1. Split-Screen Foundation | 4/4 | ~20 min | ~5 min |
| 2. Procedural World | 4/4 | — | — |

**Recent Trend:**
- Last 5 plans: Phase 1-2 completed in sessions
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

### Pending Todos

None.

### Blockers/Concerns

- Keyboard ghosting may limit control scheme — test exact key combos on real hardware in Phase 3
- GC stalls from per-frame allocation — object pools ready (ObjectPool class in utils.js)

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
Stopped at: Phase 3 planned. Ready to execute Plan 3.1 (Input System).
Resume file: .planning/phases/03-helicopter-flight/03-PLAN-input-system.md

---
*Last updated: 2026-03-21 after Phase 3 planning*

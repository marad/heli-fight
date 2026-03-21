# Roadmap: Heli-Fight

## Overview

Heli-Fight is a browser-based 3D split-screen helicopter combat game for two players. The build order validates the highest-risk element first (dual-viewport rendering), then layers world, flight, combat, HUD, and game systems — each phase delivers a coherent, testable capability. By Phase 6, two players can select helicopters, fight over procedural terrain, and compete for score on one keyboard.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: Split-Screen Foundation** - Dual-viewport rendering with Three.js scissor/viewport at stable 60fps
- [x] **Phase 2: Procedural World** - Terrain generation with mountains, valleys, and destructible ground structures
- [x] **Phase 3: Helicopter Flight** - Flyable helicopters with sim-lite physics, 2-3 classes, and dual-player keyboard input
- [x] **Phase 4: Weapons & Combat** - Machine guns, rockets, collision detection, damage, destruction effects, and respawn
- [x] **Phase 5: HUD & Interface** - Per-player health, ammo, score, crosshair, radar, altitude, and controls overlay
- [x] **Phase 6: Game Loop & Flow** - Scoring system, win conditions, class selection, pause, restart, and post-match stats

## Phase Details

### Phase 1: Split-Screen Foundation
**Goal**: Two side-by-side 3D viewports render at stable 60fps using a single WebGLRenderer with scissor/viewport — proving the architectural foundation before any gameplay exists
**Depends on**: Nothing (first phase)
**Requirements**: RNDR-01
**Success Criteria** (what must be TRUE):
  1. Opening index.html shows two side-by-side 3D viewports with a visible divider
  2. Each viewport renders from an independent camera with a different position/angle
  3. Frame rate stays at 60fps with both viewports active (measured via stats overlay or devtools)
  4. Browser window resize correctly adjusts both viewports proportionally
**Plans**:
  1. Renderer Foundation — HTML entry, Three.js CDN, WebGLRenderer, module structure [`heli-fight-774a`]
  2. Split-Screen Viewports — Dual cameras, scissor/viewport rendering, visible divider [`heli-fight-6de9`]
  3. Game Loop and Timing — Fixed timestep, delta clamping, FPS stats overlay [`heli-fight-0b14`]
  4. Resize Handling and Phase Validation — Responsive resize, event bus, test scene, success criteria [`heli-fight-0b58`]

### Phase 2: Procedural World
**Goal**: Every match plays on a unique procedurally generated terrain with buildings that can be targeted and destroyed
**Depends on**: Phase 1
**Requirements**: RNDR-04, RNDR-05, RNDR-06
**Success Criteria** (what must be TRUE):
  1. A low-poly terrain with visible mountains, valleys, and flat areas renders in both viewports
  2. Refreshing the page (or re-seeding) produces a visibly different terrain layout
  3. Ground structures (buildings) are placed on the terrain surface at appropriate locations
  4. Buildings have at least two visual states (intact and destroyed/rubble) that can be triggered
  5. 60fps is maintained with terrain + structures rendered in both viewports
**Plans**:
  1. Terrain Generation — Simplex noise heightmap, terrain mesh, vertex coloring, getHeightAt() [`heli-fight-d270`]
  2. Building Placement & Clustering — Flat-area detection, 2-3 town clusters, 15-25 varied buildings [`heli-fight-be3b`]
  3. Building Destruction System — Intact/rubble states, debris, destruction API [`heli-fight-5156`]
  4. Seed System & Phase Validation — Seeded PRNG, URL hash seeds, scene cleanup, success criteria [`heli-fight-4a38`]

### Phase 3: Helicopter Flight
**Goal**: Two players can simultaneously fly distinct helicopter classes over the terrain with satisfying sim-lite physics using split keyboard controls
**Depends on**: Phase 2
**Requirements**: FLGT-01, FLGT-02, FLGT-03, FLGT-04, FLGT-05, RNDR-02, RNDR-03, INPT-01, INPT-02, INPT-03
**Success Criteria** (what must be TRUE):
  1. Player 1 (WASD cluster) and Player 2 (arrow keys cluster) can fly simultaneously without input conflicts
  2. Helicopters respond to collective (up/down), cyclic (tilt), and yaw (rotation) inputs with visible inertia and momentum
  3. Releasing all inputs causes the helicopter to drift and lose altitude naturally (gravity + momentum)
  4. Flying into terrain or a building destroys the helicopter (visible crash consequence)
  5. 2-3 visually distinct low-poly helicopter models are generated procedurally in code, each with noticeably different flight characteristics (speed, agility, weight)
**Plans**:
  1. Input System — Dual-player keyboard input with simultaneous key tracking [`heli-fight-cf7f`]
  2. Helicopter Models — 3 procedural low-poly helicopter classes with rotor animation [`heli-fight-1489`]
  3. Flight Physics — Sim-lite helicopter physics with thrust, cyclic, yaw, gravity, inertia [`heli-fight-a400`]
  4. Chase Camera — Third-person camera per player with smooth follow [`heli-fight-83fa`]
  5. Collision & Boundaries — Terrain/building collision, world boundaries, crash destruction [`heli-fight-24e8`]

### Phase 4: Weapons & Combat
**Goal**: Players can engage in full air-to-air and air-to-ground combat with machine guns and rockets, complete with damage, destruction effects, and respawn
**Depends on**: Phase 3
**Requirements**: CMBT-01, CMBT-02, CMBT-03, CMBT-04, CMBT-05, CMBT-06, CMBT-07, RNDR-07, RNDR-08
**Success Criteria** (what must be TRUE):
  1. Each player can fire a machine gun with visible tracer rounds and rockets with visible projectiles using dedicated weapon keys
  2. Hitting an enemy helicopter with projectiles reduces their health; hitting buildings with rockets damages/destroys them
  3. Players receive clear visual feedback when taking damage (HUD bar dropping, screen flash) and when at low HP (smoke trail from helicopter)
  4. Destroying a helicopter triggers an explosion particle effect; the destroyed player respawns after a brief delay with temporary invulnerability
  5. 60fps is maintained during active combat with multiple projectiles and effects on screen
**Plans**:
  1. Weapon Input & Constants — Key bindings, weapon/damage/health constants, input extension [`heli-fight-wp01`]
  2. Projectile System — MG tracers, rockets, object pools, firing logic, ammo management [`heli-fight-wp02`]
  3. Health & Damage — Hit detection, damage application, helicopter/building destruction [`heli-fight-wp03`]
  4. Visual Effects — Explosions, smoke trails, damage flash [`heli-fight-wp04`]
  5. Combat Integration & Validation — Full combat loop, cleanup, success criteria [`heli-fight-wp05`]

### Phase 5: HUD & Interface
**Goal**: Each player has a complete heads-up display providing all tactical information needed to fight effectively
**Depends on**: Phase 4
**Requirements**: HUDS-01, HUDS-02, HUDS-03, HUDS-04, HUDS-05, HUDS-06, HUDS-07
**Success Criteria** (what must be TRUE):
  1. Each viewport shows a health bar, ammo/reload indicators per weapon, and a crosshair/aiming reticle
  2. Both players' scores are visible from either viewport
  3. A radar/minimap in each viewport shows the opponent's position and ground target locations
  4. An altitude indicator is visible in each viewport and updates in real-time during flight
  5. A controls reference overlay is shown at game start explaining the key bindings for both players
**Plans**:
  1. HUD Container & Health Bar — Per-viewport overlay structure, health bar with color transitions [`heli-fight-hp01`]
  2. Ammo Display & Crosshair — MG/rocket ammo indicators, reload bar, centered crosshair [`heli-fight-hp02`]
  3. Radar/Minimap — Canvas 2D circular minimap with opponent, buildings, heading-up rotation [`heli-fight-hp03`]
  4. Score, Altitude & Controls Overlay — Score placeholder, AGL altitude readout, startup controls screen [`heli-fight-hp04`]
  5. HUD Integration & Validation — Death/respawn states, resize, layering, success criteria [`heli-fight-hp05`]

### Phase 6: Game Loop & Flow
**Goal**: The game has a complete competitive loop — class selection, scoring, win conditions, post-match stats, pause, and instant restart
**Depends on**: Phase 5
**Requirements**: GAME-01, GAME-02, GAME-03, GAME-04, GAME-05, GAME-06, GAME-07
**Success Criteria** (what must be TRUE):
  1. Before a match, players can select their helicopter class from a menu showing the available options
  2. Points are awarded for destroying the enemy helicopter (frags) and for destroying ground targets, visible in real-time
  3. The match ends when a score limit or time limit is reached, declaring a winner
  4. A post-match statistics screen shows shots fired, accuracy, frags, and ground kills for both players
  5. Either player can pause the game mid-match, and a new match can be started with one keypress without reloading the page
**Plans**:
  1. Scoring System & Match Timer — Event-driven scoring, match timer, win conditions, GAME constants [`heli-fight-59f5`]
  2. Game State Machine & Pause — State machine (menu/playing/paused/post-match), pause overlay [`heli-fight-0784`]
  3. Helicopter Class Selection Menu — Pre-match class picker with stat bars, sequential P1/P2 selection [`heli-fight-ae32`]
  4. Post-Match Statistics & Restart — Stats screen, accuracy tracking, world regeneration, restart flow [`heli-fight-628a`]
  5. Game Flow Integration & Validation — Full wiring, edge cases, memory cleanup, success criteria [`heli-fight-8ac5`]

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Split-Screen Foundation | 4/4 | **Complete** | 2026-03-21 |
| 2. Procedural World | 4/4 | **Complete** | 2026-03-21 |
| 3. Helicopter Flight | 5/5 | **Complete** | 2026-03-21 |
| 4. Weapons & Combat | 5/5 | **Complete** | 2026-03-21 |
| 5. HUD & Interface | 5/5 | **Complete** | 2026-03-21 |
| 6. Game Loop & Flow | 5/5 | **Complete** | 2026-03-21 |

---
*Created: 2026-03-21*

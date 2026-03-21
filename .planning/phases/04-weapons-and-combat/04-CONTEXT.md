# Phase 4: Weapons & Combat - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver a complete combat system: machine guns with tracer rounds, rockets with limited ammo, projectile hit detection against helicopters and buildings, health/damage system with class-based HP, visual feedback (screen flash, smoke trail), explosion particle effects, and respawn. Must maintain 60fps during active combat.

</domain>

<decisions>
## Implementation Decisions

### Weapon Mechanics
- Machine gun: ~10 rounds/sec fire rate, ~200 unit range, projectiles despawn at range limit
- Rockets: straight-line fast projectiles, 8 rocket ammo capacity, ~3s reload per rocket, high damage
- Weapon key bindings: P1 — F = machine gun, V = rocket. P2 — Numpad 1 = machine gun, Numpad 2 = rocket

### Damage & Health System
- Health per class: Scout 75 HP, Fighter 100 HP, Gunship 150 HP
- Machine gun damage: 5 HP per hit (20 hits to down a Fighter = 2 seconds sustained fire)
- Rocket damage: 40 HP per hit (2 rockets down a Fighter, 1 one-shots Scout)
- Respawn: 3 second delay + 2 second invulnerability with visible blinking (consistent with Phase 3 collision.js)

### Visual Effects
- Tracer rounds: small elongated yellow/orange meshes (stretched box), high speed
- Rocket projectiles: larger cylinder with orange glow tail (small trailing particles), distinct from MG
- Explosion: 8-12 particles (orange/red spheres) expanding outward + brief flash, uses ObjectPool
- Damage feedback: screen edge red flash (CSS overlay) + smoke trail from helicopter below 30% HP

### Agent's Discretion
- Exact projectile speeds and spread
- Object pool sizes for bullets and particles
- Smoke trail particle count and behavior
- Building destruction rocket damage threshold

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `js/utils.js` — ObjectPool class ready for bullet/particle pooling
- `js/events.js` — Event bus for damage events, kill events
- `js/collision.js` — Existing collision patterns (sphere/AABB), crash/respawn system
- `js/buildings.js` — `destroyBuilding(id)` API and building state tracking
- `js/helicopter.js` — Helicopter groups with class stats
- `js/physics.js` — Helicopter velocity/position for projectile origin calculation
- `js/input.js` — Input polling structure (needs weapon key additions)
- `js/constants.js` — Centralized config for tuning damage/ammo values

### Established Patterns
- MeshLambertMaterial + flatShading for all geometry
- ObjectPool for allocation-free per-frame operations
- Fixed-timestep physics for deterministic hit detection
- Event bus for cross-system communication

### Integration Points
- `js/input.js` — Add weapon fire keys (F, V for P1; Numpad1, Numpad2 for P2)
- `js/collision.js` — Extend for projectile-vs-helicopter and projectile-vs-building detection
- `js/main.js` — Wire weapon update/render into game loop
- `js/helicopter.js` — Add health state, damage methods
- `index.html` — Add CSS overlay for damage flash

</code_context>

<specifics>
## Specific Ideas

- Per REQUIREMENTS: CMBT-04 requires "screen flash" and "HUD bar dropping" on damage
- Per REQUIREMENTS: RNDR-07 requires "smoke trails on damaged helicopters (low HP visual indicator)"
- Per REQUIREMENTS: CMBT-06 requires "3-5 sec delay, brief invulnerability" on respawn

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

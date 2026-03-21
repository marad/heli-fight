# Requirements: Heli-Fight

**Defined:** 2026-03-21
**Core Value:** Dwóch graczy na jednym ekranie może prowadzić satysfakcjonującą walkę helikopterami w 3D z przyjemnymi do sterowania maszynami i pełnym arsenałem broni.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Flight & Physics

- [x] **FLGT-01**: Player can control helicopter with responsive inputs (collective up/down, cyclic tilt, yaw rotation)
- [x] **FLGT-02**: Helicopter exhibits inertia and momentum (drifts after releasing input, settling time)
- [x] **FLGT-03**: Helicopter loses altitude when not actively generating lift (gravity model)
- [x] **FLGT-04**: Helicopter takes damage/is destroyed upon terrain or building collision
- [x] **FLGT-05**: Each helicopter class has distinct flight characteristics (speed, agility, weight)

### Combat

- [x] **CMBT-01**: Player can fire machine gun with visible tracer rounds
- [x] **CMBT-02**: Player can fire rockets (high damage, limited ammo, visible projectile)
- [x] **CMBT-03**: Player has health points that decrease when hit by enemy projectiles
- [x] **CMBT-04**: Visual feedback on taking damage (screen flash, HUD bar dropping)
- [x] **CMBT-05**: Explosion particle effects on helicopter destruction and building destruction
- [x] **CMBT-06**: Player respawns after death (3-5 sec delay, brief invulnerability)
- [x] **CMBT-07**: Rockets can damage and destroy ground structures

### Rendering & World

- [x] **RNDR-01**: Game renders in split-screen (two side-by-side viewports) at stable 60fps
- [x] **RNDR-02**: Low-poly 3D helicopter models procedurally generated in code (no external assets)
- [x] **RNDR-03**: 2-3 helicopter classes with visually distinct low-poly models (scout/fighter/gunship)
- [x] **RNDR-04**: Procedurally generated 3D terrain with mountains, valleys, and flat areas
- [x] **RNDR-05**: Ground structures (buildings/targets) placed on terrain
- [x] **RNDR-06**: Destructible buildings with visible state change (intact -> rubble)
- [x] **RNDR-07**: Smoke trails on damaged helicopters (low HP visual indicator)
- [x] **RNDR-08**: Visible projectile trails for MG rounds and rockets

### HUD & Interface

- [x] **HUDS-01**: Health bar displayed per player viewport
- [x] **HUDS-02**: Ammo/reload indicator per weapon type per player
- [x] **HUDS-03**: Score display showing both players' points
- [x] **HUDS-04**: Crosshair/aiming reticle per player viewport
- [x] **HUDS-05**: Radar/minimap showing opponent position and ground targets
- [x] **HUDS-06**: Altitude indicator per player
- [x] **HUDS-07**: Controls reference screen/overlay at game start

### Game Loop

- [x] **GAME-01**: Points scored for destroying enemy helicopter (frag)
- [x] **GAME-02**: Points scored for destroying ground targets
- [x] **GAME-03**: Win condition triggers at score limit or time limit
- [x] **GAME-04**: Post-match statistics screen (shots, accuracy, frags, ground kills)
- [x] **GAME-05**: Game restart without page reload (one keypress)
- [x] **GAME-06**: Pause functionality
- [x] **GAME-07**: Helicopter class selection menu before match

### Input

- [x] **INPT-01**: Player 1 controls via WASD cluster + nearby keys for weapons
- [x] **INPT-02**: Player 2 controls via arrow keys cluster + nearby keys for weapons
- [x] **INPT-03**: Both control sets work simultaneously without input conflicts

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Weapons

- **WPNV-01**: Bombs (air-to-ground gravity projectiles)
- **WPNV-02**: Ammo pickups on map

### Effects & Polish

- **POLV-01**: Camera shake effects on firing/taking damage
- **POLV-02**: Kill cam / slow-motion replay on destroying opponent
- **POLV-03**: Altitude-dependent handling (ground effect, thin control at high alt)

### Audio

- **AUDV-01**: Engine sounds with pitch variation based on thrust
- **AUDV-02**: Weapon firing sounds
- **AUDV-03**: Explosion sounds
- **AUDV-04**: Spatial audio (3D positioned sounds)

### Game Modes

- **MODV-01**: Best-of-N series mode (best of 3/5 rounds)
- **MODV-02**: Gamepad support

### World

- **WLDV-01**: Dynamic map elements (AA turrets, fuel depots with chain explosions)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Networked multiplayer | Scope explosion — requires server infrastructure, latency compensation, state sync. Different product entirely. |
| AI opponents / single player | Good 3D combat AI is extremely hard. Bad AI is worse than no AI. Game designed for 2 humans. |
| Mobile / touch controls | Split-screen on mobile is unplayable. Touch helicopter controls are unsatisfying. |
| Persistent progression / accounts | No backend — contradicts static HTML constraint. |
| Realistic flight simulation | Collective pitch, tail rotor torque, autorotation — inaccessible, not fun for casual 2P combat. |
| Weather / time-of-day | Shader complexity, visibility mechanics — pure scope creep for v1. |
| Story / narrative | Pure arena combat. Narrative adds nothing to competitive loop. |
| Map editor | Procedural generation handles map variety. Editor is a second product. |
| Large weapon variety | 2 weapon types (MG + rockets) is the v1 sweet spot. More requires more balancing, HUD space, key bindings. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FLGT-01 | Phase 3: Helicopter Flight | **Complete** |
| FLGT-02 | Phase 3: Helicopter Flight | **Complete** |
| FLGT-03 | Phase 3: Helicopter Flight | **Complete** |
| FLGT-04 | Phase 3: Helicopter Flight | **Complete** |
| FLGT-05 | Phase 3: Helicopter Flight | **Complete** |
| CMBT-01 | Phase 4: Weapons & Combat | **Complete** |
| CMBT-02 | Phase 4: Weapons & Combat | **Complete** |
| CMBT-03 | Phase 4: Weapons & Combat | **Complete** |
| CMBT-04 | Phase 4: Weapons & Combat | **Complete** |
| CMBT-05 | Phase 4: Weapons & Combat | **Complete** |
| CMBT-06 | Phase 4: Weapons & Combat | **Complete** |
| CMBT-07 | Phase 4: Weapons & Combat | **Complete** |
| RNDR-01 | Phase 1: Split-Screen Foundation | **Complete** |
| RNDR-02 | Phase 3: Helicopter Flight | **Complete** |
| RNDR-03 | Phase 3: Helicopter Flight | **Complete** |
| RNDR-04 | Phase 2: Procedural World | **Complete** |
| RNDR-05 | Phase 2: Procedural World | **Complete** |
| RNDR-06 | Phase 2: Procedural World | **Complete** |
| RNDR-07 | Phase 4: Weapons & Combat | **Complete** |
| RNDR-08 | Phase 4: Weapons & Combat | **Complete** |
| HUDS-01 | Phase 5: HUD & Interface | **Complete** |
| HUDS-02 | Phase 5: HUD & Interface | **Complete** |
| HUDS-03 | Phase 5: HUD & Interface | **Complete** |
| HUDS-04 | Phase 5: HUD & Interface | **Complete** |
| HUDS-05 | Phase 5: HUD & Interface | **Complete** |
| HUDS-06 | Phase 5: HUD & Interface | **Complete** |
| HUDS-07 | Phase 5: HUD & Interface | **Complete** |
| GAME-01 | Phase 6: Game Loop & Flow | **Complete** |
| GAME-02 | Phase 6: Game Loop & Flow | **Complete** |
| GAME-03 | Phase 6: Game Loop & Flow | **Complete** |
| GAME-04 | Phase 6: Game Loop & Flow | **Complete** |
| GAME-05 | Phase 6: Game Loop & Flow | **Complete** |
| GAME-06 | Phase 6: Game Loop & Flow | **Complete** |
| GAME-07 | Phase 6: Game Loop & Flow | **Complete** |
| INPT-01 | Phase 3: Helicopter Flight | **Complete** |
| INPT-02 | Phase 3: Helicopter Flight | **Complete** |
| INPT-03 | Phase 3: Helicopter Flight | **Complete** |

**Coverage:**
- v1 requirements: 37 total
- Mapped to phases: 37
- Unmapped: 0
- **Completed: 37/37 (100%)**

---
*Requirements defined: 2026-03-21*
*Last updated: 2026-03-21 — v1.0 milestone complete, all requirements fulfilled*

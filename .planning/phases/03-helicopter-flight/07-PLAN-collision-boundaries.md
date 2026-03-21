# Plan: Collision & Boundaries

**Phase**: 3 — Helicopter Flight
**Order**: 5 of 5
**Requirements**: FLGT-04
**Depends on**: Plan 4 (Chase Camera) — full flight experience needed to test collision meaningfully
**Seed**: `heli-fight-24e8`

## Objective

Add collision detection between helicopters and terrain/buildings, world boundary enforcement, and crash destruction. Flying into the ground or a building destroys the helicopter with a placeholder explosion. Flying toward map edges pushes the helicopter back.

## What This Delivers

- `js/collision.js` — collision detection and response module
- Terrain collision: sphere vs. heightmap (helicopter's collision sphere checked against `getHeightAt()`)
- Building collision: sphere vs. AABB (helicopter sphere against building bounding boxes)
- Crash destruction: helicopter "dies" on terrain/building contact (placeholder explosion, future Phase 4 adds full VFX)
- World boundaries: soft pushback at map edges (helicopter slows and reverses when near boundary)
- Respawn stub: destroyed helicopter reappears after brief delay (basic — Phase 4/6 adds full respawn system)
- Events: `helicopter-crashed` emitted on collision

## Implementation Details

### Terrain Collision

- Each frame, check: `helicopter.position.y - collisionRadius < getHeightAt(helicopter.position.x, helicopter.position.z)`
- If true: helicopter has hit terrain → trigger crash
- `collisionRadius` is per-class (Scout 2.0, Fighter 2.8, Gunship 3.5)
- Simple and fast — single height lookup per helicopter per frame

### Building Collision

- Check helicopter's collision sphere against each intact building's AABB
- AABB from building state: `{ x - width/2, y, z - depth/2 }` to `{ x + width/2, y + height, z + depth/2 }`
- Sphere-AABB test: find closest point on AABB to sphere center, check distance < radius
- Only check intact buildings (destroyed buildings = rubble, no collision)
- ~20 buildings max — brute force is fine, no spatial partitioning needed

### Crash Response

When collision detected:
1. Set `helicopter.alive = false`
2. Hide helicopter group (`group.visible = false`)
3. Spawn placeholder crash effect:
   - Simple: scatter 5-8 small colored boxes at crash position (using existing debris pattern from buildings.js)
   - Or: red/orange flash + group scale to 0 over 0.2 seconds
4. Emit `helicopter-crashed` event: `{ playerId, x, y, z, cause: 'terrain' | 'building' }`
5. Start respawn timer

### Respawn (Basic)

- After crash, wait 3 seconds
- Respawn helicopter at original spawn position + 30 units altitude
- Set `alive = true`, restore health to 100, `group.visible = true`
- Brief invulnerability: 2 seconds after respawn (no collision)
- Visual indicator for invulnerability: helicopter blinks (toggle visible every 0.1s)

### World Boundaries

- World extends from -250 to +250 on X and Z (TERRAIN.SIZE / 2)
- Soft boundary zone: 20 units from edge (starts at ±230)
- In boundary zone: apply pushback force proportional to penetration depth
  ```
  pushback = (distance - softLimit) / boundaryWidth * PUSHBACK_FORCE
  ```
- Gentle feel: helicopter slows and is nudged back, not hard-clamped
- Visual cue: could darken/tint viewport edges (deferred — simple force is enough for now)

### Helicopter-Helicopter Collision

- Not implemented in Phase 3 — deliberate scope cut
- Both helicopters pass through each other
- Will revisit in Phase 4 (combat) if needed

### Constants

```js
export const COLLISION = Object.freeze({
  BOUNDARY_SOFT_MARGIN: 20,    // units from world edge where pushback starts
  BOUNDARY_PUSHBACK_FORCE: 50, // force strength at boundary
  RESPAWN_DELAY: 3.0,          // seconds before respawn
  INVULNERABILITY_TIME: 2.0,   // seconds of post-respawn invulnerability
  BLINK_INTERVAL: 0.1,         // seconds between visibility toggles during invulnerability
});
```

### Integration

- `main.js`: Import collision module, call `updateCollisions(helicopters, dt)` after physics update
- Collision reads helicopter positions from helicopter state
- Collision reads building data via `getBuildingStates()` from buildings.js
- Collision reads terrain height via `getHeightAt()` from terrain.js
- Collision writes to helicopter state (`alive`, `health`, etc.)
- Collision emits events via events.js

## Verification

1. Flying a helicopter into terrain triggers a crash (helicopter disappears)
2. Flying into an intact building triggers a crash
3. After crash, helicopter respawns at start position after ~3 seconds
4. Respawned helicopter blinks briefly (invulnerability indicator)
5. Flying toward map edge: helicopter is gently pushed back, cannot escape world
6. Destroyed buildings do NOT trigger collision (can fly through rubble)
7. Both players can crash and respawn independently
8. `helicopter-crashed` event fires with correct data (verifiable via event bus listener)

## Files Created/Modified

- `js/collision.js` (create)
- `js/constants.js` (modify — add COLLISION config)
- `js/main.js` (modify — wire collision update into game loop)

## Estimated Complexity

Medium — collision math is simple (sphere-heightmap, sphere-AABB). Respawn state management and boundary physics need care. Placeholder crash effect is deliberately minimal.

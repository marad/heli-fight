# Plan: Building Destruction System

**Phase**: 2 — Procedural World
**Order**: 3 of 4
**Requirements**: RNDR-06
**Depends on**: Plan 2 (Building Placement) — needs building state array and InstancedMesh references

## Objective

Implement a two-state destruction system for buildings (intact → rubble) that can be triggered programmatically. Destroyed buildings visually collapse and scatter debris. The system must be ready for Phase 4 (weapons/combat) to trigger destruction via projectile hits.

## What This Delivers

- Destruction API: `destroyBuilding(buildingId)` function
- Visual state change: intact building → collapsed rubble with debris scatter
- Rubble geometry: building scales to ~20% Y, debris boxes appear around base
- Per-building state tracking (`intact: true/false`)
- Debris rendered via InstancedMesh (single draw call for all debris)
- Event emission: `'building-destroyed'` on the event bus for future scoring system
- Demo trigger: temporary keyboard shortcut to test destruction visually

## Implementation Details

### Destruction Visual

When `destroyBuilding(id)` is called:
1. **Collapse the intact building**: Scale the instance's Y to ~20% of original height, reposition Y to sit on terrain
   - Update the InstancedMesh matrix for that instance
   - Change instance color to darker rubble tone (dark gray `0x444444`)
2. **Spawn debris**: Place 3-5 small box meshes around the building base
   - Debris positions: random offsets within building footprint radius
   - Debris sizes: small (0.3-0.8 units per side)
   - Debris sits on terrain height at each debris position
   - Debris rotation: random on all axes
3. **Mark state**: Set `building.intact = false` in the state array

### Debris System

- Pre-allocate a debris InstancedMesh with capacity for `MAX_BUILDINGS * 5` instances (~125 max)
- Debris geometry: single `BoxGeometry(1, 1, 1)` scaled per instance
- Debris material: `MeshLambertMaterial({ flatShading: true })`, dark rubble color
- Initially all debris instances are invisible (scale 0 or positioned far off-screen)
- On destruction, activate the next N available debris slots
- Track debris allocation with a simple counter (no need for pool — debris is permanent once placed)

### State Management

- Extend building state objects with destruction data:
  ```js
  { ...existingFields, intact: true, debrisStartIndex: -1, debrisCount: 0 }
  ```
- `isIntact(buildingId)` — query building state
- `destroyBuilding(buildingId)` — trigger destruction (idempotent, no-op if already destroyed)
- `getDestroyedCount()` — count of destroyed buildings
- `resetBuildings()` — restore all buildings to intact state (for Phase 6 game restart)

### Event Integration

- On destruction, emit via event bus:
  ```js
  emit('building-destroyed', { buildingId, x, z })
  ```
- Future systems (scoring, effects) will subscribe to this event

### Demo/Testing

- Temporary: pressing `B` key destroys a random intact building (for visual verification)
- This keybinding is removed in Phase 4 when weapons take over destruction triggering
- Expose `window.__buildings` for console debugging

### InstancedMesh Matrix Updates

- After modifying instance transforms, set `instancedMesh.instanceMatrix.needsUpdate = true`
- For color changes, set `instancedMesh.instanceColor.needsUpdate = true`
- Keep a scratch `Object3D` (reuse the one from terrain module or create one in buildings module)

## Verification

1. Pressing `B` visually collapses a random building (Y-scale reduces, color darkens)
2. Debris boxes appear around the destroyed building base
3. Destroyed buildings stay destroyed (pressing `B` again destroys a different building)
4. Building state accurately reflects intact/destroyed (`window.__buildings.getDestroyedCount()`)
5. `'building-destroyed'` event fires (verify with temporary `on('building-destroyed', console.log)`)
6. Destroying all buildings doesn't crash or cause visual artifacts
7. 60fps maintained even with all buildings destroyed and debris visible

## Files Created/Modified

- `js/buildings.js` (modify — add destruction system, debris management, API)
- `js/constants.js` (modify — add destruction-related constants if needed)
- `js/main.js` (modify — add temporary B-key handler, expose debug)

## Estimated Complexity

Small-Medium — visual state change via InstancedMesh matrix update is straightforward. Debris placement is simple random offset logic.
